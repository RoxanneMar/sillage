import { ArrowLeft, Check, Gift, Share2, SlidersHorizontal, Sparkles, Wand2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ResultCard from '../components/ResultCard';
import { useAuth } from '../context/AuthContext';
import { backend } from '../lib/backend';
import { GUIDED_FAMILIES } from '../lib/notes';
import { BUDGETS, describeQuery, fitsBudget, paramsToQuery, runSearch } from '../lib/search';
import type { Budget, ResultItem, SearchResult } from '../lib/types';

const LOADING_LINES = [
  'Nous feuilletons les carnets des conseillères…',
  'Nous comparons les pyramides olfactives…',
  'Nous cherchons les parfums actuels les plus proches…',
];

type Sort = 'similarity' | 'price-asc' | 'price-desc';

const priceKey = (i: ResultItem) => i.alternative.price_min ?? i.alternative.price_max ?? Number.POSITIVE_INFINITY;

export default function ResultsPage() {
  const [params] = useSearchParams();
  const query = paramsToQuery(params);
  const { profile } = useAuth();
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [line, setLine] = useState(0);
  const paramKey = params.toString();

  // Filtres et tri
  const [sort, setSort] = useState<Sort>('similarity');
  const [budget, setBudget] = useState<Budget>(query?.mode === 'guided' ? query.budget : null);
  const [retailers, setRetailers] = useState<string[]>(query?.mode === 'guided' ? query.retailers : []);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    setResult(null);
    setError(null);
    runSearch(query)
      .then((r) => {
        if (cancelled) return;
        setResult(r);
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) setError("La recherche n'a pas pu aboutir. Vérifiez votre connexion et réessayez.");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramKey]);

  // Historique du compte
  useEffect(() => {
    if (result && profile && query) backend.saveSearch(query, describeQuery(query)).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, profile?.id]);

  useEffect(() => {
    if (result) return;
    const t = setInterval(() => setLine((l) => (l + 1) % LOADING_LINES.length), 1400);
    return () => clearInterval(t);
  }, [result]);

  const availableRetailers = useMemo(() => [...new Set(result?.items.flatMap((i) => i.alternative.where_to_buy) ?? [])].sort((a, b) => a.localeCompare(b, 'fr')), [result]);

  const filtered = useMemo(() => {
    if (!result) return { verified: [], ai: [], hidden: 0 };
    const keep = result.items.filter(
      (i) =>
        fitsBudget(i.alternative, budget) &&
        (!verifiedOnly || i.alternative.source === 'advisor') &&
        (!retailers.length || i.alternative.where_to_buy.some((w) => retailers.includes(w))),
    );
    const cmp = (a: ResultItem, b: ResultItem) =>
      sort === 'similarity'
        ? b.alternative.similarity_percent - a.alternative.similarity_percent
        : sort === 'price-asc'
          ? priceKey(a) - priceKey(b)
          : priceKey(b) - priceKey(a);
    return {
      verified: keep.filter((i) => i.alternative.source === 'advisor').sort(cmp),
      ai: keep.filter((i) => i.alternative.source === 'ai').sort(cmp),
      hidden: result.items.length - keep.length,
    };
  }, [result, budget, retailers, verifiedOnly, sort]);

  const activeFilters = (budget ? 1 : 0) + retailers.length + (verifiedOnly ? 1 : 0);

  if (!query) {
    return (
      <div className="container-s py-24 text-center">
        <p className="text-mauve-500">Aucune recherche en cours.</p>
        <Link to="/recherche" className="btn-primary mt-6">Lancer une recherche</Link>
      </div>
    );
  }

  const isGift = (query.mode === 'memory' || query.mode === 'guided') && query.context === 'gift';
  const title =
    query.mode === 'name' ? (
      <>Alternatives à <em className="text-cuivre-600">{result?.matchedPerfume?.name ?? query.text}</em></>
    ) : query.mode === 'memory' ? (
      'Parfums actuels proches de votre souvenir'
    ) : (
      'Parfums actuels qui vous correspondent'
    );

  async function share() {
    if (!query) return;
    const top = result?.items[0]?.alternative;
    const text = isGift
      ? `Une idée de cadeau trouvée sur Accord Perdu${top ? ` : ${top.name} de ${top.brand}` : ''}.`
      : `Mes alternatives Accord Perdu pour ${describeQuery(query)}${top ? ` : ${top.name} (${top.similarity_percent} %)` : ''}.`;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Accord Perdu', text, url });
        return;
      }
    } catch {
      /* partage annulé ou indisponible : on copie le lien */
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setShareMsg('Lien copié, vous pouvez le coller dans un message.');
    } catch {
      setShareMsg(url);
    }
  }

  return (
    <div className="container-s max-w-4xl pb-10 pt-6 md:pt-10">
      <Link to={`/recherche?mode=${query.mode}`} className="inline-flex items-center gap-1.5 text-sm text-mauve-500 hover:text-mauve-800">
        <ArrowLeft className="h-4 w-4" /> Modifier ma recherche
      </Link>

      <header className="mt-5 animate-apparition">
        <p className="eyebrow">{isGift ? 'Idées cadeau' : 'Résultats'}</p>
        <h1 className="mt-2 text-[2.1rem] font-medium leading-tight sm:text-5xl">{title}</h1>

        {result?.matchedPerfume && (
          <p className="mt-3 text-mauve-500">
            {result.matchedPerfume.brand}
            {result.matchedPerfume.year_discontinued ? `, arrêté en ${result.matchedPerfume.year_discontinued}` : ', reformulé'}
            {' · '}
            <Link to={`/parfum/${result.matchedPerfume.id}`} className="text-cuivre-600 underline-offset-4 hover:underline">Voir la fiche</Link>
          </p>
        )}

        {query.mode === 'memory' && (
          <blockquote className="mt-4 border-l-2 border-cuivre-300 pl-4 font-serif text-xl italic text-mauve-600">« {query.text} »</blockquote>
        )}
        {query.mode === 'guided' && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {query.families.map((id) => <li key={id} className="tag">{GUIDED_FAMILIES.find((f) => f.id === id)?.label ?? id}</li>)}
            {query.notes.map((n) => <li key={n} className="tag">{n}</li>)}
          </ul>
        )}
      </header>

      {result && query.mode === 'memory' && (
        <section className="mt-6 animate-apparition rounded-3xl border border-amande-200 bg-amande-100/60 p-5">
          <p className="flex items-center gap-2 text-sm font-medium text-mauve-700">
            <Wand2 className="h-4 w-4 text-cuivre-500" /> Votre souvenir traduit en notes olfactives
          </p>
          {result.interpretationSummary && <p className="mt-2 text-mauve-600">{result.interpretationSummary}</p>}
          {result.interpretedNotes.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {result.interpretedNotes.map((n) => <li key={n} className="tag bg-white">{n}</li>)}
            </ul>
          ) : (
            <p className="mt-2 text-mauve-500">Nous n'avons pas réussi à associer des notes à votre description. Essayez avec quelques mots de plus (une matière, un lieu, une saison…).</p>
          )}
        </section>
      )}

      {isGift && result && (
        <p className="mt-4 flex gap-2 rounded-2xl bg-mauve-50 px-4 py-3 text-sm text-mauve-600">
          <Gift className="mt-0.5 h-4 w-4 shrink-0 text-cuivre-500" /> Pour un cadeau, demandez un échantillon ou un format découverte : la peau change parfois le parfum.
        </p>
      )}

      <section className="mt-8" aria-live="polite" aria-busy={!result && !error}>
        {error && <p className="rounded-2xl bg-cuivre-100 p-5 text-cuivre-700">{error}</p>}

        {!result && !error && (
          <div className="space-y-5">
            <p className="flex items-center gap-2 text-mauve-500"><Sparkles className="h-4 w-4 animate-pulse text-cuivre-500" /> {LOADING_LINES[line]}</p>
            {[0, 1, 2].map((i) => (
              <div key={i} className="card flex h-56 animate-pulse overflow-hidden">
                <div className="w-44 bg-amande-100" />
                <div className="flex-1 space-y-3 p-6">
                  <div className="h-4 w-40 rounded bg-amande-100" />
                  <div className="h-6 w-56 rounded bg-amande-100" />
                  <div className="h-4 w-full rounded bg-amande-100" />
                </div>
              </div>
            ))}
          </div>
        )}

        {result && (
          <>
            {result.aiNotice && <p className="mb-5 rounded-2xl bg-amande-100 px-4 py-3 text-sm text-mauve-600">{result.aiNotice}</p>}

            {result.items.length > 0 && (
              <div className="mb-5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="sort" className="sr-only">Trier</label>
                  <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-full border border-amande-300 bg-white px-4 py-2 text-sm text-mauve-700 focus:border-cuivre-400 focus:outline-none">
                    <option value="similarity">Les plus proches d'abord</option>
                    <option value="price-asc">Prix croissant</option>
                    <option value="price-desc">Prix décroissant</option>
                  </select>
                  <button onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} className={`chip ${activeFilters ? 'chip-on' : 'chip-off'}`}>
                    <SlidersHorizontal className="h-3.5 w-3.5" /> Filtres{activeFilters ? ` (${activeFilters})` : ''}
                  </button>
                  <button onClick={share} className="chip chip-off ml-auto">
                    {isGift ? <Gift className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />} {isGift ? 'Partager l’idée cadeau' : 'Partager'}
                  </button>
                </div>
                {shareMsg && <p className="break-all rounded-2xl bg-mousse-100 px-4 py-2.5 text-sm text-mousse-700" role="status">{shareMsg}</p>}

                {showFilters && (
                  <div className="card animate-apparition space-y-4 p-4 sm:p-5">
                    <div>
                      <p className="label">Budget</p>
                      <div className="flex flex-wrap gap-1.5">
                        {BUDGETS.map((b) => (
                          <button key={b.id} aria-pressed={budget === b.id} onClick={() => setBudget(budget === b.id ? null : b.id)} className={`chip py-1 ${budget === b.id ? 'chip-on' : 'chip-off'}`}>{b.label}</button>
                        ))}
                      </div>
                    </div>
                    {availableRetailers.length > 0 && (
                      <div>
                        <p className="label">Disponible chez</p>
                        <div className="flex flex-wrap gap-1.5">
                          {availableRetailers.map((r) => {
                            const on = retailers.includes(r);
                            return (
                              <button key={r} aria-pressed={on} onClick={() => setRetailers(on ? retailers.filter((x) => x !== r) : [...retailers, r])} className={`chip py-1 ${on ? 'chip-on' : 'chip-off'}`}>
                                {on && <Check className="h-3.5 w-3.5" />} {r}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    <label className="flex items-center gap-2.5 text-sm text-mauve-700">
                      <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} className="h-4 w-4 accent-mousse-500" />
                      Uniquement les alternatives vérifiées par une conseillère
                    </label>
                    {activeFilters > 0 && (
                      <button onClick={() => { setBudget(null); setRetailers([]); setVerifiedOnly(false); }} className="text-sm text-cuivre-600 underline-offset-4 hover:underline">Effacer les filtres</button>
                    )}
                  </div>
                )}
              </div>
            )}

            {result.items.length > 0 ? (
              <>
                {filtered.verified.length > 0 && (
                  <>
                    <h2 className="mb-3 flex items-baseline gap-2 font-sans text-sm font-semibold uppercase tracking-wider text-mousse-700">
                      Vérifiées par nos conseillères <span className="font-normal normal-case tracking-normal text-mauve-400">({filtered.verified.length})</span>
                    </h2>
                    <div className="space-y-5">
                      {filtered.verified.map((item, i) => (
                        <ResultCard key={item.alternative.id} item={item} rank={i} showTarget={!result.matchedPerfume} highlightRetailers={retailers} />
                      ))}
                    </div>
                  </>
                )}
                {filtered.ai.length > 0 && (
                  <>
                    <h2 className={`mb-1 font-sans text-sm font-semibold uppercase tracking-wider text-mauve-500 ${filtered.verified.length ? 'mt-10' : ''}`}>
                      Suggestions de l'IA, non vérifiées <span className="font-normal normal-case tracking-normal text-mauve-400">({filtered.ai.length})</span>
                    </h2>
                    <p className="mb-3 text-sm text-mauve-400">
                      {filtered.verified.length ? 'En complément des recommandations ci-dessus.' : "Notre base ne contient pas encore de recommandation pour cette recherche."}
                    </p>
                    <div className="space-y-5">
                      {filtered.ai.map((item, i) => (
                        <ResultCard key={item.alternative.id} item={item} rank={filtered.verified.length + i} showTarget={!result.matchedPerfume} highlightRetailers={retailers} />
                      ))}
                    </div>
                  </>
                )}
                {filtered.verified.length + filtered.ai.length === 0 && (
                  <div className="card p-6 text-center">
                    <p className="text-mauve-600">Aucune alternative ne correspond à ces filtres.</p>
                    <button onClick={() => { setBudget(null); setRetailers([]); setVerifiedOnly(false); }} className="btn-secondary btn-sm mt-4">Afficher les {result.items.length} alternatives</button>
                  </div>
                )}
                {filtered.hidden > 0 && filtered.verified.length + filtered.ai.length > 0 && (
                  <p className="mt-4 text-center text-sm text-mauve-400">{filtered.hidden} alternative{filtered.hidden > 1 ? 's' : ''} masquée{filtered.hidden > 1 ? 's' : ''} par vos filtres.</p>
                )}
              </>
            ) : (
              <div className="card p-8 text-center">
                <h2 className="text-2xl font-medium">Nous n'avons pas encore de piste</h2>
                <p className="mx-auto mt-3 max-w-md text-mauve-500">
                  {query.mode === 'name'
                    ? "Ce parfum n'est pas encore dans notre base. Essayez de le décrire par un souvenir ou avec le questionnaire guidé."
                    : 'Essayez avec d’autres notes ou une description un peu plus détaillée.'}
                </p>
                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link to="/recherche?mode=guided" className="btn-secondary">Questionnaire guidé</Link>
                  <Link to="/recherche?mode=memory" className="btn-primary">Décrire un souvenir</Link>
                </div>
              </div>
            )}

            {!profile && result.items.length > 0 && (
              <p className="mt-8 rounded-2xl bg-mauve-50 px-4 py-3 text-center text-sm text-mauve-600">
                <Link to="/inscription" className="font-medium text-cuivre-600 underline-offset-4 hover:underline">Créez un compte gratuit</Link> pour retrouver cette recherche dans votre historique.
              </p>
            )}

            <p className="mt-8 text-center text-sm text-mauve-400">
              Vous êtes conseillère et connaissez un meilleur équivalent ?{' '}
              <Link to="/conseilleres" className="text-cuivre-600 underline-offset-4 hover:underline">Partagez-le</Link>
            </p>
          </>
        )}
      </section>
    </div>
  );
}
