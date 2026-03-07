-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('TEXT', 'IMAGE');

-- CreateEnum
CREATE TYPE "ScoringType" AS ENUM ('SINGLE', 'SEMI', 'PENALTY');

-- AlterTable
ALTER TABLE "Answer" ADD COLUMN     "points" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "image" TEXT,
ADD COLUMN     "scoringType" "ScoringType" NOT NULL DEFAULT 'SINGLE',
ADD COLUMN     "type" "QuestionType" NOT NULL DEFAULT 'TEXT';

-- AlterTable
ALTER TABLE "Quiz" ADD COLUMN     "bannerImage" TEXT;
