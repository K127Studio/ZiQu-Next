import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AuthenticatedUser } from "@/types";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ isHost: false });
    }

    const { searchParams } = new URL(req.url);
    const quizId = searchParams.get("quizId");
    const hostName = searchParams.get("hostName");

    if (!quizId) {
      return NextResponse.json({ isHost: false });
    }

    const userId = (session.user as AuthenticatedUser).id;
    const userRole = (session.user as AuthenticatedUser).role;

    // Sample quizzes: any authenticated QUIZ_HOST or SUPERUSER gets remote access
    const isSampleHost = hostName === 'ziqu-quiz-sample';
    if (isSampleHost && (userRole === 'QUIZ_HOST' || userRole === 'SUPERUSER')) {
      return NextResponse.json({ isHost: true }, {
        headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
      });
    }

    // Real quizzes: verify ownership via DB
    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      select: {
        id: true,
        isSample: true,
        host: {
          select: { userId: true }
        }
      }
    });

    // Additional override: if the quiz is a sample and user is authenticated host/superuser
    if (quiz?.isSample && (userRole === 'QUIZ_HOST' || userRole === 'SUPERUSER')) {
      return NextResponse.json({ isHost: true }, {
        headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
      });
    }

    const isHost = !!(quiz && quiz.host?.userId === userId);

    return NextResponse.json({ isHost }, {
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
    });
  } catch (error: any) {
    console.error("[Is-Host Check Error]:", error);
    return NextResponse.json({ isHost: false });
  }
}
