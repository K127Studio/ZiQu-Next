import { AuthenticatedUser, UserRole } from "@/types";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import * as OTPAuth from "otpauth";

export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Calculate 1 day ago using exact absolute milliseconds to avoid any date wrapping concerns
        const thirtyDaysAgo = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000);

        const staleHosts = await prisma.quizHost.findMany({
            where: {
                subscriptionId: null,
                createdAt: { lte: thirtyDaysAgo },
                subscriptionPlans: {
                    none: { status: "ACTIVE" }
                }
            },
            include: {
                user: {
                    select: {
                        name: true,
                        email: true
                    }
                },
                _count: {
                    select: { quizzes: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        return NextResponse.json(staleHosts);
    } catch (error) {
        console.error("[CleanUp GET Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { otpCode } = body;

        if (!otpCode) {
            return NextResponse.json({ error: "OTP Required" }, { status: 400 });
        }

        // Verify OTP
        const secret = process.env.SUPERADMIN_2FSK || "";
        const totp = new OTPAuth.TOTP({
            algorithm: "SHA1",
            digits: 6,
            period: 30,
            secret: OTPAuth.Secret.fromBase32(secret),
        });
        
        const delta = totp.validate({
            token: otpCode.replace(/\s/g, ""),
            window: 1
        });

        if (delta === null) {
            return NextResponse.json({ error: "Invalid OTP" }, { status: 401 });
        }

        // Logic for deletion in chunks
        // Calculate 1 day ago using exact absolute milliseconds
        const thirtyDaysAgo = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000);

        const staleHosts = await prisma.quizHost.findMany({
            where: {
                subscriptionId: null,
                createdAt: { lte: thirtyDaysAgo },
                subscriptionPlans: {
                    none: { status: "ACTIVE" }
                }
            },
            select: { userId: true },
            take: 30 // Chunk size
        });

        const userIdsToDelete = staleHosts.map((h: any) => h.userId);

        if (userIdsToDelete.length > 0) {
            await prisma.user.deleteMany({
                where: {
                    id: { in: userIdsToDelete }
                }
            });
        }

        return NextResponse.json({ 
            success: true, 
            deletedCount: userIdsToDelete.length,
            remainingPossible: staleHosts.length === 30 // Tell UI if more might exist
        });

    } catch (error) {
        console.error("[CleanUp POST Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}
