import { ArrowRight, Feather, Search, Sparkles, UserRound, Wind } from 'lucide-react';
import { Link } from 'react-router-dom';
import PerfumeVisual from '../components/PerfumeVisual';

const STEPS = [
  {
    icon: Feather,
    title: 'Décrivez',
    text: "Son nom, quelques notes, ou simplement un souvenir : « réconfortant, comme un fauteuil en cuir près d'un feu de cheminée ».",
  },
  {
    icon: Wind,
    title: 'Découvrez',
    text: 'Sillage traduit vos mots en notes olfactives et cherche les parfums actuels qui en sont les plus proches.',
  },
  {
    icon: Search,
    title: 'Retrouvez',
    text: 'Comparez 3 à 5 alternatives avec leur pourcentage de ressemblance, une explication claire et le lien vers la marque.',
  },
];

export default function Landing() {
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-10 h-72 w-72 animate-volute rounded-full bg-poudre-200/50 blur-3xl" />
          <div className="absolute right-[-6rem] top-40 h-80 w-80 animate-volute rounded-full bg-ambre-300/30 blur-3xl [animation-delay:-3s]" />
        </div>
        <div className="container-s relative grid items-center gap-12 pb-20 pt-14 md:grid-cols-[1.15fr_1fr] md:pb-28 md:pt-24">
          <div className="animate-apparition">
            <p className="eyebrow">Parfums arrêtés ou reformulés</p>
            <h1 className="mt-4 text-[2.7rem] font-medium leading-[1.05] sm:text-6xl lg:text-7xl">
              Retrouvez le parfum que vous pensiez <em className="font-normal text-ambre-600">perdu</em>.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-brun-500">
              Sillage vous propose des alternatives actuelles à votre parfum disparu, à partir de son nom, de ses notes ou
              d'un simple souvenir. Des recommandations de conseillères en parfumerie, complétées par l'IA.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to="/recherche" className="btn-primary px-7 py-4 text-base">
                Retrouver mon parfum <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#comment" className="btn-ghost px-7 py-4 text-base">Comment ça marche</a>
            </div>
          </div>

          <div className="relative mx-auto h-[340px] w-full max-w-sm animate-apparition [animation-delay:150ms] sm:h-[420px]">
            <div className="absolute left-0 top-6 h-56 w-44 -rotate-6 overflow-hidden rounded-[2rem] shadow-flotte sm:h-64 sm:w-52">
              <PerfumeVisual name="Ambre de Minuit" notes={['ambre', 'vanille', 'benjoin']} muted />
            </div>
            <div className="absolute bottom-0 right-0 h-64 w-48 rotate-3 overflow-hidden rounded-[2rem] shadow-flotte sm:h-72 sm:w-56">
              <PerfumeVisual name="Ambre Nu" notes={['ambre', 'bergamote', 'vanille']} />
            </div>
            <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90 px-4 py-2 text-sm shadow-flotte backdrop-blur">
              <span className="font-serif text-xl font-semibold text-brun-800">91&nbsp;%</span>
              <span className="ml-2 text-brun-500">de ressemblance</span>
            </div>
          </div>
        </div>
      </section>

      {/* COMMENT ÇA MARCHE */}
      <section id="comment" className="scroll-mt-20 border-y border-sable-200/70 bg-white/50 py-20 md:py-28">
        <div className="container-s">
          <p className="eyebrow text-center">Comment ça marche</p>
          <h2 className="mx-auto mt-3 max-w-2xl text-center text-4xl font-medium sm:text-5xl">Trois étapes pour retrouver votre sillage</h2>
          <ol className="mt-14 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="card relative p-8 transition duration-500 hover:-translate-y-1 hover:shadow-flotte">
                <span className="absolute right-7 top-6 font-serif text-5xl text-sable-300">{i + 1}</span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-poudre-100 text-ambre-600">
                  <s.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-6 text-2xl font-medium">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-brun-500">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* POURQUOI SILLAGE */}
      <section className="py-20 md:py-28">
        <div className="container-s grid items-center gap-12 md:grid-cols-2">
          <div>
            <p className="eyebrow">Pourquoi Sillage</p>
            <h2 className="mt-3 text-4xl font-medium leading-tight sm:text-5xl">La mémoire des conseillères, la patience de l'IA</h2>
            <p className="mt-6 text-lg leading-relaxed text-brun-500">
              En boutique, il est rare de tomber sur la personne qui a connu votre parfum. Sillage rassemble ce savoir : des
              conseillères en parfumerie partagent les équivalents qu'elles recommandent, et chaque proposition est relue avant
              publication.
            </p>
          </div>
          <div className="space-y-4">
            <div className="card flex gap-5 p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-poudre-100 text-brun-700"><UserRound className="h-5 w-5" /></span>
              <div>
                <h3 className="font-sans text-base font-semibold text-brun-800">D'abord, l'expertise humaine</h3>
                <p className="mt-1 leading-relaxed text-brun-500">Les recommandations des conseillères apparaissent toujours en premier, avec le badge « Recommandé par une conseillère ».</p>
              </div>
            </div>
            <div className="card flex gap-5 p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sable-100 text-brun-700"><Sparkles className="h-5 w-5" /></span>
              <div>
                <h3 className="font-sans text-base font-semibold text-brun-800">Ensuite, l'IA en complément</h3>
                <p className="mt-1 leading-relaxed text-brun-500">Quand la base ne connaît pas encore votre parfum, l'IA traduit vos souvenirs en notes et propose des pistes, clairement signalées comme « Suggestion IA ».</p>
              </div>
            </div>
            <div className="card flex gap-5 p-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ambre-300/25 text-brun-700"><Feather className="h-5 w-5" /></span>
              <div>
                <h3 className="font-sans text-base font-semibold text-brun-800">Des mots simples</h3>
                <p className="mt-1 leading-relaxed text-brun-500">« Même fond ambré et boisé, un peu plus frais en tête » : chaque résultat explique ce qui ressemble et ce qui change.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONSEILLÈRES */}
      <section className="container-s">
        <div className="relative overflow-hidden rounded-4xl bg-brun-700 px-6 py-14 text-creme-50 sm:px-12 md:py-20">
          <div aria-hidden className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-ambre-500/25 blur-3xl" />
          <div aria-hidden className="absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-poudre-300/20 blur-3xl" />
          <div className="relative max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ambre-300">Pour les professionnelles</p>
            <h2 className="mt-3 text-4xl font-medium leading-tight !text-creme-50 sm:text-5xl">Vous êtes conseillère en parfumerie ? Contribuez.</h2>
            <p className="mt-5 text-lg leading-relaxed text-creme-200/90">
              Partagez les équivalents que vous recommandez au comptoir. Votre expertise aide des milliers de personnes à
              retrouver un parfum qui compte pour elles.
            </p>
            <Link to="/conseilleres" className="btn mt-8 bg-creme-50 text-brun-800 hover:-translate-y-0.5 hover:bg-white">
              Créer mon compte conseillère <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
