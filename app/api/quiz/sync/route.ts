import { pusherServer } from "@/lib/pusher";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { channelName } = await req.json();

    if (!channelName) {
      return NextResponse.json({ error: "Missing channelName" }, { status: 400 });
    }

    // Trigger an event that the Host listens to
    await pusherServer.trigger(channelName, "request-sync", {});

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Quiz Sync Request Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
