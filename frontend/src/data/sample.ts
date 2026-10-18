import { buildPlan } from '../domain/schedule';
import type { AthleteProfile, SessionInputs } from '../domain/types';
import { CATALOGUE } from './catalogue';

export const DEFAULT_PROFILE: AthleteProfile = {
  firstName: '',
  weightKg: 70,
  sweatRate: 'moderate',
  gutTraining: 'regular',
  caffeine: 'normal',
  tastes: ['sweet'],
  favoriteProductIds: ['cat-boisson-effort', 'cat-gel', 'cat-gel-cafe', 'cat-barre', 'cat-banane'],
  updatedAt: '',
};

export const DEFAULT_SESSION: SessionInputs = {
  name: '',
  sport: 'endurance',
  durationMin: 120,
  intensity: 'medium',
  goal: 'perform',
  weather: 'mild',
  isRace: false,
  nextSessionWithin24h: false,
  intakeIntervalMin: 20,
};

/** Plan d'exemple affiché sur l'accueil : un triathlon distance olympique. */
export const samplePlan = buildPlan(
  { ...DEFAULT_PROFILE, firstName: 'Exemple' },
  { ...DEFAULT_SESSION, name: 'Triathlon M', durationMin: 160, intensity: 'high', isRace: true },
  CATALOGUE.filter((p) => DEFAULT_PROFILE.favoriteProductIds.includes(p.id)),
);
