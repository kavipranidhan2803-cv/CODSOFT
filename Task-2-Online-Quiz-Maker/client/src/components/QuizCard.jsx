import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  HelpCircle,
  Play,
  User,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext.jsx';
import {
  formatDuration,
  getCategoryAccent,
  getDifficultyStyle,
  getModeConfig,
} from '../utils/quizConstants.js';

export default function QuizCard({ quiz, index = 0 }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const categoryAccent = getCategoryAccent(quiz.category);
  const difficultyStyle = getDifficultyStyle(quiz.difficulty);
  const modeConfig = getModeConfig(quiz.mode);
  const questionCount = quiz.questionCount ?? quiz._count?.questions ?? 0;
  const attemptCount = quiz.attemptCount ?? quiz._count?.attempts ?? 0;

  async function handleCopyCode(event) {
    event.preventDefault();
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(quiz.shareCode);
      setCopied(true);
      toast.success(`Share code ${quiz.shareCode} copied!`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not copy share code.');
    }
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.05, 0.3) }}
      whileHover={{ y: -6, rotate: -0.5 }}
      whileTap={{ scale: 0.99 }}
      className="arcade-card arcade-card-hover group relative flex h-full flex-col overflow-hidden rounded-2xl"
    >
      {/* Color-Coded Category Top Stripe */}
      <div className={`h-2.5 w-full border-b-2 border-[#18181B] dark:border-[#32284D] ${categoryAccent.stripe}`} />

      <div className="flex flex-1 flex-col p-5">
        {/* Category Chip & Monospace Ticket Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${categoryAccent.chip}`}
          >
            {quiz.category}
          </span>

          <button
            type="button"
            onClick={handleCopyCode}
            title="Copy share code"
            className={`keycap inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold transition ${
              copied
                ? '!border-[#00C2A8] !bg-[#00C2A8]/20 !text-[#0B5B50] dark:!text-[#4FF3DC]'
                : 'hover:bg-[#FFB800]/25 dark:hover:bg-[#8B5CF6]/25'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3 w-3" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                {quiz.shareCode}
              </>
            )}
          </button>
        </div>

        {/* Title & Description */}
        <Link to={`/quizzes/${quiz.id}`} className="mt-3.5 block flex-1">
          <h3 className="font-display text-lg font-bold tracking-tight text-[#18181B] transition-colors group-hover:text-[#FF5A36] dark:text-white dark:group-hover:text-[#FFB800]">
            {quiz.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {quiz.description}
          </p>
        </Link>

        {/* Difficulty & Mode Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${difficultyStyle.badge}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${difficultyStyle.dot}`} />
            {quiz.difficulty}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${modeConfig.badge}`}
          >
            {modeConfig.label}
          </span>
        </div>

        {/* Stats Strip */}
        <div className="arcade-surface mt-4 grid grid-cols-3 gap-2 rounded-xl p-2.5 font-mono text-xs font-bold text-[#18181B] dark:text-zinc-200">
          <div className="flex items-center gap-1">
            <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[#8B5CF6]" />
            <span className="truncate">{questionCount} Qs</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#FF5A36]" />
            <span className="truncate">{formatDuration(quiz.timeLimitSec)}</span>
          </div>
          <div className="flex items-center gap-1">
            <Play className="h-3.5 w-3.5 shrink-0 text-[#00C2A8]" />
            <span className="truncate">{attemptCount}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between gap-2 border-t-2 border-[#18181B]/10 pt-3.5 dark:border-[#32284D]">
          <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{quiz.creator?.name || 'QuizMaker'}</span>
          </span>

          <Link
            to={`/quizzes/${quiz.id}`}
            className="inline-flex shrink-0 items-center gap-1 font-display text-xs font-bold uppercase tracking-wide text-[#FF5A36] transition hover:underline dark:text-[#FFB800]"
          >
            Play Quiz
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
