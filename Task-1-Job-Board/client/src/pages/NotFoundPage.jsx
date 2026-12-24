import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Briefcase, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-xl items-center px-4 py-14 text-center sm:px-6">
      <motion.section
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10 dark:border-slate-800 dark:bg-slate-900/75"
      >
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
          <Compass className="h-7 w-7" />
        </span>

        <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          This route doesn&apos;t exist
        </h1>
        <p className="mx-auto mt-2.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          The page you&apos;re looking for may have moved or been removed. Head back home or explore open positions.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
          <motion.div whileTap={{ scale: 0.97 }}>
            <Link
              to="/"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:w-auto dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Go Home
            </Link>
          </motion.div>
          <motion.div whileTap={{ scale: 0.97 }}>
            <Link
              to="/jobs"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 sm:w-auto"
            >
              <Briefcase className="h-4 w-4" />
              Browse Jobs
            </Link>
          </motion.div>
        </div>
      </motion.section>
    </main>
  );
}
