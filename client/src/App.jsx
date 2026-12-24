import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Database, Layers, Server, AlertTriangle, RefreshCw } from 'lucide-react';

const SCHEMA_MODELS = [
  { name: 'User', detail: 'EMPLOYER | CANDIDATE, savedJobs, resumeUrl' },
  { name: 'Job', detail: 'Remote | Hybrid | On-site, requirements String[]' },
  { name: 'Application', detail: 'Applied | Shortlisted | Interview | Rejected' },
];

export default function App() {
  const [health, setHealth] = useState({ state: 'loading', payload: null, error: null });

  const checkHealth = async () => {
    setHealth({ state: 'loading', payload: null, error: null });
    try {
      const response = await fetch('/api/health');
      const data = await response.json();
      setHealth({
        state: response.ok ? 'ok' : 'degraded',
        payload: data,
        error: null,
      });
    } catch (err) {
      setHealth({ state: 'error', payload: null, error: err.message });
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const dbConnected = health.payload?.database === 'connected';
  const apiReachable = health.state === 'ok' || health.state === 'degraded';

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-2xl backdrop-blur"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
              <Layers className="h-3.5 w-3.5" />
              Phase 1 · Foundation Ready
            </span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white">
              Job Board Workspace
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Monorepo scaffolded with React (Vite), Tailwind CSS, Framer Motion, Lucide Icons, Express, and PostgreSQL (Prisma).
            </p>
          </div>
          <button
            type="button"
            onClick={checkHealth}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-700 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${health.state === 'loading' ? 'animate-spin' : ''}`} />
            Recheck
          </button>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <Server className="h-4 w-4 text-cyan-400" />
                Express API
              </span>
              {health.state === 'loading' ? (
                <span className="text-xs text-slate-400">Checking...</span>
              ) : apiReachable ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Online
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Offline
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {apiReachable ? 'GET /api/health responded cleanly.' : 'Start the server on port 5000.'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <Database className="h-4 w-4 text-indigo-400" />
                PostgreSQL (Prisma)
              </span>
              {health.state === 'loading' ? (
                <span className="text-xs text-slate-400">Checking...</span>
              ) : dbConnected ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {health.payload?.database || 'Disconnected'}
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {dbConnected
                ? 'Ready for seeding and Phase 2 APIs.'
                : 'Configure DATABASE_URL in server/.env and start PostgreSQL.'}
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Defined Prisma Models
          </h2>
          <ul className="mt-3 divide-y divide-slate-800/80">
            {SCHEMA_MODELS.map((model) => (
              <li key={model.name} className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center">
                <span className="text-sm font-medium text-slate-100">{model.name}</span>
                <span className="text-xs text-slate-400">{model.detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </motion.section>
    </main>
  );
}
