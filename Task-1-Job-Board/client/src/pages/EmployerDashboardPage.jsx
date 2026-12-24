import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Briefcase,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import CompanyBadge from '../components/CompanyBadge.jsx';
import JobFormDrawer from '../components/JobFormDrawer.jsx';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal.jsx';
import {
  APPLICATION_STATUSES,
  formatShortDate,
  getApplicationStatusStyle,
  getExperienceStyle,
  getJobTypeStyle,
  getWorkModeStyle,
} from '../utils/jobConstants.js';

const TABS = [
  { id: 'jobs', label: 'My Job Postings' },
  { id: 'applicants', label: 'Incoming Applicants' },
];

const INITIAL_STATS = {
  totalJobs: 0,
  totalApplicants: 0,
  shortlistedCount: 0,
  interviewCount: 0,
};

export default function EmployerDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('jobs');
  const [jobs, setJobs] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [applications, setApplications] = useState([]);

  const [loadingJobs, setLoadingJobs] = useState(true);
  const [loadingApps, setLoadingApps] = useState(true);
  const [feedback, setFeedback] = useState(null); // { tone: 'success' | 'error' | 'info', text }

  // Applicant filters
  const [filterJobId, setFilterJobId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [updatingAppId, setUpdatingAppId] = useState(null);

  // Drawer state (Create / Edit Job)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState('create');
  const [editingJob, setEditingJob] = useState(null);
  const [savingJob, setSavingJob] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingJob, setDeletingJob] = useState(false);

  const showFeedback = useCallback(
    (tone, text, toastOptions) => {
      setFeedback({ tone, text });
      if (tone === 'success') toast.success(text, toastOptions);
      else if (tone === 'error') toast.error(text, toastOptions);
      else toast.info(text, toastOptions);
    },
    [toast]
  );

  const loadEmployerJobs = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const data = await apiRequest('/api/employer/jobs');
      setJobs(data.jobs || []);
      setStats(data.stats || INITIAL_STATS);
    } catch (err) {
      showFeedback('error', err.message || 'Failed to load your job postings.');
    } finally {
      setLoadingJobs(false);
    }
  }, [showFeedback]);

  const loadApplications = useCallback(
    async (jobId = filterJobId, status = filterStatus) => {
      setLoadingApps(true);
      try {
        const params = new URLSearchParams();
        if (jobId) params.set('jobId', jobId);
        if (status) params.set('status', status);
        const qs = params.toString();
        const data = await apiRequest(
          qs ? `/api/employer/applications?${qs}` : '/api/employer/applications'
        );
        setApplications(data.applications || []);
      } catch (err) {
        showFeedback('error', err.message || 'Failed to load incoming applicants.');
      } finally {
        setLoadingApps(false);
      }
    },
    [filterJobId, filterStatus, showFeedback]
  );

  useEffect(() => {
    loadEmployerJobs();
  }, [loadEmployerJobs]);

  useEffect(() => {
    loadApplications(filterJobId, filterStatus);
  }, [filterJobId, filterStatus, loadApplications]);

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setEditingJob(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (job) => {
    setDrawerMode('edit');
    setEditingJob(job);
    setDrawerOpen(true);
  };

  const handleSaveJob = async (payload) => {
    setSavingJob(true);
    try {
      if (drawerMode === 'edit' && editingJob) {
        await apiRequest(`/api/jobs/${editingJob.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showFeedback('success', `Updated "${payload.title}" successfully.`);
      } else {
        await apiRequest('/api/jobs', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showFeedback('success', `Published "${payload.title}" to the job board.`);
      }
      setDrawerOpen(false);
      setEditingJob(null);
      await loadEmployerJobs();
      await loadApplications(filterJobId, filterStatus);
    } finally {
      setSavingJob(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingJob(true);
    try {
      await apiRequest(`/api/jobs/${deleteTarget.id}`, { method: 'DELETE' });
      const deletedTitle = deleteTarget.title;
      const nextJobFilter = filterJobId === deleteTarget.id ? '' : filterJobId;
      setDeleteTarget(null);
      if (nextJobFilter !== filterJobId) {
        setFilterJobId('');
      }
      showFeedback('success', `Deleted "${deletedTitle}" and its associated applications.`);
      await loadEmployerJobs();
      await loadApplications(nextJobFilter, filterStatus);
    } catch (err) {
      showFeedback('error', err.message || 'Could not delete job listing.');
    } finally {
      setDeletingJob(false);
    }
  };

  const handleInspectApplicants = (jobId) => {
    setFilterJobId(jobId);
    setActiveTab('applicants');
  };

  const handleStatusChange = async (applicationId, newStatus) => {
    setUpdatingAppId(applicationId);
    try {
      const data = await apiRequest(`/api/employer/applications/${applicationId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });

      if (data.stats) {
        setStats(data.stats);
      }

      setApplications((prev) => {
        const updatedList = prev.map((app) =>
          app.id === applicationId ? data.application : app
        );
        if (filterStatus) {
          return updatedList.filter((app) => app.status === filterStatus);
        }
        return updatedList;
      });

      const emailMode = data.emailNotification?.mode;
      const emailSuffix =
        emailMode === 'smtp'
          ? ' (Email sent via SMTP)'
          : emailMode === 'ethereal'
          ? ' (Ethereal test email sent)'
          : ' (Email logged to console)';

      showFeedback(
        'success',
        `Updated ${data.application?.candidate?.name || 'applicant'}'s status to ${newStatus}.${emailSuffix}`,
        {
          title: 'Status updated',
          duration: 5500,
          action: data.emailNotification?.previewUrl
            ? { label: 'Preview email', href: data.emailNotification.previewUrl }
            : undefined,
        }
      );
    } catch (err) {
      showFeedback('error', err.message || 'Could not update application status.');
    } finally {
      setUpdatingAppId(null);
    }
  };

  const statCards = [
    {
      label: 'Total Jobs Posted',
      value: stats.totalJobs,
      icon: Briefcase,
      accent: 'text-indigo-600 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-500/15',
    },
    {
      label: 'Total Applicants',
      value: stats.totalApplicants,
      icon: Users,
      accent: 'text-cyan-600 bg-cyan-50 dark:text-cyan-300 dark:bg-cyan-500/15',
    },
    {
      label: 'Shortlisted',
      value: stats.shortlistedCount,
      icon: Sparkles,
      accent: 'text-violet-600 bg-violet-50 dark:text-violet-300 dark:bg-violet-500/15',
    },
    {
      label: 'Interviews',
      value: stats.interviewCount,
      icon: CalendarCheck2,
      accent: 'text-emerald-600 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/15',
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 dark:bg-indigo-500/15">
              <Building2 className="h-3.5 w-3.5" />
              {user?.companyName || 'Employer Workspace'}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Employer Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage open roles, review incoming candidates, and move applicants through your pipeline.
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={openCreateDrawer}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Post a New Job
        </motion.button>
      </motion.div>

      {/* Summary Stat Cards */}
      <section className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <motion.p
                key={card.value}
                initial={{ opacity: 0.6, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white"
              >
                {loadingJobs ? '—' : card.value}
              </motion.p>
            </motion.div>
          );
        })}
      </section>

      {/* Inline Feedback Banner */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`mt-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              feedback.tone === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                : feedback.tone === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
                : 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300'
            }`}
          >
            <span className="flex items-center gap-2">
              {feedback.tone === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <Info className="h-4 w-4 shrink-0" />
              )}
              {feedback.text}
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
              className="cursor-pointer rounded-md p-1 opacity-70 transition hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Tab Switcher */}
      <div className="mt-8 border-b border-slate-200 dark:border-slate-800">
        <div className="flex gap-6 overflow-x-auto">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count = tab.id === 'jobs' ? stats.totalJobs : stats.totalApplicants;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex shrink-0 cursor-pointer items-center gap-2 pb-3.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    isActive
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {count}
                </span>
                {isActive && (
                  <motion.span
                    layoutId="employer-dashboard-tab-underline"
                    transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-indigo-600 dark:bg-indigo-400"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'jobs' ? (
          <motion.section
            key="jobs-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mt-6"
          >
            {loadingJobs ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70"
                  />
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/50">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Briefcase className="h-6 w-6" />
                </span>
                <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                  No job postings yet
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                  Publish your first role to start receiving applications from qualified candidates.
                </p>
                <button
                  type="button"
                  onClick={openCreateDrawer}
                  className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" />
                  Post a New Job
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => {
                  const applicantCount = job.applicantCount ?? job._count?.applications ?? 0;
                  return (
                    <article
                      key={job.id}
                      className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-slate-700"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <CompanyBadge company={job.company} size="md" />
                        <div className="min-w-0">
                          <Link
                            to={`/jobs/${job.id}`}
                            className="inline-flex items-center gap-1.5 text-base font-semibold text-slate-900 transition hover:text-indigo-600 dark:text-white dark:hover:text-indigo-300"
                          >
                            <span className="truncate">{job.title}</span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" />
                          </Link>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span>{job.company}</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {job.location}
                            </span>
                            <span className="font-medium text-emerald-700 dark:text-emerald-400">
                              {job.salaryRange}
                            </span>
                            <span>Posted {formatShortDate(job.createdAt)}</span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getWorkModeStyle(
                                job.workMode
                              )}`}
                            >
                              {job.workMode}
                            </span>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getJobTypeStyle(
                                job.jobType
                              )}`}
                            >
                              {job.jobType}
                            </span>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getExperienceStyle(
                                job.experienceLevel
                              )}`}
                            >
                              {job.experienceLevel}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => handleInspectApplicants(job.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
                        >
                          <Users className="h-3.5 w-3.5" />
                          {applicantCount} {applicantCount === 1 ? 'Applicant' : 'Applicants'}
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditDrawer(job)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(job)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </motion.section>
        ) : (
          <motion.section
            key="applicants-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mt-6"
          >
            {/* Filters Bar */}
            <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/75">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <select
                  value={filterJobId}
                  onChange={(e) => setFilterJobId(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="">All Job Postings</option>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title}
                    </option>
                  ))}
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="">All Statuses</option>
                  {APPLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              {(filterJobId || filterStatus) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterJobId('');
                    setFilterStatus('');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-400"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear Filters
                </button>
              )}
            </div>

            {loadingApps ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70"
                  />
                ))}
              </div>
            ) : applications.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/50">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-500 dark:bg-cyan-500/15 dark:text-cyan-300">
                  <Users className="h-6 w-6" />
                </span>
                <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                  No applicants found
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                  {filterJobId || filterStatus
                    ? 'No applications match the selected job or status filters.'
                    : 'Incoming candidate applications will appear here as soon as candidates apply.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {applications.map((app) => {
                  const isUpdating = updatingAppId === app.id;
                  const resumeHref = app.resumeUrl || app.candidate?.resumeUrl || '';
                  return (
                    <article
                      key={app.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                              {app.candidate?.name || 'Candidate'}
                            </h3>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getApplicationStatusStyle(
                                app.status
                              )}`}
                            >
                              {app.status}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Mail className="h-3.5 w-3.5" />
                              {app.candidate?.email}
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                              <Briefcase className="h-3.5 w-3.5 text-indigo-500" />
                              {app.job?.title || 'Job'}
                            </span>
                            <span>Applied {formatShortDate(app.createdAt)}</span>
                          </div>

                          {app.coverNote && (
                            <p className="mt-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                              {app.coverNote}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                          {resumeHref ? (
                            <a
                              href={resumeHref}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              View Resume
                              <ExternalLink className="h-3 w-3 opacity-60" />
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-200 px-3 py-2 text-xs text-slate-400 dark:border-slate-700">
                              <FileText className="h-3.5 w-3.5" />
                              No resume attached
                            </span>
                          )}

                          <div className="relative flex items-center">
                            {isUpdating && (
                              <Loader2 className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 animate-spin text-indigo-500" />
                            )}
                            <select
                              aria-label={`Update status for ${app.candidate?.name || 'applicant'}`}
                              value={app.status}
                              disabled={isUpdating}
                              onChange={(e) => handleStatusChange(app.id, e.target.value)}
                              className={`cursor-pointer rounded-xl border py-2 pr-3 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 ${
                                isUpdating ? 'pl-8' : 'pl-3'
                              } ${getApplicationStatusStyle(app.status)}`}
                            >
                              {APPLICATION_STATUSES.map((status) => (
                                <option
                                  key={status}
                                  value={status}
                                  className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                                >
                                  {status}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Create / Edit Job Slide-Over Drawer */}
      <JobFormDrawer
        isOpen={drawerOpen}
        mode={drawerMode}
        initialJob={editingJob}
        defaultCompany={user?.companyName || ''}
        submitting={savingJob}
        onClose={() => !savingJob && setDrawerOpen(false)}
        onSubmit={handleSaveJob}
      />

      {/* Delete Job Confirmation Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title || 'Job'}"?`}
        description="This action cannot be undone. All applications submitted for this job posting will also be permanently deleted."
        confirmLabel="Delete Job"
        loading={deletingJob}
        onCancel={() => !deletingJob && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </main>
  );
}
