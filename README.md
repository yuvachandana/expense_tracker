# MERN Monthly Expense Tracker

- **MongoDB** + **Express** + **Node** API in `server/`
- **React** (Vite) UI in `client/`

## Run it

You need Node 18+ and a MongoDB (local, or a free MongoDB Atlas cluster).

### 1. API
```bash
cd server
npm install
cp .env.example .env      # edit MONGO_URI if needed
npm run dev               # http://localhost:5000
```

### 2. Client (in a second terminal)
```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

Open http://localhost:5173. The Vite dev server proxies `/api` to the Express server.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/expenses?month=YYYY-MM` | Expenses, total, per-category totals and budget for a month |
| POST | `/api/expenses` | Add `{ description, amount, category, date }` |
| DELETE | `/api/expenses/:id` | Delete one expense |
| DELETE | `/api/expenses?month=YYYY-MM` | Clear a whole month |
| PUT | `/api/expenses/budget` | Set `{ month, amount }` budget |
