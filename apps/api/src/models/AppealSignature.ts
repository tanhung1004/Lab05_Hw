import { model, models, Schema, Types } from 'mongoose';

interface AppealSignatureRecord {
  reelId: Types.ObjectId;
  voterHash: string;
}

const appealSignatureSchema = new Schema<AppealSignatureRecord>(
  {
    reelId: { type: Schema.Types.ObjectId, ref: 'Reel', required: true },
    voterHash: { type: String, required: true },
  },
  { timestamps: true },
);

appealSignatureSchema.index({ reelId: 1, voterHash: 1 }, { unique: true });

export const AppealSignatureModel =
  models.AppealSignature ?? model<AppealSignatureRecord>('AppealSignature', appealSignatureSchema);
