import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const storeName = searchParams.get("storeName");
    const quizName = searchParams.get("quizName");

    if (!storeName || !quizName) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    // Cerchiamo il quiz basato sul titolo (slugificato) e sull'host
    // Nota: In produzione questo dovrebbe essere un match più robusto (es. slug field)
    // Per ora cerchiamo un quiz che appartenga a un host il cui nome utente sia storeName
    const quiz = await prisma.quiz.findFirst({
      where: {
        title: {
          contains: quizName.replace(/-/g, ' '),
          mode: 'insensitive'
        },
        host: {
          user: {
            name: {
              contains: storeName.replace(/-/g, ' '),
              mode: 'insensitive'
            }
          }
        }
      },
      include: {
        host: {
          select: {
            id: true,
            userId: true,
            phone: true,
            user: {
              select: { name: true }
            }
          }
        },
        questions: {
          orderBy: { order: 'asc' },
          include: {
            answers: true
          }
        }
      }
    });

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    const sanitizedQuiz = {
      ...quiz,
      bannerImage: (quiz as any).bannerImage ? true : false,
      questions: (quiz as any).questions.map((q: any) => ({
        ...q,
        image: q.image ? true : false
      }))
    };

    return NextResponse.json(sanitizedQuiz);
  } catch (error: any) {
    console.error("[Public Quiz API Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
