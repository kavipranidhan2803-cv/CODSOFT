const GRADIENTS = [
  'from-indigo-500 to-cyan-500',
  'from-violet-500 to-fuchsia-500',
  'from-emerald-500 to-teal-500',
  'from-amber-500 to-orange-500',
  'from-rose-500 to-pink-500',
  'from-sky-500 to-blue-600',
];

function getInitials(company = '') {
  const parts = company.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'JP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getGradient(company = '') {
  let hash = 0;
  for (let i = 0; i < company.length; i += 1) {
    hash = company.charCodeAt(i) + ((hash << 5) - hash);
  }
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

export default function CompanyBadge({ company, size = 'md' }) {
  const sizeClass =
    size === 'lg'
      ? 'h-14 w-14 rounded-2xl text-lg'
      : size === 'sm'
      ? 'h-10 w-10 rounded-xl text-xs'
      : 'h-12 w-12 rounded-xl text-sm';

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-gradient-to-br font-bold tracking-wide text-white shadow-sm ${getGradient(
        company
      )} ${sizeClass}`}
    >
      {getInitials(company)}
    </div>
  );
}
