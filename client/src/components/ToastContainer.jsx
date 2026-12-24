import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, ExternalLink, Info, X } from 'lucide-react';

const VARIANT_STYLES = {
  success: {
    container:
      'border-emerald-200 bg-white/95 text-slate-900 shadow-emerald-500/10 dark:border-emerald-500/35 dark:bg-slate-900/95 dark:text-white',
    iconWrap: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    accentBar: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  error: {
    container:
      'border-rose-200 bg-white/95 text-slate-900 shadow-rose-500/10 dark:border-rose-500/35 dark:bg-slate-900/95 dark:text-white',
    iconWrap: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    accentBar: 'bg-rose-500',
    Icon: AlertCircle,
  },
  info: {
    container:
      'border-indigo-200 bg-white/95 text-slate-900 shadow-indigo-500/10 dark:border-indigo-500/35 dark:bg-slate-900/95 dark:text-white',
    iconWrap: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    accentBar: 'bg-indigo-500',
    Icon: Info,
  },
};

export default function ToastContainer({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col gap-2.5 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-full sm:max-w-sm"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => {
          const style = VARIANT_STYLES[item.type] || VARIANT_STYLES.info;
          const Icon = style.Icon;

          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, x: 32, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 32, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              role={item.type === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto relative overflow-hidden rounded-2xl border p-3.5 shadow-xl backdrop-blur-md ${style.container}`}
            >
              <span className={`absolute bottom-0 left-0 top-0 w-1 ${style.accentBar}`} />

              <div className="flex items-start gap-3 pl-1.5">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.iconWrap}`}
                >
                  <Icon className="h-4 w-4" />
                </span>

                <div className="min-w-0 flex-1">
                  {item.title && (
                    <p className="text-xs font-semibold tracking-tight text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                  )}
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.message}
                  </p>
                  {item.action?.href && (
                    <a
                      href={item.action.href}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      {item.action.label || 'Open link'}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
