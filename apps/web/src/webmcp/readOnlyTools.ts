import { z } from 'zod';
import {
  compareBanTimelineInputSchema,
  compareBanTimelineOutputSchema,
  queryEvidenceTelemetryInputSchema,
  queryEvidenceTelemetryOutputSchema,
  reelSchema,
} from '@appeal-hub/contracts';
import type {
  CompareBanTimelineInput,
  QueryEvidenceTelemetryInput,
  Reel,
} from '@appeal-hub/contracts';

const milestones = [
  {
    date: '2026-09-17',
    summary: 'PUBG Asia Stars 2026 Day 1 took place.',
    sourceUrl: 'https://pubg.com/en-asia/events/notice/10926',
  },
  {
    date: '2026-09-20',
    summary: 'PUBG issued an operational update while its review was still in progress.',
    sourceUrl: 'https://bbs-pubg.kakaogames.com/gaia/do/pubg/notice/read?TOKEN=7ef0b4e108cb478831679b6da2b5329&articleId=4373&bbsId=PN001&objCate1=223&pageIndex=1',
  },
  {
    date: '2026-09-23',
    summary: 'PUBG published its investigation findings and sanctions.',
    sourceUrl: 'https://www.pubg.com/ko/news/11155',
  },
] as const;

type WebMcpTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: true };
  execute: (input: unknown) => Promise<unknown>;
};

type WebMcpContext = {
  registerTool?: (tool: WebMcpTool, options?: { signal?: AbortSignal }) => void | Promise<void>;
  unregisterTool?: (name: string) => void;
};

function getModelContext(): WebMcpContext | undefined {
  const documentContext = (document as Document & { modelContext?: WebMcpContext }).modelContext;
  const navigatorContext = (navigator as Navigator & { modelContext?: WebMcpContext }).modelContext;
  return documentContext ?? navigatorContext;
}

async function queryEvidenceTelemetry(input: unknown) {
  const parsedInput = queryEvidenceTelemetryInputSchema.parse(input ?? {});
  const params = new URLSearchParams();
  if (parsedInput.playerTag) params.set('playerTag', parsedInput.playerTag);
  if (parsedInput.tournamentStage) params.set('tournamentStage', parsedInput.tournamentStage);

  const response = await fetch(`/api/v2/reels${params.size ? `?${params.toString()}` : ''}`);
  if (!response.ok) throw new Error('Evidence telemetry is unavailable.');
  const payload: unknown = await response.json();
  if (typeof payload !== 'object' || payload === null || !('reels' in payload) || !Array.isArray(payload.reels)) {
    throw new Error('The evidence service returned an invalid response.');
  }

  const reels: Reel[] = payload.reels.map((item) => reelSchema.parse(item));
  return queryEvidenceTelemetryOutputSchema.parse({
    reels,
    source: 'appeal-hub-reel-api',
    evidenceStatus: reels.length ? 'records-found' : 'no-records',
  });
}

async function compareBanTimeline(input: unknown) {
  const parsedInput = compareBanTimelineInputSchema.parse(input ?? {});
  const hasClipTimestamp = Boolean(parsedInput.clipTimestampUtc);
  const hasBanTimestamp = Boolean(parsedInput.suppliedBanTimestampUtc);
  const timestampComparison = hasClipTimestamp && hasBanTimestamp
    ? {
        deltaMs: Date.parse(parsedInput.clipTimestampUtc!) - Date.parse(parsedInput.suppliedBanTimestampUtc!),
        nearestFramesAt60Fps: Math.round(
          Math.abs(Date.parse(parsedInput.clipTimestampUtc!) - Date.parse(parsedInput.suppliedBanTimestampUtc!)) / (1000 / 60),
        ),
        suppliedTimesVerified: false as const,
      }
    : null;

  return compareBanTimelineOutputSchema.parse({
    milestones,
    timestampComparison,
    sourcePrecision: 'official notices publish dates, not exact ban-log timestamps',
  });
}

export async function registerReadOnlyTools(signal: AbortSignal): Promise<void> {
  const modelContext = getModelContext();
  if (!modelContext?.registerTool) return;

  const tools: WebMcpTool[] = [
    {
      name: 'queryEvidenceTelemetry',
      description: 'Read telemetry records already stored in the Community Appeal Hub. Returns an empty result when no verified evidence record is available.',
      inputSchema: zodInputSchema(queryEvidenceTelemetryInputSchema),
      annotations: { readOnlyHint: true },
      execute: queryEvidenceTelemetry,
    },
    {
      name: 'compareBanTimeline',
      description: 'Read the source-backed PUBG Asia Stars case chronology. Optional supplied timestamps are compared arithmetically only and are never treated as verified official log times.',
      inputSchema: zodInputSchema(compareBanTimelineInputSchema),
      annotations: { readOnlyHint: true },
      execute: compareBanTimeline,
    },
  ];

  for (const tool of tools) {
    if (signal.aborted) return;
    await modelContext.registerTool(tool, { signal });
  }

  signal.addEventListener('abort', () => {
    for (const tool of tools) modelContext.unregisterTool?.(tool.name);
  }, { once: true });
}

function zodInputSchema(schema: typeof queryEvidenceTelemetryInputSchema | typeof compareBanTimelineInputSchema) {
  return zodToJsonSchema(schema);
}

function zodToJsonSchema(schema: z.ZodType) {
  return z.toJSONSchema(schema, { target: 'draft-07' }) as Record<string, unknown>;
}
