import mongoose from 'mongoose';
import type { Types } from 'mongoose';

interface AppealSignatureRecord {
  reelId: Types.ObjectId;
  voterHash: string;
}

const appealSignatureSchema = new mongoose.Schema<AppealSignatureRecord>(
  {
    reelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reel', required: true },
    voterHash: { type: String, required: true },
  },
  { timestamps: true },
);

appealSignatureSchema.index({ reelId: 1, voterHash: 1 }, { unique: true });

export const AppealSignatureModel =
  mongoose.models.AppealSignature ?? mongoose.model<AppealSignatureRecord>('AppealSignature', appealSignatureSchema);
