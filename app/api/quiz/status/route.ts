import { pusherServer } from "@/lib/pusher";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { channelName, state, questionIndex, question } = await req.json();

    if (!channelName || !state) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    // Broadcast the status change to all players in the channel
    await pusherServer.trigger(channelName, "status-update", {
      state,
      questionIndex,
      question
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Quiz Status Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
