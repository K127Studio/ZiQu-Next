import { AuthenticatedUser, UserRole } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session || (session.user as AuthenticatedUser).role !== UserRole.QUIZ_HOST) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Finding the host and their active subscription themes
    const host = await prisma.quizHost.findUnique({
      where: { userId: (session.user as AuthenticatedUser).id },
      include: {
        subscription: {
          include: {
            themes: {
              select: {
                id: true,
                name: true,
                primaryColor: true,
                secondaryColor: true
              }
            }
          }
        }
      }
    });

    if (!host) {
      return NextResponse.json({ error: "Host Profile not found" }, { status: 404 });
    }

    // Attempt 1: Check active subscription plan (for trial/paid periods)
    const activePlan = await prisma.subscriptionPlan.findFirst({
      where: {
        hostId: host.id,
        status: "ACTIVE",
        endDate: {
          gte: new Date()
        }
      },
      include: {
        subscription: {
          include: {
            themes: {
              select: {
                id: true,
                name: true,
                primaryColor: true,
                secondaryColor: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // If an active plan is found, return its themes. 
    // Otherwise fallback to the host's directly assigned subscription themes.
    const themes = activePlan?.subscription?.themes || host.subscription?.themes || [];

    return NextResponse.json(themes);
  } catch (error: any) {
    console.error("[Themes API Error]:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
