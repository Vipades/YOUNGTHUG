'use strict';

/* YOUNGTHUG — serveur Express.
   - sert les pages existantes telles quelles
   - remplace data/site-data.js par un endpoint généré depuis SQLite
   - fournit l'authentification admin, la synchro catalogue et les commandes */

const path = require('node:path');
const express = require('express');
const data = require('./db');
const auth = require('./auth');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.json({ limit: '4mb' }));

const str = (v, max = 200) => String(v == null ? '' : v).trim().slice(0, max);
const int = (v, min, max) => Math.max(min, Math.min(max, Math.round(Number(v) || 0)));

/* ---------- limiting très simple (en mémoire) ---------- */

const buckets = new Map();
function allow(key, max, windowMs) {
  const now = Date.now();
  const hit = buckets.get(key);
  if (!hit || hit.until < now) {
    buckets.set(key, { count: 1, until: now + windowMs });
    return true;
  }
  hit.count += 1;
  return hit.count <= max;
}
function reset(key) { buckets.delete(key); }
const ipOf = req => String(req.ip || req.socket.remoteAddress || 'local');

/* ---------- catalogue public (même forme que l'ancien fichier JS) ---------- */

app.get('/data/site-data.js', (req, res) => {
  const json = JSON.stringify(data.getPayload())
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  res.type('application/javascript')
    .set('Cache-Control', 'no-store')
    .send(`/* Généré par le serveur YOUNGTHUG — ne pas éditer à la main. */\nwindow.YT_DATA = ${json};\n`);
});

/* ---------- santé / session ---------- */

app.get('/api/health', (req, res) => {
  res.json({ ok: true, products: dbCount(), version: data.getMeta('version', '0') });
});

function dbCount() {
  return data.db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
}

app.get('/api/session', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: !!auth.currentSession(req) });
});

app.post('/api/login', (req, res) => {
  const ip = ipOf(req);
  if (!allow('login:' + ip, 10, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Trop de tentatives. Réessaie dans 15 minutes.' });
  }
  const pin = String((req.body && req.body.pin) || '');
  if (!auth.verifyPin(pin)) {
    return res.status(401).json({ error: 'Code incorrect.' });
  }
  reset('login:' + ip);
  auth.createSession(req, res);
  res.json({ ok: true });
});

app.post('/api/logout', (req, res) => {
  auth.destroySession(req, res);
  res.json({ ok: true });
});

app.post('/api/admin/password', auth.requireAuth, (req, res) => {
  try {
    auth.setPin((req.body && req.body.pin) || '');
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/* ---------- catalogue (admin) ---------- */

app.put('/api/data', auth.requireAuth, (req, res) => {
  try {
    const version = data.importPayload(req.body);
    res.json({ ok: true, version });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/backup', auth.requireAuth, (req, res) => {
  res.set('Content-Disposition', 'attachment; filename="youngthug-backup.json"');
  res.json(data.getPayload());
});

/* ---------- commandes ---------- */

app.get('/api/orders', auth.requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true, orders: data.listOrders(Number(req.query.limit) || 300) });
});

app.post('/api/orders', (req, res) => {
  const ip = ipOf(req);
  if (!allow('order:' + ip, 30, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Trop de commandes. Réessaie plus tard.' });
  }

  const body = req.body || {};
  const ref = str(body.ref, 20).toUpperCase();
  if (!/^YT-[A-Z0-9]{5,12}$/.test(ref)) {
    return res.status(400).json({ error: 'Référence de commande invalide.' });
  }
  const rawLines = Array.isArray(body.lines) ? body.lines : [];
  if (!rawLines.length || rawLines.length > 40) {
    return res.status(400).json({ error: 'Panier vide ou trop volumineux.' });
  }

  const payload = data.getPayload();
  const byId = new Map(payload.products.map(p => [Number(p.id), p]));
  const settings = payload.settings;
  const lines = [];
  let sub = 0;

  for (const raw of rawLines) {
    const id = Number(raw && raw.id);
    const product = byId.get(id);
    if (!product) return res.status(400).json({ error: 'Produit introuvable dans le catalogue.' });

    const size = str(raw.size, 30);
    if (!size) return res.status(400).json({ error: 'Taille manquante.' });
    const qty = int(raw.qty, 1, 99);
    const model = raw.model ? str(raw.model, 40) : null;
    const modelInfo = model ? (product.models || []).find(m => m.k === model) : null;

    const price = (product.promo != null && product.promo < product.price)
      ? product.promo : product.price;
    sub += price * qty;
    lines.push({
      id,
      key: model ? model + '::' + size : size,
      name: modelInfo ? str(modelInfo.n, 120) : product.name,
      size,
      model,
      qty,
      total: price * qty
    });
  }

  const ship = sub >= settings.freeFrom ? 0 : settings.shipping;
  const grand = sub + ship;
  const customer = {
    name: str(body.customer && body.customer.name, 80),
    phone: str(body.customer && body.customer.phone, 30).replace(/[^\d+ ]/g, '')
  };

  let result;
  try {
    result = data.createOrder({ ref, lines, customer, sub, ship, grand });
  } catch (err) {
    console.error('[orders]', err);
    return res.status(500).json({ error: 'Impossible d’enregistrer la commande.' });
  }
  if (result.error === 'stock') {
    return res.status(409).json({ error: 'Stock insuffisant', shortages: result.shortages });
  }

  res.json({
    ok: true,
    created: result.created,
    order: result.order,
    stock: data.getPayload().stock
  });
});

app.patch('/api/orders/:ref', auth.requireAuth, (req, res) => {
  const status = String((req.body && req.body.status) || '');
  if (!data.ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Statut invalide.' });
  }
  let order;
  try {
    order = data.setOrderStatus(str(req.params.ref, 20).toUpperCase(), status, req.body.note || '');
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
  if (!order) return res.status(404).json({ error: 'Commande introuvable.' });
  if (order.error === 'locked') {
    return res.status(409).json({ error: 'Une commande annulée ne peut pas être réouverte.' });
  }
  res.json({ ok: true, order, stock: data.getPayload().stock });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Introuvable.' }));

/* ---------- pages statiques (inchangées) ---------- */

app.use(express.static(path.join(__dirname, '..'), {
  index: false,
  dotfiles: 'deny',
  extensions: []
}));

app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'index.html')));

app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON invalide.' });
  }
  console.error('[app]', err);
  res.status(500).json({ error: 'Erreur serveur.' });
});

/* ---------- démarrage ---------- */

data.seed();
auth.ensureAdmin();

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`YOUNGTHUG prêt sur http://localhost:${PORT}`);
  console.log(`Base de données : ${data.DB_PATH}`);
});
