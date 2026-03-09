import { pusherServer } from "@/lib/pusher";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { channelName } = body;

    if (!channelName) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    // Broadcast the status change to all players in the channel
    await pusherServer.trigger(channelName, "status-update", {
      ...body
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Quiz Status Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
