import { Sparkles, UserRound } from 'lucide-react';
import type { AlternativeSource, ContributionStatus } from '../lib/types';

export function ProvenanceBadge({ source }: { source: AlternativeSource }) {
  if (source === 'advisor') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-mousse-100 px-3 py-1 text-xs font-medium text-mousse-700 ring-1 ring-mousse-200">
        <UserRound className="h-3.5 w-3.5" aria-hidden /> Recommandé par une conseillère
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amande-100 px-3 py-1 text-xs font-medium text-mauve-600 ring-1 ring-amande-300">
      <Sparkles className="h-3.5 w-3.5" aria-hidden /> Suggestion IA · non vérifiée
    </span>
  );
}

const STATUS: Record<ContributionStatus, { label: string; cls: string }> = {
  pending: { label: 'En attente', cls: 'bg-amande-100 text-mauve-700 ring-amande-300' },
  approved: { label: 'Validée', cls: 'bg-mousse-100 text-mousse-700 ring-mousse-200' },
  rejected: { label: 'Refusée', cls: 'bg-cuivre-100 text-cuivre-700 ring-cuivre-300/60' },
};

export function StatusBadge({ status, labels }: { status: ContributionStatus; labels?: Partial<Record<ContributionStatus, string>> }) {
  const s = STATUS[status];
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${s.cls}`}>{labels?.[status] ?? s.label}</span>;
}
