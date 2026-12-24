import { Link } from 'react-router-dom';
import { Briefcase, Github } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-white/70 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-950/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-sm">
            <Briefcase className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">JobPortal</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              CodSoft Web Development Internship · Level 2, Task 1
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          <Link to="/" className="transition hover:text-indigo-600 dark:hover:text-indigo-300">
            Home
          </Link>
          <Link to="/jobs" className="transition hover:text-indigo-600 dark:hover:text-indigo-300">
            Jobs
          </Link>
          <Link to="/login" className="transition hover:text-indigo-600 dark:hover:text-indigo-300">
            Login
          </Link>
          <Link
            to="/register"
            className="transition hover:text-indigo-600 dark:hover:text-indigo-300"
          >
            Register
          </Link>
          <a
            href="https://github.com/kavipranidhan2803-cv/CODSOFT_TASK-1"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 transition hover:text-indigo-600 dark:hover:text-indigo-300"
          >
            <Github className="h-3.5 w-3.5" />
            Source
          </a>
        </nav>
      </div>

      <div className="border-t border-slate-100 py-3.5 text-center text-[11px] text-slate-500 dark:border-slate-900 dark:text-slate-500">
        Built with React (Vite), Tailwind CSS v4, Framer Motion, Express, PostgreSQL &amp; Prisma 6.
      </div>
    </footer>
  );
}
