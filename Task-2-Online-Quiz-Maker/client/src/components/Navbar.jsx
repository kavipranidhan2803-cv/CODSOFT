import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Compass,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PlusCircle,
  Sun,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'QM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const navLinks = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/quizzes', label: 'Explore', icon: Compass },
    ...(isAuthenticated
      ? [
          { to: '/create', label: 'Create', icon: PlusCircle },
          { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        ]
      : []),
  ];

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    setMobileOpen(false);
    toast.info('You have been signed out.');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
      <div className="mx-auto max-w-6xl rounded-2xl border-2 border-[#18181B] bg-[#FFFFFF]/90 shadow-[4px_4px_0px_#18181B] backdrop-blur-md transition-colors dark:border-[#32284D] dark:bg-[#171226]/90 dark:shadow-[4px_4px_0px_#3B2268]">
        <nav className="flex h-16 items-center justify-between px-4 sm:px-5">
          {/* Tilted Arcade Brand */}
          <Link
            to="/"
            className="group flex items-center gap-2.5 text-[#18181B] dark:text-white"
          >
            <span className="flex h-9 w-9 -rotate-3 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FF5A36] text-white shadow-[2px_2px_0px_#18181B] transition-transform duration-200 group-hover:rotate-3 group-hover:scale-105 dark:border-[#FFB800]/70 dark:shadow-[2px_2px_0px_#FFB800]">
              <Zap className="h-5 w-5 fill-current" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">
              Quiz<span className="text-[#FF5A36] dark:text-[#FFB800]">Maker</span>
            </span>
          </Link>

          {/* Desktop Links with layoutId Pill */}
          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold transition-colors ${
                    isActive
                      ? 'text-white'
                      : 'text-[#18181B]/75 hover:bg-[#FFF7E8] hover:text-[#18181B] dark:text-zinc-300 dark:hover:bg-[#231B38] dark:hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        className="absolute inset-0 rounded-xl border-2 border-[#18181B] bg-[#18181B] dark:border-[#8B5CF6] dark:bg-[#8B5CF6]"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4" />
                    <span className="relative z-10">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>

          {/* Desktop Right Actions */}
          <div className="hidden items-center gap-2.5 md:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="btn-arcade relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-[#FFB800]/25 text-[#18181B] dark:border-[#463A6A] dark:border-b-[#6B5B9E] dark:bg-[#231B38] dark:text-[#FFB800]"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={isDark ? 'moon' : 'sun'}
                  initial={{ opacity: 0, rotate: -60, scale: 0.6 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 60, scale: 0.6 }}
                  transition={{ duration: 0.16 }}
                  className="flex items-center justify-center"
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </motion.span>
              </AnimatePresence>
            </button>

            {isAuthenticated ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((open) => !open)}
                  className="btn-arcade flex items-center gap-2 rounded-xl bg-[#FFF7E8] py-1 pl-1.5 pr-2.5 text-sm font-bold text-[#18181B] dark:border-[#463A6A] dark:border-b-[#6B5B9E] dark:bg-[#231B38] dark:text-white"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#18181B] bg-[#8B5CF6] font-mono text-xs font-bold text-white">
                    {getInitials(user?.name)}
                  </span>
                  <span className="max-w-[115px] truncate">{user?.name}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      dropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      className="arcade-card-static absolute right-0 mt-2.5 w-56 overflow-hidden rounded-2xl p-1.5"
                    >
                      <div className="border-b-2 border-[#18181B]/10 px-3 py-2 dark:border-[#32284D]">
                        <p className="truncate font-display text-sm font-bold text-[#18181B] dark:text-white">
                          {user?.name}
                        </p>
                        <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {user?.email}
                        </p>
                      </div>
                      <div className="pt-1">
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[#18181B] transition hover:bg-[#FFF7E8] dark:text-zinc-200 dark:hover:bg-[#231B38]"
                        >
                          <LayoutDashboard className="h-4 w-4 text-[#8B5CF6]" />
                          Dashboard
                        </Link>
                        <Link
                          to="/create"
                          className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[#18181B] transition hover:bg-[#FFF7E8] dark:text-zinc-200 dark:hover:bg-[#231B38]"
                        >
                          <PlusCircle className="h-4 w-4 text-[#00C2A8]" />
                          Create Quiz
                        </Link>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[#FF5A36] transition hover:bg-[#FF5A36]/10"
                        >
                          <LogOut className="h-4 w-4" />
                          Logout
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="btn-arcade btn-arcade-outline inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
                >
                  <LogIn className="h-4 w-4" />
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn-arcade inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A36] px-4 py-2 text-sm font-bold text-white"
                >
                  <UserPlus className="h-4 w-4" />
                  Start Free
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="btn-arcade flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFB800]/25 text-[#18181B] dark:border-[#463A6A] dark:border-b-[#6B5B9E] dark:bg-[#231B38] dark:text-[#FFB800]"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="btn-arcade flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF7E8] text-[#18181B] dark:border-[#463A6A] dark:border-b-[#6B5B9E] dark:bg-[#231B38] dark:text-white"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t-2 border-[#18181B] dark:border-[#32284D] md:hidden"
            >
              <div className="space-y-1.5 px-4 py-3.5">
                {navLinks.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-bold transition ${
                        isActive
                          ? 'border-[#18181B] bg-[#18181B] text-white dark:border-[#8B5CF6] dark:bg-[#8B5CF6]'
                          : 'border-transparent text-[#18181B] hover:bg-[#FFF7E8] dark:text-zinc-200 dark:hover:bg-[#231B38]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </NavLink>
                ))}

                <div className="mt-3 border-t-2 border-[#18181B]/10 pt-3 dark:border-[#32284D]">
                  {isAuthenticated ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5 px-2 py-1">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#8B5CF6] font-mono text-xs font-bold text-white">
                          {getInitials(user?.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#18181B] dark:text-white">
                            {user?.name}
                          </p>
                          <p className="truncate font-mono text-xs text-zinc-500 dark:text-zinc-400">
                            {user?.email}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="btn-arcade flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5A36]/15 px-3 py-2 text-sm font-bold text-[#FF5A36]"
                      >
                        <LogOut className="h-4 w-4" />
                        Logout
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        to="/login"
                        className="btn-arcade btn-arcade-outline inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-bold text-[#18181B] dark:bg-[#231B38] dark:text-white"
                      >
                        <LogIn className="h-4 w-4" />
                        Sign In
                      </Link>
                      <Link
                        to="/register"
                        className="btn-arcade inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF5A36] px-3 py-2 text-sm font-bold text-white"
                      >
                        <UserPlus className="h-4 w-4" />
                        Start Free
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
