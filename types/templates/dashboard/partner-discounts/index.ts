// types/templates/dashboard/partner-discounts/index.ts

export interface PartnerDiscount {
    id: string;
    title: string;
    description: string | null;
    discountCode: string | null;
    affiliateUrl: string;
    logo: boolean; // Flag booleano invece del Buffer
    requiredMonths: number;
    isActive: boolean;
    createdAt: string | Date;
    updatedAt: string | Date;
}

export interface PartnerDiscountsResponse {
    discounts: PartnerDiscount[];
    totalItems: number;
    totalPages: number;
}