import type {
  AdminStats,
  AdvisorApplication,
  AdvisorStatus,
  AiSuggestRequest,
  Alternative,
  AlternativePatch,
  ContributionRow,
  ContributionStatus,
  DiscontinuedPerfume,
  NewAlternativeInput,
  NewDiscontinuedInput,
  PerfumeEditRow,
  Profile,
  SavedSearch,
  SearchQuery,
} from '../types';

export interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
  /** Consentement explicite aux conditions et à la politique de confidentialité (RGPD) */
  consent: boolean;
  /** Candidature conseillère (validée ensuite par l'admin) */
  advisorApplication?: AdvisorApplication;
}

export interface AdvisorRow {
  profile: Profile;
}

/**
 * Contrat d'accès aux données. Deux implémentations :
 * - SupabaseBackend (production) ;
 * - DemoBackend (localStorage, aucune dépendance) pour tester l'app sans serveur.
 * La future version Pro (boutiques, stock, fiches clients) viendra s'ajouter derrière un nouveau rôle.
 */
export interface Backend {
  readonly mode: 'demo' | 'supabase';

  // Public
  listPerfumes(): Promise<DiscontinuedPerfume[]>;
  getPerfume(id: string): Promise<DiscontinuedPerfume | null>;
  listApprovedAlternatives(perfumeIds?: string[]): Promise<Alternative[]>;
  logSearch(queryType: string, queryText: string, perfumeId: string | null): Promise<void>;
  sendFeedback(alternativeId: string, helpful: boolean): Promise<void>;
  trackBrandClick(alternativeId: string): Promise<void>;

  // IA
  aiInterpret(text: string): Promise<{ notes: string[]; summary: string | null }>;
  aiSuggest(req: AiSuggestRequest): Promise<Alternative[]>;

  // Compte
  getProfile(): Promise<Profile | null>;
  onAuthChange(cb: () => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signUp(input: SignUpInput): Promise<{ needsConfirmation: boolean }>;
  signOut(): Promise<void>;
  updateDisplayName(name: string): Promise<void>;
  /** RGPD : suppression définitive du compte et des données personnelles */
  deleteAccount(): Promise<void>;
  applyAsAdvisor(application: AdvisorApplication): Promise<void>;
  saveSearch(query: SearchQuery, label: string): Promise<void>;
  listSavedSearches(): Promise<SavedSearch[]>;
  deleteSavedSearch(id: string): Promise<void>;

  // Conseillère (validée)
  listPerfumesForContribution(): Promise<DiscontinuedPerfume[]>;
  createPerfume(input: NewDiscontinuedInput): Promise<DiscontinuedPerfume>;
  proposePerfumeEdit(perfumeId: string, changes: Partial<NewDiscontinuedInput>, proposerName: string | null): Promise<void>;
  createAlternative(input: NewAlternativeInput, contributorName: string | null): Promise<Alternative>;
  updateMyAlternative(id: string, patch: AlternativePatch): Promise<void>;
  endorseAlternative(id: string, endorse: boolean): Promise<void>;
  myEndorsements(): Promise<string[]>;
  myContributions(): Promise<ContributionRow[]>;
  myPerfumeEdits(): Promise<PerfumeEditRow[]>;

  // Admin
  getStats(): Promise<AdminStats>;
  listAdvisorApplications(status: AdvisorStatus): Promise<Profile[]>;
  setAdvisorStatus(userId: string, status: Exclude<AdvisorStatus, 'none'>): Promise<void>;
  listContributions(status: ContributionStatus, source: Alternative['source']): Promise<ContributionRow[]>;
  updateAlternative(id: string, patch: AlternativePatch): Promise<void>;
  listPerfumesByStatus(status: ContributionStatus): Promise<DiscontinuedPerfume[]>;
  setPerfumeStatus(id: string, status: ContributionStatus): Promise<void>;
  listPerfumeEdits(status: ContributionStatus): Promise<PerfumeEditRow[]>;
  resolvePerfumeEdit(id: string, approve: boolean): Promise<void>;
  feedbackStats(): Promise<Record<string, { up: number; down: number }>>;
}
