import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProvenanceBadge } from '../components/Badges';
import PerfumeVisual from '../components/PerfumeVisual';
import SimilarityRing from '../components/SimilarityRing';
import { backend } from '../lib/backend';
import { TIER_LABEL } from '../lib/notes';
import { allNotes } from '../lib/search';
import type { Alternative, DiscontinuedPerfume } from '../lib/types';

export default function PerfumePage() {
  const { id = '' } = useParams();
  const [perfume, setPerfume] = useState<DiscontinuedPerfume | null | undefined>(undefined);
  const [alts, setAlts] = useState<Alternative[]>([]);

  useEffect(() => {
    backend.getPerfume(id).then(setPerfume).catch(() => setPerfume(null));
    backend
      .listApprovedAlternatives([id])
      .then((a) => setAlts(a.sort((x, y) => (x.source === y.source ? y.similarity_percent - x.similarity_percent : x.source === 'advisor' ? -1 : 1))))
      .catch(() => setAlts([]));
  }, [id]);

  if (perfume === undefined) return <div className="container-s py-24 text-center text-mauve-400">Chargement…</div>;
  if (perfume === null)
    return (
      <div className="container-s py-24 text-center">
        <h1 className="text-3xl">Parfum introuvable</h1>
        <Link to="/recherche" className="btn-primary mt-6">Lancer une recherche</Link>
      </div>
    );

  const pyramid: [keyof typeof TIER_LABEL, string[]][] = [
    ['top', perfume.notes_top],
    ['heart', perfume.notes_heart],
    ['base', perfume.notes_base],
  ];

  return (
    <div className="container-s max-w-5xl pb-10 pt-10 md:pt-14">
      <div className="grid gap-10 md:grid-cols-[minmax(0,320px)_1fr]">
        <div className="h-72 overflow-hidden rounded-4xl shadow-flotte md:h-[400px]">
          <PerfumeVisual name={perfume.name} notes={allNotes(perfume)} imageUrl={perfume.image_url} muted />
        </div>
        <div className="animate-apparition">
          <p className="eyebrow">{perfume.year_discontinued ? `Arrêté en ${perfume.year_discontinued}` : 'Reformulé ou arrêté (date inconnue)'}</p>
          <h1 className="mt-3 text-5xl font-medium leading-tight">{perfume.name}</h1>
          <p className="mt-1 text-lg text-mauve-500">{perfume.brand}</p>
          {perfume.status === 'pending' && <p className="mt-3 inline-block rounded-full bg-cuivre-300/25 px-3 py-1 text-xs text-cuivre-700">Fiche en attente de validation</p>}
          <p className="mt-6 text-lg leading-relaxed text-mauve-600">{perfume.description}</p>

          <h2 className="mt-10 text-2xl font-medium">Pyramide olfactive</h2>
          <dl className="mt-4 divide-y divide-amande-200 rounded-3xl border border-amande-200 bg-white/60">
            {pyramid.map(([tier, notes]) => (
              <div key={tier} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center">
                <dt className="w-36 shrink-0 text-sm font-medium text-mauve-500">{TIER_LABEL[tier]}</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {notes.length ? notes.map((n) => <span key={n} className="tag">{n}</span>) : <span className="text-sm text-mauve-400">Non renseignées</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl font-medium">Alternatives validées</h2>
          <Link to={`/resultats?mode=name&q=${encodeURIComponent(perfume.name)}&id=${perfume.id}`} className="btn-ghost btn-sm">
            Voir les résultats détaillés <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {alts.length ? (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {alts.map((a) => (
              <li key={a.id} className="card flex items-center gap-4 p-5">
                <SimilarityRing value={a.similarity_percent} size={56} />
                <div className="min-w-0">
                  <ProvenanceBadge source={a.source} />
                  <p className="mt-2 font-serif text-xl font-medium text-mauve-800">{a.name}</p>
                  <p className="text-sm text-mauve-500">{a.brand}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-mauve-500">Aucune alternative validée pour l'instant. Lancez une recherche : l'IA vous proposera des pistes en attendant l'avis d'une conseillère.</p>
        )}
      </section>
    </div>
  );
}
