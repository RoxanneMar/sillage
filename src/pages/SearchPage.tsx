import { ArrowRight, Check, Feather, Gift, Heart, Layers, Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { backend } from '../lib/backend';
import { notesForTier, stripAccents, TIER_LABEL, type Tier } from '../lib/notes';
import { queryToParams } from '../lib/search';
import type { DiscontinuedPerfume, SearchContext, SearchQuery } from '../lib/types';

type Mode = SearchQuery['mode'];

const TABS: { id: Mode; label: string; short: string; icon: typeof Search }[] = [
  { id: 'name', label: 'Par nom', short: 'Nom', icon: Search },
  { id: 'notes', label: 'Par notes olfactives', short: 'Notes', icon: Layers },
  { id: 'memory', label: 'Par souvenir ou émotion', short: 'Souvenir', icon: Feather },
];

const MEMORY_EXAMPLES = [
  "Réconfortant, comme un fauteuil en cuir près d'un feu de cheminée",
  'Le poudrier de ma grand-mère, doux et un peu rétro',
  "Une sieste à l'ombre d'un figuier, en vacances dans le Sud",
  "L'encens d'une vieille église en pierre",
];

export default function SearchPage() {
  const [params] = useSearchParams();
  const initial = (params.get('mode') as Mode) || 'name';
  const [mode, setMode] = useState<Mode>(TABS.some((t) => t.id === initial) ? initial : 'name');
  const navigate = useNavigate();

  // Par nom
  const [perfumes, setPerfumes] = useState<DiscontinuedPerfume[]>([]);
  const [nameText, setNameText] = useState('');
  const [picked, setPicked] = useState<DiscontinuedPerfume | null>(null);
  // Par notes
  const [notes, setNotes] = useState<string[]>([]);
  // Par souvenir
  const [memory, setMemory] = useState('');
  const [context, setContext] = useState<SearchContext>(null);

  useEffect(() => {
    backend.listPerfumes().then(setPerfumes).catch(() => setPerfumes([]));
  }, []);

  const canSubmit =
    (mode === 'name' && nameText.trim().length >= 2) ||
    (mode === 'notes' && notes.length > 0) ||
    (mode === 'memory' && memory.trim().length >= 4);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    const q: SearchQuery =
      mode === 'name'
        ? { mode, text: picked?.name ?? nameText.trim(), perfumeId: picked?.id }
        : mode === 'notes'
          ? { mode, notes }
          : { mode, text: memory.trim(), context };
    navigate(`/resultats?${queryToParams(q).toString()}`);
  }

  return (
    <div className="container-s max-w-3xl pb-10 pt-10 md:pt-16">
      <div className="animate-apparition text-center">
        <p className="eyebrow">Recherche</p>
        <h1 className="mt-3 text-4xl font-medium sm:text-5xl">Quel parfum cherchez-vous&nbsp;?</h1>
        <p className="mx-auto mt-4 max-w-lg text-brun-500">Choisissez la façon la plus simple pour vous de le décrire. Vous n'avez pas besoin d'être expert.</p>
      </div>

      <div role="tablist" aria-label="Mode de recherche" className="mt-10 grid grid-cols-3 gap-1 rounded-full border border-sable-200 bg-white/70 p-1.5 shadow-doux">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={mode === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => setMode(t.id)}
            className={`flex items-center justify-center gap-2 rounded-full px-2 py-2.5 text-sm font-medium transition duration-300 sm:text-[15px] ${
              mode === t.id ? 'bg-brun-700 text-creme-50 shadow-doux' : 'text-brun-500 hover:text-brun-800'
            }`}
          >
            <t.icon className="hidden h-4 w-4 sm:block" />
            <span className="sm:hidden">{t.short}</span>
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="card mt-6 p-5 sm:p-8" role="tabpanel" id={`panel-${mode}`} aria-labelledby={`tab-${mode}`}>
        {mode === 'name' && (
          <div key="name" className="animate-apparition">
            <PerfumeAutocomplete
              perfumes={perfumes}
              value={nameText}
              onChange={(v) => {
                setNameText(v);
                setPicked(null);
              }}
              onPick={(p) => {
                setPicked(p);
                setNameText(`${p.name}, ${p.brand}`);
              }}
            />
            <p className="mt-3 text-sm text-brun-400">
              Votre parfum n'apparaît pas ? Lancez quand même la recherche : l'IA tentera de vous aider.
            </p>
          </div>
        )}

        {mode === 'notes' && <NotePicker key="notes" selected={notes} onChange={setNotes} />}

        {mode === 'memory' && (
          <div key="memory" className="animate-apparition space-y-6">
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
                  <button type="button" key={ex} onClick={() => setMemory(ex)} className="tag text-left transition hover:border-ambre-400 hover:bg-white">
                    {ex}
                  </button>
                ))}
              </div>
            </div>
            <fieldset>
              <legend className="label">C'est pour… <span className="font-normal text-brun-400">(facultatif)</span></legend>
              <div className="grid grid-cols-2 gap-3">
                {([
                  ['self', 'Pour moi', Heart],
                  ['gift', 'Pour offrir', Gift],
                ] as const).map(([v, label, Icon]) => (
                  <button
                    type="button"
                    key={v}
                    aria-pressed={context === v}
                    onClick={() => setContext(context === v ? null : v)}
                    className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-[15px] transition ${
                      context === v ? 'border-ambre-400 bg-ambre-300/15 text-brun-800' : 'border-sable-300 bg-white text-brun-600 hover:border-ambre-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {label}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        )}

        <button type="submit" disabled={!canSubmit} className="btn-primary mt-8 w-full py-4 text-base">
          Trouver une alternative <ArrowRight className="h-4 w-4" />
        </button>
      </form>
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
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-brun-400" />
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
          <button type="button" aria-label="Effacer" onClick={() => { onChange(''); inputRef.current?.focus(); }} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-brun-400 hover:bg-sable-100">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {open && matches.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-2 w-full animate-apparition overflow-hidden rounded-2xl border border-sable-200 bg-white py-1.5 shadow-flotte [animation-duration:.25s]">
          {!value.trim() && <li className="px-4 pb-1 pt-1.5 text-xs uppercase tracking-wider text-brun-400">Parfums de notre base</li>}
          {matches.map((p, i) => (
            <li
              key={p.id}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(p); }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-baseline justify-between gap-3 px-4 py-2.5 ${i === active ? 'bg-creme-200' : ''}`}
            >
              <span>
                <span className="font-medium text-brun-800">{p.name}</span>
                <span className="text-brun-500">, {p.brand}</span>
              </span>
              <span className="shrink-0 text-xs text-brun-400">{p.year_discontinued ? `arrêté en ${p.year_discontinued}` : 'reformulé'}</span>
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
    <div className="animate-apparition space-y-6">
      {!compact && (
        <p className="text-brun-500">
          Sélectionnez les notes dont vous vous souvenez. Même deux ou trois suffisent.
          {selected.length > 0 && (
            <button type="button" onClick={() => onChange([])} className="ml-2 text-sm text-ambre-600 underline-offset-4 hover:underline">
              Tout effacer ({selected.length})
            </button>
          )}
        </p>
      )}
      {tiers.map((tier) => (
        <fieldset key={tier}>
          <legend className="mb-3 font-serif text-xl font-medium text-brun-800">{TIER_LABEL[tier]}</legend>
          <div className="flex flex-wrap gap-2">
            {notesForTier(tier).map((n) => {
              const on = selected.includes(n.label);
              return (
                <button
                  type="button"
                  key={n.label}
                  aria-pressed={on}
                  onClick={() => toggle(n.label)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition duration-200 ${
                    on ? 'border-ambre-500 bg-ambre-500 text-white shadow-doux' : 'border-sable-300 bg-white text-brun-600 hover:border-ambre-300 hover:bg-creme-50'
                  }`}
                >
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
