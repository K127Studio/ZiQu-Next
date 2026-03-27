const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const basicPlan = await prisma.subscription.findFirst({
    where: { name: { contains: 'Basic', mode: 'insensitive' } }
  });

  if (!basicPlan) {
    const all = await prisma.subscription.findMany();
    console.log('Plans found:', all.map(p => p.name));
    return;
  }

  const hosts = await prisma.quizHost.findMany({
    where: {
      subscriptionPlans: {
        some: {
          subscriptionId: basicPlan.id,
          status: 'ACTIVE'
        }
      }
    },
    include: {
      user: { select: { name: true } }
    }
  });

  console.log(`Hosts with ${basicPlan.name}:`, hosts.map(h => h.user.name));
}

main().finally(() => prisma.$disconnect());
