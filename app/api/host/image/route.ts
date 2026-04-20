import { AuthenticatedUser, UserRole } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type"); // 'logo' or 'banner'
    const userId = searchParams.get("userId"); // optional, default to session user

    let targetUserId = userId;
    if (!targetUserId) {
      const session = await getServerSession(authOptions);
      if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      targetUserId = ((session.user as AuthenticatedUser)).id;
    }

    if (type !== "logo" && type !== "banner") {
      return NextResponse.json({ error: "Invalid type" }, { status: 400 });
    }

    const hostProfile = await prisma.quizHost.findUnique({
      where: { userId: targetUserId as string },
      select: {
        logo: type === "logo",
        banner: type === "banner",
      },
    });

    if (!hostProfile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const imageBuffer = type === "logo" ? hostProfile.logo : hostProfile.banner;

    if (!imageBuffer) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    return new Response(Buffer.from(imageBuffer as Uint8Array), {
      headers: {
        "Content-Type": "image/png", // Should ideally be dynamic, but this is a safe default
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error: any) {
    console.error("[Image Fetch Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
