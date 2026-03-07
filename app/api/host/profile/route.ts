import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || (session.user as any).role !== "QUIZ_HOST") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const hostProfile = await prisma.quizHost.findUnique({
      where: { userId: (session.user as any).id },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    return NextResponse.json(hostProfile);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || (session.user as any).role !== "QUIZ_HOST") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const logoFile = formData.get("logo") as File | null;
    const bannerFile = formData.get("banner") as File | null;
    const phone = formData.get("phone") as string | null;
    const name = formData.get("name") as string | null;

    const updateData: any = {};
    if (phone !== null) updateData.phone = phone;

    if (name !== null) {
      updateData.user = {
        update: { name }
      };
    }

    if (logoFile && logoFile.size > 0) {
      const bytes = await logoFile.arrayBuffer();
      updateData.logo = Buffer.from(bytes);
    }

    if (bannerFile && bannerFile.size > 0) {
      const bytes = await bannerFile.arrayBuffer();
      updateData.banner = Buffer.from(bytes);
    }

    const updatedProfile = await prisma.quizHost.update({
      where: { userId: (session.user as any).id },
      data: updateData,
      include: {
        user: { select: { name: true } }
      }
    });

    // Don't return the binary data in the response to keep it small
    return NextResponse.json({ 
        success: true,
        name: updatedProfile.user.name,
        phone: updatedProfile.phone,
        hasLogo: !!updatedProfile.logo,
        hasBanner: !!updatedProfile.banner
    });
  } catch (error: any) {
    console.error("[Profile Update Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
