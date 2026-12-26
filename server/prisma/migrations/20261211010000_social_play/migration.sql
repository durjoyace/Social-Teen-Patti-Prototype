ALTER TABLE "User" ADD COLUMN "felt" TEXT NOT NULL DEFAULT 'classic';
ALTER TABLE "Club" ADD COLUMN "inviteKey" TEXT,
  ADD COLUMN "nightDay" INTEGER, ADD COLUMN "nightTime" TEXT,
  ADD COLUMN "nightZone" TEXT, ADD COLUMN "tableCode" TEXT, ADD COLUMN "tableId" TEXT;
CREATE UNIQUE INDEX "Club_inviteKey_key" ON "Club"("inviteKey");
CREATE TABLE "SocialDay" (
  "userId" TEXT NOT NULL,
  "day" DATE NOT NULL,
  "hands" INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY ("userId","day")
);
CREATE INDEX "SocialDay_day_idx" ON "SocialDay"("day");
INSERT INTO "SocialDay" ("userId","day","hands")
SELECT person, h."createdAt"::date, count(*)::int
FROM "HandSettlement" h
CROSS JOIN LATERAL jsonb_array_elements_text(h.participants) AS person
JOIN "User" u ON u.id = person AND NOT u."isBanned"
WHERE jsonb_array_length(h.participants) >= 2
GROUP BY person, h."createdAt"::date;
