import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AdminStats, Alternative, ContributionRow, DiscontinuedPerfume, PerfumeEdit, PerfumeEditRow, Profile, SavedSearch } from '../types';
import type { Backend, SignUpInput } from './types';

const ALT_COLUMNS =
  'id, discontinued_perfume_id, name, brand, similarity_percent, explanation, common_notes, brand_url, image_url, price_min, price_max, where_to_buy, source, status, contributor_id, contributor_name, endorsement_count, created_at, uncertain';
const PROFILE_COLUMNS = 'id, role, display_name, advisor_status, advisor_application, consent_at, created_at';

type AltWithPerfume = Alternative & { discontinued_perfumes: DiscontinuedPerfume | null };
type EditWithPerfume = PerfumeEdit & { discontinued_perfumes: DiscontinuedPerfume | null };

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const fixAlt = (a: Alternative): Alternative => ({ ...a, price_min: num(a.price_min), price_max: num(a.price_max) });

function toRow(r: AltWithPerfume): ContributionRow {
  const { discontinued_perfumes, ...alternative } = r;
  return { alternative: fixAlt(alternative), perfume: discontinued_perfumes };
}

function toEditRow(r: EditWithPerfume): PerfumeEditRow {
  const { discontinued_perfumes, ...edit } = r;
  return { edit, perfume: discontinued_perfumes };
}

export class SupabaseBackend implements Backend {
  readonly mode = 'supabase' as const;
  readonly client: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey);
  }

  private async userId() {
    const { data } = await this.client.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new Error('Vous devez être connectée.');
    return id;
  }

  // ---------- Public ----------
  async listPerfumes() {
    const { data, error } = await this.client.from('discontinued_perfumes').select('*').eq('status', 'approved').order('name');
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
    return (data as Alternative[]).map(fixAlt);
  }

  async logSearch(query_type: string, query_text: string, perfume_id: string | null) {
    await this.client.from('searches').insert({ query_type, query_text: query_text.slice(0, 500), perfume_id });
  }

  async sendFeedback(alternative_id: string, helpful: boolean) {
    const { error } = await this.client.from('feedback').insert({ alternative_id, helpful });
    if (error) throw error;
  }

  async trackBrandClick(alternative_id: string) {
    await this.client.from('brand_clicks').insert({ alternative_id });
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
    return (data as { suggestions: Alternative[] }).suggestions.map(fixAlt);
  }

  // ---------- Compte ----------
  async getProfile(): Promise<Profile | null> {
    const { data: session } = await this.client.auth.getSession();
    const user = session.session?.user;
    if (!user) return null;
    const { data } = await this.client.from('profiles').select(PROFILE_COLUMNS).eq('id', user.id).maybeSingle();
    if (!data) return null;
    return { ...(data as Profile), email: user.email };
  }

  onAuthChange(cb: () => void) {
    const { data } = this.client.auth.onAuthStateChange(() => cb());
    return () => data.subscription.unsubscribe();
  }

  async signIn(email: string, password: string) {
    const { error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email ou mot de passe incorrect.' : error.message);
  }

  async signUp(input: SignUpInput) {
    if (!input.consent) throw new Error('Merci d’accepter les conditions pour créer un compte.');
    const { data, error } = await this.client.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          display_name: input.displayName,
          consent: true,
          ...(input.advisorApplication ? { advisor_application: input.advisorApplication } : {}),
        },
        emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
      },
    });
    if (error) throw error;
    return { needsConfirmation: !data.session };
  }

  async signOut() {
    await this.client.auth.signOut();
  }

  async updateDisplayName(name: string) {
    const id = await this.userId();
    const { error } = await this.client.from('profiles').update({ display_name: name }).eq('id', id);
    if (error) throw error;
  }

  async deleteAccount() {
    const { error } = await this.client.rpc('delete_my_account');
    if (error) throw error;
    await this.client.auth.signOut();
  }

  async applyAsAdvisor(application: Parameters<Backend['applyAsAdvisor']>[0]) {
    const { error } = await this.client.rpc('apply_as_advisor', { application });
    if (error) throw error;
  }

  async saveSearch(query: SavedSearch['query'], label: string) {
    const { data } = await this.client.auth.getSession();
    const user_id = data.session?.user.id;
    if (!user_id) return;
    await this.client.from('saved_searches').insert({ user_id, query, label: label.slice(0, 200) });
  }

  async listSavedSearches() {
    const { data, error } = await this.client.from('saved_searches').select('id, query, label, created_at').order('created_at', { ascending: false }).limit(50);
    if (error) throw error;
    // Dédoublonnage côté client (même recherche relancée)
    const seen = new Set<string>();
    return (data as SavedSearch[]).filter((s) => {
      const k = JSON.stringify(s.query);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  async deleteSavedSearch(id: string) {
    const { error } = await this.client.from('saved_searches').delete().eq('id', id);
    if (error) throw error;
  }

  // ---------- Conseillère ----------
  async listPerfumesForContribution() {
    const { data, error } = await this.client.from('discontinued_perfumes').select('*').order('name');
    if (error) throw error;
    return (data as DiscontinuedPerfume[]).filter((p) => p.status !== 'rejected');
  }

  async createPerfume(input: Parameters<Backend['createPerfume']>[0]) {
    const created_by = await this.userId();
    const { data, error } = await this.client.from('discontinued_perfumes').insert({ ...input, status: 'pending', created_by }).select('*').single();
    if (error) throw error;
    return data as DiscontinuedPerfume;
  }

  async proposePerfumeEdit(perfume_id: string, changes: PerfumeEdit['changes'], proposerName: string | null) {
    const uid = await this.userId();
    const { data: p } = await this.client.from('discontinued_perfumes').select('status, created_by').eq('id', perfume_id).maybeSingle();
    if (p && p.status === 'pending' && p.created_by === uid) {
      const { error } = await this.client.from('discontinued_perfumes').update(changes).eq('id', perfume_id);
      if (error) throw error;
      return;
    }
    const { error } = await this.client
      .from('perfume_edits')
      .insert({ perfume_id, changes, proposed_by: uid, proposed_by_name: proposerName, status: 'pending' });
    if (error) throw error;
  }

  async createAlternative(input: Parameters<Backend['createAlternative']>[0], contributorName: string | null) {
    const contributor_id = await this.userId();
    const { data, error } = await this.client
      .from('alternatives')
      .insert({ ...input, source: 'advisor', status: 'pending', contributor_id, contributor_name: contributorName })
      .select(ALT_COLUMNS)
      .single();
    if (error) throw error;
    return fixAlt(data as unknown as Alternative);
  }

  async updateMyAlternative(id: string, patch: Parameters<Backend['updateMyAlternative']>[1]) {
    // Le trigger SQL repasse la contribution "en attente"
    const { error } = await this.client.from('alternatives').update(patch).eq('id', id);
    if (error) throw error;
  }

  async endorseAlternative(id: string, endorse: boolean) {
    const advisor_id = await this.userId();
    const { error } = endorse
      ? await this.client.from('endorsements').upsert({ alternative_id: id, advisor_id })
      : await this.client.from('endorsements').delete().eq('alternative_id', id).eq('advisor_id', advisor_id);
    if (error) throw error;
  }

  async myEndorsements() {
    const { data } = await this.client.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) return [];
    const { data: rows } = await this.client.from('endorsements').select('alternative_id').eq('advisor_id', uid);
    return (rows ?? []).map((r) => r.alternative_id as string);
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

  async myPerfumeEdits() {
    const uid = await this.userId();
    const { data, error } = await this.client.from('perfume_edits').select('*, discontinued_perfumes(*)').eq('proposed_by', uid).order('created_at', { ascending: false });
    if (error) throw error;
    return (data as EditWithPerfume[]).map(toEditRow);
  }

  // ---------- Admin ----------
  async getStats() {
    const { data, error } = await this.client.rpc('admin_stats');
    if (error) throw error;
    return data as AdminStats;
  }

  async listAdvisorApplications(status: Profile['advisor_status']) {
    const { data, error } = await this.client.from('profiles').select(PROFILE_COLUMNS).eq('advisor_status', status).order('created_at', { ascending: false });
    if (error) throw error;
    return data as Profile[];
  }

  async setAdvisorStatus(userId: string, status: 'pending' | 'approved' | 'rejected') {
    const { error } = await this.client.rpc('set_advisor_status', { target: userId, new_status: status });
    if (error) throw error;
  }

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
      await this.client.from('discontinued_perfumes').update({ status: 'approved' }).eq('id', data.discontinued_perfume_id).eq('status', 'pending');
    }
  }

  async listPerfumesByStatus(status: DiscontinuedPerfume['status']) {
    const { data, error } = await this.client.from('discontinued_perfumes').select('*').eq('status', status).order('created_at', { ascending: false });
    if (error) throw error;
    return data as DiscontinuedPerfume[];
  }

  async setPerfumeStatus(id: string, status: DiscontinuedPerfume['status']) {
    const { error } = await this.client.from('discontinued_perfumes').update({ status }).eq('id', id);
    if (error) throw error;
  }

  async listPerfumeEdits(status: PerfumeEdit['status']) {
    const { data, error } = await this.client.from('perfume_edits').select('*, discontinued_perfumes(*)').eq('status', status).order('created_at', { ascending: false });
    if (error) throw error;
    return (data as EditWithPerfume[]).map(toEditRow);
  }

  async resolvePerfumeEdit(id: string, approve: boolean) {
    const { error } = await this.client.rpc('resolve_perfume_edit', { edit_id: id, approve });
    if (error) throw error;
  }

  async feedbackStats() {
    const { data, error } = await this.client.from('feedback_stats').select('alternative_id, helpful_count, not_helpful_count');
    if (error) throw error;
    const stats: Record<string, { up: number; down: number }> = {};
    for (const r of data as { alternative_id: string; helpful_count: number; not_helpful_count: number }[]) {
      stats[r.alternative_id] = { up: Number(r.helpful_count), down: Number(r.not_helpful_count) };
    }
    return stats;
  }
}
