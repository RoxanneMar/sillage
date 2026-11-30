import { AlertCircle, BadgeCheck, ExternalLink, Store, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { backend } from '../lib/backend';
import { statsAllowed } from '../lib/consent';
import { formatPrice } from '../lib/search';
import type { ResultItem } from '../lib/types';
import { ProvenanceBadge } from './Badges';
import PerfumeVisual from './PerfumeVisual';
import SimilarityRing from './SimilarityRing';

const FEEDBACK_KEY = 'accord-perdu-feedback';

function readVotes(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(FEEDBACK_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export default function ResultCard({
  item,
  rank,
  showTarget,
  highlightRetailers = [],
}: {
  item: ResultItem;
  rank: number;
  showTarget: boolean;
  highlightRetailers?: string[];
}) {
  const { alternative: a, target } = item;
  const [vote, setVote] = useState<boolean | undefined>(() => readVotes()[a.id]);
  const [sending, setSending] = useState(false);
  const price = formatPrice(a);
  const confirmations = a.source === 'advisor' ? 1 + a.endorsement_count : 0;

  async function send(helpful: boolean) {
    if (vote !== undefined || sending) return;
    setSending(true);
    try {
      await backend.sendFeedback(a.id, helpful);
    } catch {
      /* le retour n'est pas bloquant */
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
    <article className="card flex animate-apparition flex-col overflow-hidden transition duration-500 hover:shadow-flotte sm:flex-row" style={{ animationDelay: `${rank * 80}ms` }}>
      <div className="relative h-40 shrink-0 sm:h-auto sm:w-44 md:w-52">
        <PerfumeVisual name={a.name} notes={a.common_notes.length ? a.common_notes : target ? [...target.notes_base, ...target.notes_heart] : []} imageUrl={a.image_url} />
        {rank === 0 && a.source === 'advisor' && (
          <span className="absolute left-3 top-3 rounded-full bg-mousse-400 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">Le plus proche</span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <ProvenanceBadge source={a.source} />
            <h3 className="mt-3 text-[1.6rem] font-medium leading-tight">{a.name}</h3>
            <p className="text-mauve-500">
              {a.brand}
              {price && <span className="text-mauve-400"> · {price}</span>}
            </p>
          </div>
          <SimilarityRing value={a.similarity_percent} />
        </div>

        {showTarget && target && (
          <p className="mt-2 text-sm text-mauve-400">
            Alternative à{' '}
            <Link to={`/parfum/${target.id}`} className="text-mauve-600 underline decoration-amande-300 underline-offset-4 hover:decoration-cuivre-500">{target.name}</Link> ({target.brand})
          </p>
        )}

        <p className="mt-4 leading-relaxed text-mauve-600">{a.explanation}</p>

        {a.common_notes.length > 0 && (
          <div className="mt-4">
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wider text-mauve-400">Notes en commun</p>
            <ul className="flex flex-wrap gap-1.5">
              {a.common_notes.slice(0, 6).map((n) => <li key={n} className="tag border-mousse-200 bg-mousse-100 py-0.5 text-xs text-mousse-700">{n}</li>)}
            </ul>
          </div>
        )}

        {a.where_to_buy.length > 0 && (
          <p className="mt-4 flex gap-2 text-sm text-mauve-600">
            <Store className="mt-0.5 h-4 w-4 shrink-0 text-mauve-400" />
            <span>
              <span className="text-mauve-400">Où l'acheter : </span>
              {a.where_to_buy.map((w, i) => (
                <span key={w}>
                  {i > 0 && ', '}
                  <span className={highlightRetailers.includes(w) ? 'font-semibold text-mauve-800' : ''}>{w}</span>
                </span>
              ))}
            </span>
          </p>
        )}

        {a.source === 'advisor' ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-mousse-700">
            <BadgeCheck className="h-4 w-4 shrink-0" />
            {confirmations > 1 ? `Confirmé par ${confirmations} conseillères` : 'Vérifié par une conseillère'}
            {a.contributor_name && <span className="text-mauve-400">· {a.contributor_name}</span>}
          </p>
        ) : (
          <p className="mt-4 flex gap-2 rounded-2xl bg-amande-100 px-3.5 py-2.5 text-[13px] leading-snug text-mauve-600">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {a.uncertain
              ? "Piste à confirmer : l'IA n'est pas certaine de cette ressemblance. Non vérifié par une conseillère, testez-le sur touche avant d'acheter."
              : "Suggestion de l'IA, non vérifiée par une conseillère. Prix et enseignes indicatifs : testez-le sur touche avant d'acheter."}
          </p>
        )}

        <div className="mt-auto flex flex-col gap-4 pt-6 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          {a.brand_url ? (
            <a
              href={a.brand_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => statsAllowed() && backend.trackBrandClick(a.id).catch(() => undefined)}
              className="btn-primary btn-sm justify-center whitespace-nowrap py-2.5"
            >
              Voir chez la marque <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm" aria-live="polite">
            {vote === undefined ? (
              <>
                <span className="whitespace-nowrap text-mauve-400">Utile ?</span>
                <button onClick={() => send(true)} disabled={sending} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amande-300 px-3 py-1.5 text-mauve-600 transition hover:border-mousse-300 hover:bg-mousse-100">
                  <ThumbsUp className="h-3.5 w-3.5" /> Cette suggestion m'a aidé
                </button>
                <button onClick={() => send(false)} disabled={sending} aria-label="Pas pertinent" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amande-300 px-3 py-1.5 text-mauve-600 transition hover:border-cuivre-300 hover:bg-cuivre-100">
                  <ThumbsDown className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Pas pertinent</span>
                </button>
              </>
            ) : (
              <span className="text-mauve-500">{vote ? 'Merci, ravie que cela vous aide !' : 'Merci, votre retour nous aide à progresser.'}</span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
