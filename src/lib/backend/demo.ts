// Backend de démonstration : tout est stocké dans le navigateur (localStorage).
// Il reproduit les règles d'accès de Supabase (RLS) pour que la démo soit fidèle.
import { SEED_ALTERNATIVES, SEED_PERFUMES } from '../../data/seed';
import { interpretLocally } from '../notes';
import { suggestLocally } from '../localEngine';
import type { Alternative, ContributionRow, DiscontinuedPerfume, Profile, Role } from '../types';
import type { Backend } from './types';

const KEY = 'sillage-demo-v1';

interface DemoUser extends Profile {
  email: string;
  password: string;
}

interface DemoState {
  perfumes: DiscontinuedPerfume[];
  alternatives: Alternative[];
  feedback: { alternative_id: string; helpful: boolean; created_at: string }[];
  searches: { query_type: string; query_text: string; created_at: string }[];
  users: DemoUser[];
  sessionUserId: string | null;
}

export const DEMO_ACCOUNTS = [
  { email: 'conseillere@sillage.demo', password: 'demo', label: 'Conseillère (démo)' },
  { email: 'admin@sillage.demo', password: 'demo', label: 'Admin (démo)' },
];

function initialState(): DemoState {
  return {
    perfumes: structuredClone(SEED_PERFUMES),
    alternatives: structuredClone(SEED_ALTERNATIVES),
    feedback: [],
    searches: [],
    users: [
      { id: 'demo-advisor', email: DEMO_ACCOUNTS[0].email, password: 'demo', role: 'advisor', display_name: 'Léa, conseillère à Toulouse' },
      { id: 'demo-admin', email: DEMO_ACCOUNTS[1].email, password: 'demo', role: 'admin', display_name: 'Administratrice' },
    ],
    sessionUserId: null,
  };
}

const delay = (ms = 220) => new Promise((r) => setTimeout(r, ms));
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `id-${Math.random().toString(36).slice(2)}`);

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

  reset() {
    this.state = initialState();
    this.save();
    this.listeners.forEach((l) => l());
  }

  private me(): DemoUser | null {
    return this.state.users.find((u) => u.id === this.state.sessionUserId) ?? null;
  }

  private require(roles: Role[]): DemoUser {
    const me = this.me();
    if (!me || !roles.includes(me.role)) throw new Error("Vous n'avez pas les droits pour cette action.");
    return me;
  }

  // ---------- Public ----------
  async listPerfumes() {
    await delay(80);
    return this.state.perfumes.filter((p) => p.status === 'approved').sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }

  async getPerfume(id: string) {
    await delay(80);
    const p = this.state.perfumes.find((x) => x.id === id);
    if (!p) return null;
    const me = this.me();
    if (p.status !== 'approved' && me?.role !== 'admin' && p.created_by !== me?.id) return null;
    return p;
  }

  async listApprovedAlternatives(perfumeIds?: string[]) {
    await delay(80);
    return this.state.alternatives.filter(
      (a) => a.status === 'approved' && (!perfumeIds || (a.discontinued_perfume_id && perfumeIds.includes(a.discontinued_perfume_id))),
    );
  }

  async logSearch(query_type: string, query_text: string) {
    this.state.searches.push({ query_type, query_text, created_at: new Date().toISOString() });
    this.save();
  }

  async sendFeedback(alternative_id: string, helpful: boolean) {
    await delay(120);
    this.state.feedback.push({ alternative_id, helpful, created_at: new Date().toISOString() });
    this.save();
  }

  // ---------- IA (simulée en local) ----------
  async aiInterpret(text: string) {
    await delay(600);
    return interpretLocally(text);
  }

  async aiSuggest(req: Parameters<Backend['aiSuggest']>[0]) {
    await delay(900);
    const suggestions = suggestLocally(req).map((s) => {
      // Comme en production, les suggestions IA sont conservées (une seule fois) pour relecture par l'admin.
      const existing = this.state.alternatives.find(
        (a) => a.source === 'ai' && a.discontinued_perfume_id === s.discontinued_perfume_id && a.name === s.name && a.brand === s.brand,
      );
      if (existing) return { ...existing, status: 'approved' as const };
      const saved = { ...s, id: newId(), status: 'pending' as const };
      this.state.alternatives.push(saved);
      return { ...saved, status: 'approved' as const };
    });
    this.save();
    return suggestions;
  }

  // ---------- Auth ----------
  async getProfile(): Promise<Profile | null> {
    const me = this.me();
    return me ? { id: me.id, role: me.role, display_name: me.display_name, email: me.email } : null;
  }

  onAuthChange(cb: () => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  async signIn(email: string, password: string) {
    await delay();
    const user = this.state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || user.password !== password) throw new Error('Email ou mot de passe incorrect.');
    this.state.sessionUserId = user.id;
    this.save();
    this.listeners.forEach((l) => l());
  }

  async signUp(email: string, password: string, displayName: string) {
    await delay();
    if (this.state.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('Un compte existe déjà avec cet email.');
    }
    const user: DemoUser = { id: newId(), email: email.trim(), password, role: 'advisor', display_name: displayName };
    this.state.users.push(user);
    this.state.sessionUserId = user.id;
    this.save();
    this.listeners.forEach((l) => l());
    return { needsConfirmation: false };
  }

  async signOut() {
    this.state.sessionUserId = null;
    this.save();
    this.listeners.forEach((l) => l());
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
      created_at: new Date().toISOString(),
    };
    this.state.alternatives.push(alt);
    this.save();
    return alt;
  }

  private withPerfume(a: Alternative): ContributionRow {
    return { alternative: a, perfume: this.state.perfumes.find((p) => p.id === a.discontinued_perfume_id) ?? null };
  }

  async myContributions() {
    const me = this.require(['advisor', 'admin']);
    await delay(120);
    return this.state.alternatives
      .filter((a) => a.contributor_id === me.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((a) => this.withPerfume(a));
  }

  // ---------- Admin ----------
  async listContributions(status: Alternative['status'], source: Alternative['source']) {
    this.require(['admin']);
    await delay(120);
    return this.state.alternatives
      .filter((a) => a.status === status && a.source === source)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((a) => this.withPerfume(a));
  }

  async updateAlternative(id: string, patch: Parameters<Backend['updateAlternative']>[1]) {
    this.require(['admin']);
    await delay(120);
    const alt = this.state.alternatives.find((a) => a.id === id);
    if (!alt) throw new Error('Contribution introuvable.');
    Object.assign(alt, patch);
    if (patch.status === 'approved' && alt.discontinued_perfume_id) {
      const p = this.state.perfumes.find((x) => x.id === alt.discontinued_perfume_id);
      if (p && p.status === 'pending') p.status = 'approved';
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
