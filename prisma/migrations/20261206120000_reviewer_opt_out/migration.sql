-- AddColumn: reviewer opt-out and soft-remove support
-- Additive migration: adds two nullable columns and a new TokenType value.
-- No existing rows are affected.

-- New TokenType value for opt-out links
ALTER TYPE "TokenType" ADD VALUE 'REVIEWER_OPT_OUT';

-- Add optedOutAt and removedAt to Reviewer
ALTER TABLE "Reviewer"
  ADD COLUMN "optedOutAt" TIMESTAMP(3),
  ADD COLUMN "removedAt"  TIMESTAMP(3);
