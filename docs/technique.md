# Documentation technique

HTML, CSS et modules JavaScript natifs, publiés tels quels.

| Dossier | Rôle |
|---|---|
| `core/` | Démarrage, navigation, affichage sécurisé, langues, dates |
| `data/` | Schéma et validation, IndexedDB, accès aux données, sauvegarde |
| `domain/` | Calculs, sans interface ni stockage |
| `components/` | Éléments d'interface partagés |
| `modules/` | Un dossier par espace, déclaré dans `registry.js` |
| `services/` | Appareil et contrôle des coûts |
| `content/` | Textes français et anglais |

## Données

Base `mind-vision-ai`, quatre collections : `profile`, `settings`, `goals`, `checkins`. Chaque élément porte `id`, `createdAt`, `updatedAt`, `deletedAt`. Une suppression pose `deletedAt`, ce qui permet l'annulation et préparera la synchronisation. Une habitude a au plus un relevé par jour, d'identifiant `objectif:jour`. Toute écriture passe par `validate()`. Si IndexedDB est bloqué, l'application fonctionne en mémoire et affiche un avertissement.

## Sécurité

- `html` neutralise toute valeur insérée ; `core/html.js` est le seul fichier autorisé à écrire du HTML.
- La politique de sécurité de `index.html` interdit tout script intégré et tout contact avec un autre site.
- Un import est limité à 20 Mo et contrôlé élément par élément avant écriture.
- Aucune clé dans ce dépôt.

## Coûts

Tout futur service externe devra passer par `authorize()` (`services/cost/policy.js`). En mode strict, un service payant ou de coût inconnu est refusé.

## Hors connexion

`npm run precache` écrit dans `service-worker.js` la liste des fichiers et une empreinte de leur contenu. Une nouvelle version est téléchargée en arrière-plan et appliquée quand l'utilisateur choisit « Mettre à jour ».
