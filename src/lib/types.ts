export type Role = 'user' | 'advisor' | 'admin';
export type ContributionStatus = 'pending' | 'approved' | 'rejected';
export type AlternativeSource = 'advisor' | 'ai';
export type AdvisorStatus = 'none' | 'pending' | 'approved' | 'rejected';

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
  /** Fourchette de prix indicative, en euros */
  price_min: number | null;
  price_max: number | null;
  /** Où l'acheter (enseignes) */
  where_to_buy: string[];
  source: AlternativeSource;
  status: ContributionStatus;
  contributor_id: string | null;
  contributor_name: string | null;
  /** Nombre de conseillères qui confirment cette alternative (en plus de l'autrice) */
  endorsement_count: number;
  created_at: string;
  /** Uniquement pour les suggestions IA : l'IA signale qu'elle n'est pas sûre. */
  uncertain?: boolean;
}

export interface AdvisorApplication {
  shop_name: string;
  city: string;
  shop_type: string[];
  specialties: string[];
  years_experience: number | null;
  message: string;
}

export interface Profile {
  id: string;
  role: Role;
  display_name: string | null;
  email?: string | null;
  advisor_status: AdvisorStatus;
  advisor_application: AdvisorApplication | null;
  consent_at: string | null;
  created_at: string;
}

export type SearchContext = 'self' | 'gift' | null;
export type Budget = 'lt50' | '50-100' | '100-150' | 'gt150' | null;

export type SearchQuery =
  | { mode: 'name'; text: string; perfumeId?: string }
  | { mode: 'memory'; text: string; context: SearchContext }
  | { mode: 'guided'; families: string[]; notes: string[]; context: SearchContext; budget: Budget; retailers: string[] };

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
  price_min: number | null;
  price_max: number | null;
  where_to_buy: string[];
}

export type AlternativePatch = Partial<
  Pick<
    Alternative,
    'name' | 'brand' | 'brand_url' | 'similarity_percent' | 'explanation' | 'common_notes' | 'status' | 'price_min' | 'price_max' | 'where_to_buy'
  >
>;

export interface ContributionRow {
  alternative: Alternative;
  perfume: DiscontinuedPerfume | null;
}

/** Proposition de modification d'une fiche de parfum disparu par une conseillère. */
export interface PerfumeEdit {
  id: string;
  perfume_id: string;
  changes: Partial<NewDiscontinuedInput>;
  proposed_by: string | null;
  proposed_by_name: string | null;
  status: ContributionStatus;
  created_at: string;
}

export interface PerfumeEditRow {
  edit: PerfumeEdit;
  perfume: DiscontinuedPerfume | null;
}

export interface SavedSearch {
  id: string;
  query: SearchQuery;
  label: string;
  created_at: string;
}

export interface AiSuggestRequest {
  perfume: DiscontinuedPerfume | null;
  freeName?: string;
  notes: string[];
  context: SearchContext;
  exclude: { name: string; brand: string }[];
  count: number;
}

export interface AdminStats {
  searches: { total: number; last7: number; last30: number; byMode: Record<string, number>; perDay: { day: string; count: number }[] };
  accounts: { users: number; advisors: number; advisorsPending: number; last30: number };
  clicks: { total: number; last30: number };
  feedback: { helpful: number; notHelpful: number };
  topPerfumes: { name: string; count: number }[];
  pending: { alternatives: number; perfumes: number; edits: number; advisors: number };
}
