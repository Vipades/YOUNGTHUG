#!/usr/bin/env node
/* YOUNGTHUG — synchronisation des images produits
   ---------------------------------------------------------------
   Source  : images/Haut, images/Bas, images/Chausures,
             images/accesoire/Chapeau, images/accesoire/Lunettes,
             images/accesoire/Montres
   Sortie  : copies propres dans images/demo/ + produits ajoutés
             dans data/site-data.js
   Registre: data/image-manifest.json (source -> fichier demo -> id)

   Utilisation :
     node tools/sync-demo-images.js            ajoute les nouvelles images
     node tools/sync-demo-images.js --check    liste seulement, sans modifier
     node tools/sync-demo-images.js --rebuild  reconstruit le registre

   Le registre permet de savoir quelles images sont déjà en ligne : si une
   image est ajoutée dans un dossier source, elle est considérée comme nouvelle.
*/
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'site-data.js');
const MANIFEST_FILE = path.join(ROOT, 'data', 'image-manifest.json');
const DEMO_DIR = path.join(ROOT, 'images', 'demo');
const IMAGE_RE = /\.(jpe?g|png|webp|avif|gif)$/i;

/* Un groupe = un dossier source et une catégorie du catalogue.
   Pour ajouter un nouveau dossier, copie un bloc et adapte les champs. */
const GROUPS = [
  {
    folder: 'Haut',
    prefix: 'haut',
    catId: 'haut',
    categoryName: 'Hauts',
    label: 'Haut',
    mono: 'HAUT',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    prices: [7500, 9500, 12000, 14000, 16500, 18000, 8500],
    desc: 'Haut à la coupe contemporaine, pensé pour le quotidien à Niamey.'
  },
  {
    folder: 'Bas',
    prefix: 'bas',
    catId: 'pantalon',
    categoryName: 'Bas',
    label: 'Bas',
    mono: 'BAS',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    prices: [9500, 11000, 12500, 13500, 15000, 17500],
    desc: 'Bas confortable à la coupe moderne, facile à porter au quotidien.'
  },
  {
    folder: 'Chausures',
    prefix: 'chaussure',
    catId: 'chaussure',
    categoryName: 'Chaussures',
    label: 'Sneaker',
    mono: 'SNEAKER',
    sizes: ['39', '40', '41', '42', '43', '44', '45'],
    prices: [15000, 16500, 18000, 19500, 22000, 25000, 28000],
    desc: 'Paire polyvalente au style streetwear, confortable toute la journée.'
  },
  {
    folder: path.join('accesoire', 'Chapeau'),
    prefix: 'chapeau',
    catId: 'chapeau',
    categoryName: 'Chapeaux',
    label: 'Chapeau',
    mono: 'CHAPEAU',
    sizes: ['Taille unique'],
    prices: [4500, 5500, 6500, 7500, 8500, 9000, 5000, 7000],
    desc: 'Accessoire texturé qui complète la silhouette YOUNGTHUG.'
  },
  {
    folder: path.join('accesoire', 'Lunettes'),
    prefix: 'lunettes',
    catId: 'lunettes',
    categoryName: 'Lunettes',
    label: 'Lunettes',
    mono: 'LUNETTES',
    sizes: ['Taille unique'],
    prices: [6000, 7500, 9000, 11000],
    desc: 'Lunettes au style affirmé, pensées pour les journées ensoleillées.'
  },
  {
    folder: path.join('accesoire', 'Montres'),
    prefix: 'montre',
    catId: 'montres',
    categoryName: 'Montres',
    label: 'Montre',
    mono: 'MONTRE',
    sizes: ['Taille unique'],
    prices: [12000, 14500, 17000, 19500, 22000, 26000, 30000, 35000],
    desc: 'Montre au design épuré, le détail qui structure la tenue.'
  }
];

function readData() {
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  const marker = 'window.YT_DATA =';
  const at = raw.indexOf(marker);
  if (at < 0) throw new Error('window.YT_DATA introuvable dans ' + DATA_FILE);
  const header = raw.slice(0, at);
  let json = raw.slice(at + marker.length).trim();
  if (json.endsWith(';')) json = json.slice(0, -1);
  return { header, data: JSON.parse(json) };
}

function writeData(header, data) {
  fs.writeFileSync(DATA_FILE, header + 'window.YT_DATA = ' + JSON.stringify(data, null, 2) + ';\n');
}

function readManifest() {
  if (!fs.existsSync(MANIFEST_FILE)) return null;
  return JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
}

function writeManifest(manifest) {
  fs.mkdirSync(path.dirname(MANIFEST_FILE), { recursive: true });
  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(manifest, null, 2) + '\n');
}

function imagesIn(folder) {
  const dir = path.join(ROOT, 'images', folder);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => IMAGE_RE.test(f) && fs.statSync(path.join(dir, f)).isFile())
    .sort();
}

function sourceKey(folder, file) {
  return folder.split(path.sep).join('/') + '/' + file;
}

function demoIndex(demo) {
  const m = path.basename(demo).match(/-(\d+)\.[^.]+$/);
  return m ? Number(m[1]) : 0;
}

/* Construit le registre à partir du catalogue existant (première exécution). */
function bootstrapManifest(data) {
  const manifest = {
    description: 'Registre des images produits : image source -> fichier dans images/demo -> id produit. Généré par tools/sync-demo-images.js.',
    updatedAt: new Date().toISOString(),
    nextProductId: Math.max(0, ...data.products.map(p => Number(p.id) || 0)) + 1,
    groups: GROUPS.map(g => ({
      folder: g.folder.split(path.sep).join('/'),
      prefix: g.prefix,
      catId: g.catId,
      categoryName: g.categoryName
    })),
    images: []
  };

  GROUPS.forEach(g => {
    const sources = imagesIn(g.folder);
    const products = data.products
      .filter(p => p.catId === g.catId && p.images && p.images[0] &&
        String(p.images[0].src).startsWith('images/demo/'))
      .sort((a, b) => demoIndex(a.images[0].src) - demoIndex(b.images[0].src));

    const count = Math.min(sources.length, products.length);
    for (let i = 0; i < count; i++) {
      manifest.images.push({
        source: sourceKey(g.folder, sources[i]),
        demo: products[i].images[0].src,
        productId: products[i].id,
        catId: g.catId
      });
    }
  });

  return manifest;
}

function makeProduct(group, id, index, demoRel, position) {
  const product = {
    id,
    catId: group.catId,
    name: `${group.label} Drop ${String(index).padStart(2, '0')}`,
    price: group.prices[position % group.prices.length],
    desc: group.desc,
    images: [{ src: demoRel, thumb: demoRel }],
    sizes: group.sizes.slice(),
    mono: group.mono,
    rating: Math.round((4.2 + ((position % 6) * 0.1)) * 10) / 10,
    reviews: 40 + ((position * 13) % 160)
  };
  if (index % 3 === 0) product.badge = 'new';
  return product;
}

function makeStock(group, position) {
  const stock = {};
  group.sizes.forEach((size, i) => {
    stock[size] = group.sizes.length === 1
      ? 6 + (position % 3)
      : 3 + ((position + i) % 5);
  });
  return stock;
}

function nextDemoName(group, manifest) {
  const used = new Set(manifest.images.map(e => e.demo));
  let n = manifest.images
    .filter(e => e.catId === group.catId)
    .reduce((max, e) => Math.max(max, demoIndex(e.demo)), 0) + 1;

  return file => {
    const ext = path.extname(file).toLowerCase();
    let name;
    do {
      name = `${group.prefix}-${String(n).padStart(2, '0')}${ext}`;
      n++;
    } while (used.has('images/demo/' + name) || fs.existsSync(path.join(DEMO_DIR, name)));
    used.add('images/demo/' + name);
    return 'images/demo/' + name;
  };
}

function sync(data, manifest, dryRun) {
  const known = new Set(manifest.images.map(e => e.source));
  const added = [];
  let nextId = Number(manifest.nextProductId) ||
    (Math.max(0, ...data.products.map(p => Number(p.id) || 0)) + 1);

  GROUPS.forEach(group => {
    if (!data.categories.some(c => c.id === group.catId)) {
      data.categories.push({ id: group.catId, name: group.categoryName });
    }

    const sources = imagesIn(group.folder);
    if (!sources.length) return;

    const groupCount = manifest.images.filter(e => e.catId === group.catId).length;
    const allocateName = nextDemoName(group, manifest);

    sources.forEach(file => {
      const source = sourceKey(group.folder, file);
      if (known.has(source)) return;

      const demoRel = allocateName(file);
      const index = demoIndex(demoRel);
      const position = groupCount + added.filter(a => a.catId === group.catId).length;
      const id = nextId++;

      added.push({ source, demo: demoRel, productId: id, catId: group.catId, name: `${group.label} Drop ${String(index).padStart(2, '0')}` });
      known.add(source);

      if (dryRun) return;
      fs.mkdirSync(DEMO_DIR, { recursive: true });
      fs.copyFileSync(path.join(ROOT, 'images', group.folder, file), path.join(ROOT, demoRel));
      data.products.push(makeProduct(group, id, index, demoRel, position));
      data.stock[String(id)] = makeStock(group, position);
      manifest.images.push({ source, demo: demoRel, productId: id, catId: group.catId });
    });
  });

  if (added.length && !dryRun) {
    data.version = Date.now();
    manifest.nextProductId = nextId;
    manifest.updatedAt = new Date().toISOString();
  }

  return added;
}

function main() {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const rebuild = args.includes('--rebuild');

  const { header, data } = readData();
  let manifest = readManifest();
  if (!manifest || rebuild) manifest = bootstrapManifest(data);

  const added = sync(data, manifest, check || rebuild);

  if (!check && !rebuild) {
    writeData(header, data);
    writeManifest(manifest);
  }

  if (!added.length) {
    console.log('Aucune nouvelle image — le catalogue est à jour.');
    return;
  }

  console.log(`${check ? 'Nouvelles images détectées' : 'Images ajoutées'} : ${added.length}`);
  added.forEach(a => {
    console.log(`  ${a.source}  ->  ${a.demo}  (produit #${a.productId} — ${a.name})`);
  });
  if (check) {
    console.log('\nMode vérification : aucun fichier modifié. Lance sans --check pour ajouter.');
  } else {
    console.log(`\nCatalogue : ${data.products.length} produits. Registre : ${manifest.images.length} images.`);
  }
}

main();
