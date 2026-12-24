import { motion } from 'framer-motion';
import { Briefcase, Building2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function EmployerDashboardPlaceholder() {
  const { user } = useAuth();

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900/70"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Briefcase className="h-3.5 w-3.5" />
            Employer Dashboard
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Role Verified: EMPLOYER
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Welcome, {user?.name}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Signed in as <span className="font-medium text-slate-700 dark:text-slate-200">{user?.email}</span>
          {user?.companyName && (
            <>
              {' '}·{' '}
              <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                <Building2 className="h-3.5 w-3.5" />
                {user.companyName}
              </span>
            </>
          )}
        </p>

        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-400">
          Placeholder view for <strong className="text-slate-900 dark:text-white">Phase 2</strong>. Job posting management and applicant tracking will be implemented in Phase 5.
        </div>
      </motion.section>
    </main>
  );
}
