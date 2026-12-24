import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flame,
  Loader2,
  LogOut,
  MessageSquareText,
  Send,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import CountdownRing from '../components/CountdownRing.jsx';
import { api } from '../services/api.js';
import { getModeConfig } from '../utils/quizConstants.js';
import {
  isMuted as getInitialMuted,
  playCorrect,
  playSelect,
  playWrong,
  setMuted as persistMuted,
} from '../utils/soundFx.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const cardVariants = {
  enter: (direction) => ({
    x: direction >= 0 ? 52 : -52,
    opacity: 0,
    scale: 0.98,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (direction) => ({
    x: direction >= 0 ? -52 : 52,
    opacity: 0,
    scale: 0.98,
  }),
};

export default function QuizPlayerPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const guestName = location.state?.guestName || '';

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [feedbackByQuestion, setFeedbackByQuestion] = useState({});
  const [checkingQuestionId, setCheckingQuestionId] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [pointsBurst, setPointsBurst] = useState(null);
  const [streak, setStreak] = useState(0);
  const [muted, setMuted] = useState(() => getInitialMuted());

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [expiredNotice, setExpiredNotice] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  // Deduplicate the in-flight start request so React 19 <StrictMode>
  // creates only ONE Attempt in PostgreSQL while mount #2 still receives the result.
  const startPromiseRef = useRef({ key: null, promise: null });
  const submittingRef = useRef(false);

  useEffect(() => {
    const requestKey = `${id}::${guestName}::${retryNonce}`;
    let active = true;

    setLoading(true);
    setLoadError('');

    if (
      startPromiseRef.current.key !== requestKey ||
      !startPromiseRef.current.promise
    ) {
      const promise = api.post(
        `/api/quizzes/${encodeURIComponent(id)}/attempts/start`,
        guestName ? { guestName } : {}
      );
      startPromiseRef.current = { key: requestKey, promise };
    }

    startPromiseRef.current.promise
      .then((data) => {
        if (!active) return;
        setSession(data);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || 'Unable to start this quiz.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, guestName, retryNonce]);

  const handleRetryStart = useCallback(() => {
    startPromiseRef.current = { key: null, promise: null };
    setSession(null);
    setLoadError('');
    setLoading(true);
    setRetryNonce((n) => n + 1);
  }, []);

  const questions = session?.questions || [];
  const currentQuestion = questions[currentIndex] || null;
  const isPractice = session?.mode === 'PRACTICE';
  const modeInfo = getModeConfig(session?.mode);

  const answeredCount = useMemo(
    () =>
      questions.reduce(
        (count, q) =>
          selectedAnswers[q.id] !== undefined && selectedAnswers[q.id] !== null
            ? count + 1
            : count,
        0
      ),
    [questions, selectedAnswers]
  );

  const unansweredCount = Math.max(0, questions.length - answeredCount);

  function toggleMute() {
    setMuted((prev) => {
      const next = !prev;
      persistMuted(next);
      return next;
    });
  }

  const submitQuiz = useCallback(
    async ({ fromTimer = false } = {}) => {
      if (!session?.attemptId || submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      setSubmitError('');
      setConfirmSubmitOpen(false);
      if (fromTimer) setExpiredNotice(true);

      const answersPayload = (session.questions || []).map((q) => ({
        questionId: q.id,
        selectedIndex:
          selectedAnswers[q.id] !== undefined ? selectedAnswers[q.id] : null,
      }));

      try {
        const data = await api.post(
          `/api/attempts/${encodeURIComponent(session.attemptId)}/submit`,
          { answers: answersPayload }
        );
        navigate(`/attempts/${session.attemptId}`, {
          replace: true,
          state: { resultData: data, fresh: true },
        });
      } catch (err) {
        submittingRef.current = false;
        setSubmitting(false);
        setSubmitError(err.message || 'Failed to submit quiz. Please try again.');
      }
    },
    [session, selectedAnswers, navigate]
  );

  const handleTimerExpire = useCallback(() => {
    submitQuiz({ fromTimer: true });
  }, [submitQuiz]);

  const handleSelectOption = useCallback(
    async (optIndex) => {
      if (!currentQuestion || !session || submitting) return;

      if (isPractice) {
        if (feedbackByQuestion[currentQuestion.id] || checkingQuestionId) return;

        setSelectedAnswers((prev) => ({
          ...prev,
          [currentQuestion.id]: optIndex,
        }));
        setCheckingQuestionId(currentQuestion.id);
        setSubmitError('');

        try {
          const check = await api.post(
            `/api/attempts/${encodeURIComponent(session.attemptId)}/check`,
            {
              questionId: currentQuestion.id,
              selectedIndex: optIndex,
            }
          );

          setFeedbackByQuestion((prev) => ({
            ...prev,
            [currentQuestion.id]: check,
          }));

          if (check.isCorrect) {
            playCorrect();
            setStreak((prev) => prev + 1);
            setPointsBurst({ id: Date.now(), pts: check.pointsEarned });
            setTimeout(() => setPointsBurst(null), 950);
          } else {
            playWrong();
            setStreak(0);
            setShakeKey((k) => k + 1);
          }
        } catch (err) {
          setSubmitError(err.message || 'Could not verify answer.');
        } finally {
          setCheckingQuestionId('');
        }
      } else {
        playSelect();
        setSelectedAnswers((prev) => ({
          ...prev,
          [currentQuestion.id]: optIndex,
        }));
      }
    },
    [
      currentQuestion,
      session,
      submitting,
      isPractice,
      feedbackByQuestion,
      checkingQuestionId,
    ]
  );

  const goToIndex = useCallback(
    (nextIndex) => {
      if (
        nextIndex < 0 ||
        nextIndex >= questions.length ||
        nextIndex === currentIndex
      ) {
        return;
      }
      setDirection(nextIndex > currentIndex ? 1 : -1);
      setCurrentIndex(nextIndex);
      setConfirmSubmitOpen(false);
    },
    [questions.length, currentIndex]
  );

  const handlePrimaryNext = useCallback(() => {
    if (!currentQuestion || submitting) return;
    const isLast = currentIndex === questions.length - 1;

    if (isLast) {
      if (!isPractice && unansweredCount > 0) {
        setConfirmSubmitOpen(true);
      } else {
        submitQuiz();
      }
    } else {
      goToIndex(currentIndex + 1);
    }
  }, [
    currentQuestion,
    submitting,
    currentIndex,
    questions.length,
    isPractice,
    unansweredCount,
    submitQuiz,
    goToIndex,
  ]);

  useEffect(() => {
    if (!session || leaveModalOpen || confirmSubmitOpen || submitting) {
      return undefined;
    }

    function handleKeyDown(event) {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key.toLowerCase();
      const map = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
      if (key in map) {
        event.preventDefault();
        handleSelectOption(map[key]);
        return;
      }

      if (key === 'enter') {
        const hasCheckedCurrent =
          currentQuestion && Boolean(feedbackByQuestion[currentQuestion.id]);
        const hasSelectedCurrent =
          currentQuestion && selectedAnswers[currentQuestion.id] !== undefined;
        if (
          isPractice
            ? hasCheckedCurrent
            : hasSelectedCurrent || currentIndex < questions.length - 1
        ) {
          event.preventDefault();
          handlePrimaryNext();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    session,
    leaveModalOpen,
    confirmSubmitOpen,
    submitting,
    currentQuestion,
    feedbackByQuestion,
    selectedAnswers,
    isPractice,
    currentIndex,
    questions.length,
    handleSelectOption,
    handlePrimaryNext,
  ]);

  useEffect(() => {
    if (!leaveModalOpen && !confirmSubmitOpen) return undefined;
    function handleEsc(event) {
      if (event.key === 'Escape') {
        setLeaveModalOpen(false);
        setConfirmSubmitOpen(false);
      }
    }
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [leaveModalOpen, confirmSubmitOpen]);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-3xl items-center justify-center px-4">
        <div className="arcade-card-static flex items-center gap-3 rounded-2xl px-6 py-4 font-display text-sm font-bold text-[#18181B] dark:text-white">
          <Loader2 className="h-5 w-5 animate-spin text-[#FF5A36]" />
          Loading Arena...
        </div>
      </div>
    );
  }

  if (loadError || !session || !currentQuestion) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="arcade-card-static rounded-3xl p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-[#FF5A36]" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#18181B] dark:text-white">
            Could Not Start Quiz
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {loadError || 'No questions were found for this quiz.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleRetryStart}
              className="btn-arcade inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-5 py-2.5 text-sm font-bold text-white"
            >
              Retry
            </button>
            <Link
              to={`/quizzes/${encodeURIComponent(id)}`}
              className="btn-arcade btn-arcade-outline inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Quiz
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentFeedback = feedbackByQuestion[currentQuestion.id] || null;
  const currentSelected =
    selectedAnswers[currentQuestion.id] !== undefined
      ? selectedAnswers[currentQuestion.id]
      : null;
  const isLastQuestion = currentIndex === questions.length - 1;
  const isCheckingCurrent = checkingQuestionId === currentQuestion.id;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-6 sm:px-6">
      {/* Focused Arena HUD */}
      <div className="arcade-card-static rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${modeInfo.badge}`}
              >
                {modeInfo.label} Mode
              </span>
              <span className="truncate font-display text-sm font-bold text-[#18181B] dark:text-white sm:text-base">
                {session.quiz.title}
              </span>
            </div>
            <p className="mt-1 font-mono text-xs font-bold text-zinc-500 dark:text-zinc-400">
              Q{currentIndex + 1} / {questions.length} · +{currentQuestion.points} PTS
              {!isPractice && ` · ${answeredCount}/${questions.length} LOCKED`}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Glowing Amber Streak Pill */}
            <AnimatePresence>
              {isPractice && streak >= 2 && (
                <motion.div
                  key={streak}
                  initial={{ scale: 0.6, opacity: 0, rotate: -6 }}
                  animate={{
                    scale: [1, Math.min(1.18, 1 + streak * 0.03), 1],
                    opacity: 1,
                    rotate: 0,
                  }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 18 }}
                  className="inline-flex items-center gap-1 rounded-full border-2 border-[#18181B] bg-[#FFB800] px-3 py-1 font-mono text-xs font-extrabold text-[#18181B] shadow-[0_0_16px_rgba(255,184,0,0.55)]"
                >
                  <Flame className="h-3.5 w-3.5 fill-[#FF5A36] text-[#FF5A36]" />
                  {streak}x
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              title={muted ? 'Unmute sound' : 'Mute sound'}
              className="btn-arcade btn-arcade-outline flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFFDF7] text-[#18181B] dark:bg-[#231B38] dark:text-white"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-zinc-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#8B5CF6]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setLeaveModalOpen(true)}
              aria-label="Leave quiz"
              title="Leave quiz"
              className="btn-arcade btn-arcade-outline flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFFDF7] text-[#FF5A36] dark:bg-[#231B38]"
            >
              <LogOut className="h-4 w-4" />
            </button>

            <CountdownRing
              totalSeconds={session.timeLimitSec}
              startedAt={session.startedAt}
              paused={submitting}
              onExpire={handleTimerExpire}
            />
          </div>
        </div>

        {/* Segmented Arcade Progress Blocks */}
        <div className="mt-4 flex gap-1.5" role="group" aria-label="Question progress">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const fb = feedbackByQuestion[q.id];
            const isAnswered =
              selectedAnswers[q.id] !== undefined && selectedAnswers[q.id] !== null;

            let blockColor = 'bg-zinc-200 dark:bg-[#231B38]';
            if (fb?.isCorrect) {
              blockColor = 'bg-[#00C2A8]';
            } else if (fb && !fb.isCorrect) {
              blockColor = 'bg-[#FF5A36]';
            } else if (isCurrent) {
              blockColor = 'bg-[#FFB800]';
            } else if (isAnswered) {
              blockColor = 'bg-[#8B5CF6]';
            }

            if (isPractice) {
              return (
                <div
                  key={q.id}
                  className={`h-3 flex-1 rounded-md border border-[#18181B] transition-colors dark:border-[#32284D] ${blockColor}`}
                />
              );
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goToIndex(idx)}
                aria-label={`Go to question ${idx + 1}${isAnswered ? ' (answered)' : ''}`}
                className={`flex h-7 flex-1 items-center justify-center rounded-lg border-2 border-[#18181B] font-mono text-[11px] font-bold transition dark:border-[#32284D] ${blockColor} ${
                  isCurrent
                    ? 'scale-105 text-[#18181B] shadow-[0_2px_0_#18181B]'
                    : isAnswered
                      ? 'text-white'
                      : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {expiredNotice && (
        <div className="mt-4 rounded-2xl border-2 border-[#18181B] bg-[#FFB800]/30 px-4 py-2.5 text-sm font-bold text-[#18181B] dark:text-[#FFD45C]">
          Time is up! Submitting your quiz answers...
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-2xl border-2 border-[#18181B] bg-[#FF5A36]/15 px-4 py-2.5 text-sm font-bold text-[#7A1D09] dark:text-[#FF967F]"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Question Card Arena */}
      <div className="relative mt-6 min-h-[360px]">
        {/* Floating +pts Burst */}
        <AnimatePresence>
          {pointsBurst && (
            <motion.div
              key={pointsBurst.id}
              initial={{ opacity: 0, y: 12, scale: 0.7 }}
              animate={{ opacity: 1, y: -42, scale: 1.15 }}
              exit={{ opacity: 0, y: -70 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              className="pointer-events-none absolute right-6 top-0 z-20 rounded-full border-2 border-[#18181B] bg-[#00C2A8] px-3 py-1 font-mono text-sm font-extrabold text-[#0D0A16] shadow-[3px_3px_0px_#18181B]"
            >
              +{pointsBurst.pts} pts!
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentQuestion.id}
            custom={direction}
            variants={cardVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
          >
            <motion.div
              key={`${currentQuestion.id}-${shakeKey}`}
              animate={
                shakeKey > 0 && currentFeedback && !currentFeedback.isCorrect
                  ? { x: [0, -10, 10, -6, 6, 0] }
                  : { x: 0 }
              }
              transition={{ duration: 0.34 }}
              className="arcade-card-static overflow-hidden rounded-3xl"
            >
              <div className="h-2 bg-gradient-to-r from-[#FF5A36] via-[#FFB800] to-[#8B5CF6]" />

              <div className="p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="font-display text-xl font-bold leading-snug text-[#18181B] dark:text-white sm:text-2xl">
                    {currentQuestion.text}
                  </h2>
                  <span className="shrink-0 rounded-xl border-2 border-[#18181B] bg-[#FFB800]/25 px-3 py-1 font-mono text-xs font-extrabold text-[#18181B] dark:border-[#FFB800]/50 dark:text-[#FFD45C]">
                    +{currentQuestion.points} pts
                  </span>
                </div>

                {/* Tactile .btn-arcade Option Tiles */}
                <div className="mt-6 grid grid-cols-1 gap-3">
                  {currentQuestion.options.map((optionText, optIdx) => {
                    const isSelected = currentSelected === optIdx;
                    const isRevealed = Boolean(currentFeedback);
                    const isCorrectOption =
                      isRevealed && currentFeedback.correctIndex === optIdx;
                    const isWrongSelected =
                      isRevealed && isSelected && !currentFeedback.isCorrect;

                    let tileClasses =
                      'bg-[#FFFDF7] text-[#18181B] hover:bg-[#FFF7E8] dark:border-[#463A6A] dark:border-b-[#6B5B9E] dark:bg-[#0D0A16] dark:text-zinc-100 dark:hover:bg-[#231B38]';

                    if (isCorrectOption) {
                      tileClasses =
                        '!bg-[#00C2A8] !text-[#0D0A16] !border-[#18181B] ring-2 ring-[#00C2A8]/50';
                    } else if (isWrongSelected) {
                      tileClasses =
                        '!bg-[#FF5A36] !text-white !border-[#18181B] ring-2 ring-[#FF5A36]/50';
                    } else if (isSelected && !isRevealed) {
                      tileClasses =
                        '!bg-[#8B5CF6] !text-white !border-[#18181B] ring-2 ring-[#8B5CF6]/50';
                    } else if (isRevealed) {
                      tileClasses =
                        'bg-zinc-100 text-zinc-400 dark:border-[#32284D] dark:bg-[#120E1E] dark:text-zinc-500';
                    }

                    return (
                      <motion.button
                        key={optIdx}
                        type="button"
                        disabled={isRevealed || isCheckingCurrent || submitting}
                        whileHover={
                          !isRevealed && !submitting ? { scale: 1.01 } : undefined
                        }
                        whileTap={
                          !isRevealed && !submitting ? { scale: 0.985 } : undefined
                        }
                        animate={
                          isCorrectOption && currentFeedback?.isCorrect
                            ? { scale: [1, 1.025, 1] }
                            : { scale: 1 }
                        }
                        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                        onClick={() => handleSelectOption(optIdx)}
                        className={`btn-arcade flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left disabled:cursor-default ${tileClasses}`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span className="keycap flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold">
                            {OPTION_LETTERS[optIdx]}
                          </span>
                          <span className="text-sm font-bold leading-snug sm:text-base">
                            {optionText}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {isCorrectOption && (
                            <CheckCircle2 className="h-5 w-5 text-[#0D0A16]" />
                          )}
                          {isWrongSelected && (
                            <XCircle className="h-5 w-5 text-white" />
                          )}
                          {!isRevealed && (
                            <span className="keycap hidden rounded-md px-2 py-0.5 text-[10px] font-bold sm:inline">
                              {optIdx + 1}
                            </span>
                          )}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                {isCheckingCurrent && (
                  <div className="mt-4 flex items-center gap-2 font-mono text-xs font-bold text-[#8B5CF6]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Checking answer...
                  </div>
                )}

                {/* Practice Explanation */}
                <AnimatePresence>
                  {isPractice && currentFeedback && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, y: 8 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <div
                        className={`mt-5 rounded-2xl border-2 border-[#18181B] p-4 dark:border-[#32284D] ${
                          currentFeedback.isCorrect
                            ? 'bg-[#00C2A8]/15'
                            : 'bg-[#FF5A36]/15'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-display text-sm font-bold">
                          {currentFeedback.isCorrect ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-[#00C2A8]" />
                              <span className="text-[#0B5B50] dark:text-[#4FF3DC]">
                                Nailed it! +{currentFeedback.pointsEarned} pts
                              </span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-[#FF5A36]" />
                              <span className="text-[#7A1D09] dark:text-[#FF967F]">
                                Missed! Correct answer is{' '}
                                {OPTION_LETTERS[currentFeedback.correctIndex]}.
                              </span>
                            </>
                          )}
                        </div>
                        {currentFeedback.explanation && (
                          <p className="mt-2 flex items-start gap-2 text-sm font-medium leading-relaxed text-[#18181B] dark:text-zinc-200">
                            <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                            <span>{currentFeedback.explanation}</span>
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Exam Unanswered Confirm */}
                {confirmSubmitOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#18181B] bg-[#FFB800]/25 p-4 dark:border-[#FFB800]/60"
                  >
                    <p className="text-sm font-bold text-[#18181B] dark:text-[#FFD45C]">
                      <strong>{unansweredCount}</strong> unanswered{' '}
                      {unansweredCount === 1 ? 'question' : 'questions'}. Submit anyway?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmSubmitOpen(false)}
                        className="btn-arcade btn-arcade-outline rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#18181B] dark:bg-[#171226] dark:text-white"
                      >
                        Keep Reviewing
                      </button>
                      <button
                        type="button"
                        onClick={() => submitQuiz()}
                        className="btn-arcade rounded-lg bg-[#FF5A36] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Submit Now
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* Navigation Footer */}
                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#18181B]/10 pt-5 dark:border-[#32284D]">
                  <div className="flex items-center gap-2">
                    {!isPractice && (
                      <button
                        type="button"
                        onClick={() => goToIndex(currentIndex - 1)}
                        disabled={currentIndex === 0 || submitting}
                        className="btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#18181B] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#231B38] dark:text-white"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Prev
                      </button>
                    )}
                    <span className="hidden font-mono text-[11px] font-bold text-zinc-500 dark:text-zinc-400 sm:inline">
                      [1-4] Answer · [Enter] Next
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {!isPractice && !isLastQuestion && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                          unansweredCount > 0
                            ? setConfirmSubmitOpen(true)
                            : submitQuiz()
                        }
                        className="btn-arcade btn-arcade-outline rounded-xl bg-[#FFB800]/25 px-4 py-2.5 text-sm font-bold text-[#18181B] dark:text-[#FFD45C]"
                      >
                        Submit
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handlePrimaryNext}
                      disabled={
                        submitting ||
                        isCheckingCurrent ||
                        (isPractice && !currentFeedback)
                      }
                      className="btn-arcade inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-6 py-2.5 font-display text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Grading...
                        </>
                      ) : isLastQuestion ? (
                        <>
                          <Send className="h-4 w-4" />
                          Finish Quiz
                        </>
                      ) : (
                        <>
                          Next
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Leave Quiz Modal */}
      <AnimatePresence>
        {leaveModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-quiz-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLeaveModalOpen(false)}
              className="fixed inset-0 bg-[#0D0A16]/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              className="arcade-card-static relative z-10 w-full max-w-md rounded-3xl p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <h2
                  id="leave-quiz-title"
                  className="font-display text-xl font-bold text-[#18181B] dark:text-white"
                >
                  Leave Arena?
                </h2>
                <button
                  type="button"
                  onClick={() => setLeaveModalOpen(false)}
                  aria-label="Close modal"
                  className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-[#231B38]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-sm font-medium text-zinc-600 dark:text-zinc-300">
                Your current progress won&apos;t be submitted or scored if you exit now.
              </p>
              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setLeaveModalOpen(false)}
                  className="btn-arcade btn-arcade-outline rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
                >
                  Keep Playing
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/quizzes/${session.quiz.id}`)}
                  className="btn-arcade rounded-xl bg-[#FF5A36] px-4 py-2 text-sm font-bold text-white"
                >
                  Exit Quiz
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
