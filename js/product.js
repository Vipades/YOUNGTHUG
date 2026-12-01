// YOUNGTHUG — fiche produit dédiée (product.html)
'use strict';

(function(){

  function getProductIdFromUrl(){
    const m = (location.search || '').match(/[?&]id=(\d+)/);
    return m ? Number(m[1]) : null;
  }

  function productUrl(id){
    return new URL('product.html?id=' + encodeURIComponent(id), location.href).href;
  }

  /* lien WhatsApp pour cet article seul */
  function updateWaSingle(p){
    const btn = el('productWaBtn');
    if(!btn) return;
    const ms = modelsOf(p);
    let mk = activeModel[p.id] || null;
    if(ms && (!mk || modelStock(p, modelByK(p, mk)) === 0)) mk = (ms.find(m => modelStock(p, m) > 0) || ms[0]).k;
    const model = ms ? modelByK(p, mk) : null;
    const size = activeSize[p.id] || (model ? model.sizes[0] : (p.sizes || ['Taille unique'])[0]);
    const dispo = stockOf(p.id, size, mk);
    const label = model ? model.n : p.name;
    const text = `Bonjour YOUNGTHUG 👋\nJe veux commander :\n\n*${label}*\n${sizeLabel(size)} — x${activeQty}\n${money(effectivePrice(p) * activeQty)}\n\nLien : ${productUrl(p.id)}`;
    btn.href = dispo > 0 ? `https://wa.me/${SHOP_WA}?text=${encodeURIComponent(text)}` : '#';
    btn.classList.toggle('off', dispo <= 0);
    btn.setAttribute('aria-disabled', dispo <= 0 ? 'true' : 'false');
  }

  function absoluteImage(src){
    try { return new URL(src, location.href).href; } catch(e){ return src; }
  }

  function applySeo(p){
    const id = p.id;
    const url = siteBase() ? absoluteUrl('product.html?id=' + id) : productUrl(id);
    const desc = (p.desc || `${p.name} — ${catOf(p)} disponible chez YOUNGTHUG à Niamey. Livraison 24h, paiement Mobile Money ou espèces.`).slice(0, 300);
    const first = p.images && p.images[0];
    const image = first ? absoluteImage(first.src) : absoluteImage('images/nb530.webp');

    document.title = `${p.name} — YOUNGTHUG`;
    setMeta('description', desc);
    setCanonical(url);
    setMeta('og:type', 'product', true);
    setMeta('og:title', `${p.name} — YOUNGTHUG`, true);
    setMeta('og:description', desc, true);
    setMeta('og:url', url, true);
    setMeta('og:image', image, true);
    setMeta('og:site_name', 'YOUNGTHUG', true);
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', `${p.name} — YOUNGTHUG`);
    setMeta('twitter:description', desc);
    setMeta('twitter:image', image);

    const images = [];
    (p.images || []).forEach(im => images.push(absoluteImage(im.src)));
    (p.models || []).forEach(m => m.img && images.push(absoluteImage(m.img)));

    const price = effectivePrice(p);
    setStructuredData('productSchema', {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name,
      description: desc,
      image: images.length ? images : [image],
      sku: String(p.id),
      brand: { '@type': 'Brand', name: 'YOUNGTHUG' },
      offers: {
        '@type': 'Offer',
        url,
        priceCurrency: 'XOF',
        price: String(price),
        availability: totalStock(p.id) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition'
      }
    });
  }

  function galleryHTML(p, model, ms){
    let gallery = '';
    if(ms && model){
      gallery += `<div class="product-main-img"><img src="${escapeAttr(safeImg(model.img))}" alt="${escapeAttr(model.n)}" width="420" height="420" fetchpriority="high" decoding="async"></div>`;
      if(ms.length > 1){
        gallery += `<div class="product-thumbs">${ms.map(m =>
          `<img src="${escapeAttr(safeImg(m.thumb))}" alt="" width="70" height="70" loading="lazy" decoding="async" class="${m.k === model.k ? 'on' : ''}" data-src="${escapeAttr(safeImg(m.img))}">`
        ).join('')}</div>`;
      }
      return gallery;
    }

    const imgs = p.images || [];
    if(imgs.length){
      gallery += `<div class="product-main-img"><img src="${escapeAttr(safeImg(imgs[0].src))}" alt="${escapeAttr(p.name)}" width="420" height="420" fetchpriority="high" decoding="async"></div>`;
      if(imgs.length > 1){
        gallery += `<div class="product-thumbs">${imgs.map((im, i) =>
          `<img src="${escapeAttr(safeImg(im.thumb || im.src))}" alt="" width="70" height="70" loading="lazy" decoding="async" class="${i === 0 ? 'on' : ''}" data-src="${escapeAttr(safeImg(im.src))}">`
        ).join('')}</div>`;
      }
    } else {
      gallery = `<div class="product-main-img placeholder">${escape(p.mono || p.name.charAt(0))}</div>`;
    }
    return gallery;
  }

  function renderSimilarProducts(p){
    const section = el('similarProducts');
    const grid = el('similarGrid');
    if(!section || !grid) return;
    const sameCat = products.filter(x => Number(x.id) !== Number(p.id) && x.catId === p.catId);
    const others = products.filter(x => Number(x.id) !== Number(p.id) && x.catId !== p.catId);
    const picks = sameCat.concat(others).slice(0, 4);
    if(!picks.length){ section.hidden = true; grid.innerHTML = ''; return; }
    section.hidden = false;
    grid.innerHTML = picks.map(cardHTML).join('');
  }

  function renderProductPage(){
    const id = getProductIdFromUrl();
    const p = id ? byId(id) : null;
    if(!p){
      const main = document.querySelector('main');
      if(main) main.innerHTML = '<p class="empty-state">Produit introuvable. <a href="index.html">Retour à la boutique</a>.</p>';
      document.title = 'Produit introuvable — YOUNGTHUG';
      return false;
    }

    addRecent(id);

    const ms = modelsOf(p);
    let mk = null, model = null, sizes = p.sizes || [];
    if(ms){
      mk = activeModel[p.id];
      if(!mk || modelStock(p, modelByK(p, mk)) === 0){
        const dispo = ms.find(m => modelStock(p, m) > 0);
        mk = (dispo || ms[0]).k;
        activeModel[p.id] = mk;
      }
      model = modelByK(p, mk);
      sizes = model.sizes;
    }

    const avail = sizes.filter(s => stockOf(p.id, s, mk) > 0);
    const soldOut = avail.length === 0;
    if(!activeSize[p.id] || !sizes.includes(activeSize[p.id]) || stockOf(p.id, activeSize[p.id], mk) === 0)
      activeSize[p.id] = avail[0] || sizes[0];
    const left = stockOf(p.id, activeSize[p.id], mk);
    if(left > 0 && activeQty > left) activeQty = left;

    el('productGallery').innerHTML = galleryHTML(p, model, ms);

    el('productTitle').textContent = p.name;
    const rating = el('productRating');
    if(rating) rating.innerHTML = '';

    const price = effectivePrice(p);
    const old = oldPrice(p);
    el('productPrice').innerHTML = `${money(price)}${old ? `<span class="old">${money(old)}</span>` : ''}${p.promo ? '<span class="badge promo">Promo</span>' : ''}`;

    const desc = el('productDesc');
    if(desc){
      desc.textContent = p.desc || '';
      desc.hidden = !p.desc;
    }

    const modelWrap = el('productModelsWrap');
    if(modelWrap){
      modelWrap.hidden = !ms;
      if(ms){
        el('productModels').innerHTML = ms.map(m => {
          const dead = modelStock(p, m) === 0;
          return `<button type="button" class="model${m.k === mk ? ' on' : ''}${dead ? ' dead' : ''}" data-mk="${escapeAttr(m.k)}" aria-pressed="${m.k === mk}">
            <span class="model-img"><img src="${escapeAttr(safeImg(m.thumb))}" alt="${escapeAttr(m.n)}" width="72" height="72" loading="lazy" decoding="async"><span class="x">Épuisé</span></span>
            <span class="model-name">${escape(m.n)}</span>
          </button>`;
        }).join('');
      }
    }

    const sizeLabelText = el('sizeLabelText');
    if(sizeLabelText) sizeLabelText.textContent = ms ? 'Pointure' : 'Taille';
    el('productSizes').innerHTML = sizes.map(s => {
      const n = stockOf(p.id, s, mk);
      const on = s === activeSize[p.id];
      return `<button type="button" class="size${on ? ' active' : ''}" data-size="${escapeAttr(s)}"${n === 0 ? ' disabled' : ''} aria-pressed="${on}" title="${n === 0 ? 'Épuisé' : n + ' en stock'}">${escape(s)}</button>`;
    }).join('');

    const note = el('productStockNote');
    if(note){
      note.classList.remove('low', 'out');
      if(soldOut){
        note.textContent = ms ? 'Ce modèle est épuisé — choisis-en un autre.' : 'Article épuisé.';
        note.classList.add('out');
      } else if(left <= LOW_STOCK){
        note.textContent = `Plus que ${left} en ${ms ? 'pointure' : 'taille'} ${activeSize[p.id]}`;
        note.classList.add('low');
      } else {
        note.textContent = `${left} disponibles en ${ms ? 'pointure' : 'taille'} ${activeSize[p.id]}`;
      }
    }

    el('productQty').textContent = activeQty;
    const add = el('productAddCart');
    if(add){
      add.disabled = soldOut;
      add.textContent = soldOut ? 'Épuisé' : 'Ajouter au panier';
    }
    const plus = document.querySelector('.product-info [data-act="qPlus"]');
    if(plus) plus.disabled = soldOut || activeQty >= left;

    updateWaSingle(p);
    applySeo(p);
    renderSimilarProducts(p);
    return true;
  }

  function initProductPage(){
    const id = getProductIdFromUrl();
    const p = byId(id);
    if(!p) return;

    el('productGallery').addEventListener('click', e => {
      const thumb = e.target.closest('img[data-src]');
      if(!thumb) return;
      el('productGallery').querySelectorAll('img[data-src]').forEach(img => img.classList.remove('on'));
      thumb.classList.add('on');
      const main = el('productGallery').querySelector('.product-main-img img');
      if(main) main.src = thumb.dataset.src;
    });

    el('productSizes').addEventListener('click', e => {
      const b = e.target.closest('.size');
      if(!b || b.disabled) return;
      activeSize[p.id] = b.dataset.size;
      activeQty = 1;
      renderProductPage();
    });

    el('productModels').addEventListener('click', e => {
      const b = e.target.closest('.model');
      if(!b) return;
      activeModel[p.id] = b.dataset.mk;
      activeQty = 1;
      activeSize[p.id] = null;
      renderProductPage();
    });

    el('productAddCart').addEventListener('click', () => {
      const current = byId(getProductIdFromUrl());
      if(!current) return;
      const ms = modelsOf(current);
      let mk = activeModel[current.id] || null;
      if(ms && (!mk || modelStock(current, modelByK(current, mk)) === 0)){
        const dispo = ms.find(m => modelStock(current, m) > 0);
        mk = (dispo || ms[0]).k;
        activeModel[current.id] = mk;
      }
      const sizes = ms ? modelByK(current, mk).sizes : current.sizes;
      const size = activeSize[current.id] || sizes[0];
      addToCart(current.id, size, activeQty, mk);
      openCart();
    });

    const info = document.querySelector('.product-info');
    if(info){
      info.addEventListener('click', e => {
        const current = byId(getProductIdFromUrl());
        if(!current) return;
        const ms = modelsOf(current);
        const mk = activeModel[current.id] || null;
        const sz = activeSize[current.id] || (ms ? modelByK(current, mk).sizes[0] : current.sizes[0]);
        const left = stockOf(current.id, sz, mk);
        if(e.target.closest('[data-act="qMinus"]')){
          if(activeQty > 1){ activeQty--; el('productQty').textContent = activeQty; updateWaSingle(current); renderProductPage(); }
        }
        if(e.target.closest('[data-act="qPlus"]')){
          if(activeQty < left){ activeQty++; el('productQty').textContent = activeQty; updateWaSingle(current); renderProductPage(); }
          else toast(`Stock limité à ${left}`);
        }
      });
    }

    const share = el('productShare');
    if(share) share.addEventListener('click', () => shareProduct(p));

    const wa = el('productWaBtn');
    if(wa) wa.addEventListener('click', e => {
      if(wa.classList.contains('off')) e.preventDefault();
    });
  }

  async function shareProduct(p){
    const url = productUrl(p.id);
    const text = `${p.name} — ${money(effectivePrice(p))} · YOUNGTHUG`;
    try {
      if(navigator.share){ await navigator.share({ title:'YOUNGTHUG', text, url }); return; }
      await navigator.clipboard.writeText(url);
      toast('Lien copié — colle-le dans ta story ou sur WhatsApp', true);
    } catch(e){
      toast('Lien : ' + url);
    }
  }

  if(renderProductPage()) initProductPage();
  /* si l'article n'existe plus, main.js a déjà branché le header et le panier */

})();
