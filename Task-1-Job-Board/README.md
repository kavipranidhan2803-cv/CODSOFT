# JobPortal — Full-Stack Job Board Web Application

> **CodSoft Web Development Internship — Level 2, Task 1: Job Board**  
> Repository: [https://github.com/kavipranidhan2803-cv/CODSOFT_TASK-1](https://github.com/kavipranidhan2803-cv/CODSOFT_TASK-1)

A modern, responsive full-stack Job Board built with **React (Vite)**, **Tailwind CSS v4**, **Framer Motion**, **Node.js / Express**, **PostgreSQL**, and **Prisma 6**. Supports role-based authentication for Employers and Candidates, smart job discovery & filtering, full job CRUD, PDF/DOC/DOCX resume uploads, email notifications, Dark/Light mode, and smooth micro-interactions.

---

## Key Features

- **Public Job Discovery**
  - Hero quick-search bar (`keyword` + `location`) and live **Featured Jobs** grid on the Home page.
  - Debounced search & location filters synced with URL query parameters on `/jobs`.
  - Smart filter pills for **Work Mode** (`Remote`, `Hybrid`, `On-site`), **Job Type** (`Full-time`, `Internship`, `Contract`), and **Experience Level** (`Entry-level`, `Mid-level`, `Senior`, `Lead`).
  - Rich Job Detail pages (`/jobs/:id`) with requirements checklist, company card, applicant count, bookmark toggle, and interactive Apply modal.
- **Authentication & Role-Based Access**
  - Secure JWT auth with `bcryptjs` password hashing (`EMPLOYER` vs. `CANDIDATE`).
  - One-click **Demo Employer** and **Demo Candidate** login buttons for fast evaluation.
  - Reusable `requireAuth`, `optionalAuth`, and `requireRole` middleware protecting API routes.
- **Employer Dashboard (`/employer/dashboard`)**
  - Summary stat cards (**Total Jobs Posted**, **Total Applicants**, **Shortlisted**, **Interviews**).
  - Animated slide-over drawer for **Create / Edit Job** and confirmation modal for **Delete Job**.
  - **Incoming Applicants** management with job/status filters, cover note previews, resume links, and live status dropdown (`Applied`, `Shortlisted`, `Interview`, `Rejected`) that automatically triggers email notifications.
- **Candidate Dashboard (`/candidate/dashboard`)**
  - Summary stat cards (**Applications**, **Shortlisted**, **Interviews**, **Saved Jobs**).
  - **My Applications** tracker with color-coded live status badges and resume links.
  - **Saved Jobs** grid with instant bookmark toggling.
  - **Profile Settings** for editing name/bio and uploading or replacing a default PDF/DOC/DOCX resume.
- **Resume Upload & Email Notifications**
  - Multer upload middleware enforcing `.pdf`, `.doc`, `.docx` validation (extension + MIME) and a **5 MB** limit with static `/uploads` serving and safe headers.
  - Nodemailer notification service supporting **SMTP**, **Ethereal preview inboxes**, or a graceful **console fallback** that never blocks API responses.
- **UI Polish & Accessibility**
  - Class-based **Dark / Light Mode** persisted in `localStorage` with zero theme flash.
  - Global animated **Toast notification system** (`success` / `error` / `info`) with optional email preview links.
  - **Framer Motion** page transitions, `layoutId` tab underlines, spring-pop bookmarking, skeleton loaders, press micro-interactions, and `<MotionConfig reducedMotion="user">`.
  - Mobile-first responsive layouts, collapsible filters, accessible `Escape`/backdrop-dismissable modals, sticky glassmorphism Navbar, Footer, and styled `404` page.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`/client`)** | React 19 (Vite 6), Tailwind CSS v4, Framer Motion, Lucide React, React Router |
| **Backend (`/server`)** | Node.js (ESM), Express 4, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, Morgan |
| **Database** | PostgreSQL, Prisma 6 (`@prisma/client`) |
| **Files & Email** | Multer (PDF/DOC/DOCX up to 5 MB), Nodemailer (SMTP / Ethereal / Console) |

---

## Project Structure

```text
job-portal/
├── client/
│   ├── src/
│   │   ├── components/       # Navbar, Footer, JobCard, Modals, Drawers, ToastContainer
│   │   ├── context/          # AuthContext, ThemeContext, ToastContext
│   │   ├── pages/            # Home, Jobs, JobDetail, Login, Register, Dashboards, NotFound
│   │   ├── services/         # Fetch API client (JSON + FormData aware)
│   │   ├── utils/            # Job constants, badge styles, date helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js        # Proxies /api and /uploads to :5000
├── server/
│   ├── prisma/
│   │   └── schema.prisma     # User, Job, Application models + enums
│   ├── src/
│   │   ├── config/           # env.js, db.js (Prisma singleton)
│   │   ├── controllers/      # auth, job, employer, candidate controllers
│   │   ├── middleware/       # auth (JWT/RBAC), upload (Multer)
│   │   ├── routes/           # authRoutes, jobRoutes, employerRoutes, candidateRoutes
│   │   ├── utils/            # jwt, userSerializer, jobEnums, mailer
│   │   ├── app.js
│   │   └── server.js
│   ├── uploads/              # Local resume uploads (gitignored except .gitkeep)
│   ├── .env.example
│   ├── package.json
│   └── seed.js               # Idempotent demo data seeder
├── .gitignore
├── package.json              # Root monorepo scripts
└── README.md
```

---

## Local Setup Instructions

### 1. Prerequisites
- **Node.js** 18+ (LTS recommended)
- **PostgreSQL** running locally (or a hosted PostgreSQL URI such as Neon / Supabase)

### 2. Clone & install dependencies
```bash
git clone https://github.com/kavipranidhan2803-cv/CODSOFT_TASK-1.git
cd CODSOFT_TASK-1
npm run install:all
```

### 3. Create the PostgreSQL database
Using `psql` (or pgAdmin):
```sql
CREATE DATABASE jobportal;
```

### 4. Configure environment variables
Copy `server/.env.example` to `server/.env` and update your credentials:
```bash
cp server/.env.example server/.env
```
Key variables in `server/.env`:
- `DATABASE_URL` — PostgreSQL connection string (e.g. `postgresql://postgres:postgres@localhost:5432/jobportal?schema=public`)
- `JWT_SECRET` — Strong random string used to sign JWT tokens
- `JWT_EXPIRES_IN` — Token lifetime (default: `7d`)
- `CLIENT_URL` — Allowed CORS origin (default: `http://localhost:5173`)

### 5. Push Prisma schema & seed demo data
```bash
npm --prefix server run prisma:generate
npm --prefix server run prisma:push
npm run seed
```
*(Optional: run `npm run seed:reset` to wipe existing tables and re-seed from scratch.)*

### 6. Start both servers
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000`
- **Health Check**: `http://localhost:5000/api/health`

---

## Optional Email Notification Modes

Emails are dispatched through `server/src/utils/mailer.js` in three automatic tiers:
1. **SMTP (Production / Real Inbox)**: Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in `server/.env`.
2. **Ethereal (Test Inbox with Preview URL)**: Leave SMTP blank and set `USE_ETHEREAL=true`. A disposable test inbox is created automatically and the preview URL is logged and shown in the UI confirmation/toast.
3. **Console Fallback (Default)**: When neither SMTP nor Ethereal is enabled (or if delivery fails), formatted email summaries are logged cleanly to the server console without ever breaking API requests.

---

## Demo Accounts

| Role | Email | Password | Seeded Data |
| --- | --- | --- | --- |
| **Employer** | `employer@demo.com` | `Demo@123` | Company: `Northstar Labs` · 6 tech job listings |
| **Candidate** | `candidate@demo.com` | `Demo@123` | 2 pre-saved jobs in `savedJobs` |

---

## API Endpoints Summary

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & PostgreSQL connectivity check |
| `POST` | `/api/auth/register` | Public | Register a new Employer or Candidate |
| `POST` | `/api/auth/login` | Public | Sign in and receive JWT + user profile |
| `GET` | `/api/auth/me` | Auth | Fetch current authenticated user |
| `GET` | `/api/jobs` | Public / Optional Auth | List jobs (`search`, `location`, `workMode`, `jobType`, `experienceLevel`, `featured`) |
| `GET` | `/api/jobs/:id` | Public / Optional Auth | Full job details (`isSaved` & `hasApplied` when signed in) |
| `POST` | `/api/jobs` | Employer | Create a new job posting |
| `PUT` | `/api/jobs/:id` | Employer (Owner) | Update an owned job posting |
| `DELETE` | `/api/jobs/:id` | Employer (Owner) | Delete an owned job posting (cascades applications) |
| `POST` | `/api/jobs/:id/save` | Candidate | Toggle bookmark on a job |
| `POST` | `/api/jobs/:id/apply` | Candidate | Submit application (`multipart/form-data` resume or profile resume) |
| `GET` | `/api/employer/jobs` | Employer | List employer's jobs + dashboard stats |
| `GET` | `/api/employer/applications` | Employer | List incoming applicants (`jobId`, `status` filters) |
| `PATCH` | `/api/employer/applications/:id/status` | Employer (Owner) | Update application status & trigger email notification |
| `GET` | `/api/candidate/applications` | Candidate | List candidate's applications + summary stats |
| `GET` | `/api/candidate/saved-jobs` | Candidate | List candidate's bookmarked jobs |
| `PATCH` | `/api/candidate/profile` | Candidate | Update name, bio, and optional default resume |

---

## Useful Root Scripts

```bash
npm run install:all    # Install root, server, and client dependencies
npm run dev            # Run Express API (:5000) and Vite client (:5173) concurrently
npm run seed           # Idempotent demo data seed
npm run seed:reset     # Clear tables and re-seed from scratch
npm run build:client   # Production Vite build
npm --prefix server run prisma:studio  # Open Prisma Studio DB GUI
```
