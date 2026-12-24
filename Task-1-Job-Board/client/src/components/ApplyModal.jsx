import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  Send,
  UploadCloud,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = ['.pdf', '.doc', '.docx'];
const ALLOWED_MIMES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

function validateResumeFile(file) {
  if (!file) return 'Please select a file.';
  const lowerName = (file.name || '').toLowerCase();
  const hasValidExt = ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext));
  const hasValidMime = !file.type || ALLOWED_MIMES.includes(file.type);
  if (!hasValidExt || !hasValidMime) {
    return 'Only PDF, DOC, and DOCX files are allowed.';
  }
  if (file.size > MAX_BYTES) {
    return 'Resume must be 5 MB or smaller.';
  }
  return '';
}

function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ApplyModal({ isOpen, job, user, onClose, onSuccess }) {
  const fileInputRef = useRef(null);
  const hasProfileResume = Boolean(user?.resumeUrl);

  const [resumeMode, setResumeMode] = useState(hasProfileResume ? 'profile' : 'upload');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // { application, emailNotification }

  useEffect(() => {
    if (isOpen) {
      setResumeMode(user?.resumeUrl ? 'profile' : 'upload');
      setSelectedFile(null);
      setIsDragging(false);
      setCoverNote('');
      setError('');
      setResult(null);
    }
  }, [isOpen, user?.resumeUrl]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, submitting, onClose]);

  const pickFile = (file) => {
    setError('');
    const validationError = validateResumeFile(file);
    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    setResumeMode('upload');
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) pickFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (resumeMode === 'upload' && !selectedFile) {
      setError('Please upload a PDF, DOC, or DOCX resume to apply.');
      return;
    }
    if (resumeMode === 'profile' && !hasProfileResume) {
      setError('No saved resume found on your profile. Please upload a file.');
      return;
    }

    const formData = new FormData();
    formData.append('coverNote', coverNote.trim());
    if (resumeMode === 'upload' && selectedFile) {
      formData.append('resume', selectedFile);
      formData.append('useProfileResume', 'false');
    } else {
      formData.append('useProfileResume', 'true');
    }

    setSubmitting(true);
    try {
      const data = await apiRequest(`/api/jobs/${job.id}/apply`, {
        method: 'POST',
        body: formData,
      });
      setResult(data);
      if (onSuccess) onSuccess(data);
    } catch (err) {
      setError(err.message || 'Could not submit your application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !submitting && onClose()}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="apply-modal-title"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <h2
                  id="apply-modal-title"
                  className="text-lg font-semibold text-slate-900 dark:text-white"
                >
                  Apply for {job?.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {job?.company} · {job?.location}
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {result ? (
              /* Confirmation State */
              <div className="p-6 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-xl font-semibold text-slate-900 dark:text-white">
                  Application Submitted!
                </h3>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                  Your application for <strong className="text-slate-800 dark:text-slate-200">{job?.title}</strong> has been sent to {job?.company}.
                </p>

                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                  <p className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                    <Mail className="h-4 w-4 text-indigo-500" />
                    {result.emailNotification?.mode === 'smtp'
                      ? 'Confirmation email sent via SMTP.'
                      : result.emailNotification?.mode === 'ethereal'
                      ? 'Test confirmation email dispatched via Ethereal.'
                      : 'Confirmation email logged to server console (SMTP not configured).'}
                  </p>
                  {result.emailNotification?.previewUrl && (
                    <a
                      href={result.emailNotification.previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                    >
                      Open email preview
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 w-full cursor-pointer rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  Done
                </button>
              </div>
            ) : (
              /* Application Form */
              <form onSubmit={handleSubmit} className="space-y-5 p-6">
                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Resume Source Toggle */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Resume (PDF, DOC, DOCX · Max 5 MB)
                  </label>

                  {hasProfileResume && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setResumeMode('profile');
                          setError('');
                        }}
                        className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          resumeMode === 'profile'
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                        }`}
                      >
                        Use Saved Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResumeMode('upload');
                          setError('');
                        }}
                        className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          resumeMode === 'upload'
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                        }`}
                      >
                        Upload New File
                      </button>
                    </div>
                  )}

                  {resumeMode === 'profile' && hasProfileResume ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                            Saved profile resume ready
                          </p>
                          <p className="truncate text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                            {user.resumeUrl}
                          </p>
                        </div>
                      </div>
                      <a
                        href={user.resumeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
                      >
                        View
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
                        isDragging
                          ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
                          : 'border-slate-300 bg-slate-50 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-950/60 dark:hover:border-indigo-500/60'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) pickFile(file);
                        }}
                        className="hidden"
                      />
                      {selectedFile ? (
                        <>
                          <FileText className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
                          <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                            {selectedFile.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {formatFileSize(selectedFile.size)} · Click to replace
                          </p>
                        </>
                      ) : (
                        <>
                          <UploadCloud className="h-7 w-7 text-slate-400" />
                          <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                            Drag &amp; drop your resume, or{' '}
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                              browse
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            Supports PDF, DOC, DOCX up to 5 MB
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Cover Note */}
                <div>
                  <label
                    htmlFor="apply-cover-note"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                  >
                    Cover Note <span className="font-normal normal-case">(optional)</span>
                  </label>
                  <textarea
                    id="apply-cover-note"
                    rows={4}
                    maxLength={2000}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Share a quick note about why you're excited for this role..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-2.5 pt-1">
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
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Submit Application
                  </motion.button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
