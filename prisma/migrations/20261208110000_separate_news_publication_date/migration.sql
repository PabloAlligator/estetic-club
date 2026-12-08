-- Separate publication time from the promotion period. Preserve existing rows.
CREATE TABLE "new_StudioNews" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "kind" TEXT NOT NULL DEFAULT 'NEWS',
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "imagePath" TEXT NOT NULL DEFAULT '',
  "publishedAt" DATETIME NOT NULL,
  "startsAt" DATETIME NOT NULL,
  "endsAt" DATETIME,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "showInHero" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_StudioNews" ("id", "kind", "title", "description", "imagePath", "publishedAt", "startsAt", "endsAt", "isPublished", "showInHero", "createdAt", "updatedAt")
SELECT "id", "kind", "title", "description", "imagePath", CASE WHEN "kind" = 'NEWS' THEN "startsAt" ELSE "createdAt" END, "startsAt", "endsAt", "isPublished", "showInHero", "createdAt", "updatedAt" FROM "StudioNews";
DROP TABLE "StudioNews";
ALTER TABLE "new_StudioNews" RENAME TO "StudioNews";
CREATE INDEX "StudioNews_isPublished_publishedAt_idx" ON "StudioNews"("isPublished", "publishedAt");
CREATE INDEX "StudioNews_isPublished_kind_startsAt_idx" ON "StudioNews"("isPublished", "kind", "startsAt");
CREATE INDEX "StudioNews_isPublished_showInHero_endsAt_idx" ON "StudioNews"("isPublished", "showInHero", "endsAt");
