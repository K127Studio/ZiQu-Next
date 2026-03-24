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

    const hostProfile = await (prisma.quizHost as any).findUnique({
      where: { userId: (session.user as any).id },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        },
        _count: {
            select: { quizzes: true }
        },
        subscriptionPlans: {
          where: { status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            subscription: true
          }
        },
        subscription: true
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
    const country = formData.get("country") as string | null;
    const city = formData.get("city") as string | null;
    const zipCode = formData.get("zipCode") as string | null;
    const street = formData.get("street") as string | null;
    const deleteBanner = formData.get("deleteBanner") === "true";
    const deleteLogo = formData.get("deleteLogo") === "true";

    // Validation
    if (name === "" || country === "" || city === "" || zipCode === "" || street === "") {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (phone) {
        const phoneRegex = /^[0-9+\s\(\)\-]+$/;
        if (!phoneRegex.test(phone)) {
            return NextResponse.json({ error: "Invalid phone format" }, { status: 400 });
        }
    }

    const updateData: any = {};
    if (phone !== null) updateData.phone = phone;
    if (country !== null) updateData.country = country;
    if (city !== null) updateData.city = city;
    if (zipCode !== null) updateData.zipCode = zipCode;
    if (street !== null) updateData.street = street;

    if (name !== null) {
      updateData.user = {
        update: { name }
      };
    }

    if (logoFile && logoFile.size > 0) {
      const bytes = await logoFile.arrayBuffer();
      updateData.logo = Buffer.from(bytes);
    } else if (deleteLogo) {
      updateData.logo = null;
    }

    if (bannerFile && bannerFile.size > 0) {
      const bytes = await bannerFile.arrayBuffer();
      updateData.banner = Buffer.from(bytes);
    } else if (deleteBanner) {
      updateData.banner = null;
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
        country: updatedProfile.country,
        city: updatedProfile.city,
        zipCode: updatedProfile.zipCode,
        street: updatedProfile.street,
        hasLogo: !!updatedProfile.logo,
        hasBanner: !!updatedProfile.banner
    });
  } catch (error: any) {
    console.error("[Profile Update Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
