// YOUNGTHUG — noyau partagé : données, stock, stockage, réglages, helpers
'use strict';

/* =======================================================================
   RÉGLAGES PAR DÉFAUT
   Les valeurs publiées dans data/site-data.js (objet "settings") les
   remplacent au chargement. Elles restent modifiables depuis l'admin.
   ======================================================================= */
let SHOP_WA   = '22787177000';   // WhatsApp Business YOUNGTHUG
let SHIPPING  = 1000;            // livraison Niamey
let FREE_FROM = 15000;           // livraison offerte à partir de
let SITE_URL  = '';              // ex. 'https://youngthug.ne' (vide = origine du site)

const LOW_STOCK = 2;             // seuil "bientôt épuisé"
const SITE_NAME = 'YOUNGTHUG';
const DATA_KEY  = 'yt_data';     // données catalogue + stock (versionnées)

/* =======================================================================
   STOCKAGE (localStorage si disponible, sinon mémoire)
   ======================================================================= */
const mem = {};
const store = {
  get(k){
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : (mem[k] ?? null); }
    catch(e){ return mem[k] ?? null; }
  },
  set(k, v){
    mem[k] = v;
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch(e){ return false; }
  },
  remove(k){
    delete mem[k];
    try { localStorage.removeItem(k); } catch(e){}
  }
};

/* =======================================================================
   CATALOGUE + STOCK
   ======================================================================= */
const CAT_DEFAULT = [
  { id:'haut', name:'Hauts' },
  { id:'pantalon', name:'Pantalons' },
  { id:'chaussure', name:'Chaussures' },
  { id:'accessoire', name:'Accessoires' }
];

let categories = [];
let products = [];
let stock = {};
let currentVersion = 0;

const slugify = t => String(t).toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'cat';

const catIdFor = name => {
  if(!name) return null;
  const c = categories.find(x => x.name.toLowerCase() === String(name).toLowerCase());
  return c ? c.id : null;
};
const catName = id => {
  if(id == null) return '';
  const c = categories.find(x => x.id === id);
  return c ? c.name : String(id);
};
const catOf = p => p && p.catId ? catName(p.catId) : (p && p.cat) || '';

function applySettings(raw){
  if(!raw || typeof raw !== 'object') return;
  if(raw.whatsapp != null) SHOP_WA = String(raw.whatsapp).replace(/\D/g, '');
  if(raw.shipping != null) SHIPPING = Math.max(0, Number(raw.shipping) || 0);
  if(raw.freeFrom != null) FREE_FROM = Math.max(0, Number(raw.freeFrom) || 0);
  if(raw.siteUrl != null) SITE_URL = String(raw.siteUrl).trim().replace(/\/+$/, '');
}

function normalizeData(raw){
  const seen = new Set();
  const cats = Array.isArray(raw.categories) ? raw.categories : CAT_DEFAULT;
  categories = [];
  cats.forEach(c => {
    const name = String((c && c.name) || '').trim();
    if(!name) return;
    let id = (c.id && String(c.id)) || slugify(name);
    if(seen.has(id)) return;
    seen.add(id);
    categories.push({ id, name });
  });

  const list = Array.isArray(raw.products) ? raw.products : [];
  products = [];
  list.forEach(p => {
    if(!p) return;
    const name = String(p.name || '').trim();
    if(!name) return;
    const catId = p.catId || catIdFor(p.cat || '') || (categories[0] && categories[0].id) || null;
    const images = Array.isArray(p.images) && p.images.length
      ? p.images
      : (p.img ? [{ src:p.img, thumb:p.thumb || p.img }] : []);
    const models = Array.isArray(p.models) && p.models.length ? p.models : undefined;
    let sizes = Array.isArray(p.sizes) ? p.sizes.map(String) : undefined;
    if(!sizes && !models) sizes = ['Taille unique'];
    products.push({
      id: Number(p.id),
      catId, name,
      price: Number(p.price) || 0,
      promo: p.promo != null && p.promo !== '' ? Number(p.promo) : undefined,
      old: p.old != null && p.old !== '' ? Number(p.old) : undefined,
      badge: p.badge,
      desc: p.desc || '',
      images: images.map(im => ({ src: im.src || '', thumb: im.thumb || im.src || '' })).filter(im => im.src),
      sizes, models,
      mono: p.mono,
      rating: Number(p.rating) || 0,
      reviews: Number(p.reviews) || 0
    });
  });

  stock = (raw.stock && typeof raw.stock === 'object') ? raw.stock : {};
  applySettings(raw.settings);
  if(raw.siteUrl != null) applySettings({ siteUrl: raw.siteUrl });
}

/* Les données publiées dans data/site-data.js sont la référence.
   Une version locale plus récente (modifications admin non encore exportées)
   gagne ; une version locale plus ancienne ne peut plus écraser le site. */
function loadData(){
  const embedded = (window.YT_DATA && typeof window.YT_DATA === 'object') ? window.YT_DATA : {};
  const local = store.get(DATA_KEY);
  const ev = Number(embedded.version) || 0;
  const lv = local ? Number(local.version) || 0 : -1;
  let chosen = embedded;
  /* Avec le backend, le serveur est la seule source de vérité : un vieux
     localStorage ne doit jamais écraser le catalogue publié. */
  if(embedded && embedded.api === true) chosen = embedded;
  else if(local && Array.isArray(local.products) && lv > ev) chosen = local;
  else if(!Array.isArray(embedded.products) && local && Array.isArray(local.products)) chosen = local;

  /* les réglages publiés servent de base, puis la version choisie les écrase */
  applySettings(embedded.settings);
  if(embedded.siteUrl != null) applySettings({ siteUrl: embedded.siteUrl });

  currentVersion = Number(chosen.version) || 0;
  normalizeData(chosen);
}

function siteBase(){
  if(SITE_URL) return String(SITE_URL).replace(/\/+$/, '');
  if(/^https?:$/i.test(location.protocol)) return location.origin;
  return '';
}

const absoluteUrl = path => {
  const base = siteBase();
  const clean = String(path || '').replace(/^\/+/, '');
  return base ? base + '/' + clean : clean;
};

function dataPayload(){
  return {
    version: currentVersion,
    siteUrl: SITE_URL,
    settings: {
      whatsapp: SHOP_WA,
      shipping: SHIPPING,
      freeFrom: FREE_FROM,
      siteUrl: SITE_URL
    },
    categories,
    products,
    stock
  };
}

let lastSaveError = false;
function saveData(){
  currentVersion = Math.max(Date.now(), currentVersion + 1);
  const ok = store.set(DATA_KEY, dataPayload());
  lastSaveError = !ok;
  if(!ok) toast('Mémoire du navigateur pleine — exporte les données puis allège les images.');
  schedulePush();
  return ok;
}
const saveCatalog = saveData;
const saveStock = saveData;

/* =======================================================================
   SYNCHRONISATION AVEC LE BACKEND
   Quand data/site-data.js est généré par le serveur, chaque modification
   de l'admin est publiée immédiatement (plus besoin d'exporter un fichier).
   En site statique, ces fonctions ne font rien et l'ancien flux reste actif.
   ======================================================================= */
const API_ON = !!(window.YT_DATA && window.YT_DATA.api === true);
let pushTimer = null;
let apiOk = true;

function pushDataNow(){
  if(!API_ON || typeof fetch !== 'function') return Promise.resolve(true);
  clearTimeout(pushTimer);
  pushTimer = null;
  return fetch('/api/data', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dataPayload())
  }).then(async res => {
    const json = await res.json().catch(() => ({}));
    if(!res.ok) throw new Error(json.error || ('HTTP ' + res.status));
    currentVersion = Number(json.version) || currentVersion;
    store.set(DATA_KEY, dataPayload());
    apiOk = true;
    return true;
  }).catch(err => {
    apiOk = false;
    toast('Serveur injoignable — modifications non publiées');
    return false;
  });
}

function schedulePush(){
  if(!API_ON) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushDataNow, 400);
}

/* Applique le stock renvoyé par le serveur après une commande. */
function applyStockMap(map){
  if(!map || typeof map !== 'object') return;
  stock = map;
}

loadData();

const nextProductId = () => Math.max(0, ...products.map(p => Number(p.id) || 0)) + 1;
const parseCsv = v => String(v || '').split(',').map(s => s.trim()).filter(Boolean);

const SIZE_OPTIONS = ['S','M','L','XL','XXL','36','37','38','39','40','41','42','43','44','45','46','Taille unique'];
function sizesForCategory(catId){
  const c = categories.find(x => x.id === catId);
  if(!c) return SIZE_OPTIONS.slice();
  const name = c.name.toLowerCase();
  if(name.includes('chauss') || name.includes('basket')) return ['36','37','38','39','40','41','42','43','44','45','46'];
  if(name.includes('pantalon') || name.includes('jean')) return ['38','40','42','44','46','S','M','L','XL','XXL'];
  if(name.includes('haut') || name.includes('t-shirt') || name.includes('chemise')) return ['S','M','L','XL','XXL'];
  if(name.includes('accessoire')) return ['Taille unique'];
  return SIZE_OPTIONS.slice();
}

/* =======================================================================
   HELPERS
   ======================================================================= */
const money = n => (Number(n) || 0).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') + ' F';
const sizeLabel = s => s === 'Taille unique' ? 'Taille unique' : 'Taille ' + s;
const byId = id => products.find(p => Number(p.id) === Number(id));
const el = id => document.getElementById(id);
const skey = (size, mk) => mk ? mk + '::' + size : size;
const stockOf = (id, size, mk) => {
  const v = (stock[id] || {})[skey(size, mk || null)];
  return v == null ? 0 : Number(v);
};
const modelsOf = p => (p && p.models) || null;
const modelByK = (p, k) => (p.models || []).find(m => m.k === k) || (p.models || [])[0];
const modelStock = (p, m) => m.sizes.reduce((n, s) => n + stockOf(p.id, s, m.k), 0);
const totalStock = id => Object.values(stock[id] || {}).reduce((a, b) => a + (Number(b) || 0), 0);
const effectivePrice = p => p.promo != null && p.promo < p.price ? p.promo : p.price;
const oldPrice = p => {
  if(p.promo != null && p.promo < p.price) return p.price;
  if(p.old != null && p.old > p.price) return p.old;
  return null;
};

const escape = s => String(s == null ? '' : s).replace(/[&<>"']/g,
  c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const escapeAttr = escape;
const safeImg = src => {
  const s = String(src || '').trim();
  if(/^javascript:/i.test(s)) return '';
  return s;
};

/* =======================================================================
   TOAST (utilisé par la boutique et par l'admin)
   ======================================================================= */
let toastTimer;
function toast(msg, check){
  const t = el('toast');
  if(!t) return;
  t.innerHTML = (check ? `<svg viewBox="0 0 24 24" fill="none" stroke="#3fbf7f" stroke-width="2.6" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>` : '') + `<span>${escape(msg)}</span>`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}
