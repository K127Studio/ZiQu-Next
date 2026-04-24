import { pusherServer } from "@/lib/pusher";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AuthenticatedUser } from "@/types";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { channelName, command, payload, hostName, quizName } = body;

    if (!channelName || !command) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    // Verify ownership using explicit names if provided, otherwise fallback to channel parsing (legacy)
    let finalHostName = hostName;
    let finalQuizName = quizName;

    if (!finalHostName || !finalQuizName) {
      const [_, h, ...qParts] = channelName.split("-");
      finalHostName = finalHostName || h;
      finalQuizName = finalQuizName || qParts.join("-");
    }

    console.log(`[QUIZ COMMAND] Host: ${finalHostName}, Quiz: ${finalQuizName}, Command: ${command}`);

    const quiz = await prisma.quiz.findFirst({
      where: {
        OR: [
          {
            // Exact match
            host: {
              user: {
                name: {
                  contains: finalHostName.replace(/-/g, ' '),
                  mode: 'insensitive'
                }
              }
            }
          },
          {
            // Sample quiz override
            title: {
              contains: "Sample",
              mode: 'insensitive'
            },
            id: {
              contains: finalQuizName.includes('sample') ? 'sample' : '____never'
            }
          }
        ]
      },
      include: {
        host: {
          select: { userId: true }
        }
      }
    });

    const userRole = (session.user as AuthenticatedUser).role;
    const isOwner = !!(quiz && quiz.host?.userId === (session.user as AuthenticatedUser).id);
    const isSampleOverride = (quiz?.isSample || finalHostName === 'ziqu-quiz-sample') && (userRole === 'QUIZ_HOST' || userRole === 'SUPERUSER');

    if (!isOwner && !isSampleOverride) {
      console.warn(`[QUIZ COMMAND] Unauthorized: host ${finalHostName} mismatch or quiz not found`, {
        sessionUserId: (session.user as AuthenticatedUser).id,
        quizHostUserId: quiz?.host?.userId,
        userRole,
        isSampleOverride
      });
      return NextResponse.json({ error: "Forbidden: Not the quiz owner" }, { status: 403 });
    }

    // Broadcast the command to the public screen
    await pusherServer.trigger(channelName, "remote-command", {
      command,
      payload
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Quiz Command Error]:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
  }
}
