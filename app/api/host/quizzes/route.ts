import { AuthenticatedUser, UserRole } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse as NextResp } from "next/server";
import { validateQuizServer } from "@/lib/validator";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || (session.user as AuthenticatedUser).role !== UserRole.QUIZ_HOST) {
      return NextResp.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const title = formData.get("title") as string;
    const themeId = formData.get("themeId") as string | null;
    const questionsJSON = formData.get("questions") as string;
    const durationStr = formData.get("questionDuration") as string;
    const questionDuration = durationStr ? parseInt(durationStr) : 60;
    const questions = JSON.parse(questionsJSON);

    // Backend Validation
    const validationErrors = validateQuizServer({ title, themeId: themeId || undefined, questionDuration, questions });
    if (validationErrors.length > 0) {
      return NextResp.json({ error: "VALIDATION_FAILED", details: validationErrors }, { status: 400 });
    }

    // Trova l'id del QuizHost associato all'utente con il piano di abbonamento attivo
    const host = await prisma.quizHost.findUnique({
      where: { userId: (session.user as AuthenticatedUser).id },
      include: {
        _count: {
          select: { quizzes: true }
        },
        subscriptionPlans: {
          where: { status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            subscription: true
          }
        },
        subscription: true
      }
    });

    if (!host) {
      return NextResp.json({ error: "Host Profile not found" }, { status: 404 });
    }

    // Verifica il limite dei quiz con fallback gerarchico
    const activePlan = host.subscriptionPlans[0];
    const quizCount = await prisma.quiz.count({
      where: { hostId: host.id, isSample: false }
    });
    const maxQuizzes = activePlan?.subscription?.maxQuizzes ?? 1;

    if (maxQuizzes !== null && quizCount >= maxQuizzes) {
      return NextResp.json({
        error: "QUOTA_EXCEEDED",
        message: "Hai raggiunto il limite di quiz per il tuo piano.",
        current: quizCount,
        max: maxQuizzes
      }, { status: 403 });
    }

    // Process questions and their potential images
    const processedQuestions = await Promise.all(questions.map(async (q: any, index: number) => {
      const imageFile = formData.get(`question_image_${index}`) as File | null;
      let imageBuffer = null;
      if (imageFile && imageFile.size > 0) {
        const bytes = await imageFile.arrayBuffer();
        imageBuffer = Buffer.from(bytes);
      }
      return { ...q, image: imageBuffer };
    }));

    // Creazione del Quiz con transazione per garantire integrità
    const newQuiz = await prisma.quiz.create({
      data: {
        title,
        themeId: themeId || null,
        questionDuration,
        hostId: host.id,
        questions: {
          create: processedQuestions.map((q: any, index: number) => ({
            text: q.text,
            image: q.image,
            type: q.type,
            scoringType: q.scoringType,
            order: index,
            answers: {
              create: q.answers.map((a: any) => ({
                text: a.text,
                points: a.points,
                isCorrect: a.points === 100 // Helper flag
              }))
            }
          }))
        }
      }
    });

    return NextResp.json({ success: true, id: newQuiz.id });
  } catch (error: any) {
    console.error("[Quiz API Error]:", error);
    return NextResp.json({ error: error.message }, { status: 500 });
  }
}

// GET all quizzes for the logged in host
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResp.json({ error: "Unauthorized" }, { status: 401 });
    }

    const host = await prisma.quizHost.findUnique({
      where: { userId: (session.user as AuthenticatedUser).id }
    });

    if (!host) {
      return NextResp.json([]);
    }

    const quizzes = await prisma.quiz.findMany({
      where: {
        OR: [
          { hostId: host.id },
          { isSample: true }
        ]
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        questionDuration: true,
        createdAt: true,
        updatedAt: true,
        isSample: true,
        _count: {
          select: { questions: true }
        }
      }
    });

    const sanitizedQuizzes = quizzes.map(q => ({
      ...q,
    }));

    return NextResp.json(sanitizedQuizzes);
  } catch (error: any) {
    return NextResp.json({ error: error.message }, { status: 500 });
  }
}
