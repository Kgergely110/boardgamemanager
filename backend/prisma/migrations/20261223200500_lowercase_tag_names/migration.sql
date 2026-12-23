BEGIN;

CREATE TEMP TABLE "_TagDuplicateMap" ON COMMIT DROP AS
SELECT "id" AS "duplicateId", "canonicalId"
FROM (
  SELECT
    "id",
    first_value("id") OVER (
      PARTITION BY lower("name")
      ORDER BY "createdAt", "id"
    ) AS "canonicalId"
  FROM "Tag"
) ranked
WHERE "id" <> "canonicalId";

INSERT INTO "_GameToTag" ("A", "B")
SELECT relation."A", duplicate."canonicalId"
FROM "_GameToTag" relation
JOIN "_TagDuplicateMap" duplicate ON relation."B" = duplicate."duplicateId"
ON CONFLICT DO NOTHING;
DELETE FROM "_GameToTag" relation
USING "_TagDuplicateMap" duplicate
WHERE relation."B" = duplicate."duplicateId";

INSERT INTO "_TagToWikiEntry" ("A", "B")
SELECT duplicate."canonicalId", relation."B"
FROM "_TagToWikiEntry" relation
JOIN "_TagDuplicateMap" duplicate ON relation."A" = duplicate."duplicateId"
ON CONFLICT DO NOTHING;
DELETE FROM "_TagToWikiEntry" relation
USING "_TagDuplicateMap" duplicate
WHERE relation."A" = duplicate."duplicateId";

INSERT INTO "_AmbienceSetTags" ("A", "B")
SELECT relation."A", duplicate."canonicalId"
FROM "_AmbienceSetTags" relation
JOIN "_TagDuplicateMap" duplicate ON relation."B" = duplicate."duplicateId"
ON CONFLICT DO NOTHING;
DELETE FROM "_AmbienceSetTags" relation
USING "_TagDuplicateMap" duplicate
WHERE relation."B" = duplicate."duplicateId";

INSERT INTO "_TagToWishlistItem" ("A", "B")
SELECT duplicate."canonicalId", relation."B"
FROM "_TagToWishlistItem" relation
JOIN "_TagDuplicateMap" duplicate ON relation."A" = duplicate."duplicateId"
ON CONFLICT DO NOTHING;
DELETE FROM "_TagToWishlistItem" relation
USING "_TagDuplicateMap" duplicate
WHERE relation."A" = duplicate."duplicateId";

DELETE FROM "Tag" tag
USING "_TagDuplicateMap" duplicate
WHERE tag."id" = duplicate."duplicateId";

UPDATE "Tag"
SET "name" = lower("name");

ALTER TABLE "Tag"
ADD CONSTRAINT "Tag_name_lowercase_check" CHECK ("name" = lower("name"));

COMMIT;
