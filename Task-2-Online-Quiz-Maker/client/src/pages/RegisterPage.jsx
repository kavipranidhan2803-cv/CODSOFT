import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  UserPlus,
} from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from;
  const redirectTo = from
    ? `${from.pathname || '/dashboard'}${from.search || ''}${from.hash || ''}`
    : '/dashboard';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setError('Name must be at least 2 characters long.');
      return;
    }
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await register({
        name: trimmedName,
        email: normalizedEmail,
        password,
      });
      toast.success(`Account created! Welcome, ${created?.name || trimmedName}.`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err.message || 'Unable to create your account.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-11rem)] max-w-6xl items-center justify-center px-4 py-10 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="arcade-card-static w-full max-w-md overflow-hidden rounded-3xl"
      >
        <div className="h-2 bg-gradient-to-r from-[#00C2A8] via-[#8B5CF6] to-[#FF5A36]" />
        <div className="p-7 sm:p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 rotate-3 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#8B5CF6] text-white shadow-[3px_3px_0px_#18181B]">
              <UserPlus className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#18181B] dark:text-white">
              Create your account
            </h1>
            <p className="mt-1 text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Start building interactive quizzes and climbing leaderboards.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-xl border-2 border-[#18181B] bg-[#FF5A36]/15 px-3.5 py-2.5 text-sm font-bold text-[#7A1D09] dark:text-[#FF967F]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="register-name"
                className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
              >
                Full name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  disabled={submitting}
                  className="w-full rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] py-2.5 pl-10 pr-3.5 text-sm font-medium text-[#18181B] outline-none focus:border-[#8B5CF6] disabled:opacity-60 dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={submitting}
                  className="w-full rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] py-2.5 pl-10 pr-3.5 text-sm font-medium text-[#18181B] outline-none focus:border-[#8B5CF6] disabled:opacity-60 dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  disabled={submitting}
                  className="w-full rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] py-2.5 pl-10 pr-10 text-sm font-medium text-[#18181B] outline-none focus:border-[#8B5CF6] disabled:opacity-60 dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#18181B] dark:hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="register-confirm"
                className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
              >
                Confirm password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="register-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  disabled={submitting}
                  className="w-full rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] py-2.5 pl-10 pr-10 text-sm font-medium text-[#18181B] outline-none focus:border-[#8B5CF6] disabled:opacity-60 dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#18181B] dark:hover:text-white"
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-arcade flex w-full items-center justify-center gap-2 rounded-xl bg-[#8B5CF6] px-4 py-2.5 font-display text-sm font-bold uppercase tracking-wide text-white disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Create Account
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm font-medium text-zinc-600 dark:text-zinc-400">
            Already have an account?{' '}
            <Link
              to="/login"
              state={from ? { from } : undefined}
              className="font-bold text-[#FF5A36] hover:underline dark:text-[#FFB800]"
            >
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
