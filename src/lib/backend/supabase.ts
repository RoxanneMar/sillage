import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Alternative, ContributionRow, DiscontinuedPerfume, Profile } from '../types';
import type { Backend } from './types';

const ALT_COLUMNS =
  'id, discontinued_perfume_id, name, brand, similarity_percent, explanation, common_notes, brand_url, image_url, source, status, contributor_id, contributor_name, created_at, uncertain';

type AltWithPerfume = Alternative & { discontinued_perfumes: DiscontinuedPerfume | null };

function toRow(r: AltWithPerfume): ContributionRow {
  const { discontinued_perfumes, ...alternative } = r;
  return { alternative, perfume: discontinued_perfumes };
}

export class SupabaseBackend implements Backend {
  readonly mode = 'supabase' as const;
  readonly client: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey);
  }

  private async userId() {
    const { data } = await this.client.auth.getSession();
    return data.session?.user.id ?? null;
  }

  // ---------- Public ----------
  async listPerfumes() {
    const { data, error } = await this.client
      .from('discontinued_perfumes')
      .select('*')
      .eq('status', 'approved')
      .order('name');
    if (error) throw error;
    return data as DiscontinuedPerfume[];
  }

  async getPerfume(id: string) {
    const { data, error } = await this.client.from('discontinued_perfumes').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data as DiscontinuedPerfume | null;
  }

  async listApprovedAlternatives(perfumeIds?: string[]) {
    let q = this.client.from('alternatives').select(ALT_COLUMNS).eq('status', 'approved');
    if (perfumeIds) q = q.in('discontinued_perfume_id', perfumeIds.length ? perfumeIds : ['00000000-0000-0000-0000-000000000000']);
    const { data, error } = await q;
    if (error) throw error;
    return data as Alternative[];
  }

  async logSearch(query_type: string, query_text: string) {
    await this.client.from('searches').insert({ query_type, query_text: query_text.slice(0, 500) });
  }

  async sendFeedback(alternative_id: string, helpful: boolean) {
    const { error } = await this.client.from('feedback').insert({ alternative_id, helpful });
    if (error) throw error;
  }

  // ---------- IA (edge function "ai-match") ----------
  async aiInterpret(text: string) {
    const { data, error } = await this.client.functions.invoke('ai-match', { body: { task: 'interpret', text } });
    if (error) throw error;
    return data as { notes: string[]; summary: string | null };
  }

  async aiSuggest(req: Parameters<Backend['aiSuggest']>[0]) {
    const { data, error } = await this.client.functions.invoke('ai-match', {
      body: {
        task: 'suggest',
        perfume_id: req.perfume?.id ?? null,
        free_name: req.freeName ?? null,
        notes: req.notes,
        context: req.context,
        exclude: req.exclude,
        count: req.count,
      },
    });
    if (error) throw error;
    return (data as { suggestions: Alternative[] }).suggestions;
  }

  // ---------- Auth ----------
  async getProfile(): Promise<Profile | null> {
    const { data: session } = await this.client.auth.getSession();
    const user = session.session?.user;
    if (!user) return null;
    const { data } = await this.client.from('profiles').select('id, role, display_name').eq('id', user.id).maybeSingle();
    return data ? { ...(data as Profile), email: user.email } : { id: user.id, role: 'user', display_name: null, email: user.email };
  }

  onAuthChange(cb: () => void) {
    const { data } = this.client.auth.onAuthStateChange(() => cb());
    return () => data.subscription.unsubscribe();
  }

  async signIn(email: string, password: string) {
    const { error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email ou mot de passe incorrect.' : error.message);
  }

  async signUp(email: string, password: string, displayName: string) {
    const { data, error } = await this.client.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
      },
    });
    if (error) throw error;
    return { needsConfirmation: !data.session };
  }

  async signOut() {
    await this.client.auth.signOut();
  }

  // ---------- Conseillère ----------
  async listPerfumesForContribution() {
    // La RLS renvoie les parfums validés + ceux que j'ai créés (en attente)
    const { data, error } = await this.client.from('discontinued_perfumes').select('*').order('name');
    if (error) throw error;
    return (data as DiscontinuedPerfume[]).filter((p) => p.status !== 'rejected');
  }

  async createPerfume(input: Parameters<Backend['createPerfume']>[0]) {
    const created_by = await this.userId();
    const { data, error } = await this.client
      .from('discontinued_perfumes')
      .insert({ ...input, status: 'pending', created_by })
      .select('*')
      .single();
    if (error) throw error;
    return data as DiscontinuedPerfume;
  }

  async createAlternative(input: Parameters<Backend['createAlternative']>[0], contributorName: string | null) {
    const contributor_id = await this.userId();
    const { data, error } = await this.client
      .from('alternatives')
      .insert({ ...input, source: 'advisor', status: 'pending', contributor_id, contributor_name: contributorName })
      .select(ALT_COLUMNS)
      .single();
    if (error) throw error;
    return data as unknown as Alternative;
  }

  async myContributions() {
    const uid = await this.userId();
    const { data, error } = await this.client
      .from('alternatives')
      .select(`${ALT_COLUMNS}, discontinued_perfumes(*)`)
      .eq('contributor_id', uid)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data as unknown as AltWithPerfume[]).map(toRow);
  }

  // ---------- Admin ----------
  async listContributions(status: Alternative['status'], source: Alternative['source']) {
    const { data, error } = await this.client
      .from('alternatives')
      .select(`${ALT_COLUMNS}, discontinued_perfumes(*)`)
      .eq('status', status)
      .eq('source', source)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    return (data as unknown as AltWithPerfume[]).map(toRow);
  }

  async updateAlternative(id: string, patch: Parameters<Backend['updateAlternative']>[1]) {
    const { data, error } = await this.client.from('alternatives').update(patch).eq('id', id).select('discontinued_perfume_id').single();
    if (error) throw error;
    if (patch.status === 'approved' && data?.discontinued_perfume_id) {
      await this.client
        .from('discontinued_perfumes')
        .update({ status: 'approved' })
        .eq('id', data.discontinued_perfume_id)
        .eq('status', 'pending');
    }
  }

  async feedbackStats() {
    const { data, error } = await this.client.from('feedback_stats').select('alternative_id, helpful_count, not_helpful_count');
    if (error) throw error;
    const stats: Record<string, { up: number; down: number }> = {};
    for (const r of data as { alternative_id: string; helpful_count: number; not_helpful_count: number }[]) {
      stats[r.alternative_id] = { up: r.helpful_count, down: r.not_helpful_count };
    }
    return stats;
  }
}
