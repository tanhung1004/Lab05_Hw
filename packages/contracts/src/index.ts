import { z } from 'zod';

export const endorseParamsSchema = z.object({
  reelId: z.string().min(1),
});

export const appealDraftSchema = z.object({
  reelId: z.string().min(1),
  message: z.string().trim().min(1).max(4000),
});

export type EndorseParams = z.infer<typeof endorseParamsSchema>;
export type AppealDraftInput = z.infer<typeof appealDraftSchema>;
