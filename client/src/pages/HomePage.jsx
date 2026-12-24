import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Database,
  ShieldCheck,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';
import { getDashboardPath, useAuth } from '../context/AuthContext.jsx';

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const [health, setHealth] = useState({ state: 'loading', db: null });

  useEffect(() => {
    fetch('/api/health')
      .then(async (res) => {
        const data = await res.json();
        setHealth({ state: res.ok ? 'ok' : 'degraded', db: data.database });
      })
      .catch(() => setHealth({ state: 'error', db: 'unreachable' }));
  }, []);

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-5xl items-center px-4 py-12 sm:px-6">
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="w-full"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Phase 2 · Authentication &amp; Role-Based Access
        </div>

        <h1 className="mt-5 max-w-2xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
          Modern hiring starts with secure, role-aware access.
        </h1>

        <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
          JWT authentication, bcrypt password hashing, Prisma-backed user sessions, and protected Employer &amp; Candidate routes are live and ready for Phase 3 job discovery.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {isAuthenticated ? (
            <Link
              to={getDashboardPath(user.role)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
            >
              Go to {user.role === 'EMPLOYER' ? 'Employer' : 'Candidate'} Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                Sign In / Demo Login
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Create Account
              </Link>
            </>
          )}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
            <Briefcase className="h-5 w-5 text-indigo-500" />
            <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              Employer Access
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Protected `/employer/dashboard` and `requireRole(&apos;EMPLOYER&apos;)` middleware.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
            <UserCheck className="h-5 w-5 text-cyan-500" />
            <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              Candidate Access
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Protected `/candidate/dashboard` and `requireRole(&apos;CANDIDATE&apos;)` middleware.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center justify-between">
              <Database className="h-5 w-5 text-emerald-500" />
              {health.state === 'ok' ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected
                </span>
              ) : health.state === 'loading' ? (
                <span className="text-xs text-slate-400">Checking...</span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {health.db}
                </span>
              )}
            </div>
            <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
              API &amp; PostgreSQL
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Live status via `/api/health` backed by local Prisma 6.
            </p>
          </div>
        </div>
      </motion.section>
    </main>
  );
}
