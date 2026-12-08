import z from "zod";

const MAX_PROGRESS_MS = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

export const recordPlaySchema = z.object({
  progressMs: z.number().int().min(0).max(MAX_PROGRESS_MS),
});

export type RecordPlayInput = z.infer<typeof recordPlaySchema>;

export const playHistoryQuerySchema = z.object({
  cursor: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type PlayHistoryQuery = z.infer<typeof playHistoryQuerySchema>;

export const trackSlugParamsSchema = z.object({
  slug: z
    .string()
    .max(200)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug"),
});

export type TrackSlugParams = z.infer<typeof trackSlugParamsSchema>;
