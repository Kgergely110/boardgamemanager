import assert from "node:assert/strict";
import test from "node:test";
import { createGameSchema, updateGameSchema } from "./games.js";
import { createSchema as createWishlistItemSchema } from "../routes/wishlist.js";

const parentId = "9caa1a39-790c-4c5c-b4f3-916220e53146";
const shelfId = "2cae66fb-32b0-4b1f-bba6-1f3a90d88366";

test("game creation accepts an optional expansion parent and updates can unlink it", () => {
  const game = {
    name: "Dixit: Odyssey",
    maker: "Libellud",
    shelfId,
  };

  assert.equal(createGameSchema.safeParse({ ...game, expansionOfId: parentId }).success, true);
  assert.equal(createGameSchema.safeParse({ ...game, expansionOfId: "not-an-id" }).success, false);
  assert.equal(updateGameSchema.safeParse({ expansionOfId: null }).success, true);
});

test("wishlist entries can be explicitly associated with a base game", () => {
  assert.equal(
    createWishlistItemSchema.safeParse({
      title: "Dixit: Odyssey",
      expansionOfId: parentId,
    }).success,
    true,
  );
  assert.equal(
    createWishlistItemSchema.safeParse({
      title: "Dixit: Odyssey",
      expansionOfId: "not-an-id",
    }).success,
    false,
  );
});
