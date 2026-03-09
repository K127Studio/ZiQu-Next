import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

// GET a single quiz with questions and answers
export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { order: "asc" },
          include: { answers: true }
        }
      }
    });

    if (!quiz) return NextResponse.json({ error: "Quiz not found" }, { status: 404 });

    const sanitizedQuiz = {
      ...quiz,
      bannerImage: quiz.bannerImage ? true : false,
      questions: quiz.questions.map(q => ({
        ...q,
        image: q.image ? true : false
      }))
    };

    return NextResponse.json(sanitizedQuiz);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// UPDATE a quiz
export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const formData = await req.formData();
    const title = formData.get("title") as string;
    const bannerFile = formData.get("banner") as File | null;
    const questionsJSON = formData.get("questions") as string;
    const durationStr = formData.get("questionDuration") as string;
    const questionDuration = durationStr ? parseInt(durationStr) : 60;
    const questions = JSON.parse(questionsJSON);

    // Verify ownership
    const existingQuiz = await prisma.quiz.findUnique({
      where: { id },
      include: { host: true }
    });

    if (!existingQuiz || (existingQuiz.host as any).userId !== (session.user as any).id) {
       return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const bannerAction = formData.get("bannerAction") as string;
    let bannerBuffer: Buffer | null | undefined = undefined; 

    if (bannerFile && bannerFile.size > 0 && bannerAction === 'upload') {
      const bytes = await bannerFile.arrayBuffer();
      bannerBuffer = Buffer.from(bytes) as any;
    } else if (bannerAction === 'delete') {
      bannerBuffer = null;
    }

    // Process questions and their potential images
    const processedQuestions = await Promise.all(questions.map(async (q: any, index: number) => {
        const imageFile = formData.get(`question_image_${index}`) as File | null;
        let imageBuffer = null;
        
        if (imageFile && imageFile.size > 0) {
            const bytes = await imageFile.arrayBuffer();
            imageBuffer = Buffer.from(bytes);
        } else if (q.image === 'EXISTING' && q.id) {
            const oldQ = await prisma.question.findUnique({ where: { id: q.id }, select: { image: true }});
            imageBuffer = oldQ?.image as any;
        }
        
        return { ...q, image: imageBuffer };
    }));

    // Update with transaction: Delete old questions and create new ones (simplest way to sync)
    const updatedQuiz = await prisma.$transaction(async (tx: any) => {
      // 1. Delete questions (cascade will handle answers)
      await tx.question.deleteMany({ where: { quizId: id } });

      // 2. Update Quiz and create new questions
      return await tx.quiz.update({
        where: { id },
        data: {
          title,
          questionDuration,
          ...(bannerBuffer !== undefined && { bannerImage: bannerBuffer }),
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
                  isCorrect: a.points === 100
                }))
              }
            }))
          }
        },
        include: { questions: { include: { answers: true } } }
      });
    });

    return NextResponse.json(updatedQuiz);
  } catch (error: any) {
    console.error("[Quiz Update Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
// DELETE a quiz
export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Verify ownership
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: { host: true }
    });

    if (!quiz || (quiz.host as any).userId !== (session.user as any).id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await prisma.quiz.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Quiz Delete Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
