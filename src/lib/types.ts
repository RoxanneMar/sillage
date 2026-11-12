export type Role = 'user' | 'advisor' | 'admin';
export type ContributionStatus = 'pending' | 'approved' | 'rejected';
export type AlternativeSource = 'advisor' | 'ai';

export interface DiscontinuedPerfume {
  id: string;
  name: string;
  brand: string;
  year_discontinued: number | null;
  description: string;
  notes_top: string[];
  notes_heart: string[];
  notes_base: string[];
  image_url: string | null;
  status: ContributionStatus;
  created_by: string | null;
}

export interface Alternative {
  id: string;
  discontinued_perfume_id: string | null;
  name: string;
  brand: string;
  similarity_percent: number;
  explanation: string;
  common_notes: string[];
  brand_url: string | null;
  image_url: string | null;
  source: AlternativeSource;
  status: ContributionStatus;
  contributor_id: string | null;
  contributor_name: string | null;
  created_at: string;
  /** Uniquement pour les suggestions IA : l'IA signale qu'elle n'est pas sûre. */
  uncertain?: boolean;
}

export interface Profile {
  id: string;
  role: Role;
  display_name: string | null;
  email?: string | null;
}

export type SearchContext = 'self' | 'gift' | null;

export type SearchQuery =
  | { mode: 'name'; text: string; perfumeId?: string }
  | { mode: 'notes'; notes: string[] }
  | { mode: 'memory'; text: string; context: SearchContext };

export interface ResultItem {
  alternative: Alternative;
  /** Parfum disparu auquel cette alternative se rapporte (si connu). */
  target: DiscontinuedPerfume | null;
}

export interface SearchResult {
  query: SearchQuery;
  matchedPerfume: DiscontinuedPerfume | null;
  interpretedNotes: string[];
  interpretationSummary: string | null;
  items: ResultItem[];
  aiUsed: boolean;
  aiNotice: string | null;
}

export interface NewDiscontinuedInput {
  name: string;
  brand: string;
  year_discontinued: number | null;
  description: string;
  notes_top: string[];
  notes_heart: string[];
  notes_base: string[];
}

export interface NewAlternativeInput {
  discontinued_perfume_id: string;
  name: string;
  brand: string;
  brand_url: string;
  similarity_percent: number;
  explanation: string;
  common_notes: string[];
}

export type AlternativePatch = Partial<
  Pick<Alternative, 'name' | 'brand' | 'brand_url' | 'similarity_percent' | 'explanation' | 'common_notes' | 'status'>
>;

export interface ContributionRow {
  alternative: Alternative;
  perfume: DiscontinuedPerfume | null;
}

export interface AiSuggestRequest {
  perfume: DiscontinuedPerfume | null;
  freeName?: string;
  notes: string[];
  context: SearchContext;
  exclude: { name: string; brand: string }[];
  count: number;
}
