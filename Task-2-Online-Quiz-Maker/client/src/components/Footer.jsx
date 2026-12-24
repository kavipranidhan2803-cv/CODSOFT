import { Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="no-print mt-auto px-3 pb-4 pt-8 sm:px-6">
      <div className="arcade-card-static mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 rounded-2xl px-5 py-6 text-sm sm:flex-row">
        <div className="flex flex-col items-center gap-1 sm:items-start">
          <Link
            to="/"
            className="flex items-center gap-2 font-display font-bold text-[#18181B] dark:text-white"
          >
            <span className="flex h-7 w-7 -rotate-3 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#FF5A36] text-white">
              <Zap className="h-4 w-4 fill-current" />
            </span>
            <span>
              Quiz<span className="text-[#FF5A36] dark:text-[#FFB800]">Maker</span>
            </span>
          </Link>
          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            CodSoft Web Development Internship · Level 2, Task 2
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-bold text-[#18181B] dark:text-zinc-300"
        >
          <Link to="/" className="transition hover:text-[#FF5A36] dark:hover:text-[#FFB800]">
            Home
          </Link>
          <Link
            to="/quizzes"
            className="transition hover:text-[#FF5A36] dark:hover:text-[#FFB800]"
          >
            Explore Quizzes
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                to="/create"
                className="transition hover:text-[#FF5A36] dark:hover:text-[#FFB800]"
              >
                Create Quiz
              </Link>
              <Link
                to="/dashboard"
                className="transition hover:text-[#FF5A36] dark:hover:text-[#FFB800]"
              >
                Dashboard
              </Link>
            </>
          ) : (
            <Link
              to="/login"
              className="transition hover:text-[#FF5A36] dark:hover:text-[#FFB800]"
            >
              Sign In
            </Link>
          )}
        </nav>

        <span className="rounded-lg border-2 border-[#18181B] bg-[#FFB800]/20 px-2.5 py-1 font-mono text-[11px] font-bold text-[#18181B] dark:border-[#32284D] dark:bg-[#231B38] dark:text-[#FFB800]">
          ARCADE STUDIO v1.0
        </span>
      </div>
    </footer>
  );
}
