export default function QuizCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="arcade-card-static flex h-full animate-pulse flex-col overflow-hidden rounded-2xl"
    >
      <div className="h-2.5 w-full border-b-2 border-[#18181B] bg-zinc-200 dark:border-[#32284D] dark:bg-[#231B38]" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="h-6 w-24 rounded-lg bg-zinc-200 dark:bg-[#231B38]" />
          <div className="h-6 w-20 rounded-lg bg-zinc-200 dark:bg-[#231B38]" />
        </div>

        <div className="mt-4 space-y-2">
          <div className="h-5 w-3/4 rounded bg-zinc-200 dark:bg-[#231B38]" />
          <div className="h-3.5 w-full rounded bg-zinc-200/80 dark:bg-[#231B38]/80" />
          <div className="h-3.5 w-5/6 rounded bg-zinc-200/80 dark:bg-[#231B38]/80" />
        </div>

        <div className="mt-5 flex gap-2">
          <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-[#231B38]" />
          <div className="h-5 w-16 rounded-full bg-zinc-200 dark:bg-[#231B38]" />
        </div>

        <div className="mt-4 h-10 rounded-xl bg-zinc-100 dark:bg-[#120E1E]" />

        <div className="mt-4 flex items-center justify-between border-t-2 border-[#18181B]/10 pt-3.5 dark:border-[#32284D]">
          <div className="h-4 w-24 rounded bg-zinc-200 dark:bg-[#231B38]" />
          <div className="h-4 w-16 rounded bg-zinc-200 dark:bg-[#231B38]" />
        </div>
      </div>
    </div>
  );
}
