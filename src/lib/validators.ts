import { z } from 'zod';

export const credentialsSchema = z.object({
  identifier: z.string().trim().toLowerCase().email('Indiquez une adresse e-mail valide.'),
  password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères.').max(200),
});

const optionalNumber = (min: number, max: number) => z.number().min(min).max(max).optional().nullable();

export const profileSchema = z.object({
  firstName: z.string().trim().max(60).default(''),
  weightKg: z.number({ invalid_type_error: 'Indiquez votre poids.' }).min(35, 'Poids entre 35 et 200 kg.').max(200, 'Poids entre 35 et 200 kg.'),
  heightCm: optionalNumber(120, 230),
  age: optionalNumber(12, 100),
  sex: z.enum(['female', 'male', 'other']).optional().nullable(),
  sweatRate: z.enum(['light', 'moderate', 'heavy']),
  measuredSweatLossLh: optionalNumber(0.2, 3),
  gutTraining: z.enum(['novice', 'regular', 'trained']),
  caffeine: z.enum(['none', 'low', 'normal']),
  tastes: z.array(z.enum(['sweet', 'salty', 'neutral'])).max(3).default([]),
  weeklyTrainingHours: optionalNumber(0, 40),
  favoriteProductIds: z.array(z.string().max(80)).max(200).default([]),
  favoriteBrands: z.array(z.string().max(80)).max(100).default([]),
  favoriteProducts: z.array(z.record(z.unknown())).max(200).default([]),
});

export const registerSchema = credentialsSchema.extend({ profile: profileSchema });

export const planSchema = z
  .object({
    id: z.string().min(1).max(80),
    createdAt: z.string(),
    inputs: z.object({ name: z.string().max(200) }).passthrough(),
  })
  .passthrough();

export const effortSchema = z.object({
  id: z.string().min(1).max(80),
  planId: z.string().min(1).max(80),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().optional().nullable(),
  log: z
    .array(z.object({ intakeId: z.string().max(120), takenAt: z.string().datetime(), status: z.enum(['taken', 'skipped']) }))
    .max(500),
});

/** Premier message d'erreur lisible d'une validation Zod. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Données invalides.';
}
