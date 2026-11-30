// Mesure d'audience anonyme (recherches, clics vers les marques) : informée, avec possibilité de refuser.
const KEY = 'accord-perdu-stats';
export type StatsChoice = 'accepted' | 'refused' | null;

export function getStatsChoice(): StatsChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'accepted' || v === 'refused' ? v : null;
  } catch {
    return null;
  }
}

export function setStatsChoice(v: Exclude<StatsChoice, null>) {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* stockage indisponible */
  }
}

/** Les mesures anonymes sont actives sauf refus explicite. */
export const statsAllowed = () => getStatsChoice() !== 'refused';
