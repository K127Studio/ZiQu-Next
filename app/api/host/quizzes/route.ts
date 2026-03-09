import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse as NextResp } from "next/server";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || (session.user as any).role !== "QUIZ_HOST") {
      return NextResp.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const title = formData.get("title") as string;
    const bannerFile = formData.get("banner") as File | null;
    const questionsJSON = formData.get("questions") as string;
    const durationStr = formData.get("questionDuration") as string;
    const questionDuration = durationStr ? parseInt(durationStr) : 60;
    const questions = JSON.parse(questionsJSON);

    // Trova l'id del QuizHost associato all'utente
    const host = await prisma.quizHost.findUnique({
      where: { userId: (session.user as any).id }
    });

    if (!host) {
      return NextResp.json({ error: "Host Profile not found" }, { status: 404 });
    }

    let bannerBuffer = null;
    if (bannerFile && bannerFile.size > 0) {
      const bytes = await bannerFile.arrayBuffer();
      bannerBuffer = Buffer.from(bytes);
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
        bannerImage: bannerBuffer as any,
        questionDuration,
        hostId: host.id,
        questions: {
          create: processedQuestions.map((q: any, index: number) => ({
            text: q.text,
            image: q.image as any,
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
      where: { userId: (session.user as any).id }
    });

    if (!host) {
      return NextResp.json([]);
    }

    const quizzes = await prisma.quiz.findMany({
      where: { hostId: host.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        questionDuration: true,
        createdAt: true,
        updatedAt: true,
        bannerImage: true, // We'll keep it as a flag check in business logic if needed, but select only necessary
        _count: {
          select: { questions: true }
        }
      }
    });

    const sanitizedQuizzes = quizzes.map(q => ({
      ...q,
      bannerImage: q.bannerImage ? true : false,
    }));

    return NextResp.json(sanitizedQuizzes);
  } catch (error: any) {
    return NextResp.json({ error: error.message }, { status: 500 });
  }
}
