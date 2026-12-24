import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Clock,
  Crown,
  Flame,
  Loader2,
  Medal,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { formatDuration } from '../utils/quizConstants.js';

const PODIUM_STYLES = {
  1: {
    bg: 'bg-[#FFB800]/25 dark:bg-[#FFB800]/20',
    badge: 'bg-[#FFB800] text-[#18181B]',
    label: '1ST',
    order: 'sm:order-2 sm:-translate-y-2',
  },
  2: {
    bg: 'bg-zinc-200/80 dark:bg-[#231B38]',
    badge: 'bg-zinc-300 text-[#18181B] dark:bg-zinc-400',
    label: '2ND',
    order: 'sm:order-1',
  },
  3: {
    bg: 'bg-[#FF5A36]/20 dark:bg-[#FF5A36]/15',
    badge: 'bg-[#FF5A36] text-white',
    label: '3RD',
    order: 'sm:order-3',
  },
};

export default function LeaderboardCard({
  quizId,
  highlightAttemptId = null,
  refreshKey = 0,
  title = 'Top 10 Leaderboard',
}) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!quizId) return undefined;
    let active = true;

    async function loadLeaderboard() {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(
          `/api/quizzes/${encodeURIComponent(quizId)}/leaderboard`
        );
        if (!active) return;
        setData(res);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load leaderboard.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadLeaderboard();
    return () => {
      active = false;
    };
  }, [quizId, refreshKey]);

  const entries = data?.entries || [];
  const topThree = entries.slice(0, 3);
  const rest = entries.slice(3);

  function isEntryHighlighted(entry) {
    return (
      (highlightAttemptId && entry.attemptId === highlightAttemptId) ||
      (!highlightAttemptId && user?.id && entry.userId === user.id)
    );
  }

  return (
    <section className="arcade-card-static rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#18181B]/10 pb-4 dark:border-[#32284D]">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[#18181B] dark:text-white">
          <Trophy className="h-5 w-5 text-[#FFB800]" />
          {title}
        </h2>
        {!loading && !error && (
          <span className="rounded-lg border-2 border-[#18181B] bg-[#FFF7E8] px-2.5 py-0.5 font-mono text-xs font-bold text-[#18181B] dark:border-[#32284D] dark:bg-[#231B38] dark:text-[#FFD45C]">
            {data?.totalCompleted ?? 0}{' '}
            {data?.totalCompleted === 1 ? 'PLAY' : 'PLAYS'}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10 text-sm font-bold text-zinc-500 dark:text-zinc-400">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#8B5CF6]" />
          Loading leaderboard...
        </div>
      ) : error ? (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border-2 border-[#18181B] bg-[#FF5A36]/15 px-4 py-3 text-sm font-bold text-[#7A1D09] dark:text-[#FF967F]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : entries.length === 0 ? (
        <div className="mt-4 rounded-2xl border-2 border-dashed border-[#18181B]/30 bg-[#FFF7E8]/60 px-6 py-10 text-center dark:border-[#32284D] dark:bg-[#120E1E]">
          <Medal className="mx-auto h-8 w-8 text-zinc-400" />
          <p className="mt-2.5 font-display text-sm font-bold text-[#18181B] dark:text-white">
            No champions yet
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Be the first player to claim the #1 spot on the podium!
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {/* Top-3 Game Podium Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
            {topThree.map((entry, idx) => {
              const pod = PODIUM_STYLES[entry.rank];
              const highlighted = isEntryHighlighted(entry);
              return (
                <motion.div
                  key={entry.attemptId}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 }}
                  className={`rounded-2xl border-2 border-[#18181B] p-4 text-center shadow-[3px_3px_0px_#18181B] dark:border-[#32284D] ${pod.bg} ${pod.order} ${
                    highlighted ? 'ring-2 ring-[#8B5CF6]' : ''
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border border-[#18181B] px-2.5 py-0.5 font-mono text-[11px] font-extrabold ${pod.badge}`}
                    >
                      {entry.rank === 1 && <Crown className="h-3 w-3" />}
                      {pod.label}
                    </span>
                    {highlighted && (
                      <span className="rounded-md bg-[#8B5CF6] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        YOU
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 truncate font-display text-base font-bold text-[#18181B] dark:text-white">
                    {entry.playerName}
                  </p>
                  {entry.isGuest && (
                    <span className="font-mono text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
                      Guest
                    </span>
                  )}

                  <p className="mt-2 font-mono text-lg font-extrabold tabular-nums text-[#18181B] dark:text-white">
                    {entry.score}/{entry.totalPoints}
                  </p>
                  <p className="font-mono text-xs font-bold text-zinc-600 dark:text-zinc-300">
                    {entry.percentage}% · {formatDuration(entry.timeTakenSec)}
                  </p>
                </motion.div>
              );
            })}
          </div>

          {/* Ranks 4–10 */}
          {rest.length > 0 && (
            <div className="space-y-2">
              {rest.map((entry, idx) => {
                const highlighted = isEntryHighlighted(entry);
                return (
                  <motion.div
                    key={entry.attemptId}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: Math.min(idx * 0.03, 0.2) }}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 ${
                      highlighted
                        ? 'border-[#8B5CF6] bg-[#8B5CF6]/15'
                        : 'border-[#18181B]/20 bg-[#FFF7E8]/60 dark:border-[#32284D] dark:bg-[#120E1E]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="keycap flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold">
                        {entry.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-[#18181B] dark:text-white">
                            {entry.playerName}
                          </span>
                          {entry.isGuest && (
                            <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                              Guest
                            </span>
                          )}
                          {highlighted && (
                            <span className="rounded bg-[#8B5CF6] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                          <span className="inline-flex items-center gap-1">
                            <Flame className="h-3 w-3 text-[#FFB800]" />
                            {entry.maxStreak}x
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3 text-[#8B5CF6]" />
                            {formatDuration(entry.timeTakenSec)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="ml-auto text-right font-mono">
                      <p className="text-sm font-bold text-[#FF5A36] dark:text-[#FFB800]">
                        {entry.score}/{entry.totalPoints}
                      </p>
                      <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                        {entry.percentage}%
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
