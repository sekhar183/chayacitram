-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Photo" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "filename" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "takenAt" DATETIME,
    "latitude" REAL,
    "longitude" REAL,
    "cameraMake" TEXT,
    "cameraModel" TEXT,
    "thumbnailName" TEXT,
    "facesProcessed" BOOLEAN NOT NULL DEFAULT false,
    "favorite" BOOLEAN NOT NULL DEFAULT false,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" DATETIME,
    "userId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Photo_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Photo" ("cameraMake", "cameraModel", "createdAt", "facesProcessed", "filename", "id", "latitude", "longitude", "mimeType", "originalName", "sizeBytes", "takenAt", "thumbnailName", "updatedAt", "userId") SELECT "cameraMake", "cameraModel", "createdAt", "facesProcessed", "filename", "id", "latitude", "longitude", "mimeType", "originalName", "sizeBytes", "takenAt", "thumbnailName", "updatedAt", "userId" FROM "Photo";
DROP TABLE "Photo";
ALTER TABLE "new_Photo" RENAME TO "Photo";
CREATE UNIQUE INDEX "Photo_filename_key" ON "Photo"("filename");
CREATE INDEX "Photo_takenAt_idx" ON "Photo"("takenAt");
CREATE INDEX "Photo_latitude_longitude_idx" ON "Photo"("latitude", "longitude");
CREATE INDEX "Photo_userId_idx" ON "Photo"("userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
