import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { EXPERIENCE_LEVELS, JOB_TYPES, WORK_MODES } from '../utils/jobConstants.js';

function createInitialForm(job, defaultCompany) {
  if (job) {
    return {
      title: job.title || '',
      company: job.company || defaultCompany || '',
      location: job.location || '',
      workMode: job.workMode || 'Remote',
      jobType: job.jobType || 'Full-time',
      experienceLevel: job.experienceLevel || 'Mid-level',
      salaryRange: job.salaryRange || '',
      description: job.description || '',
      requirementsText: Array.isArray(job.requirements) ? job.requirements.join('\n') : '',
    };
  }
  return {
    title: '',
    company: defaultCompany || '',
    location: '',
    workMode: 'Remote',
    jobType: 'Full-time',
    experienceLevel: 'Mid-level',
    salaryRange: '',
    description: '',
    requirementsText: '',
  };
}

export default function JobFormDrawer({
  isOpen,
  mode = 'create',
  initialJob = null,
  defaultCompany = '',
  submitting = false,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() => createInitialForm(initialJob, defaultCompany));
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(createInitialForm(initialJob, defaultCompany));
      setError('');
    }
  }, [isOpen, initialJob, defaultCompany]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, submitting, onClose]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.title.trim() || !form.company.trim() || !form.location.trim() || !form.salaryRange.trim() || !form.description.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    const requirements = form.requirementsText
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    try {
      await onSubmit({
        title: form.title.trim(),
        company: form.company.trim(),
        location: form.location.trim(),
        workMode: form.workMode,
        jobType: form.jobType,
        experienceLevel: form.experienceLevel,
        salaryRange: form.salaryRange.trim(),
        description: form.description.trim(),
        requirements,
      });
    } catch (err) {
      setError(err.message || 'Could not save job listing.');
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => !submitting && onClose()}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          {/* Slide-over Panel */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-drawer-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <h2
                  id="job-drawer-title"
                  className="text-lg font-semibold text-slate-900 dark:text-white"
                >
                  {mode === 'edit' ? 'Edit Job Posting' : 'Post a New Job'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {mode === 'edit'
                    ? 'Update role details and save immediately.'
                    : 'Publish a new role directly to the public job board.'}
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                aria-label="Close drawer"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={handleChange('title')}
                    placeholder="e.g. Full-Stack Engineer"
                    className={inputClass}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Company *
                    </label>
                    <input
                      type="text"
                      value={form.company}
                      onChange={handleChange('company')}
                      placeholder="Northstar Labs"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Location *
                    </label>
                    <input
                      type="text"
                      value={form.location}
                      onChange={handleChange('location')}
                      placeholder="e.g. San Francisco, CA"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Work Mode *
                    </label>
                    <select
                      value={form.workMode}
                      onChange={handleChange('workMode')}
                      className={inputClass}
                    >
                      {WORK_MODES.map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Job Type *
                    </label>
                    <select
                      value={form.jobType}
                      onChange={handleChange('jobType')}
                      className={inputClass}
                    >
                      {JOB_TYPES.map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Experience *
                    </label>
                    <select
                      value={form.experienceLevel}
                      onChange={handleChange('experienceLevel')}
                      className={inputClass}
                    >
                      {EXPERIENCE_LEVELS.map((val) => (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Salary Range *
                  </label>
                  <input
                    type="text"
                    value={form.salaryRange}
                    onChange={handleChange('salaryRange')}
                    placeholder="e.g. $120,000 - $150,000"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Description *
                  </label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={handleChange('description')}
                    placeholder="Summarize the role, team, and day-to-day responsibilities..."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Requirements <span className="text-slate-400">(one per line)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={form.requirementsText}
                    onChange={handleChange('requirementsText')}
                    placeholder={
                      '3+ years of React and Node.js\nExperience with PostgreSQL and REST APIs\nStrong communication skills'
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/60">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={onClose}
                  className="cursor-pointer rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={submitting}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === 'edit' ? 'Save Changes' : 'Publish Job'}
                </motion.button>
              </div>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
