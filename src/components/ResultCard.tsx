import { AlertCircle, ExternalLink, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { backend } from '../lib/backend';
import type { ResultItem } from '../lib/types';
import { ProvenanceBadge } from './Badges';
import PerfumeVisual from './PerfumeVisual';
import SimilarityRing from './SimilarityRing';

const FEEDBACK_KEY = 'sillage-feedback';

function readVotes(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(FEEDBACK_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export default function ResultCard({ item, index, showTarget }: { item: ResultItem; index: number; showTarget: boolean }) {
  const { alternative: a, target } = item;
  const [vote, setVote] = useState<boolean | undefined>(() => readVotes()[a.id]);
  const [sending, setSending] = useState(false);

  async function send(helpful: boolean) {
    if (vote !== undefined || sending) return;
    setSending(true);
    try {
      await backend.sendFeedback(a.id, helpful);
    } catch {
      /* le retour n'est pas bloquant pour l'utilisateur */
    }
    try {
      localStorage.setItem(FEEDBACK_KEY, JSON.stringify({ ...readVotes(), [a.id]: helpful }));
    } catch {
      /* stockage indisponible */
    }
    setVote(helpful);
    setSending(false);
  }

  return (
    <article
      className="card flex animate-apparition flex-col overflow-hidden transition duration-500 hover:shadow-flotte sm:flex-row"
      style={{ animationDelay: `${index * 90}ms` }}
    >
      <div className="relative h-44 shrink-0 sm:h-auto sm:w-48 md:w-56">
        <PerfumeVisual name={a.name} notes={a.common_notes.length ? a.common_notes : target ? [...target.notes_base, ...target.notes_heart] : []} imageUrl={a.image_url} />
        {index === 0 && a.source === 'advisor' && (
          <span className="absolute left-3 top-3 rounded-full bg-brun-700/90 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-creme-50">Meilleur choix</span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <ProvenanceBadge source={a.source} />
            <h3 className="mt-3 text-[1.7rem] font-medium leading-tight">{a.name}</h3>
            <p className="text-brun-500">{a.brand}</p>
          </div>
          <SimilarityRing value={a.similarity_percent} />
        </div>

        {showTarget && target && (
          <p className="mt-2 text-sm text-brun-400">
            Alternative à <Link to={`/parfum/${target.id}`} className="text-brun-600 underline decoration-sable-300 underline-offset-4 hover:decoration-ambre-500">{target.name}</Link> ({target.brand})
          </p>
        )}

        <p className="mt-4 leading-relaxed text-brun-600">{a.explanation}</p>

        {a.common_notes.length > 0 && (
          <div className="mt-4">
            <p className="sr-only">Notes en commun</p>
            <ul className="flex flex-wrap gap-1.5">
              {a.common_notes.slice(0, 6).map((n) => <li key={n} className="tag py-0.5 text-xs">{n}</li>)}
            </ul>
          </div>
        )}

        {a.source === 'ai' && (
          <p className="mt-4 flex gap-2 rounded-2xl bg-sable-100/70 px-3.5 py-2.5 text-[13px] leading-snug text-brun-500">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {a.uncertain
              ? "Piste à confirmer : l'IA n'est pas certaine de cette ressemblance. Testez-le sur touche avant d'acheter."
              : "Suggestion générée par l'IA, pas encore vérifiée par une conseillère. Testez-le sur touche avant d'acheter."}
          </p>
        )}

        <div className="mt-auto flex flex-col gap-4 pt-6 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          {a.brand_url ? (
            <a href={a.brand_url} target="_blank" rel="noopener noreferrer" className="btn-ambre btn-sm justify-center whitespace-nowrap py-2.5">
              Voir chez la marque <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
            {vote === undefined ? (
              <>
                <span className="whitespace-nowrap text-brun-400">Utile ?</span>
                <button onClick={() => send(true)} disabled={sending} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-sable-300 px-3 py-1.5 text-brun-600 transition hover:border-emerald-300 hover:bg-emerald-50">
                  <ThumbsUp className="h-3.5 w-3.5" /> Cette suggestion m'a aidé
                </button>
                <button onClick={() => send(false)} disabled={sending} aria-label="Pas pertinent" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-sable-300 px-3 py-1.5 text-brun-600 transition hover:border-rose-300 hover:bg-rose-50">
                  <ThumbsDown className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Pas pertinent</span>
                </button>
              </>
            ) : (
              <span className="text-brun-500">{vote ? 'Merci, ravi que cela vous aide !' : 'Merci, votre retour nous aide à progresser.'}</span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
