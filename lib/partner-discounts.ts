import { prisma } from "@/lib/prisma";

// IDE Fallback type
interface PartnerDiscount {
  id: string;
  title: string;
  description: string | null;
  discountCode: string | null;
  affiliateUrl: string;
  logo: any;
  requiredMonths: number;
  isActive: boolean;
  createdAt: any;
  updatedAt: any;
}

export async function getHostPartnerDiscounts(userId: string) {
  // 1. Recupera l'host e i suoi piani di abbonamento pagati
  const host = await prisma.quizHost.findUnique({
    where: { userId },
    include: {
      subscriptionPlans: {
        where: {
          status: { in: ["ACTIVE", "PAID", "COMPLETED"] },
        },
        orderBy: { startDate: 'asc' }
      }
    }
  });

  if (!host) throw new Error("Host not found");

  // 2. Calcolo accurato della Seniority con Native Date
  let totalSubscribedDays = 0;
  const today = new Date();

  host.subscriptionPlans.forEach(plan => {
    const start = new Date(plan.startDate);
    let end = new Date(plan.endDate);

    // Se il piano finisce nel futuro, contiamo solo fino a oggi per la "seniority già maturata"
    if (end > today) {
      end = today;
    }

    if (end > start) {
      const diffTime = end.getTime() - start.getTime();
      const diffDays = diffTime / (1000 * 60 * 60 * 24);
      totalSubscribedDays += diffDays;
    }
  });

  const seniorityMonths = Math.floor(totalSubscribedDays / 30);

  // 3. Recupero le "Partner Discounts" dal DB 
  const allDiscounts = await prisma.partnerDiscount.findMany({
    where: { isActive: true },
    orderBy: { requiredMonths: 'asc' }
  });

  // 4. Dividiamo le offerte: Sbloccate vs Bloccate
  const unlockedDiscounts = allDiscounts
    .filter((discount: PartnerDiscount) => discount.requiredMonths <= seniorityMonths)
    .map((discount: PartnerDiscount) => ({
      ...discount,
      logo: discount.logo ? `/api/partner-discount/image?id=${discount.id}` : null,
    }));

  // Per quelle bloccate nascondiamo i dati sensibili per sicurezza
  const lockedDiscounts = allDiscounts
    .filter((discount: PartnerDiscount) => discount.requiredMonths > seniorityMonths)
    .map((discount: PartnerDiscount) => ({
      id: discount.id,
      title: discount.title,
      description: discount.description,
      logo: discount.logo ? `/api/partner-discount/image?id=${discount.id}` : null,
      requiredMonths: discount.requiredMonths,
      // Dati di affiliazione nullificati:
      discountCode: null,
      affiliateUrl: null
    }));

  return {
    seniorityMonths,
    unlockedDiscounts,
    lockedDiscounts
  };
}
