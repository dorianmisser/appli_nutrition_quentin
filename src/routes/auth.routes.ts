import { hash, verify } from '@node-rs/argon2';
import { Router } from 'express';
import { clearFailures, isBlocked, recordFailure } from '../auth/rateLimit';
import { closeSession, openSession, readSession } from '../auth/session';
import { asyncHandler } from '../lib/asyncHandler';
import { effortOut, planOut, profileIn, profileOut } from '../lib/serialize';
import { credentialsSchema, firstIssue, registerSchema } from '../lib/validators';
import { Account } from '../models/Account';
import { Effort } from '../models/Effort';
import { Plan } from '../models/Plan';
import { User } from '../models/User';

const router = Router();
const WRONG_CREDENTIALS = 'Adresse e-mail ou mot de passe incorrect.';

/** Tout ce dont le front a besoin après connexion : compte, profil, stratégies et séances. */
export async function sessionPayload(accountId: string) {
  const account = await Account.findById(accountId).lean();
  if (!account) return null;
  const user = await User.findOne({ accountId: account._id }).lean();
  if (!user) return null;
  const [plans, efforts] = await Promise.all([
    Plan.find({ userId: user._id }).sort({ createdAt: -1 }).lean(),
    Effort.find({ userId: user._id }).sort({ startedAt: -1 }).lean(),
  ]);
  return {
    account: { identifier: account.identifier },
    profile: profileOut(user),
    plans: plans.map(planOut),
    efforts: efforts.map(effortOut),
  };
}

// POST /api/auth/register — crée le compte et le profil de l'athlète en une fois.
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: firstIssue(parsed.error) });
      return;
    }
    const { identifier, password, profile } = parsed.data;
    if (await Account.exists({ identifier })) {
      res.status(409).json({ message: 'Un compte existe déjà avec cette adresse e-mail. Connectez-vous.' });
      return;
    }
    const account = await Account.create({ identifier, passwordHash: await hash(password), lastLoginAt: new Date() });
    try {
      const { set } = profileIn(profile);
      await User.create({ ...set, accountId: account._id });
    } catch (error) {
      await Account.deleteOne({ _id: account._id });
      throw error;
    }
    openSession(res, account._id.toString());
    res.status(201).json(await sessionPayload(account._id.toString()));
  }),
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const parsed = credentialsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: WRONG_CREDENTIALS });
      return;
    }
    const { identifier, password } = parsed.data;
    const key = `${req.ip}:${identifier}`;
    if (isBlocked(key)) {
      res.status(429).json({ message: 'Trop de tentatives. Réessayez dans 15 minutes.' });
      return;
    }
    const account = await Account.findOne({ identifier });
    const valid = account ? await verify(account.passwordHash, password) : false;
    if (!account || !valid) {
      recordFailure(key);
      res.status(401).json({ message: WRONG_CREDENTIALS });
      return;
    }
    clearFailures(key);
    account.lastLoginAt = new Date();
    await account.save();
    openSession(res, account._id.toString());
    res.json(await sessionPayload(account._id.toString()));
  }),
);

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  closeSession(res);
  res.status(204).end();
});

// GET /api/auth/me — session en cours, ou 401.
router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const accountId = readSession(req);
    const payload = accountId ? await sessionPayload(accountId) : null;
    if (!payload) {
      closeSession(res);
      res.status(401).json({ message: 'Aucune session.' });
      return;
    }
    res.json(payload);
  }),
);

export default router;
