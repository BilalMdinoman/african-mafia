import { z } from "zod";

export const grokSecuritySchema = z
  .object({
    mintAuthorityDisabled: z.boolean().optional(),
    freezeAuthorityDisabled: z.boolean().optional(),
    lpLockedPercent: z.number().min(0).max(100).nullable().optional(),
    top10HolderPercent: z.number().min(0).max(100).nullable().optional(),
    notes: z.string().max(1000).optional(),
  })
  .optional();

export const grokReportV1Schema = z.object({
  provider: z.literal("grok"),
  providerVersion: z.string().max(64).optional(),
  externalId: z.string().max(200).optional(),
  network: z.literal("solana"),
  mint: z.string().min(32).max(48),
  symbol: z.string().min(1).max(16),
  name: z.string().min(1).max(120),
  grade: z.enum(["A", "B", "C", "D"]),
  desk: z.enum(["BUY", "WATCH", "PASS"]),
  aiBrief: z.string().min(10).max(4000),
  gradeNote: z.string().max(500).optional(),
  supportingPoints: z.array(z.string().max(400)).max(12).optional(),
  riskPoints: z.array(z.string().max(400)).max(12).optional(),
  security: grokSecuritySchema,
  confidence: z.number().min(0).max(1).optional(),
  researchedAt: z.string().min(10).max(64),
  sourceUrls: z.array(z.string().url().max(500)).max(20).optional(),
});

export type GrokReportV1 = z.infer<typeof grokReportV1Schema>;