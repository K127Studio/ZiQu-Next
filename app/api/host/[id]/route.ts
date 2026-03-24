import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as any).role !== "SUPERUSER") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id: hostId } = await params;
        const host = await prisma.quizHost.findUnique({
            where: { id: hostId },
            include: {
                user: {
                    select: {
                        name: true,
                        email: true
                    }
                }
            }
        });

        if (!host) {
            return NextResponse.json({ error: "Host not found" }, { status: 404 });
        }

        // Return everything except the actual image buffers to avoid JSON issues and keep response small
        const { logo, banner, ...rest } = host;

        return NextResponse.json({
            ...rest,
            hasLogo: !!logo,
            hasBanner: !!banner,
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message || "Internal error" }, { status: 500 });
    }
}

export async function PATCH(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as any).role !== "SUPERUSER") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id: hostId } = await params;
        const formData = await req.formData();
        
        const host = await prisma.quizHost.findUnique({
            where: { id: hostId },
            include: { user: true }
        });

        if (!host) {
            return NextResponse.json({ error: "Host not found" }, { status: 404 });
        }

        const name = formData.get("name") as string;
        const email = formData.get("email") as string;
        const phone = formData.get("phone") as string;
        const country = formData.get("country") as string;
        const city = formData.get("city") as string;
        const zipCode = formData.get("zipCode") as string;
        const street = formData.get("street") as string;
        const password = formData.get("password") as string;
        const deleteBanner = formData.get("deleteBanner") === "true";
        const deleteLogo = formData.get("deleteLogo") === "true";
        const logoFile = formData.get("logo") as File | null;
        const bannerFile = formData.get("banner") as File | null;

        const updateData: any = {
            phone,
            country,
            city,
            zipCode,
            street,
        };

        const userUpdateData: any = {
            name,
            email,
        };

        if (password) {
            userUpdateData.password = await bcrypt.hash(password, 10);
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

        await prisma.quizHost.update({
            where: { id: hostId },
            data: {
                ...updateData,
                user: {
                    update: userUpdateData
                }
            }
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("[Host Update Error]", error);
        return NextResponse.json({ error: error.message || "Internal error" }, { status: 500 });
    }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as any).role !== 'SUPERUSER') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { id } = await params;

        // Find the host to get the userId
        const host = await prisma.quizHost.findUnique({
            where: { id },
            select: { userId: true }
        });

        if (!host) {
            return NextResponse.json({ error: 'Host not found' }, { status: 404 });
        }

        // Delete the user - this will cascade delete the QuizHost and all related data
        await prisma.user.delete({
            where: { id: host.userId }
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error('[Host Delete Error]', error);
        return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
    }
}
