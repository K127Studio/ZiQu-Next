import { PrismaClient } from "@prisma/client";

// Explicitly define the types that the IDE is struggling to find
// to provide global type support.
const prismaInstance = new PrismaClient({
  log: ["query"],
});

export const prisma = prismaInstance as typeof prismaInstance & {
  partnerDiscount: any;
  discountClick: any;
};

const globalForPrisma = global as unknown as { prisma: typeof prisma };

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
