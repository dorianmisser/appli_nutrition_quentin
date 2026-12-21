/**
 * Limite les tentatives de connexion ratées : 5 par adresse e-mail et par IP sur 15 minutes.
 * En mémoire : suffisant pour un seul serveur ; à déplacer dans MongoDB ou Redis si l'API est répliquée.
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const failures = new Map<string, number[]>();

export function isBlocked(key: string): boolean {
  const now = Date.now();
  const recent = (failures.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  failures.set(key, recent);
  return recent.length >= MAX_FAILURES;
}

export function recordFailure(key: string): void {
  failures.set(key, [...(failures.get(key) ?? []), Date.now()]);
}

export function clearFailures(key: string): void {
  failures.delete(key);
}
