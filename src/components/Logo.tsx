import { Link } from 'react-router-dom';

type Variant = 'noir' | 'blanc' | 'cuivre';
const COLORS: Record<Variant, string> = { noir: 'text-noir', blanc: 'text-white', cuivre: 'text-cuivre-400' };

/** Logo manuscrit Accord Perdu (variantes de la charte : noir, blanc, cuivre). */
export default function Logo({ variant = 'noir', className = '', asLink = true }: { variant?: Variant; className?: string; asLink?: boolean }) {
  const mark = (
    <span className={`font-script text-[1.65rem] leading-none tracking-tight ${COLORS[variant]} ${className}`}>Accord Perdu</span>
  );
  if (!asLink) return mark;
  return (
    <Link to="/" className="inline-flex items-center pt-1" aria-label="Accord Perdu, accueil">
      {mark}
    </Link>
  );
}

/** Monogramme « Ap » de la charte (favicon, icône d'application). */
export function Monogram({ tone = 'mauve', size = 40 }: { tone?: 'mauve' | 'mousse'; size?: number }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[28%] font-script text-white ${tone === 'mauve' ? 'bg-mauve-500' : 'bg-mousse-400'}`}
      style={{ width: size, height: size, fontSize: size * 0.48 }}
      aria-hidden
    >
      Ap
    </span>
  );
}

/** Volute de parfum, motif de la charte. */
export function Volute({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 120" className={className} fill="none" aria-hidden>
      <path d="M4 96c34-6 52-30 74-46s46-14 54 2-8 30-22 22 2-30 26-36 52 6 78-14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="400" className="animate-trace" />
      <path d="M20 112c40-4 64-22 88-34s44-8 60 0 28 2 48-14" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" opacity=".6" strokeDasharray="400" className="animate-trace [animation-delay:.4s]" />
      <path d="M60 70c10-18 30-28 48-26" stroke="currentColor" strokeWidth="1" strokeLinecap="round" opacity=".45" />
    </svg>
  );
}
