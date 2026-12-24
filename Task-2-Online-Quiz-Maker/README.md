# Online Quiz Maker

**CodSoft Web Development Internship — Level 2, Task 2**

A dynamic, animated full-stack **Online Quiz Maker** built with React 19, Vite, Tailwind CSS v4, Framer Motion, Node.js, Express, Prisma 6, and PostgreSQL. Create timed quizzes with drag-and-drop question ordering, share them with unique 6-character codes, play in **Practice** or **Exam** mode with server-side anti-cheat grading, and track Top 10 leaderboards and creator analytics.

---

## Highlights & Features

- **Public Discovery & Join-by-Code** — Debounced search, animated category pill bar, Difficulty/Mode filters, sorting, featured home grid, and instant `QZ-XXXX` share code lookup.
- **Drag-and-Drop Quiz Builder** — Create or edit quizzes with Framer Motion `Reorder.Group` drag handles, points presets (`5 / 10 / 20`), duplicate/delete controls, live summary preview, and **Bulk Import JSON** modal with sample loader.
- **Practice & Exam Modes** — **Practice** gives instant right/wrong feedback, shake/pop animations, live streak pills, and explanations. **Exam** locks in choices with previous/next navigation, progress dots, unanswered-submit confirmation, and server-side anti-cheat protection (`403` on mid-exam checks).
- **Server-Side Grading & Zero Answer Leaks** — `correctIndex` and `explanation` are never exposed on public discovery or quiz start endpoints. Grading computes `score`, `percentage`, `correctCount`, `maxStreak`, and clamped `timeTakenSec` on the server.
- **Countdown Ring, Web Audio FX & Confetti** — Circular SVG timer shifts Emerald → Amber → Pulsing Crimson with Web Audio tick micro-sounds (zero external audio files, persisted mute toggle), animated score count-up reveal, and `canvas-confetti` celebration for `>= 70%`.
- **Top 10 Leaderboards** — Live ranked tables with Gold/Silver/Bronze medals, guest tags, current-attempt highlighting, streak, and time taken on both quiz lobbies and result pages.
- **Creator Analytics & Attempt History** — Slide-over analytics drawer with Total Plays, Completion Rate, Average Score, Pass Rate, **Hardest Question** insight banner, and per-question animated accuracy bars. Full personal Attempt History tab inside the Dashboard.
- **Persistent Dark/Light Mode & Global Toasts** — Pre-paint `.dark` script prevents theme flash; spring-animated toast notifications provide instant feedback for key actions.
- **Print-Ready Results** — Clean `@media print` stylesheet hides navigation/actions so players can print or save PDF reports.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router, Framer Motion, Lucide React, `canvas-confetti` |
| **Backend** | Node.js (ESM), Express 4, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv` |
| **Database & ORM** | PostgreSQL, Prisma `6.19.3` |

---

## Folder Structure

```text
quiz/
├── package.json              # Root scripts (install:all, dev, build:client, seed)
├── .gitignore
├── client/                   # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── index.html            # Pre-paint dark mode script
│   ├── vite.config.js        # /api proxy -> http://localhost:5000
│   └── src/
│       ├── components/       # Navbar, Footer, QuizCard, JoinCodeBar, CountdownRing,
│       │                     # QuestionEditorCard, BulkImportModal, ConfirmDeleteModal,
│       │                     # LeaderboardCard, QuizAnalyticsModal, ToastContainer, ProtectedRoute
│       ├── context/          # AuthContext, ThemeContext, ToastContext
│       ├── pages/            # HomePage, QuizzesPage, QuizDetailPage, QuizBuilderPage,
│       │                     # QuizPlayerPage, AttemptResultPage, DashboardPage,
│       │                     # LoginPage, RegisterPage, NotFoundPage
│       ├── services/         # api.js (Bearer token & normalized JSON errors)
│       └── utils/            # quizConstants.js, soundFx.js
└── server/                   # Express + Prisma 6 + PostgreSQL backend
    ├── .env.example
    ├── seed.js               # Idempotent seed script (--reset supported)
    ├── prisma/
    │   └── schema.prisma     # User, Quiz, Question, Attempt models & enums
    └── src/
        ├── app.js            # Express app, /api/health, routes, error handlers
        ├── server.js         # Entry point & graceful shutdown
        ├── config/           # env.js, db.js (singleton Prisma client)
        ├── controllers/      # authController, quizController, attemptController
        ├── middleware/       # auth.js (requireAuth, optionalAuth)
        ├── routes/           # authRoutes, quizRoutes, attemptRoutes
        └── utils/            # jwt.js, userSerializer.js, shareCode.js, quizValidation.js
```

---

## Local Setup

### Prerequisites
- Node.js 18+ (tested on Node 24)
- Local PostgreSQL running on `localhost:5432`

### Steps

1. **Install all dependencies:**
   ```bash
   npm run install:all
   ```

2. **Create `server/.env`:**
   Copy `server/.env.example` to `server/.env` and set your PostgreSQL `DATABASE_URL` and a strong random `JWT_SECRET`.

3. **Create the `quizmaker` database** in PostgreSQL (if it does not exist):
   ```sql
   CREATE DATABASE quizmaker;
   ```

4. **Generate Prisma client & push schema:**
   ```bash
   npm --prefix server run prisma:generate
   npm --prefix server run prisma:push
   ```

5. **Seed demo users, quizzes, questions & sample attempts:**
   ```bash
   npm run seed
   ```
   To wipe all tables and re-seed from scratch:
   ```bash
   npm run seed:reset
   ```

6. **Run both backend & frontend concurrently:**
   ```bash
   npm run dev
   ```
   - API Health Check: `http://localhost:5000/api/health`
   - Web App: `http://localhost:5173`

7. **Production client build:**
   ```bash
   npm run build:client
   ```

---

## Demo Accounts

Login quickly using the **One-Click Demo Login** buttons on `/login` or enter these credentials manually:

| Role | Name | Email | Password | Seeded Data |
| --- | --- | --- | --- | --- |
| Primary Creator | Demo Creator | `demo@quizmaker.com` | `Demo@123` | 6 published quizzes (30 questions) |
| Secondary Player | Alex Rivera | `alex@quizmaker.com` | `Demo@123` | 2 completed attempts |

Sample share codes: `QZ-JS01`, `QZ-RX02`, `QZ-DB03`, `QZ-DS04`, `QZ-WB05`, `QZ-GK06`.

---

## Keyboard Shortcuts (Quiz Player)

- `1`–`4` or `A`–`D`: Select an answer option
- `Enter`: Move to next question (or submit on the last question when ready)
- `Esc`: Close open modals/drawers (`BulkImportModal`, `ConfirmDeleteModal`, `QuizAnalyticsModal`, Leave Quiz modal, mobile menu)

---

## API Summary

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server, DB connection, and record counts |
| `POST` | `/api/auth/register` | Public | Register a new user account |
| `POST` | `/api/auth/login` | Public | Authenticate & receive Bearer JWT |
| `GET` | `/api/auth/me` | Required | Fetch current user + counts |
| `GET` | `/api/quizzes/categories` | Public | Categories with counts & platform stats |
| `GET` | `/api/quizzes/code/:shareCode` | Public | Lookup published quiz by share code |
| `GET` | `/api/quizzes/mine` | Required | List creator's published & draft quizzes |
| `GET` | `/api/quizzes` | Public | Filterable catalog (`search`, `category`, `difficulty`, `mode`, `sort`, `featured`) |
| `POST` | `/api/quizzes` | Required | Create quiz with ordered questions & auto share code |
| `GET` | `/api/quizzes/:id` | Optional | Safe quiz lobby metadata (no answer leaks) |
| `GET` | `/api/quizzes/:id/edit` | Owner | Full quiz with answers for editing |
| `PUT` | `/api/quizzes/:id` | Owner | Update quiz & atomically reorder/replace questions |
| `PATCH` | `/api/quizzes/:id/publish` | Owner | Toggle Draft ↔ Published status |
| `DELETE` | `/api/quizzes/:id` | Owner | Delete quiz (cascades questions & attempts) |
| `GET` | `/api/quizzes/:id/leaderboard` | Optional | Top 10 completed attempts |
| `GET` | `/api/quizzes/:id/analytics` | Owner | Completion, pass rate & per-question accuracy |
| `POST` | `/api/quizzes/:id/attempts/start` | Optional | Start quiz attempt (supports guests, no answer leaks) |
| `GET` | `/api/attempts/mine` | Required | Current user's completed attempt history & summary |
| `POST` | `/api/attempts/:attemptId/check` | Optional | Instant check (`PRACTICE` only; `403` in `EXAM`) |
| `POST` | `/api/attempts/:attemptId/submit` | Optional | Server-side grading & review generation |
| `GET` | `/api/attempts/:attemptId` | Optional | Fetch completed attempt result & review |
