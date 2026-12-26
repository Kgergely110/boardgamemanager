import assert from "node:assert/strict";
import test from "node:test";
import { getInitialGameTagIds } from "./gameTags.js";

test("initial expansion tags include the parent's and wishlist's tags without duplicates", () => {
  assert.deepEqual(
    getInitialGameTagIds(["family", "strategy"], ["strategy", "party"]),
    ["family", "strategy", "party"],
  );
});

test("initial games can have no tags", () => {
  assert.deepEqual(getInitialGameTagIds([], []), []);
});
