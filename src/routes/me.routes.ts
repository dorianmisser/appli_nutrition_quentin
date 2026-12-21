import { Router, type Response } from 'express';
import { closeSession, requireAuth, type AuthedRequest } from '../auth/session';
import { asyncHandler } from '../lib/asyncHandler';
import { effortOut, profileIn, profileOut } from '../lib/serialize';
import { effortSchema, firstIssue, planSchema, profileSchema } from '../lib/validators';
import { Account } from '../models/Account';
import { Effort } from '../models/Effort';
import { Plan } from '../models/Plan';
import { User } from '../models/User';

/** Données de l'athlète connecté. Chaque route ne voit que les documents de son propre compte. */
const router = Router();
router.use(requireAuth);

async function currentUser(req: AuthedRequest, res: Response) {
  const user = await User.findOne({ accountId: req.accountId });
  if (!user) {
    closeSession(res);
    res.status(401).json({ message: 'Compte introuvable. Connectez-vous à nouveau.' });
  }
  return user;
}

// PUT /api/me/profile
router.put(
  '/profile',
  asyncHandler<AuthedRequest>(async (req, res) => {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: firstIssue(parsed.error) });
      return;
    }
    const user = await currentUser(req, res);
    if (!user) return;
    const { set, unset } = profileIn(parsed.data);
    const updated = await User.findByIdAndUpdate(user._id, { $set: set, $unset: unset }, { new: true, runValidators: true }).lean();
    res.json(profileOut(updated!));
  }),
);

// PUT /api/me/plans/:planId — enregistre ou remplace une stratégie.
router.put(
  '/plans/:planId',
  asyncHandler<AuthedRequest>(async (req, res) => {
    const parsed = planSchema.safeParse(req.body);
    if (!parsed.success || parsed.data.id !== req.params.planId) {
      res.status(400).json({ message: parsed.success ? 'Identifiant de plan incohérent.' : firstIssue(parsed.error) });
      return;
    }
    const user = await currentUser(req, res);
    if (!user) return;
    await Plan.findOneAndUpdate(
      { userId: user._id, planId: parsed.data.id },
      { $set: { name: parsed.data.inputs.name, plan: parsed.data } },
      { upsert: true },
    );
    res.status(204).end();
  }),
);

// DELETE /api/me/plans/:planId — supprime la stratégie et les séances suivies avec elle.
router.delete(
  '/plans/:planId',
  asyncHandler<AuthedRequest>(async (req, res) => {
    const user = await currentUser(req, res);
    if (!user) return;
    await Promise.all([
      Plan.deleteOne({ userId: user._id, planId: req.params.planId }),
      Effort.deleteMany({ userId: user._id, planId: req.params.planId }),
    ]);
    res.status(204).end();
  }),
);

// PUT /api/me/efforts/:effortId — enregistre l'état d'une séance suivie au chrono.
router.put(
  '/efforts/:effortId',
  asyncHandler<AuthedRequest>(async (req, res) => {
    const parsed = effortSchema.safeParse(req.body);
    if (!parsed.success || parsed.data.id !== req.params.effortId) {
      res.status(400).json({ message: parsed.success ? 'Identifiant de séance incohérent.' : firstIssue(parsed.error) });
      return;
    }
    const user = await currentUser(req, res);
    if (!user) return;
    const e = parsed.data;
    const set: Record<string, unknown> = {
      planId: e.planId,
      startedAt: new Date(e.startedAt),
      log: e.log.map((l) => ({ ...l, takenAt: new Date(l.takenAt) })),
    };
    if (e.endedAt) set.endedAt = new Date(e.endedAt);
    const doc = await Effort.findOneAndUpdate(
      { userId: user._id, effortId: e.id },
      e.endedAt ? { $set: set } : { $set: set, $unset: { endedAt: '' } },
      { upsert: true, new: true },
    ).lean();
    res.json(effortOut(doc!));
  }),
);

// DELETE /api/me — supprime le compte et toutes les données de l'athlète (droit à l'effacement).
router.delete(
  '/',
  asyncHandler<AuthedRequest>(async (req, res) => {
    const user = await User.findOne({ accountId: req.accountId });
    if (user) {
      await Promise.all([Plan.deleteMany({ userId: user._id }), Effort.deleteMany({ userId: user._id }), user.deleteOne()]);
    }
    await Account.deleteOne({ _id: req.accountId });
    closeSession(res);
    res.status(204).end();
  }),
);

export default router;
