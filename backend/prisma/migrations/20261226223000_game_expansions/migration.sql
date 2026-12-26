ALTER TABLE "Game" ADD COLUMN "expansionOfId" TEXT;
ALTER TABLE "WishlistItem" ADD COLUMN "expansionOfId" TEXT;

CREATE INDEX "Game_expansionOfId_idx" ON "Game"("expansionOfId");
CREATE INDEX "WishlistItem_expansionOfId_idx" ON "WishlistItem"("expansionOfId");

ALTER TABLE "Game"
ADD CONSTRAINT "Game_expansionOfId_fkey"
FOREIGN KEY ("expansionOfId") REFERENCES "Game"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "WishlistItem"
ADD CONSTRAINT "WishlistItem_expansionOfId_fkey"
FOREIGN KEY ("expansionOfId") REFERENCES "Game"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
