import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowRight, Loader2, Ticket } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api.js';
import { QUICK_JOIN_CODES } from '../utils/quizConstants.js';

export default function JoinCodeBar({
  showQuickCodes = true,
  compact = false,
  className = '',
}) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  async function submitCode(rawValue) {
    const normalized = String(rawValue ?? code)
      .trim()
      .toUpperCase();

    if (!normalized) {
      setError('Enter a share code such as QZ-JS01.');
      setShakeKey((k) => k + 1);
      return;
    }

    setCode(normalized);
    setError('');
    setLoading(true);
    try {
      const data = await api.get(
        `/api/quizzes/code/${encodeURIComponent(normalized)}`
      );
      if (data?.quiz?.id) {
        navigate(`/quizzes/${data.quiz.id}`);
      } else {
        throw new Error(`No published quiz found with code "${normalized}".`);
      }
    } catch (err) {
      setError(err.message || `Quiz code "${normalized}" was not found.`);
      setShakeKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    submitCode(code);
  }

  return (
    <div className={className}>
      <motion.form
        key={shakeKey}
        onSubmit={handleSubmit}
        animate={shakeKey > 0 && error ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
        transition={{ duration: 0.32 }}
        className={`arcade-card-static flex flex-col gap-2 sm:flex-row ${
          compact ? 'rounded-xl p-1.5' : 'rounded-2xl p-2'
        }`}
      >
        <div className="relative flex flex-1 items-center">
          <Ticket className="pointer-events-none absolute left-3 h-4 w-4 text-[#FF5A36] dark:text-[#FFB800]" />
          <input
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              if (error) setError('');
            }}
            placeholder={compact ? 'Code: QZ-JS01' : 'Enter arcade code (QZ-JS01)'}
            aria-label="Quiz share code"
            autoCapitalize="characters"
            spellCheck={false}
            disabled={loading}
            className={`w-full rounded-xl bg-transparent pl-9 pr-3 font-mono text-sm font-bold uppercase tracking-wider text-[#18181B] outline-none placeholder:font-sans placeholder:font-medium placeholder:normal-case placeholder:tracking-normal placeholder:text-zinc-400 dark:text-white ${
              compact ? 'py-2' : 'py-2.5'
            }`}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className={`btn-arcade inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#FF5A36] font-display font-bold uppercase tracking-wide text-white disabled:cursor-not-allowed disabled:opacity-60 ${
            compact ? 'px-4 py-2 text-xs' : 'px-6 py-2.5 text-sm'
          }`}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Go...
            </>
          ) : (
            <>
              Join
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </motion.form>

      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FF5A36]/15 px-3 py-1.5 text-xs font-bold text-[#7A1D09] dark:border-[#FF5A36]/60 dark:text-[#FF967F]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </motion.p>
      )}

      {showQuickCodes && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold text-zinc-600 dark:text-zinc-400">
          <span className="uppercase tracking-wider">Try:</span>
          {QUICK_JOIN_CODES.map((quickCode) => (
            <button
              key={quickCode}
              type="button"
              disabled={loading}
              onClick={() => submitCode(quickCode)}
              className="keycap rounded-lg px-2.5 py-1 text-[11px] font-bold transition hover:-translate-y-0.5 hover:bg-[#FFB800]/25 disabled:opacity-60 dark:hover:bg-[#8B5CF6]/25"
            >
              {quickCode}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
