import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const DEMO_ACCOUNTS = [
  {
    label: 'Login as Demo Creator',
    role: 'Creator · 6 quizzes',
    email: 'demo@quizmaker.com',
    password: 'Demo@123',
  },
  {
    label: 'Login as Alex Rivera',
    role: 'Player · 2 attempts',
    email: 'alex@quizmaker.com',
    password: 'Demo@123',
  },
];

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from;
  const redirectTo = from
    ? `${from.pathname || '/dashboard'}${from.search || ''}${from.hash || ''}`
    : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingEmail, setDemoLoadingEmail] = useState('');
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await login({ email: normalizedEmail, password });
      toast.success(`Welcome back, ${loggedIn?.name || 'Player'}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err.message || 'Invalid email or password.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(account) {
    setError('');
    setEmail(account.email);
    setPassword(account.password);
    setDemoLoadingEmail(account.email);
    try {
      const loggedIn = await login({ email: account.email, password: account.password });
      toast.success(`Signed in as ${loggedIn?.name || account.email}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err.message || 'Demo login failed. Please check the API server.';
      setError(msg);
      toast.error(msg);
    } finally {
      setDemoLoadingEmail('');
    }
  }

  const isBusy = submitting || Boolean(demoLoadingEmail);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-11rem)] max-w-6xl items-center justify-center px-4 py-10 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="arcade-card-static w-full max-w-md overflow-hidden rounded-3xl"
      >
        <div className="h-2 bg-gradient-to-r from-[#FF5A36] via-[#FFB800] to-[#8B5CF6]" />
        <div className="p-7 sm:p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 -rotate-3 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FF5A36] text-white shadow-[3px_3px_0px_#18181B]">
              <LogIn className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-[#18181B] dark:text-white">
              Welcome back
            </h1>
            <p className="mt-1 text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Sign in to build quizzes, check analytics, and track streaks.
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
                htmlFor="login-email"
                className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={isBusy}
                  className="w-full rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] py-2.5 pl-10 pr-3.5 text-sm font-medium text-[#18181B] outline-none transition focus:border-[#8B5CF6] disabled:opacity-60 dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={isBusy}
                  className="w-full rounded-xl border-2 border-[#18181B] bg-[#FFFDF7] py-2.5 pl-10 pr-10 text-sm font-medium text-[#18181B] outline-none transition focus:border-[#8B5CF6] disabled:opacity-60 dark:border-[#32284D] dark:bg-[#0D0A16] dark:text-white"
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

            <button
              type="submit"
              disabled={isBusy}
              className="btn-arcade flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5A36] px-4 py-2.5 font-display text-sm font-bold uppercase tracking-wide text-white disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Sign In
                </>
              )}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-0.5 flex-1 bg-[#18181B]/15 dark:bg-[#32284D]" />
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              <Sparkles className="h-3.5 w-3.5 text-[#FFB800]" />
              One-Click Demo
            </span>
            <div className="h-0.5 flex-1 bg-[#18181B]/15 dark:bg-[#32284D]" />
          </div>

          <div className="space-y-2.5">
            {DEMO_ACCOUNTS.map((account) => {
              const loadingThis = demoLoadingEmail === account.email;
              return (
                <button
                  key={account.email}
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDemoLogin(account)}
                  className="btn-arcade btn-arcade-outline flex w-full items-center gap-2.5 rounded-xl bg-[#FFF7E8] px-3.5 py-2.5 text-left disabled:opacity-60 dark:bg-[#231B38]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#FFB800] text-[#18181B]">
                    {loadingThis ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserCheck className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#18181B] dark:text-white">
                      {account.label}
                    </p>
                    <p className="truncate font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                      {account.email} · {account.role}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <p className="mt-6 text-center text-sm font-medium text-zinc-600 dark:text-zinc-400">
            New here?{' '}
            <Link
              to="/register"
              state={from ? { from } : undefined}
              className="font-bold text-[#FF5A36] hover:underline dark:text-[#FFB800]"
            >
              Create an account
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
