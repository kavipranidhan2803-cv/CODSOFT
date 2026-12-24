import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Check,
  Clock,
  Copy,
  HelpCircle,
  Info,
  Link2,
  Loader2,
  Play,
  Shuffle,
  Trophy,
  User,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import LeaderboardCard from '../components/LeaderboardCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import {
  formatDuration,
  getCategoryAccent,
  getDifficultyStyle,
  getModeConfig,
  getShareUrl,
} from '../utils/quizConstants.js';

export default function QuizDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [guestName, setGuestName] = useState('');

  useEffect(() => {
    let active = true;
    async function loadQuiz() {
      setLoading(true);
      setError('');
      try {
        const data = await api.get(`/api/quizzes/${encodeURIComponent(id)}`);
        if (!active) return;
        setQuiz(data.quiz);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Quiz not found.');
        setQuiz(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadQuiz();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleCopyCode() {
    if (!quiz) return;
    try {
      await navigator.clipboard.writeText(quiz.shareCode);
      setCopiedCode(true);
      toast.success(`Share code ${quiz.shareCode} copied!`);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      toast.error('Could not copy share code.');
    }
  }

  async function handleCopyLink() {
    if (!quiz) return;
    try {
      await navigator.clipboard.writeText(getShareUrl(quiz.id));
      setCopiedLink(true);
      toast.success('Share link copied to clipboard!');
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      toast.error('Could not copy share link.');
    }
  }

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-4xl items-center justify-center px-4">
        <div className="arcade-card-static flex items-center gap-3 rounded-2xl px-6 py-4 font-display text-sm font-bold text-[#18181B] dark:text-white">
          <Loader2 className="h-4 w-4 animate-spin text-[#FF5A36]" />
          Loading quiz lobby...
        </div>
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="arcade-card-static rounded-3xl p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-[#FF5A36]" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#18181B] dark:text-white">
            Quiz Not Found
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {error || 'This quiz may have been removed or is not published.'}
          </p>
          <Link
            to="/quizzes"
            className="btn-arcade mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-5 py-2.5 text-sm font-bold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Explore
          </Link>
        </div>
      </div>
    );
  }

  const categoryAccent = getCategoryAccent(quiz.category);
  const difficultyStyle = getDifficultyStyle(quiz.difficulty);
  const modeConfig = getModeConfig(quiz.mode);

  const infoTiles = [
    { label: 'Questions', value: quiz.questionCount ?? 0, icon: HelpCircle, bg: 'bg-[#8B5CF6]/15', color: 'text-[#8B5CF6]' },
    { label: 'Total Pts', value: quiz.totalPoints ?? 0, icon: Award, bg: 'bg-[#FFB800]/20', color: 'text-[#B47A00] dark:text-[#FFB800]' },
    { label: 'Time Limit', value: formatDuration(quiz.timeLimitSec), icon: Clock, bg: 'bg-[#FF5A36]/15', color: 'text-[#FF5A36]' },
    { label: 'Order', value: quiz.shuffleQuestions ? 'Shuffled' : 'Fixed', icon: Shuffle, bg: 'bg-[#00C2A8]/15', color: 'text-[#00C2A8]' },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-6">
      <Link
        to="/quizzes"
        className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-zinc-600 transition hover:text-[#FF5A36] dark:text-zinc-400 dark:hover:text-[#FFB800]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore
      </Link>

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="arcade-card-static mt-4 overflow-hidden rounded-3xl"
      >
        <div className={`h-2.5 border-b-2 border-[#18181B] dark:border-[#32284D] ${categoryAccent.stripe}`} />

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold uppercase ${categoryAccent.chip}`}>
                {quiz.category}
              </span>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${difficultyStyle.badge}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${difficultyStyle.dot}`} />
                {quiz.difficulty}
              </span>
              <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${modeConfig.badge}`}>
                {modeConfig.label} Mode
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className={`keycap inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  copiedCode ? '!border-[#00C2A8] !bg-[#00C2A8]/25 !text-[#0B5B50] dark:!text-[#4FF3DC]' : 'hover:bg-[#FFB800]/25'
                }`}
              >
                {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCode ? 'Copied!' : quiz.shareCode}
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className={`btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  copiedLink ? 'bg-[#00C2A8] text-[#0D0A16]' : 'bg-white text-[#18181B] dark:bg-[#231B38] dark:text-white'
                }`}
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                {copiedLink ? 'Link Copied' : 'Copy Link'}
              </button>
            </div>
          </div>

          <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-[#18181B] dark:text-white sm:text-4xl">
            {quiz.title}
          </h1>
          <p className="mt-2.5 text-base font-medium leading-relaxed text-zinc-600 dark:text-zinc-300">
            {quiz.description}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-zinc-600 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-4 w-4 text-[#8B5CF6]" />
              by <strong className="text-[#18181B] dark:text-white">{quiz.creator?.name || 'QuizMaker'}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs">
              <Play className="h-4 w-4 text-[#00C2A8]" />
              {quiz.attemptCount ?? 0} {quiz.attemptCount === 1 ? 'PLAY' : 'PLAYS'}
            </span>
            {quiz.averagePercentage !== null && quiz.averagePercentage !== undefined && (
              <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                <Trophy className="h-4 w-4 text-[#FFB800]" />
                AVG {quiz.averagePercentage}%
              </span>
            )}
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {infoTiles.map(({ label, value, icon: Icon, bg, color }) => (
              <div key={label} className={`rounded-2xl border-2 border-[#18181B] p-4 dark:border-[#32284D] ${bg}`}>
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                  <Icon className={`h-3.5 w-3.5 ${color}`} />
                  {label}
                </div>
                <p className="mt-1.5 font-display text-xl font-bold text-[#18181B] dark:text-white">
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-2xl border-2 border-[#18181B]/25 bg-[#8B5CF6]/10 p-4 dark:border-[#8B5CF6]/40">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#8B5CF6]" />
            <div>
              <h2 className="font-display text-sm font-bold text-[#18181B] dark:text-white">
                How {modeConfig.label} Mode Works
              </h2>
              <p className="mt-0.5 text-sm font-medium text-zinc-600 dark:text-zinc-300">
                {modeConfig.description}
              </p>
            </div>
          </div>

          <div className="arcade-surface mt-7 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-end sm:justify-between">
            {!isAuthenticated ? (
              <div className="w-full sm:max-w-xs">
                <label
                  htmlFor="guest-name"
                  className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
                >
                  Guest Display Name (Optional)
                </label>
                <input
                  id="guest-name"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g. Jordan Lee"
                  className="w-full rounded-xl border-2 border-[#18181B] bg-white px-3.5 py-2.5 text-sm font-medium text-[#18181B] outline-none focus:border-[#8B5CF6] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
                />
              </div>
            ) : (
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Playing As
                </p>
                <p className="mt-1 font-display text-sm font-bold text-[#18181B] dark:text-white">
                  {user?.name}{' '}
                  <span className="font-mono text-xs font-normal text-zinc-500 dark:text-zinc-400">
                    ({user?.email})
                  </span>
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                navigate(`/quizzes/${quiz.id}/play`, {
                  state:
                    !isAuthenticated && guestName.trim()
                      ? { guestName: guestName.trim() }
                      : undefined,
                })
              }
              className="btn-arcade inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FF5A36] px-7 py-3 font-display text-base font-bold uppercase tracking-wide text-white"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Quiz
            </button>
          </div>
        </div>
      </motion.section>

      <div className="mt-8">
        <LeaderboardCard quizId={quiz.id} />
      </div>
    </div>
  );
}
