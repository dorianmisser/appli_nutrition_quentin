import { Schema, model, type Types } from 'mongoose';

/**
 * Collection « accounts » : uniquement de quoi se connecter.
 * Les données de l'athlète sont dans « users », reliées par accountId : les identifiants
 * restent séparés des données personnelles.
 */
export interface IAccount {
  _id: Types.ObjectId;
  identifier: string;    // adresse e-mail, en minuscules
  passwordHash: string;  // argon2id, jamais le mot de passe en clair
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AccountSchema = new Schema<IAccount>(
  {
    identifier: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

export const Account = model<IAccount>('Account', AccountSchema);
