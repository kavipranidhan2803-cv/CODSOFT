import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, FileJson, Sparkles, X } from 'lucide-react';

const SAMPLE_QUESTIONS = [
  {
    text: 'Which HTTP status code indicates a resource was successfully created?',
    options: ['200 OK', '201 Created', '204 No Content', '304 Not Modified'],
    correctIndex: 1,
    points: 10,
    explanation: 'POST requests that create a new resource typically respond with 201 Created.',
  },
  {
    text: 'Which CSS property enables flexible row or column layout with alignment controls?',
    options: ['display: block', 'display: flex', 'position: sticky', 'float: left'],
    correctIndex: 1,
    points: 10,
    explanation: 'Flexbox (`display: flex`) arranges child items along a main and cross axis.',
  },
];

function validateImportedQuestions(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return { valid: false, error: `Invalid JSON syntax: ${err.message}` };
  }

  if (!Array.isArray(parsed) || parsed.length === 0) {
    return {
      valid: false,
      error: 'Expected a non-empty JSON array of question objects.',
    };
  }

  const normalized = [];
  for (let i = 0; i < parsed.length; i += 1) {
    const item = parsed[i];
    const label = `Item ${i + 1}`;
    if (!item || typeof item !== 'object') {
      return { valid: false, error: `${label} must be a JSON object.` };
    }
    const text = typeof item.text === 'string' ? item.text.trim() : '';
    if (text.length < 3) {
      return { valid: false, error: `${label}: "text" must be at least 3 characters.` };
    }
    if (!Array.isArray(item.options) || item.options.length !== 4) {
      return { valid: false, error: `${label}: "options" must be an array of 4 strings.` };
    }
    const options = item.options.map((opt) =>
      typeof opt === 'string' ? opt.trim() : ''
    );
    if (options.some((opt) => !opt)) {
      return { valid: false, error: `${label}: all 4 options must be non-empty strings.` };
    }
    const correctIndex = Number(item.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
      return {
        valid: false,
        error: `${label}: "correctIndex" must be an integer between 0 and 3.`,
      };
    }
    const points = item.points === undefined ? 10 : Number(item.points);
    if (!Number.isInteger(points) || points < 1) {
      return {
        valid: false,
        error: `${label}: "points" must be a whole number >= 1.`,
      };
    }
    const explanation =
      typeof item.explanation === 'string' ? item.explanation.trim() : '';

    normalized.push({ text, options, correctIndex, points, explanation });
  }

  return { valid: true, questions: normalized };
}

export default function BulkImportModal({ open, onClose, onImport }) {
  const [jsonText, setJsonText] = useState('');
  const [mode, setMode] = useState('append');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  function handleLoadSample() {
    setJsonText(JSON.stringify(SAMPLE_QUESTIONS, null, 2));
    setError('');
  }

  function handleImport() {
    if (!jsonText.trim()) {
      setError('Paste a JSON array of questions or click "Load Sample JSON".');
      return;
    }
    const result = validateImportedQuestions(jsonText);
    if (!result.valid) {
      setError(result.error);
      return;
    }
    onImport(result.questions, mode);
    setJsonText('');
    setError('');
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-import-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0D0A16]/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="arcade-card-static relative z-10 w-full max-w-2xl rounded-3xl p-6"
          >
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#18181B]/10 pb-4 dark:border-[#32284D]">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#8B5CF6] text-white">
                  <FileJson className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="bulk-import-title"
                    className="font-display text-lg font-bold text-[#18181B] dark:text-white"
                  >
                    Bulk Import Questions (JSON)
                  </h2>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Paste an array with 4 options, <code>correctIndex</code> (0–3), <code>points</code>, and optional <code>explanation</code>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-[#18181B] dark:hover:bg-[#231B38] dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-xl border-2 border-[#18181B] bg-[#FFF7E8] p-1 font-mono text-xs font-bold dark:border-[#32284D] dark:bg-[#0D0A16]">
                <button
                  type="button"
                  onClick={() => setMode('append')}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    mode === 'append'
                      ? 'bg-[#18181B] text-white dark:bg-[#8B5CF6]'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  Append
                </button>
                <button
                  type="button"
                  onClick={() => setMode('replace')}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    mode === 'replace'
                      ? 'bg-[#18181B] text-white dark:bg-[#8B5CF6]'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  Replace All
                </button>
              </div>

              <button
                type="button"
                onClick={handleLoadSample}
                className="btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-xl bg-[#FFB800]/25 px-3 py-1.5 text-xs font-bold text-[#18181B] dark:text-[#FFD45C]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Load Sample JSON
              </button>
            </div>

            <textarea
              rows={10}
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                if (error) setError('');
              }}
              spellCheck={false}
              placeholder='[{"text": "Question?", "options": ["A", "B", "C", "D"], "correctIndex": 0, "points": 10, "explanation": "..."}]'
              className="mt-3 w-full rounded-2xl border-2 border-[#18181B] bg-[#FFFDF7] p-3.5 font-mono text-xs leading-relaxed text-[#18181B] outline-none focus:border-[#8B5CF6] dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-zinc-100"
            />

            {error && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border-2 border-[#18181B] bg-[#FF5A36]/15 px-3.5 py-2.5 text-xs font-bold text-[#7A1D09] dark:text-[#FF967F]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="btn-arcade btn-arcade-outline rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImport}
                className="btn-arcade inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-5 py-2 font-display text-sm font-bold text-white"
              >
                <FileJson className="h-4 w-4" />
                {mode === 'replace' ? 'Replace Questions' : 'Append Questions'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
