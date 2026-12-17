import { createHash } from 'node:crypto';
import { Router } from 'express';
import { endorseParamsSchema, reelQuerySchema, voterIdSchema } from '@appeal-hub/contracts';
import { AppealSignatureModel } from '../models/AppealSignature.js';
import { ReelModel } from '../models/Reel.js';
import { ApiError } from '../middleware/errors.js';

export const reelsRouter = Router();

reelsRouter.get('/', async (req, res) => {
  const parsedQuery = reelQuerySchema.safeParse({
    playerTag: req.query.playerTag,
    tournamentStage: req.query.tournamentStage,
  });
  if (!parsedQuery.success) {
    throw new ApiError(400, 'INVALID_FILTER', 'The requested reel filters are invalid.');
  }

  const filter: Record<string, unknown> = {};
  if (parsedQuery.data.playerTag) filter.playerTags = parsedQuery.data.playerTag;
  if (parsedQuery.data.tournamentStage) filter.tournamentStage = parsedQuery.data.tournamentStage;

  const reels = await ReelModel.find(filter).sort({ createdAt: -1 }).lean().exec();
  res.json({
    reels: reels.map((reel) => ({
      id: reel._id.toString(),
      title: reel.title,
      description: reel.description,
      videoUrl: reel.videoUrl,
      playerTags: reel.playerTags,
      tournamentStage: reel.tournamentStage,
      telemetry: reel.telemetry,
      endorseCount: reel.endorseCount,
    })),
  });
});

reelsRouter.patch('/:reelId/endorse', async (req, res) => {
  const parsedParams = endorseParamsSchema.safeParse({ reelId: req.params.reelId });
  if (!parsedParams.success) {
    throw new ApiError(400, 'INVALID_REEL_ID', 'The reel id is invalid.');
  }

  const parsedVoterId = voterIdSchema.safeParse(req.get('x-voter-id'));
  if (!parsedVoterId.success) {
    throw new ApiError(400, 'INVALID_VOTER_ID', 'A valid anonymous voter id is required.');
  }

  const reelId = parsedParams.data.reelId;
  const existingReel = await ReelModel.exists({ _id: reelId });
  if (!existingReel) throw new ApiError(404, 'REEL_NOT_FOUND', 'The requested reel was not found.');

  const voterHash = createHash('sha256').update(parsedVoterId.data).digest('hex');
  await AppealSignatureModel.create({ reelId, voterHash });

  const updatedReel = await ReelModel.findOneAndUpdate(
    { _id: reelId },
    { $inc: { endorseCount: 1 } },
    { new: true, projection: { endorseCount: 1 } },
  ).exec();

  if (!updatedReel) {
    await AppealSignatureModel.deleteOne({ reelId, voterHash }).exec();
    throw new ApiError(404, 'REEL_NOT_FOUND', 'The requested reel was not found.');
  }

  res.json({ reelId, endorseCount: updatedReel.endorseCount });
});
