/* YOUNGTHUG — données du site (catalogue + stock)
   Fichier de démonstration : produits générés depuis les dossiers d'images.
   Ce fichier est le seul fichier de données à remplacer après un export
   depuis le panneau admin. Ne modifie pas les autres fichiers pour changer
   un prix ou une quantité. */
window.YT_DATA = {
  "version": 1796764549823,
  "siteUrl": "",
  "categories": [
    {
      "id": "haut",
      "name": "Hauts"
    },
    {
      "id": "pantalon",
      "name": "Bas"
    },
    {
      "id": "chaussure",
      "name": "Chaussures"
    },
    {
      "id": "chapeau",
      "name": "Chapeaux"
    },
    {
      "id": "lunettes",
      "name": "Lunettes"
    },
    {
      "id": "montres",
      "name": "Montres"
    }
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
        {
          "src": "images/cargo-noir.webp",
          "thumb": "images/cargo-noir-sm.webp"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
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
        {
          "src": "images/cargo-gris.webp",
          "thumb": "images/cargo-gris-sm.webp"
        }
      ],
      "sizes": [
        "38",
        "40",
        "42",
        "44"
      ],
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
        {
          "src": "images/cargo-beige.webp",
          "thumb": "images/cargo-beige-sm.webp"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL"
      ],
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
        {
          "src": "images/nb530.webp",
          "thumb": "images/nb530-sm.webp"
        }
      ],
      "models": [
        {
          "k": "nb530",
          "n": "New Balance 530 Blanc",
          "sizes": [
            "41",
            "42",
            "43",
            "44",
            "45"
          ],
          "img": "images/nb530.webp",
          "thumb": "images/nb530-sm.webp"
        },
        {
          "k": "nb740b",
          "n": "New Balance 740 Bleu",
          "sizes": [
            "41",
            "42",
            "43",
            "44",
            "45"
          ],
          "img": "images/nb740b.webp",
          "thumb": "images/nb740b-sm.webp"
        },
        {
          "k": "nb740g",
          "n": "New Balance 740 Gris",
          "sizes": [
            "41",
            "42",
            "43",
            "44",
            "45"
          ],
          "img": "images/nb740g.webp",
          "thumb": "images/nb740g-sm.webp"
        },
        {
          "k": "nbrose",
          "n": "New Balance Rose",
          "sizes": [
            "36",
            "37",
            "38"
          ],
          "img": "images/nbrose.webp",
          "thumb": "images/nbrose-sm.webp"
        }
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
        {
          "src": "images/askay.webp",
          "thumb": "images/askay-sm.webp"
        }
      ],
      "models": [
        {
          "k": "askay",
          "n": "Gel-Kayano Crème",
          "sizes": [
            "41",
            "42",
            "43",
            "44",
            "45"
          ],
          "img": "images/askay.webp",
          "thumb": "images/askay-sm.webp"
        },
        {
          "k": "asviol",
          "n": "Gel-Kayano Violet",
          "sizes": [
            "41",
            "42",
            "43",
            "44",
            "45"
          ],
          "img": "images/asviol.webp",
          "thumb": "images/asviol-sm.webp"
        }
      ],
      "mono": "ASICS",
      "rating": 4.5,
      "reviews": 94
    },
    {
      "id": 19,
      "catId": "haut",
      "name": "Haut Drop 01",
      "price": 7500,
      "desc": "Haut à la coupe contemporaine, pensé pour le quotidien à Niamey.",
      "images": [
        {
          "src": "images/demo/haut-01.jpg",
          "thumb": "images/demo/haut-01.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "HAUT",
      "rating": 4.2,
      "reviews": 40
    },
    {
      "id": 20,
      "catId": "haut",
      "name": "Haut Drop 02",
      "price": 9500,
      "desc": "Haut à la coupe contemporaine, pensé pour le quotidien à Niamey.",
      "images": [
        {
          "src": "images/demo/haut-02.jpg",
          "thumb": "images/demo/haut-02.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "HAUT",
      "rating": 4.3,
      "reviews": 53
    },
    {
      "id": 21,
      "catId": "haut",
      "name": "Haut Drop 03",
      "price": 12000,
      "badge": "new",
      "desc": "Haut à la coupe contemporaine, pensé pour le quotidien à Niamey.",
      "images": [
        {
          "src": "images/demo/haut-03.jpg",
          "thumb": "images/demo/haut-03.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "HAUT",
      "rating": 4.4,
      "reviews": 66
    },
    {
      "id": 22,
      "catId": "haut",
      "name": "Haut Drop 04",
      "price": 14000,
      "desc": "Haut à la coupe contemporaine, pensé pour le quotidien à Niamey.",
      "images": [
        {
          "src": "images/demo/haut-04.jpg",
          "thumb": "images/demo/haut-04.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "HAUT",
      "rating": 4.5,
      "reviews": 79
    },
    {
      "id": 23,
      "catId": "haut",
      "name": "Haut Drop 05",
      "price": 16500,
      "desc": "Haut à la coupe contemporaine, pensé pour le quotidien à Niamey.",
      "images": [
        {
          "src": "images/demo/haut-05.jpg",
          "thumb": "images/demo/haut-05.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "HAUT",
      "rating": 4.6000000000000005,
      "reviews": 92
    },
    {
      "id": 24,
      "catId": "haut",
      "name": "Haut Drop 06",
      "price": 18000,
      "badge": "new",
      "desc": "Haut à la coupe contemporaine, pensé pour le quotidien à Niamey.",
      "images": [
        {
          "src": "images/demo/haut-06.jpg",
          "thumb": "images/demo/haut-06.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "HAUT",
      "rating": 4.7,
      "reviews": 105
    },
    {
      "id": 25,
      "catId": "haut",
      "name": "Haut Drop 07",
      "price": 8500,
      "desc": "Haut à la coupe contemporaine, pensé pour le quotidien à Niamey.",
      "images": [
        {
          "src": "images/demo/haut-07.avif",
          "thumb": "images/demo/haut-07.avif"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "HAUT",
      "rating": 4.2,
      "reviews": 118
    },
    {
      "id": 26,
      "catId": "pantalon",
      "name": "Bas Drop 01",
      "price": 9500,
      "desc": "Bas confortable à la coupe moderne, facile à porter au quotidien.",
      "images": [
        {
          "src": "images/demo/bas-01.jpg",
          "thumb": "images/demo/bas-01.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "BAS",
      "rating": 4.2,
      "reviews": 40
    },
    {
      "id": 27,
      "catId": "pantalon",
      "name": "Bas Drop 02",
      "price": 11000,
      "desc": "Bas confortable à la coupe moderne, facile à porter au quotidien.",
      "images": [
        {
          "src": "images/demo/bas-02.jpg",
          "thumb": "images/demo/bas-02.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "BAS",
      "rating": 4.3,
      "reviews": 53
    },
    {
      "id": 28,
      "catId": "pantalon",
      "name": "Bas Drop 03",
      "price": 12500,
      "badge": "new",
      "desc": "Bas confortable à la coupe moderne, facile à porter au quotidien.",
      "images": [
        {
          "src": "images/demo/bas-03.jpg",
          "thumb": "images/demo/bas-03.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "BAS",
      "rating": 4.4,
      "reviews": 66
    },
    {
      "id": 29,
      "catId": "pantalon",
      "name": "Bas Drop 04",
      "price": 13500,
      "desc": "Bas confortable à la coupe moderne, facile à porter au quotidien.",
      "images": [
        {
          "src": "images/demo/bas-04.jpg",
          "thumb": "images/demo/bas-04.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "BAS",
      "rating": 4.5,
      "reviews": 79
    },
    {
      "id": 30,
      "catId": "pantalon",
      "name": "Bas Drop 05",
      "price": 15000,
      "desc": "Bas confortable à la coupe moderne, facile à porter au quotidien.",
      "images": [
        {
          "src": "images/demo/bas-05.jpg",
          "thumb": "images/demo/bas-05.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "BAS",
      "rating": 4.6000000000000005,
      "reviews": 92
    },
    {
      "id": 31,
      "catId": "pantalon",
      "name": "Bas Drop 06",
      "price": 17500,
      "badge": "new",
      "desc": "Bas confortable à la coupe moderne, facile à porter au quotidien.",
      "images": [
        {
          "src": "images/demo/bas-06.jpg",
          "thumb": "images/demo/bas-06.jpg"
        }
      ],
      "sizes": [
        "S",
        "M",
        "L",
        "XL",
        "XXL"
      ],
      "mono": "BAS",
      "rating": 4.7,
      "reviews": 105
    },
    {
      "id": 32,
      "catId": "chaussure",
      "name": "Sneaker Drop 01",
      "price": 15000,
      "desc": "Paire polyvalente au style streetwear, confortable toute la journée.",
      "images": [
        {
          "src": "images/demo/chaussure-01.jpg",
          "thumb": "images/demo/chaussure-01.jpg"
        }
      ],
      "sizes": [
        "39",
        "40",
        "41",
        "42",
        "43",
        "44",
        "45"
      ],
      "mono": "SNEAKER",
      "rating": 4.2,
      "reviews": 40
    },
    {
      "id": 33,
      "catId": "chaussure",
      "name": "Sneaker Drop 02",
      "price": 16500,
      "desc": "Paire polyvalente au style streetwear, confortable toute la journée.",
      "images": [
        {
          "src": "images/demo/chaussure-02.jpg",
          "thumb": "images/demo/chaussure-02.jpg"
        }
      ],
      "sizes": [
        "39",
        "40",
        "41",
        "42",
        "43",
        "44",
        "45"
      ],
      "mono": "SNEAKER",
      "rating": 4.3,
      "reviews": 53
    },
    {
      "id": 34,
      "catId": "chaussure",
      "name": "Sneaker Drop 03",
      "price": 18000,
      "badge": "new",
      "desc": "Paire polyvalente au style streetwear, confortable toute la journée.",
      "images": [
        {
          "src": "images/demo/chaussure-03.jpg",
          "thumb": "images/demo/chaussure-03.jpg"
        }
      ],
      "sizes": [
        "39",
        "40",
        "41",
        "42",
        "43",
        "44",
        "45"
      ],
      "mono": "SNEAKER",
      "rating": 4.4,
      "reviews": 66
    },
    {
      "id": 35,
      "catId": "chaussure",
      "name": "Sneaker Drop 04",
      "price": 19500,
      "desc": "Paire polyvalente au style streetwear, confortable toute la journée.",
      "images": [
        {
          "src": "images/demo/chaussure-04.jpg",
          "thumb": "images/demo/chaussure-04.jpg"
        }
      ],
      "sizes": [
        "39",
        "40",
        "41",
        "42",
        "43",
        "44",
        "45"
      ],
      "mono": "SNEAKER",
      "rating": 4.5,
      "reviews": 79
    },
    {
      "id": 36,
      "catId": "chaussure",
      "name": "Sneaker Drop 05",
      "price": 22000,
      "desc": "Paire polyvalente au style streetwear, confortable toute la journée.",
      "images": [
        {
          "src": "images/demo/chaussure-05.jpg",
          "thumb": "images/demo/chaussure-05.jpg"
        }
      ],
      "sizes": [
        "39",
        "40",
        "41",
        "42",
        "43",
        "44",
        "45"
      ],
      "mono": "SNEAKER",
      "rating": 4.6000000000000005,
      "reviews": 92
    },
    {
      "id": 37,
      "catId": "chaussure",
      "name": "Sneaker Drop 06",
      "price": 25000,
      "badge": "new",
      "desc": "Paire polyvalente au style streetwear, confortable toute la journée.",
      "images": [
        {
          "src": "images/demo/chaussure-06.jpg",
          "thumb": "images/demo/chaussure-06.jpg"
        }
      ],
      "sizes": [
        "39",
        "40",
        "41",
        "42",
        "43",
        "44",
        "45"
      ],
      "mono": "SNEAKER",
      "rating": 4.7,
      "reviews": 105
    },
    {
      "id": 38,
      "catId": "chaussure",
      "name": "Sneaker Drop 07",
      "price": 28000,
      "desc": "Paire polyvalente au style streetwear, confortable toute la journée.",
      "images": [
        {
          "src": "images/demo/chaussure-07.jpg",
          "thumb": "images/demo/chaussure-07.jpg"
        }
      ],
      "sizes": [
        "39",
        "40",
        "41",
        "42",
        "43",
        "44",
        "45"
      ],
      "mono": "SNEAKER",
      "rating": 4.2,
      "reviews": 118
    },
    {
      "id": 39,
      "catId": "chapeau",
      "name": "Chapeau Drop 01",
      "price": 4500,
      "desc": "Accessoire texturé qui complète la silhouette YOUNGTHUG.",
      "images": [
        {
          "src": "images/demo/chapeau-01.jpg",
          "thumb": "images/demo/chapeau-01.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "CHAPEAU",
      "rating": 4.2,
      "reviews": 40
    },
    {
      "id": 40,
      "catId": "chapeau",
      "name": "Chapeau Drop 02",
      "price": 5500,
      "desc": "Accessoire texturé qui complète la silhouette YOUNGTHUG.",
      "images": [
        {
          "src": "images/demo/chapeau-02.jpg",
          "thumb": "images/demo/chapeau-02.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "CHAPEAU",
      "rating": 4.3,
      "reviews": 53
    },
    {
      "id": 41,
      "catId": "chapeau",
      "name": "Chapeau Drop 03",
      "price": 6500,
      "badge": "new",
      "desc": "Accessoire texturé qui complète la silhouette YOUNGTHUG.",
      "images": [
        {
          "src": "images/demo/chapeau-03.jpg",
          "thumb": "images/demo/chapeau-03.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "CHAPEAU",
      "rating": 4.4,
      "reviews": 66
    },
    {
      "id": 42,
      "catId": "chapeau",
      "name": "Chapeau Drop 04",
      "price": 7500,
      "desc": "Accessoire texturé qui complète la silhouette YOUNGTHUG.",
      "images": [
        {
          "src": "images/demo/chapeau-04.jpg",
          "thumb": "images/demo/chapeau-04.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "CHAPEAU",
      "rating": 4.5,
      "reviews": 79
    },
    {
      "id": 43,
      "catId": "chapeau",
      "name": "Chapeau Drop 05",
      "price": 8500,
      "desc": "Accessoire texturé qui complète la silhouette YOUNGTHUG.",
      "images": [
        {
          "src": "images/demo/chapeau-05.jpg",
          "thumb": "images/demo/chapeau-05.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "CHAPEAU",
      "rating": 4.6000000000000005,
      "reviews": 92
    },
    {
      "id": 44,
      "catId": "chapeau",
      "name": "Chapeau Drop 06",
      "price": 9000,
      "badge": "new",
      "desc": "Accessoire texturé qui complète la silhouette YOUNGTHUG.",
      "images": [
        {
          "src": "images/demo/chapeau-06.jpg",
          "thumb": "images/demo/chapeau-06.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "CHAPEAU",
      "rating": 4.7,
      "reviews": 105
    },
    {
      "id": 45,
      "catId": "chapeau",
      "name": "Chapeau Drop 07",
      "price": 5000,
      "desc": "Accessoire texturé qui complète la silhouette YOUNGTHUG.",
      "images": [
        {
          "src": "images/demo/chapeau-07.jpg",
          "thumb": "images/demo/chapeau-07.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "CHAPEAU",
      "rating": 4.2,
      "reviews": 118
    },
    {
      "id": 46,
      "catId": "chapeau",
      "name": "Chapeau Drop 08",
      "price": 7000,
      "desc": "Accessoire texturé qui complète la silhouette YOUNGTHUG.",
      "images": [
        {
          "src": "images/demo/chapeau-08.jpg",
          "thumb": "images/demo/chapeau-08.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "CHAPEAU",
      "rating": 4.3,
      "reviews": 131
    },
    {
      "id": 47,
      "catId": "lunettes",
      "name": "Lunettes Drop 01",
      "price": 6000,
      "desc": "Lunettes au style affirmé, pensées pour les journées ensoleillées.",
      "images": [
        {
          "src": "images/demo/lunettes-01.jpg",
          "thumb": "images/demo/lunettes-01.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "LUNETTES",
      "rating": 4.2,
      "reviews": 40
    },
    {
      "id": 48,
      "catId": "lunettes",
      "name": "Lunettes Drop 02",
      "price": 7500,
      "desc": "Lunettes au style affirmé, pensées pour les journées ensoleillées.",
      "images": [
        {
          "src": "images/demo/lunettes-02.jpg",
          "thumb": "images/demo/lunettes-02.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "LUNETTES",
      "rating": 4.3,
      "reviews": 53
    },
    {
      "id": 49,
      "catId": "lunettes",
      "name": "Lunettes Drop 03",
      "price": 9000,
      "badge": "new",
      "desc": "Lunettes au style affirmé, pensées pour les journées ensoleillées.",
      "images": [
        {
          "src": "images/demo/lunettes-03.jpg",
          "thumb": "images/demo/lunettes-03.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "LUNETTES",
      "rating": 4.4,
      "reviews": 66
    },
    {
      "id": 50,
      "catId": "lunettes",
      "name": "Lunettes Drop 04",
      "price": 11000,
      "desc": "Lunettes au style affirmé, pensées pour les journées ensoleillées.",
      "images": [
        {
          "src": "images/demo/lunettes-04.jpg",
          "thumb": "images/demo/lunettes-04.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "LUNETTES",
      "rating": 4.5,
      "reviews": 79
    },
    {
      "id": 51,
      "catId": "montres",
      "name": "Montre Drop 01",
      "price": 12000,
      "desc": "Montre au design épuré, le détail qui structure la tenue.",
      "images": [
        {
          "src": "images/demo/montre-01.jpg",
          "thumb": "images/demo/montre-01.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "MONTRE",
      "rating": 4.2,
      "reviews": 40
    },
    {
      "id": 52,
      "catId": "montres",
      "name": "Montre Drop 02",
      "price": 14500,
      "desc": "Montre au design épuré, le détail qui structure la tenue.",
      "images": [
        {
          "src": "images/demo/montre-02.jpg",
          "thumb": "images/demo/montre-02.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "MONTRE",
      "rating": 4.3,
      "reviews": 53
    },
    {
      "id": 53,
      "catId": "montres",
      "name": "Montre Drop 03",
      "price": 17000,
      "badge": "new",
      "desc": "Montre au design épuré, le détail qui structure la tenue.",
      "images": [
        {
          "src": "images/demo/montre-03.jpg",
          "thumb": "images/demo/montre-03.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "MONTRE",
      "rating": 4.4,
      "reviews": 66
    },
    {
      "id": 54,
      "catId": "montres",
      "name": "Montre Drop 04",
      "price": 19500,
      "desc": "Montre au design épuré, le détail qui structure la tenue.",
      "images": [
        {
          "src": "images/demo/montre-04.jpg",
          "thumb": "images/demo/montre-04.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "MONTRE",
      "rating": 4.5,
      "reviews": 79
    },
    {
      "id": 55,
      "catId": "montres",
      "name": "Montre Drop 05",
      "price": 22000,
      "desc": "Montre au design épuré, le détail qui structure la tenue.",
      "images": [
        {
          "src": "images/demo/montre-05.jpg",
          "thumb": "images/demo/montre-05.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "MONTRE",
      "rating": 4.6000000000000005,
      "reviews": 92
    },
    {
      "id": 56,
      "catId": "montres",
      "name": "Montre Drop 06",
      "price": 26000,
      "badge": "new",
      "desc": "Montre au design épuré, le détail qui structure la tenue.",
      "images": [
        {
          "src": "images/demo/montre-06.jpg",
          "thumb": "images/demo/montre-06.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "MONTRE",
      "rating": 4.7,
      "reviews": 105
    },
    {
      "id": 57,
      "catId": "montres",
      "name": "Montre Drop 07",
      "price": 30000,
      "desc": "Montre au design épuré, le détail qui structure la tenue.",
      "images": [
        {
          "src": "images/demo/montre-07.jpg",
          "thumb": "images/demo/montre-07.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "MONTRE",
      "rating": 4.2,
      "reviews": 118
    },
    {
      "id": 58,
      "catId": "montres",
      "name": "Montre Drop 08",
      "price": 35000,
      "desc": "Montre au design épuré, le détail qui structure la tenue.",
      "images": [
        {
          "src": "images/demo/montre-08.jpg",
          "thumb": "images/demo/montre-08.jpg"
        }
      ],
      "sizes": [
        "Taille unique"
      ],
      "mono": "MONTRE",
      "rating": 4.3,
      "reviews": 131
    }
  ],
  "stock": {
    "4": {
      "S": 6,
      "M": 6,
      "L": 1,
      "XL": 3,
      "XXL": 1
    },
    "5": {
      "38": 6,
      "40": 0,
      "42": 1,
      "44": 3
    },
    "6": {
      "S": 0,
      "M": 6,
      "L": 0,
      "XL": 3
    },
    "17": {
      "nb530::41": 0,
      "nb530::42": 0,
      "nb530::43": 2,
      "nb530::44": 2,
      "nb530::45": 0,
      "nb740b::41": 0,
      "nb740b::42": 0,
      "nb740b::43": 1,
      "nb740b::44": 2,
      "nb740b::45": 0,
      "nb740g::41": 0,
      "nb740g::42": 0,
      "nb740g::43": 1,
      "nb740g::44": 0,
      "nb740g::45": 0,
      "nbrose::36": 1,
      "nbrose::37": 0,
      "nbrose::38": 0
    },
    "18": {
      "askay::41": 0,
      "askay::42": 0,
      "askay::43": 0,
      "askay::44": 0,
      "askay::45": 0,
      "asviol::41": 1,
      "asviol::42": 0,
      "asviol::43": 0,
      "asviol::44": 0,
      "asviol::45": 0
    },
    "19": {
      "S": 3,
      "M": 4,
      "L": 5,
      "XL": 6,
      "XXL": 7
    },
    "20": {
      "S": 4,
      "M": 5,
      "L": 6,
      "XL": 7,
      "XXL": 3
    },
    "21": {
      "S": 5,
      "M": 6,
      "L": 7,
      "XL": 3,
      "XXL": 4
    },
    "22": {
      "S": 6,
      "M": 7,
      "L": 3,
      "XL": 4,
      "XXL": 5
    },
    "23": {
      "S": 7,
      "M": 3,
      "L": 4,
      "XL": 5,
      "XXL": 6
    },
    "24": {
      "S": 3,
      "M": 4,
      "L": 5,
      "XL": 6,
      "XXL": 7
    },
    "25": {
      "S": 4,
      "M": 5,
      "L": 6,
      "XL": 7,
      "XXL": 3
    },
    "26": {
      "S": 3,
      "M": 4,
      "L": 5,
      "XL": 6,
      "XXL": 7
    },
    "27": {
      "S": 4,
      "M": 5,
      "L": 6,
      "XL": 7,
      "XXL": 3
    },
    "28": {
      "S": 5,
      "M": 6,
      "L": 7,
      "XL": 3,
      "XXL": 4
    },
    "29": {
      "S": 6,
      "M": 7,
      "L": 3,
      "XL": 4,
      "XXL": 5
    },
    "30": {
      "S": 7,
      "M": 3,
      "L": 4,
      "XL": 5,
      "XXL": 6
    },
    "31": {
      "S": 3,
      "M": 4,
      "L": 5,
      "XL": 6,
      "XXL": 7
    },
    "32": {
      "39": 3,
      "40": 4,
      "41": 5,
      "42": 6,
      "43": 7,
      "44": 3,
      "45": 4
    },
    "33": {
      "39": 4,
      "40": 5,
      "41": 6,
      "42": 7,
      "43": 3,
      "44": 4,
      "45": 5
    },
    "34": {
      "39": 5,
      "40": 6,
      "41": 7,
      "42": 3,
      "43": 4,
      "44": 5,
      "45": 6
    },
    "35": {
      "39": 6,
      "40": 7,
      "41": 3,
      "42": 4,
      "43": 5,
      "44": 6,
      "45": 7
    },
    "36": {
      "39": 7,
      "40": 3,
      "41": 4,
      "42": 5,
      "43": 6,
      "44": 7,
      "45": 3
    },
    "37": {
      "39": 3,
      "40": 4,
      "41": 5,
      "42": 6,
      "43": 7,
      "44": 3,
      "45": 4
    },
    "38": {
      "39": 4,
      "40": 5,
      "41": 6,
      "42": 7,
      "43": 3,
      "44": 4,
      "45": 5
    },
    "39": {
      "Taille unique": 6
    },
    "40": {
      "Taille unique": 7
    },
    "41": {
      "Taille unique": 8
    },
    "42": {
      "Taille unique": 6
    },
    "43": {
      "Taille unique": 7
    },
    "44": {
      "Taille unique": 8
    },
    "45": {
      "Taille unique": 6
    },
    "46": {
      "Taille unique": 7
    },
    "47": {
      "Taille unique": 6
    },
    "48": {
      "Taille unique": 7
    },
    "49": {
      "Taille unique": 8
    },
    "50": {
      "Taille unique": 6
    },
    "51": {
      "Taille unique": 6
    },
    "52": {
      "Taille unique": 7
    },
    "53": {
      "Taille unique": 8
    },
    "54": {
      "Taille unique": 6
    },
    "55": {
      "Taille unique": 7
    },
    "56": {
      "Taille unique": 8
    },
    "57": {
      "Taille unique": 6
    },
    "58": {
      "Taille unique": 7
    }
  }
};
