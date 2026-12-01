// YOUNGTHUG — boutique (s'appuie sur le noyau partagé js/core.js)
'use strict';

const CART_KEY   = 'yt_cart';
const USER_KEY   = 'yt_user';
const RECENT_KEY = 'yt_recent';
const FILTER_KEY = 'yt_filter';
const RECENT_MAX = 8;

const isProductPage = location.pathname.includes('product.html');
const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* filtres + vu récemment */
const filterState = { cat:'all', sort:'new', search:'' };
const storedFilter = store.get(FILTER_KEY);
if(storedFilter){
  filterState.cat = storedFilter.cat || 'all';
  filterState.sort = storedFilter.sort || 'new';
  filterState.search = storedFilter.search || '';
}
if(filterState.cat !== 'all' && !categories.find(c => c.id === filterState.cat)) filterState.cat = 'all';
const saveFilter = () => store.set(FILTER_KEY, filterState);

let recently = store.get(RECENT_KEY) || [];
function addRecent(id){
  recently = recently.filter(x => Number(x) !== Number(id));
  recently.unshift(Number(id));
  if(recently.length > RECENT_MAX) recently.length = RECENT_MAX;
  store.set(RECENT_KEY, recently);
}

/* =======================================================================
   SEO / PARTAGE
   ======================================================================= */
function setMeta(name, content, isProperty){
  if(!content) return;
  const selector = isProperty ? `meta[property="${name}"]` : `meta[name="${name}"]`;
  let node = document.querySelector(selector);
  if(!node){
    node = document.createElement('meta');
    if(isProperty) node.setAttribute('property', name);
    else node.setAttribute('name', name);
    document.head.appendChild(node);
  }
  node.setAttribute('content', content);
}
function setCanonical(href){
  if(!href) return;
  let link = document.querySelector('link[rel="canonical"]');
  if(!link){
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = href;
}
function setStructuredData(id, data){
  let node = document.getElementById(id);
  if(!node){
    node = document.createElement('script');
    node.type = 'application/ld+json';
    node.id = id;
    document.head.appendChild(node);
  }
  node.textContent = JSON.stringify(data);
}

/* =======================================================================
   CARTES PRODUIT
   ======================================================================= */
function imageSrc(p, small){
  const im = (p.images && p.images[0]) || null;
  if(im) return safeImg(small ? (im.thumb || im.src) : im.src);
  return safeImg(p.img);
}

function thumbHTML(p, small){
  const src = imageSrc(p, small);
  if(!src) return escape((p.mono || p.name.charAt(0) || '?').slice(0, 6));
  return `<img src="${escapeAttr(src)}" alt="${escapeAttr(p.name)}" width="300" height="300" loading="lazy" decoding="async">`;
}

function badgeHTML(p){
  if(p.badge === 'new')  return '<span class="badge new">Nouveau</span>';
  if(p.badge === 'last') return '<span class="badge last">Dernières pièces</span>';
  return '';
}

function starsHTML(rating){
  const full = Math.floor(rating);
  let s = '';
  for(let i = 0; i < full; i++) s += '<span class="star" aria-hidden="true">★</span>';
  const half = rating % 1 >= 0.5;
  if(full < 5 && half) s += '<span class="star" aria-hidden="true" style="color:var(--text-dim);">☆</span>';
  for(let i = full + (half ? 1 : 0); i < 5; i++) s += '<span class="star" aria-hidden="true" style="color:var(--text-dim);">☆</span>';
  return s;
}

function cardHTML(p){
  const out = totalStock(p.id) === 0;
  const tag = out ? '<span class="badge out">Épuisé</span>' : badgeHTML(p);
  const ms = modelsOf(p);
  const visual = ms && ms.length
    ? `<div class="carou" data-carou="${escapeAttr(p.id)}">
         ${ms.map((m, i) => `<img src="${escapeAttr(safeImg(m.thumb))}" alt="${escapeAttr(m.n)}" width="300" height="300" loading="lazy" decoding="async" class="${i === 0 ? 'on' : ''}">`).join('')}
       </div>
       <span class="count-pill">${ms.length} modèles</span>
       <div class="carou-dots">${ms.map((m, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>`
    : thumbHTML(p, true);
  const stars = p.rating ? starsHTML(p.rating) : '';
  const rev = p.reviews ? `<span>(${p.reviews})</span>` : '';
  const price = effectivePrice(p);
  const old = oldPrice(p);
  const href = `product.html?id=${encodeURIComponent(p.id)}`;
  return `<a class="card float-card${out ? ' sold' : ''}" href="${href}" data-id="${escapeAttr(p.id)}"
       aria-label="${escapeAttr(p.name + ' — ' + money(price) + (out ? ' — épuisé' : ''))}">
    <div class="thumb">${tag}${visual}</div>
    <div class="info">
      <div class="rating" aria-label="Note ${escapeAttr(p.rating || 0)} sur 5">${stars}${rev}</div>
      <p class="pname">${escape(p.name)}</p>
      <p class="pmeta">${escape(catOf(p))}</p>
      <p class="price">${money(price)}${old ? `<span class="old">${money(old)}</span>` : ''}</p>${p.promo ? '<span class="badge promo">Promo</span>' : ''}
      <div class="delivery">Livraison 24h à Niamey</div>
      <span class="cta">${out ? 'Épuisé' : 'Voir l’article'}</span>
    </div>
  </a>`;
}

/* =======================================================================
   GRILLE + RECHERCHE
   ======================================================================= */
function filteredSorted(){
  const q = filterState.search.trim().toLowerCase();
  let list = products.filter(p =>
    (filterState.cat === 'all' || p.catId === filterState.cat) &&
    (!q || p.name.toLowerCase().includes(q) || catOf(p).toLowerCase().includes(q))
  );
  if(filterState.sort === 'asc')       list = [...list].sort((a, b) => a.price - b.price);
  else if(filterState.sort === 'desc') list = [...list].sort((a, b) => b.price - a.price);
  else                                 list = [...list].sort((a, b) => b.id - a.id);
  return list;
}

function renderGrid(){
  const grid = el('grid');
  if(!grid) return;
  const list = filteredSorted();
  const q = filterState.search.trim();
  const count = el('resultCount');
  if(count) count.textContent = (q ? `« ${q} » — ` : '') + list.length + (list.length > 1 ? ' articles' : ' article');

  if(!list.length){
    grid.innerHTML = products.length
      ? `<p class="empty-state">Aucun article ne correspond. Essaie un autre mot ou change de catégorie.</p>`
      : `<p class="empty-state">La boutique n'a pas encore d'article publié.</p>`;
    return;
  }
  grid.innerHTML = list.map(cardHTML).join('');
  bindCarousels();
}

function renderTrend(){
  const track = el('trendTrack');
  if(!track) return;
  const picks = categories.map(c => {
    const inCat = products.filter(p => catOf(p) === c.name);
    return inCat.find(p => totalStock(p.id) > 0) || inCat[0];
  }).filter(Boolean);
  if(!picks.length){ track.innerHTML = ''; return; }
  const html = picks.map(cardHTML).join('');
  /* la seconde copie est décorative : inert évite les doublons au clavier */
  track.innerHTML = html + `<div class="marquee-dupe" aria-hidden="true" inert>${html}</div>`;
  bindCarousels();
}

function renderRecent(){
  const section = el('recentSection');
  const track = el('recentTrack');
  if(!section || !track) return;
  const items = recently.map(id => byId(id)).filter(Boolean);
  if(!items.length){ section.hidden = true; track.innerHTML = ''; return; }
  section.hidden = false;
  track.innerHTML = items.map(cardHTML).join('');
  bindCarousels();
}

function renderDepts(){
  const list = el('deptList');
  if(!list) return;
  const sel = filterState.cat;
  list.innerHTML = `<a href="#cat=all" class="dept-link${sel === 'all' ? ' sel' : ''}" data-cat="all"${sel === 'all' ? ' aria-current="true"' : ''}>Toutes les catégories</a>` +
    categories.map(c => `<a href="#cat=${escapeAttr(c.id)}" class="dept-link${c.id === sel ? ' sel' : ''}" data-cat="${escapeAttr(c.id)}"${c.id === sel ? ' aria-current="true"' : ''}>${escape(c.name)}</a>`).join('');
}

/* suggestions live sous la barre de recherche */
function renderSuggest(){
  const input = el('searchInput');
  const sg = el('suggest');
  if(!input || !sg) return;
  const q = input.value.trim().toLowerCase();
  if(!q){ sg.classList.remove('open'); sg.innerHTML = ''; return; }

  const hits = products.filter(p =>
    p.name.toLowerCase().includes(q) || catOf(p).toLowerCase().includes(q)
  ).slice(0, 6);

  sg.innerHTML = hits.length
    ? hits.map(p => `<a class="sg-item" href="product.html?id=${encodeURIComponent(p.id)}" data-id="${escapeAttr(p.id)}">
        <div class="sg-thumb">${thumbHTML(p, true)}</div>
        <div class="sg-txt">
          <p class="sg-name">${escape(p.name)}</p>
          <p class="sg-cat">${escape(catOf(p))}</p>
        </div>
        <span class="sg-price">${money(effectivePrice(p))}</span>
      </a>`).join('')
    : `<p class="sg-empty">Aucun résultat pour « ${escape(q)} »</p>`;
  sg.classList.add('open');
}

function runSearch(){
  const input = el('searchInput');
  if(!input) return;
  filterState.search = input.value.trim();
  saveFilter();
  const sg = el('suggest');
  if(sg) sg.classList.remove('open');
  renderGrid();
  try {
    const url = new URL(location.href);
    if(filterState.search) url.searchParams.set('q', filterState.search);
    else url.searchParams.delete('q');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  } catch(e){}
  const main = document.querySelector('main');
  if(main) main.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block:'start' });
}

function applyCategory(catId, updateUrl){
  if(catId !== 'all' && !categories.find(c => c.id === catId)) catId = 'all';
  filterState.cat = catId;
  saveFilter();
  renderGrid();
  document.querySelectorAll('.dept-link').forEach(link => {
    const on = link.dataset.cat === catId;
    link.classList.toggle('sel', on);
    if(on) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  if(updateUrl !== false){
    try {
      const next = catId === 'all' ? location.pathname + location.search : location.pathname + location.search + '#cat=' + catId;
      history.replaceState(null, '', next);
    } catch(e){}
  }
}

let deptsBound = false;
function bindDepts(){
  if(deptsBound) return;
  const list = el('deptList');
  if(!list) return;
  list.addEventListener('click', e => {
    const link = e.target.closest('.dept-link');
    if(!link) return;
    e.preventDefault();
    applyCategory(link.dataset.cat);
  });
  deptsBound = true;
}

/* ---------------------------------------------------------------
   Carrousel des modèles : seule la partie visible tourne.
   --------------------------------------------------------------- */
const CAROU_DELAY = 2200;
let carouTimer = null;
let carouStep = 0;
const carouSeen = new Set();
let carouWatcher = null;

if(!reducedMotion && 'IntersectionObserver' in window){
  carouWatcher = new IntersectionObserver(entries => {
    entries.forEach(e => e.isIntersecting ? carouSeen.add(e.target) : carouSeen.delete(e.target));
    if(carouSeen.size && !carouTimer) carouTimer = setInterval(tickCarousels, CAROU_DELAY);
    if(!carouSeen.size && carouTimer){ clearInterval(carouTimer); carouTimer = null; }
  }, { threshold: 0.25 });
}

function tickCarousels(){
  carouStep++;
  carouSeen.forEach(box => {
    if(!box.isConnected) return;
    const imgs = box.querySelectorAll('img');
    if(imgs.length < 2) return;
    const dots = box.parentElement.querySelectorAll('.carou-dots i');
    const at = carouStep % imgs.length;
    imgs.forEach((im, i) => im.classList.toggle('on', i === at));
    dots.forEach((d, i) => d.classList.toggle('on', i === at));
    box.dataset.at = at;
  });
  if(carouSeen.size === 0){ clearInterval(carouTimer); carouTimer = null; }
}

function bindCarousels(){
  if(!carouWatcher) return;
  /* on recrée l'observation après chaque re-rendu pour ne pas garder
     en mémoire des cartes supprimées du DOM */
  carouWatcher.disconnect();
  carouSeen.clear();
  document.querySelectorAll('.carou').forEach(c => {
    if(c.querySelectorAll('img').length > 1) carouWatcher.observe(c);
  });
  if(!carouSeen.size && carouTimer){ clearInterval(carouTimer); carouTimer = null; }
}

/* =======================================================================
   PANIER
   ======================================================================= */
let cart = store.get(CART_KEY) || [];
let user = store.get(USER_KEY) || null;
let orderRef = makeRef();
let activeModel = {};
let activeSize = {};
let activeQty = 1;

function makeRef(){
  return 'YT-' + Date.now().toString(36).slice(-5).toUpperCase();
}

const cartCount = () => cart.reduce((n, l) => byId(l.id) ? n + l.qty : n, 0);
const subTotal  = () => cart.reduce((n, l) => {
  const p = byId(l.id);
  return p ? n + effectivePrice(p) * l.qty : n;
}, 0);
const shipCost  = () => (cart.length === 0 || subTotal() >= FREE_FROM) ? 0 : SHIPPING;

function saveCart(){
  orderRef = makeRef();
  const ok = store.set(CART_KEY, cart);
  if(!ok) toast('Panier non sauvegardé sur cet appareil');
}

function inCartQty(id, size, mk){
  mk = mk || null;
  return cart.reduce((n, l) =>
    Number(l.id) === Number(id) && l.size === size && (l.model || null) === mk ? n + l.qty : n, 0);
}

function addToCart(id, size, qty, mk){
  mk = mk || null;
  const p = byId(id);
  if(!p) return;
  const dispo = stockOf(id, size, mk);
  if(dispo <= 0){ toast('Cette taille est épuisée'); return; }
  const deja = inCartQty(id, size, mk);
  if(deja + qty > dispo){
    const reste = dispo - deja;
    if(reste <= 0){ toast(`Tout le stock (${dispo}) est déjà dans ton panier`); return; }
    qty = reste;
    toast(`Stock limité — ${reste} ajouté(s)`);
  }
  const line = cart.find(l => Number(l.id) === Number(id) && l.size === size && (l.model || null) === mk);
  if(line) line.qty = Math.min(dispo, line.qty + qty);
  else cart.push({ id: Number(id), size, qty, model: mk });
  saveCart();
  refreshCart(true);
  const mdl = mk ? modelByK(p, mk) : null;
  const label = mdl ? mdl.n : p.name;
  toast(`${label} — ${sizeLabel(size).toLowerCase()} ajouté`, true);
}

function changeQty(idx, delta){
  const l = cart[idx];
  if(!l) return;
  const dispo = stockOf(l.id, l.size, l.model || null);
  if(delta > 0 && l.qty >= dispo){ toast(`Stock limité à ${dispo}`); return; }
  l.qty += delta;
  if(l.qty < 1) return removeLine(idx);
  if(l.qty > dispo) l.qty = dispo;
  saveCart();
  refreshCart();
}

function removeLine(idx){
  const body = el('drBody');
  const node = body && body.querySelectorAll('.cart-line')[idx];
  const done = () => { cart.splice(idx, 1); saveCart(); refreshCart(); };
  if(node){ node.classList.add('removing'); setTimeout(done, 240); }
  else done();
}

function clearCart(){
  cart = [];
  saveCart();
  refreshCart();
}

function refreshCart(pop){
  const n = cartCount();
  const badge = el('cartBadge');
  if(badge){
    badge.textContent = n;
    badge.classList.toggle('show', n > 0);
    if(pop){ badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); }
  }
  const total = el('cartTotalLabel');
  if(total) total.textContent = money(subTotal());
  const count = el('drCount');
  if(count) count.textContent = n;
  renderCart();
}

function renderCart(){
  const body = el('drBody');
  const foot = el('drFoot');
  if(!body || !foot) return;

  if(!cart.length){
    foot.style.display = 'none';
    body.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 120 120" fill="none" aria-hidden="true">
          <rect x="24" y="40" width="72" height="50" rx="4" fill="#1c1c20" stroke="#2a2a2e" stroke-width="2"/>
          <path d="M24 52h72" stroke="#2a2a2e" stroke-width="2"/>
          <path d="M44 40V30a16 16 0 0 1 32 0v10" stroke="#e0303f" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="60" cy="68" r="9" stroke="#2a2a2e" stroke-width="2"/>
          <path d="M56 68l3 3 5-6" stroke="#e0303f" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <h3>Votre panier est vide.</h3>
        <div class="guarantees">
          <div class="guar"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" aria-hidden="true"><path d="M12 2l8 4v6c0 5-3.4 8.8-8 10-4.6-1.2-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/></svg>Paiement Mobile Money ou espèces</div>
          <div class="guar"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" aria-hidden="true"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>Livraison Niamey sous 24h</div>
          <div class="guar"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>Échange sous 48h</div>
        </div>
        <button class="btn-start" id="startBtn" type="button">Commencer mes achats</button>
      </div>`;
    return;
  }

  foot.style.display = 'block';
  body.innerHTML = cart.map((l, i) => {
    const p = byId(l.id);
    if(!p) return '';
    const m = l.model ? modelByK(p, l.model) : null;
    return `<div class="cart-line">
      <div class="cl-thumb">${m ? `<img src="${escapeAttr(safeImg(m.thumb))}" alt="${escapeAttr(m.n)}" loading="lazy" decoding="async">` : thumbHTML(p, true)}</div>
      <div class="cl-mid">
        <p class="cl-name">${escape(m ? m.n : p.name)}</p>
        <p class="cl-size">${escape(sizeLabel(l.size))}</p>
        <p class="cl-price">${money(effectivePrice(p) * l.qty)}</p>
        <div class="cl-bottom">
          <div class="cl-qty">
            <button type="button" data-act="minus" data-i="${i}" aria-label="Moins">−</button>
            <span>${l.qty}</span>
            <button type="button" data-act="plus" data-i="${i}" aria-label="Plus">+</button>
          </div>
          <button type="button" class="cl-del" data-act="del" data-i="${i}">Retirer</button>
        </div>
      </div>
    </div>`;
  }).join('');

  const ship = shipCost();
  foot.innerHTML = `
    <div class="totals">
      <div class="tot-row"><span>Sous-total (${cartCount()} article${cartCount() > 1 ? 's' : ''})</span><span>${money(subTotal())}</span></div>
      <div class="tot-row"><span>Livraison Niamey</span><span>${ship === 0 ? 'Offerte' : money(ship)}</span></div>
      ${ship > 0 ? `<div class="tot-row free-hint"><span>Plus que ${money(FREE_FROM - subTotal())} pour la livraison offerte</span><span></span></div>` : ''}
      <div class="tot-row grand"><span>Total</span><span>${money(subTotal() + ship)}</span></div>
    </div>
    <a class="btn btn-wa" id="orderBtn" href="#" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20zm4.4-5.9c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8.9-.1.2-.3.2-.6.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5.1-.1.2-.3.4-.4.1-.1.2-.2.2-.4.1-.1 0-.3 0-.4 0-.1-.6-1.4-.8-1.9-.2-.5-.4-.5-.6-.5h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.2 1.6 2.4 3.8 3.4.5.2 1 .4 1.3.5.5.2 1 .1 1.4.1.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.4-.3z"/></svg>
      Commander via WhatsApp
    </a>
    <p class="pdp-note">Un seul message, toute ta commande dedans · Réf. ${escape(orderRef)}</p>
    <button type="button" class="cl-del cart-clear" data-act="clear">Vider le panier</button>`;

  const btn = el('orderBtn');
  if(btn){
    btn.href = `https://wa.me/${SHOP_WA}?text=${encodeURIComponent(buildOrderMessage())}`;
    btn.addEventListener('click', onOrderSent);
  }
}

/* Le panier reste intact après l'ouverture de WhatsApp : l'utilisateur peut
   revenir, corriger, ou vider lui-même. */
function onOrderSent(){
  if(!cart.length) return;
  const snapshot = {
    ref: orderRef,
    date: new Date().toISOString(),
    lines: cart.map(l => {
      const p = byId(l.id);
      const m = l.model ? modelByK(p, l.model) : null;
      return { name: m ? m.n : p.name, size: l.size, qty: l.qty, total: effectivePrice(p) * l.qty };
    }),
    sub: subTotal(),
    ship: shipCost(),
    grand: subTotal() + shipCost()
  };
  const orders = store.get('yt_orders') || [];
  orders.unshift(snapshot);
  store.set('yt_orders', orders.slice(0, 30));
  setTimeout(() => showConfirmation(snapshot), 300);
}

function showConfirmation(o){
  const foot = el('drFoot');
  const body = el('drBody');
  if(!foot || !body) return;
  foot.style.display = 'none';
  body.innerHTML = `
    <div class="confirm">
      <div class="confirm-ring">
        <svg viewBox="0 0 24 24" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>
      </div>
      <h3 class="display">Commande prête</h3>
      <p>Ton message est ouvert dans WhatsApp.<br>Envoie-le pour confirmer. On te répond sous 1h.</p>
      <p class="confirm-ref">Référence ${escape(o.ref)}</p>
      <div class="confirm-recap">
        ${o.lines.map(l => `<div class="cr-line"><span>${escape(l.name)} · ${escape(sizeLabel(l.size))} × ${l.qty}</span><span>${money(l.total)}</span></div>`).join('')}
        <div class="cr-line"><span>Livraison Niamey</span><span>${o.ship === 0 ? 'Offerte' : money(o.ship)}</span></div>
        <div class="cr-tot"><span>Total</span><span>${money(o.grand)}</span></div>
      </div>
      <button class="btn-start" id="backShopBtn" type="button">Continuer mes achats</button>
      <button type="button" class="cl-del confirm-clear" data-act="clear">Vider le panier</button>
    </div>`;
}

function buildOrderMessage(){
  const lines = cart.map((l, i) => {
    const p = byId(l.id);
    const m = l.model ? modelByK(p, l.model) : null;
    return `${i + 1}. ${m ? m.n : p.name}\n   ${sizeLabel(l.size)} — x${l.qty} — ${money(effectivePrice(p) * l.qty)}`;
  }).join('\n');
  const ship = shipCost();

  return `Bonjour YOUNGTHUG 👋\n`
    + `*Nouvelle commande — ${orderRef}*\n\n`
    + (user ? `Client : ${user.name}\nTéléphone : ${user.phone}\n\n` : '')
    + `${lines}\n\n`
    + `Sous-total : ${money(subTotal())}\n`
    + `Livraison Niamey : ${ship === 0 ? 'Offerte' : money(ship)}\n`
    + `*TOTAL : ${money(subTotal() + ship)}*\n\n`
    + `Paiement : à confirmer (Orange Money / Moov Money / espèces à la livraison)\n`
    + `Merci de me confirmer la disponibilité et le délai.`;
}

/* =======================================================================
   COMPTE CLIENT (local à l'appareil)
   ======================================================================= */
function renderAuth(mode){
  const c = el('mdContent');
  if(!c) return;

  if(user){
    el('mdTitle').textContent = 'Mon compte';
    el('mdSub').textContent = 'Tes infos sont pré-remplies sur WhatsApp. Historique gardé sur cet appareil.';
    const orders = store.get('yt_orders') || [];
    c.innerHTML = `
      <div class="acct-row">
        <div class="acct-av">${escape(user.name.trim().charAt(0).toUpperCase())}</div>
        <div class="acct-info"><b>${escape(user.name)}</b><span>${escape(user.phone)}</span></div>
      </div>
      <div class="md-perks">
        <div class="md-perk"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>Commandes passées : ${orders.length}</div>
        <div class="md-perk"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" aria-hidden="true"><path d="M12 2l2.9 6.3 6.8.8-5 4.7 1.3 6.8L12 17.3 6 20.6l1.3-6.8-5-4.7 6.8-.8z"/></svg>Accès prioritaire aux nouveautés</div>
        <div class="md-perk"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Commande en 1 clic sur WhatsApp</div>
      </div>
      <button class="btn-ghost" id="logoutBtn" type="button">Se déconnecter</button>`;
    el('logoutBtn').addEventListener('click', () => {
      user = null; store.set(USER_KEY, null);
      updateAcctLabel(); renderAuth('login'); toast('Déconnecté');
    });
    return;
  }

  const isLogin = mode === 'login';
  el('mdTitle').textContent = isLogin ? 'Se connecter' : 'Créer un compte';
  el('mdSub').textContent = isLogin ? 'Ton numéro suffit. Le compte reste sur cet appareil.' : 'Commande plus vite, garde ton historique.';

  c.innerHTML = `
    ${isLogin ? '' : `<div class="md-perks">
      <div class="md-perk"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>Tes infos pré-remplies sur WhatsApp</div>
      <div class="md-perk"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" aria-hidden="true"><path d="M12 2l2.9 6.3 6.8.8-5 4.7 1.3 6.8L12 17.3 6 20.6l1.3-6.8-5-4.7 6.8-.8z"/></svg>Accès prioritaire aux nouveautés</div>
      <div class="md-perk"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" aria-hidden="true"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>Ton panier retrouvé à chaque visite</div>
    </div>`}
    ${isLogin ? '' : `<div class="field" id="fName">
      <label for="inName">Nom / Prénom</label>
      <input type="text" id="inName" placeholder="Ex. Amadou Issa" autocomplete="name">
      <p class="err">Entre ton nom.</p>
    </div>`}
    <div class="field" id="fPhone">
      <label for="inPhone">Numéro WhatsApp</label>
      <input type="tel" id="inPhone" placeholder="Ex. 90 00 00 00" autocomplete="tel" inputmode="tel">
      <p class="hint">On l'utilise uniquement pour confirmer tes commandes.</p>
      <p class="err">Entre un numéro valide (au moins 8 chiffres).</p>
    </div>
    <button class="btn-accent" id="authSubmit" type="button">${isLogin ? 'Se connecter' : 'Créer mon compte'}</button>
    <p class="md-switch">
      ${isLogin ? 'Pas encore de compte ?' : 'Tu as déjà un compte ?'}
      <button type="button" id="switchMode">${isLogin ? 'Créer un compte' : 'Se connecter'}</button>
    </p>`;

  el('switchMode').addEventListener('click', () => renderAuth(isLogin ? 'signup' : 'login'));
  el('authSubmit').addEventListener('click', () => submitAuth(isLogin));
  c.querySelectorAll('input').forEach(i => {
    i.addEventListener('input', () => i.closest('.field').classList.remove('invalid'));
    i.addEventListener('keydown', e => { if(e.key === 'Enter') submitAuth(isLogin); });
  });
}

function submitAuth(isLogin){
  let ok = true;
  const phoneEl = el('inPhone');
  const digits = phoneEl.value.replace(/\D/g, '');
  if(digits.length < 8){ el('fPhone').classList.add('invalid'); ok = false; }

  let name = user ? user.name : 'Client';
  if(!isLogin){
    const nameEl = el('inName');
    if(!nameEl.value.trim()){ el('fName').classList.add('invalid'); ok = false; }
    else name = nameEl.value.trim();
  } else {
    name = 'Client ' + digits.slice(-4);
  }
  if(!ok) return;

  user = { name, phone: phoneEl.value.trim() };
  store.set(USER_KEY, user);
  updateAcctLabel();
  renderAuth();
  toast(`Bienvenue ${name.split(' ')[0]} !`, true);
  if(cart.length) renderCart();
  setTimeout(closeAll, 900);
}

function updateAcctLabel(){
  const label = el('acctLabel');
  if(!label) return;
  label.innerHTML = user
    ? `Bonjour<b>${escape(user.name.split(' ')[0])}</b>`
    : `Se connecter<b>Mon compte</b>`;
}

/* =======================================================================
   OUVERTURE / FERMETURE DES PANNEAUX
   ======================================================================= */
let lastFocus = null;
function rememberFocus(){
  lastFocus = document.activeElement;
}
function restoreFocus(){
  if(lastFocus && typeof lastFocus.focus === 'function'){
    try { lastFocus.focus(); } catch(e){}
  }
  lastFocus = null;
}

function showDialog(node){
  if(!node) return;
  node.classList.add('open');
  node.removeAttribute('inert');
  node.setAttribute('aria-hidden', 'false');
}
function hideDialog(node){
  if(!node) return;
  node.classList.remove('open');
  node.setAttribute('inert', '');
  node.setAttribute('aria-hidden', 'true');
}

function openCart(){
  const drawer = el('drawer');
  if(!drawer || drawer.classList.contains('open')) return;
  rememberFocus();
  showDialog(drawer);
  const overlay = el('overlay');
  if(overlay) overlay.classList.add('open');
  document.body.classList.add('cart-open');
  document.body.style.overflow = 'hidden';
  const close = el('drClose');
  if(close) setTimeout(() => close.focus(), 60);
}

function openAuth(){
  const modal = el('authModal');
  if(!modal) return;
  rememberFocus();
  renderAuth(user ? null : 'signup');
  showDialog(modal);
  const overlay = el('overlay');
  if(overlay) overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
  const focusTarget = modal.querySelector('input, button');
  if(focusTarget) setTimeout(() => focusTarget.focus(), 60);
}

function closeAll(){
  const drawer = el('drawer');
  const auth = el('authModal');
  const overlay = el('overlay');
  const wasOpen = (drawer && drawer.classList.contains('open')) || (auth && auth.classList.contains('open'));
  hideDialog(drawer);
  hideDialog(auth);
  if(overlay) overlay.classList.remove('open');
  document.body.classList.remove('cart-open');
  document.body.style.overflow = '';
  if(wasOpen) restoreFocus();
}

function activeDialog(){
  const drawer = el('drawer');
  if(drawer && drawer.classList.contains('open')) return drawer;
  const auth = el('authModal');
  if(auth && auth.classList.contains('open')) return auth;
  return null;
}

/* =======================================================================
   BRANCHEMENTS COMMUNS (les deux pages)
   ======================================================================= */
function bindCommon(){
  const cartBtn = el('cartBtn');
  if(cartBtn) cartBtn.addEventListener('click', openCart);

  const acctBtn = el('acctBtn');
  if(acctBtn) acctBtn.addEventListener('click', openAuth);

  const overlay = el('overlay');
  if(overlay) overlay.addEventListener('click', closeAll);

  ['drClose', 'mdClose'].forEach(id => {
    const btn = el(id);
    if(btn) btn.addEventListener('click', closeAll);
  });

  const drBody = el('drBody');
  if(drBody) drBody.addEventListener('click', e => {
    const act = e.target.closest('[data-act]');
    if(act){
      const i = Number(act.dataset.i);
      if(act.dataset.act === 'plus')  changeQty(i, 1);
      if(act.dataset.act === 'minus') changeQty(i, -1);
      if(act.dataset.act === 'del')   removeLine(i);
      if(act.dataset.act === 'clear'){ clearCart(); return; }
      return;
    }
    if(e.target.closest('#startBtn') || e.target.closest('#backShopBtn')){
      closeAll();
      renderCart();
      const main = document.querySelector('main');
      if(main) main.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  });

  const drFoot = el('drFoot');
  if(drFoot) drFoot.addEventListener('click', e => {
    if(e.target.closest('[data-act="clear"]')) clearCart();
  });

  document.addEventListener('keydown', e => {
    const dialog = activeDialog();
    if(e.key === 'Escape'){
      if(dialog) closeAll();
      return;
    }
    if(e.key !== 'Tab' || !dialog) return;
    const focusables = Array.from(dialog.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(node => node.offsetParent !== null);
    if(!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
    else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
  });

  bindSearch();

  /* swipe vers le bas pour fermer le panier (tactile) */
  (function(){
    const drawer = el('drawer');
    if(!drawer) return;
    let startY = 0, startT = 0, active = false;
    const begin = e => { if(!drawer.classList.contains('open')) return; active = true; startY = e.touches[0].clientY; startT = Date.now(); };
    const move = e => { if(!active) return; const dy = e.touches[0].clientY - startY; if(dy > 0) drawer.style.transform = `translateY(${dy}px)`; };
    const end = e => {
      if(!active){ active = false; return; }
      active = false;
      const dy = e.changedTouches[0].clientY - startY;
      const dt = Date.now() - startT;
      drawer.style.transform = '';
      if(dy > 120 || (dy > 40 && dt < 300)) closeAll();
    };
    drawer.addEventListener('touchstart', begin, { passive:true });
    drawer.addEventListener('touchmove', move, { passive:true });
    drawer.addEventListener('touchend', end);
  })();

  /* accès admin discret : appui long (1s) sur le logo du pied de page */
  const ftLogo = el('ftLogo');
  if(ftLogo){
    let timer;
    const go = () => { location.href = 'admin.html'; };
    const start = () => { timer = setTimeout(go, 1000); };
    const stop  = () => clearTimeout(timer);
    ftLogo.addEventListener('mousedown', start);
    ftLogo.addEventListener('touchstart', start, { passive:true });
    ['mouseup','mouseleave','touchend','touchmove','touchcancel'].forEach(ev => ftLogo.addEventListener(ev, stop));
  }

  updateFooterInfo();
}

function bindSearch(){
  const input = el('searchInput');
  const form = el('searchForm');
  const sg = el('suggest');
  if(!input) return;

  if(!isProductPage && filterState.search) input.value = filterState.search;

  if(isProductPage){
    if(form) form.addEventListener('submit', e => {
      e.preventDefault();
      const q = input.value.trim();
      location.href = 'index.html' + (q ? '?q=' + encodeURIComponent(q) : '');
    });
    return;
  }

  input.addEventListener('input', renderSuggest);
  if(form) form.addEventListener('submit', e => { e.preventDefault(); runSearch(); });
  if(sg) sg.addEventListener('click', e => {
    if(e.target.closest('.sg-item')){ sg.classList.remove('open'); input.blur(); }
  });
  document.addEventListener('click', e => {
    if(!e.target.closest('.hd-search') && !e.target.closest('#suggest')) sg && sg.classList.remove('open');
  });
}

function updateFooterInfo(){
  const ship = el('ftShipCost');
  if(ship) ship.textContent = `Niamey : ${money(SHIPPING)} — sous 24h`;
  const free = el('ftFreeFrom');
  if(free) free.textContent = `Offerte dès ${money(FREE_FROM)}`;
}

/* =======================================================================
   BOUTIQUE (index)
   ======================================================================= */
function bindStorefront(){
  const heroArrow = el('heroArrow');
  if(heroArrow) heroArrow.addEventListener('click', () => {
    const header = document.querySelector('header');
    if(header) header.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  const logo = el('hdLogo');
  if(logo) logo.addEventListener('click', e => {
    if(location.hash || location.search){
      e.preventDefault();
      history.replaceState(null, '', location.pathname);
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  });

  /* glisser manuellement sur les rangées */
  document.querySelectorAll('.scroll-row').forEach(row => {
    let down = false, startX = 0, startScroll = 0;
    const begin = x => { down = true; row.classList.add('dragging'); startX = x; startScroll = row.scrollLeft; };
    const move  = x => { if(down) row.scrollLeft = startScroll - (x - startX); };
    const stop  = () => { down = false; row.classList.remove('dragging'); };
    row.addEventListener('mousedown', e => begin(e.pageX));
    row.addEventListener('mousemove', e => move(e.pageX));
    row.addEventListener('mouseup', stop);
    row.addEventListener('mouseleave', stop);
    row.addEventListener('touchstart', e => begin(e.touches[0].pageX), { passive:true });
    row.addEventListener('touchmove',  e => move(e.touches[0].pageX),  { passive:true });
    row.addEventListener('touchend', stop);
  });

}

/* =======================================================================
   ANCIENS LIENS (#p=, #cat=)
   ======================================================================= */
function handleHash(){
  const product = location.hash.match(/^#p=(\d+)$/);
  if(product && !isProductPage){
    location.replace(`product.html?id=${product[1]}`);
    return true;
  }
  const cat = location.hash.match(/^#cat=([a-z0-9-]+)$/i);
  if(cat && !isProductPage){
    applyCategory(cat[1], false);
    return true;
  }
  return false;
}

window.addEventListener('hashchange', () => { if(!isProductPage) handleHash(); });

/* =======================================================================
   DÉMARRAGE
   ======================================================================= */
/* panneaux fermés : on retire leurs liens de l'ordre de tabulation */
['drawer', 'authModal'].forEach(id => {
  const node = el(id);
  if(node){
    node.setAttribute('inert', '');
    node.setAttribute('aria-hidden', 'true');
  }
});
updateAcctLabel();
refreshCart();
bindCommon();

if(isProductPage){
  /* le rendu de la fiche est géré par js/product.js */
} else {
  const params = new URLSearchParams(location.search);
  if(params.has('q')) filterState.search = params.get('q');

  handleHash();
  renderGrid();
  renderTrend();
  renderDepts();
  bindDepts();
  renderRecent();
  bindStorefront();
  updateIndexSeo();

  cart = cart.filter(l => byId(l.id));
  saveCart();
}

function updateIndexSeo(){
  const base = siteBase();
  if(!base || isProductPage) return;
  const url = base + '/';
  setCanonical(url);
  setMeta('og:url', url, true);
  setMeta('og:site_name', SITE_NAME, true);
  setMeta('og:locale', 'fr_FR', true);
  setMeta('twitter:card', 'summary_large_image');
  setMeta('og:image', base + '/images/nb530.webp', true);
}
