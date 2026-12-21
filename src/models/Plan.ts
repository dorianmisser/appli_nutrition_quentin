import { Schema, model, type Types } from 'mongoose';

/**
 * Collection « plans » : les stratégies de l'athlète, enregistrées telles qu'elles ont été calculées
 * (entrées, cibles et prises), pour qu'un changement de formules ne modifie pas les anciens plans.
 */
export interface IPlan {
  userId: Types.ObjectId;
  planId: string;        // identifiant généré par le front
  name: string;
  plan: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const PlanSchema = new Schema<IPlan>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: String, required: true },
    name: { type: String, default: '' },
    plan: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false },
);

PlanSchema.index({ userId: 1, planId: 1 }, { unique: true });

export const Plan = model<IPlan>('Plan', PlanSchema);
