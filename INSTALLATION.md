# Cours protégé par l'achat (FlexPay) — installation

Le cours s'ouvre seulement avec le lien personnel reçu après un paiement confirmé.
Rien d'autre ne change : le paiement FlexPay, les téléchargements de fichiers et les produits existants restent identiques.

## 1. Mettre les fichiers sur GitHub
Branche déployée par Hostinger : `claude/zealous-davinci-1rq34t` (dépôt Fiacre-9/APPMC-COD).
Ajouter ou remplacer ces fichiers, avec exactement ces chemins :

| Fichier | Action |
|---|---|
| `src/cours.js` | NOUVEAU |
| `courses/lingala-chinois/index.html` | NOUVEAU |
| `courses/lingala-chinois/audio/.gitkeep` | NOUVEAU |
| `src/server.js` | remplacer (1 ligne ajoutée : `app.use('/cours', ...)`) |
| `src/routes/shop.js` | remplacer (redirection vers le cours + bouton « Ouvrir le cours ») |
| `src/products.js` | remplacer (accepte `cours:nom-du-dossier` comme lien d'accès) |
| `public/product-editor.js` | remplacer (indication dans le champ du lien) |

(Si ta branche a changé depuis, applique plutôt `cours-securise.patch` avec `git apply`.)

## 2. Créer le produit
Espace vendeur > nouveau produit **Numérique** > champ « lien d'accès » : `cours:lingala-chinois` (aucun fichier à téléverser) > prix > enregistrer.

## 3. Tester
Achat test avec un petit montant : après le paiement, le bouton « ▶️ Ouvrir le cours » apparaît.
Le lien `/cours/<référence>/<jeton>/` ne marche que pour cet achat payé.

## Ajouter les audios plus tard
Mettre les mp3 dans `courses/lingala-chinois/audio/` (noms : `lin-L-K.mp3`, `zh-L-K.mp3`), puis commit sur GitHub.
Pour un autre cours : un nouveau dossier `courses/mon-cours/` et le lien d'accès `cours:mon-cours`.
