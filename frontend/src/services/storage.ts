import type { AthleteProfile, EffortSession, FuelPlan } from '../domain/types';

/**
 * Persistance côté navigateur. Les pages n'appellent que ces fonctions :
 * le jour où l'API expose profils et plans (MongoDB), seul ce fichier change.
 */
const PREFIX = 'chtri:';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Stockage indisponible (navigation privée, quota) : l'application reste utilisable sans sauvegarde.
  }
  window.dispatchEvent(new CustomEvent('chtri:storage', { detail: key }));
}

/**
 * Session sur cet appareil. En attendant les comptes côté API, se déconnecter masque le profil,
 * les plans et les séances sans les effacer : se reconnecter les fait réapparaître.
 * Sans valeur enregistrée, un profil existant compte comme connecté.
 */
export const sessionStore = {
  isSignedIn: () => read<boolean>('session', true) && read<AthleteProfile | null>('profile', null) !== null,
  /** Un profil est enregistré sur cet appareil, même si la personne est déconnectée. */
  hasSavedProfile: () => read<AthleteProfile | null>('profile', null) !== null,
  savedFirstName: () => read<AthleteProfile | null>('profile', null)?.firstName ?? '',
  signIn: () => write('session', true),
  signOut: () => write('session', false),
  /** Oublie le profil enregistré sur cet appareil, avec ses plans et ses séances. */
  forget: () => {
    try {
      ['profile', 'plans', 'efforts', 'session'].forEach((k) => window.localStorage.removeItem(PREFIX + k));
    } catch {
      /* stockage indisponible */
    }
    window.dispatchEvent(new CustomEvent('chtri:storage', { detail: 'session' }));
  },
};

const signedIn = () => read<boolean>('session', true);

export const profileStore = {
  get: () => (signedIn() ? read<AthleteProfile | null>('profile', null) : null),
  save: (profile: AthleteProfile) => {
    write('profile', { ...profile, updatedAt: new Date().toISOString() });
    write('session', true);
  },
};

export const planStore = {
  list: () => (signedIn() ? read<FuelPlan[]>('plans', []) : []).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  get: (id: string) => (signedIn() ? read<FuelPlan[]>('plans', []).find((p) => p.id === id) ?? null : null),
  save: (plan: FuelPlan) => write('plans', [plan, ...read<FuelPlan[]>('plans', []).filter((p) => p.id !== plan.id)]),
  remove: (id: string) => {
    write('plans', read<FuelPlan[]>('plans', []).filter((p) => p.id !== id));
    write('efforts', read<EffortSession[]>('efforts', []).filter((e) => e.planId !== id));
  },
};

export const effortStore = {
  list: () => (signedIn() ? read<EffortSession[]>('efforts', []) : []).sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
  get: (id: string) => read<EffortSession[]>('efforts', []).find((e) => e.id === id) ?? null,
  active: () => (signedIn() ? read<EffortSession[]>('efforts', []).find((e) => !e.endedAt) ?? null : null),
  save: (session: EffortSession) =>
    write('efforts', [session, ...read<EffortSession[]>('efforts', []).filter((e) => e.id !== session.id)]),
};
