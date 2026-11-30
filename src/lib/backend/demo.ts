// Backend de démonstration : tout est stocké dans le navigateur (localStorage).
// Il reproduit les règles d'accès de Supabase (RLS) pour que la démo soit fidèle.
import { SEED_ALTERNATIVES, SEED_PERFUMES } from '../../data/seed';
import { suggestLocally } from '../localEngine';
import { interpretLocally } from '../notes';
import type {
  AdminStats,
  AdvisorApplication,
  Alternative,
  ContributionRow,
  DiscontinuedPerfume,
  PerfumeEdit,
  PerfumeEditRow,
  Profile,
  SavedSearch,
} from '../types';
import type { Backend, SignUpInput } from './types';

const KEY = 'accord-perdu-demo-v1';

interface DemoUser extends Profile {
  email: string;
  password: string;
}

interface DemoState {
  perfumes: DiscontinuedPerfume[];
  alternatives: Alternative[];
  edits: PerfumeEdit[];
  endorsements: { alternative_id: string; advisor_id: string }[];
  feedback: { alternative_id: string; helpful: boolean; created_at: string }[];
  searches: { query_type: string; query_text: string; perfume_id: string | null; created_at: string }[];
  clicks: { alternative_id: string; created_at: string }[];
  saved: (SavedSearch & { user_id: string })[];
  users: DemoUser[];
  sessionUserId: string | null;
}

export const DEMO_ACCOUNTS = [
  { email: 'client@accordperdu.demo', password: 'demo', label: 'Grand public' },
  { email: 'conseillere@accordperdu.demo', password: 'demo', label: 'Conseillère' },
  { email: 'admin@accordperdu.demo', password: 'demo', label: 'Admin' },
];

const day = 86_400_000;
const iso = (msAgo: number) => new Date(Date.now() - msAgo).toISOString();

/** Activité fictive des 14 derniers jours pour que le tableau de bord ne soit pas vide. */
function demoActivity() {
  const searches: DemoState['searches'] = [];
  const clicks: DemoState['clicks'] = [];
  const feedback: DemoState['feedback'] = [];
  const modes = ['name', 'name', 'memory', 'guided'];
  const approved = SEED_ALTERNATIVES.filter((a) => a.status === 'approved');
  for (let d = 13; d >= 0; d--) {
    const n = 3 + ((d * 7) % 5) + Math.round((13 - d) / 2);
    for (let i = 0; i < n; i++) {
      const p = SEED_PERFUMES[(d * 3 + i * 5) % SEED_PERFUMES.length];
      const mode = modes[(d + i) % modes.length];
      searches.push({ query_type: mode, query_text: mode === 'name' ? p.name : 'souvenir', perfume_id: mode === 'name' ? p.id : null, created_at: iso(d * day + i * 3_600_000) });
      if (i % 3 === 0) clicks.push({ alternative_id: approved[(d + i) % approved.length].id, created_at: iso(d * day + i * 3_600_000) });
      if (i % 4 === 0) feedback.push({ alternative_id: approved[(d + i) % approved.length].id, helpful: i % 8 !== 4, created_at: iso(d * day) });
    }
  }
  return { searches, clicks, feedback };
}

function initialState(): DemoState {
  const now = new Date().toISOString();
  const base = { advisor_application: null, consent_at: now };
  return {
    perfumes: structuredClone(SEED_PERFUMES),
    alternatives: structuredClone(SEED_ALTERNATIVES),
    edits: [],
    endorsements: [],
    saved: [],
    ...demoActivity(),
    users: [
      { ...base, id: 'demo-user', email: DEMO_ACCOUNTS[0].email, password: 'demo', role: 'user', advisor_status: 'none', display_name: 'Claire', created_at: iso(9 * day) },
      {
        ...base, id: 'demo-advisor', email: DEMO_ACCOUNTS[1].email, password: 'demo', role: 'advisor', advisor_status: 'approved', display_name: 'Léa, conseillère à Toulouse', created_at: iso(20 * day),
        advisor_application: { shop_name: 'Parfumerie du Capitole', city: 'Toulouse', shop_type: ['Parfumerie indépendante'], specialties: ['boisé', 'cuir'], years_experience: 8, message: '' },
      },
      {
        ...base, id: 'demo-candidate', email: 'margaux@accordperdu.demo', password: 'demo', role: 'user', advisor_status: 'pending', display_name: 'Margaux, conseillère à Rennes', created_at: iso(1 * day),
        advisor_application: { shop_name: 'Nocibé Rennes Centre', city: 'Rennes', shop_type: ['Chaîne de parfumeries'], specialties: ['floral', 'poudré'], years_experience: 4, message: "Je reçois chaque semaine des clientes qui cherchent des parfums arrêtés." },
      },
      { ...base, id: 'demo-admin', email: DEMO_ACCOUNTS[2].email, password: 'demo', role: 'admin', advisor_status: 'none', display_name: 'Administratrice', created_at: iso(30 * day) },
    ],
    sessionUserId: null,
  };
}

const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));
const newId = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Math.random().toString(36).slice(2)}`);

export class DemoBackend implements Backend {
  readonly mode = 'demo' as const;
  private state: DemoState;
  private listeners = new Set<() => void>();

  constructor() {
    let loaded: DemoState | null = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) loaded = JSON.parse(raw);
    } catch {
      loaded = null;
    }
    this.state = loaded ?? initialState();
  }

  private save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
    } catch {
      /* stockage indisponible : la démo fonctionne en mémoire */
    }
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  reset() {
    this.state = initialState();
    this.save();
    this.emit();
  }

  private me(): DemoUser | null {
    return this.state.users.find((u) => u.id === this.state.sessionUserId) ?? null;
  }

  private require(roles: Profile['role'][]): DemoUser {
    const me = this.me();
    if (!me || !roles.includes(me.role)) throw new Error("Vous n'avez pas les droits pour cette action.");
    return me;
  }

  private withCounts(a: Alternative): Alternative {
    return { ...a, endorsement_count: a.endorsement_count + this.state.endorsements.filter((e) => e.alternative_id === a.id).length };
  }

  // ---------- Public ----------
  async listPerfumes() {
    await delay(60);
    return this.state.perfumes.filter((p) => p.status === 'approved').sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  async getPerfume(id: string) {
    await delay(60);
    const p = this.state.perfumes.find((x) => x.id === id);
    if (!p) return null;
    const me = this.me();
    if (p.status !== 'approved' && me?.role !== 'admin' && p.created_by !== me?.id) return null;
    return p;
  }

  async listApprovedAlternatives(perfumeIds?: string[]) {
    await delay(60);
    return this.state.alternatives
      .filter((a) => a.status === 'approved' && (!perfumeIds || (a.discontinued_perfume_id && perfumeIds.includes(a.discontinued_perfume_id))))
      .map((a) => this.withCounts(a));
  }

  async logSearch(query_type: string, query_text: string, perfume_id: string | null) {
    this.state.searches.push({ query_type, query_text, perfume_id, created_at: new Date().toISOString() });
    this.save();
  }

  async sendFeedback(alternative_id: string, helpful: boolean) {
    await delay(100);
    this.state.feedback.push({ alternative_id, helpful, created_at: new Date().toISOString() });
    this.save();
  }

  async trackBrandClick(alternative_id: string) {
    this.state.clicks.push({ alternative_id, created_at: new Date().toISOString() });
    this.save();
  }

  // ---------- IA (simulée en local) ----------
  async aiInterpret(text: string) {
    await delay(600);
    return interpretLocally(text);
  }

  async aiSuggest(req: Parameters<Backend['aiSuggest']>[0]) {
    await delay(800);
    const out = suggestLocally(req).map((s) => {
      // Comme en production, les suggestions IA sont conservées (une seule fois) pour relecture par l'admin.
      const existing = this.state.alternatives.find(
        (a) => a.source === 'ai' && a.discontinued_perfume_id === s.discontinued_perfume_id && a.name === s.name && a.brand === s.brand,
      );
      if (existing) return existing;
      const saved = { ...s, id: newId(), status: 'pending' as const };
      this.state.alternatives.push(saved);
      return saved;
    });
    this.save();
    return out;
  }

  // ---------- Compte ----------
  async getProfile(): Promise<Profile | null> {
    const me = this.me();
    if (!me) return null;
    const { password: _pw, ...profile } = me;
    void _pw;
    return profile;
  }

  onAuthChange(cb: () => void) {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  async signIn(email: string, password: string) {
    await delay();
    const user = this.state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || user.password !== password) throw new Error('Email ou mot de passe incorrect.');
    this.state.sessionUserId = user.id;
    this.save();
    this.emit();
  }

  async signUp(input: SignUpInput) {
    await delay();
    if (!input.consent) throw new Error('Merci d’accepter les conditions pour créer un compte.');
    if (this.state.users.some((u) => u.email.toLowerCase() === input.email.trim().toLowerCase())) {
      throw new Error('Un compte existe déjà avec cet email.');
    }
    const user: DemoUser = {
      id: newId(),
      email: input.email.trim(),
      password: input.password,
      role: 'user',
      display_name: input.displayName,
      advisor_status: input.advisorApplication ? 'pending' : 'none',
      advisor_application: input.advisorApplication ?? null,
      consent_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
    this.state.users.push(user);
    this.state.sessionUserId = user.id;
    this.save();
    this.emit();
    return { needsConfirmation: false };
  }

  async signOut() {
    this.state.sessionUserId = null;
    this.save();
    this.emit();
  }

  async updateDisplayName(name: string) {
    const me = this.require(['user', 'advisor', 'admin']);
    me.display_name = name;
    this.save();
    this.emit();
  }

  async deleteAccount() {
    const me = this.require(['user', 'advisor', 'admin']);
    await delay();
    this.state.users = this.state.users.filter((u) => u.id !== me.id);
    this.state.saved = this.state.saved.filter((s) => s.user_id !== me.id);
    this.state.endorsements = this.state.endorsements.filter((e) => e.advisor_id !== me.id);
    // Les contributions publiées restent, mais sans lien vers la personne.
    this.state.alternatives.forEach((a) => {
      if (a.contributor_id === me.id) a.contributor_id = null;
    });
    this.state.sessionUserId = null;
    this.save();
    this.emit();
  }

  async applyAsAdvisor(application: AdvisorApplication) {
    const me = this.require(['user']);
    me.advisor_application = application;
    me.advisor_status = 'pending';
    this.save();
    this.emit();
  }

  async saveSearch(query: SavedSearch['query'], label: string) {
    const me = this.me();
    if (!me) return;
    const dup = this.state.saved.find((s) => s.user_id === me.id && JSON.stringify(s.query) === JSON.stringify(query));
    if (dup) dup.created_at = new Date().toISOString();
    else this.state.saved.push({ id: newId(), user_id: me.id, query, label, created_at: new Date().toISOString() });
    this.save();
  }

  async listSavedSearches() {
    const me = this.require(['user', 'advisor', 'admin']);
    return this.state.saved.filter((s) => s.user_id === me.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async deleteSavedSearch(id: string) {
    const me = this.require(['user', 'advisor', 'admin']);
    this.state.saved = this.state.saved.filter((s) => !(s.id === id && s.user_id === me.id));
    this.save();
  }

  // ---------- Conseillère ----------
  async listPerfumesForContribution() {
    const me = this.require(['advisor', 'admin']);
    return this.state.perfumes
      .filter((p) => p.status === 'approved' || p.created_by === me.id)
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  async createPerfume(input: Parameters<Backend['createPerfume']>[0]) {
    const me = this.require(['advisor', 'admin']);
    await delay();
    const p: DiscontinuedPerfume = { ...input, id: newId(), image_url: null, status: 'pending', created_by: me.id };
    this.state.perfumes.push(p);
    this.save();
    return p;
  }

  async proposePerfumeEdit(perfume_id: string, changes: PerfumeEdit['changes'], proposerName: string | null) {
    const me = this.require(['advisor', 'admin']);
    await delay();
    const p = this.state.perfumes.find((x) => x.id === perfume_id);
    // Fiche encore en attente créée par moi : modification directe.
    if (p && p.status === 'pending' && p.created_by === me.id) {
      Object.assign(p, changes);
    } else {
      this.state.edits.push({ id: newId(), perfume_id, changes, proposed_by: me.id, proposed_by_name: proposerName, status: 'pending', created_at: new Date().toISOString() });
    }
    this.save();
  }

  async createAlternative(input: Parameters<Backend['createAlternative']>[0], contributorName: string | null) {
    const me = this.require(['advisor', 'admin']);
    await delay();
    const alt: Alternative = {
      ...input,
      id: newId(),
      image_url: null,
      source: 'advisor',
      status: 'pending',
      contributor_id: me.id,
      contributor_name: contributorName,
      endorsement_count: 0,
      created_at: new Date().toISOString(),
    };
    this.state.alternatives.push(alt);
    this.save();
    return alt;
  }

  async updateMyAlternative(id: string, patch: Parameters<Backend['updateMyAlternative']>[1]) {
    const me = this.require(['advisor', 'admin']);
    const alt = this.state.alternatives.find((a) => a.id === id && a.contributor_id === me.id);
    if (!alt) throw new Error('Contribution introuvable.');
    // Toute modification repasse en relecture.
    Object.assign(alt, patch, { status: 'pending' });
    this.save();
  }

  async endorseAlternative(id: string, endorse: boolean) {
    const me = this.require(['advisor', 'admin']);
    this.state.endorsements = this.state.endorsements.filter((e) => !(e.alternative_id === id && e.advisor_id === me.id));
    if (endorse) this.state.endorsements.push({ alternative_id: id, advisor_id: me.id });
    this.save();
  }

  async myEndorsements() {
    const me = this.me();
    if (!me) return [];
    return this.state.endorsements.filter((e) => e.advisor_id === me.id).map((e) => e.alternative_id);
  }

  private withPerfume(a: Alternative): ContributionRow {
    return { alternative: this.withCounts(a), perfume: this.state.perfumes.find((p) => p.id === a.discontinued_perfume_id) ?? null };
  }

  async myContributions() {
    const me = this.require(['advisor', 'admin']);
    await delay(100);
    return this.state.alternatives
      .filter((a) => a.contributor_id === me.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((a) => this.withPerfume(a));
  }

  private editRow(edit: PerfumeEdit): PerfumeEditRow {
    return { edit, perfume: this.state.perfumes.find((p) => p.id === edit.perfume_id) ?? null };
  }

  async myPerfumeEdits() {
    const me = this.require(['advisor', 'admin']);
    return this.state.edits.filter((e) => e.proposed_by === me.id).map((e) => this.editRow(e));
  }

  // ---------- Admin ----------
  async getStats(): Promise<AdminStats> {
    this.require(['admin']);
    await delay(150);
    const now = Date.now();
    const s = this.state;
    const within = (d: string, days: number) => now - Date.parse(d) <= days * day;
    const byMode: Record<string, number> = {};
    s.searches.forEach((x) => (byMode[x.query_type] = (byMode[x.query_type] ?? 0) + 1));
    const perDay = Array.from({ length: 14 }, (_, i) => {
      const date = new Date(now - (13 - i) * day);
      const key = date.toISOString().slice(0, 10);
      return { day: key, count: s.searches.filter((x) => x.created_at.slice(0, 10) === key).length };
    });
    const top = new Map<string, number>();
    s.searches.forEach((x) => {
      if (!x.perfume_id) return;
      const name = s.perfumes.find((p) => p.id === x.perfume_id)?.name;
      if (name) top.set(name, (top.get(name) ?? 0) + 1);
    });
    return {
      searches: { total: s.searches.length, last7: s.searches.filter((x) => within(x.created_at, 7)).length, last30: s.searches.filter((x) => within(x.created_at, 30)).length, byMode, perDay },
      accounts: {
        users: s.users.filter((u) => u.role !== 'admin').length,
        advisors: s.users.filter((u) => u.role === 'advisor').length,
        advisorsPending: s.users.filter((u) => u.advisor_status === 'pending').length,
        last30: s.users.filter((u) => within(u.created_at, 30)).length,
      },
      clicks: { total: s.clicks.length, last30: s.clicks.filter((x) => within(x.created_at, 30)).length },
      feedback: { helpful: s.feedback.filter((f) => f.helpful).length, notHelpful: s.feedback.filter((f) => !f.helpful).length },
      topPerfumes: [...top.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, count]) => ({ name, count })),
      pending: {
        alternatives: s.alternatives.filter((a) => a.status === 'pending' && a.source === 'advisor').length,
        perfumes: s.perfumes.filter((p) => p.status === 'pending').length,
        edits: s.edits.filter((e) => e.status === 'pending').length,
        advisors: s.users.filter((u) => u.advisor_status === 'pending').length,
      },
    };
  }

  async listAdvisorApplications(status: Profile['advisor_status']) {
    this.require(['admin']);
    await delay(100);
    return this.state.users
      .filter((u) => u.advisor_status === status)
      .map(({ password: _pw, ...p }) => {
        void _pw;
        return p;
      });
  }

  async setAdvisorStatus(userId: string, status: 'pending' | 'approved' | 'rejected') {
    this.require(['admin']);
    const u = this.state.users.find((x) => x.id === userId);
    if (!u) throw new Error('Compte introuvable.');
    u.advisor_status = status;
    if (u.role !== 'admin') u.role = status === 'approved' ? 'advisor' : 'user';
    this.save();
    this.emit();
  }

  async listContributions(status: Alternative['status'], source: Alternative['source']) {
    this.require(['admin']);
    await delay(100);
    return this.state.alternatives
      .filter((a) => a.status === status && a.source === source)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((a) => this.withPerfume(a));
  }

  async updateAlternative(id: string, patch: Parameters<Backend['updateAlternative']>[1]) {
    this.require(['admin']);
    await delay(100);
    const alt = this.state.alternatives.find((a) => a.id === id);
    if (!alt) throw new Error('Contribution introuvable.');
    Object.assign(alt, patch);
    if (patch.status === 'approved' && alt.discontinued_perfume_id) {
      const p = this.state.perfumes.find((x) => x.id === alt.discontinued_perfume_id);
      if (p && p.status === 'pending') p.status = 'approved';
    }
    this.save();
  }

  async listPerfumesByStatus(status: DiscontinuedPerfume['status']) {
    this.require(['admin']);
    return this.state.perfumes.filter((p) => p.status === status);
  }

  async setPerfumeStatus(id: string, status: DiscontinuedPerfume['status']) {
    this.require(['admin']);
    const p = this.state.perfumes.find((x) => x.id === id);
    if (p) p.status = status;
    this.save();
  }

  async listPerfumeEdits(status: PerfumeEdit['status']) {
    this.require(['admin']);
    return this.state.edits.filter((e) => e.status === status).map((e) => this.editRow(e));
  }

  async resolvePerfumeEdit(id: string, approve: boolean) {
    this.require(['admin']);
    const e = this.state.edits.find((x) => x.id === id);
    if (!e) throw new Error('Proposition introuvable.');
    e.status = approve ? 'approved' : 'rejected';
    if (approve) {
      const p = this.state.perfumes.find((x) => x.id === e.perfume_id);
      if (p) Object.assign(p, e.changes);
    }
    this.save();
  }

  async feedbackStats() {
    this.require(['admin']);
    const stats: Record<string, { up: number; down: number }> = {};
    for (const f of this.state.feedback) {
      stats[f.alternative_id] ??= { up: 0, down: 0 };
      if (f.helpful) stats[f.alternative_id].up++;
      else stats[f.alternative_id].down++;
    }
    return stats;
  }
}
