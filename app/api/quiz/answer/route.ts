import { pusherServer } from "@/lib/pusher";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { channelName, playerId, answerId, points } = await req.json();

    if (!channelName || !playerId || !answerId) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    // Notify the host that a player has submitted an answer
    await pusherServer.trigger(channelName, "answer-submitted", {
      playerId,
      answerId,
      points // The host will calculate final scores
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Submit Answer Error]:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
  }
}
