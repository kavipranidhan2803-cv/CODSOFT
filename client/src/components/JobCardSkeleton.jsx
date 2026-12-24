import { motion } from 'framer-motion';

export default function JobCardSkeleton({ index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900/70"
    >
      <div className="flex items-start gap-3.5 animate-pulse">
        <div className="h-12 w-12 shrink-0 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="flex-1 space-y-2 py-0.5">
          <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>

      <div className="mt-4 flex gap-3 animate-pulse">
        <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
      </div>

      <div className="mt-4 flex gap-2 animate-pulse">
        <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
        <div className="h-5 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
        <div className="h-5 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>

      <div className="mt-5 flex justify-between border-t border-slate-100 pt-3.5 animate-pulse dark:border-slate-800">
        <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
      </div>
    </motion.div>
  );
}
