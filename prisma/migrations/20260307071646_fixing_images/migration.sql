/*
  Warnings:

  - The `image` column on the `Question` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `bannerImage` column on the `Quiz` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "Question" DROP COLUMN "image",
ADD COLUMN     "image" BYTEA;

-- AlterTable
ALTER TABLE "Quiz" DROP COLUMN "bannerImage",
ADD COLUMN     "bannerImage" BYTEA;
