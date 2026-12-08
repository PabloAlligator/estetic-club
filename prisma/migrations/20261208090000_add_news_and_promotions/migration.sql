CREATE TABLE "StudioNews" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "kind" TEXT NOT NULL DEFAULT 'NEWS',
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "imagePath" TEXT NOT NULL DEFAULT '',
  "startsAt" DATETIME NOT NULL,
  "endsAt" DATETIME,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "showInHero" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
CREATE INDEX "StudioNews_isPublished_kind_startsAt_idx" ON "StudioNews"("isPublished", "kind", "startsAt");
CREATE INDEX "StudioNews_isPublished_showInHero_endsAt_idx" ON "StudioNews"("isPublished", "showInHero", "endsAt");
