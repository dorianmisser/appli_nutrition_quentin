import type { AthleteProfile, EffortSession, FuelPlan, Product } from '../domain/types';
import { api, ApiError } from './api';
import { rememberProduct, resolveProducts } from './products';

/**
 * Données de l'athlète connecté, stockées dans MongoDB par l'API (collections accounts, users, plans, efforts).
 * Les pages lisent une copie en mémoire, chargée à la connexion, et l'API est mise à jour à chaque écriture.
 */
export type SessionStatus = 'loading' | 'signedOut' | 'signedIn' | 'offline';

interface SessionPayload {
  account: { identifier: string };
  profile: AthleteProfile & { favoriteProducts?: Product[] };
  plans: FuelPlan[];
  efforts: EffortSession[];
}

interface State {
  status: SessionStatus;
  identifier: string;
  profile: AthleteProfile | null;
  plans: FuelPlan[];
  efforts: EffortSession[];
}

let state: State = { status: 'loading', identifier: '', profile: null, plans: [], efforts: [] };

function update(patch: Partial<State>): void {
  state = { ...state, ...patch };
  window.dispatchEvent(new CustomEvent('chtri:storage'));
}

function adopt(payload: SessionPayload): void {
  const { favoriteProducts = [], ...profile } = payload.profile;
  favoriteProducts.forEach(rememberProduct);
  // Séances suivies hors ligne et pas encore envoyées : la version de l'appareil est la plus récente.
  const local = Object.values(pending());
  const efforts = [...local, ...payload.efforts.filter((e) => !local.some((l) => l.id === e.id))];
  update({ status: 'signedIn', identifier: payload.account.identifier, profile, plans: payload.plans, efforts });
  if (local.length) flushPendingEfforts();
}

/** Fiches des produits de la base OFF choisis, gardées avec le profil pour les retrouver sur un autre appareil. */
function withProductSnapshots(profile: AthleteProfile) {
  const favoriteProducts = resolveProducts(profile.favoriteProductIds).filter((p) => p.source === 'api');
  return { ...profile, firstName: profile.firstName.trim(), favoriteProducts };
}

function onAuthError(error: unknown): never {
  if (error instanceof ApiError && error.status === 401) update({ status: 'signedOut', profile: null, plans: [], efforts: [] });
  throw error;
}

export const sessionStore = {
  status: () => state.status,
  isSignedIn: () => state.status === 'signedIn',
  identifier: () => state.identifier,

  /** Au chargement de l'application : reprend la session en cours s'il y en a une. */
  async load(): Promise<void> {
    try {
      adopt(await api<SessionPayload>('/api/auth/me'));
    } catch (error) {
      update({ status: error instanceof ApiError && error.status === 401 ? 'signedOut' : 'offline' });
    }
  },

  async register(identifier: string, password: string, profile: AthleteProfile): Promise<void> {
    adopt(await api<SessionPayload>('/api/auth/register', { method: 'POST', body: { identifier, password, profile: withProductSnapshots(profile) } }));
  },

  async login(identifier: string, password: string): Promise<void> {
    adopt(await api<SessionPayload>('/api/auth/login', { method: 'POST', body: { identifier, password } }));
  },

  async logout(): Promise<void> {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } finally {
      update({ status: 'signedOut', identifier: '', profile: null, plans: [], efforts: [] });
    }
  },

  /** Supprime le compte et toutes les données de l'athlète. */
  async deleteAccount(): Promise<void> {
    await api('/api/me', { method: 'DELETE' }).catch(onAuthError);
    update({ status: 'signedOut', identifier: '', profile: null, plans: [], efforts: [] });
  },
};

export const profileStore = {
  get: () => state.profile,
  async save(profile: AthleteProfile): Promise<void> {
    const previous = state.profile;
    update({ profile: { ...profile, updatedAt: new Date().toISOString() } });
    try {
      const saved = await api<AthleteProfile>('/api/me/profile', { method: 'PUT', body: withProductSnapshots(profile) });
      const { favoriteProducts: _ignored, ...rest } = saved as AthleteProfile & { favoriteProducts?: unknown };
      update({ profile: rest });
    } catch (error) {
      update({ profile: previous });
      onAuthError(error);
    }
  },
};

export const planStore = {
  list: () => [...state.plans].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  get: (id: string) => state.plans.find((p) => p.id === id) ?? null,
  async save(plan: FuelPlan): Promise<void> {
    await api(`/api/me/plans/${encodeURIComponent(plan.id)}`, { method: 'PUT', body: plan }).catch(onAuthError);
    update({ plans: [plan, ...state.plans.filter((p) => p.id !== plan.id)] });
  },
  async remove(id: string): Promise<void> {
    await api(`/api/me/plans/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(onAuthError);
    update({ plans: state.plans.filter((p) => p.id !== id), efforts: state.efforts.filter((e) => e.planId !== id) });
  },
};

// Pendant l'effort, le réseau peut manquer : la séance est gardée sur l'appareil et renvoyée dès que possible.
const PENDING_KEY = 'chtri:pending-efforts';

function pending(): Record<string, EffortSession> {
  try {
    return JSON.parse(window.localStorage.getItem(PENDING_KEY) ?? '{}') as Record<string, EffortSession>;
  } catch {
    return {};
  }
}

function setPending(value: Record<string, EffortSession>): void {
  try {
    window.localStorage.setItem(PENDING_KEY, JSON.stringify(value));
  } catch {
    /* stockage indisponible */
  }
}

async function pushEffort(session: EffortSession): Promise<void> {
  setPending({ ...pending(), [session.id]: session });
  try {
    await api(`/api/me/efforts/${encodeURIComponent(session.id)}`, { method: 'PUT', body: session });
    const rest = pending();
    if (rest[session.id] === session || JSON.stringify(rest[session.id]) === JSON.stringify(session)) {
      delete rest[session.id];
      setPending(rest);
    }
  } catch {
    // Nouvel essai à la prochaine écriture ou au retour du réseau.
  }
}

export function flushPendingEfforts(): void {
  Object.values(pending()).forEach((s) => void pushEffort(s));
}

if (typeof window !== 'undefined') window.addEventListener('online', flushPendingEfforts);

export const effortStore = {
  list: () => [...state.efforts].sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
  get: (id: string) => state.efforts.find((e) => e.id === id) ?? null,
  active: () => state.efforts.find((e) => !e.endedAt) ?? null,
  /** Mise à jour immédiate à l'écran, envoi à l'API en arrière-plan (le chrono ne doit jamais attendre le réseau). */
  save(session: EffortSession): void {
    update({ efforts: [session, ...state.efforts.filter((e) => e.id !== session.id)] });
    void pushEffort(session);
  },
};
