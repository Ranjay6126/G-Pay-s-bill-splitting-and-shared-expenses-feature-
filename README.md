# G-Pay — Split Bills with Friends

G-Pay is a simple web app to split bills with friends. Add a group, add your
friends, add an expense, and G-Pay works out who owes whom.

Think of it like Google Pay's "split" feature, but it runs on your own computer.

---

## Features

G-Pay does everything Google Pay's "split" feature does, plus a few extras.

**Accounts and security**

- **Email + password accounts** — everyone signs up with their Gmail address and a
  password. Passwords are hashed with scrypt, so the app never stores them in plain text.
- **Sessions** — you stay signed in with a secure token that expires after 30 days.
- **Sign out** — one tap on the arrow button in the sidebar (or header on mobile).

**Groups and people**

- **Create groups** — a trip, a flat, a party, anything.
- **Admin per group** — whoever creates a group is its **Admin**, and the admin's name
  is shown on the group card and inside the group.
- **Admin controls** — only the admin can add or remove members and delete the group.
- **Add friends** — add the people you split bills with. Only the person who added a
  friend (or the friend themselves) can remove them.
- **Profile photos** — everyone can upload a picture for their account.

**Expenses**

- **Add an expense** — what it was for, how much, who paid, the date and the category.
- **Four ways to split** — Equally, Exact amounts, Percent (%) or Shares.
- **Split with the right people** — pick exactly who shares each bill.
- **Search expenses** — search by bill name, category or who paid.
- **Delete an expense** — the person who paid or the group admin can delete it.

**Balances and settling up**

- **Live balances** — green (+) means you get money back, red (-) means you owe money.
- **Smart suggestions** — G-Pay suggests the smallest number of payments to settle up.
- **Record a payment** — log a single payment between two people.
- **Settle all in one tap** — clear every outstanding balance at once, with an optional
  **reason** that is saved into the payment history.

**Group chat**

- **Chat with your group** — every group has a chat so members can talk about the bills.
- **Reason on every message** — attach an optional reason so everyone knows why an item
  was added.

**Look and feel**

- **Dashboard** — your net balance, what you are owed, what you owe and total spent.
- **Download app button** — a shortcut for the phone app (coming soon).
- **Mobile ready** — the whole app is responsive and works great on a phone.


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

1. **Create an account** — open the app and sign up with your email and a password.
2. Go to **Groups** and create a group. You become the **Admin** of it.
3. Open the group and add friends to it.
4. Click **Add an expense**. Choose how to split it, then save.
5. Check the **Dashboard** and the group's **Balances** to see who owes what.
6. Use **Settle up** to record a payment, or **Settle all** to clear everything at once.
7. Open the **Chat** tab to talk with the group about any expense.

Demo accounts (created with `npm run db:init -- --seed`) all use the password
**`gpay1234`** — for example `you@gpay.app`, `aarav@gpay.app`, `sara@gpay.app`.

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
