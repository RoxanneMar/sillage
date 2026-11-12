import { Link } from 'react-router-dom';

export default function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="Sillage, accueil">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <path d="M6 22c4-1 6-4 6-8s3-8 9-8" fill="none" stroke="#D39B52" strokeWidth="2" strokeLinecap="round" className="transition-all duration-700 group-hover:opacity-60" />
        <path d="M9 27c5-1 9-4 9-9s3-7 8-7" fill="none" stroke="#E4B5AB" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="font-serif text-2xl font-semibold tracking-tight text-brun-800">Sillage</span>
    </Link>
  );
}
