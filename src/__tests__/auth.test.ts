import { hash, verify } from '@node-rs/argon2';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { clearFailures, isBlocked, recordFailure } from '../auth/rateLimit';
import { profileIn } from '../lib/serialize';
import { credentialsSchema, profileSchema, registerSchema } from '../lib/validators';

/*
 * Tests sans base de données : validation, sessions, limitation des tentatives, routes protégées.
 * Les parcours qui écrivent en base (inscription réussie, plans, séances) se vérifient avec l'API lancée.
 */
beforeAll(() => {
  process.env.AUTH_SECRET = 'x'.repeat(48);
});

const profile = { weightKg: 68, sweatRate: 'moderate', gutTraining: 'regular', caffeine: 'normal' };

describe('validation', () => {
  it('normalise l\'identifiant et exige 8 caractères', () => {
    expect(credentialsSchema.parse({ identifier: ' Quentin@Exemple.FR ', password: '12345678' }).identifier).toBe('quentin@exemple.fr');
    expect(credentialsSchema.safeParse({ identifier: 'quentin', password: '12345678' }).success).toBe(false);
    expect(credentialsSchema.safeParse({ identifier: 'q@e.fr', password: 'court' }).success).toBe(false);
  });
  it('refuse un poids hors limites et accepte un profil minimal', () => {
    expect(profileSchema.safeParse({ ...profile, weightKg: 20 }).success).toBe(false);
    const parsed = profileSchema.parse(profile);
    expect(parsed.favoriteProductIds).toEqual([]);
    expect(registerSchema.safeParse({ identifier: 'q@e.fr', password: '12345678', profile }).success).toBe(true);
  });
  it('efface les champs facultatifs absents à l\'enregistrement', () => {
    const { set, unset } = profileIn({ ...profile, age: null });
    expect(set.weightKg).toBe(68);
    expect(unset).toHaveProperty('age');
    expect(unset).toHaveProperty('heightCm');
  });
});

describe('mots de passe et tentatives', () => {
  it('chiffre avec argon2 et vérifie', async () => {
    const h = await hash('motdepasse1');
    expect(h).not.toContain('motdepasse1');
    expect(await verify(h, 'motdepasse1')).toBe(true);
    expect(await verify(h, 'autre')).toBe(false);
  });
  it('bloque après 5 échecs', () => {
    const key = 'ip:q@e.fr';
    for (let i = 0; i < 5; i += 1) recordFailure(key);
    expect(isBlocked(key)).toBe(true);
    clearFailures(key);
    expect(isBlocked(key)).toBe(false);
  });
});

describe('routes', () => {
  const app = () => createApp();
  it('répond sur /health', async () => {
    expect((await request(app()).get('/health')).body).toEqual({ status: 'ok' });
  });
  it('renvoie 401 sans session', async () => {
    expect((await request(app()).get('/api/auth/me')).status).toBe(401);
    expect((await request(app()).put('/api/me/profile').send(profile)).status).toBe(401);
    expect((await request(app()).put('/api/me/plans/abc').send({})).status).toBe(401);
    expect((await request(app()).delete('/api/me')).status).toBe(401);
  });
  it('refuse un cookie de session falsifié', async () => {
    const res = await request(app()).get('/api/auth/me').set('Cookie', 'chtri_session=faux.jeton.signe');
    expect(res.status).toBe(401);
  });
  it('valide l\'inscription avant toute écriture', async () => {
    const res = await request(app()).post('/api/auth/register').send({ identifier: 'pas-un-email', password: '12345678', profile });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/e-mail/);
  });
  it('déconnecte en effaçant le cookie', async () => {
    const res = await request(app()).post('/api/auth/logout');
    expect(res.status).toBe(204);
    expect(String(res.headers['set-cookie'])).toMatch(/chtri_session=;/);
  });
});
