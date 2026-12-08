# Synchronisation des images produits

`data/image-manifest.json` est le registre des images déjà en ligne.
Chaque entrée associe une image source à son fichier `images/demo/...` et à l'id
du produit correspondant. C'est ce registre qui permet de reconnaître une
nouvelle image quand tu en ajoutes une dans un dossier.

## Ajouter des images

1. Dépose les nouvelles images dans l'un de ces dossiers :

   - `images/Haut`
   - `images/Bas`
   - `images/Chausures`
   - `images/accesoire/Chapeau`
   - `images/accesoire/Lunettes`
   - `images/accesoire/Montres`

2. Vérifie ce qui sera ajouté (aucun fichier modifié) :

   ```bash
   node tools/sync-demo-images.js --check
   ```

3. Ajoute-les au catalogue :

   ```bash
   node tools/sync-demo-images.js
   ```

Le script copie chaque nouvelle image dans `images/demo/` avec un nom propre,
crée le produit (nom, prix, tailles, stock, note) et met à jour
`data/image-manifest.json`.

## Nouveau dossier / nouvelle catégorie

Ajoute un bloc dans la liste `GROUPS` en haut de
`tools/sync-demo-images.js` (dossier source, préfixe, `catId`, nom de la
catégorie, tailles, prix, description), puis relance le script.

## Remarque

Ces produits sont des données de démonstration pour la vitrine statique
(GitHub Pages). Le backend SQLite n'est pas concerné par ce registre.
