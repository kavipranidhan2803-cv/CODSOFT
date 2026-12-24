import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Bookmark, Loader2, MapPin, Users, Wallet } from 'lucide-react';
import CompanyBadge from './CompanyBadge.jsx';
import {
  formatPostedDate,
  getExperienceStyle,
  getJobTypeStyle,
  getWorkModeStyle,
} from '../utils/jobConstants.js';

export default function JobCard({ job, index = 0, onToggleSave, savingJob = false }) {
  const applicantCount = job.applicantCount ?? job._count?.applications ?? 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.3), ease: 'easeOut' }}
      whileHover={{ y: -4 }}
      className="group relative flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:border-indigo-400/70 hover:shadow-lg hover:shadow-indigo-500/10 dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-indigo-500/60 dark:hover:shadow-indigo-500/10"
    >
      <Link to={`/jobs/${job.id}`} className="flex h-full flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3.5">
            <CompanyBadge company={job.company} size="md" />
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-slate-900 transition-colors group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-300">
                {job.title}
              </h3>
              <p className="mt-0.5 truncate text-sm font-medium text-slate-600 dark:text-slate-400">
                {job.company}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {onToggleSave ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                disabled={savingJob}
                aria-label={job.isSaved ? 'Remove bookmark' : 'Save job'}
                title={job.isSaved ? 'Remove from saved jobs' : 'Save job'}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onToggleSave(job.id);
                }}
                className={`relative z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition disabled:opacity-50 ${
                  job.isSaved
                    ? 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25'
                    : 'bg-slate-100 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {savingJob ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Bookmark className={`h-4 w-4 ${job.isSaved ? 'fill-current' : ''}`} />
                )}
              </motion.button>
            ) : (
              job.isSaved && (
                <span
                  title="Saved"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  <Bookmark className="h-3.5 w-3.5 fill-current" />
                </span>
              )
            )}
            <span className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition group-hover:bg-indigo-50 group-hover:text-indigo-600 dark:group-hover:bg-indigo-500/15 dark:group-hover:text-indigo-300">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
        </div>

        {/* Meta Row */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            {job.location}
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
            <Wallet className="h-3.5 w-3.5 text-emerald-500" />
            {job.salaryRange}
          </span>
        </div>

        {/* Badges */}
        <div className="mt-4 flex flex-wrap gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getWorkModeStyle(
              job.workMode
            )}`}
          >
            {job.workMode}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getJobTypeStyle(
              job.jobType
            )}`}
          >
            {job.jobType}
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getExperienceStyle(
              job.experienceLevel
            )}`}
          >
            {job.experienceLevel}
          </span>
        </div>

        {/* Footer */}
        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-slate-400" />
              {applicantCount} {applicantCount === 1 ? 'applicant' : 'applicants'}
            </span>
            <span>{formatPostedDate(job.createdAt)}</span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
