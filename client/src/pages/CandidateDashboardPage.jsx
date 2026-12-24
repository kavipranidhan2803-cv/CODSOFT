import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  Briefcase,
  CalendarCheck2,
  CheckCircle2,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  MapPin,
  Save,
  Send,
  Sparkles,
  UploadCloud,
  UserCheck,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import CompanyBadge from '../components/CompanyBadge.jsx';
import JobCard from '../components/JobCard.jsx';
import {
  formatShortDate,
  getApplicationStatusStyle,
  getJobTypeStyle,
  getWorkModeStyle,
} from '../utils/jobConstants.js';

const TABS = [
  { id: 'applications', label: 'My Applications' },
  { id: 'saved', label: 'Saved Jobs' },
  { id: 'profile', label: 'Profile Settings' },
];

const INITIAL_STATS = {
  total: 0,
  shortlisted: 0,
  interviews: 0,
  saved: 0,
};

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = ['.pdf', '.doc', '.docx'];

export default function CandidateDashboardPage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const resumeInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('applications');
  const [applications, setApplications] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);

  const [loadingApps, setLoadingApps] = useState(true);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [savingJobId, setSavingJobId] = useState(null);
  const [feedback, setFeedback] = useState(null); // { tone: 'success' | 'error' | 'info', text }

  // Profile form state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileBio, setProfileBio] = useState(user?.bio || '');
  const [resumeFile, setResumeFile] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setProfileName(user?.name || '');
    setProfileBio(user?.bio || '');
  }, [user?.name, user?.bio]);

  const showFeedback = useCallback(
    (tone, text, toastOptions) => {
      setFeedback({ tone, text });
      if (tone === 'success') toast.success(text, toastOptions);
      else if (tone === 'error') toast.error(text, toastOptions);
      else toast.info(text, toastOptions);
    },
    [toast]
  );

  const loadApplications = useCallback(async () => {
    setLoadingApps(true);
    try {
      const data = await apiRequest('/api/candidate/applications');
      setApplications(data.applications || []);
      setStats(data.stats || INITIAL_STATS);
    } catch (err) {
      showFeedback('error', err.message || 'Failed to load your applications.');
    } finally {
      setLoadingApps(false);
    }
  }, [showFeedback]);

  const loadSavedJobs = useCallback(async () => {
    setLoadingSaved(true);
    try {
      const data = await apiRequest('/api/candidate/saved-jobs');
      setSavedJobs(data.jobs || []);
      setStats((prev) => ({ ...prev, saved: (data.jobs || []).length }));
    } catch (err) {
      showFeedback('error', err.message || 'Failed to load your saved jobs.');
    } finally {
      setLoadingSaved(false);
    }
  }, [showFeedback]);

  useEffect(() => {
    loadApplications();
    loadSavedJobs();
  }, [loadApplications, loadSavedJobs]);

  const handleToggleSavedJob = async (jobId) => {
    setSavingJobId(jobId);
    try {
      const data = await apiRequest(`/api/jobs/${jobId}/save`, { method: 'POST' });
      if (!data.saved) {
        setSavedJobs((prev) => {
          const next = prev.filter((job) => job.id !== jobId);
          setStats((s) => ({ ...s, saved: next.length }));
          return next;
        });
        showFeedback('info', 'Removed job from your saved bookmarks.');
      }
    } catch (err) {
      showFeedback('error', err.message || 'Could not update bookmark.');
    } finally {
      setSavingJobId(null);
    }
  };

  const handlePickProfileResume = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!ALLOWED_EXTS.some((ext) => lower.endsWith(ext))) {
      showFeedback('error', 'Only PDF, DOC, and DOCX resume files are allowed.');
      setResumeFile(null);
      return;
    }
    if (file.size > MAX_BYTES) {
      showFeedback('error', 'Resume file must be 5 MB or smaller.');
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    if (profileName.trim().length < 2) {
      showFeedback('error', 'Name must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      let data;
      if (resumeFile) {
        const formData = new FormData();
        formData.append('name', profileName.trim());
        formData.append('bio', profileBio.trim());
        formData.append('resume', resumeFile);
        data = await apiRequest('/api/candidate/profile', {
          method: 'PATCH',
          body: formData,
        });
      } else {
        data = await apiRequest('/api/candidate/profile', {
          method: 'PATCH',
          body: JSON.stringify({
            name: profileName.trim(),
            bio: profileBio.trim(),
          }),
        });
      }

      if (data?.user) {
        updateUser(data.user);
      }
      setResumeFile(null);
      if (resumeInputRef.current) resumeInputRef.current.value = '';
      showFeedback('success', 'Profile saved successfully.');
    } catch (err) {
      showFeedback('error', err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const statCards = [
    {
      label: 'Applications',
      value: stats.total,
      icon: Send,
      accent: 'text-indigo-600 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-500/15',
    },
    {
      label: 'Shortlisted',
      value: stats.shortlisted,
      icon: Sparkles,
      accent: 'text-violet-600 bg-violet-50 dark:text-violet-300 dark:bg-violet-500/15',
    },
    {
      label: 'Interviews',
      value: stats.interviews,
      icon: CalendarCheck2,
      accent: 'text-emerald-600 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/15',
    },
    {
      label: 'Saved Jobs',
      value: stats.saved,
      icon: Bookmark,
      accent: 'text-cyan-600 bg-cyan-50 dark:text-cyan-300 dark:bg-cyan-500/15',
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
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-medium text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300">
            <UserCheck className="h-3.5 w-3.5" />
            Candidate Workspace
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Welcome back, {user?.name?.split(' ')[0] || 'Candidate'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track your active applications, manage saved roles, and keep your default resume up to date.
          </p>
        </div>

        <Link
          to="/jobs"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
        >
          <Briefcase className="h-4 w-4" />
          Browse Jobs
        </Link>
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
                className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white"
              >
                {loadingApps && card.label !== 'Saved Jobs' ? '—' : card.value}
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
            const count =
              tab.id === 'applications'
                ? stats.total
                : tab.id === 'saved'
                ? stats.saved
                : null;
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
                {count !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      isActive
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
                {isActive && (
                  <motion.span
                    layoutId="candidate-dashboard-tab-underline"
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
        {activeTab === 'applications' && (
          <motion.section
            key="applications-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mt-6"
          >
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
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Send className="h-6 w-6" />
                </span>
                <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                  No applications yet
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                  Explore open tech positions and submit your first application to track progress here.
                </p>
                <Link
                  to="/jobs"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  <Briefcase className="h-4 w-4" />
                  Explore Jobs
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {applications.map((app) => (
                  <article
                    key={app.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <CompanyBadge company={app.job?.company || 'Company'} size="md" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/jobs/${app.jobId}`}
                              className="text-base font-semibold text-slate-900 transition hover:text-indigo-600 dark:text-white dark:hover:text-indigo-300"
                            >
                              {app.job?.title || 'Job Listing'}
                            </Link>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getApplicationStatusStyle(
                                app.status
                              )}`}
                            >
                              {app.status}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span>{app.job?.company}</span>
                            {app.job?.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {app.job.location}
                              </span>
                            )}
                            <span>Applied {formatShortDate(app.createdAt)}</span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {app.job?.workMode && (
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getWorkModeStyle(
                                  app.job.workMode
                                )}`}
                              >
                                {app.job.workMode}
                              </span>
                            )}
                            {app.job?.jobType && (
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getJobTypeStyle(
                                  app.job.jobType
                                )}`}
                              >
                                {app.job.jobType}
                              </span>
                            )}
                          </div>
                          {app.coverNote && (
                            <p className="mt-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                              {app.coverNote}
                            </p>
                          )}
                        </div>
                      </div>

                      {app.resumeUrl && (
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          View Resume
                          <ExternalLink className="h-3 w-3 opacity-60" />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </motion.section>
        )}

        {activeTab === 'saved' && (
          <motion.section
            key="saved-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mt-6"
          >
            {loadingSaved ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70"
                  />
                ))}
              </div>
            ) : savedJobs.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/50">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-500 dark:bg-cyan-500/15 dark:text-cyan-300">
                  <Bookmark className="h-6 w-6" />
                </span>
                <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                  No saved jobs yet
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                  Bookmark interesting roles while browsing so you can revisit and apply anytime.
                </p>
                <Link
                  to="/jobs"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  <Briefcase className="h-4 w-4" />
                  Browse Jobs
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {savedJobs.map((job, idx) => (
                  <JobCard
                    key={job.id}
                    job={{ ...job, isSaved: true }}
                    index={idx}
                    onToggleSave={handleToggleSavedJob}
                    savingJob={savingJobId === job.id}
                  />
                ))}
              </div>
            )}
          </motion.section>
        )}

        {activeTab === 'profile' && (
          <motion.section
            key="profile-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="mt-6"
          >
            <form
              onSubmit={handleSaveProfile}
              className="max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900/75"
            >
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                  Candidate Profile &amp; Default Resume
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Changes sync immediately with the navigation bar and future applications.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Email Address
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-bio"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Short Bio
                </label>
                <textarea
                  id="profile-bio"
                  rows={4}
                  maxLength={1000}
                  value={profileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  placeholder="Briefly summarize your experience, stack, and career goals..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Default Resume (PDF, DOC, DOCX · Max 5 MB)
                </label>

                {user?.resumeUrl && (
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4.5 w-4.5 shrink-0 text-indigo-500" />
                      <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                        {user.resumeUrl}
                      </span>
                    </div>
                    <a
                      href={user.resumeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      View
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}

                <div
                  onClick={() => resumeInputRef.current?.click()}
                  className="flex cursor-pointer items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm transition hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-950/60 dark:hover:border-indigo-500/60"
                >
                  <input
                    ref={resumeInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handlePickProfileResume}
                    className="hidden"
                  />
                  <UploadCloud className="h-5 w-5 text-indigo-500" />
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {resumeFile
                      ? `Selected: ${resumeFile.name} (click to change)`
                      : user?.resumeUrl
                      ? 'Click to upload a replacement resume'
                      : 'Click to upload your default resume'}
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={savingProfile}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingProfile ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save Profile
                </motion.button>
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
