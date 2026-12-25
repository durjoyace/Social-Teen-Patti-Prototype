CREATE TABLE "ReminderDevice" (
  "id" TEXT PRIMARY KEY,
  "sessionId" TEXT NOT NULL REFERENCES "AuthSession"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "subscription" JSONB NOT NULL
);
CREATE UNIQUE INDEX "ReminderDevice_sessionId_key" ON "ReminderDevice"("sessionId");
CREATE TABLE "NightDelivery" (
  "deviceId" TEXT NOT NULL REFERENCES "ReminderDevice"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "clubId" TEXT NOT NULL,
  "occurrence" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("deviceId","clubId","occurrence")
);
CREATE INDEX "NightDelivery_createdAt_idx" ON "NightDelivery"("createdAt");
