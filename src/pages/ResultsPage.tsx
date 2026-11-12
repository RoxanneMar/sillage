import { ArrowLeft, Gift, Sparkles, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ResultCard from '../components/ResultCard';
import { paramsToQuery, runSearch } from '../lib/search';
import type { SearchResult } from '../lib/types';

const LOADING_LINES = [
  'Nous feuilletons les carnets des conseillères…',
  'Nous comparons les pyramides olfactives…',
  'Nous cherchons les parfums actuels les plus proches…',
];

export default function ResultsPage() {
  const [params] = useSearchParams();
  const query = paramsToQuery(params);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [line, setLine] = useState(0);
  const paramKey = params.toString();

  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    setResult(null);
    setError(null);
    runSearch(query)
      .then((r) => !cancelled && setResult(r))
      .catch((e) => {
        console.error(e);
        if (!cancelled) setError("La recherche n'a pas pu aboutir. Vérifiez votre connexion et réessayez.");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramKey]);

  useEffect(() => {
    if (result) return;
    const t = setInterval(() => setLine((l) => (l + 1) % LOADING_LINES.length), 1400);
    return () => clearInterval(t);
  }, [result]);

  if (!query) {
    return (
      <div className="container-s py-24 text-center">
        <p className="text-brun-500">Aucune recherche en cours.</p>
        <Link to="/recherche" className="btn-primary mt-6">Lancer une recherche</Link>
      </div>
    );
  }

  const title =
    query.mode === 'name'
      ? result?.matchedPerfume
        ? <>Alternatives à <em className="text-ambre-600">{result.matchedPerfume.name}</em></>
        : <>Alternatives à <em className="text-ambre-600">« {query.text} »</em></>
      : query.mode === 'notes'
        ? 'Parfums actuels proches de vos notes'
        : 'Parfums actuels proches de votre souvenir';

  return (
    <div className="container-s max-w-4xl pb-10 pt-8 md:pt-12">
      <Link to={`/recherche?mode=${query.mode}`} className="inline-flex items-center gap-1.5 text-sm text-brun-500 hover:text-brun-800">
        <ArrowLeft className="h-4 w-4" /> Modifier ma recherche
      </Link>

      <header className="mt-6 animate-apparition">
        <p className="eyebrow">Résultats</p>
        <h1 className="mt-2 text-4xl font-medium leading-tight sm:text-5xl">{title}</h1>

        {result?.matchedPerfume && (
          <p className="mt-3 text-brun-500">
            {result.matchedPerfume.brand}
            {result.matchedPerfume.year_discontinued ? `, arrêté en ${result.matchedPerfume.year_discontinued}` : ', reformulé'}
            {' · '}
            <Link to={`/parfum/${result.matchedPerfume.id}`} className="text-ambre-600 underline-offset-4 hover:underline">Voir la fiche du parfum</Link>
          </p>
        )}

        {query.mode === 'notes' && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {query.notes.map((n) => <li key={n} className="tag">{n}</li>)}
          </ul>
        )}

        {query.mode === 'memory' && (
          <blockquote className="mt-4 border-l-2 border-poudre-300 pl-4 font-serif text-xl italic text-brun-600">« {query.text} »</blockquote>
        )}
      </header>

      {/* Traduction du souvenir en notes */}
      {result && query.mode === 'memory' && (
        <section className="mt-6 animate-apparition rounded-3xl border border-sable-200 bg-sable-100/50 p-5">
          <p className="flex items-center gap-2 text-sm font-medium text-brun-700">
            <Wand2 className="h-4 w-4 text-ambre-600" /> Traduction de votre souvenir en notes olfactives
          </p>
          {result.interpretationSummary && <p className="mt-2 text-brun-600">{result.interpretationSummary}</p>}
          {result.interpretedNotes.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {result.interpretedNotes.map((n) => <li key={n} className="tag bg-white">{n}</li>)}
            </ul>
          ) : (
            <p className="mt-2 text-brun-500">Nous n'avons pas réussi à associer des notes à votre description. Essayez avec quelques mots de plus (une matière, un lieu, une saison…).</p>
          )}
        </section>
      )}

      {query.mode === 'memory' && query.context === 'gift' && result && (
        <p className="mt-4 flex gap-2 rounded-2xl bg-poudre-100/70 px-4 py-3 text-sm text-brun-600">
          <Gift className="mt-0.5 h-4 w-4 shrink-0" /> Pour un cadeau, pensez à demander un échantillon ou un format découverte : la peau change parfois le parfum.
        </p>
      )}

      <section className="mt-10" aria-live="polite" aria-busy={!result && !error}>
        {error && <p className="rounded-2xl bg-rose-50 p-5 text-rose-900">{error}</p>}

        {!result && !error && (
          <div className="space-y-5">
            <p className="flex items-center gap-2 text-brun-500"><Sparkles className="h-4 w-4 animate-pulse text-ambre-500" /> {LOADING_LINES[line]}</p>
            {[0, 1, 2].map((i) => (
              <div key={i} className="card flex h-56 animate-pulse overflow-hidden">
                <div className="w-48 bg-sable-100" />
                <div className="flex-1 space-y-3 p-6">
                  <div className="h-4 w-40 rounded bg-sable-100" />
                  <div className="h-6 w-56 rounded bg-sable-100" />
                  <div className="h-4 w-full rounded bg-sable-100" />
                </div>
              </div>
            ))}
          </div>
        )}

        {result && (
          <>
            {result.aiNotice && <p className="mb-5 rounded-2xl bg-ambre-300/15 px-4 py-3 text-sm text-brun-600">{result.aiNotice}</p>}

            {result.items.length > 0 ? (
              <>
                <Legend result={result} />
                <div className="space-y-5">
                  {result.items.map((item, i) => (
                    <ResultCard key={item.alternative.id} item={item} index={i} showTarget={!result.matchedPerfume} />
                  ))}
                </div>
              </>
            ) : (
              <div className="card p-8 text-center">
                <h2 className="text-2xl font-medium">Nous n'avons pas encore de piste</h2>
                <p className="mx-auto mt-3 max-w-md text-brun-500">
                  {query.mode === 'name'
                    ? "Ce parfum n'est pas encore dans notre base. Essayez de le décrire par ses notes ou par un souvenir : c'est souvent plus parlant."
                    : 'Essayez avec d’autres notes ou une description un peu plus détaillée.'}
                </p>
                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link to="/recherche?mode=notes" className="btn-ghost">Chercher par notes</Link>
                  <Link to="/recherche?mode=memory" className="btn-primary">Décrire un souvenir</Link>
                </div>
              </div>
            )}

            <p className="mt-10 text-center text-sm text-brun-400">
              Vous êtes conseillère et connaissez un meilleur équivalent ?{' '}
              <Link to="/conseilleres" className="text-ambre-600 underline-offset-4 hover:underline">Partagez-le</Link>
            </p>
          </>
        )}
      </section>
    </div>
  );
}

function Legend({ result }: { result: SearchResult }) {
  const advisor = result.items.filter((i) => i.alternative.source === 'advisor').length;
  const ai = result.items.length - advisor;
  return (
    <p className="mb-5 text-sm text-brun-500">
      {advisor > 0 && <>{advisor} recommandation{advisor > 1 ? 's' : ''} de conseillère{advisor > 1 ? 's' : ''}</>}
      {advisor > 0 && ai > 0 && ' puis '}
      {ai > 0 && <>{ai} suggestion{ai > 1 ? 's' : ''} de l'IA{advisor === 0 ? ", car notre base ne contient pas encore de recommandation pour cette recherche" : ' en complément'}</>}
      .
    </p>
  );
}
