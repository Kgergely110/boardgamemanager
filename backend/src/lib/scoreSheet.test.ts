import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateScore,
  scoreSheetInputSchema,
  scoreSheetSnapshotSchema,
} from "./scoreSheet.js";

const coinId = "a7a78c49-8b5a-4f3e-b3d4-10345da67e2e";
const missionId = "5a7d95e3-1f3b-4a2c-b827-d6ce173c64d1";
const sheet = scoreSheetSnapshotSchema.parse({
  calculationVersion: 1,
  columns: [
    { id: coinId, name: "Coins", emoji: "🪙", weight: 1 },
    { id: missionId, name: "Missions", emoji: null, weight: 2 },
  ],
  bonusLabel: "Personal goal",
});

test("validates score sheet columns, unique names, weights, and optional bonus", () => {
  assert.equal(scoreSheetInputSchema.safeParse({
    columns: [{ name: "Coins", weight: 1 }, { name: "missions", weight: 2 }],
    bonusLabel: "Personal goal",
  }).success, true);
  assert.equal(scoreSheetInputSchema.safeParse({
    columns: [{ name: "Coins" }, { name: "coins" }],
  }).success, false);
  assert.equal(scoreSheetInputSchema.safeParse({
    columns: Array.from({ length: 13 }, (_, index) => ({ name: `Column ${index}` })),
  }).success, false);
});

test("calculates weighted category totals and a per-player bonus", () => {
  const result = calculateScore(sheet, {
    values: { [coinId]: 8, [missionId]: 3 },
    bonus: 5,
  });
  assert.equal(result.score, 19);
  assert.deepEqual(result.breakdown, {
    values: { [coinId]: 8, [missionId]: 3 },
    bonus: 5,
  });
});

test("leaves all-empty breakdowns unranked and rejects unknown columns or overflow", () => {
  assert.equal(calculateScore(sheet, { values: {} }).score, null);
  assert.throws(
    () => calculateScore(sheet, { values: { ["b7d4be7a-0b53-4a9e-90d4-5c0d80aa6b9d"]: 4 } }),
    /not part of this score sheet/,
  );
  assert.throws(
    () => calculateScore(sheet, { values: { [coinId]: 1_000_000_000, [missionId]: 1_000_000_000 } }),
    /Calculated total/,
  );
});
