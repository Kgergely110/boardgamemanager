CREATE TABLE "_OngoingGameUsedExpansions" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

CREATE UNIQUE INDEX "_OngoingGameUsedExpansions_AB_unique" ON "_OngoingGameUsedExpansions"("A", "B");
CREATE INDEX "_OngoingGameUsedExpansions_B_index" ON "_OngoingGameUsedExpansions"("B");

ALTER TABLE "_OngoingGameUsedExpansions"
ADD CONSTRAINT "_OngoingGameUsedExpansions_A_fkey"
FOREIGN KEY ("A") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_OngoingGameUsedExpansions"
ADD CONSTRAINT "_OngoingGameUsedExpansions_B_fkey"
FOREIGN KEY ("B") REFERENCES "OngoingGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "_PlayLogUsedExpansions" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL
);

CREATE UNIQUE INDEX "_PlayLogUsedExpansions_AB_unique" ON "_PlayLogUsedExpansions"("A", "B");
CREATE INDEX "_PlayLogUsedExpansions_B_index" ON "_PlayLogUsedExpansions"("B");

ALTER TABLE "_PlayLogUsedExpansions"
ADD CONSTRAINT "_PlayLogUsedExpansions_A_fkey"
FOREIGN KEY ("A") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_PlayLogUsedExpansions"
ADD CONSTRAINT "_PlayLogUsedExpansions_B_fkey"
FOREIGN KEY ("B") REFERENCES "PlayLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;
