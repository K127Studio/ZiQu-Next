/*
  Warnings:

  - The `logo` column on the `QuizHost` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `banner` column on the `QuizHost` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "QuizHost" DROP COLUMN "logo",
ADD COLUMN     "logo" BYTEA,
DROP COLUMN "banner",
ADD COLUMN     "banner" BYTEA;
