-- AlterTable
ALTER TABLE "BudgetNodeMonth" ADD COLUMN     "expected" DECIMAL(10,2);

-- AlterTable
ALTER TABLE "Subscription" ADD COLUMN     "inBudget" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "since" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "Subscription" SET "since" = "nextDate";

-- Budget lines called Subscriptions follow the saved subscriptions from January 2027.
-- December keeps the amount it has, and January onward drops its typed amounts.
CREATE TEMPORARY TABLE "following" AS
SELECT n."id" FROM "BudgetNode" n
WHERE n."label" ~* '\msubscriptions\M'
  AND n."parentId" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "BudgetNode" c WHERE c."parentId" = n."id")
  AND EXISTS (SELECT 1 FROM "Subscription" s WHERE s."householdId" = n."householdId");

INSERT INTO "BudgetNodeMonth" ("id", "nodeId", "year", "month", "budget")
SELECT gen_random_uuid()::text, "id", 2026, 12, 0 FROM "following"
ON CONFLICT ("nodeId", "year", "month") DO UPDATE SET "budget" = COALESCE("BudgetNodeMonth"."budget", 0);

UPDATE "BudgetNodeMonth" SET "budget" = NULL
WHERE "year" >= 2027 AND "nodeId" IN (SELECT "id" FROM "following");

DROP TABLE "following";
