import { Plus, X } from 'lucide-react';
import { useId, useState } from 'react';
import { canonicalNote, NOTES } from '../lib/notes';

/** Saisie de notes olfactives sous forme d'étiquettes, avec suggestions. */
export default function TagInput({
  id,
  value,
  onChange,
  suggestions = [],
  placeholder = 'Ajouter une note puis Entrée',
}: {
  id?: string;
  value: string[];
  onChange: (v: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
}) {
  const [text, setText] = useState('');
  const listId = useId();
  const add = (raw: string) => {
    const n = canonicalNote(raw);
    if (n && !value.includes(n)) onChange([...value, n]);
    setText('');
  };
  const rest = suggestions.filter((s) => !value.includes(s));
  return (
    <div>
      <div className="flex min-h-[52px] flex-wrap items-center gap-1.5 rounded-2xl border border-amande-300 bg-white px-3 py-2 focus-within:border-cuivre-400 focus-within:ring-4 focus-within:ring-cuivre-300/25">
        {value.map((n) => (
          <span key={n} className="inline-flex items-center gap-1 rounded-full bg-cuivre-500 py-1 pl-3 pr-1.5 text-sm text-white">
            {n}
            <button type="button" aria-label={`Retirer ${n}`} onClick={() => onChange(value.filter((x) => x !== n))} className="rounded-full p-0.5 hover:bg-white/20">
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        <input
          id={id}
          list={listId}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ',') && text.trim()) {
              e.preventDefault();
              add(text);
            } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={() => text.trim() && add(text)}
          placeholder={value.length ? '' : placeholder}
          className="min-w-[8rem] flex-1 bg-transparent py-1 text-[15px] outline-none placeholder:text-mauve-400/70"
        />
        <datalist id={listId}>
          {NOTES.map((n) => <option key={n.label} value={n.label} />)}
        </datalist>
      </div>
      {rest.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {rest.map((s) => (
            <button type="button" key={s} onClick={() => add(s)} className="inline-flex items-center gap-1 rounded-full border border-dashed border-amande-300 px-2.5 py-1 text-xs text-mauve-500 hover:border-cuivre-400 hover:text-mauve-800">
              <Plus className="h-3 w-3" /> {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
