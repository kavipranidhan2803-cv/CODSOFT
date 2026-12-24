import { Reorder, useDragControls } from 'framer-motion';
import {
  CheckCircle2,
  Copy,
  GripVertical,
  MessageSquareText,
  Trash2,
} from 'lucide-react';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const POINT_PRESETS = [5, 10, 20];

export default function QuestionEditorCard({
  question,
  index,
  canDelete,
  onChange,
  onDuplicate,
  onDelete,
  error,
}) {
  const dragControls = useDragControls();

  function updateField(field, value) {
    onChange(question.clientId, { ...question, [field]: value });
  }

  function updateOption(optIndex, value) {
    const nextOptions = [...question.options];
    nextOptions[optIndex] = value;
    updateField('options', nextOptions);
  }

  return (
    <Reorder.Item
      value={question}
      id={question.clientId}
      dragListener={false}
      dragControls={dragControls}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.18 }}
      className={`arcade-card-static rounded-2xl p-5 ${
        error ? '!border-[#FF5A36]' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#18181B]/10 pb-3.5 dark:border-[#32284D]">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onPointerDown={(e) => dragControls.start(e)}
            aria-label={`Drag to reorder question ${index + 1}`}
            title="Drag to reorder"
            className="flex h-8 w-8 cursor-grab touch-none items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#FFF7E8] text-[#18181B] transition hover:bg-[#FFB800]/30 active:cursor-grabbing dark:border-[#463A6A] dark:bg-[#0D0A16] dark:text-zinc-300"
          >
            <GripVertical className="h-4 w-4" />
          </button>

          <span className="inline-flex h-7 items-center rounded-lg border-2 border-[#18181B] bg-[#8B5CF6] px-2.5 font-mono text-xs font-bold text-white">
            Q{index + 1}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-[#FFF7E8] p-0.5 dark:border-[#32284D] dark:bg-[#0D0A16]">
            <span className="px-1.5 font-mono text-[10px] font-bold uppercase text-zinc-500">
              Pts
            </span>
            {POINT_PRESETS.map((pt) => {
              const active = Number(question.points) === pt;
              return (
                <button
                  key={pt}
                  type="button"
                  onClick={() => updateField('points', pt)}
                  className={`rounded-lg px-2 py-1 font-mono text-xs font-bold tabular-nums transition ${
                    active
                      ? 'bg-[#18181B] text-[#FFB800] dark:bg-[#FFB800] dark:text-[#18181B]'
                      : 'text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-300 dark:hover:bg-[#231B38]'
                  }`}
                >
                  {pt}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onDuplicate(question.clientId)}
            title="Duplicate question"
            aria-label={`Duplicate question ${index + 1}`}
            className="btn-arcade btn-arcade-outline inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#18181B] dark:bg-[#231B38] dark:text-white"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(question.clientId)}
            disabled={!canDelete}
            title={
              canDelete
                ? 'Delete question'
                : 'A quiz must contain at least 1 question'
            }
            aria-label={`Delete question ${index + 1}`}
            className="btn-arcade btn-arcade-outline inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#FF5A36] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-[#231B38]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-4">
        <label
          htmlFor={`q-text-${question.clientId}`}
          className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
        >
          Question Prompt
        </label>
        <textarea
          id={`q-text-${question.clientId}`}
          rows={2}
          value={question.text}
          onChange={(e) => updateField('text', e.target.value)}
          placeholder="Type your question here..."
          className="w-full resize-none rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] px-3.5 py-2.5 text-sm font-medium text-[#18181B] outline-none focus:border-[#8B5CF6] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
        />
      </div>

      <div className="mt-4">
        <span className="mb-2 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Options (click keycap to mark correct)
        </span>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {OPTION_LETTERS.map((letter, optIndex) => {
            const isCorrect = Number(question.correctIndex) === optIndex;
            return (
              <div
                key={letter}
                className={`flex items-center gap-2 rounded-xl border-2 p-1.5 transition ${
                  isCorrect
                    ? 'border-[#18181B] bg-[#00C2A8]/20 dark:border-[#00C2A8]'
                    : 'border-[#18181B]/25 bg-[#FFF7E8]/60 dark:border-[#32284D] dark:bg-[#0D0A16]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => updateField('correctIndex', optIndex)}
                  title={isCorrect ? 'Correct answer' : `Mark option ${letter} as correct`}
                  aria-label={`Mark option ${letter} as correct`}
                  aria-pressed={isCorrect}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] font-mono text-xs font-bold transition ${
                    isCorrect
                      ? 'bg-[#00C2A8] text-[#0D0A16]'
                      : 'bg-white text-[#18181B] hover:bg-[#00C2A8]/30 dark:border-[#463A6A] dark:bg-[#231B38] dark:text-zinc-200'
                  }`}
                >
                  {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : letter}
                </button>

                <input
                  type="text"
                  value={question.options[optIndex] ?? ''}
                  onChange={(e) => updateOption(optIndex, e.target.value)}
                  placeholder={`Option ${letter}`}
                  aria-label={`Option ${letter} for question ${index + 1}`}
                  className="w-full bg-transparent pr-2 text-sm font-medium text-[#18181B] outline-none placeholder:text-zinc-400 dark:text-white"
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4">
        <label
          htmlFor={`q-exp-${question.clientId}`}
          className="mb-1.5 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
        >
          <MessageSquareText className="h-3.5 w-3.5 text-[#8B5CF6]" />
          Explanation (optional)
        </label>
        <input
          id={`q-exp-${question.clientId}`}
          type="text"
          value={question.explanation ?? ''}
          onChange={(e) => updateField('explanation', e.target.value)}
          placeholder="Explain why this answer is right..."
          className="w-full rounded-xl border-2 border-[#18181B]/25 bg-[#FFFDF7] px-3.5 py-2 text-sm font-medium text-[#18181B] outline-none focus:border-[#8B5CF6] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
        />
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs font-bold text-[#FF5A36]">
          {error}
        </p>
      )}
    </Reorder.Item>
  );
}
