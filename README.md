# G-Pay — Split Bills with Friends

G-Pay is a simple web app to split bills with friends. Add a group, add your
friends, add an expense, and G-Pay works out who owes whom.

Think of it like Google Pay's "split" feature, but it runs on your own computer.

---

## What you can do

- **Create a group** — a trip, a flat, a party, anything.
- **Add friends** — add the people you share bills with.
- **Add an expense** — who paid, how much, and who was involved.
- **Split in 4 ways** — Equally, Exact amounts, Percent (%), or Shares.
- **See balances** — green means you get money back, red means you owe money.
- **Settle up** — record a payment when someone gives money back.
- **Profile photos** — each person can upload a picture.

---

## What you need

- **Node.js** 18 or newer (20+ is best) — https://nodejs.org
- **MySQL 8** or **MariaDB** — running on your computer

If you don't have MySQL installed, the easiest way is Docker (see below).

---

## How to run it (step by step)

Open a terminal in the project folder and run these commands one by one.

### 1. Install everything

```bash
npm run install:all
```

### 2. Start the database

**Easiest way — Docker:**

```bash
docker compose up -d
```

**Already have MySQL?** Just make sure it is running, and that the details in
`server/.env` match your MySQL (see step 3).

### 3. Set up the backend settings

```bash
cp server/.env.example server/.env
```

Open `server/.env` and check these values. Change them only if your MySQL is
different:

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

### 4. Create the tables

```bash
npm run db:init
```

Want some sample data (demo users, groups and expenses) to play with?

```bash
npm run db:init -- --seed
```

### 5. Start the app

```bash
npm run dev
```

Now open **http://localhost:5173** in your browser. That's it.

---

## How to use it

1. Pick a user from the **Signed in as** dropdown (bottom of the sidebar).
2. Go to **Groups** and create a group. You become the **Admin** of it.
3. Open the group and add friends to it.
4. Click **Add an expense**. Choose how to split it, then save.
5. Check the **Dashboard** and the group's **Balances** to see who owes what.
6. Use **Settle up** to record a payment.

Tip: the **first ever user** you create is whoever you are, so start there.

---

## The four ways to split

| Mode        | What it means                                              |
| ----------- | ---------------------------------------------------------- |
| **Equally** | Everyone in the split pays the same amount.                |
| **Exact**   | You type the exact amount for each person.                 |
| **Percent** | You set a percentage for each person (must total 100%).    |
| **Shares**  | You give shares (like 2:1:1) and it splits in that ratio.  |

---

## Folder map

```
.
├── client/                 # The website (React + Vite)
│   ├── index.html
│   └── src/
│       ├── App.jsx         # Main app and page routing
│       ├── api.js          # Talks to the backend
│       ├── utils.js        # Small helper functions
│       ├── styles.css      # All the styling
│       └── components/     # Sidebar, Dashboard, modals, etc.
│
├── server/                 # The backend (Node + Express)
│   ├── db/
│   │   ├── schema.sql      # Table definitions
│   │   └── seed.sql        # Demo data
│   └── src/
│       ├── index.js        # Starts the server
│       ├── db/             # Database connection + setup
│       ├── routes/         # API endpoints
│       └── services/       # Balance and split maths
│
├── docker-compose.yml      # One-command MySQL for local dev
└── package.json            # Root scripts
```

---

## Useful commands

| Command                      | What it does                                |
| ---------------------------- | ------------------------------------------- |
| `npm run install:all`        | Install all dependencies                    |
| `npm run db:init`            | Create the database and tables              |
| `npm run db:init -- --seed`  | Create tables **and** demo data             |
| `npm run dev`                | Run backend + frontend together             |
| `npm run dev:server`         | Backend only (http://localhost:4000)        |
| `npm run dev:client`         | Frontend only (http://localhost:5173)       |
| `npm run build`              | Build the frontend for production           |

---

## Tech used

| Part       | Technology                      |
| ---------- | ------------------------------- |
| Frontend   | React 18 + Vite                 |
| Backend    | Node.js + Express               |
| Database   | MySQL 8 / MariaDB (using mysql2)|
| Styling    | Hand-written CSS                |

---

## Common problems

- **"Connection refused" for the database** — MySQL isn't running. Start it
  (Docker or your own MySQL), then run `npm run dev` again.
- **Blank page** — the backend is probably not running. Check the terminal for
  errors and make sure the API is up on http://localhost:4000/api/health.
- **Port already in use** — something else is using 5173 or 4000. Close that
  program and try again.

---

## How balances work

Balances are always calculated, never stored:

```
balance = paid - owed + paid_back - received
   green (+) -> the person gets money back
   red   (-) -> the person owes money
```

G-Pay also suggests the smallest number of payments to settle everyone up.
