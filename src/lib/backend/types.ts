import type {
  AiSuggestRequest,
  Alternative,
  AlternativePatch,
  ContributionRow,
  ContributionStatus,
  DiscontinuedPerfume,
  NewAlternativeInput,
  NewDiscontinuedInput,
  Profile,
} from '../types';

/**
 * Contrat d'accès aux données. Deux implémentations :
 * - SupabaseBackend (production) ;
 * - DemoBackend (localStorage, aucune dépendance) pour tester l'app hors ligne.
 * Une future version Pro pourra réutiliser ce contrat (ex. ajout de méthodes "pro" derrière un rôle).
 */
export interface Backend {
  readonly mode: 'demo' | 'supabase';

  // Public
  listPerfumes(): Promise<DiscontinuedPerfume[]>;
  getPerfume(id: string): Promise<DiscontinuedPerfume | null>;
  listApprovedAlternatives(perfumeIds?: string[]): Promise<Alternative[]>;
  logSearch(queryType: string, queryText: string): Promise<void>;
  sendFeedback(alternativeId: string, helpful: boolean): Promise<void>;

  // IA
  aiInterpret(text: string): Promise<{ notes: string[]; summary: string | null }>;
  aiSuggest(req: AiSuggestRequest): Promise<Alternative[]>;

  // Authentification
  getProfile(): Promise<Profile | null>;
  onAuthChange(cb: () => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string, displayName: string): Promise<{ needsConfirmation: boolean }>;
  signOut(): Promise<void>;

  // Conseillère
  listPerfumesForContribution(): Promise<DiscontinuedPerfume[]>;
  createPerfume(input: NewDiscontinuedInput): Promise<DiscontinuedPerfume>;
  createAlternative(input: NewAlternativeInput, contributorName: string | null): Promise<Alternative>;
  myContributions(): Promise<ContributionRow[]>;

  // Admin
  listContributions(status: ContributionStatus, source: Alternative['source']): Promise<ContributionRow[]>;
  updateAlternative(id: string, patch: AlternativePatch): Promise<void>;
  feedbackStats(): Promise<Record<string, { up: number; down: number }>>;
}
