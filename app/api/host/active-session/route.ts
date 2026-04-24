import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
    try {
        const { hostName, hostId: providedHostId } = await req.json();

        if (!hostName && !providedHostId) {
            return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
        }

        let hostUser = null;

        if (providedHostId) {
            hostUser = await prisma.user.findFirst({
                where: {
                    hostProfile: { id: providedHostId },
                    role: "QUIZ_HOST"
                },
                include: {
                    hostProfile: {
                        include: {
                            subscription: true
                        }
                    }
                }
            });
        }

        if (!hostUser && hostName) {
            const hostSearchName = hostName.replace(/-/g, ' ');
            hostUser = await prisma.user.findFirst({
                where: {
                    name: {
                        equals: hostSearchName,
                        mode: 'insensitive'
                    },
                    role: "QUIZ_HOST"
                },
                include: {
                    hostProfile: {
                        include: {
                            subscription: true
                        }
                    }
                }
            });
        }

        if (hostUser?.hostProfile?.id) {
            const hostId = hostUser.hostProfile.id;
            
            // 2. Update last session date (RAW SQL workaround for client sync issues)
            try {
                const now = new Date();
                await prisma.$executeRaw`UPDATE "QuizHost" SET "lastActiveSession" = ${now} WHERE "id" = ${hostId}`;
                console.log(`[Session Update] Host ${hostId}: lastActiveSession updated to ${now}`);
            } catch (err) {
                console.error(`[Session Update] Failed to update lastActiveSession for ${hostId}:`, err);
            }

            // 3. Update sessionsLeft in the active plan
            let activePlan = await prisma.subscriptionPlan.findFirst({
                where: { 
                    hostId,
                    status: 'ACTIVE'
                },
                orderBy: { createdAt: 'desc' },
                include: { subscription: true }
            });

            // 4. Fallback: If no plan, create a default one to start tracking
            if (!activePlan) {
                // Get the subscription ID (either from hostProfile or find the 'Free' one)
                let subId = hostUser.hostProfile.subscriptionId;
                let maxSessions = 4; // User specified default
                
                if (!subId) {
                    const freeSub = await prisma.subscription.findFirst({
                        where: { name: { contains: 'Free', mode: 'insensitive' } }
                    });
                    subId = freeSub?.id || null;
                    if (freeSub) maxSessions = freeSub.maxSessionsPerMonth;
                } else if (hostUser.hostProfile.subscription) {
                    maxSessions = hostUser.hostProfile.subscription.maxSessionsPerMonth;
                }

                // IMPORTANT: Check for any PENDING plans before creating a default fallback
                // If a user is in the middle of checkout, there will be a PENDING plan.
                const pendingPlan = await prisma.subscriptionPlan.findFirst({
                    where: { hostId, status: 'PENDING' }
                });

                if (subId && !pendingPlan) {
                    activePlan = await prisma.subscriptionPlan.create({
                        data: {
                            hostId,
                            subscriptionId: subId,
                            status: 'ACTIVE',
                            sessionsLeft: maxSessions,
                            startDate: new Date(),
                            endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1))
                        },
                        include: { subscription: true }
                    });
                }
            }

            if (activePlan) {
                let sessionsLeft = activePlan.sessionsLeft;
                let startDate = new Date(activePlan.startDate);
                const now = new Date();
                
                const monthsPassed = (now.getFullYear() - startDate.getFullYear()) * 12 + (now.getMonth() - startDate.getMonth());
                
                interface UpdatePayload {
                    sessionsLeft?: number;
                    startDate?: Date;
                }
                let updatePayload: UpdatePayload = {};
                
                if (monthsPassed >= 1) {
                    // Reset and decrement
                    sessionsLeft = activePlan.subscription?.maxSessionsPerMonth ?? 4;
                    updatePayload.sessionsLeft = Math.max(0, sessionsLeft - 1);
                    
                    const newStartDate = new Date(startDate);
                    newStartDate.setMonth(newStartDate.getMonth() + monthsPassed);
                    updatePayload.startDate = newStartDate;
                } else { // Always decrement (floor at 0 via Math.max)
                    updatePayload.sessionsLeft = Math.max(0, sessionsLeft - 1);
                }

                try {
                    if (monthsPassed >= 1) {
                        await prisma.$executeRaw`
                            UPDATE "SubscriptionPlan" 
                            SET "sessionsLeft" = ${updatePayload.sessionsLeft}, "startDate" = ${updatePayload.startDate} 
                            WHERE "id" = ${activePlan.id}
                        `;
                    } else {
                        await prisma.$executeRaw`
                            UPDATE "SubscriptionPlan" 
                            SET "sessionsLeft" = ${updatePayload.sessionsLeft} 
                            WHERE "id" = ${activePlan.id}
                        `;
                    }
                    console.log(`[Session Update] Host ${hostId}: sessionsLeft ${activePlan.sessionsLeft} -> ${updatePayload.sessionsLeft}`);
                } catch (err) {
                    console.error(`[Session Update] Failed to update SubscriptionPlan ${activePlan.id}:`, err);
                }

                console.log(`[Session Update] Host ${hostId}: sessionsLeft ${sessionsLeft} -> ${updatePayload.sessionsLeft}`);
            }

            return NextResponse.json({ success: true });
        }

        console.warn("[Session Update] Host not found for hostName:", hostName);
        return NextResponse.json({ error: "Host not found" }, { status: 404 });
    } catch (error) {
        console.error("[Session Update]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}
