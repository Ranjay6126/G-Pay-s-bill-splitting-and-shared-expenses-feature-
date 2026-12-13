# G-Pay — Bill Splitting & Shared Expenses

G-Pay makes managing group payments simple and convenient. Split bills with friends, track individual
contributions, calculate outstanding balances, and settle up — all backed by a MySQL database.



## Features

- **Split bills & track contributions** — record who paid for what and split each bill equally or by
  exact amounts.
- **Balances & settle up** — every member's net balance is calculated automatically, with a
  minimum-cash-flow suggestion of exactly who should pay whom.
- **Friends & groups** — organise shared expenses into groups (trips, flats, outings) with any number
  of members, and browse the full payment history.
- **Local persistence via MySQL** — everything is stored in a MySQL database through a REST API.

## Tech stack

| Layer     | Technology                          |
| --------- | ----------------------------------- |
| Frontend  | React 18 + Vite                     |
| Backend   | Node.js + Express (ES modules)      |
| Database  | MySQL 8 (via `mysql2`)              |
| Styling   | Hand-written CSS design system      |
| Hardening | Helmet, CORS allow-list, rate limit |

## Project structure

```
.
├── client/                     # React + Vite frontend
│   ├── index.html
│   ├── vite.config.js          # dev server proxies /api -> :4000
│   └── src/
│       ├── App.jsx             # app shell, routing, current user
│       ├── api.js              # typed wrapper around the REST API
│       ├── utils.js            # currency/date formatting helpers
│       ├── styles.css          # glassmorphism design system
│       └── components/         # Sidebar, Dashboard, Groups, GroupDetail, modals…
├── server/                     # Express + MySQL API
│   ├── db/
│   │   ├── schema.sql          # table definitions
│   │   └── seed.sql            # optional demo data
│   └── src/
│       ├── index.js            # express app + startup
│       ├── db/pool.js          # mysql2 connection pool
│       ├── db/init.js          # creates DB, applies schema/seed
│       ├── routes/index.js     # REST endpoints
│       └── services/balances.js# balance + settlement math
├── docker-compose.yml          # one-command MySQL for local dev
└── package.json                # root scripts (dev / db:init / build)
```

##  Prerequisites

- Node.js 18.11+ (Node 20+ recommended)
- MySQL 8 running locally **or** Docker Desktop

## Getting started

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Start MySQL

**Option A — Docker (easiest)**

```bash
docker compose up -d
```

**Option B — your own MySQL server**

Create a database (default name `gpay`) and make sure the credentials match `server/.env`.

### 3. Configure the backend

```bash
cp server/.env.example server/.env
```

Edit `server/.env` if your MySQL credentials differ:

```ini
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
RATE_LIMIT_MAX=300
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=gpay
```

### 4. Create the tables (and optional demo data)

```bash
npm run db:init            # schema only
npm run db:init -- --seed  # schema + demo users, groups and expenses
```

### 5. Run the app

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:4000/api

The first visit shows a short onboarding screen (if the database has no users yet). Use the
**Signed in as** switcher in the sidebar to jump between accounts and see the balances from each
person's perspective.

## API reference

| Method   | Endpoint                        | Description                                  |
| -------- | ------------------------------- | -------------------------------------------- |
| `GET`    | `/api/health`                   | Service + database health                    |
| `GET`    | `/api/users`                    | List all users                               |
| `POST`   | `/api/users`                    | Create a user                                |
| `DELETE` | `/api/users/:id`                | Delete a user                                |
| `GET`    | `/api/users/:id/overview`       | Cross-group balance summary for the dashboard |
| `GET`    | `/api/groups`                   | List groups with member count + total spent  |
| `POST`   | `/api/groups`                   | Create a group with members                  |
| `GET`    | `/api/groups/:id`               | Group with its members                       |
| `DELETE` | `/api/groups/:id`               | Delete a group and its expenses              |
| `POST`   | `/api/groups/:id/members`       | Add a member                                 |
| `DELETE` | `/api/groups/:id/members/:userId` | Remove a member                            |
| `GET`    | `/api/groups/:id/expenses`      | List expenses with splits                    |
| `POST`   | `/api/groups/:id/expenses`      | Add an expense (`splitType: equal \| exact`) |
| `DELETE` | `/api/expenses/:id`             | Delete an expense                            |
| `GET`    | `/api/groups/:id/balances`      | Net balances + suggested settlements         |
| `GET`    | `/api/groups/:id/settlements`   | Payment history                              |
| `POST`   | `/api/groups/:id/settlements`   | Record a payment between two members         |

### Example — add an expense, split equally

```bash
curl -X POST http://localhost:4000/api/groups/1/expenses \
  -H "Content-Type: application/json" \
  -d '{
        "description": "Beach dinner",
        "amount": 2400,
        "category": "Food",
        "paidBy": 1,
        "splitType": "equal",
        "participants": [1, 2, 3]
      }'
```

## Security & performance

- **Helmet** sets sensible security headers on every response.
- **CORS** only allows the browser origin in `CLIENT_ORIGIN`.
- **Rate limiting** caps requests per IP per minute (`RATE_LIMIT_MAX`).
- **Input validation** runs on every write endpoint (types, lengths, amounts, dates).
- **Compression** gzips responses and request bodies are capped at 64 kB.
- All SQL uses parameterised `mysql2` queries, and writes run inside transactions.

## Data model

```
users ──< group_members >── groups
  │                            │
  │                            ├──< expenses ──< expense_splits >── users
  │                            │        └ paid_by ─────────────────> users
  └────────────────────────────┴──< settlements (from_user / to_user)
```

Balances are derived, never stored:

```
balance = paid − owed + settled_out − settled_in
   positive -> the member is owed money
   negative -> the member owes money
```

## Root scripts

| Script                  | What it does                                          |
| ----------------------- | ----------------------------------------------------- |
| `npm run install:all`   | Install root, server and client dependencies          |
| `npm run db:init`       | Create the database and apply `schema.sql`            |
| `npm run db:init -- --seed` | Above, plus demo data                             |
| `npm run dev`           | Run the API and the Vite dev server together         |
| `npm run dev:server`    | API only (http://localhost:4000)                      |
| `npm run dev:client`    | Frontend only (http://localhost:5173)                 |
| `npm run build`         | Production build of the frontend into `client/dist`   |
