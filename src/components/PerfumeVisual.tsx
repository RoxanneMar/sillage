import { useId } from 'react';
import { dominantFamily, familyOf, type Family } from '../lib/notes';

export const FAMILY_COLORS: Record<Family, string> = {
  agrume: '#F2C66D', aromatique: '#A9B79A', vert: '#9DB48A', floral: '#E9AFA6', poudré: '#D8C3D6',
  fruité: '#E89A86', épicé: '#C9774A', boisé: '#9A7656', ambré: '#D39B52', gourmand: '#C58D5E',
  cuir: '#7A5440', musqué: '#E3D6C4', marin: '#9CC2C9', chypré: '#7E7A55',
};

const SHAPES = ['round', 'square', 'tall'] as const;

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Illustration de flacon générée à partir des notes (aucune image externe nécessaire). */
export default function PerfumeVisual({
  name,
  notes,
  imageUrl,
  className = '',
  muted = false,
}: {
  name: string;
  notes: string[];
  imageUrl?: string | null;
  className?: string;
  muted?: boolean;
}) {
  const gid = useId().replace(/:/g, '');
  if (imageUrl) {
    return <img src={imageUrl} alt={`Flacon de ${name}`} className={`h-full w-full object-cover ${className}`} loading="lazy" />;
  }
  const fam = dominantFamily(notes) ?? 'ambré';
  const second = notes.map(familyOf).find((f) => f && f !== fam) ?? fam;
  const c1 = FAMILY_COLORS[fam];
  const c2 = FAMILY_COLORS[second as Family];
  const shape = SHAPES[hash(name) % SHAPES.length];

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
      style={{ background: `radial-gradient(120% 90% at 30% 20%, ${c2}33 0%, transparent 60%), linear-gradient(160deg, #FBF6F2 0%, ${c1}38 100%)` }}
      role="img"
      aria-label={`Illustration du flacon ${name}`}
    >
      <svg viewBox="0 0 120 150" className={`h-[78%] w-auto drop-shadow-[0_14px_18px_rgba(59,42,32,0.18)] ${muted ? 'opacity-70 grayscale-[35%]' : ''}`}>
        <defs>
          <linearGradient id={`j${gid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={c2} stopOpacity="0.85" />
            <stop offset="100%" stopColor={c1} />
          </linearGradient>
          <linearGradient id={`g${gid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="35%" stopColor="#fff" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        {/* bouchon */}
        <rect x="47" y="8" width="26" height="22" rx={shape === 'round' ? 11 : 4} fill="#331E2A" />
        <rect x="53" y="28" width="14" height="10" rx="2" fill="#D5573B" />
        {/* flacon */}
        {shape === 'round' && <circle cx="60" cy="92" r="46" fill={`url(#j${gid})`} />}
        {shape === 'square' && <rect x="18" y="40" width="84" height="100" rx="18" fill={`url(#j${gid})`} />}
        {shape === 'tall' && <rect x="28" y="38" width="64" height="106" rx="26" fill={`url(#j${gid})`} />}
        {/* reflet */}
        {shape === 'round' && <circle cx="60" cy="92" r="46" fill={`url(#g${gid})`} />}
        {shape === 'square' && <rect x="18" y="40" width="84" height="100" rx="18" fill={`url(#g${gid})`} />}
        {shape === 'tall' && <rect x="28" y="38" width="64" height="106" rx="26" fill={`url(#g${gid})`} />}
        {/* étiquette */}
        <rect x="38" y="84" width="44" height="20" rx="3" fill="#FFFDFB" opacity="0.88" />
        <rect x="45" y="91" width="30" height="2" rx="1" fill="#331E2A" opacity="0.5" />
        <rect x="50" y="96" width="20" height="1.6" rx="0.8" fill="#331E2A" opacity="0.3" />
      </svg>
    </div>
  );
}
