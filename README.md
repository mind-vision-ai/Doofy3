# MIND & VISION AI

THINK BETTER. SPEAK BETTER. BUILD BETTER.

Application web installable, gratuite et utilisable hors connexion. Aucun compte, aucun service externe, aucune étape de compilation.

État : phase 1 sur 9 (application et interface). Voir le [journal des modifications](CHANGELOG.md).

## Démarrer

Il faut [Node.js](https://nodejs.org) 22 ou plus récent.

    npm install        # outils de test uniquement
    npm start          # http://localhost:4173/mind-vision-ai/
    npm run check      # tests rapides
    npm run test:e2e   # tests dans un vrai navigateur (une fois : npx playwright install chromium)

Après chaque modification du site, lancez `npm run precache` : sans cela, les utilisateurs gardent l'ancienne version. `npm run check` le vérifie.

## Documentation

- [Installation sur téléphone et ordinateur](docs/installation.md)
- [Documentation technique](docs/technique.md)
- [Modules](docs/modules.md)
- [Mise en ligne](docs/deploiement.md)
- [Maintenance](docs/maintenance.md)
