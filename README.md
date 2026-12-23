# Planchette / CH'TRI COACHING

Stratégie de nutrition et de ravitaillement pour les athlètes.

| Dossier | Contenu |
| --- | --- |
| `frontend/` | Front office athlète (React + TypeScript + Vite) : profil, plan de ravitaillement minuté, produits, chrono avec rappels et jauges. Voir `frontend/README.md`. |
| `backoffice/` | Back-office coach (Next.js + MongoDB). Voir `backoffice/README.md`. |
| `src/`, `scripts/` | API produits (Express + MongoDB) alimentée par l'import Open Food Facts. |

## Lancer toute l'application

Double-cliquer sur `lancer.bat`, ou à la racine du projet :

```bash
npm run app
```

Le lanceur (`scripts/lancer.mjs`) vérifie l'installation (`node_modules`, `.env`, `backoffice/.env.local`), démarre MongoDB s'il est arrêté (Windows demande alors une autorisation), puis lance ensemble :

| Programme | Adresse |
| --- | --- |
| API | http://localhost:3000 |
| Back office | http://localhost:3001 |
| Front office | http://localhost:5173 |

Il affiche « OK » ou « ÉCHEC » pour chacun et ouvre le back office et le front office dans le navigateur. Ctrl+C dans sa fenêtre arrête tout, sauf MongoDB. Option `--sans-navigateur` : `node scripts/lancer.mjs --sans-navigateur`.

Avant le premier lancement, faire `npm install` à la racine, dans `backoffice/` et dans `frontend/`, et créer les fichiers `.env` (racine) et `.env.local` (`backoffice/`) à partir des `.env.example`.

> **À conserver :** le script `"app": "node scripts/lancer.mjs"` de `package.json`. Toute modification de ce fichier doit le garder, ainsi que `scripts/lancer.mjs` et `lancer.bat`. Si un programme change de port ou de dossier, mettre à jour la liste `SERVICES` en tête de `scripts/lancer.mjs`.

## API

```bash
cp .env.example .env   # renseigner MONGODB_URI et AUTH_SECRET
npm install
npm run import:marques   # produits des marques sportives, depuis l'API Open Food Facts (2 à 5 min)
# ou : npm run import:marques -- maurten overstims   (seulement ces marques)
# ou, pour tout le catalogue sportif : npm run import:off -- chemin/vers/export-openfoodfacts.csv
npm run dev            # http://localhost:3000
npm test
```

Collections MongoDB :

| Collection | Contenu |
| --- | --- |
| `accounts` | Comptes : adresse e-mail et mot de passe chiffré (argon2id), rien d'autre |
| `users` | Profil de l'athlète, marques et produits choisis, relié à son compte |
| `plans` | Stratégies enregistrées |
| `efforts` | Séances suivies au chrono |
| `products` | Produits sportifs importés d'Open Food Facts (marque, type, valeurs par 100 g et par portion) |

Routes : `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`,
`PUT /api/me/profile`, `PUT|DELETE /api/me/plans/:id`, `PUT /api/me/efforts/:id`, `DELETE /api/me`,
`GET /api/products?brand=maurten`, `GET /api/products/brands`. La liste des marques importées par défaut est dans `src/config/brands.ts`.
La session est un cookie httpOnly signé avec `AUTH_SECRET`.

## Front office

```bash
cd frontend && npm install && npm run dev   # http://localhost:5173
```

Les calculs sont des repères généraux et ne remplacent pas l'accompagnement d'un professionnel de santé ou d'un diététicien du sport.
