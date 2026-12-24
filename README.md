# Job Board Web Application — Phase 1

Modern, responsive Job Board built in phases. **Phase 1** establishes the monorepo foundation, PostgreSQL (Prisma) database schema, idempotent seed script, Express health-check API, and minimal React (Vite) verification shell.

## Tech Stack
- **Frontend (`/client`)**: React 19 (Vite), Tailwind CSS v4, Framer Motion, Lucide React
- **Backend (`/server`)**: Node.js (ESM), Express, Helmet, CORS, Morgan, bcryptjs
- **Database**: PostgreSQL with Prisma 6 — single `DATABASE_URL` in `server/.env`

## Project Structure
```text
job-portal/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── env.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   ├── package.json
│   └── seed.js
├── .gitignore
├── package.json
└── README.md
```

## Quick Start Commands

### 1. Install dependencies
```powershell
npm run install:all
```

### 2. Configure PostgreSQL connection
Copy `server/.env.example` to `server/.env` (already created for local development) and set `DATABASE_URL` to either:
- Local PostgreSQL: `postgresql://postgres:postgres@localhost:5432/jobboard?schema=public`
- Cloud PostgreSQL (e.g. Neon, Supabase, Render): paste your connection URI

### 3. Generate Prisma client & apply schema
Run from the repo root (or `cd server` and drop `--prefix server`):
```powershell
# Generate Prisma Client
npm --prefix server run prisma:generate

# Option A: Create & apply a versioned migration (recommended)
npm --prefix server exec prisma migrate dev -- --name init

# Option B: Push schema directly without creating a migration file
npm --prefix server run prisma:push
```

### 4. Seed the database
```powershell
# Safe idempotent upsert (can be re-run without duplicates)
npm run seed

# Optional: clear existing tables and re-seed from scratch
npm run seed:reset
```

Demo accounts created by `seed.js`:
- **Employer**: `employer@demo.com` / `Demo@123`
- **Candidate**: `candidate@demo.com` / `Demo@123` (2 jobs pre-saved in `savedJobs`)

### 5. Run both servers
```powershell
npm run dev
```
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- Health check: http://localhost:5000/api/health

### 6. Optional: Inspect data with Prisma Studio
```powershell
npm --prefix server run prisma:studio
```
