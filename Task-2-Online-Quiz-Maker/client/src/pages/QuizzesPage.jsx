import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowUpDown,
  Compass,
  FilterX,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import JoinCodeBar from '../components/JoinCodeBar.jsx';
import QuizCard from '../components/QuizCard.jsx';
import QuizCardSkeleton from '../components/QuizCardSkeleton.jsx';
import { api } from '../services/api.js';
import {
  DIFFICULTY_OPTIONS,
  MODE_OPTIONS,
  SORT_OPTIONS,
} from '../utils/quizConstants.js';

export default function QuizzesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlSearch = searchParams.get('search') || '';
  const selectedCategory = searchParams.get('category') || 'All';
  const selectedDifficulty = searchParams.get('difficulty') || '';
  const selectedMode = (searchParams.get('mode') || '').toUpperCase();
  const selectedSort = searchParams.get('sort') || 'popular';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [categories, setCategories] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return undefined;

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) {
        next.set('search', trimmed);
      } else {
        next.delete('search');
      }
      setSearchParams(next, { replace: true });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    api
      .get('/api/quizzes/categories')
      .then((data) => {
        if (!active) return;
        setCategories(data.categories || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams();
    if (urlSearch) query.set('search', urlSearch);
    if (selectedCategory && selectedCategory !== 'All') {
      query.set('category', selectedCategory);
    }
    if (selectedDifficulty) query.set('difficulty', selectedDifficulty);
    if (selectedMode) query.set('mode', selectedMode);
    if (selectedSort) query.set('sort', selectedSort);

    async function loadQuizzes() {
      setLoading(true);
      setError('');
      try {
        const data = await api.get(`/api/quizzes?${query.toString()}`);
        if (!active) return;
        setQuizzes(data.quizzes || []);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Failed to load quizzes.');
        setQuizzes([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadQuizzes();
    return () => {
      active = false;
    };
  }, [urlSearch, selectedCategory, selectedDifficulty, selectedMode, selectedSort]);

  function updateParam(key, value, defaultValue = '') {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultValue) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  }

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (urlSearch) count += 1;
    if (selectedCategory && selectedCategory !== 'All') count += 1;
    if (selectedDifficulty) count += 1;
    if (selectedMode) count += 1;
    if (selectedSort && selectedSort !== 'popular') count += 1;
    return count;
  }, [urlSearch, selectedCategory, selectedDifficulty, selectedMode, selectedSort]);

  const categoryTabs = useMemo(
    () => [{ name: 'All', count: null }, ...categories],
    [categories]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-[#00C2A8]/20 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0B5B50] dark:border-[#00C2A8]/50 dark:text-[#4FF3DC]">
            <Compass className="h-3.5 w-3.5" />
            Quiz Catalog
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#18181B] dark:text-white sm:text-4xl">
            Explore Quizzes
          </h1>
          <p className="mt-1.5 text-sm font-medium text-zinc-600 dark:text-zinc-400">
            Search, filter by topic or difficulty, or jump straight in with an arcade code.
          </p>
        </div>

        <JoinCodeBar showQuickCodes={false} compact className="w-full max-w-sm" />
      </div>

      {/* Filter Panel */}
      <section className="arcade-card-static mt-8 space-y-4 rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF5A36]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search title, topic, description, or QZ-XXXX..."
              aria-label="Search quizzes"
              className="w-full rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] py-2.5 pl-10 pr-9 text-sm font-medium text-[#18181B] outline-none transition placeholder:text-zinc-400 focus:border-[#8B5CF6] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white dark:focus:border-[#FFB800]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#18181B] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B5CF6]" />
              <select
                value={selectedSort}
                onChange={(e) => updateParam('sort', e.target.value, 'popular')}
                aria-label="Sort quizzes"
                className="w-full appearance-none rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] py-2.5 pl-9 pr-8 text-sm font-bold text-[#18181B] outline-none focus:border-[#8B5CF6] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="btn-arcade inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#FF5A36] px-3 py-2.5 text-xs font-bold text-white"
              >
                <FilterX className="h-3.5 w-3.5" />
                Clear ({activeFilterCount})
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {categoryTabs.map((tab) => {
            const isActive =
              selectedCategory.toLowerCase() === tab.name.toLowerCase();
            return (
              <button
                key={tab.name}
                type="button"
                onClick={() => updateParam('category', tab.name, 'All')}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  isActive
                    ? 'text-white'
                    : 'text-[#18181B] hover:bg-[#FFF7E8] dark:text-zinc-300 dark:hover:bg-[#231B38]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeCategoryPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-full border-2 border-[#18181B] bg-[#18181B] dark:border-[#8B5CF6] dark:bg-[#8B5CF6]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {tab.name}
                  {tab.count !== null && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-zinc-200/80 text-zinc-700 dark:bg-[#231B38] dark:text-zinc-300'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Difficulty & Mode Pills */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t-2 border-[#18181B]/10 pt-3.5 dark:border-[#32284D]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Difficulty:
            </span>
            {DIFFICULTY_OPTIONS.map((difficulty) => {
              const active =
                selectedDifficulty.toLowerCase() === difficulty.toLowerCase();
              return (
                <button
                  key={difficulty}
                  type="button"
                  onClick={() => updateParam('difficulty', active ? '' : difficulty)}
                  className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold transition ${
                    active
                      ? 'border-[#18181B] bg-[#FFB800] text-[#18181B]'
                      : 'border-[#18181B]/20 bg-[#FFFDF7] text-zinc-700 hover:border-[#18181B] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-zinc-300'
                  }`}
                >
                  {difficulty}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Mode:
            </span>
            {MODE_OPTIONS.map((mode) => {
              const active = selectedMode === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => updateParam('mode', active ? '' : mode.value)}
                  className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold transition ${
                    active
                      ? 'border-[#18181B] bg-[#00C2A8] text-[#0D0A16]'
                      : 'border-[#18181B]/20 bg-[#FFFDF7] text-zinc-700 hover:border-[#18181B] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-zinc-300'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-center gap-2.5 rounded-2xl border-2 border-[#18181B] bg-[#FF5A36]/15 px-4 py-3 text-sm font-bold text-[#7A1D09] dark:text-[#FF967F]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && (
        <p className="mt-6 font-mono text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Showing {quizzes.length} {quizzes.length === 1 ? 'quiz' : 'quizzes'}
          {activeFilterCount > 0 && ' · filtered'}
        </p>
      )}

      {loading ? (
        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <QuizCardSkeleton key={idx} />
          ))}
        </div>
      ) : quizzes.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {quizzes.map((quiz, idx) => (
            <QuizCard key={quiz.id} quiz={quiz} index={idx} />
          ))}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="arcade-card-static mt-8 flex flex-col items-center justify-center rounded-3xl border-dashed px-6 py-16 text-center"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FFB800]/25 text-[#18181B] dark:border-[#32284D] dark:text-[#FFB800]">
            <SearchX className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-[#18181B] dark:text-white">
            No matching quizzes found
          </h2>
          <p className="mt-1 max-w-md text-sm font-medium text-zinc-600 dark:text-zinc-400">
            Try different keywords or clear your active filters to browse the full arcade catalog.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="btn-arcade mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-5 py-2.5 text-sm font-bold text-white"
          >
            <FilterX className="h-4 w-4" />
            Reset Filters
          </button>
        </motion.div>
      )}
    </div>
  );
}
