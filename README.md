# my-api 🚀

API REST — **Node.js + Express + PostgreSQL (Prisma)**

---

## Stack technique

| Couche | Outil |
|---|---|
| Framework | Express 4 |
| ORM | Prisma 5 |
| Base de données | PostgreSQL 16 |
| Auth | JWT + bcrypt |
| Validation | Joi |
| Logging | Winston + Morgan |
| Tests | Jest + Supertest |
| Linting | ESLint + Prettier |
| Conteneurisation | Docker + Docker Compose |

---

## Architecture

```
my-api/
├── prisma/
│   ├── schema.prisma       # Schéma de la base de données
│   └── seed.js             # Données initiales
├── src/
│   ├── config/
│   │   ├── database.js     # Client Prisma (singleton)
│   │   └── env.js          # Chargement & validation des variables d'env
│   ├── controllers/        # Gestion des requêtes/réponses HTTP
│   ├── middlewares/
│   │   ├── auth.middleware.js      # Garde JWT
│   │   ├── error.middleware.js     # Gestion centralisée des erreurs
│   │   └── validate.middleware.js  # Validation Joi
│   ├── models/
│   │   └── schemas.js      # Schémas de validation des entrées
│   ├── routes/             # Définition des routes Express
│   ├── services/           # Logique métier & accès BDD
│   ├── utils/
│   │   ├── logger.js       # Logger Winston
│   │   └── response.js     # Helpers de réponse JSON standardisées
│   └── app.js              # Point d'entrée — configuration Express
├── tests/                  # Tests Jest + Supertest
├── .env.example
├── .gitignore
├── docker-compose.yml
├── Dockerfile
└── package.json
```

---

## Installation

### Prérequis

- Node.js ≥ 18
- PostgreSQL 14+ **ou** Docker

### 1. Cloner & configurer

```bash
git clone https://github.com/ton-pseudo/my-api.git
cd my-api

cp .env.example .env
# Éditer .env avec tes valeurs
```

### 2a. Lancer sans Docker

```bash
# Installer les dépendances
npm install

# Générer le client Prisma
npm run db:generate

# Appliquer les migrations
npm run db:migrate

# (Optionnel) Insérer des données de test
npm run db:seed

# Démarrer en développement
npm run dev
```

### 2b. Lancer avec Docker

```bash
docker-compose up --build
```

> L'API sera disponible sur `http://localhost:3000`

---

## Endpoints

### Health

```
GET /api/v1/health
```

### Auth

| Méthode | Route | Description | Auth |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Créer un compte | — |
| POST | `/api/v1/auth/login` | Se connecter | — |
| GET | `/api/v1/auth/me` | Mon profil | ✅ |

### Users

| Méthode | Route | Description | Auth | Rôle |
|---|---|---|---|---|
| GET | `/api/v1/users` | Liste paginée | ✅ | ADMIN |
| GET | `/api/v1/users/:id` | Un utilisateur | ✅ | — |
| PATCH | `/api/v1/users/:id` | Modifier | ✅ | — |
| DELETE | `/api/v1/users/:id` | Supprimer | ✅ | ADMIN |

---

## Format des réponses

Toutes les réponses suivent ce format :

```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

---

## Scripts disponibles

```bash
npm run dev          # Démarrage avec nodemon
npm start            # Démarrage en production
npm test             # Tests Jest
npm run lint         # ESLint
npm run lint:fix     # ESLint avec correction auto
npm run format       # Prettier
npm run db:migrate   # Migration Prisma
npm run db:generate  # Générer le client Prisma
npm run db:studio    # Interface visuelle Prisma
npm run db:seed      # Insérer les données initiales
```

---

## Tests

```bash
npm test
```

> ⚠️ Les tests utilisent la base de données configurée dans `.env`. Pense à utiliser une base dédiée aux tests.

---

## Variables d'environnement

| Variable | Description | Exemple |
|---|---|---|
| `NODE_ENV` | Environnement | `development` |
| `PORT` | Port HTTP | `3000` |
| `DATABASE_URL` | URL PostgreSQL (Prisma) | `postgresql://...` |
| `JWT_SECRET` | Clé secrète JWT | `un_secret_long` |
| `JWT_EXPIRES_IN` | Durée du token | `7d` |
| `CORS_ORIGINS` | Origines autorisées | `http://localhost:5173` |

---

## Contribuer

1. Fork le repo
2. Crée une branche : `git checkout -b feat/ma-feature`
3. Commit : `git commit -m "feat: ma feature"`
4. Push : `git push origin feat/ma-feature`
5. Ouvre une Pull Request

---

## Licence

MIT
