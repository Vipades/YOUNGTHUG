/* YOUNGTHUG — données du site (catalogue + stock)
   Ce fichier est le seul fichier de données à remplacer après un export
   depuis le panneau admin. Ne modifie pas les autres fichiers pour changer
   un prix ou une quantité.
   version sert à éviter qu'un ancien cache local écrase des données plus récentes. */
window.YT_DATA = {
  "version": 1,
  "siteUrl": "",
  "categories": [
    { "id": "haut", "name": "Hauts" },
    { "id": "pantalon", "name": "Pantalons" },
    { "id": "chaussure", "name": "Chaussures" },
    { "id": "accessoire", "name": "Accessoires" }
  ],
  "products": [
    {
      "id": 4,
      "catId": "pantalon",
      "name": "Pantalon cargo noir",
      "price": 15000,
      "old": 18000,
      "desc": "Pantalon cargo coupe ample avec poches utilitaires. Un basique facile à porter au quotidien.",
      "images": [
        { "src": "images/cargo-noir.webp", "thumb": "images/cargo-noir-sm.webp" }
      ],
      "sizes": ["S", "M", "L", "XL", "XXL"],
      "mono": "CARGO",
      "rating": 4.4,
      "reviews": 156
    },
    {
      "id": 5,
      "catId": "pantalon",
      "name": "Pantalon cargo gris",
      "price": 13500,
      "badge": "new",
      "desc": "Cargo gris coupe droite avec poches latérales. Se porte avec une paire de baskets ou des sandales.",
      "images": [
        { "src": "images/cargo-gris.webp", "thumb": "images/cargo-gris-sm.webp" }
      ],
      "sizes": ["38", "40", "42", "44"],
      "mono": "JEAN",
      "rating": 4.1,
      "reviews": 92
    },
    {
      "id": 6,
      "catId": "pantalon",
      "name": "Pantalon cargo beige",
      "price": 9500,
      "desc": "Cargo beige léger, taille élastiquée et poches cargo. Pensé pour les journées chaudes à Niamey.",
      "images": [
        { "src": "images/cargo-beige.webp", "thumb": "images/cargo-beige-sm.webp" }
      ],
      "sizes": ["S", "M", "L", "XL"],
      "mono": "JOG",
      "rating": 4.3,
      "reviews": 67
    },
    {
      "id": 17,
      "catId": "chaussure",
      "name": "Basket Balance",
      "price": 15000,
      "badge": "new",
      "desc": "Sélection de New Balance 530, 740 et 740 rose. Plusieurs coloris disponibles selon les pointures en stock.",
      "images": [
        { "src": "images/nb530.webp", "thumb": "images/nb530-sm.webp" }
      ],
      "models": [
        { "k": "nb530", "n": "New Balance 530 Blanc", "sizes": ["41", "42", "43", "44", "45"], "img": "images/nb530.webp", "thumb": "images/nb530-sm.webp" },
        { "k": "nb740b", "n": "New Balance 740 Bleu", "sizes": ["41", "42", "43", "44", "45"], "img": "images/nb740b.webp", "thumb": "images/nb740b-sm.webp" },
        { "k": "nb740g", "n": "New Balance 740 Gris", "sizes": ["41", "42", "43", "44", "45"], "img": "images/nb740g.webp", "thumb": "images/nb740g-sm.webp" },
        { "k": "nbrose", "n": "New Balance Rose", "sizes": ["36", "37", "38"], "img": "images/nbrose.webp", "thumb": "images/nbrose-sm.webp" }
      ],
      "mono": "BASKET",
      "rating": 4.7,
      "reviews": 189
    },
    {
      "id": 18,
      "catId": "chaussure",
      "name": "ASICS Gel-Kayano",
      "price": 16000,
      "badge": "new",
      "desc": "ASICS Gel-Kayano en crème ou violet. Un amorti confortable pour la marche et le quotidien.",
      "images": [
        { "src": "images/askay.webp", "thumb": "images/askay-sm.webp" }
      ],
      "models": [
        { "k": "askay", "n": "Gel-Kayano Crème", "sizes": ["41", "42", "43", "44", "45"], "img": "images/askay.webp", "thumb": "images/askay-sm.webp" },
        { "k": "asviol", "n": "Gel-Kayano Violet", "sizes": ["41", "42", "43", "44", "45"], "img": "images/asviol.webp", "thumb": "images/asviol-sm.webp" }
      ],
      "mono": "ASICS",
      "rating": 4.5,
      "reviews": 94
    }
  ],
  "stock": {
    "4": { "S": 6, "M": 6, "L": 1, "XL": 3, "XXL": 1 },
    "5": { "38": 6, "40": 0, "42": 1, "44": 3 },
    "6": { "S": 0, "M": 6, "L": 0, "XL": 3 },
    "17": {
      "nb530::41": 0, "nb530::42": 0, "nb530::43": 2, "nb530::44": 2, "nb530::45": 0,
      "nb740b::41": 0, "nb740b::42": 0, "nb740b::43": 1, "nb740b::44": 2, "nb740b::45": 0,
      "nb740g::41": 0, "nb740g::42": 0, "nb740g::43": 1, "nb740g::44": 0, "nb740g::45": 0,
      "nbrose::36": 1, "nbrose::37": 0, "nbrose::38": 0
    },
    "18": {
      "askay::41": 0, "askay::42": 0, "askay::43": 0, "askay::44": 0, "askay::45": 0,
      "asviol::41": 1, "asviol::42": 0, "asviol::43": 0, "asviol::44": 0, "asviol::45": 0
    }
  }
};
