-- AlterTable
ALTER TABLE "Excursion" ADD COLUMN     "isLoop" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "path" JSONB,
ADD COLUMN     "routeUpdatedAt" TIMESTAMP(3);
