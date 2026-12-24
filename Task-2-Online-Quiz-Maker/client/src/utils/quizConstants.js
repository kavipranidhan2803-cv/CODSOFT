export const DIFFICULTY_OPTIONS = ['Easy', 'Medium', 'Hard'];

export const DIFFICULTY_STYLES = {
  Easy: {
    badge:
      'border-[#18181B] bg-[#00C2A8]/20 text-[#0B5B50] dark:border-[#00C2A8]/50 dark:bg-[#00C2A8]/15 dark:text-[#4FF3DC]',
    dot: 'bg-[#00C2A8]',
  },
  Medium: {
    badge:
      'border-[#18181B] bg-[#FFB800]/25 text-[#6B4A00] dark:border-[#FFB800]/50 dark:bg-[#FFB800]/15 dark:text-[#FFD45C]',
    dot: 'bg-[#FFB800]',
  },
  Hard: {
    badge:
      'border-[#18181B] bg-[#FF5A36]/20 text-[#7A1D09] dark:border-[#FF5A36]/50 dark:bg-[#FF5A36]/15 dark:text-[#FF8C73]',
    dot: 'bg-[#FF5A36]',
  },
};

export const CATEGORY_ACCENTS = {
  JavaScript: {
    stripe: 'bg-[#FFB800]',
    chip: 'bg-[#FFB800]/25 text-[#18181B] border-[#18181B] dark:bg-[#FFB800]/20 dark:text-[#FFD45C] dark:border-[#FFB800]/40',
  },
  Frontend: {
    stripe: 'bg-[#06B6D4]',
    chip: 'bg-[#06B6D4]/20 text-[#0E4A5C] border-[#18181B] dark:bg-[#06B6D4]/20 dark:text-[#67E8F9] dark:border-[#06B6D4]/40',
  },
  Databases: {
    stripe: 'bg-[#8B5CF6]',
    chip: 'bg-[#8B5CF6]/20 text-[#3B1785] border-[#18181B] dark:bg-[#8B5CF6]/20 dark:text-[#C4B5FD] dark:border-[#8B5CF6]/40',
  },
  DSA: {
    stripe: 'bg-[#FF5A36]',
    chip: 'bg-[#FF5A36]/20 text-[#7A1D09] border-[#18181B] dark:bg-[#FF5A36]/20 dark:text-[#FF967F] dark:border-[#FF5A36]/40',
  },
  'Web Dev': {
    stripe: 'bg-[#00C2A8]',
    chip: 'bg-[#00C2A8]/20 text-[#0B5B50] border-[#18181B] dark:bg-[#00C2A8]/20 dark:text-[#5FF0DC] dark:border-[#00C2A8]/40',
  },
  General: {
    stripe: 'bg-[#EC4899]',
    chip: 'bg-[#EC4899]/20 text-[#781346] border-[#18181B] dark:bg-[#EC4899]/20 dark:text-[#F9A8D4] dark:border-[#EC4899]/40',
  },
};

export function getCategoryAccent(category) {
  return (
    CATEGORY_ACCENTS[category] || {
      stripe: 'bg-[#8B5CF6]',
      chip: 'bg-[#8B5CF6]/15 text-[#18181B] border-[#18181B] dark:bg-[#8B5CF6]/20 dark:text-[#C4B5FD] dark:border-[#8B5CF6]/40',
    }
  );
}

export const MODE_OPTIONS = [
  { value: 'PRACTICE', label: 'Practice' },
  { value: 'EXAM', label: 'Exam' },
];

export const MODE_CONFIG = {
  PRACTICE: {
    label: 'Practice',
    badge:
      'border-[#18181B] bg-[#00C2A8]/15 text-[#0B5B50] dark:border-[#00C2A8]/40 dark:bg-[#00C2A8]/15 dark:text-[#5FF0DC]',
    description:
      'Instant right/wrong feedback after each question with clear explanations so you can learn as you go.',
  },
  EXAM: {
    label: 'Exam',
    badge:
      'border-[#18181B] bg-[#8B5CF6]/15 text-[#3B1785] dark:border-[#8B5CF6]/40 dark:bg-[#8B5CF6]/15 dark:text-[#C4B5FD]',
    description:
      'Timed test environment — answers are locked in and full results with explanations are revealed at the end.',
  },
};

export const SORT_OPTIONS = [
  { value: 'popular', label: 'Most Popular' },
  { value: 'newest', label: 'Newest' },
  { value: 'shortest', label: 'Shortest' },
];

export const QUICK_JOIN_CODES = ['QZ-JS01', 'QZ-RX02', 'QZ-DB03', 'QZ-DS04'];

export function formatDuration(seconds) {
  const total = Number(seconds) || 0;
  if (total <= 0) return 'Untimed';
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins} min`;
  return `${mins}m ${secs}s`;
}

export function getShareUrl(quizId) {
  if (typeof window === 'undefined') return `/quizzes/${quizId}`;
  return `${window.location.origin}/quizzes/${quizId}`;
}

export function getDifficultyStyle(difficulty) {
  return (
    DIFFICULTY_STYLES[difficulty] || {
      badge:
        'border-[#18181B] bg-zinc-100 text-zinc-800 dark:border-[#32284D] dark:bg-[#231B38] dark:text-zinc-200',
      dot: 'bg-zinc-400',
    }
  );
}

export function getModeConfig(mode) {
  return (
    MODE_CONFIG[mode] || {
      label: mode || 'Practice',
      badge:
        'border-[#18181B] bg-zinc-100 text-zinc-800 dark:border-[#32284D] dark:bg-[#231B38] dark:text-zinc-200',
      description: 'Answer each question before time runs out.',
    }
  );
}
