# Planchette / CH'TRI COACHING

Stratégie de nutrition et de ravitaillement pour les athlètes.

| Dossier | Contenu |
| --- | --- |
| `frontend/` | Front office athlète (React + TypeScript + Vite) : profil, plan de ravitaillement minuté, produits, chrono avec rappels et jauges. Voir `frontend/README.md`. |
| `backoffice/` | Back-office coach (Next.js + MongoDB). Voir `backoffice/README.md`. |
| `src/`, `scripts/` | API produits (Express + MongoDB) alimentée par l'import Open Food Facts. |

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
