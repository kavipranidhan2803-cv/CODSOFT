import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, MapPin, Search, Sparkles } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import JobCard from '../components/JobCard.jsx';
import JobCardSkeleton from '../components/JobCardSkeleton.jsx';

export default function HomePage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);

    apiRequest('/api/jobs?featured=true')
      .then((data) => {
        if (!active) return;
        setFeaturedJobs(data.jobs || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Could not load featured jobs right now.');
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleQuickSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('search', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    const qs = params.toString();
    navigate(qs ? `/jobs?${qs}` : '/jobs');
  };

  return (
    <main className="overflow-x-clip">
      {/* Hero Section */}
      <section className="relative border-b border-slate-200/70 dark:border-slate-800/70">
        {/* Subtle animated background accents */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <motion.div
            animate={{ x: [0, 24, 0], y: [0, -16, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl dark:bg-indigo-600/20"
          />
          <motion.div
            animate={{ x: [0, -28, 0], y: [0, 20, 0] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-cyan-400/20 blur-3xl dark:bg-cyan-500/15"
          />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="mx-auto max-w-3xl text-center"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white/80 px-3.5 py-1 text-xs font-medium text-indigo-700 shadow-sm backdrop-blur dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Discover your next tech role
            </span>

            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Find engineering roles built for{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent dark:from-indigo-400 dark:to-cyan-400">
                how you work.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
              Browse curated remote, hybrid, and on-site openings from modern teams—filter by role type, experience level, and location in seconds.
            </p>
          </motion.div>

          {/* Quick Search Bar */}
          <motion.form
            onSubmit={handleQuickSearch}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
            className="mx-auto mt-9 flex max-w-3xl flex-col gap-2.5 rounded-2xl border border-slate-200/90 bg-white/90 p-2.5 shadow-xl shadow-slate-200/50 backdrop-blur sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900/85 dark:shadow-none"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Job title, keyword, or company"
                className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
            </div>

            <div className="hidden h-7 w-px bg-slate-200 sm:block dark:bg-slate-800" />

            <div className="relative flex-1 sm:max-w-[220px]">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City or Remote"
                className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
              />
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.97 }}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
            >
              Search Jobs
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </motion.form>

          {/* Quick popular tags */}
          <div className="mx-auto mt-4 flex max-w-3xl flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Popular:</span>
            {['Remote', 'Full-time', 'React', 'Senior'].map((tag) => (
              <Link
                key={tag}
                to={
                  tag === 'Remote'
                    ? '/jobs?workMode=Remote'
                    : tag === 'Full-time'
                    ? '/jobs?jobType=Full-time'
                    : tag === 'Senior'
                    ? '/jobs?experienceLevel=Senior'
                    : `/jobs?search=${encodeURIComponent(tag)}`
                }
                className="rounded-full border border-slate-200 bg-white/70 px-2.5 py-0.5 font-medium text-slate-600 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300"
              >
                {tag}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Jobs Grid */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Featured Jobs
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Latest verified openings across engineering, cloud, and QA teams.
            </p>
          </div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            View all jobs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => <JobCardSkeleton key={idx} index={idx} />)
            : featuredJobs.map((job, idx) => <JobCard key={job.id} job={job} index={idx} />)}
        </div>
      </section>
    </main>
  );
}
