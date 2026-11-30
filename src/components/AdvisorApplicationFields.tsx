import { Check } from 'lucide-react';
import { GUIDED_FAMILIES } from '../lib/notes';
import type { AdvisorApplication } from '../lib/types';

export const SHOP_TYPES = ['Parfumerie indépendante', 'Chaîne de parfumeries', 'Grand magasin', 'Boutique de marque', 'Autre'];

export const emptyApplication = (): AdvisorApplication => ({ shop_name: '', city: '', shop_type: [], specialties: [], years_experience: null, message: '' });

/** Champs de candidature conseillère (cases à cocher et à remplir). */
export default function AdvisorApplicationFields({ value, onChange }: { value: AdvisorApplication; onChange: (v: AdvisorApplication) => void }) {
  const set = <K extends keyof AdvisorApplication>(k: K, v: AdvisorApplication[K]) => onChange({ ...value, [k]: v });
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="app-shop">Boutique où vous exercez</label>
          <input id="app-shop" className="input" required maxLength={120} value={value.shop_name} onChange={(e) => set('shop_name', e.target.value)} placeholder="Ex. Parfumerie du Capitole" />
        </div>
        <div>
          <label className="label" htmlFor="app-city">Ville</label>
          <input id="app-city" className="input" required maxLength={80} value={value.city} onChange={(e) => set('city', e.target.value)} />
        </div>
      </div>
      <fieldset>
        <legend className="label">Type d'enseigne</legend>
        <div className="flex flex-wrap gap-1.5">
          {SHOP_TYPES.map((t) => {
            const on = value.shop_type.includes(t);
            return (
              <label key={t} className={`chip cursor-pointer py-1 ${on ? 'chip-on' : 'chip-off'}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => set('shop_type', toggle(value.shop_type, t))} />
                {on && <Check className="h-3.5 w-3.5" />} {t}
              </label>
            );
          })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Vos spécialités olfactives</legend>
        <div className="flex flex-wrap gap-1.5">
          {GUIDED_FAMILIES.map((f) => {
            const on = value.specialties.includes(f.id);
            return (
              <label key={f.id} className={`chip cursor-pointer py-1 ${on ? 'chip-on' : 'chip-off'}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => set('specialties', toggle(value.specialties, f.id))} />
                {on && <Check className="h-3.5 w-3.5" />} {f.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="sm:w-1/2">
        <label className="label" htmlFor="app-years">Années d'expérience</label>
        <input id="app-years" className="input" type="number" min={0} max={60} inputMode="numeric" value={value.years_experience ?? ''} onChange={(e) => set('years_experience', e.target.value === '' ? null : Math.max(0, Number(e.target.value)))} />
      </div>
      <div>
        <label className="label" htmlFor="app-msg">Un mot pour l'équipe <span className="font-normal text-mauve-400">(facultatif)</span></label>
        <textarea id="app-msg" className="input resize-none" rows={2} maxLength={500} value={value.message} onChange={(e) => set('message', e.target.value)} />
      </div>
    </div>
  );
}
