import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const hostName = searchParams.get("hostName");
    const quizName = searchParams.get("quizName");
    const id = searchParams.get("id");

    if (!hostName || !quizName) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    // Cerchiamo il quiz basato sul titolo (slugificato), sull'host e opzionalmente sull'id
    const isSampleRequest = hostName === 'ziqu-quiz-sample';
    
    // Mappatura inversa per i sample quiz: lo slug inglese -> la chiave nel DB
    let effectiveQuizName = quizName.replace(/-/g, ' ');
    if (isSampleRequest) {
      if (quizName === 'incredible-india') effectiveQuizName = 'Samples.quiz1.title';
      else if (quizName === 'animal-wonders') effectiveQuizName = 'Samples.quiz2.title';
      else if (quizName === 'global-cuisine') effectiveQuizName = 'Samples.quiz3.title';
    }

    const quiz = await prisma.quiz.findFirst({
      where: {
        ...(id ? { id } : {}),
        title: {
          contains: effectiveQuizName,
          mode: 'insensitive'
        },
        ...(isSampleRequest ? {
          isSample: true
        } : {
          host: {
            user: {
              name: {
                contains: hostName.replace(/-/g, ' '),
                mode: 'insensitive'
              }
            }
          }
        })
      },
      include: {
        host: {
          select: {
            id: true,
            userId: true,
            phone: true,
            user: {
              select: { name: true }
            },
            subscriptionPlans: {
              where: { status: "ACTIVE" },
              orderBy: { createdAt: "desc" },
              take: 1,
              include: {
                subscription: true
              }
            }
          }
        },
        theme: {
          select: {
            id: true,
            name: true,
            primaryColor: true,
            secondaryColor: true,
            fontFamily: true,
            bgMediaType: true,
            soundtrack: true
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
      isSample: !!quiz.isSample,
      host: quiz.host || {
        id: "sample-system",
        userId: "sample-system",
        user: { name: "ZiQu Samples" },
        subscriptionPlans: []
      },
      theme: quiz.theme ? {
        id: quiz.theme.id,
        name: quiz.theme.name,
        primaryColor: quiz.theme.primaryColor,
        secondaryColor: quiz.theme.secondaryColor,
        fontFamily: quiz.theme.fontFamily,
        bgMediaType: quiz.theme.bgMediaType,
        hasSoundtrack: !!quiz.theme.soundtrack,
      } : null,
      questions: quiz.questions.map((q) => ({
        ...q,
        image: q.image ? true : false
      }))
    };

    return NextResponse.json(sanitizedQuiz);
  } catch (error) {
    console.error("[Public Quiz API Error]:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
  }
}
