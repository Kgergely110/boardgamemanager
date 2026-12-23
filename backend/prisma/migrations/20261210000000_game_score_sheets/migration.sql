ALTER TABLE "Game"
ADD COLUMN "scoreSheet" JSONB;

ALTER TABLE "PlayLog"
ADD COLUMN "scoreSheetSnapshot" JSONB;

ALTER TABLE "PlayLogParticipant"
ADD COLUMN "scoreBreakdown" JSONB;
