import { pusherServer } from '@/lib/pusher';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function POST(req) {
    try {
        const { storeName, quizName, name, avatar, id } = await req.json();

        // 1. Increment Total Players in Host Profile
        // storeName is based on user name
        const host = await prisma.quizHost.findFirst({
            where: {
                user: {
                    name: {
                        contains: storeName.replace(/-/g, ' '),
                        mode: 'insensitive'
                    }
                }
            }
        });

        if (host) {
            await prisma.quizHost.update({
                where: { id: host.id },
                data: { totalPlayers: { increment: 1 } }
            });
        }

        const channelName = `quiz-${storeName}-${quizName}`;
        const player = { id, name, avatar, score: 0, joinedAt: Date.now() };

        console.log(`[API] Attempting trigger for channel: ${channelName}`);
        console.log(`[API] Player: ${name} (${avatar})`);

        await pusherServer.trigger(channelName, 'player-joined', player);

        return NextResponse.json({ status: 'success', player });
    } catch (error) {
        console.error("Join Player Error:", error);
        return NextResponse.json({ status: 'error', error: error.message }, { status: 500 });
    }
}
