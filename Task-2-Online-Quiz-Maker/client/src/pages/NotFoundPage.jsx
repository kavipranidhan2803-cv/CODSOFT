import { motion } from 'framer-motion';
import { Compass, Home, SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-xl items-center justify-center px-4 py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="arcade-card-static w-full rounded-3xl p-8 text-center sm:p-10"
      >
        <div className="mx-auto flex h-14 w-14 -rotate-3 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FFB800] text-[#18181B] shadow-[3px_3px_0px_#18181B]">
          <SearchX className="h-7 w-7" />
        </div>
        <p className="mt-5 font-mono text-xs font-bold uppercase tracking-widest text-[#FF5A36]">
          ERROR 404
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#18181B] dark:text-white">
          Page not found
        </h1>
        <p className="mt-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">
          Looks like this level doesn&apos;t exist. Jump back to home or explore live quizzes.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="btn-arcade inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-5 py-2.5 font-display text-sm font-bold text-white"
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
          <Link
            to="/quizzes"
            className="btn-arcade btn-arcade-outline inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 font-display text-sm font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
          >
            <Compass className="h-4 w-4 text-[#8B5CF6]" />
            Explore Quizzes
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
