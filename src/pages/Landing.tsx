import { ArrowRight, BadgeCheck, Feather, Gift, ListChecks, Search, Sparkles, Store, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Volute } from '../components/Logo';
import PerfumeVisual from '../components/PerfumeVisual';

const STEPS = [
  { icon: Search, title: 'Décrivez', text: "Son nom, un souvenir (« comme un fauteuil en cuir près d'un feu de cheminée ») ou quelques questions guidées." },
  { icon: Sparkles, title: 'Découvrez', text: 'Vos mots deviennent des notes olfactives, comparées aux parfums vendus aujourd’hui.' },
  { icon: Store, title: 'Retrouvez', text: '3 à 5 alternatives avec leur ressemblance, une explication, une fourchette de prix et où les acheter.' },
];

export default function Landing() {
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-10 h-72 w-72 animate-volute rounded-full bg-amande-300/60 blur-3xl" />
          <div className="absolute right-[-6rem] top-40 h-80 w-80 animate-volute rounded-full bg-cuivre-300/30 blur-3xl [animation-delay:-3s]" />
        </div>
        <div className="container-s relative grid items-center gap-10 pb-16 pt-10 md:grid-cols-[1.15fr_1fr] md:pb-24 md:pt-20">
          <div className="animate-apparition">
            <p className="font-script text-2xl text-cuivre-600 sm:text-3xl">Retrouver les senteurs d'autrefois</p>
            <h1 className="mt-3 text-[2.6rem] font-medium leading-[1.06] sm:text-6xl lg:text-[4.2rem]">
              Votre parfum a disparu&nbsp;? Retrouvez son <em className="text-mauve-500">accord</em>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-mauve-500">
              Accord Perdu vous propose des alternatives actuelles à un parfum arrêté ou reformulé, à partir de son nom ou d'un
              simple souvenir. Des recommandations de conseillères en parfumerie, complétées par l'IA.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/recherche" className="btn-primary px-7 py-4 text-base">
                Rechercher un parfum <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/recherche?mode=guided" className="btn-secondary px-7 py-4 text-base">Je ne connais pas son nom</Link>
            </div>
          </div>

          <div className="relative mx-auto h-[330px] w-full max-w-sm animate-apparition [animation-delay:150ms] sm:h-[420px]">
            <Volute className="absolute -left-6 top-0 h-32 w-64 text-mauve-300" />
            <div className="absolute left-0 top-10 h-52 w-40 -rotate-6 overflow-hidden rounded-[2rem] shadow-flotte sm:h-64 sm:w-52">
              <PerfumeVisual name="Cuir d'Automne" notes={['cuir', 'bouleau fumé', 'vanille']} muted />
              <span className="absolute bottom-3 left-3 rounded-full bg-white/85 px-2.5 py-1 text-[11px] text-mauve-600">Arrêté en 2019</span>
            </div>
            <div className="absolute bottom-0 right-0 h-60 w-44 rotate-3 overflow-hidden rounded-[2rem] shadow-flotte sm:h-72 sm:w-56">
              <PerfumeVisual name="Braise Lente" notes={['cuir', 'bois de gaïac', 'vanille']} />
              <span className="absolute bottom-3 left-3 rounded-full bg-mousse-400 px-2.5 py-1 text-[11px] font-medium text-white">En vente</span>
            </div>
            <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/95 px-4 py-2 text-sm shadow-flotte">
              <span className="font-serif text-xl font-semibold text-mauve-800">88&nbsp;%</span>
              <span className="ml-2 text-mauve-500">de ressemblance</span>
            </div>
          </div>
        </div>
      </section>

      {/* TROIS FAÇONS DE CHERCHER */}
      <section className="container-s -mt-4 pb-6">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            [Search, 'Par son nom', 'Ambre de Minuit, Iris Poudré…', '/recherche?mode=name'],
            [Feather, 'Par un souvenir', 'Une image, une émotion, un lieu', '/recherche?mode=memory'],
            [ListChecks, 'Questionnaire guidé', '5 questions, aucune connaissance requise', '/recherche?mode=guided'],
          ].map(([Icon, t, d, to]) => {
            const I = Icon as typeof Search;
            return (
              <Link key={t as string} to={to as string} className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-flotte">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-mauve-500 text-white"><I className="h-5 w-5" /></span>
                <span className="min-w-0">
                  <span className="block font-medium text-mauve-800">{t as string}</span>
                  <span className="block text-sm text-mauve-500">{d as string}</span>
                </span>
                <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-mauve-300 transition group-hover:translate-x-0.5 group-hover:text-cuivre-500" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* COMMENT ÇA MARCHE */}
      <section id="comment" className="scroll-mt-20 py-16 md:py-24">
        <div className="container-s">
          <p className="eyebrow text-center">Comment ça marche</p>
          <h2 className="mx-auto mt-3 max-w-2xl text-center text-4xl font-medium sm:text-5xl">De votre souvenir à un flacon en vente aujourd'hui</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="card relative p-7 transition duration-500 hover:-translate-y-1 hover:shadow-flotte">
                <span className="absolute right-6 top-5 font-serif text-5xl text-amande-300">{i + 1}</span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mousse-100 text-mousse-700"><s.icon className="h-5 w-5" /></span>
                <h3 className="mt-6 text-2xl font-medium">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-mauve-500">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CONFIANCE */}
      <section className="border-y border-amande-200 bg-white/60 py-16 md:py-24">
        <div className="container-s grid items-center gap-10 md:grid-cols-2">
          <div>
            <p className="eyebrow">Pourquoi nous faire confiance</p>
            <h2 className="mt-3 text-4xl font-medium leading-tight sm:text-5xl">La mémoire des conseillères, l'IA en renfort</h2>
            <p className="mt-6 text-lg leading-relaxed text-mauve-500">
              En boutique, il est rare de tomber sur la personne qui a connu votre parfum. Accord Perdu rassemble ce savoir : des
              conseillères vérifiées partagent les équivalents qu'elles recommandent, et chaque proposition est relue avant publication.
            </p>
          </div>
          <ul className="space-y-3">
            {[
              [BadgeCheck, 'bg-mousse-100 text-mousse-700', 'Vérifié par des conseillères', 'Les alternatives confirmées par des professionnelles passent toujours en premier, avec le nombre de confirmations.'],
              [Sparkles, 'bg-amande-200 text-mauve-700', "L'IA, clairement signalée", "Quand la base ne connaît pas encore votre parfum, l'IA propose des pistes marquées « non vérifiées »."],
              [Gift, 'bg-cuivre-100 text-cuivre-700', 'Pensé pour offrir', 'Partagez une idée cadeau en un geste, avec la fourchette de prix et les enseignes.'],
            ].map(([Icon, cls, t, d]) => {
              const I = Icon as typeof BadgeCheck;
              return (
                <li key={t as string} className="card flex gap-4 p-5">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${cls as string}`}><I className="h-5 w-5" /></span>
                  <div>
                    <h3 className="font-sans text-base font-semibold text-mauve-800">{t as string}</h3>
                    <p className="mt-1 leading-relaxed text-mauve-500">{d as string}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* CONSEILLÈRES */}
      <section className="container-s mt-16 md:mt-24">
        <div className="relative overflow-hidden rounded-4xl bg-mauve-500 px-6 py-12 text-white sm:px-12 md:py-16">
          <Volute className="pointer-events-none absolute -right-8 bottom-0 h-44 w-96 text-mauve-300/50" />
          <div className="relative max-w-2xl">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-amande-300"><UserRound className="h-4 w-4" /> Pour les professionnelles</p>
            <h2 className="mt-3 text-4xl font-medium leading-tight !text-white sm:text-5xl">Vous êtes conseillère en parfumerie ? Contribuez.</h2>
            <p className="mt-5 text-lg leading-relaxed text-mauve-100">
              Partagez les équivalents que vous recommandez au comptoir. Votre expertise aide des milliers de personnes à retrouver un parfum qui compte pour elles.
            </p>
            <Link to="/conseilleres" className="btn mt-8 bg-mousse-400 text-white hover:-translate-y-0.5 hover:bg-mousse-500">
              Proposer ma candidature <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
