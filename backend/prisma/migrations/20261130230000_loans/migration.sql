CREATE TYPE "LoanDirection" AS ENUM ('LENT', 'BORROWED');

CREATE TABLE "Loan" (
    "id" TEXT NOT NULL,
    "direction" "LoanDirection" NOT NULL,
    "gameId" TEXT,
    "title" TEXT NOT NULL,
    "counterparty" TEXT NOT NULL,
    "loanedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueAt" TIMESTAMP(3),
    "returnedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Loan_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Loan_title_not_empty" CHECK (length(btrim("title")) > 0),
    CONSTRAINT "Loan_counterparty_not_empty" CHECK (length(btrim("counterparty")) > 0),
    CONSTRAINT "Loan_direction_game_check" CHECK (
        ("direction" = 'LENT' AND "gameId" IS NOT NULL)
        OR ("direction" = 'BORROWED' AND "gameId" IS NULL)
    )
);

CREATE INDEX "Loan_direction_returnedAt_loanedAt_idx" ON "Loan"("direction", "returnedAt", "loanedAt");
CREATE INDEX "Loan_gameId_idx" ON "Loan"("gameId");
CREATE UNIQUE INDEX "Loan_one_active_lend_per_game_idx"
    ON "Loan"("gameId")
    WHERE "direction" = 'LENT' AND "returnedAt" IS NULL;

ALTER TABLE "Loan"
ADD CONSTRAINT "Loan_gameId_fkey"
FOREIGN KEY ("gameId") REFERENCES "Game"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
