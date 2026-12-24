import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  HelpCircle,
  Play,
  PlusCircle,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import JoinCodeBar from '../components/JoinCodeBar.jsx';
import QuizCard from '../components/QuizCard.jsx';
import QuizCardSkeleton from '../components/QuizCardSkeleton.jsx';
import { api } from '../services/api.js';
import { getCategoryAccent } from '../utils/quizConstants.js';

const TICKER_CATEGORIES = [
  'JavaScript',
  'Frontend',
  'Databases',
  'DSA',
  'Web Dev',
  'General',
];

export default function HomePage() {
  const [featuredQuizzes, setFeaturedQuizzes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({
    totalQuizzes: 0,
    totalQuestions: 0,
    totalAttempts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mockPicked, setMockPicked] = useState(1);

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      setLoading(true);
      setError('');
      try {
        const [featuredRes, categoriesRes] = await Promise.all([
          api.get('/api/quizzes?featured=true'),
          api.get('/api/quizzes/categories'),
        ]);
        if (!active) return;
        setFeaturedQuizzes(featuredRes.quizzes || []);
        setCategories(categoriesRes.categories || []);
        setStats(
          categoriesRes.stats || {
            totalQuizzes: 0,
            totalQuestions: 0,
            totalAttempts: 0,
          }
        );
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load quizzes right now.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const marqueeItems =
    categories.length > 0
      ? categories.map((c) => c.name)
      : TICKER_CATEGORIES;

  const mockOptions = [
    { key: '1', label: 'O(1)' },
    { key: '2', label: 'O(log n)', correct: true },
    { key: '3', label: 'O(n²)' },
  ];

  return (
    <div className="pb-14 pt-6 sm:pt-10">
      {/* Asymmetric 2-Column Bento Hero */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Left Hero Column */}
          <div className="arcade-card-static flex flex-col justify-between rounded-3xl p-7 sm:p-10 lg:col-span-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-[#FFB800] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                <Zap className="h-3.5 w-3.5 fill-current" />
                Tactile Arcade Quiz Studio
              </span>

              <h1 className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#18181B] dark:text-white sm:text-5xl lg:text-[3.35rem]">
                Play faster.{' '}
                <span className="marker-highlight">Build smarter.</span>{' '}
                Top the board.
              </h1>

              <p className="mt-4 max-w-xl text-base font-medium leading-relaxed text-zinc-600 dark:text-zinc-300">
                Drop into curated developer quizzes with a share code, test yourself in Practice or Exam mode, and craft drag-and-drop challenges in seconds.
              </p>

              {/* Arcade Ticket Join Code Bar */}
              <div className="mt-7 max-w-xl">
                <JoinCodeBar showQuickCodes />
              </div>
            </div>

            {/* Hero 3D Push Buttons */}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/quizzes"
                className="btn-arcade inline-flex items-center gap-2 rounded-xl bg-[#8B5CF6] px-5 py-3 font-display text-sm font-bold text-white"
              >
                <Compass className="h-4 w-4" />
                Explore Quizzes
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/create"
                className="btn-arcade btn-arcade-outline inline-flex items-center gap-2 rounded-xl bg-[#FFFDF7] px-5 py-3 font-display text-sm font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
              >
                <PlusCircle className="h-4 w-4 text-[#FF5A36]" />
                Create a Quiz
              </Link>
            </div>
          </div>

          {/* Right Bento Column: Interactive Live Quiz Preview + Live Stats */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {/* Stacked Interactive Preview Deck */}
            <div className="relative flex-1 pt-2">
              {/* Back decorative tilted card */}
              <div
                aria-hidden="true"
                className="arcade-card-static absolute inset-x-4 bottom-2 top-6 rotate-3 rounded-3xl bg-[#8B5CF6]/20 dark:bg-[#8B5CF6]/25"
              />

              {/* Front interactive preview card */}
              <motion.div
                initial={{ opacity: 0, y: 14, rotate: -1 }}
                animate={{ opacity: 1, y: 0, rotate: -1 }}
                whileHover={{ rotate: 0, y: -3 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="arcade-card-static relative rounded-3xl p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#18181B] bg-[#FFB800] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#18181B]">
                    <Flame className="h-3.5 w-3.5 fill-[#FF5A36] text-[#FF5A36]" />
                    4x STREAK
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#00C2A8]/20 px-2 py-0.5 font-mono text-xs font-bold text-[#0B5B50] dark:border-[#00C2A8]/50 dark:text-[#4FF3DC]">
                    <Clock className="h-3.5 w-3.5" />
                    02:45
                  </span>
                </div>

                <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-wider text-[#8B5CF6]">
                  Live Quiz Preview · Tap an option
                </p>
                <h2 className="mt-1 font-display text-lg font-bold leading-snug text-[#18181B] dark:text-white">
                  What is the time complexity of Binary Search?
                </h2>

                <div className="mt-4 space-y-2">
                  {mockOptions.map((opt, idx) => {
                    const selected = mockPicked === idx;
                    const isCorrect = selected && opt.correct;
                    return (
                      <motion.button
                        key={opt.key}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setMockPicked(idx)}
                        className={`btn-arcade flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-bold ${
                          isCorrect
                            ? 'bg-[#00C2A8] text-[#0D0A16]'
                            : selected
                              ? 'bg-[#FF5A36] text-white'
                              : 'bg-[#FFFDF7] text-[#18181B] dark:border-[#463A6A] dark:border-b-[#6B5B9E] dark:bg-[#0D0A16] dark:text-zinc-100'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className="keycap flex h-6 w-6 items-center justify-center rounded-md text-[11px] font-bold">
                            {opt.key}
                          </span>
                          <span className="font-mono">{opt.label}</span>
                        </span>
                        {isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                        {selected && !opt.correct && (
                          <span className="font-mono text-[10px] uppercase">Try again</span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            </div>

            {/* Live Stat Bento Tiles */}
            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  label: 'Quizzes',
                  value: stats.totalQuizzes,
                  icon: BookOpen,
                  bg: 'bg-[#FFB800]/20 dark:bg-[#FFB800]/15',
                  color: 'text-[#6B4A00] dark:text-[#FFD45C]',
                },
                {
                  label: 'Questions',
                  value: stats.totalQuestions,
                  icon: HelpCircle,
                  bg: 'bg-[#8B5CF6]/20 dark:bg-[#8B5CF6]/15',
                  color: 'text-[#3B1785] dark:text-[#C4B5FD]',
                },
                {
                  label: 'Plays',
                  value: stats.totalAttempts,
                  icon: Trophy,
                  bg: 'bg-[#00C2A8]/20 dark:bg-[#00C2A8]/15',
                  color: 'text-[#0B5B50] dark:text-[#4FF3DC]',
                },
              ].map(({ label, value, icon: Icon, bg, color }) => (
                <div
                  key={label}
                  className={`arcade-card-static rounded-2xl p-3.5 text-center ${bg}`}
                >
                  <Icon className={`mx-auto h-4 w-4 ${color}`} />
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#18181B] dark:text-white">
                    {loading ? '—' : value}
                  </p>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Infinite Scrolling Category Marquee */}
      <section className="mt-10 overflow-hidden border-y-2 border-[#18181B] bg-[#18181B] py-3 dark:border-[#32284D] dark:bg-[#171226]">
        <div className="arcade-marquee-track items-center gap-3">
          {[...marqueeItems, ...marqueeItems, ...marqueeItems, ...marqueeItems].map(
            (catName, idx) => {
              const accent = getCategoryAccent(catName);
              return (
                <Link
                  key={`${catName}-${idx}`}
                  to={`/quizzes?category=${encodeURIComponent(catName)}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-white/20 bg-white/10 px-4 py-1 font-display text-sm font-bold text-white transition hover:scale-105 hover:bg-white hover:text-[#18181B]"
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${accent.stripe}`} />
                  {catName}
                </Link>
              );
            }
          )}
        </div>
      </section>

      {/* Featured Quizzes */}
      <section className="mx-auto mt-12 max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#FF5A36] dark:text-[#FFB800]">
              <Sparkles className="h-3.5 w-3.5" />
              Curated Arcade Packs
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#18181B] dark:text-white sm:text-4xl">
              Featured Quizzes
            </h2>
          </div>

          <Link
            to="/quizzes"
            className="btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
          >
            View All
            <ArrowRight className="h-4 w-4 text-[#FF5A36]" />
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 flex items-center gap-2.5 rounded-2xl border-2 border-[#18181B] bg-[#FF5A36]/15 px-4 py-3 text-sm font-bold text-[#7A1D09] dark:border-[#FF5A36]/60 dark:text-[#FF967F]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, idx) => (
                <QuizCardSkeleton key={idx} />
              ))
            : featuredQuizzes.map((quiz, idx) => (
                <QuizCard key={quiz.id} quiz={quiz} index={idx} />
              ))}
        </div>
      </section>
    </div>
  );
}
