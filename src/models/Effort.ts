import { Schema, model, type Types } from 'mongoose';

/** Collection « efforts » : les séances suivies au chrono, avec chaque prise faite ou passée. */
export interface IEffort {
  userId: Types.ObjectId;
  effortId: string;
  planId: string;
  startedAt: Date;
  endedAt?: Date;
  log: { intakeId: string; takenAt: Date; status: 'taken' | 'skipped' }[];
}

const EffortSchema = new Schema<IEffort>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    effortId: { type: String, required: true },
    planId: { type: String, required: true },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date },
    log: [
      new Schema(
        {
          intakeId: { type: String, required: true },
          takenAt: { type: Date, required: true },
          status: { type: String, enum: ['taken', 'skipped'], required: true },
        },
        { _id: false },
      ),
    ],
  },
  { timestamps: true },
);

EffortSchema.index({ userId: 1, effortId: 1 }, { unique: true });

export const Effort = model<IEffort>('Effort', EffortSchema);
