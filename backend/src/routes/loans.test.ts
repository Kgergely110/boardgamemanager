import assert from "node:assert/strict";
import test from "node:test";
import { createLoanSchema, listLoanQuerySchema, updateLoanSchema } from "./loans.js";

test("accepts borrowed titles without collection game references", () => {
  const parsed = createLoanSchema.safeParse({
    direction: "BORROWED",
    title: "The borrowed game",
    counterparty: "Alex",
    dueAt: "2026-12-10T23:59:59.000Z",
  });
  assert.equal(parsed.success, true);
});

test("requires a collection game for lent loans and a title for borrowed loans", () => {
  const lentWithoutGame = createLoanSchema.safeParse({
    direction: "LENT",
    counterparty: "Alex",
  });
  const borrowedWithoutTitle = createLoanSchema.safeParse({
    direction: "BORROWED",
    counterparty: "Alex",
  });
  assert.equal(lentWithoutGame.success, false);
  assert.equal(borrowedWithoutTitle.success, false);
});

test("rejects mixing borrowed titles with collection games", () => {
  const parsed = createLoanSchema.safeParse({
    direction: "BORROWED",
    gameId: "a7a78c49-8b5a-4f3e-b3d4-10345da67e2e",
    title: "A borrowed game",
    counterparty: "Alex",
  });
  assert.equal(parsed.success, false);
});

test("defaults loan queries to active records and bounds pagination", () => {
  assert.deepEqual(listLoanQuerySchema.parse({}), {
    status: "ACTIVE",
    page: 1,
    pageSize: 50,
  });
  assert.equal(listLoanQuerySchema.safeParse({ pageSize: "101" }).success, false);
});

test("supports filtering active loans for a specific collection game", () => {
  const gameId = "a7a78c49-8b5a-4f3e-b3d4-10345da67e2e";
  assert.deepEqual(listLoanQuerySchema.parse({ direction: "LENT", gameId }), {
    direction: "LENT",
    status: "ACTIVE",
    gameId,
    page: 1,
    pageSize: 50,
  });
});

test("requires loan updates to change at least one valid field", () => {
  assert.equal(updateLoanSchema.safeParse({}).success, false);
  assert.equal(updateLoanSchema.safeParse({ returnedAt: null }).success, true);
});
