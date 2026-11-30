import { ArrowLeft, ArrowRight, Check, Feather, Gift, Heart, ListChecks, Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { RETAILERS } from '../data/seed';
import { backend } from '../lib/backend';
import { GUIDED_FAMILIES, notesForTier, stripAccents, TIER_LABEL, type Tier } from '../lib/notes';
import { BUDGETS, queryToParams } from '../lib/search';
import type { Budget, DiscontinuedPerfume, SearchContext, SearchQuery } from '../lib/types';
import { FAMILY_COLORS } from '../components/PerfumeVisual';

type Mode = SearchQuery['mode'];

const TABS: { id: Mode; label: string; short: string; icon: typeof Search }[] = [
  { id: 'name', label: 'Par son nom', short: 'Nom', icon: Search },
  { id: 'memory', label: 'Par un souvenir', short: 'Souvenir', icon: Feather },
  { id: 'guided', label: 'Questionnaire guidé', short: 'Guidé', icon: ListChecks },
];

const MEMORY_EXAMPLES = [
  "Réconfortant, comme un fauteuil en cuir près d'un feu de cheminée",
  'Le poudrier de ma grand-mère, doux et un peu rétro',
  "Une sieste à l'ombre d'un figuier, en vacances dans le Sud",
];

export default function SearchPage() {
  const [params] = useSearchParams();
  const initial = (params.get('mode') as Mode) || 'name';
  const [mode, setMode] = useState<Mode>(TABS.some((t) => t.id === initial) ? initial : 'name');

  return (
    <div className="container-s max-w-3xl pb-10 pt-8 md:pt-14">
      <div className="animate-apparition text-center">
        <p className="eyebrow">Recherche</p>
        <h1 className="mt-3 text-4xl font-medium sm:text-5xl">Quel parfum avez-vous perdu&nbsp;?</h1>
        <p className="mx-auto mt-4 max-w-lg text-mauve-500">Choisissez la façon la plus simple pour vous de le décrire. Pas besoin d'être experte.</p>
      </div>

      <div role="tablist" aria-label="Mode de recherche" className="mt-8 grid grid-cols-3 gap-1 rounded-full border border-amande-200 bg-white/80 p-1.5 shadow-doux">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={mode === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setMode(t.id)}
            className={`flex items-center justify-center gap-2 rounded-full px-2 py-2.5 text-sm font-medium transition duration-300 sm:text-[15px] ${
              mode === t.id ? 'bg-mauve-500 text-white shadow-doux' : 'text-mauve-500 hover:text-mauve-800'
            }`}
          >
            <t.icon className="hidden h-4 w-4 sm:block" />
            <span className="sm:hidden">{t.short}</span>
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-6" role="tabpanel" id={`panel-${mode}`} aria-labelledby={`tab-${mode}`}>
        {mode === 'name' && <NameSearch key="name" />}
        {mode === 'memory' && <MemorySearch key="memory" />}
        {mode === 'guided' && <GuidedSearch key="guided" />}
      </div>
    </div>
  );
}

function useGo() {
  const navigate = useNavigate();
  return (q: SearchQuery) => navigate(`/resultats?${queryToParams(q).toString()}`);
}

function NameSearch() {
  const go = useGo();
  const [perfumes, setPerfumes] = useState<DiscontinuedPerfume[]>([]);
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<DiscontinuedPerfume | null>(null);

  useEffect(() => {
    backend.listPerfumes().then(setPerfumes).catch(() => setPerfumes([]));
  }, []);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (text.trim().length < 2) return;
    go({ mode: 'name', text: picked?.name ?? text.trim(), perfumeId: picked?.id });
  }

  return (
    <form onSubmit={submit} className="card animate-apparition p-5 sm:p-8">
      <PerfumeAutocomplete
        perfumes={perfumes}
        value={text}
        onChange={(v) => {
          setText(v);
          setPicked(null);
        }}
        onPick={(p) => {
          setPicked(p);
          setText(`${p.name}, ${p.brand}`);
        }}
      />
      <p className="mt-3 text-sm text-mauve-400">Votre parfum n'apparaît pas ? Lancez quand même la recherche : l'IA tentera de vous aider.</p>
      <button type="submit" disabled={text.trim().length < 2} className="btn-primary mt-7 w-full py-4 text-base">
        Trouver une alternative <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}

function ContextPicker({ value, onChange }: { value: SearchContext; onChange: (v: SearchContext) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {([
        ['self', 'Pour moi', Heart],
        ['gift', 'Pour offrir', Gift],
      ] as const).map(([v, label, Icon]) => (
        <button
          type="button"
          key={v}
          aria-pressed={value === v}
          onClick={() => onChange(value === v ? null : v)}
          className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3.5 text-[15px] transition ${
            value === v ? 'border-cuivre-500 bg-cuivre-100 text-mauve-800' : 'border-amande-300 bg-white text-mauve-600 hover:border-cuivre-300'
          }`}
        >
          <Icon className="h-4 w-4" /> {label}
        </button>
      ))}
    </div>
  );
}

function MemorySearch() {
  const go = useGo();
  const [memory, setMemory] = useState('');
  const [context, setContext] = useState<SearchContext>(null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (memory.trim().length >= 4) go({ mode: 'memory', text: memory.trim(), context });
      }}
      className="card animate-apparition space-y-6 p-5 sm:p-8"
    >
      <div>
        <label htmlFor="memory" className="label">Décrivez votre parfum avec vos mots</label>
        <textarea
          id="memory"
          rows={4}
          className="input resize-none leading-relaxed"
          placeholder="Réconfortant, comme un fauteuil en cuir près d'un feu de cheminée…"
          value={memory}
          onChange={(e) => setMemory(e.target.value)}
          maxLength={500}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {MEMORY_EXAMPLES.map((ex) => (
            <button type="button" key={ex} onClick={() => setMemory(ex)} className="tag text-left transition hover:border-cuivre-400 hover:bg-white">
              {ex}
            </button>
          ))}
        </div>
      </div>
      <fieldset>
        <legend className="label">C'est pour… <span className="font-normal text-mauve-400">(facultatif)</span></legend>
        <ContextPicker value={context} onChange={setContext} />
      </fieldset>
      <button type="submit" disabled={memory.trim().length < 4} className="btn-primary w-full py-4 text-base">
        Traduire mon souvenir <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}

const STEPS = ['Pour qui', 'Son caractère', 'Ses notes', 'Budget', 'Où acheter'];

function GuidedSearch() {
  const go = useGo();
  const [step, setStep] = useState(0);
  const [context, setContext] = useState<SearchContext>(null);
  const [families, setFamilies] = useState<string[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [budget, setBudget] = useState<Budget>(null);
  const [retailers, setRetailers] = useState<string[]>([]);
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const canNext = step !== 1 || families.length > 0 || notes.length > 0;
  const last = step === STEPS.length - 1;

  function finish() {
    go({ mode: 'guided', families, notes, context, budget, retailers });
  }

  return (
    <div className="card animate-apparition p-5 sm:p-8">
      <div className="flex items-center justify-between text-sm text-mauve-500">
        <span>Étape {step + 1} sur {STEPS.length} · {STEPS[step]}</span>
        {step > 1 && !last && <button type="button" onClick={() => setStep(step + 1)} className="underline-offset-4 hover:underline">Passer</button>}
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-amande-200" aria-hidden>
        <div className="h-full rounded-full bg-mousse-400 transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>

      <div className="mt-7 min-h-[16rem]">
        {step === 0 && (
          <fieldset key="s0" className="animate-apparition">
            <legend className="font-serif text-2xl text-mauve-800">Vous cherchez ce parfum…</legend>
            <div className="mt-5"><ContextPicker value={context} onChange={(v) => { setContext(v); if (v) setTimeout(() => setStep(1), 180); }} /></div>
          </fieldset>
        )}

        {step === 1 && (
          <fieldset key="s1" className="animate-apparition">
            <legend className="font-serif text-2xl text-mauve-800">Quel était son caractère ?</legend>
            <p className="mt-1 text-sm text-mauve-500">Plusieurs choix possibles.</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {GUIDED_FAMILIES.map((f) => {
                const on = families.includes(f.id);
                return (
                  <button
                    type="button"
                    key={f.id}
                    aria-pressed={on}
                    onClick={() => setFamilies(toggle(families, f.id))}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${on ? 'border-mauve-500 bg-mauve-50 shadow-doux' : 'border-amande-300 bg-white hover:border-cuivre-300'}`}
                  >
                    <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full ring-2 ring-white" style={{ background: FAMILY_COLORS[f.family] }} aria-hidden />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1 font-medium text-mauve-800">{f.label}{on && <Check className="h-4 w-4 text-mousse-600" />}</span>
                      <span className="block text-xs text-mauve-400">{f.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        {step === 2 && (
          <div key="s2" className="animate-apparition">
            <h2 className="font-serif text-2xl text-mauve-800">Vous souvenez-vous de certaines notes ?</h2>
            <p className="mt-1 text-sm text-mauve-500">Facultatif : même une ou deux aident beaucoup.</p>
            <div className="mt-5"><NotePicker selected={notes} onChange={setNotes} compact /></div>
          </div>
        )}

        {step === 3 && (
          <fieldset key="s3" className="animate-apparition">
            <legend className="font-serif text-2xl text-mauve-800">Quel budget pour le flacon ?</legend>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {BUDGETS.map((b) => (
                <button
                  type="button"
                  key={b.id}
                  aria-pressed={budget === b.id}
                  onClick={() => setBudget(budget === b.id ? null : b.id)}
                  className={`rounded-2xl border px-4 py-3.5 text-left text-[15px] transition ${budget === b.id ? 'border-mauve-500 bg-mauve-50 text-mauve-800 shadow-doux' : 'border-amande-300 bg-white text-mauve-600 hover:border-cuivre-300'}`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-sm text-mauve-400">Sans choix, tous les prix sont affichés.</p>
          </fieldset>
        )}

        {step === 4 && (
          <fieldset key="s4" className="animate-apparition">
            <legend className="font-serif text-2xl text-mauve-800">Où aimez-vous acheter vos parfums ?</legend>
            <p className="mt-1 text-sm text-mauve-500">Facultatif. Nous mettrons en avant les alternatives disponibles dans ces enseignes.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {RETAILERS.map((r) => {
                const on = retailers.includes(r);
                return (
                  <button type="button" key={r} aria-pressed={on} onClick={() => setRetailers(toggle(retailers, r))} className={`chip ${on ? 'chip-on' : 'chip-off'}`}>
                    {on && <Check className="h-3.5 w-3.5" />} {r}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
      </div>

      <div className="mt-8 flex gap-3">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)} className="btn-secondary">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Retour</span>
          </button>
        )}
        <button
          type="button"
          disabled={!canNext || (last && families.length === 0 && notes.length === 0)}
          onClick={() => (last ? finish() : setStep(step + 1))}
          className="btn-primary flex-1 py-4 text-base"
        >
          {last ? 'Voir mes alternatives' : 'Continuer'} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function PerfumeAutocomplete({
  perfumes,
  value,
  onChange,
  onPick,
}: {
  perfumes: DiscontinuedPerfume[];
  value: string;
  onChange: (v: string) => void;
  onPick: (p: DiscontinuedPerfume) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const q = stripAccents(value.trim());
    if (!q) return perfumes.slice(0, 6);
    return perfumes.filter((p) => stripAccents(`${p.name} ${p.brand}`).includes(q)).slice(0, 6);
  }, [perfumes, value]);

  function pick(p: DiscontinuedPerfume) {
    onPick(p);
    setOpen(false);
  }

  return (
    <div className="relative">
      <label htmlFor="perfume-name" className="label">Nom du parfum disparu</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-mauve-400" />
        <input
          ref={inputRef}
          id="perfume-name"
          className="input py-4 pl-12 text-base"
          placeholder="Ex. Ambre de Minuit, Cuir d'Automne…"
          autoComplete="off"
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (!open || !matches.length) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => (a + 1) % matches.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => (a - 1 + matches.length) % matches.length);
            } else if (e.key === 'Enter' && value && !matches.some((m) => `${m.name}, ${m.brand}` === value)) {
              e.preventDefault();
              pick(matches[active]);
            } else if (e.key === 'Escape') setOpen(false);
          }}
        />
        {value && (
          <button type="button" aria-label="Effacer" onClick={() => { onChange(''); inputRef.current?.focus(); }} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-mauve-400 hover:bg-amande-100">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {open && matches.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-amande-200 bg-white py-1.5 shadow-flotte">
          {!value.trim() && <li className="px-4 pb-1 pt-1.5 text-xs uppercase tracking-wider text-mauve-400">Parfums de notre base</li>}
          {matches.map((p, i) => (
            <li
              key={p.id}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(p); }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-baseline justify-between gap-3 px-4 py-2.5 ${i === active ? 'bg-lin-200' : ''}`}
            >
              <span>
                <span className="font-medium text-mauve-800">{p.name}</span>
                <span className="text-mauve-500">, {p.brand}</span>
              </span>
              <span className="shrink-0 text-xs text-mauve-400">{p.year_discontinued ? `arrêté en ${p.year_discontinued}` : 'reformulé'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function NotePicker({ selected, onChange, compact = false }: { selected: string[]; onChange: (n: string[]) => void; compact?: boolean }) {
  const toggle = (n: string) => onChange(selected.includes(n) ? selected.filter((x) => x !== n) : [...selected, n]);
  const tiers: Tier[] = ['top', 'heart', 'base'];
  return (
    <div className="space-y-5">
      {selected.length > 0 && (
        <button type="button" onClick={() => onChange([])} className="text-sm text-cuivre-600 underline-offset-4 hover:underline">
          Tout effacer ({selected.length})
        </button>
      )}
      {tiers.map((tier) => (
        <fieldset key={tier}>
          <legend className={`mb-2.5 font-serif text-mauve-800 ${compact ? 'text-lg' : 'text-xl'}`}>{TIER_LABEL[tier]}</legend>
          <div className="flex flex-wrap gap-1.5">
            {notesForTier(tier).map((n) => {
              const on = selected.includes(n.label);
              return (
                <button type="button" key={n.label} aria-pressed={on} onClick={() => toggle(n.label)} className={`chip py-1 ${on ? 'chip-on' : 'chip-off'}`}>
                  {on && <Check className="h-3.5 w-3.5" />} {n.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
