/* YOUNGTHUG — application d'administration
   Page dédiée : admin.html. S'appuie sur js/core.js (données, stock, stockage).
   Avec le backend, le code est vérifié côté serveur (cookie de session).
   Sans backend, l'ancien verrou local reste disponible par compatibilité. */
'use strict';

(function(){

  const ADMIN_PIN   = '2727'; // utilisé uniquement en mode site statique
  const SESSION_KEY = 'yt_admin_session';
  const EXPORT_KEY  = 'yt_last_export';
  const SAVED_KEY   = 'yt_saved_at';
  const ACTIVITY_KEY= 'yt_activity';
  const MAX_IMAGES  = 6;

  const $ = id => document.getElementById(id);
  const API_ON = !!(window.YT_DATA && window.YT_DATA.api === true);

  /* =========================================================
     ÉTAT
     ========================================================= */
  let unlocked = !API_ON && (() => {
    try{ return sessionStorage.getItem(SESSION_KEY) === '1'; }catch(e){ return false; }
  })();

  let orders = [];
  let orderStatusFilter = 'all';

  let route = 'overview';
  let pendingNewProduct = false;
  let draft = null;
  let drawerDirty = false;
  let saveTimer = null;
  let confirmResolve = null;
  let editingId = null;

  const stockFilter = { q:'', status:'all', cat:'all', sort:'name', selected:new Set() };
  const productFilter = { q:'', cat:'all', status:'all', sort:'new' };

  let activity = store.get(ACTIVITY_KEY) || [];

  /* =========================================================
     HELPERS
     ========================================================= */
  const clampQty = v => Math.max(0, Math.min(999, parseInt(v, 10) || 0));

  function pillFor(n){
    if(n === 0) return { cls:'pill out', text:'Épuisé' };
    if(n <= LOW_STOCK) return { cls:'pill low', text:n + ' pcs' };
    return { cls:'pill', text:n + ' pcs' };
  }

  function setPill(node, n){
    if(!node) return;
    const p = pillFor(n);
    node.className = p.cls;
    node.textContent = p.text;
  }

  function statusOf(p){
    const t = totalStock(p.id);
    return t === 0 ? 'out' : (t <= LOW_STOCK ? 'low' : 'ok');
  }

  function thumbHTML(p){
    const im = (p.images && p.images[0]) || null;
    const src = im ? safeImg(im.thumb || im.src) : '';
    if(!src) return `<span>${escape((p.mono || p.name || '?').slice(0, 5))}</span>`;
    return `<img src="${escapeAttr(src)}" alt="" loading="lazy" decoding="async">`;
  }

  function fmtDate(ts){
    if(!ts) return '—';
    const d = new Date(Number(ts));
    if(isNaN(d.getTime())) return '—';
    return d.toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
  }

  function catOptions(sel){
    return [
      `<option value="all"${sel === 'all' ? ' selected' : ''}>Toutes les catégories</option>`,
      ...categories.map(c => `<option value="${escapeAttr(c.id)}"${sel === c.id ? ' selected' : ''}>${escape(c.name)}</option>`)
    ].join('');
  }

  function logActivity(text){
    activity.unshift({ t: Date.now(), text });
    activity = activity.slice(0, 8);
    store.set(ACTIVITY_KEY, activity);
  }

  /* =========================================================
     ÉTAT DE SAUVEGARDE / EXPORT
     ========================================================= */
  function setSaveState(kind, text){
    const node = $('saveState');
    if(!node) return;
    node.classList.toggle('saving', kind === 'saving');
    node.classList.toggle('error', kind === 'error');
    const span = node.querySelector('span');
    if(span) span.textContent = text;
  }

  function exportStamp(){
    /* Avec le serveur, tout est publié dès l'enregistrement. */
    if(API_ON) return Number(currentVersion) || 0;
    return Number(store.get(EXPORT_KEY)) || 0;
  }

  function baselineVersion(){
    const exported = exportStamp();
    if(exported) return exported;
    return Number(window.YT_DATA && window.YT_DATA.version) || 0;
  }

  function updateExportState(){
    const dirty = Number(currentVersion) > baselineVersion();
    const dot = $('exportDot');
    const hint = $('exportHint');
    if(dot) dot.hidden = !dirty;
    if(hint){
      hint.textContent = dirty
        ? 'Modifications non publiées — exporte le fichier.'
        : 'Tout est publié.';
      hint.classList.toggle('warn', dirty);
    }
  }

  function saveNow(){
    clearTimeout(saveTimer);
    saveTimer = null;
    const ok = saveData();
    if(ok){
      store.set(SAVED_KEY, Date.now());
      setSaveState('ok', 'Enregistré');
    }else{
      setSaveState('error', 'Mémoire pleine');
    }
    updateExportState();
    return ok;
  }

  function scheduleSave(){
    setSaveState('saving', 'Modification…');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      const ok = saveData();
      if(ok){
        store.set(SAVED_KEY, Date.now());
        setSaveState('ok', 'Enregistré');
      }else{
        setSaveState('error', 'Mémoire pleine');
      }
      updateExportState();
    }, 450);
  }

  /* =========================================================
     CONNEXION / VERROUILLAGE
     ========================================================= */
  function showLogin(){
    $('app').hidden = true;
    $('login').hidden = false;
    const err = $('loginErr');
    if(err) err.textContent = '';
    setTimeout(() => { const pin = $('pin'); if(pin) pin.focus(); }, 80);
  }

  function enterApp(){
    $('login').hidden = true;
    $('app').hidden = false;
    try{ sessionStorage.setItem(SESSION_KEY, '1'); }catch(e){}
    unlocked = true;
    renderRoute();
  }

  async function tryUnlock(){
    const pin = $('pin');
    const err = $('loginErr');
    const value = pin.value.trim();
    if(!value){
      if(err) err.textContent = 'Entre ton code.';
      pin.focus();
      return;
    }

    if(API_ON){
      const btn = $('loginBtn');
      if(err) err.textContent = '';
      btn.disabled = true;
      btn.textContent = 'Connexion…';
      try{
        const res = await fetch('/api/login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: value })
        });
        const json = await res.json().catch(() => ({}));
        if(!res.ok) throw new Error(json.error || 'Code incorrect.');
        pin.value = '';
        enterApp();
        toast('Bienvenue dans l’espace administrateur', true);
      }catch(e){
        if(err) err.textContent = e.message || 'Serveur injoignable.';
        pin.value = '';
        pin.focus();
      }finally{
        btn.disabled = false;
        btn.textContent = 'Déverrouiller';
      }
      return;
    }

    /* Mode statique : ancien comportement local. */
    if(value === ADMIN_PIN){
      if(err) err.textContent = '';
      pin.value = '';
      enterApp();
      toast('Bienvenue dans l’espace administrateur', true);
    }else{
      if(err) err.textContent = 'Code incorrect.';
      pin.value = '';
      pin.focus();
    }
  }

  function lock(){
    if(API_ON){
      fetch('/api/logout', { method:'POST', credentials:'same-origin' }).catch(() => {});
    }
    try{ sessionStorage.removeItem(SESSION_KEY); }catch(e){}
    unlocked = false;
    closeConfirm(false);
    closeDrawer(true);
    showLogin();
    toast('Espace administrateur verrouillé');
  }

  /* =========================================================
     ROUTAGE
     ========================================================= */
  const ROUTES = {
    overview:   { title:"Vue d'ensemble", sub:'État de la boutique', render:renderOverview },
    orders:     { title:'Commandes',      sub:'Commandes reçues et stock réservé', render:renderOrders },
    stock:      { title:'Stock',          sub:'Quantités par taille et par modèle', render:renderStock },
    products:   { title:'Produits',       sub:'Catalogue et fiches produits', render:renderProducts },
    categories: { title:'Catégories',     sub:'Organisation du catalogue', render:renderCategories },
    settings:   { title:'Réglages',       sub:'Boutique, données et publication', render:renderSettings }
  };

  function currentRoute(){
    const m = location.hash.match(/^#\/([a-z-]+)$/);
    return (m && ROUTES[m[1]]) ? m[1] : 'overview';
  }

  function renderRoute(){
    if(!unlocked) return;
    route = currentRoute();
    document.querySelectorAll('.nav a').forEach(a => {
      const on = a.dataset.route === route;
      a.classList.toggle('active', on);
      if(on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    const def = ROUTES[route];
    $('viewTitle').textContent = def.title;
    $('viewSub').textContent = def.sub;
    def.render();
    updateExportState();
    if(pendingNewProduct && route === 'products'){
      pendingNewProduct = false;
      setTimeout(() => openDrawer(null), 0);
    }
  }

  function goNewProduct(){
    if(route === 'products'){ openDrawer(null); return; }
    pendingNewProduct = true;
    location.hash = '#/products';
  }

  /* =========================================================
     COMMANDES (serveur)
     ========================================================= */
  const ORDER_LABELS = {
    pending:'À traiter', confirmed:'Confirmée', completed:'Terminée', cancelled:'Annulée'
  };
  const ORDER_CLASSES = {
    pending:'pill low', confirmed:'pill', completed:'pill neutral', cancelled:'pill out'
  };

  async function loadOrders(){
    if(!API_ON) return [];
    const res = await fetch('/api/orders', { credentials:'same-origin' });
    const json = await res.json().catch(() => ({}));
    if(!res.ok) throw new Error(json.error || 'Impossible de charger les commandes.');
    orders = json.orders || [];
    return orders;
  }

  function orderRowHTML(o){
    const lines = (o.lines || []).map(l =>
      `<div class="cr-line"><span>${escape(l.name)} · ${escape(sizeLabel(l.size))}${l.model ? ' · ' + escape(l.model) : ''} × ${l.qty}</span><span>${escape(money(l.total || 0))}</span></div>`
    ).join('');
    const customer = [o.customer && o.customer.name, o.customer && o.customer.phone]
      .filter(Boolean).map(escape).join(' · ') || 'Client WhatsApp';
    const actions = [];
    if(o.status === 'pending') {
      actions.push(`<button class="btn small" type="button" data-order-status="confirmed" data-ref="${escapeAttr(o.ref)}">Confirmer</button>`);
      actions.push(`<button class="btn small ghost" type="button" data-order-status="cancelled" data-ref="${escapeAttr(o.ref)}">Annuler</button>`);
    }
    if(o.status === 'confirmed') {
      actions.push(`<button class="btn small ghost" type="button" data-order-status="completed" data-ref="${escapeAttr(o.ref)}">Terminer</button>`);
      actions.push(`<button class="btn small ghost" type="button" data-order-status="cancelled" data-ref="${escapeAttr(o.ref)}">Annuler</button>`);
    }
    return `<div class="panel order-card">
      <div class="panel-head">
        <div><h3>${escape(o.ref)}</h3><span>${escape(fmtDate(o.createdAt))} · ${customer}</span></div>
        <span class="${ORDER_CLASSES[o.status] || 'pill neutral'}">${escape(ORDER_LABELS[o.status] || o.status)}</span>
      </div>
      <div class="order-lines">
        ${lines}
        <div class="cr-line"><span>Livraison Niamey</span><span>${o.ship === 0 ? 'Offerte' : escape(money(o.ship))}</span></div>
        <div class="cr-tot"><span>Total</span><span>${escape(money(o.grand))}</span></div>
      </div>
      ${actions.length ? `<div class="order-actions">${actions.join('')}</div>` : ''}
    </div>`;
  }

  function renderOrderList(){
    const box = $('view').querySelector('.order-list');
    if(!box) return;
    const list = orderStatusFilter === 'all'
      ? orders : orders.filter(o => o.status === orderStatusFilter);
    box.innerHTML = list.length
      ? list.map(orderRowHTML).join('')
      : `<div class="panel"><div class="empty"><b>Aucune commande</b>Les commandes passées via WhatsApp apparaîtront ici.</div></div>`;
  }

  function renderOrders(){
    const view = $('view');
    if(!API_ON){
      view.innerHTML = `<section class="section"><div class="panel"><div class="empty"><b>Mode statique</b>Les commandes sont enregistrées par le serveur. Démarre le backend Node.js pour les voir ici.</div></div></section>`;
      return;
    }
    view.innerHTML = `<section class="section">
      <div class="section-head">
        <div><h2>Commandes</h2><p>Stock réservé à la création, rendu en cas d'annulation.</p></div>
        <button class="btn small" type="button" data-orders-refresh>Actualiser</button>
      </div>
      <div class="order-filters">
        ${['all','pending','confirmed','completed','cancelled'].map(s =>
          `<button class="btn small ${orderStatusFilter === s ? '' : 'ghost'}" type="button" data-order-filter="${s}">${s === 'all' ? 'Toutes' : escape(ORDER_LABELS[s])}</button>`
        ).join('')}
      </div>
      <div class="order-list"><div class="empty">Chargement…</div></div>
    </section>`;
    loadOrders().then(() => { if(route === 'orders') renderOrderList(); })
      .catch(err => {
        const n = view.querySelector('.order-list');
        if(n) n.innerHTML = `<div class="empty"><b>Erreur</b>${escape(err.message)}</div>`;
      });
  }

  async function updateOrderStatus(ref, status){
    try{
      const res = await fetch('/api/orders/' + encodeURIComponent(ref), {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const json = await res.json().catch(() => ({}));
      if(!res.ok) throw new Error(json.error || 'Erreur serveur.');
      if(json.stock) stock = json.stock;
      toast('Commande mise à jour', true);
      renderOrders();
    }catch(err){ toast(err.message || 'Erreur'); }
  }

  /* =========================================================
     VUE D'ENSEMBLE
     ========================================================= */
  function renderOverview(){
    const total = products.reduce((n, p) => n + totalStock(p.id), 0);
    const low = products.filter(p => statusOf(p) === 'low').length;
    const out = products.filter(p => statusOf(p) === 'out').length;
    const value = products.reduce((n, p) => n + effectivePrice(p) * totalStock(p.id), 0);

    const alerts = products
      .filter(p => statusOf(p) !== 'ok')
      .sort((a, b) => (statusOf(a) === 'out' ? 0 : 1) - (statusOf(b) === 'out' ? 0 : 1));

    const alertsHTML = alerts.length ? alerts.slice(0, 6).map(p => {
      const st = statusOf(p);
      const pill = pillFor(totalStock(p.id));
      const models = p.models && p.models.length ? ` · ${p.models.length} modèles` : '';
      return `<div class="alert-row">
        <div class="thumb">${thumbHTML(p)}</div>
        <div class="meta"><b>${escape(p.name)}</b><span>${escape(catOf(p))}${models}${st === 'out' ? ' · rupture' : ' · stock faible'}</span></div>
        <span class="${pill.cls}">${pill.text}</span>
        <button class="btn small ghost" type="button" data-go-stock>Réapprovisionner</button>
      </div>`;
    }).join('') : `<div class="empty"><b>Tout est en ordre</b>Aucun produit en rupture ou en stock faible.</div>`;

    const logHTML = activity.length
      ? `<ul class="log">${activity.map(a => `<li><time>${escape(fmtDate(a.t))}</time><span>${escape(a.text)}</span></li>`).join('')}</ul>`
      : `<div class="empty">Aucune modification enregistrée pour l'instant.</div>`;

    $('view').innerHTML = `
      <section class="section">
        <div class="kpis">
          <div class="kpi good"><b>${total}</b><span>pièces en stock</span><small>${products.length} produit${products.length > 1 ? 's' : ''}</small></div>
          <div class="kpi warn"><b>${low}</b><span>stock faible</span><small>seuil ${LOW_STOCK} pièces</small></div>
          <div class="kpi dead"><b>${out}</b><span>en rupture</span><small>à réapprovisionner</small></div>
          <div class="kpi"><b>${escape(money(value))}</b><span>valeur du stock</span><small>prix de vente</small></div>
        </div>
      </section>

      <div class="two-col">
        <section class="section">
          <div class="section-head">
            <div><h2>À traiter</h2><p>Produits en rupture ou proches de l'être.</p></div>
            <a class="link" href="#/stock">Voir le stock</a>
          </div>
          <div class="panel">${alertsHTML}</div>
        </section>

        <div>
          <section class="section">
            <div class="section-head"><div><h2>Actions rapides</h2></div></div>
            <div class="panel panel-pad">
              <div class="quick">
                <button class="btn" type="button" data-new-product>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                  Ajouter un produit
                </button>
                <a class="btn" href="#/orders">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h7M9 17h5"/></svg>
                  Voir les commandes
                </a>
                <button class="btn" type="button" data-export>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 21h16"/></svg>
                  Exporter les données
                </button>
                <a class="btn" href="#/stock">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/></svg>
                  Gérer le stock
                </a>
                <a class="btn" href="index.html">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 12l9-9 9 9"/><path d="M5 10v10h14V10"/></svg>
                  Voir la boutique
                </a>
              </div>
            </div>
          </section>

          <section class="section">
            <div class="section-head">
              <div><h2>Dernières modifications</h2><p>Journal local de cet appareil.</p></div>
            </div>
            <div class="panel">${logHTML}</div>
          </section>
        </div>
      </div>`;
  }

  /* =========================================================
     STOCK
     ========================================================= */
  const allKeys = p => p.models && p.models.length
    ? p.models.flatMap(m => (m.sizes || []).map(s => [s, m.k]))
    : ((p.sizes && p.sizes.length ? p.sizes : ['Taille unique']).map(s => [s, null]));

  function stepperHTML(p, size, mk, n){
    const label = escape(size);
    const aria = escapeAttr('Stock ' + p.name + ' ' + size + (mk ? ' ' + mk : ''));
    return `<div class="stepper${n === 0 ? ' zero' : ''}">
      <label>${label}</label>
      <button type="button" data-step="-1" aria-label="Diminuer ${aria}">−</button>
      <input type="number" min="0" max="999" inputmode="numeric" value="${n}" data-stock-input data-pid="${escapeAttr(p.id)}" data-size="${escapeAttr(size)}" data-model="${escapeAttr(mk || '')}" aria-label="${aria}">
      <button type="button" data-step="1" aria-label="Augmenter ${aria}">+</button>
    </div>`;
  }

  function stockRowHTML(p){
    const t = totalStock(p.id);
    const st = statusOf(p);
    const p2 = pillFor(t);
    const meta = `${escape(catOf(p))} · ${escape(money(effectivePrice(p)))}${p.models && p.models.length ? ' · ' + p.models.length + ' modèles' : ''}`;
    let body;
    if(p.models && p.models.length){
      body = p.models.map(m => {
        const mt = modelStock(p, m);
        const mp = pillFor(mt);
        return `<div class="st-model">
          <div class="st-model-head">
            <b>${escape(m.n)}</b>
            <span class="${mp.cls}" data-total="${escapeAttr(p.id)}::${escapeAttr(m.k)}">${mp.text}</span>
          </div>
          <div class="st-sizes">
            ${(m.sizes || []).map(s => stepperHTML(p, s, m.k, stockOf(p.id, s, m.k))).join('')}
          </div>
        </div>`;
      }).join('');
    }else{
      body = `<div class="st-sizes">${(p.sizes && p.sizes.length ? p.sizes : ['Taille unique'])
        .map(s => stepperHTML(p, s, null, stockOf(p.id, s, null))).join('')}</div>`;
    }
    return `<div class="st-row${st === 'out' ? ' is-out' : ''}" data-pid="${escapeAttr(p.id)}">
      <div class="st-main">
        <input class="st-check" type="checkbox" data-select="${escapeAttr(p.id)}"${stockFilter.selected.has(String(p.id)) ? ' checked' : ''} aria-label="Sélectionner ${escapeAttr(p.name)}">
        <div class="st-thumb">${thumbHTML(p)}</div>
        <div class="st-meta"><b>${escape(p.name)}</b><span>${meta}</span></div>
        <div class="st-total"><span class="${p2.cls}" data-total="${escapeAttr(p.id)}">${p2.text}</span></div>
      </div>
      ${body}
    </div>`;
  }

  function renderStock(){
    const q = stockFilter.q.trim().toLowerCase();
    let list = products.filter(p => {
      if(stockFilter.cat !== 'all' && p.catId !== stockFilter.cat) return false;
      if(stockFilter.status !== 'all' && statusOf(p) !== stockFilter.status) return false;
      if(!q) return true;
      return p.name.toLowerCase().includes(q)
        || catOf(p).toLowerCase().includes(q)
        || (p.models || []).some(m => m.n.toLowerCase().includes(q));
    });
    if(stockFilter.sort === 'stock') list = [...list].sort((a, b) => totalStock(a.id) - totalStock(b.id));
    else if(stockFilter.sort === 'price') list = [...list].sort((a, b) => effectivePrice(a) - effectivePrice(b));
    else list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'fr'));

    const counts = {
      all: products.length,
      ok: products.filter(p => statusOf(p) === 'ok').length,
      low: products.filter(p => statusOf(p) === 'low').length,
      out: products.filter(p => statusOf(p) === 'out').length
    };
    const chip = (key, label) => `<button type="button" class="chip${stockFilter.status === key ? ' active' : ''}" data-status="${key}">${label}<span class="n">${counts[key]}</span></button>`;

    $('view').innerHTML = `
      <div class="toolbar">
        <div class="search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.6" y2="16.6"/></svg>
          <input type="search" id="stockSearch" placeholder="Rechercher un article, un modèle…" value="${escapeAttr(stockFilter.q)}" aria-label="Rechercher dans le stock">
          <kbd>/</kbd>
        </div>
        <div class="chips">
          ${chip('all', 'Tous')}
          ${chip('ok', 'En stock')}
          ${chip('low', 'Faible')}
          ${chip('out', 'Épuisé')}
        </div>
        <select class="select" id="stockCat" aria-label="Filtrer par catégorie">${catOptions(stockFilter.cat)}</select>
        <select class="select" id="stockSort" aria-label="Trier le stock">
          <option value="name"${stockFilter.sort === 'name' ? ' selected' : ''}>Nom A–Z</option>
          <option value="stock"${stockFilter.sort === 'stock' ? ' selected' : ''}>Stock croissant</option>
          <option value="price"${stockFilter.sort === 'price' ? ' selected' : ''}>Prix croissant</option>
        </select>
      </div>

      <div class="bulkbar" id="bulkbar"${stockFilter.selected.size ? '' : ' hidden'}>
        <b id="bulkCount">${stockFilter.selected.size} sélectionné${stockFilter.selected.size > 1 ? 's' : ''}</b>
        <button class="btn small ghost" type="button" data-bulk="zero">Tout à 0</button>
        <button class="btn small ghost" type="button" data-bulk="five">Tout à 5</button>
        <span>Définir</span>
        <input type="number" id="bulkVal" min="0" max="999" value="5" aria-label="Quantité à appliquer">
        <button class="btn small primary" type="button" data-bulk="set">Appliquer</button>
        <div class="spacer"></div>
        <button class="btn small ghost" type="button" data-bulk="clear">Désélectionner</button>
      </div>

      <div class="stock-list">
        ${list.length ? list.map(stockRowHTML).join('') : `<div class="empty"><b>Aucun article ne correspond</b>Essaie un autre mot, une autre catégorie ou un autre filtre.</div>`}
      </div>`;
  }

  function updateStockTotals(){
    document.querySelectorAll('[data-total]').forEach(node => {
      const key = node.dataset.total;
      if(key.includes('::')){
        const [pid, mk] = key.split('::');
        const p = byId(pid);
        const m = p && (p.models || []).find(x => x.k === mk);
        setPill(node, m ? modelStock(p, m) : 0);
      }else{
        setPill(node, totalStock(key));
      }
    });
    document.querySelectorAll('.st-row[data-pid]').forEach(row => {
      row.classList.toggle('is-out', totalStock(row.dataset.pid) === 0);
    });
  }

  function setStock(pid, size, mk, value){
    pid = String(pid);
    stock[pid] = stock[pid] || {};
    stock[pid][skey(size, mk || null)] = clampQty(value);
    updateStockTotals();
    scheduleSave();
  }

  function updateBulkBar(){
    const bar = $('bulkbar');
    if(!bar) return;
    bar.hidden = stockFilter.selected.size === 0;
    const label = $('bulkCount');
    if(label) label.textContent = stockFilter.selected.size + ' sélectionné' + (stockFilter.selected.size > 1 ? 's' : '');
  }

  function selectedProducts(){
    return products.filter(p => stockFilter.selected.has(String(p.id)));
  }

  function applyBulk(mode, value){
    const list = selectedProducts();
    if(!list.length) return;
    list.forEach(p => {
      stock[p.id] = stock[p.id] || {};
      allKeys(p).forEach(([s, mk]) => {
        stock[p.id][skey(s, mk)] = mode === 'zero' ? 0 : mode === 'five' ? 5 : clampQty(value);
      });
    });
    saveNow();
    logActivity('Stock modifié en lot (' + list.length + ' produit' + (list.length > 1 ? 's' : '') + ')');
    renderStock();
    toast('Stock mis à jour', true);
  }

  /* =========================================================
     PRODUITS
     ========================================================= */
  function renderProducts(){
    const q = productFilter.q.trim().toLowerCase();
    let list = products.filter(p => {
      if(productFilter.cat !== 'all' && p.catId !== productFilter.cat) return false;
      if(productFilter.status !== 'all' && statusOf(p) !== productFilter.status) return false;
      if(!q) return true;
      return p.name.toLowerCase().includes(q) || catOf(p).toLowerCase().includes(q);
    });
    if(productFilter.sort === 'price-asc') list = [...list].sort((a, b) => effectivePrice(a) - effectivePrice(b));
    else if(productFilter.sort === 'price-desc') list = [...list].sort((a, b) => effectivePrice(b) - effectivePrice(a));
    else if(productFilter.sort === 'stock') list = [...list].sort((a, b) => totalStock(b.id) - totalStock(a.id));
    else if(productFilter.sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    else list = [...list].sort((a, b) => b.id - a.id);

    const rows = list.map(p => {
      const t = totalStock(p.id);
      const pill = pillFor(t);
      const variants = p.models && p.models.length
        ? `${p.models.length} modèles`
        : `${(p.sizes || []).length || 1} taille${(p.sizes || []).length > 1 ? 's' : ''}`;
      return `<tr data-open-product="${escapeAttr(p.id)}">
        <td>
          <div class="cell-product">
            <div class="st-thumb">${thumbHTML(p)}</div>
            <div><b>${escape(p.name)}</b><span>${variants}</span></div>
          </div>
        </td>
        <td class="hide-m">${escape(catOf(p))}</td>
        <td class="num">${escape(money(effectivePrice(p)))}</td>
        <td class="num">${t}</td>
        <td><span class="${pill.cls}">${pill.text}</span></td>
        <td>
          <div class="actions">
            <button class="btn small ghost" type="button" data-edit="${escapeAttr(p.id)}">Modifier</button>
            <button class="icon-btn" type="button" data-del="${escapeAttr(p.id)}" aria-label="Supprimer ${escapeAttr(p.name)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>
            </button>
          </div>
        </td>
      </tr>`;
    }).join('');

    $('view').innerHTML = `
      <div class="toolbar">
        <div class="search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.6" y2="16.6"/></svg>
          <input type="search" id="productSearch" placeholder="Rechercher un produit…" value="${escapeAttr(productFilter.q)}" aria-label="Rechercher un produit">
        </div>
        <select class="select" id="productCat" aria-label="Filtrer par catégorie">${catOptions(productFilter.cat)}</select>
        <select class="select" id="productStatus" aria-label="Filtrer par statut">
          <option value="all"${productFilter.status === 'all' ? ' selected' : ''}>Tous les statuts</option>
          <option value="ok"${productFilter.status === 'ok' ? ' selected' : ''}>En stock</option>
          <option value="low"${productFilter.status === 'low' ? ' selected' : ''}>Stock faible</option>
          <option value="out"${productFilter.status === 'out' ? ' selected' : ''}>Épuisé</option>
        </select>
        <select class="select" id="productSort" aria-label="Trier les produits">
          <option value="new"${productFilter.sort === 'new' ? ' selected' : ''}>Plus récents</option>
          <option value="name"${productFilter.sort === 'name' ? ' selected' : ''}>Nom A–Z</option>
          <option value="price-asc"${productFilter.sort === 'price-asc' ? ' selected' : ''}>Prix croissant</option>
          <option value="price-desc"${productFilter.sort === 'price-desc' ? ' selected' : ''}>Prix décroissant</option>
          <option value="stock"${productFilter.sort === 'stock' ? ' selected' : ''}>Stock décroissant</option>
        </select>
        <div class="spacer"></div>
        <button class="btn primary" type="button" id="addProduct">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          Nouveau produit
        </button>
      </div>

      <div class="panel">
        <table class="table">
          <thead><tr><th>Produit</th><th class="hide-m">Catégorie</th><th>Prix</th><th>Stock</th><th>Statut</th><th></th></tr></thead>
          <tbody>
            ${rows || `<tr><td colspan="6"><div class="empty"><b>Aucun produit</b>Ajoute ton premier article pour commencer.</div></td></tr>`}
          </tbody>
        </table>
      </div>`;
  }

  /* =========================================================
     CATÉGORIES
     ========================================================= */
  function renderCategories(){
    const rows = categories.map(c => {
      const nb = products.filter(p => p.catId === c.id).length;
      return `<tr>
        <td><input class="cat-name-input" data-cat-name="${escapeAttr(c.id)}" value="${escapeAttr(c.name)}" aria-label="Nom de la catégorie ${escapeAttr(c.name)}"></td>
        <td><code>${escape(c.id)}</code></td>
        <td class="num">${nb}</td>
        <td>
          <div class="actions">
            <button class="btn small ghost" type="button" data-cat-save="${escapeAttr(c.id)}">Enregistrer</button>
            <button class="btn small danger" type="button" data-cat-del="${escapeAttr(c.id)}"${nb ? ' disabled title="Catégorie utilisée par des produits"' : ''}>Supprimer</button>
          </div>
        </td>
      </tr>`;
    }).join('');

    $('view').innerHTML = `
      <div class="panel">
        <table class="table">
          <thead><tr><th>Catégorie</th><th>Identifiant</th><th>Produits</th><th></th></tr></thead>
          <tbody>${rows || `<tr><td colspan="4"><div class="empty"><b>Aucune catégorie</b>Ajoute une catégorie pour classer tes produits.</div></td></tr>`}</tbody>
        </table>
      </div>
      <div class="cat-add">
        <input type="text" id="catNew" placeholder="Nom de la nouvelle catégorie" aria-label="Nom de la nouvelle catégorie">
        <button class="btn primary" type="button" data-cat-add>Ajouter</button>
      </div>
      <p class="hint">Une catégorie ne peut pas être supprimée tant qu'elle contient des produits. Renommer une catégorie met à jour tous ses produits.</p>`;
  }

  function addCategory(){
    const input = $('catNew');
    const name = input.value.trim();
    if(!name){ toast('Entre un nom de catégorie'); input.focus(); return; }
    const id = slugify(name);
    if(categories.some(c => c.id === id)){ toast('Cette catégorie existe déjà'); return; }
    categories.push({ id, name });
    saveNow();
    logActivity('Catégorie ajoutée : ' + name);
    renderCategories();
    toast('Catégorie ajoutée', true);
  }

  function saveCategory(id){
    const input = document.querySelector(`[data-cat-name="${id}"]`);
    const c = categories.find(x => x.id === id);
    if(!input || !c) return;
    const name = input.value.trim();
    if(!name){ toast('Le nom est requis'); input.focus(); return; }
    if(name === c.name) return;
    const nid = slugify(name);
    if(categories.some(x => x.id === nid && x.id !== id)){ toast('Ce nom est déjà utilisé'); return; }
    const oldId = c.id;
    c.id = nid;
    c.name = name;
    products.forEach(p => { if(p.catId === oldId) p.catId = nid; });
    const savedFilter = store.get('yt_filter');
    if(savedFilter && savedFilter.cat === oldId){ savedFilter.cat = nid; store.set('yt_filter', savedFilter); }
    saveNow();
    logActivity('Catégorie renommée : ' + name);
    renderCategories();
    toast('Catégorie renommée', true);
  }

  async function deleteCategory(id){
    const c = categories.find(x => x.id === id);
    if(!c) return;
    const nb = products.filter(p => p.catId === c.id).length;
    if(nb > 0){ toast(`Impossible : ${nb} produit${nb > 1 ? 's' : ''} utilise${nb > 1 ? 'nt' : ''} cette catégorie`); return; }
    const ok = await askConfirm('Supprimer la catégorie', `Supprimer « ${c.name} » ? Cette action est définitive après export.`, 'Supprimer');
    if(!ok) return;
    categories = categories.filter(x => x.id !== id);
    const savedFilter = store.get('yt_filter');
    if(savedFilter && savedFilter.cat === id){ savedFilter.cat = 'all'; store.set('yt_filter', savedFilter); }
    saveNow();
    logActivity('Catégorie supprimée : ' + c.name);
    renderCategories();
    toast('Catégorie supprimée', true);
  }

  /* =========================================================
     TIROIR PRODUIT
     ========================================================= */
  function newDraft(){
    return {
      id:null,
      name:'',
      catId: categories[0] ? categories[0].id : '',
      price:'',
      promo:'',
      old:'',
      desc:'',
      sizes:[],
      stockValues:{},
      models:[],
      images:[],
      badge:null,
      mono:'',
      rating:0,
      reviews:0
    };
  }

  function draftFromProduct(p){
    const d = newDraft();
    d.id = p.id;
    d.name = p.name;
    d.catId = p.catId;
    d.price = p.price;
    d.promo = p.promo != null ? p.promo : '';
    d.old = p.old != null ? p.old : '';
    d.desc = p.desc || '';
    d.sizes = (p.sizes || []).slice();
    d.sizes.forEach(s => { d.stockValues[s] = stockOf(p.id, s, null); });
    d.models = (p.models || []).map(m => ({
      k: m.k,
      n: m.n,
      sizes: (m.sizes || []).slice(),
      stock: (m.sizes || []).reduce((o, s) => { o[s] = stockOf(p.id, s, m.k); return o; }, {}),
      img: m.img || '',
      thumb: m.thumb || m.img || ''
    }));
    d.images = (p.images || []).map(im => ({ src: im.src, thumb: im.thumb || im.src }));
    d.badge = p.badge || null;
    d.mono = p.mono || '';
    d.rating = p.rating || 0;
    d.reviews = p.reviews || 0;
    return d;
  }

  function openDrawer(p){
    draft = p ? draftFromProduct(p) : newDraft();
    editingId = p ? p.id : null;
    drawerDirty = false;
    $('drawerTitle').textContent = p ? 'Modifier le produit' : 'Nouveau produit';
    $('drawerSub').textContent = p
      ? `#${p.id} · ${catOf(p)}`
      : 'Renseigne les informations puis enregistre.';
    $('drawerBack').hidden = false;
    $('drawer').hidden = false;
    document.body.style.overflow = 'hidden';
    renderDrawerBody();
    setTimeout(() => { const n = $('draftName'); if(n) n.focus(); }, 90);
  }

  function closeDrawer(force){
    if(!force && drawerDirty){
      requestCloseDrawer();
      return;
    }
    $('drawer').hidden = true;
    $('drawerBack').hidden = true;
    document.body.style.overflow = '';
    draft = null;
    editingId = null;
    drawerDirty = false;
  }

  async function requestCloseDrawer(){
    if(!draft) return;
    if(drawerDirty){
      const ok = await askConfirm('Abandonner les modifications', 'Les informations saisies dans cette fiche seront perdues.', 'Abandonner');
      if(!ok) return;
    }
    closeDrawer(true);
  }

  function simpleSizeOptions(){
    const base = sizesForCategory(draft.catId);
    return Array.from(new Set([...base, ...draft.sizes]));
  }

  function simpleStepperHTML(size){
    const n = clampQty(draft.stockValues[size] || 0);
    return `<div class="stepper${n === 0 ? ' zero' : ''}">
      <label>${escape(size)}</label>
      <button type="button" data-simple-step="-1" aria-label="Diminuer le stock ${escapeAttr(size)}">−</button>
      <input type="number" min="0" max="999" inputmode="numeric" data-simple-stock data-size="${escapeAttr(size)}" value="${n}" aria-label="Stock ${escapeAttr(size)}">
      <button type="button" data-simple-step="1" aria-label="Augmenter le stock ${escapeAttr(size)}">+</button>
    </div>`;
  }

  function modelStepperHTML(m, size, mi){
    const n = clampQty((m.stock && m.stock[size]) || 0);
    return `<div class="stepper${n === 0 ? ' zero' : ''}">
      <label>${escape(size)}</label>
      <button type="button" data-model-step="-1" data-mi="${mi}" aria-label="Diminuer le stock ${escapeAttr(size)}">−</button>
      <input type="number" min="0" max="999" inputmode="numeric" data-model-stock data-size="${escapeAttr(size)}" value="${n}" aria-label="Stock ${escapeAttr(size)}">
      <button type="button" data-model-step="1" data-mi="${mi}" aria-label="Augmenter le stock ${escapeAttr(size)}">+</button>
    </div>`;
  }

  function modelCardHTML(m, i){
    const options = Array.from(new Set([...sizesForCategory(draft.catId), ...m.sizes]));
    return `<div class="model-card" data-mi="${i}">
      <div class="model-head">
        <b>Modèle ${i + 1}</b>
        <button class="icon-btn" type="button" data-model-del="${i}" aria-label="Supprimer le modèle ${i + 1}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>
        </button>
      </div>
      <div class="model-grid">
        <div class="field"><label>Nom du modèle</label><input type="text" data-model-name value="${escapeAttr(m.n)}" placeholder="Ex. New Balance 530 Blanc"></div>
        <div class="field"><label>Photo (chemin)</label><input type="text" data-model-img value="${escapeAttr(m.img)}" placeholder="images/..."></div>
      </div>
      <div class="model-sizes">
        ${options.map(s => `<label><input type="checkbox" data-model-size value="${escapeAttr(s)}"${m.sizes.includes(s) ? ' checked' : ''}>${escape(s)}</label>`).join('')}
      </div>
      <div class="stock-grid">
        ${m.sizes.length ? m.sizes.map(s => modelStepperHTML(m, s, i)).join('') : '<p class="hint">Coche au moins une taille pour ce modèle.</p>'}
      </div>
      <div class="model-actions">
        <button class="btn small ghost" type="button" data-model-del="${i}">Supprimer ce modèle</button>
      </div>
    </div>`;
  }

  function photosHTML(){
    if(!draft.images.length) return '<p class="hint">Aucune photo pour l\'instant.</p>';
    return draft.images.map((im, i) => `<div class="photo">
      ${i === 0 ? '<span class="main-badge">Principale</span>' : ''}
      <img src="${escapeAttr(safeImg(im.thumb || im.src))}" alt="">
      <div class="photo-tools">
        <button type="button" data-photo="left" data-i="${i}" aria-label="Déplacer la photo vers la gauche">←</button>
        <button type="button" data-photo="right" data-i="${i}" aria-label="Déplacer la photo vers la droite">→</button>
        <button type="button" class="del" data-photo="del" data-i="${i}" aria-label="Supprimer la photo">×</button>
      </div>
    </div>`).join('');
  }

  function renderDrawerBody(){
    if(!draft) return;
    const hasModels = draft.models.length > 0;
    const sizeChecks = simpleSizeOptions().map(s =>
      `<label class="size-opt"><input type="checkbox" data-simple-size value="${escapeAttr(s)}"${draft.sizes.includes(s) ? ' checked' : ''}>${escape(s)}</label>`
    ).join('');

    $('drawerBody').innerHTML = `
      <section class="form-section">
        <h3>Informations</h3>
        <div class="field">
          <label for="draftName">Nom du produit</label>
          <input type="text" id="draftName" value="${escapeAttr(draft.name)}" placeholder="Ex. T-shirt oversize">
        </div>
        <div class="field">
          <label for="draftCat">Catégorie</label>
          <select id="draftCat">
            ${categories.map(c => `<option value="${escapeAttr(c.id)}"${draft.catId === c.id ? ' selected' : ''}>${escape(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="draftDesc">Description</label>
          <textarea id="draftDesc" placeholder="Matière, coupe, détails…">${escape(draft.desc)}</textarea>
        </div>
      </section>

      <section class="form-section">
        <h3>Prix</h3>
        <div class="field-row">
          <div class="field">
            <label for="draftPrice">Prix (F CFA)</label>
            <input type="number" id="draftPrice" min="0" step="500" inputmode="numeric" value="${escapeAttr(draft.price)}">
          </div>
          <div class="field">
            <label for="draftPromo">Prix promo</label>
            <input type="number" id="draftPromo" min="0" step="500" inputmode="numeric" value="${escapeAttr(draft.promo)}" placeholder="Optionnel">
          </div>
        </div>
        <div class="field">
          <label for="draftOld">Ancien prix (barré)</label>
          <input type="number" id="draftOld" min="0" step="500" inputmode="numeric" value="${escapeAttr(draft.old)}" placeholder="Optionnel">
        </div>
      </section>

      <section class="form-section">
        <h3>Photos</h3>
        <div class="photos" id="photoList">${photosHTML()}</div>
        <label class="upload" style="margin-top:10px;">
          <input type="file" id="photoInput" accept="image/*" multiple>
          Choisir des photos (compressées automatiquement)
        </label>
        <div class="field" style="margin-top:10px;">
          <label for="photoPath">Ou ajouter un chemin d'image</label>
          <div style="display:flex; gap:8px;">
            <input type="text" id="photoPath" placeholder="images/mon-produit.webp">
            <button class="btn small" type="button" data-photo-add>Ajouter</button>
          </div>
        </div>
        <p class="hint">La première photo sert de vignette. Maximum ${MAX_IMAGES} photos.</p>
      </section>

      <section class="form-section">
        <h3>Modèles / variantes</h3>
        ${hasModels
          ? `<div class="models">${draft.models.map(modelCardHTML).join('')}</div>`
          : `<p class="hint">Utilise les modèles si un article existe en plusieurs coloris ou versions (ex. baskets). Sinon, gère simplement les tailles ci-dessous.</p>`}
        <button class="btn small" type="button" data-model-add style="margin-top:10px;">+ Ajouter un modèle</button>
      </section>

      <section class="form-section">
        <h3>Tailles & stock</h3>
        ${hasModels
          ? `<p class="hint">Les tailles et le stock se gèrent dans chaque modèle ci-dessus.</p>`
          : `<div class="sizes" id="simpleSizes">${sizeChecks}</div>
             <div class="stock-grid" id="stockGridArea">${draft.sizes.length ? draft.sizes.map(simpleStepperHTML).join('') : '<p class="hint">Choisis au moins une taille.</p>'}</div>`}
      </section>`;
  }

  function syncDraftFromForm(){
    if(!draft) return;
    const name = $('draftName'); if(name) draft.name = name.value;
    const cat = $('draftCat'); if(cat) draft.catId = cat.value;
    const price = $('draftPrice'); if(price) draft.price = price.value;
    const promo = $('draftPromo'); if(promo) draft.promo = promo.value;
    const old = $('draftOld'); if(old) draft.old = old.value;
    const desc = $('draftDesc'); if(desc) draft.desc = desc.value;

    const sizeBoxes = document.querySelectorAll('[data-simple-size]');
    if(sizeBoxes.length){
      draft.sizes = Array.from(sizeBoxes).filter(i => i.checked).map(i => i.value);
    }
    document.querySelectorAll('[data-simple-stock]').forEach(inp => {
      draft.stockValues[inp.dataset.size] = clampQty(inp.value);
    });

    draft.models.forEach((m, i) => {
      const card = document.querySelector(`.model-card[data-mi="${i}"]`);
      if(!card) return;
      const n = card.querySelector('[data-model-name]');
      if(n) m.n = n.value;
      const img = card.querySelector('[data-model-img]');
      if(img){ m.img = img.value.trim(); m.thumb = m.img; }
      m.sizes = Array.from(card.querySelectorAll('[data-model-size]:checked')).map(x => x.value);
      m.stock = {};
      card.querySelectorAll('[data-model-stock]').forEach(inp => {
        m.stock[inp.dataset.size] = clampQty(inp.value);
      });
    });
  }

  function updateSimpleStockGrid(){
    syncDraftFromForm();
    const box = $('stockGridArea');
    if(!box) return;
    box.innerHTML = draft.sizes.length
      ? draft.sizes.map(simpleStepperHTML).join('')
      : '<p class="hint">Choisis au moins une taille.</p>';
  }

  function addModel(){
    syncDraftFromForm();
    const sizes = sizesForCategory(draft.catId);
    const defaults = sizes.slice(0, 5);
    const img = draft.images[0] ? draft.images[0].src : '';
    draft.models.push({
      k:'', n:'Nouveau modèle', sizes:defaults,
      stock: defaults.reduce((o, s) => { o[s] = 0; return o; }, {}),
      img, thumb: img
    });
    renderDrawerBody();
    drawerDirty = true;
  }

  function deleteModel(i){
    syncDraftFromForm();
    draft.models.splice(i, 1);
    renderDrawerBody();
    drawerDirty = true;
  }

  function addPhotoPath(){
    syncDraftFromForm();
    const input = $('photoPath');
    if(!input) return;
    const src = input.value.trim();
    if(!src) return;
    if(draft.images.length >= MAX_IMAGES){ toast(`Maximum ${MAX_IMAGES} photos`); return; }
    draft.images.push({ src, thumb: src });
    input.value = '';
    renderDrawerBody();
    drawerDirty = true;
  }

  function movePhoto(i, delta){
    syncDraftFromForm();
    const j = i + delta;
    if(j < 0 || j >= draft.images.length) return;
    const tmp = draft.images[i];
    draft.images[i] = draft.images[j];
    draft.images[j] = tmp;
    renderDrawerBody();
    drawerDirty = true;
  }

  function removePhoto(i){
    syncDraftFromForm();
    draft.images.splice(i, 1);
    renderDrawerBody();
    drawerDirty = true;
  }

  function uniqueModelKey(base, used){
    let k = slugify(base) || 'modele';
    let candidate = k;
    let n = 2;
    while(used.has(candidate)){ candidate = k + '-' + n; n++; }
    used.add(candidate);
    return candidate;
  }

  function saveProduct(){
    syncDraftFromForm();
    const name = (draft.name || '').trim();
    const catId = draft.catId;
    const price = parseFloat(draft.price);
    const promoRaw = String(draft.promo == null ? '' : draft.promo).trim();
    const oldRaw = String(draft.old == null ? '' : draft.old).trim();
    const promo = promoRaw === '' ? undefined : parseFloat(promoRaw);
    const old = oldRaw === '' ? undefined : parseFloat(oldRaw);

    if(!name){ toast('Le nom du produit est requis'); $('draftName').focus(); return; }
    if(!categories.some(c => c.id === catId)){ toast('Sélectionne une catégorie'); $('draftCat').focus(); return; }
    if(!isFinite(price) || price < 0){ toast('Prix invalide'); $('draftPrice').focus(); return; }
    if(promo !== undefined && (!isFinite(promo) || promo < 0)){ toast('Prix promo invalide'); $('draftPromo').focus(); return; }
    if(old !== undefined && (!isFinite(old) || old < 0)){ toast('Ancien prix invalide'); $('draftOld').focus(); return; }

    const existing = draft.id ? byId(draft.id) : null;
    const pid = existing ? existing.id : nextProductId();
    const imgs = draft.images.length
      ? draft.images.map(im => ({ src: im.src, thumb: im.thumb || im.src }))
      : (existing && existing.images && existing.images.length
        ? existing.images
        : [{ src:'images/favicon.svg', thumb:'images/favicon.svg' }]);

    const product = {
      id: pid,
      catId,
      name,
      price,
      desc: (draft.desc || '').trim(),
      images: imgs
    };
    if(promo !== undefined) product.promo = promo;
    if(old !== undefined) product.old = old;
    if(existing){
      if(existing.badge) product.badge = existing.badge;
      if(existing.mono) product.mono = existing.mono;
      if(existing.rating) product.rating = existing.rating;
      if(existing.reviews) product.reviews = existing.reviews;
    }

    const used = new Set();
    if(draft.models.length){
      product.models = draft.models.map((m, i) => {
        const mname = (m.n || '').trim() || ('Modèle ' + (i + 1));
        const k = uniqueModelKey(m.k || mname, used);
        const sizes = (m.sizes || []).slice();
        const img = (m.img || '').trim() || (imgs[0] && imgs[0].src) || '';
        return { k, n: mname, sizes, img, thumb: img };
      });
    }else{
      product.sizes = draft.sizes.length ? draft.sizes.slice() : ['Taille unique'];
    }

    if(existing) Object.assign(existing, product);
    else products.push(product);

    const nextStock = {};
    if(product.models){
      product.models.forEach(m => {
        m.sizes.forEach(s => {
          const src = draft.models.find(x => (x.k && x.k === m.k) || x.n === m.n);
          nextStock[skey(s, m.k)] = clampQty(src && src.stock ? src.stock[s] : 0);
        });
      });
    }else{
      product.sizes.forEach(s => {
        nextStock[s] = clampQty(draft.stockValues[s] || 0);
      });
    }
    stock[product.id] = nextStock;

    saveNow();
    logActivity((existing ? 'Produit modifié : ' : 'Produit ajouté : ') + name);
    closeDrawer(true);
    renderRoute();
    toast(existing ? 'Produit modifié' : 'Produit ajouté', true);
  }

  async function deleteProduct(id){
    const p = byId(id);
    if(!p) return;
    const ok = await askConfirm('Supprimer le produit', `Supprimer « ${p.name} » ? Le produit sera retiré du panier local et du catalogue après export.`, 'Supprimer');
    if(!ok) return;
    products = products.filter(x => Number(x.id) !== Number(id));
    delete stock[p.id];
    const cart = store.get('yt_cart') || [];
    store.set('yt_cart', cart.filter(l => Number(l.id) !== Number(id)));
    saveNow();
    logActivity('Produit supprimé : ' + p.name);
    renderProducts();
    toast('Produit supprimé', true);
  }

  /* =========================================================
     RÉGLAGES
     ========================================================= */
  function renderSettings(){
    const saved = store.get(SAVED_KEY);
    const exported = exportStamp();
    const dirty = Number(currentVersion) > exported;

    $('view').innerHTML = `
      <div class="settings-grid">
        <section class="panel">
          <div class="panel-head"><h3>Boutique</h3><span>Infos publiques</span></div>
          <div class="panel-pad">
            <div class="field">
              <label for="setWa">Numéro WhatsApp</label>
              <input type="tel" id="setWa" value="${escapeAttr(SHOP_WA)}" inputmode="tel">
              <p class="hint">Chiffres uniquement, avec indicatif pays (ex. 22787177000).</p>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="setShipping">Frais de livraison (F)</label>
                <input type="number" id="setShipping" min="0" step="100" value="${escapeAttr(SHIPPING)}">
              </div>
              <div class="field">
                <label for="setFree">Livraison offerte dès (F)</label>
                <input type="number" id="setFree" min="0" step="500" value="${escapeAttr(FREE_FROM)}">
              </div>
            </div>
            <div class="field">
              <label for="setUrl">Adresse publique du site</label>
              <input type="url" id="setUrl" value="${escapeAttr(SITE_URL)}" placeholder="https://youngthug.ne">
              <p class="hint">Utilisée pour les liens de partage et le référencement. Laisse vide en local.</p>
            </div>
            <button class="btn primary" type="button" data-settings-save>Enregistrer les réglages</button>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h3>Données</h3><span>${dirty ? 'À publier' : 'À jour'}</span></div>
          <div class="panel-pad">
            <div class="data-grid">
              <div class="data-cell"><span>Version locale</span><b>${escape(String(currentVersion || 0))}</b></div>
              <div class="data-cell"><span>Dernière sauvegarde</span><b>${escape(fmtDate(saved))}</b></div>
              <div class="data-cell"><span>Dernier export</span><b>${exported ? escape(fmtDate(exported)) : 'Jamais'}</b></div>
              <div class="data-cell"><span>Produits / catégories</span><b>${products.length} / ${categories.length}</b></div>
            </div>
            <ol class="steps">
              <li>Clique sur <strong>Exporter</strong> pour télécharger <code>site-data.js</code>.</li>
              <li>Remplace <code>data/site-data.js</code> sur l'hébergement.</li>
              <li>Recharge la boutique pour voir les changements.</li>
            </ol>
            <div style="display:flex; gap:9px; flex-wrap:wrap;">
              <button class="btn primary" type="button" data-export>Exporter data/site-data.js</button>
              <button class="btn ghost" type="button" data-backup>Télécharger une sauvegarde JSON</button>
              <label class="btn ghost" style="cursor:pointer;">
                Importer une sauvegarde
                <input type="file" id="importFile" accept="application/json,.json" hidden>
              </label>
            </div>
          </div>
        </section>
      </div>

      <section class="panel danger-zone" style="margin-top:16px;">
        <div class="panel-head"><h3>Zone sensible</h3><span>À utiliser avec précaution</span></div>
        <div class="panel-pad">
          <p class="hint" style="margin-top:0;">Les modifications sont d'abord enregistrées dans ce navigateur. « Revenir aux données publiées » efface ces modifications locales et recharge le fichier <code>data/site-data.js</code> actuellement en ligne.</p>
          <button class="btn danger" type="button" data-reset-local>Revenir aux données publiées</button>
        </div>
      </section>`;
  }

  function saveSettings(){
    const wa = ($('setWa').value || '').replace(/\D/g, '');
    const shipping = Math.max(0, parseInt($('setShipping').value, 10) || 0);
    const free = Math.max(0, parseInt($('setFree').value, 10) || 0);
    const url = ($('setUrl').value || '').trim().replace(/\/+$/, '');
    if(!wa){ toast('Le numéro WhatsApp est requis'); $('setWa').focus(); return; }
    if(url && !/^https?:\/\//i.test(url)){ toast('L’adresse doit commencer par http:// ou https://'); $('setUrl').focus(); return; }
    applySettings({ whatsapp:wa, shipping, freeFrom:free, siteUrl:url });
    saveNow();
    logActivity('Réglages de la boutique modifiés');
    renderRoute();
    toast('Réglages enregistrés', true);
  }

  /* =========================================================
     EXPORT / IMPORT
     ========================================================= */
  function downloadFile(content, filename, type){
    const blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function exportData(){
    if(!saveNow()) return;
    /* Avec le backend, les données sont déjà publiées : l'export sert de sauvegarde. */
    if(API_ON){ backupJSON(); return; }
    const payload = dataPayload();
    const code = '/* YOUNGTHUG — données du site (catalogue + stock + réglages)\n'
      + '   Fichier généré par l’administration. Remplace data/site-data.js sur le serveur.\n'
      + '   Ne modifie pas index.html ni product.html pour changer un prix. */\n'
      + 'window.YT_DATA = ' + JSON.stringify(payload, null, 2) + ';\n';
    downloadFile(code, 'site-data.js', 'text/javascript;charset=utf-8');
    store.set(EXPORT_KEY, currentVersion);
    updateExportState();
    setSaveState('ok', 'Exporté');
    toast('site-data.js exporté', true);
  }

  function backupJSON(){
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    downloadFile(JSON.stringify(dataPayload(), null, 2), 'youngthug-backup-' + stamp + '.json', 'application/json;charset=utf-8');
    toast('Sauvegarde JSON téléchargée', true);
  }

  async function importJSON(file){
    if(!file) return;
    let data;
    try{
      data = JSON.parse(await file.text());
    }catch(e){
      toast('Fichier JSON invalide'); return;
    }
    if(!data || typeof data !== 'object' || !Array.isArray(data.products) || !Array.isArray(data.categories) || typeof data.stock !== 'object'){
      toast('Ce fichier ne ressemble pas à une sauvegarde YOUNGTHUG'); return;
    }
    const ok = await askConfirm('Importer cette sauvegarde', `Remplacer les données locales par ${data.products.length} produit${data.products.length > 1 ? 's' : ''} ?`, 'Importer');
    if(!ok) return;
    normalizeData(data);
    currentVersion = Number(data.version) || Date.now();
    saveNow();
    logActivity('Sauvegarde importée');
    renderRoute();
    toast('Données importées', true);
  }

  async function resetLocal(){
    const ok = await askConfirm('Revenir aux données publiées', 'Toutes les modifications non exportées de ce navigateur seront perdues.', 'Revenir');
    if(!ok) return;
    store.remove(DATA_KEY);
    loadData();
    setSaveState('ok', 'Enregistré');
    logActivity('Retour aux données publiées');
    renderRoute();
    toast('Données publiées rechargées', true);
  }

  /* =========================================================
     CONFIRMATION
     ========================================================= */
  function askConfirm(title, message, label){
    $('confirmTitle').textContent = title;
    $('confirmMsg').textContent = message;
    $('confirmYes').textContent = label || 'Confirmer';
    $('confirm').hidden = false;
    return new Promise(resolve => { confirmResolve = resolve; });
  }

  function closeConfirm(value){
    $('confirm').hidden = true;
    if(confirmResolve){
      const resolve = confirmResolve;
      confirmResolve = null;
      resolve(!!value);
    }
  }

  /* =========================================================
     PHOTOS (compression)
     ========================================================= */
  function compressImage(file, maxSide, quality){
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('decode'));
        img.onload = () => {
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          let url = '';
          try{ url = canvas.toDataURL('image/webp', quality); }catch(e){}
          if(!url || url.indexOf('data:image/webp') !== 0){
            url = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(url);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handlePhotoFiles(files){
    const list = Array.from(files || []);
    for(const file of list){
      if(!file.type || !file.type.startsWith('image/')) continue;
      if(draft.images.length >= MAX_IMAGES){ toast(`Maximum ${MAX_IMAGES} photos`); break; }
      if(file.size > 12 * 1024 * 1024){ toast('Photo trop lourde (max 12 Mo)'); continue; }
      try{
        const src = await compressImage(file, 1100, 0.82);
        draft.images.push({ src, thumb: src });
      }catch(e){
        toast('Impossible de lire cette photo');
      }
    }
    renderDrawerBody();
    drawerDirty = true;
  }

  /* =========================================================
     ÉVÉNEMENTS — VUES
     ========================================================= */
  function onViewClick(e){
    const btn = e.target.closest('button, a, [data-open-product]');
    if(!btn) return;

    if(btn.matches('a[href]') && !btn.dataset.go) return;

    if(btn.dataset.go === 'stock' || btn.hasAttribute('data-go-stock')){
      location.hash = '#/stock';
      return;
    }
    if(btn.hasAttribute('data-new-product')){ goNewProduct(); return; }
    if(btn.hasAttribute('data-export')){ exportData(); return; }
    if(btn.hasAttribute('data-backup')){ backupJSON(); return; }
    if(btn.hasAttribute('data-orders-refresh')){ renderOrders(); return; }
    if(btn.hasAttribute('data-order-filter')){
      orderStatusFilter = btn.dataset.orderFilter;
      $('view').querySelectorAll('[data-order-filter]').forEach(b => {
        b.classList.toggle('ghost', b.dataset.orderFilter !== orderStatusFilter);
      });
      renderOrderList();
      return;
    }
    if(btn.hasAttribute('data-order-status')){
      updateOrderStatus(btn.dataset.ref, btn.dataset.orderStatus);
      return;
    }
    if(btn.hasAttribute('data-settings-save')){ saveSettings(); return; }
    if(btn.hasAttribute('data-reset-local')){ resetLocal(); return; }

    if(btn.hasAttribute('data-status')){
      stockFilter.status = btn.dataset.status;
      renderStock();
      return;
    }

    if(btn.hasAttribute('data-step')){
      const box = btn.closest('.stepper');
      const input = box && box.querySelector('[data-stock-input]');
      if(!input) return;
      const value = clampQty((parseInt(input.value, 10) || 0) + Number(btn.dataset.step));
      input.value = value;
      box.classList.toggle('zero', value === 0);
      setStock(input.dataset.pid, input.dataset.size, input.dataset.model, value);
      return;
    }

    if(btn.hasAttribute('data-bulk')){
      const mode = btn.dataset.bulk;
      if(mode === 'clear'){
        stockFilter.selected.clear();
        renderStock();
      }else if(mode === 'set'){
        applyBulk('set', $('bulkVal') ? $('bulkVal').value : 0);
      }else{
        applyBulk(mode);
      }
      return;
    }

    if(btn.id === 'addProduct'){ goNewProduct(); return; }
    if(btn.hasAttribute('data-edit')){ openDrawer(byId(btn.dataset.edit)); return; }
    if(btn.hasAttribute('data-del')){ deleteProduct(btn.dataset.del); return; }
    if(btn.hasAttribute('data-open-product') && !e.target.closest('button')){
      openDrawer(byId(btn.dataset.openProduct));
      return;
    }

    if(btn.hasAttribute('data-cat-add')){ addCategory(); return; }
    if(btn.hasAttribute('data-cat-save')){ saveCategory(btn.dataset.catSave); return; }
    if(btn.hasAttribute('data-cat-del')){ deleteCategory(btn.dataset.catDel); return; }
  }

  function onViewInput(e){
    const t = e.target;
    if(t.id === 'stockSearch'){
      stockFilter.q = t.value;
      renderStock();
      const n = $('stockSearch');
      if(n){ n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
    }else if(t.id === 'productSearch'){
      productFilter.q = t.value;
      renderProducts();
      const n = $('productSearch');
      if(n){ n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
    }
  }

  function onViewChange(e){
    const t = e.target;
    if(t.id === 'stockCat'){ stockFilter.cat = t.value; renderStock(); return; }
    if(t.id === 'stockSort'){ stockFilter.sort = t.value; renderStock(); return; }
    if(t.id === 'productCat'){ productFilter.cat = t.value; renderProducts(); return; }
    if(t.id === 'productStatus'){ productFilter.status = t.value; renderProducts(); return; }
    if(t.id === 'productSort'){ productFilter.sort = t.value; renderProducts(); return; }

    if(t.hasAttribute('data-select')){
      if(t.checked) stockFilter.selected.add(String(t.dataset.select));
      else stockFilter.selected.delete(String(t.dataset.select));
      updateBulkBar();
      return;
    }

    if(t.hasAttribute('data-stock-input')){
      const value = clampQty(t.value);
      t.value = value;
      const box = t.closest('.stepper');
      if(box) box.classList.toggle('zero', value === 0);
      setStock(t.dataset.pid, t.dataset.size, t.dataset.model, value);
      return;
    }

    if(t.id === 'importFile'){ importJSON(t.files && t.files[0]); t.value = ''; }
  }

  function onViewKeydown(e){
    if(e.key === 'Enter' && e.target.id === 'catNew'){ e.preventDefault(); addCategory(); }
    if(e.key === 'Enter' && e.target.hasAttribute('data-cat-name')){
      e.preventDefault();
      saveCategory(e.target.dataset.catName);
    }
  }

  /* =========================================================
     ÉVÉNEMENTS — TIROIR
     ========================================================= */
  function onDrawerClick(e){
    const btn = e.target.closest('button');
    if(!btn) return;

    if(btn.hasAttribute('data-photo')){
      syncDraftFromForm();
      const i = Number(btn.dataset.i);
      if(btn.dataset.photo === 'del') removePhoto(i);
      else movePhoto(i, btn.dataset.photo === 'left' ? -1 : 1);
      return;
    }
    if(btn.hasAttribute('data-photo-add')){ addPhotoPath(); return; }
    if(btn.hasAttribute('data-model-add')){ addModel(); return; }
    if(btn.hasAttribute('data-model-del')){ deleteModel(Number(btn.dataset.modelDel)); return; }

    if(btn.hasAttribute('data-simple-step')){
      const box = btn.closest('.stepper');
      const input = box && box.querySelector('[data-simple-stock]');
      if(!input) return;
      const value = clampQty((parseInt(input.value, 10) || 0) + Number(btn.dataset.simpleStep));
      input.value = value;
      box.classList.toggle('zero', value === 0);
      return;
    }
    if(btn.hasAttribute('data-model-step')){
      const box = btn.closest('.stepper');
      const input = box && box.querySelector('[data-model-stock]');
      if(!input) return;
      const value = clampQty((parseInt(input.value, 10) || 0) + Number(btn.dataset.modelStep));
      input.value = value;
      box.classList.toggle('zero', value === 0);
      return;
    }
  }

  function onDrawerChange(e){
    const t = e.target;
    drawerDirty = true;

    if(t.id === 'draftCat'){
      syncDraftFromForm();
      draft.catId = t.value;
      const allowed = sizesForCategory(draft.catId);
      draft.sizes = draft.sizes.filter(s => allowed.includes(s));
      renderDrawerBody();
      return;
    }

    if(t.hasAttribute('data-simple-size')){
      updateSimpleStockGrid();
      return;
    }

    if(t.hasAttribute('data-model-size')){
      syncDraftFromForm();
      renderDrawerBody();
      return;
    }

    if(t.id === 'photoInput'){
      handlePhotoFiles(t.files);
      t.value = '';
      return;
    }
  }

  function onDrawerInput(){
    drawerDirty = true;
  }

  /* =========================================================
     BRANCHEMENTS
     ========================================================= */
  function bind(){
    $('loginForm').addEventListener('submit', e => { e.preventDefault(); tryUnlock(); });

    $('pinReveal').addEventListener('click', () => {
      const pin = $('pin');
      const show = pin.type === 'password';
      pin.type = show ? 'text' : 'password';
      $('pinReveal').setAttribute('aria-label', show ? 'Masquer le code' : 'Afficher le code');
      pin.focus();
    });

    $('lockBtn').addEventListener('click', lock);

    $('exportBtn').addEventListener('click', exportData);

    $('view').addEventListener('click', onViewClick);
    $('view').addEventListener('input', onViewInput);
    $('view').addEventListener('change', onViewChange);
    $('view').addEventListener('keydown', onViewKeydown);

    $('drawer').addEventListener('click', onDrawerClick);
    $('drawer').addEventListener('change', onDrawerChange);
    $('drawer').addEventListener('input', onDrawerInput);
    $('drawerClose').addEventListener('click', requestCloseDrawer);
    $('drawerCancel').addEventListener('click', requestCloseDrawer);
    $('drawerBack').addEventListener('click', requestCloseDrawer);
    $('drawerSave').addEventListener('click', saveProduct);

    $('confirmYes').addEventListener('click', () => closeConfirm(true));
    $('confirmNo').addEventListener('click', () => closeConfirm(false));
    $('confirm').addEventListener('click', e => { if(e.target === $('confirm')) closeConfirm(false); });

    document.addEventListener('keydown', e => {
      const confirmOpen = !$('confirm').hidden;
      if(e.key === 'Escape'){
        if(confirmOpen){ closeConfirm(false); return; }
        if(!$('drawer').hidden){ requestCloseDrawer(); return; }
        return;
      }
      if(e.key === '/' && !confirmOpen && $('drawer').hidden && unlocked){
        const search = $('stockSearch') || $('productSearch');
        if(search && document.activeElement !== search){
          e.preventDefault();
          search.focus();
        }
      }
      if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's'){
        if(!$('drawer').hidden){ e.preventDefault(); saveProduct(); }
      }
      if(e.key.toLowerCase() === 'n' && unlocked && $('drawer').hidden && !confirmOpen && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA'){
        e.preventDefault();
        goNewProduct();
      }
    });

    window.addEventListener('hashchange', () => { if(unlocked) renderRoute(); });
  }

  /* =========================================================
     DÉMARRAGE
     ========================================================= */
  function init(){
    bind();
    updateExportState();
    const saved = store.get(SAVED_KEY);
    setSaveState('ok', saved ? 'Enregistré' : 'Prêt');

    if(API_ON){
      /* La session est un cookie httpOnly : on demande au serveur. */
      showLogin();
      fetch('/api/session', { credentials:'same-origin' })
        .then(r => r.json())
        .then(j => { if(j.ok) enterApp(); })
        .catch(() => {});
      return;
    }

    if(unlocked){
      $('login').hidden = true;
      $('app').hidden = false;
      renderRoute();
    }else{
      showLogin();
    }
  }

  init();

})();
