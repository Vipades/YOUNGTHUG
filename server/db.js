'use strict';

/* YOUNGTHUG — couche données (SQLite natif de Node 24, sans dépendance).
   Le fichier data/site-data.js sert de seed au premier lancement. Ensuite,
   la base est la seule source de vérité. */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '..');
const DB_PATH = process.env.YT_DB_PATH
  ? path.resolve(process.env.YT_DB_PATH)
  : path.join(ROOT, 'data', 'youngthug.db');

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id   TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    pos  INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS products (
    id          INTEGER PRIMARY KEY,
    cat_id      TEXT,
    name        TEXT NOT NULL,
    price       INTEGER NOT NULL DEFAULT 0,
    promo       INTEGER,
    old_price   INTEGER,
    badge       TEXT,
    description TEXT NOT NULL DEFAULT '',
    images      TEXT NOT NULL DEFAULT '[]',
    sizes       TEXT,
    models      TEXT,
    mono        TEXT,
    rating      REAL NOT NULL DEFAULT 0,
    reviews     INTEGER NOT NULL DEFAULT 0,
    pos         INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS stock (
    product_id INTEGER NOT NULL,
    size_key   TEXT NOT NULL,
    qty        INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (product_id, size_key),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admins (
    id         INTEGER PRIMARY KEY CHECK (id = 1),
    salt       TEXT NOT NULL,
    hash       TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    ref            TEXT PRIMARY KEY,
    created_at     INTEGER NOT NULL,
    customer_name  TEXT NOT NULL DEFAULT '',
    customer_phone TEXT NOT NULL DEFAULT '',
    lines          TEXT NOT NULL,
    sub            INTEGER NOT NULL,
    ship           INTEGER NOT NULL,
    grand          INTEGER NOT NULL,
    status         TEXT NOT NULL DEFAULT 'pending',
    note           TEXT NOT NULL DEFAULT ''
  );

  CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
`);

const DEFAULT_SETTINGS = {
  whatsapp: '22787177000',
  shipping: 1000,
  freeFrom: 15000,
  siteUrl: ''
};

/* ---------- petit helpers ---------- */

const str = (v, max = 200) => String(v == null ? '' : v).trim().slice(0, max);
const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const int = (v, min = 0, max = 99999) => Math.max(min, Math.min(max, Math.round(num(v, 0))));
const slug = v => str(v, 60).toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'cat';

function getMeta(key, fallback = '') {
  const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key);
  return row ? row.value : fallback;
}
function setMeta(key, value) {
  db.prepare('INSERT INTO meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, String(value));
}

function getSettings() {
  const out = { ...DEFAULT_SETTINGS };
  for (const row of db.prepare('SELECT key,value FROM settings').all()) {
    if (Object.prototype.hasOwnProperty.call(out, row.key)) out[row.key] = row.value;
  }
  out.shipping = int(out.shipping, 0, 1000000);
  out.freeFrom = int(out.freeFrom, 0, 1000000);
  out.whatsapp = String(out.whatsapp || '').replace(/\D/g, '');
  out.siteUrl = str(out.siteUrl, 300).replace(/\/+$/, '');
  return out;
}

function getAdminRow() {
  return db.prepare('SELECT * FROM admins WHERE id = 1').get() || null;
}
function saveAdminRow(salt, hash) {
  db.prepare(`INSERT INTO admins(id,salt,hash,updated_at) VALUES(1,?,?,?)
              ON CONFLICT(id) DO UPDATE SET salt=excluded.salt, hash=excluded.hash, updated_at=excluded.updated_at`)
    .run(salt, hash, Date.now());
}

/* ---------- lecture du fichier publié (seed initial) ---------- */

function readPublished() {
  const file = path.join(ROOT, 'data', 'site-data.js');
  if (!fs.existsSync(file)) return null;
  try {
    const sandbox = { window: {} };
    vm.runInNewContext(fs.readFileSync(file, 'utf8'), sandbox, { timeout: 1000 });
    const data = sandbox.window.YT_DATA;
    return data && typeof data === 'object' ? data : null;
  } catch (err) {
    console.warn('[db] impossible de lire data/site-data.js :', err.message);
    return null;
  }
}

/* ---------- normalisation d'un payload catalogue ---------- */

function normalizePayload(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.products)) {
    throw new Error('Payload catalogue invalide');
  }

  const seenCats = new Set();
  const categories = (Array.isArray(raw.categories) ? raw.categories : [])
    .map(c => ({
      id: str(c && c.id, 60) || slug(c && c.name),
      name: str(c && c.name, 80),
      pos: 0
    }))
    .filter(c => c.name && !seenCats.has(c.id) && seenCats.add(c.id))
    .map((c, i) => ({ ...c, pos: i }));

  const seenIds = new Set();
  const products = [];
  raw.products.forEach((p, i) => {
    if (!p) return;
    const id = int(p.id, 0);
    if (!id || seenIds.has(id)) return;
    seenIds.add(id);

    const images = (Array.isArray(p.images) ? p.images : (p.img ? [{ src: p.img, thumb: p.thumb }] : []))
      .map(im => ({
        src: str(im && im.src, 4000000),
        thumb: str((im && im.thumb) || (im && im.src), 4000000)
      }))
      .filter(im => im.src)
      .slice(0, 6);

    const models = Array.isArray(p.models) && p.models.length
      ? p.models.slice(0, 20).map(m => ({
          k: str(m && m.k, 40),
          n: str(m && m.n, 120),
          sizes: (Array.isArray(m && m.sizes) ? m.sizes : []).map(String).slice(0, 30),
          img: str(m && m.img, 4000000),
          thumb: str(m && m.thumb, 4000000)
        })).filter(m => m.k && m.n)
      : null;

    const sizes = !models && Array.isArray(p.sizes)
      ? p.sizes.map(String).slice(0, 30)
      : (!models ? ['Taille unique'] : null);

    products.push({
      id,
      cat_id: p.catId == null ? null : str(p.catId, 60),
      name: str(p.name, 120),
      price: int(p.price, 0, 100000000),
      promo: p.promo == null || p.promo === '' ? null : int(p.promo, 0, 100000000),
      old_price: p.old == null || p.old === '' ? null : int(p.old, 0, 100000000),
      badge: p.badge ? str(p.badge, 20) : null,
      description: str(p.desc, 8000),
      images: JSON.stringify(images),
      sizes: sizes ? JSON.stringify(sizes) : null,
      models: models ? JSON.stringify(models) : null,
      mono: p.mono ? str(p.mono, 40) : null,
      rating: Math.max(0, Math.min(5, num(p.rating, 0))),
      reviews: int(p.reviews, 0, 1000000),
      pos: i
    });
  });

  const stock = {};
  const ids = new Set(products.map(p => p.id));
  for (const [rawId, rows] of Object.entries(raw.stock && typeof raw.stock === 'object' ? raw.stock : {})) {
    const id = Number(rawId);
    if (!ids.has(id) || !rows || typeof rows !== 'object') continue;
    stock[id] = {};
    for (const [key, qty] of Object.entries(rows)) {
      stock[id][str(key, 80)] = int(qty, 0, 99999);
    }
  }

  const settings = {};
  const rawSettings = (raw.settings && typeof raw.settings === 'object') ? raw.settings : {};
  if (rawSettings.whatsapp != null) settings.whatsapp = String(rawSettings.whatsapp).replace(/\D/g, '').slice(0, 20);
  if (rawSettings.shipping != null) settings.shipping = int(rawSettings.shipping, 0, 1000000);
  if (rawSettings.freeFrom != null) settings.freeFrom = int(rawSettings.freeFrom, 0, 1000000);
  const siteUrl = str(raw.siteUrl != null ? raw.siteUrl : rawSettings.siteUrl, 300).replace(/\/+$/, '');
  if (siteUrl) settings.siteUrl = siteUrl;

  return {
    version: int(raw.version, 0, 9007199254740991),
    categories, products, stock, settings
  };
}

/* ---------- remplacement complet du catalogue ---------- */

function importPayload(raw) {
  const p = normalizePayload(raw);
  const current = int(getMeta('version', '0'), 0, 9007199254740991);
  const version = Math.max(p.version, current + 1);

  db.exec('BEGIN IMMEDIATE');
  try {
    db.exec('DELETE FROM stock; DELETE FROM products; DELETE FROM categories; DELETE FROM settings;');

    const addCat = db.prepare('INSERT INTO categories(id,name,pos) VALUES(?,?,?)');
    for (const c of p.categories) addCat.run(c.id, c.name, c.pos);

    const addProduct = db.prepare(`INSERT INTO products
      (id,cat_id,name,price,promo,old_price,badge,description,images,sizes,models,mono,rating,reviews,pos)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    for (const x of p.products) {
      addProduct.run(x.id, x.cat_id, x.name, x.price, x.promo, x.old_price, x.badge,
        x.description, x.images, x.sizes, x.models, x.mono, x.rating, x.reviews, x.pos);
    }

    const addStock = db.prepare('INSERT INTO stock(product_id,size_key,qty) VALUES(?,?,?)');
    for (const [id, rows] of Object.entries(p.stock)) {
      for (const [key, qty] of Object.entries(rows)) addStock.run(Number(id), key, qty);
    }

    const addSetting = db.prepare('INSERT INTO settings(key,value) VALUES(?,?)');
    for (const [key, value] of Object.entries(p.settings)) addSetting.run(key, String(value));

    setMeta('version', version);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return version;
}

function seed() {
  const count = db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
  if (count > 0) return false;
  const published = readPublished();
  if (!published) return false;
  try {
    importPayload(published);
    console.log(`[db] catalogue initial importé depuis data/site-data.js (${published.products.length} produits)`);
    return true;
  } catch (err) {
    console.warn('[db] seed ignoré :', err.message);
    return false;
  }
}

/* ---------- payload public ---------- */

function getPayload() {
  const version = int(getMeta('version', '0'), 0, 9007199254740991);
  const settings = getSettings();

  const categories = db.prepare('SELECT id,name FROM categories ORDER BY pos,id').all();

  const products = db.prepare('SELECT * FROM products ORDER BY pos,id').all().map(row => {
    const out = {
      id: row.id,
      catId: row.cat_id,
      name: row.name,
      price: row.price,
      desc: row.description,
      images: JSON.parse(row.images || '[]'),
      rating: row.rating,
      reviews: row.reviews
    };
    if (row.promo != null) out.promo = row.promo;
    if (row.old_price != null) out.old = row.old_price;
    if (row.badge) out.badge = row.badge;
    if (row.mono) out.mono = row.mono;
    if (row.sizes) out.sizes = JSON.parse(row.sizes);
    if (row.models) out.models = JSON.parse(row.models);
    return out;
  });

  const stock = {};
  for (const row of db.prepare('SELECT product_id,size_key,qty FROM stock').all()) {
    if (!stock[row.product_id]) stock[row.product_id] = {};
    stock[row.product_id][row.size_key] = row.qty;
  }

  return {
    version,
    api: true,
    siteUrl: settings.siteUrl,
    settings,
    categories,
    products,
    stock
  };
}

/* ---------- commandes ---------- */

const ORDER_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

function formatOrder(row) {
  if (!row) return null;
  return {
    ref: row.ref,
    date: new Date(row.created_at).toISOString(),
    createdAt: row.created_at,
    customer: { name: row.customer_name, phone: row.customer_phone },
    lines: JSON.parse(row.lines || '[]'),
    sub: row.sub,
    ship: row.ship,
    grand: row.grand,
    status: row.status,
    note: row.note
  };
}

function getOrder(ref) {
  return formatOrder(db.prepare('SELECT * FROM orders WHERE ref = ?').get(ref));
}

function listOrders(limit = 300) {
  return db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT ?')
    .all(Math.max(1, Math.min(1000, Number(limit) || 300)))
    .map(formatOrder);
}

/* input.lines = [{ id, key, name, size, model, qty, total }] */
function createOrder(input) {
  const existing = getOrder(input.ref);
  if (existing) return { order: existing, created: false };

  db.exec('BEGIN IMMEDIATE');
  try {
    const shortages = [];
    for (const line of input.lines) {
      const row = db.prepare('SELECT qty FROM stock WHERE product_id = ? AND size_key = ?')
        .get(line.id, line.key);
      const available = row ? Number(row.qty) : 0;
      if (available < line.qty) {
        shortages.push({
          id: line.id, name: line.name, size: line.size, model: line.model,
          wanted: line.qty, available
        });
      }
    }
    if (shortages.length) {
      db.exec('ROLLBACK');
      return { error: 'stock', shortages };
    }

    const decrement = db.prepare('UPDATE stock SET qty = qty - ? WHERE product_id = ? AND size_key = ?');
    for (const line of input.lines) decrement.run(line.qty, line.id, line.key);

    db.prepare(`INSERT INTO orders
      (ref,created_at,customer_name,customer_phone,lines,sub,ship,grand,status,note)
      VALUES(?,?,?,?,?,?,?,?,?,?)`)
      .run(input.ref, Date.now(), input.customer.name, input.customer.phone,
        JSON.stringify(input.lines), input.sub, input.ship, input.grand, 'pending', '');

    db.exec('COMMIT');
    return { order: getOrder(input.ref), created: true };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function setOrderStatus(ref, status, note = '') {
  if (!ORDER_STATUSES.includes(status)) throw new Error('Statut invalide');

  db.exec('BEGIN IMMEDIATE');
  try {
    const row = db.prepare('SELECT * FROM orders WHERE ref = ?').get(ref);
    if (!row) {
      db.exec('ROLLBACK');
      return null;
    }
    /* Une commande annulée ne peut pas être réouverte : le stock a été rendu. */
    if (row.status === 'cancelled' && status !== 'cancelled') {
      db.exec('ROLLBACK');
      return { error: 'locked' };
    }
    if (row.status !== status) {
      if (status === 'cancelled') {
        const add = db.prepare(`INSERT INTO stock(product_id,size_key,qty) VALUES(?,?,?)
          ON CONFLICT(product_id,size_key) DO UPDATE SET qty = qty + excluded.qty`);
        for (const line of JSON.parse(row.lines || '[]')) add.run(line.id, line.key, line.qty);
      }
      db.prepare('UPDATE orders SET status = ?, note = ? WHERE ref = ?')
        .run(status, str(note, 500), ref);
    }
    db.exec('COMMIT');
    return getOrder(ref);
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = {
  db, ROOT, DB_PATH, DEFAULT_SETTINGS, ORDER_STATUSES,
  getMeta, setMeta, getSettings, getAdminRow, saveAdminRow,
  readPublished, normalizePayload, importPayload, seed, getPayload,
  getOrder, listOrders, createOrder, setOrderStatus, formatOrder
};
