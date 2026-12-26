# Maintenance

## Publier une version

1. Modifier le numéro dans `package.json` et `core/version.js`, puis compléter `CHANGELOG.md`.
2. `npm run precache`, `npm run check`, `npm run test:e2e`.
3. Envoyer sur `main`.

## Revenir en arrière

Annulez le dernier changement avec `git revert`, relancez `npm run precache`, puis envoyez sur `main`.

## Modifier la structure des données

Augmentez `DB_VERSION` dans `data/schema.js` et ajoutez une étape dans `data/db.js`, sans modifier les anciennes. Les sauvegardes d'une version antérieure doivent rester lisibles : ajoutez un test.
