import assert from "node:assert/strict";
import test from "node:test";
import { finishSchema } from "./ongoingGames.js";
import { playLogSchema } from "./playLogs.js";

const gameId = "a7a78c49-8b5a-4f3e-b3d4-10345da67e2e";
const columnId = "5a7d95e3-1f3b-4a2c-b827-d6ce173c64d1";
const participantId = "b9c07b37-2920-4cdc-a34c-67b75d229a0b";
const scoreBreakdown = { values: { [columnId]: 7 }, bonus: 3 };

test("accepts category breakdowns when creating a play log", () => {
  const parsed = playLogSchema.safeParse({
    gameId,
    playedAt: "2026-12-10T18:30:00.000Z",
    participants: [{ name: "Alex", scoreBreakdown }],
  });
  assert.equal(parsed.success, true);
});

test("accepts score-sheet breakdowns for ongoing-game closeout and preserves legacy results", () => {
  assert.equal(finishSchema.safeParse({
    results: [{ participantId, scoreBreakdown }],
  }).success, true);
  assert.equal(finishSchema.safeParse({
    results: [{ participantId, placement: 1, score: 42 }],
  }).success, true);
});
