import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { hostName, hostId: providedHostId, score, playerId } = await req.json();

    if ((!hostName && !providedHostId) || score === undefined) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    let host = null;

    if (providedHostId) {
        host = await prisma.quizHost.findUnique({
            where: { id: providedHostId },
            select: { id: true, bestScore: true }
        });
    }

    if (!host && hostName) {
        host = await prisma.quizHost.findFirst({
            where: {
                user: {
                    name: {
                        equals: hostName.replace(/-/g, ' '),
                        mode: 'insensitive'
                    }
                }
            },
            select: { id: true, bestScore: true }
        });
    }

    if (!host) {
      return NextResponse.json({ error: "Host not found" }, { status: 404 });
    }

    let isNewRecord = false;
    if (score > host.bestScore) {
        await prisma.quizHost.update({
            where: { id: host.id },
            data: { bestScore: score }
        });
        isNewRecord = true;
    }

    return NextResponse.json({ 
        success: true, 
        isNewRecord, 
        previousBest: host.bestScore,
        currentBest: isNewRecord ? score : host.bestScore
    });
  } catch (error: any) {
    console.error("[Record Update Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
