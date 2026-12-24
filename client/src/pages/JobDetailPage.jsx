import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  Info,
  Loader2,
  MapPin,
  Send,
  Users,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import CompanyBadge from '../components/CompanyBadge.jsx';
import ApplyModal from '../components/ApplyModal.jsx';
import {
  formatPostedDate,
  getExperienceStyle,
  getJobTypeStyle,
  getWorkModeStyle,
} from '../utils/jobConstants.js';

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savePopKey, setSavePopKey] = useState(0);
  const [applyOpen, setApplyOpen] = useState(false);

  const [notice, setNotice] = useState(null); // { tone: 'info' | 'success' | 'error', text, showLogin?: boolean }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setError('');
    setNotice(null);

    apiRequest(`/api/jobs/${id}`)
      .then((data) => {
        if (!active) return;
        setJob(data.job);
        setIsSaved(Boolean(data.job?.isSaved));
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setError(err.message || 'Unable to load job details.');
        }
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user?.id]);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      toast.info('Sign in as a Candidate to bookmark jobs for later.', {
        title: 'Sign in required',
      });
      setNotice({
        tone: 'info',
        text: 'Sign in as a Candidate to bookmark jobs for later.',
        showLogin: true,
      });
      return;
    }

    if (user.role !== 'CANDIDATE') {
      toast.info('Switch to a Candidate account to bookmark listings.');
      setNotice({
        tone: 'info',
        text: 'Employer accounts cannot save jobs. Switch to a Candidate account to bookmark listings.',
      });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const data = await apiRequest(`/api/jobs/${job.id}/save`, { method: 'POST' });
      setIsSaved(Boolean(data.saved));
      setSavePopKey((prev) => prev + 1);
      toast.success(
        data.saved ? 'Job saved to your bookmarks.' : 'Job removed from your bookmarks.',
        { title: data.saved ? 'Bookmarked' : 'Bookmark removed' }
      );
      setNotice({
        tone: 'success',
        text: data.saved ? 'Job saved to your bookmarks.' : 'Job removed from your bookmarks.',
      });
    } catch (err) {
      const msg = err.message || 'Could not update bookmark.';
      toast.error(msg);
      setNotice({
        tone: 'error',
        text: msg,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleApplyClick = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (user.role !== 'CANDIDATE') {
      setNotice({
        tone: 'info',
        text: 'Only Candidate accounts can apply to jobs.',
      });
      return;
    }
    if (job?.hasApplied) {
      return;
    }
    setNotice(null);
    setApplyOpen(true);
  };

  const handleApplicationSuccess = (data) => {
    setJob((prev) => {
      if (!prev) return prev;
      const nextCount = (prev.applicantCount ?? prev._count?.applications ?? 0) + 1;
      return {
        ...prev,
        hasApplied: true,
        applicantCount: nextCount,
        _count: {
          ...(prev._count || {}),
          applications: nextCount,
        },
      };
    });

    const emailMode = data?.emailNotification?.mode;
    const emailLabel =
      emailMode === 'smtp'
        ? 'Confirmation email sent via SMTP.'
        : emailMode === 'ethereal'
        ? 'Test confirmation email sent via Ethereal.'
        : 'Confirmation email logged to server console.';

    toast.success(`Applied to ${job?.title}. ${emailLabel}`, {
      title: 'Application submitted',
      duration: 6000,
      action: data?.emailNotification?.previewUrl
        ? { label: 'Preview email', href: data.emailNotification.previewUrl }
        : undefined,
    });

    setNotice({
      tone: 'success',
      text: 'Application submitted! Track its live status from your Candidate Dashboard.',
    });
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="h-4 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex animate-pulse gap-4">
              <div className="h-14 w-14 rounded-2xl bg-slate-200 dark:bg-slate-800" />
              <div className="flex-1 space-y-2.5 py-1">
                <div className="h-6 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
            <div className="h-24 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-32 w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70" />
        </div>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-xl items-center px-4 py-12 text-center sm:px-6">
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-10 shadow-sm dark:border-slate-800 dark:bg-slate-900/70">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Job not found</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            This position may have been removed or the link is invalid.
          </p>
          <Link
            to="/jobs"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse all jobs
          </Link>
        </div>
      </main>
    );
  }

  if (error || !job) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {error || 'Unexpected error loading job.'}
        </div>
      </main>
    );
  }

  const applicantCount = job.applicantCount ?? job._count?.applications ?? 0;
  const isEmployer = user?.role === 'EMPLOYER';

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Jobs
      </Link>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Main Job Details */}
        <motion.article
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900/75"
        >
          {/* Header */}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <CompanyBadge company={job.company} size="lg" />
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  {job.title}
                </h1>
                <p className="mt-1 text-base font-medium text-slate-600 dark:text-slate-300">
                  {job.company}
                </p>
              </div>
            </div>
          </div>

          {/* Pills */}
          <div className="mt-5 flex flex-wrap gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${getWorkModeStyle(
                job.workMode
              )}`}
            >
              {job.workMode}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${getJobTypeStyle(
                job.jobType
              )}`}
            >
              {job.jobType}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${getExperienceStyle(
                job.experienceLevel
              )}`}
            >
              {job.experienceLevel}
            </span>
          </div>

          {/* Key Metadata */}
          <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div>
              <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5" />
                Location
              </p>
              <p className="mt-1 font-medium text-slate-900 dark:text-white">{job.location}</p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Wallet className="h-3.5 w-3.5" />
                Salary
              </p>
              <p className="mt-1 font-medium text-emerald-700 dark:text-emerald-400">
                {job.salaryRange}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Users className="h-3.5 w-3.5" />
                Applicants
              </p>
              <p className="mt-1 font-medium text-slate-900 dark:text-white">{applicantCount}</p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Calendar className="h-3.5 w-3.5" />
                Posted
              </p>
              <p className="mt-1 font-medium text-slate-900 dark:text-white">
                {formatPostedDate(job.createdAt).replace('Posted ', '')}
              </p>
            </div>
          </div>

          {/* Inline Notice */}
          <AnimatePresence>
            {notice && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
                  notice.tone === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                    : notice.tone === 'error'
                    ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
                    : 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300'
                }`}
              >
                <span className="flex items-center gap-2">
                  {notice.tone === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <Info className="h-4 w-4 shrink-0" />
                  )}
                  {notice.text}
                </span>
                {notice.showLogin && (
                  <Link
                    to="/login"
                    className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-indigo-500"
                  >
                    Sign In
                  </Link>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Description */}
          <section className="mt-8">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              About the Role
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {job.description}
            </p>
          </section>

          {/* Requirements Checklist */}
          {Array.isArray(job.requirements) && job.requirements.length > 0 && (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Requirements
              </h2>
              <ul className="mt-3 space-y-2.5">
                {job.requirements.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </motion.article>

        {/* Sidebar: Actions & Company Card */}
        <motion.aside
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08 }}
          className="space-y-5 lg:sticky lg:top-24 lg:self-start"
        >
          {/* Action Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleApplyClick}
              disabled={isEmployer || job.hasApplied}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-sm transition disabled:cursor-not-allowed ${
                job.hasApplied
                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50'
              }`}
            >
              {job.hasApplied ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Applied
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Apply Now
                </>
              )}
            </motion.button>

            <motion.button
              key={savePopKey}
              type="button"
              initial={savePopKey > 0 ? { scale: 0.9 } : false}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 450, damping: 18 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleToggleSave}
              disabled={saving || isEmployer}
              className={`mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                isSaved
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
              )}
              {isSaved ? 'Saved' : 'Save Job'}
            </motion.button>

            {isEmployer && (
              <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
                Employer accounts can browse listings but cannot apply or bookmark jobs.
              </p>
            )}
          </div>

          {/* Company Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75">
            <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Building2 className="h-3.5 w-3.5" />
              About the Company
            </h2>
            <div className="mt-4 flex items-center gap-3">
              <CompanyBadge company={job.company} size="sm" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {job.employer?.companyName || job.company}
                </p>
                {job.employer?.name && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Posted by {job.employer.name}
                  </p>
                )}
              </div>
            </div>
            {job.employer?.bio && (
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {job.employer.bio}
              </p>
            )}
          </div>
        </motion.aside>
      </div>

      {/* Application Modal (Phase 5) */}
      <ApplyModal
        isOpen={applyOpen}
        job={job}
        user={user}
        onClose={() => setApplyOpen(false)}
        onSuccess={handleApplicationSuccess}
      />
    </main>
  );
}
