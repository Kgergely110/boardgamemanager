import assert from "node:assert/strict";
import test from "node:test";
import { createTagSchema, updateTagSchema } from "./tags.js";

test("tag names normalize to lowercase", () => {
  assert.equal(createTagSchema.parse({ name: " family " }).name, "family");
  assert.equal(createTagSchema.parse({ name: "Wildwest" }).name, "wildwest");
  assert.equal(updateTagSchema.parse({ name: "WILDWEST" }).name, "wildwest");
});

test("tag names normalize leading hash marks and enforce the tag length", () => {
  assert.equal(createTagSchema.parse({ name: "## strategy" }).name, "strategy");
  assert.equal(createTagSchema.safeParse({ name: "x".repeat(41) }).success, false);
  assert.equal(updateTagSchema.safeParse({ name: "###" }).success, false);
});
