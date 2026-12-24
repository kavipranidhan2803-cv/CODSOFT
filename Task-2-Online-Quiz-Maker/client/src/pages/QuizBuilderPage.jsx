import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, Reorder, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Check,
  Clock,
  Eye,
  FileJson,
  HelpCircle,
  Loader2,
  Plus,
  Save,
  Send,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import BulkImportModal from '../components/BulkImportModal.jsx';
import QuestionEditorCard from '../components/QuestionEditorCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import {
  DIFFICULTY_OPTIONS,
  formatDuration,
  getCategoryAccent,
  getDifficultyStyle,
  getModeConfig,
} from '../utils/quizConstants.js';

const CATEGORY_PRESETS = [
  'JavaScript',
  'Frontend',
  'Databases',
  'DSA',
  'Web Dev',
  'General',
];

const TIME_PRESETS = [
  { label: '2m', seconds: 120 },
  { label: '3m', seconds: 180 },
  { label: '5m', seconds: 300 },
  { label: '10m', seconds: 600 },
];

function createClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `q-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createEmptyQuestion() {
  return {
    clientId: createClientId(),
    text: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    points: 10,
    explanation: '',
  };
}

export default function QuizBuilderPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const toast = useToast();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('JavaScript');
  const [difficulty, setDifficulty] = useState('Medium');
  const [mode, setMode] = useState('PRACTICE');
  const [timeLimitSec, setTimeLimitSec] = useState(180);
  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [shareCode, setShareCode] = useState('');
  const [questions, setQuestions] = useState(() => [createEmptyQuestion()]);

  const [loadingQuiz, setLoadingQuiz] = useState(isEditing);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [questionErrors, setQuestionErrors] = useState({});
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);

  useEffect(() => {
    if (!isEditing) {
      setLoadingQuiz(false);
      setLoadError('');
      return undefined;
    }

    let active = true;
    async function loadQuiz() {
      setLoadingQuiz(true);
      setLoadError('');
      try {
        const data = await api.get(`/api/quizzes/${encodeURIComponent(id)}/edit`);
        if (!active) return;
        const quiz = data.quiz;
        setTitle(quiz.title || '');
        setDescription(quiz.description || '');
        setCategory(quiz.category || 'General');
        setDifficulty(quiz.difficulty || 'Medium');
        setMode(quiz.mode || 'PRACTICE');
        setTimeLimitSec(Number(quiz.timeLimitSec) || 180);
        setShuffleQuestions(Boolean(quiz.shuffleQuestions));
        setIsPublished(Boolean(quiz.isPublished));
        setShareCode(quiz.shareCode || '');
        setQuestions(
          Array.isArray(quiz.questions) && quiz.questions.length > 0
            ? quiz.questions.map((q) => ({
                clientId: q.id || createClientId(),
                text: q.text || '',
                options:
                  Array.isArray(q.options) && q.options.length === 4
                    ? [...q.options]
                    : ['', '', '', ''],
                correctIndex: Number.isInteger(q.correctIndex) ? q.correctIndex : 0,
                points: Number(q.points) || 10,
                explanation: q.explanation || '',
              }))
            : [createEmptyQuestion()]
        );
      } catch (err) {
        if (!active) return;
        setLoadError(err.message || 'Unable to load quiz for editing.');
      } finally {
        if (active) setLoadingQuiz(false);
      }
    }

    loadQuiz();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  const totalPoints = useMemo(
    () => questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0),
    [questions]
  );

  function handleQuestionChange(clientId, updatedQuestion) {
    setQuestions((prev) =>
      prev.map((q) => (q.clientId === clientId ? updatedQuestion : q))
    );
    if (questionErrors[clientId]) {
      setQuestionErrors((prev) => {
        const next = { ...prev };
        delete next[clientId];
        return next;
      });
    }
  }

  function handleDuplicateQuestion(clientId) {
    setQuestions((prev) => {
      const idx = prev.findIndex((q) => q.clientId === clientId);
      if (idx === -1) return prev;
      const original = prev[idx];
      const copy = {
        ...original,
        clientId: createClientId(),
        options: [...original.options],
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  }

  function handleDeleteQuestion(clientId) {
    setQuestions((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((q) => q.clientId !== clientId);
    });
    setQuestionErrors((prev) => {
      const next = { ...prev };
      delete next[clientId];
      return next;
    });
  }

  function handleAddQuestion() {
    setQuestions((prev) => [...prev, createEmptyQuestion()]);
  }

  function handleBulkImport(importedQuestions, importMode) {
    const wrapped = importedQuestions.map((q) => ({
      clientId: createClientId(),
      text: q.text,
      options: [...q.options],
      correctIndex: q.correctIndex,
      points: q.points,
      explanation: q.explanation || '',
    }));

    setQuestions((prev) =>
      importMode === 'replace' ? wrapped : [...prev, ...wrapped]
    );
    setQuestionErrors({});
    setFormError('');
    toast.success(
      `Imported ${wrapped.length} ${wrapped.length === 1 ? 'question' : 'questions'} (${importMode === 'replace' ? 'replaced' : 'appended'}).`
    );
  }

  function validateForm() {
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const trimmedCat = category.trim();
    const secs = Number(timeLimitSec);

    if (trimmedTitle.length < 3) {
      setFormError('Quiz title must be at least 3 characters long.');
      return false;
    }
    if (trimmedDesc.length < 10) {
      setFormError('Quiz description must be at least 10 characters long.');
      return false;
    }
    if (trimmedCat.length < 2) {
      setFormError('Category must be at least 2 characters long.');
      return false;
    }
    if (!Number.isInteger(secs) || secs < 30 || secs > 7200) {
      setFormError('Time limit must be an integer between 30 and 7200 seconds.');
      return false;
    }
    if (questions.length < 1) {
      setFormError('Add at least 1 question before saving.');
      return false;
    }

    const perQuestion = {};
    let firstError = '';
    questions.forEach((q, idx) => {
      const text = q.text.trim();
      const opts = q.options.map((o) => String(o || '').trim());
      if (text.length < 3) {
        perQuestion[q.clientId] = `Question ${idx + 1}: enter at least 3 characters.`;
      } else if (opts.some((o) => o.length === 0)) {
        perQuestion[q.clientId] = `Question ${idx + 1}: fill in all 4 answer options.`;
      } else if (
        !Number.isInteger(Number(q.correctIndex)) ||
        Number(q.correctIndex) < 0 ||
        Number(q.correctIndex) > 3
      ) {
        perQuestion[q.clientId] = `Question ${idx + 1}: choose a correct answer (A–D).`;
      }
      if (!firstError && perQuestion[q.clientId]) {
        firstError = perQuestion[q.clientId];
      }
    });

    setQuestionErrors(perQuestion);
    if (firstError) {
      setFormError(firstError);
      return false;
    }

    setFormError('');
    return true;
  }

  async function handleSubmit(publishOverride) {
    const finalPublish =
      typeof publishOverride === 'boolean' ? publishOverride : isPublished;

    if (!validateForm()) return;

    setSaving(true);
    setFormError('');

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      difficulty,
      mode,
      timeLimitSec: Number(timeLimitSec),
      shuffleQuestions,
      isPublished: finalPublish,
      questions: questions.map((q) => ({
        text: q.text.trim(),
        options: q.options.map((o) => o.trim()),
        correctIndex: Number(q.correctIndex),
        points: Number(q.points) || 10,
        explanation: q.explanation?.trim() || '',
      })),
    };

    try {
      if (isEditing) {
        await api.put(`/api/quizzes/${encodeURIComponent(id)}`, payload);
        await refreshUser();
        toast.success(
          finalPublish ? 'Quiz updated & published!' : 'Quiz updated as Draft!'
        );
        navigate('/dashboard');
      } else {
        const data = await api.post('/api/quizzes', payload);
        await refreshUser();
        toast.success(
          finalPublish
            ? `Quiz published! Code: ${data.quiz.shareCode}`
            : `Draft saved! Code: ${data.quiz.shareCode}`
        );
        setCreatedResult(data.quiz);
      }
    } catch (err) {
      const msg = err.message || 'Failed to save quiz. Please check all fields.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  if (loadingQuiz) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-4xl items-center justify-center px-4">
        <div className="arcade-card-static flex items-center gap-3 rounded-2xl px-6 py-4 font-display text-sm font-bold text-[#18181B] dark:text-white">
          <Loader2 className="h-4 w-4 animate-spin text-[#FF5A36]" />
          Loading quiz editor...
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="arcade-card-static rounded-3xl p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-[#FF5A36]" />
          <h1 className="mt-3 font-display text-2xl font-bold text-[#18181B] dark:text-white">
            Cannot Edit Quiz
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{loadError}</p>
          <Link
            to="/dashboard"
            className="btn-arcade mt-6 inline-flex items-center gap-2 rounded-xl bg-[#FF5A36] px-5 py-2.5 text-sm font-bold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (createdResult) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="arcade-card-static rounded-3xl p-8 text-center"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#00C2A8] text-[#0D0A16] shadow-[3px_3px_0px_#18181B]">
            <Check className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-[#18181B] dark:text-white">
            {createdResult.isPublished ? 'Quiz Published!' : 'Draft Saved!'}
          </h1>
          <p className="mt-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">
            <strong className="text-[#18181B] dark:text-white">{createdResult.title}</strong> is ready with{' '}
            {createdResult.questionCount} questions ({createdResult.totalPoints} pts).
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#FFB800] px-5 py-3 shadow-[3px_3px_0px_#18181B]">
            <span className="font-mono text-xs font-bold uppercase text-[#18181B]">
              Code:
            </span>
            <span className="font-mono text-xl font-extrabold tracking-widest text-[#18181B]">
              {createdResult.shareCode}
            </span>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to={`/quizzes/${createdResult.id}`}
              className="btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
            >
              <Eye className="h-4 w-4 text-[#8B5CF6]" />
              Preview
            </Link>
            <Link
              to="/dashboard"
              className="btn-arcade inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-5 py-2.5 font-display text-sm font-bold text-white"
            >
              Go to Dashboard
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  const diffStyle = getDifficultyStyle(difficulty);
  const modeInfo = getModeConfig(mode);
  const catAccent = getCategoryAccent(category.trim() || 'General');

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-zinc-600 transition hover:text-[#FF5A36] dark:text-zinc-400 dark:hover:text-[#FFB800]"
          >
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Link>
          <h1 className="mt-2 flex items-center gap-2.5 font-display text-3xl font-bold tracking-tight text-[#18181B] dark:text-white">
            <Sparkles className="h-7 w-7 text-[#FFB800]" />
            {isEditing ? 'Edit Quiz' : 'Quiz Builder Studio'}
          </h1>
          {isEditing && shareCode && (
            <p className="mt-1 font-mono text-xs font-bold text-[#FF5A36] dark:text-[#FFB800]">
              SHARE CODE: {shareCode}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            disabled={saving}
            className="btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#18181B] disabled:opacity-60 dark:bg-[#231B38] dark:text-white"
          >
            <Save className="h-4 w-4" />
            Save Draft
          </button>

          <button
            type="button"
            onClick={() => handleSubmit(true)}
            disabled={saving}
            className="btn-arcade inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-5 py-2.5 font-display text-sm font-bold text-white disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {isEditing ? 'Save & Publish' : 'Publish Quiz'}
              </>
            )}
          </button>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border-2 border-[#18181B] bg-[#FF5A36]/15 px-4 py-3 text-sm font-bold text-[#7A1D09] dark:text-[#FF967F]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Metadata Panel */}
          <section className="arcade-card-static rounded-3xl p-6">
            <h2 className="font-display text-lg font-bold text-[#18181B] dark:text-white">
              Quiz Details
            </h2>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="quiz-title"
                  className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Title
                </label>
                <input
                  id="quiz-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Modern TypeScript Essentials"
                  className="w-full rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] px-3.5 py-2.5 text-sm font-medium text-[#18181B] outline-none focus:border-[#8B5CF6] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="quiz-description"
                  className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Description
                </label>
                <textarea
                  id="quiz-description"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what players will learn or be tested on..."
                  className="w-full resize-none rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] px-3.5 py-2.5 text-sm font-medium text-[#18181B] outline-none focus:border-[#8B5CF6] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="quiz-category"
                  className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Category
                </label>
                <input
                  id="quiz-category"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] px-3.5 py-2.5 text-sm font-medium text-[#18181B] outline-none focus:border-[#8B5CF6] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CATEGORY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCategory(preset)}
                      className={`rounded-full border-2 px-3 py-1 text-xs font-bold transition ${
                        category === preset
                          ? 'border-[#18181B] bg-[#18181B] text-white dark:border-[#8B5CF6] dark:bg-[#8B5CF6]'
                          : 'border-[#18181B]/20 bg-[#FFF7E8] text-[#18181B] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-zinc-300'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Difficulty
                </span>
                <div className="flex flex-wrap gap-2">
                  {DIFFICULTY_OPTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setDifficulty(option)}
                      className={`rounded-xl border-2 px-4 py-2 text-xs font-bold transition ${
                        difficulty === option
                          ? 'border-[#18181B] bg-[#FFB800] text-[#18181B]'
                          : 'border-[#18181B]/20 bg-[#FFF7E8] text-zinc-700 dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-zinc-300'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Mode
                </span>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {['PRACTICE', 'EXAM'].map((option) => {
                    const cfg = getModeConfig(option);
                    const active = mode === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setMode(option)}
                        className={`rounded-2xl border-2 p-3.5 text-left transition ${
                          active
                            ? 'border-[#18181B] bg-[#00C2A8]/20 dark:border-[#00C2A8]'
                            : 'border-[#18181B]/20 bg-[#FFF7E8]/60 dark:border-[#32284D] dark:bg-[#0D0A16]'
                        }`}
                      >
                        <p className="font-display text-sm font-bold text-[#18181B] dark:text-white">
                          {cfg.label} Mode
                        </p>
                        <p className="mt-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                          {cfg.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="quiz-time-limit"
                  className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Time Limit (seconds)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="quiz-time-limit"
                    type="number"
                    min={30}
                    max={7200}
                    step={10}
                    value={timeLimitSec}
                    onChange={(e) => setTimeLimitSec(e.target.value)}
                    className="w-28 rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] px-3 py-2 font-mono text-sm font-bold tabular-nums text-[#18181B] outline-none dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
                  />
                  {TIME_PRESETS.map((preset) => (
                    <button
                      key={preset.seconds}
                      type="button"
                      onClick={() => setTimeLimitSec(preset.seconds)}
                      className={`keycap rounded-lg px-3 py-2 text-xs font-bold ${
                        Number(timeLimitSec) === preset.seconds
                          ? '!bg-[#FFB800] !text-[#18181B]'
                          : ''
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                  <span className="font-mono text-xs font-bold text-zinc-500">
                    ({formatDuration(timeLimitSec)})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t-2 border-[#18181B]/10 pt-4 dark:border-[#32284D] sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-[#18181B]/20 bg-[#FFF7E8]/60 p-3 dark:border-[#32284D] dark:bg-[#0D0A16]">
                  <span className="flex items-center gap-2 text-sm font-bold text-[#18181B] dark:text-white">
                    <Shuffle className="h-4 w-4 text-[#8B5CF6]" />
                    Shuffle Questions
                  </span>
                  <input
                    type="checkbox"
                    checked={shuffleQuestions}
                    onChange={(e) => setShuffleQuestions(e.target.checked)}
                    className="h-4 w-4 accent-[#8B5CF6]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border-2 border-[#18181B]/20 bg-[#FFF7E8]/60 p-3 dark:border-[#32284D] dark:bg-[#0D0A16]">
                  <span className="flex items-center gap-2 text-sm font-bold text-[#18181B] dark:text-white">
                    <Send className="h-4 w-4 text-[#00C2A8]" />
                    Publish Immediately
                  </span>
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 accent-[#00C2A8]"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Questions Stack */}
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#18181B] dark:text-white">
                  Questions ({questions.length})
                </h2>
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Drag the grip handle to reorder your deck.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
                >
                  <FileJson className="h-4 w-4 text-[#8B5CF6]" />
                  Bulk Import JSON
                </button>
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="btn-arcade inline-flex items-center gap-1.5 rounded-xl bg-[#8B5CF6] px-3.5 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Add Question
                </button>
              </div>
            </div>

            <Reorder.Group
              axis="y"
              values={questions}
              onReorder={setQuestions}
              className="space-y-4"
            >
              <AnimatePresence initial={false}>
                {questions.map((question, idx) => (
                  <QuestionEditorCard
                    key={question.clientId}
                    question={question}
                    index={idx}
                    canDelete={questions.length > 1}
                    onChange={handleQuestionChange}
                    onDuplicate={handleDuplicateQuestion}
                    onDelete={handleDeleteQuestion}
                    error={questionErrors[question.clientId]}
                  />
                ))}
              </AnimatePresence>
            </Reorder.Group>

            <button
              type="button"
              onClick={handleAddQuestion}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#18181B]/40 bg-[#FFF7E8]/50 py-3.5 font-display text-sm font-bold text-[#18181B] transition hover:border-[#FF5A36] hover:text-[#FF5A36] dark:border-[#463A6A] dark:bg-[#120E1E] dark:text-zinc-300 dark:hover:border-[#FFB800] dark:hover:text-[#FFB800]"
            >
              <Plus className="h-4 w-4" />
              Add Another Question
            </button>
          </section>
        </div>

        {/* Sticky Live Preview */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24">
            <div className="arcade-card-static overflow-hidden rounded-3xl">
              <div className={`h-2.5 border-b-2 border-[#18181B] dark:border-[#32284D] ${catAccent.stripe}`} />
              <div className="p-5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF5A36] dark:text-[#FFB800]">
                  <Eye className="h-3.5 w-3.5" />
                  Live Card Preview
                </span>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold uppercase ${catAccent.chip}`}>
                    {category.trim() || 'Category'}
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${diffStyle.badge}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${diffStyle.dot}`} />
                    {difficulty}
                  </span>
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold ${modeInfo.badge}`}>
                    {modeInfo.label}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-lg font-bold text-[#18181B] dark:text-white">
                  {title.trim() || 'Untitled Quiz'}
                </h3>
                <p className="mt-1 line-clamp-3 text-xs font-medium leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {description.trim() || 'Your quiz description appears here.'}
                </p>

                <div className="arcade-surface mt-4 grid grid-cols-3 gap-2 rounded-xl p-3 text-center font-mono">
                  <div>
                    <HelpCircle className="mx-auto h-4 w-4 text-[#8B5CF6]" />
                    <p className="mt-1 text-base font-bold text-[#18181B] dark:text-white">
                      {questions.length}
                    </p>
                    <p className="text-[10px] font-bold uppercase text-zinc-500">Qs</p>
                  </div>
                  <div>
                    <Award className="mx-auto h-4 w-4 text-[#FFB800]" />
                    <p className="mt-1 text-base font-bold text-[#18181B] dark:text-white">
                      {totalPoints}
                    </p>
                    <p className="text-[10px] font-bold uppercase text-zinc-500">Pts</p>
                  </div>
                  <div>
                    <Clock className="mx-auto h-4 w-4 text-[#FF5A36]" />
                    <p className="mt-1 text-sm font-bold text-[#18181B] dark:text-white">
                      {formatDuration(timeLimitSec)}
                    </p>
                    <p className="text-[10px] font-bold uppercase text-zinc-500">Time</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t-2 border-[#18181B]/10 pt-3 font-mono text-xs font-bold dark:border-[#32284D]">
                  <span className="text-zinc-500">
                    {shuffleQuestions ? 'SHUFFLED' : 'FIXED'}
                  </span>
                  <span
                    className={`rounded-lg border border-[#18181B] px-2 py-0.5 text-[10px] font-bold ${
                      isPublished
                        ? 'bg-[#00C2A8]/25 text-[#0B5B50] dark:text-[#4FF3DC]'
                        : 'bg-[#FFB800]/30 text-[#6B4A00] dark:text-[#FFD45C]'
                    }`}
                  >
                    {isPublished ? 'PUBLISHED' : 'DRAFT'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <BulkImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleBulkImport}
      />
    </div>
  );
}
