# Modules

| Module | Adresse | Rôle |
|---|---|---|
| `dashboard` | `#home` | Semaine en cours, objectifs du jour, espaces à venir |
| `goals` | `#goals`, `#goal-…` | Objectifs, relevés, historique |
| `progress` | `#progress` | Relevés par semaine et par objectif |
| `search` | `#search` | Pages, objectifs et notes |
| `preferences` | `#preferences` | Prénom, thème, langue, sauvegarde, installation |
| `costs` | `#costs` | Services utilisés et mode gratuit |

## Ajouter un module

1. Créer `modules/nom/index.js`, qui exporte `{ routes, actions, search }` (`search` est facultatif).
2. L'ajouter à `modules/registry.js`.
3. Une vue renvoie `{ title, body, after }`. Un bouton déclare `data-action="nom.action"`, un formulaire `data-submit`.
4. Ajouter les textes dans `content/fr.js` et `content/en.js`, puis lancer `npm run precache`.

Un module n'importe jamais un autre module. Une règle partagée va dans `domain/`.

## Liste de validation

- Fonctionne en ligne, hors connexion et après rechargement.
- Données présentes après sauvegarde puis import.
- Affichage correct à 320, 390, 768 et 1280 px, en clair et en sombre, en français et en anglais.
- Utilisable au clavier. Aucun bouton sans action réelle.
- Tests automatiques ajoutés et réussis.
