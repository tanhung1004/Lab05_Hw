import mongoose from 'mongoose';
import type { Types } from 'mongoose';
import type { PlayerTag } from '@appeal-hub/contracts';

interface ReelRecord {
  _id: Types.ObjectId;
  title: string;
  description: string;
  videoUrl: string;
  playerTags: PlayerTag[];
  tournamentStage: string;
  telemetry: {
    fps: number;
    verticalRecoilDeg: number;
    syncOffsetMs: number;
  };
  endorseCount: number;
}

const reelSchema = new mongoose.Schema<ReelRecord>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    videoUrl: {
      type: String,
      required: true,
      validate: { validator: (value: string) => /^https?:\/\//i.test(value), message: 'videoUrl must use HTTP or HTTPS' },
    },
    playerTags: { type: [String], enum: ['Himass', 'TanVuu'], required: true },
    tournamentStage: { type: String, required: true, trim: true },
    telemetry: {
      fps: { type: Number, min: 0, required: true },
      verticalRecoilDeg: { type: Number, required: true },
      syncOffsetMs: { type: Number, required: true },
    },
    endorseCount: { type: Number, min: 0, default: 0, required: true },
  },
  { timestamps: true },
);

export const ReelModel = mongoose.models.Reel ?? mongoose.model<ReelRecord>('Reel', reelSchema);
