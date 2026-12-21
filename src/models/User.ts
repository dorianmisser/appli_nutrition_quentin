import { Schema, model, type Types } from 'mongoose';

/**
 * Collection « users » : le profil de l'athlète et ses préférences.
 * Ses stratégies et séances sont dans « plans » et « efforts », reliées par userId.
 */
export interface IUser {
  _id: Types.ObjectId;
  accountId: Types.ObjectId;
  firstName: string;
  weightKg: number;
  heightCm?: number;
  age?: number;
  sex?: 'female' | 'male' | 'other';
  sweatRate: 'light' | 'moderate' | 'heavy';
  measuredSweatLossLh?: number;
  gutTraining: 'novice' | 'regular' | 'trained';
  caffeine: 'none' | 'low' | 'normal';
  tastes: string[];
  weeklyTrainingHours?: number;
  favoriteProductIds: string[];
  favoriteBrands: string[];
  /** Copie des fiches produits choisies (base OFF), pour retrouver les produits sur un autre appareil. */
  favoriteProducts: Record<string, unknown>[];
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    accountId: { type: Schema.Types.ObjectId, ref: 'Account', required: true, unique: true },
    firstName: { type: String, trim: true, default: '' },
    weightKg: { type: Number, required: true, min: 35, max: 200 },
    heightCm: { type: Number, min: 120, max: 230 },
    age: { type: Number, min: 12, max: 100 },
    sex: { type: String, enum: ['female', 'male', 'other'] },
    sweatRate: { type: String, enum: ['light', 'moderate', 'heavy'], required: true },
    measuredSweatLossLh: { type: Number, min: 0.2, max: 3 },
    gutTraining: { type: String, enum: ['novice', 'regular', 'trained'], required: true },
    caffeine: { type: String, enum: ['none', 'low', 'normal'], required: true },
    tastes: { type: [String], default: [] },
    weeklyTrainingHours: { type: Number, min: 0, max: 40 },
    favoriteProductIds: { type: [String], default: [] },
    favoriteBrands: { type: [String], default: [] },
    favoriteProducts: { type: Schema.Types.Mixed, default: () => [] },
  },
  { timestamps: true },
);

export const User = model<IUser>('User', UserSchema);
