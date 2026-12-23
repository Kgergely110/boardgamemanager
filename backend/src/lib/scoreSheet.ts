import { z } from "zod";

const scoreValueSchema = z.number().int().min(-1_000_000_000).max(1_000_000_000);

export const scoreSheetColumnInputSchema = z.object({
  name: z.string().trim().min(1).max(40),
  emoji: z.string().trim().max(12).nullable().default(null),
  weight: z.number().int().min(0).max(100).default(1),
});

export const scoreSheetInputSchema = z.object({
  columns: z.array(scoreSheetColumnInputSchema).min(1).max(12),
  bonusLabel: z.string().trim().min(1).max(40).nullable().default(null),
}).superRefine((sheet, context) => {
  const names = sheet.columns.map((column) => column.name.toLocaleLowerCase());
  if (new Set(names).size !== names.length) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["columns"], message: "Score column names must be unique" });
  }
});

export const scoreSheetSnapshotSchema = z.object({
  calculationVersion: z.literal(1),
  columns: z.array(z.object({
    id: z.string().uuid(),
    name: z.string().min(1).max(40),
    emoji: z.string().max(12).nullable(),
    weight: z.number().int().min(0).max(100),
  })).min(1).max(12),
  bonusLabel: z.string().min(1).max(40).nullable(),
});

export const scoreBreakdownSchema = z.object({
  values: z.record(z.string().uuid(), scoreValueSchema.nullable()),
  bonus: scoreValueSchema.nullable().optional(),
}).strict();

export type ScoreSheetSnapshot = z.infer<typeof scoreSheetSnapshotSchema>;
export type ScoreBreakdown = z.infer<typeof scoreBreakdownSchema>;

export function normalizeScoreBreakdown(
  sheet: ScoreSheetSnapshot,
  breakdown: ScoreBreakdown,
): ScoreBreakdown {
  const columnIds = new Set(sheet.columns.map((column) => column.id));
  const unknownColumnId = Object.keys(breakdown.values).find((id) => !columnIds.has(id));
  if (unknownColumnId) {
    throw new Error("Score breakdown includes a column that is not part of this score sheet");
  }
  if (!sheet.bonusLabel && breakdown.bonus !== undefined && breakdown.bonus !== null) {
    throw new Error("This score sheet does not include a personal bonus");
  }
  return {
    values: Object.fromEntries(sheet.columns.map((column) => [
      column.id,
      breakdown.values[column.id] ?? null,
    ])),
    bonus: sheet.bonusLabel ? breakdown.bonus ?? null : null,
  };
}

export function calculateScore(
  sheet: ScoreSheetSnapshot,
  breakdown: ScoreBreakdown,
): { score: number | null; breakdown: ScoreBreakdown } {
  const normalized = normalizeScoreBreakdown(sheet, breakdown);
  const hasScore = Object.values(normalized.values).some((value) => value !== null) ||
    normalized.bonus !== null;
  if (!hasScore) return { score: null, breakdown: normalized };

  const total = sheet.columns.reduce(
    (sum, column) => sum + (normalized.values[column.id] ?? 0) * column.weight,
    normalized.bonus ?? 0,
  );
  if (!Number.isSafeInteger(total) || total < -1_000_000_000 || total > 1_000_000_000) {
    throw new Error("Calculated total must be between -1,000,000,000 and 1,000,000,000");
  }
  return { score: total, breakdown: normalized };
}
