import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  Target,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';
import { formatDuration } from '../utils/quizConstants.js';

function getAccuracyColors(pct) {
  if (pct >= 75) {
    return { bar: 'bg-[#00C2A8]', text: 'text-[#0B5B50] dark:text-[#4FF3DC]' };
  }
  if (pct >= 45) {
    return { bar: 'bg-[#FFB800]', text: 'text-[#6B4A00] dark:text-[#FFD45C]' };
  }
  return { bar: 'bg-[#FF5A36]', text: 'text-[#7A1D09] dark:text-[#FF967F]' };
}

export default function QuizAnalyticsModal({ open, quizId, quizTitle, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !quizId) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, quizId, onClose]);

  useEffect(() => {
    if (!open || !quizId) return undefined;
    let active = true;

    async function loadAnalytics() {
      setLoading(true);
      setError('');
      setData(null);
      try {
        const res = await api.get(
          `/api/quizzes/${encodeURIComponent(quizId)}/analytics`
        );
        if (!active) return;
        setData(res);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load quiz analytics.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAnalytics();
    return () => {
      active = false;
    };
  }, [open, quizId]);

  const metrics = data?.metrics;
  const questionStats = data?.questionStats || [];
  const hardest = data?.hardestQuestion;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-end p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="analytics-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0D0A16]/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, x: 48 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 48 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="arcade-card-static relative z-10 flex h-full w-full max-w-2xl flex-col overflow-hidden sm:h-[92vh] sm:rounded-3xl"
          >
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#18181B]/10 px-6 py-5 dark:border-[#32284D]">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-[#8B5CF6] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                  <BarChart3 className="h-3.5 w-3.5" />
                  Creator Analytics
                </div>
                <h2
                  id="analytics-modal-title"
                  className="mt-2 truncate font-display text-xl font-bold text-[#18181B] dark:text-white"
                >
                  {data?.quiz?.title || quizTitle || 'Quiz Analytics'}
                </h2>
                {data?.quiz?.shareCode && (
                  <p className="mt-0.5 font-mono text-xs font-bold text-[#FF5A36] dark:text-[#FFB800]">
                    CODE: {data.quiz.shareCode}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close analytics drawer"
                className="rounded-xl p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-[#18181B] dark:hover:bg-[#231B38] dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {loading ? (
                <div className="flex h-64 items-center justify-center text-sm font-bold text-zinc-500">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#8B5CF6]" />
                  Crunching quiz stats...
                </div>
              ) : error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border-2 border-[#18181B] bg-[#FF5A36]/15 p-4 text-sm font-bold text-[#7A1D09] dark:text-[#FF967F]"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : !metrics || metrics.completedCount === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#18181B]/30 bg-[#FFF7E8]/60 px-6 py-16 text-center dark:border-[#32284D] dark:bg-[#120E1E]">
                  <BarChart3 className="h-10 w-10 text-zinc-400" />
                  <h3 className="mt-3 font-display text-base font-bold text-[#18181B] dark:text-white">
                    No completed plays yet
                  </h3>
                  <p className="mt-1 max-w-sm text-sm font-medium text-zinc-500 dark:text-zinc-400">
                    Share your quiz code to unlock completion rates, pass rates, and per-question accuracy insights.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl border-2 border-[#18181B] bg-[#8B5CF6]/15 p-3.5 dark:border-[#32284D]">
                      <div className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-zinc-600 dark:text-zinc-300">
                        <Play className="h-3 w-3 text-[#8B5CF6]" />
                        Plays
                      </div>
                      <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#18181B] dark:text-white">
                        {metrics.completedCount}
                      </p>
                      <p className="font-mono text-[10px] text-zinc-500">
                        of {metrics.totalStarts} starts
                      </p>
                    </div>

                    <div className="rounded-2xl border-2 border-[#18181B] bg-[#00C2A8]/15 p-3.5 dark:border-[#32284D]">
                      <div className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-zinc-600 dark:text-zinc-300">
                        <CheckCircle2 className="h-3 w-3 text-[#00C2A8]" />
                        Done
                      </div>
                      <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#18181B] dark:text-white">
                        {metrics.completionRate}%
                      </p>
                    </div>

                    <div className="rounded-2xl border-2 border-[#18181B] bg-[#FFB800]/20 p-3.5 dark:border-[#32284D]">
                      <div className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-zinc-600 dark:text-zinc-300">
                        <Target className="h-3 w-3 text-[#B47A00] dark:text-[#FFB800]" />
                        Avg
                      </div>
                      <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#18181B] dark:text-white">
                        {metrics.averagePercentage}%
                      </p>
                      <p className="font-mono text-[10px] text-zinc-500">
                        High {metrics.highestScore}/{data.quiz.totalPoints}
                      </p>
                    </div>

                    <div className="rounded-2xl border-2 border-[#18181B] bg-[#FF5A36]/15 p-3.5 dark:border-[#32284D]">
                      <div className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-zinc-600 dark:text-zinc-300">
                        <Award className="h-3 w-3 text-[#FF5A36]" />
                        Pass
                      </div>
                      <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#18181B] dark:text-white">
                        {metrics.passRate}%
                      </p>
                      <p className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                        <Clock className="h-3 w-3" />
                        {formatDuration(metrics.averageTimeSec)}
                      </p>
                    </div>
                  </div>

                  {hardest && (
                    <div className="rounded-2xl border-2 border-[#18181B] bg-[#FFB800]/25 p-4 dark:border-[#FFB800]/60">
                      <div className="flex items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FFB800] text-[#18181B]">
                          <AlertTriangle className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#6B4A00] dark:text-[#FFD45C]">
                            Hardest Question · {hardest.accuracyPct}% Accuracy
                          </p>
                          <p className="mt-1 font-display text-sm font-bold text-[#18181B] dark:text-white">
                            Q{hardest.order + 1}: {hardest.text}
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                            {hardest.correctCount} of {hardest.answeredCount} players answered correctly.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Per-Question Accuracy
                    </h3>
                    <div className="mt-3 space-y-3">
                      {questionStats.map((q) => {
                        const colors = getAccuracyColors(q.accuracyPct);
                        return (
                          <div
                            key={q.questionId}
                            className="rounded-2xl border-2 border-[#18181B]/20 bg-[#FFF7E8]/60 p-4 dark:border-[#32284D] dark:bg-[#120E1E]"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="text-sm font-bold leading-snug text-[#18181B] dark:text-white">
                                <span className="mr-1.5 font-mono text-xs text-[#8B5CF6]">
                                  Q{q.order + 1}
                                </span>
                                {q.text}
                              </p>
                              <span
                                className={`shrink-0 font-mono text-sm font-extrabold tabular-nums ${colors.text}`}
                              >
                                {q.accuracyPct}%
                              </span>
                            </div>

                            <div className="mt-2.5 h-3 overflow-hidden rounded-full border border-[#18181B] bg-zinc-200 dark:border-[#32284D] dark:bg-[#231B38]">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${q.accuracyPct}%` }}
                                transition={{ duration: 0.55, ease: 'easeOut' }}
                                className={`h-full ${colors.bar}`}
                              />
                            </div>

                            <p className="mt-1.5 font-mono text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                              {q.correctCount}/{q.answeredCount} correct
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
