import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const quizId = searchParams.get("quizId");
    const questionId = searchParams.get("questionId");

    if (quizId) {
        const quiz = await prisma.quiz.findUnique({
          where: { id: quizId },
          select: { bannerImage: true }
        });

        if (!quiz || !quiz.bannerImage) {
          return new NextResponse("Image not found", { status: 404 });
        }

        return new NextResponse(quiz.bannerImage, {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "public, max-age=31536000, immutable"
          }
        });
    }

    if (questionId) {
        const question = await prisma.question.findUnique({
          where: { id: questionId },
          select: { image: true }
        });

        if (!question || !question.image) {
          return new NextResponse("Image not found", { status: 404 });
        }

        return new NextResponse(question.image, {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "public, max-age=31536000, immutable"
          }
        });
    }

    return new NextResponse("Missing quizId or questionId", { status: 400 });
  } catch (error: any) {
    return new NextResponse(error.message, { status: 500 });
  }
}
