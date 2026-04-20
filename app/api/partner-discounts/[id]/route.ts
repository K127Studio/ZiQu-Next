import { AuthenticatedUser, UserRole } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;
        const formData = await req.formData();
        
        const title = formData.get("title") as string;
        const description = formData.get("description") as string;
        const discountCode = formData.get("discountCode") as string;
        const affiliateUrl = formData.get("affiliateUrl") as string;
        const requiredMonths = parseInt(formData.get("requiredMonths") as string || "0");
        const isActive = formData.get("isActive") === "true";
        
        const logoFile = formData.get("logo") as File | null;
        const logoAction = formData.get("logoAction") as string; // 'keep', 'upload', 'delete'

        if (!title || !affiliateUrl || !description) {
            return NextResponse.json({ error: "Title, Affiliate URL and Description are required" }, { status: 400 });
        }

        const updateData: any = {
            title,
            description,
            discountCode,
            affiliateUrl,
            requiredMonths,
            isActive,
        };

        if (logoAction === 'upload' && logoFile && logoFile.size > 0) {
            const bytes = await logoFile.arrayBuffer();
            updateData.logo = new Uint8Array(bytes);
        } else if (logoAction === 'delete') {
            updateData.logo = null;
        }

        
        const updatedDiscount = await prisma.partnerDiscount.update({
            where: { id },
            data: updateData
        });

        return NextResponse.json(updatedDiscount);
    } catch (error: any) {
        console.error("[PartnerDiscount Patch Error]:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;

        
        await prisma.partnerDiscount.delete({
            where: { id }
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("[PartnerDiscount Delete Error]:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
