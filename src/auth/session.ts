import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

/**
 * Session : un jeton signé dans un cookie httpOnly (illisible par le JavaScript de la page).
 * AUTH_SECRET doit être une longue chaîne aléatoire, différente pour chaque installation.
 */
export const SESSION_COOKIE = 'chtri_session';
const SESSION_DAYS = 30;

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error('AUTH_SECRET manquant ou trop court (32 caractères minimum) dans le fichier .env.');
  }
  return value;
}

/** Vérifie la configuration au démarrage plutôt qu'à la première connexion. */
export function assertAuthConfig(): void {
  secret();
}

export function openSession(res: Response, accountId: string): void {
  const token = jwt.sign({ sub: accountId }, secret(), { expiresIn: `${SESSION_DAYS}d` });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_DAYS * 24 * 3600 * 1000,
    path: '/',
  });
}

export function closeSession(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

export interface AuthedRequest extends Request {
  accountId?: string;
}

export function readSession(req: Request): string | null {
  const token = req.cookies?.[SESSION_COOKIE];
  if (typeof token !== 'string') return null;
  try {
    const payload = jwt.verify(token, secret());
    return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const accountId = readSession(req);
  if (!accountId) {
    res.status(401).json({ message: 'Connectez-vous pour continuer.' });
    return;
  }
  req.accountId = accountId;
  next();
}
