# Revue de code espacée

Application qui planifie des revues de code ciblées selon le principe de la répétition espacée.
Projet final du module Clean Code (ESGI).

Contrat d'API : [`docs/swagger.yaml`](docs/swagger.yaml)

## Prérequis

- Node.js 22 ou plus récent
- npm

## Back

```bash
cd back
npm install
npm start               # API sur http://localhost:8080
npm test                # tests
npm run test:coverage   # tests + couverture (rapport HTML dans back/coverage/)
```

## Front

```bash
cd front
npm install
npm run dev             # application sur http://localhost:5173
npm test                # tests
npm run test:coverage   # tests + couverture (rapport HTML dans front/coverage/)
```

Par défaut, le front appelle le back sur `http://localhost:8080`.
Pour le brancher sur un autre back, créer un fichier `front/.env` à partir de `front/.env.example`
et modifier `VITE_API_URL`.

## Architecture

_À compléter : schéma(s) front et back, couches de l'architecture hexagonale._

## Choix de conception

_À compléter au fil du projet : justification des choix._
