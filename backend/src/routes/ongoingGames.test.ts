import assert from "node:assert/strict";
import test from "node:test";
import { startSchema } from "./ongoingGames.js";

const gameId = "a7a78c49-8b5a-4f3e-b3d4-10345da67e2e";
const expansionId = "b9c07b37-2920-4cdc-a34c-67b75d229a0b";
const start = { gameId, participants: [{ name: "Alex" }] };

test("ongoing games accept selected expansions for a library game", () => {
  assert.equal(startSchema.safeParse({
    ...start,
    usedExpansionIds: [expansionId],
  }).success, true);
});

test("ongoing games reject used expansions for guest games and duplicate selections", () => {
  assert.equal(startSchema.safeParse({
    guestGameName: "Guest game",
    participants: [{ name: "Alex" }],
    usedExpansionIds: [expansionId],
  }).success, false);
  assert.equal(startSchema.safeParse({
    ...start,
    usedExpansionIds: [expansionId, expansionId],
  }).success, false);
});
