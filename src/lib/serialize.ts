import type { IEffort } from '../models/Effort';
import type { IPlan } from '../models/Plan';
import type { IUser } from '../models/User';

const OPTIONAL = ['heightCm', 'age', 'sex', 'measuredSweatLossLh', 'weeklyTrainingHours'] as const;

/** Profil tel que le front l'attend (AthleteProfile), sans les champs internes à la base. */
export function profileOut(user: IUser) {
  const profile: Record<string, unknown> = {
    firstName: user.firstName,
    weightKg: user.weightKg,
    sweatRate: user.sweatRate,
    gutTraining: user.gutTraining,
    caffeine: user.caffeine,
    tastes: user.tastes,
    favoriteProductIds: user.favoriteProductIds,
    favoriteBrands: user.favoriteBrands,
    favoriteProducts: user.favoriteProducts,
    updatedAt: user.updatedAt?.toISOString?.() ?? '',
  };
  for (const key of OPTIONAL) if (user[key] !== undefined && user[key] !== null) profile[key] = user[key];
  return profile;
}

export function planOut(doc: IPlan) {
  return doc.plan;
}

export function effortOut(doc: IEffort) {
  return {
    id: doc.effortId,
    planId: doc.planId,
    startedAt: doc.startedAt.toISOString(),
    endedAt: doc.endedAt ? doc.endedAt.toISOString() : undefined,
    log: doc.log.map((l) => ({ intakeId: l.intakeId, takenAt: new Date(l.takenAt).toISOString(), status: l.status })),
  };
}

/** Champs du profil à écrire en base ; une valeur absente ou nulle efface le champ facultatif. */
export function profileIn(profile: Record<string, unknown>) {
  const set: Record<string, unknown> = {};
  const unset: Record<string, ''> = {};
  for (const [key, value] of Object.entries(profile)) {
    if (value === null || value === undefined) unset[key] = '';
    else set[key] = value;
  }
  for (const key of OPTIONAL) if (!(key in set)) unset[key] = '';
  return { set, unset };
}
