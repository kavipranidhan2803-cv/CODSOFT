import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import JobCard from '../components/JobCard.jsx';
import JobCardSkeleton from '../components/JobCardSkeleton.jsx';
import { EXPERIENCE_LEVELS, JOB_TYPES, WORK_MODES } from '../utils/jobConstants.js';

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [locationInput, setLocationInput] = useState(searchParams.get('location') || '');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const workMode = searchParams.get('workMode') || '';
  const jobType = searchParams.get('jobType') || '';
  const experienceLevel = searchParams.get('experienceLevel') || '';
  const activeSearch = searchParams.get('search') || '';
  const activeLocation = searchParams.get('location') || '';

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Keep inputs synced when navigating via browser back/forward or links
  useEffect(() => {
    setSearchInput(activeSearch);
  }, [activeSearch]);

  useEffect(() => {
    setLocationInput(activeLocation);
  }, [activeLocation]);

  // Debounce search & location into URL params
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      const trimmedSearch = searchInput.trim();
      const trimmedLocation = locationInput.trim();

      const currentSearch = searchParams.get('search') || '';
      const currentLocation = searchParams.get('location') || '';

      if (trimmedSearch === currentSearch && trimmedLocation === currentLocation) {
        return;
      }

      if (trimmedSearch) next.set('search', trimmedSearch);
      else next.delete('search');

      if (trimmedLocation) next.set('location', trimmedLocation);
      else next.delete('location');

      setSearchParams(next, { replace: true });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, locationInput, searchParams, setSearchParams]);

  // Fetch jobs whenever URL query params change
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const qs = searchParams.toString();
    apiRequest(qs ? `/api/jobs?${qs}` : '/api/jobs')
      .then((data) => {
        if (!active) return;
        setJobs(data.jobs || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load jobs.');
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [searchParams]);

  const setFilterParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value && next.get(key) !== value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next, { replace: true });
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setLocationInput('');
    setSearchParams({}, { replace: true });
  };

  const activeFilterCount = useMemo(() => {
    return [activeSearch, activeLocation, workMode, jobType, experienceLevel].filter(Boolean).length;
  }, [activeSearch, activeLocation, workMode, jobType, experienceLevel]);

  const pillClass = (selected) =>
    `cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition ${
      selected
        ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
        : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300'
    }`;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Explore Jobs
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Search across live openings and narrow results with smart filters.
        </p>
      </motion.div>

      {/* Search & Filter Panel */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900/75"
      >
        {/* Top Search Row */}
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search job title, company, or keyword..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-950"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="relative md:w-64">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="Location (e.g. Remote, Austin)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-950"
            />
            {locationInput && (
              <button
                type="button"
                aria-label="Clear location"
                onClick={() => setLocationInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Mobile filter toggle */}
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 md:hidden dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-semibold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Desktop always-visible smart filters */}
        <div className="mt-4 hidden space-y-3 border-t border-slate-100 pt-4 md:block dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Work Mode
              </span>
              {WORK_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFilterParam('workMode', mode)}
                  className={pillClass(workMode === mode)}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Type
              </span>
              {JOB_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFilterParam('jobType', type)}
                  className={pillClass(jobType === type)}
                >
                  {type}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Experience
              </span>
              {EXPERIENCE_LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setFilterParam('experienceLevel', level)}
                  className={pillClass(experienceLevel === level)}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile collapsible filters */}
        <AnimatePresence initial={false}>
          {filtersOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden md:hidden"
            >
              <div className="mt-4 space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Work Mode
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {WORK_MODES.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setFilterParam('workMode', mode)}
                        className={pillClass(workMode === mode)}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Job Type
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {JOB_TYPES.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setFilterParam('jobType', type)}
                        className={pillClass(jobType === type)}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Experience Level
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {EXPERIENCE_LEVELS.map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setFilterParam('experienceLevel', level)}
                        className={pillClass(experienceLevel === level)}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      {/* Results Header */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {loading ? (
            'Searching openings...'
          ) : (
            <>
              Showing{' '}
              <span className="font-semibold text-slate-900 dark:text-white">{jobs.length}</span>{' '}
              {jobs.length === 1 ? 'job' : 'jobs'}
              {activeFilterCount > 0 && ' matching your filters'}
            </>
          )}
        </p>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Filters ({activeFilterCount})
          </button>
        )}
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Job Grid / Skeletons / Empty State */}
      {loading ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <JobCardSkeleton key={idx} index={idx} />
          ))}
        </div>
      ) : jobs.length > 0 ? (
        <div
          key={searchParams.toString() || 'all'}
          className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {jobs.map((job, idx) => (
            <JobCard key={job.id} job={job} index={idx} />
          ))}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/50"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
            <Briefcase className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
            No matching jobs found
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Try loosening your keyword, location, or work mode filters to see more open positions.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Filters
          </button>
        </motion.div>
      )}
    </main>
  );
}
