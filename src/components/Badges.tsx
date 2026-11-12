import { Sparkles, UserRound } from 'lucide-react';
import type { AlternativeSource, ContributionStatus } from '../lib/types';

export function ProvenanceBadge({ source }: { source: AlternativeSource }) {
  if (source === 'advisor') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-poudre-100 px-3 py-1 text-xs font-medium text-brun-700 ring-1 ring-poudre-200">
        <UserRound className="h-3.5 w-3.5" aria-hidden /> Recommandé par une conseillère
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-sable-100 px-3 py-1 text-xs font-medium text-brun-600 ring-1 ring-sable-300">
      <Sparkles className="h-3.5 w-3.5" aria-hidden /> Suggestion IA
    </span>
  );
}

const STATUS: Record<ContributionStatus, { label: string; cls: string }> = {
  pending: { label: 'En attente', cls: 'bg-ambre-300/25 text-ambre-700 ring-ambre-300/60' },
  approved: { label: 'Validée', cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  rejected: { label: 'Refusée', cls: 'bg-rose-50 text-rose-800 ring-rose-200' },
};

export function StatusBadge({ status }: { status: ContributionStatus }) {
  const s = STATUS[status];
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${s.cls}`}>{s.label}</span>;
}
