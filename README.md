# Dealer Points & Coop Manager

A web app for managing dealer points accrual, coop balances, and generating statements.

## Features
- Multi-user login (your internal team)
- Per-dealer accrual rates and coop percentages
- CSV and Excel sales data import with auto point calculation
- Full transaction history per dealer
- One-click CSV statement download per dealer
- Hosted on Render.com (free/starter tier)

---

## Local development setup

### Prerequisites
- Node.js 18+
- PostgreSQL (local or a free cloud instance like [Supabase](https://supabase.com))

### 1. Clone and install

```bash
# Install root dependencies
npm install

# Install server dependencies
cd server && npm install && cd ..

# Install client dependencies
cd client && npm install && cd ..
```

### 2. Set up the database

Create a PostgreSQL database, then run the schema:

```bash
psql YOUR_DATABASE_URL -f server/db/schema.sql
```

### 3. Configure environment

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:
```
DATABASE_URL=postgresql://user:password@localhost:5432/dealer_points
JWT_SECRET=pick-a-long-random-string-here
NODE_ENV=development
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
```

### 4. Run locally

```bash
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:4000

---

## Deploy to Render.com

### Step 1 — Create a PostgreSQL database on Render

1. Go to [render.com](https://render.com) → **New → PostgreSQL**
2. Name it `dealer-points-db`
3. Choose the **Free** plan
4. Copy the **Internal Database URL** for use below

### Step 2 — Run the schema

In Render's database dashboard, open the **Shell** tab and paste the contents of `server/db/schema.sql` to create the tables.

### Step 3 — Deploy the server

1. Render → **New → Web Service**
2. Connect your GitHub repo
3. Settings:
   - **Root directory**: `server`
   - **Build command**: `npm install`
   - **Start command**: `node index.js`
4. Add environment variables:
   - `DATABASE_URL` → paste the Internal Database URL from Step 1
   - `JWT_SECRET` → any long random string (e.g. generate with `openssl rand -hex 32`)
   - `NODE_ENV` → `production`

### Step 4 — Deploy the client

1. Render → **New → Static Site**
2. Connect the same repo
3. Settings:
   - **Root directory**: `client`
   - **Build command**: `npm install && npm run build`
   - **Publish directory**: `dist`
4. Add environment variable:
   - `VITE_API_URL` → your server's Render URL (e.g. `https://dealer-points-api.onrender.com`)

> **Tip**: On Render's free tier, services spin down after 15 minutes of inactivity and take ~30 seconds to wake up. Upgrade to Starter ($7/mo) to keep it always-on.

---

## CSV import format

| Column | Example | Notes |
|---|---|---|
| `dealer_account` | AC-1001 | Must match an existing account number |
| `date` | 2025-04-01 | YYYY-MM-DD |
| `sales_amount` | 42000 | Dollar amount, no $ sign |
| `description` | Apr sales | Optional |

---

## Project structure

```
dealer-points/
├── server/
│   ├── index.js          # Express entry point
│   ├── db/
│   │   ├── pool.js       # PostgreSQL connection
│   │   └── schema.sql    # Table definitions
│   ├── middleware/
│   │   └── auth.js       # JWT verification
│   └── routes/
│       ├── auth.js       # Login / register
│       ├── dealers.js    # Dealer CRUD
│       ├── transactions.js  # Transactions + statement download
│       └── import.js     # CSV/Excel upload
└── client/
    └── src/
        ├── lib/
        │   ├── api.js    # Fetch wrapper
        │   └── auth.jsx  # Auth context
        └── pages/
            ├── Login.jsx
            ├── Dealers.jsx
            ├── DealerDetail.jsx
            └── Import.jsx
```
