import { z } from 'zod';

export const playerTagSchema = z.enum(['Himass', 'TanVuu']);
export type PlayerTag = z.infer<typeof playerTagSchema>;

export const chatRoomSchema = z.enum(['community-appeal', 'tactical']);
export const roomMessageInputSchema = z.strictObject({
  text: z.string().trim().min(1).max(2000),
});
export const roomMessageSchema = z.strictObject({
  id: z.string().min(1),
  room: chatRoomSchema,
  uid: z.string().min(1),
  displayName: z.string().min(1).max(120),
  text: z.string().min(1).max(2000),
  createdAt: z.iso.datetime(),
});
export type ChatRoom = z.infer<typeof chatRoomSchema>;
export type RoomMessage = z.infer<typeof roomMessageSchema>;

export const reelQuerySchema = z.object({
  playerTag: playerTagSchema.optional(),
  tournamentStage: z.string().trim().min(1).max(80).optional(),
});

export const reelSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  videoUrl: z.url(),
  playerTags: z.array(playerTagSchema),
  tournamentStage: z.string().min(1),
  telemetry: z.object({
    fps: z.number().nonnegative(),
    verticalRecoilDeg: z.number(),
    syncOffsetMs: z.number(),
  }),
  endorseCount: z.number().int().nonnegative(),
});

export const endorseParamsSchema = z.object({
  reelId: z.string().regex(/^[a-f\d]{24}$/i, 'reelId must be a MongoDB ObjectId'),
});

export const voterIdSchema = z.uuid();

export const appealDraftSchema = z.strictObject({
  reelId: z.string().min(1),
  message: z.string().trim().min(1).max(4000),
});

export const appealDraftOutputSchema = z.strictObject({
  status: z.enum(['draft-saved', 'cancelled']),
  draft: appealDraftSchema.nullable(),
});

export const queryEvidenceTelemetryInputSchema = z.strictObject({
  playerTag: playerTagSchema.optional(),
  tournamentStage: z.string().trim().min(1).max(80).optional(),
});

export const queryEvidenceTelemetryOutputSchema = z.strictObject({
  reels: z.array(reelSchema),
  source: z.literal('appeal-hub-reel-api'),
  evidenceStatus: z.enum(['records-found', 'no-records']),
});

export const compareBanTimelineInputSchema = z.strictObject({
  clipTimestampUtc: z.iso.datetime({ offset: true }).optional(),
  suppliedBanTimestampUtc: z.iso.datetime({ offset: true }).optional(),
});

export const compareBanTimelineOutputSchema = z.strictObject({
  milestones: z.array(z.strictObject({
    date: z.iso.date(),
    summary: z.string(),
    sourceUrl: z.url(),
  })),
  timestampComparison: z.strictObject({
    deltaMs: z.number(),
    nearestFramesAt60Fps: z.number(),
    suppliedTimesVerified: z.literal(false),
  }).nullable(),
  sourcePrecision: z.literal('official notices publish dates, not exact ban-log timestamps'),
});

export type EndorseParams = z.infer<typeof endorseParamsSchema>;
export type AppealDraftInput = z.infer<typeof appealDraftSchema>;
export type AppealDraftOutput = z.infer<typeof appealDraftOutputSchema>;
export type QueryEvidenceTelemetryInput = z.infer<typeof queryEvidenceTelemetryInputSchema>;
export type QueryEvidenceTelemetryOutput = z.infer<typeof queryEvidenceTelemetryOutputSchema>;
export type CompareBanTimelineInput = z.infer<typeof compareBanTimelineInputSchema>;
export type CompareBanTimelineOutput = z.infer<typeof compareBanTimelineOutputSchema>;
export type Reel = z.infer<typeof reelSchema>;
export type ReelQuery = z.infer<typeof reelQuerySchema>;
