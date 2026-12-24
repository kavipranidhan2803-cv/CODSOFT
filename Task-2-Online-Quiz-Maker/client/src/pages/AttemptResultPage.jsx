import { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Flame,
  Loader2,
  MessageSquareText,
  Printer,
  RotateCcw,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import LeaderboardCard from '../components/LeaderboardCard.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { formatDuration } from '../utils/quizConstants.js';
import { playFinish } from '../utils/soundFx.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function getPerformanceMeta(percentage) {
  if (percentage >= 90) {
    return {
      label: 'QUIZ MASTER',
      badge: 'bg-[#00C2A8] text-[#0D0A16]',
      stroke: '#00C2A8',
      tagline: 'Phenomenal run — you dominated every round!',
    };
  }
  if (percentage >= 70) {
    return {
      label: 'HIGH SCORE',
      badge: 'bg-[#FFB800] text-[#18181B]',
      stroke: '#FFB800',
      tagline: 'Strong finish! Check any missed questions below to hit 100%.',
    };
  }
  if (percentage >= 40) {
    return {
      label: 'SOLID EFFORT',
      badge: 'bg-[#8B5CF6] text-white',
      stroke: '#8B5CF6',
      tagline: 'Good progress — review the explanations and jump back in.',
    };
  }
  return {
    label: 'KEEP PLAYING',
    badge: 'bg-[#FF5A36] text-white',
    stroke: '#FF5A36',
    tagline: 'Every attempt builds mastery. Review below and try again!',
  };
}

export default function AttemptResultPage() {
  const { attemptId } = useParams();
  const location = useLocation();
  const toast = useToast();
  const initialStateData = location.state?.resultData || null;
  const isFreshSubmit = Boolean(location.state?.fresh);

  const [data, setData] = useState(initialStateData);
  const [loading, setLoading] = useState(!initialStateData);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [copied, setCopied] = useState(false);
  const [displayPercent, setDisplayPercent] = useState(0);

  const celebratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    async function fetchResult() {
      if (!initialStateData) setLoading(true);
      setError('');
      try {
        const res = await api.get(`/api/attempts/${encodeURIComponent(attemptId)}`);
        if (!active) return;
        setData(res);
      } catch (err) {
        if (!active) return;
        if (!initialStateData) {
          setError(err.message || 'Unable to load quiz results.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchResult();
    return () => {
      active = false;
    };
  }, [attemptId, initialStateData]);

  const finalPercentage = data?.attempt?.percentage ?? 0;

  useEffect(() => {
    if (!data?.attempt) return undefined;

    const target = Math.max(0, Math.min(100, finalPercentage));
    const durationMs = 900;
    const start = performance.now();
    let rafId;

    function tick(now) {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayPercent(Math.round(target * eased * 10) / 10);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    }
    rafId = requestAnimationFrame(tick);

    if (!celebratedRef.current) {
      celebratedRef.current = true;
      const passed = target >= 70;
      if (isFreshSubmit) {
        playFinish(passed);
      }
      if (passed) {
        // Dual side-cannon confetti burst
        const colors = ['#FF5A36', '#FFB800', '#00C2A8', '#8B5CF6'];
        confetti({
          particleCount: 60,
          angle: 60,
          spread: 60,
          origin: { x: 0.05, y: 0.65 },
          colors,
          disableForReducedMotion: true,
        });
        confetti({
          particleCount: 60,
          angle: 120,
          spread: 60,
          origin: { x: 0.95, y: 0.65 },
          colors,
          disableForReducedMotion: true,
        });
      }
    }

    return () => cancelAnimationFrame(rafId);
  }, [data?.attempt, finalPercentage, isFreshSubmit]);

  const filteredReview = useMemo(() => {
    const review = data?.review || [];
    if (filter === 'correct') return review.filter((r) => r.isCorrect);
    if (filter === 'incorrect') return review.filter((r) => !r.isCorrect);
    return review;
  }, [data?.review, filter]);

  async function handleCopyResult() {
    if (!data) return;
    const { attempt, quiz } = data;
    const text = [
      `QuizMaker Result — ${quiz.title} (${quiz.shareCode})`,
      `Score: ${attempt.score}/${attempt.totalPoints} pts (${attempt.percentage}%)`,
      `Correct: ${attempt.correctCount}/${attempt.questionCount}`,
      `Best Streak: ${attempt.maxStreak}x | Time: ${formatDuration(attempt.timeTakenSec)}`,
      `Try it: ${window.location.origin}/quizzes/${quiz.id}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Result summary copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy result summary.');
    }
  }

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-4xl items-center justify-center px-4">
        <div className="arcade-card-static flex items-center gap-3 rounded-2xl px-6 py-4 font-display text-sm font-bold text-[#18181B] dark:text-white">
          <Loader2 className="h-4 w-4 animate-spin text-[#FF5A36]" />
          Calculating scorecard...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="arcade-card-static rounded-3xl p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-[#FF5A36]" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#18181B] dark:text-white">
            Results Unavailable
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {error || 'We could not find this completed attempt.'}
          </p>
          <Link
            to="/quizzes"
            className="btn-arcade mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-5 py-2.5 text-sm font-bold text-white"
          >
            <Compass className="h-4 w-4" />
            Explore Quizzes
          </Link>
        </div>
      </div>
    );
  }

  const { attempt, quiz, review } = data;
  const perf = getPerformanceMeta(attempt.percentage);

  const ringSize = 172;
  const ringStroke = 14;
  const radius = (ringSize - ringStroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference * (1 - Math.max(0, Math.min(100, displayPercent)) / 100);

  const correctTotal = review.filter((r) => r.isCorrect).length;
  const incorrectTotal = review.length - correctTotal;

  const metricTiles = [
    {
      label: 'Score',
      value: `${attempt.score}/${attempt.totalPoints}`,
      icon: Award,
      bg: 'bg-[#8B5CF6]/15',
      color: 'text-[#8B5CF6]',
    },
    {
      label: 'Correct',
      value: `${attempt.correctCount}/${attempt.questionCount}`,
      icon: Target,
      bg: 'bg-[#00C2A8]/15',
      color: 'text-[#00C2A8]',
    },
    {
      label: 'Streak',
      value: `${attempt.maxStreak}x`,
      icon: Flame,
      bg: 'bg-[#FFB800]/20',
      color: 'text-[#FF5A36]',
    },
    {
      label: 'Time',
      value: formatDuration(attempt.timeTakenSec),
      icon: Clock,
      bg: 'bg-[#FF5A36]/15',
      color: 'text-[#FF5A36]',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6">
      {/* Trophy Scorecard Header */}
      <motion.section
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        className="arcade-card-static overflow-hidden rounded-3xl"
      >
        <div className="h-2.5 bg-gradient-to-r from-[#FF5A36] via-[#FFB800] to-[#00C2A8]" />

        <div className="p-6 sm:p-10">
          <div className="flex flex-col items-center gap-8 md:flex-row md:justify-between">
            <div className="text-center md:text-left">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#18181B] px-3.5 py-1 font-mono text-xs font-extrabold shadow-[2px_2px_0px_#18181B] ${perf.badge}`}
              >
                <Trophy className="h-3.5 w-3.5" />
                {perf.label}
              </span>

              <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#18181B] dark:text-white sm:text-4xl">
                {quiz.title}
              </h1>
              <p className="mt-2 max-w-lg text-sm font-medium text-zinc-600 dark:text-zinc-300 sm:text-base">
                {perf.tagline}
              </p>
              <p className="mt-2 font-mono text-xs font-bold text-zinc-500 dark:text-zinc-400">
                PLAYER: {attempt.playerName} · CODE: {quiz.shareCode}
              </p>
            </div>

            {/* Bouncy Animated Score Ring */}
            <motion.div
              initial={{ scale: 0.75, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
              className="relative flex h-[172px] w-[172px] shrink-0 items-center justify-center rounded-full border-2 border-[#18181B] bg-[#FFFDF7] shadow-[4px_4px_0px_#18181B] dark:border-[#32284D] dark:bg-[#0D0A16]"
            >
              <svg
                width={ringSize - 8}
                height={ringSize - 8}
                className="-rotate-90"
                viewBox={`0 0 ${ringSize} ${ringSize}`}
              >
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={ringStroke}
                  className="text-zinc-200 dark:text-[#231B38]"
                />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke={perf.stroke}
                  strokeWidth={ringStroke}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute text-center">
                <p className="font-display text-4xl font-bold tabular-nums text-[#18181B] dark:text-white">
                  {Math.round(displayPercent)}%
                </p>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Accuracy
                </p>
              </div>
            </motion.div>
          </div>

          {/* Chunky Stat Tiles */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {metricTiles.map(({ label, value, icon: Icon, bg, color }) => (
              <div
                key={label}
                className={`rounded-2xl border-2 border-[#18181B] p-4 dark:border-[#32284D] ${bg}`}
              >
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                  <Icon className={`h-3.5 w-3.5 ${color}`} />
                  {label}
                </div>
                <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#18181B] dark:text-white">
                  {value}
                </p>
              </div>
            ))}
          </div>

          {/* Action Bar */}
          <div className="no-print mt-7 flex flex-wrap gap-2.5 border-t-2 border-[#18181B]/10 pt-6 dark:border-[#32284D]">
            <button
              type="button"
              onClick={handleCopyResult}
              className={`btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold ${
                copied
                  ? 'bg-[#00C2A8] text-[#0D0A16]'
                  : 'bg-white text-[#18181B] dark:bg-[#231B38] dark:text-white'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Result
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
            >
              <Printer className="h-4 w-4" />
              Print / PDF
            </button>

            <Link
              to={`/quizzes/${quiz.id}/play`}
              className="btn-arcade inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-5 py-2.5 font-display text-sm font-bold text-white"
            >
              <RotateCcw className="h-4 w-4" />
              Retake Quiz
            </Link>

            <Link
              to="/quizzes"
              className="btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-xl bg-[#8B5CF6] px-4 py-2.5 font-display text-sm font-bold text-white"
            >
              <Compass className="h-4 w-4" />
              Explore More
            </Link>
          </div>
        </div>
      </motion.section>

      {/* Live Podium Leaderboard */}
      <div className="no-print mt-10">
        <LeaderboardCard
          quizId={quiz.id}
          highlightAttemptId={attempt.id}
          refreshKey={attempt.completedAt || attempt.id}
        />
      </div>

      {/* Answer Review */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-[#18181B] dark:text-white">
            Answer Review
          </h2>

          <div className="no-print flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-white p-1 font-mono text-xs font-bold dark:border-[#32284D] dark:bg-[#171226]">
            {[
              { id: 'all', label: `ALL (${review.length})` },
              { id: 'correct', label: `RIGHT (${correctTotal})` },
              { id: 'incorrect', label: `MISSED (${incorrectTotal})` },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilter(pill.id)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  filter === pill.id
                    ? 'bg-[#18181B] text-white dark:bg-[#8B5CF6]'
                    : 'text-zinc-600 hover:bg-[#FFF7E8] dark:text-zinc-300 dark:hover:bg-[#231B38]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {filteredReview.length === 0 ? (
            <div className="arcade-card-static rounded-2xl border-dashed p-8 text-center text-sm font-semibold text-zinc-500 dark:text-zinc-400">
              No questions match this filter.
            </div>
          ) : (
            filteredReview.map((item, idx) => {
              const skipped = item.selectedIndex === null;
              return (
                <motion.article
                  key={item.questionId}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: Math.min(idx * 0.04, 0.24) }}
                  className="arcade-card-static overflow-hidden rounded-2xl"
                >
                  <div
                    className={`h-1.5 w-full ${
                      item.isCorrect ? 'bg-[#00C2A8]' : 'bg-[#FF5A36]'
                    }`}
                  />
                  <div className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {item.isCorrect ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#00C2A8]" />
                        ) : (
                          <XCircle className="h-5 w-5 shrink-0 text-[#FF5A36]" />
                        )}
                        <span className="font-mono text-xs font-bold uppercase text-zinc-500 dark:text-zinc-400">
                          Question {item.order + 1}
                        </span>
                        {skipped && (
                          <span className="rounded-md border border-[#18181B] bg-[#FFB800]/30 px-2 py-0.5 font-mono text-[10px] font-bold text-[#18181B]">
                            SKIPPED
                          </span>
                        )}
                      </div>
                      <span
                        className={`rounded-lg border border-[#18181B] px-2.5 py-0.5 font-mono text-xs font-bold ${
                          item.isCorrect
                            ? 'bg-[#00C2A8]/20 text-[#0B5B50] dark:text-[#4FF3DC]'
                            : 'bg-[#FF5A36]/20 text-[#7A1D09] dark:text-[#FF967F]'
                        }`}
                      >
                        +{item.pointsEarned}/{item.points} pts
                      </span>
                    </div>

                    <h3 className="mt-2.5 font-display text-base font-bold text-[#18181B] dark:text-white sm:text-lg">
                      {item.text}
                    </h3>

                    <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {item.options.map((opt, optIdx) => {
                        const isCorrectOpt = optIdx === item.correctIndex;
                        const isChosenOpt = optIdx === item.selectedIndex;
                        let style =
                          'border-[#18181B]/15 bg-[#FFF7E8]/50 text-zinc-600 dark:border-[#32284D] dark:bg-[#120E1E] dark:text-zinc-400';
                        if (isCorrectOpt) {
                          style =
                            'border-[#18181B] bg-[#00C2A8]/25 font-bold text-[#0D0A16] dark:border-[#00C2A8] dark:text-[#4FF3DC]';
                        } else if (isChosenOpt && !item.isCorrect) {
                          style =
                            'border-[#18181B] bg-[#FF5A36]/25 font-bold text-[#7A1D09] dark:border-[#FF5A36] dark:text-[#FF967F]';
                        }

                        return (
                          <div
                            key={optIdx}
                            className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-sm ${style}`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="font-mono text-xs font-bold">
                                {OPTION_LETTERS[optIdx]}.
                              </span>
                              <span className="truncate">{opt}</span>
                            </div>
                            {isCorrectOpt && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00C2A8]" />
                            )}
                            {isChosenOpt && !item.isCorrect && (
                              <XCircle className="h-4 w-4 shrink-0 text-[#FF5A36]" />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {item.explanation && (
                      <p className="mt-3.5 flex items-start gap-2 rounded-xl border-2 border-[#18181B]/20 bg-[#8B5CF6]/10 p-3 text-xs font-medium leading-relaxed text-[#18181B] dark:border-[#8B5CF6]/40 dark:text-zinc-200 sm:text-sm">
                        <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                        <span>{item.explanation}</span>
                      </p>
                    )}
                  </div>
                </motion.article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
