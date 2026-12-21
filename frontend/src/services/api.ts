/** Appels à l'API Planchette. Le cookie de session est envoyé automatiquement (même origine). */
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: init.method ?? 'GET',
      credentials: 'include',
      headers: init.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Le serveur ne répond pas. Vérifiez que l\'API est lancée, puis réessayez.');
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    // Réponse non JSON : proxy de développement sans API derrière, par exemple.
  }
  if (!response.ok) {
    const message =
      (body as { message?: string } | null)?.message ??
      (response.status >= 500 ? 'Le serveur ne répond pas. Vérifiez que l\'API est lancée, puis réessayez.' : 'La requête a échoué.');
    throw new ApiError(response.status >= 502 && !body ? 0 : response.status, message);
  }
  return body as T;
}
