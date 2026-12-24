import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    stripe: 'bg-[#00C2A8]',
    iconBg: 'bg-[#00C2A8]/20 text-[#0B5B50] dark:text-[#4FF3DC]',
  },
  error: {
    icon: AlertCircle,
    stripe: 'bg-[#FF5A36]',
    iconBg: 'bg-[#FF5A36]/20 text-[#7A1D09] dark:text-[#FF8C73]',
  },
  info: {
    icon: Info,
    stripe: 'bg-[#8B5CF6]',
    iconBg: 'bg-[#8B5CF6]/20 text-[#3B1785] dark:text-[#C4B5FD]',
  },
};

export default function ToastContainer({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="no-print pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:bottom-6 sm:right-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
          const Icon = style.icon;
          return (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, x: 48, scale: 0.92 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 48, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              role={item.type === 'error' ? 'alert' : 'status'}
              className="arcade-card-static pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-2xl p-3.5"
            >
              <span className={`absolute inset-y-0 left-0 w-1.5 ${style.stripe}`} />
              <span
                className={`ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#18181B]/20 ${style.iconBg}`}
              >
                <Icon className="h-4 w-4" />
              </span>

              <div className="min-w-0 flex-1 pr-1 pt-0.5">
                {item.title && (
                  <p className="font-display text-sm font-bold text-[#18181B] dark:text-white">
                    {item.title}
                  </p>
                )}
                <p className="text-sm font-semibold leading-snug text-[#18181B] dark:text-zinc-100">
                  {item.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onDismiss(item.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-zinc-500 transition hover:bg-zinc-100 hover:text-[#18181B] dark:hover:bg-[#231B38] dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
