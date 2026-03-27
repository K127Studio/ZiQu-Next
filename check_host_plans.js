const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const host = await prisma.quizHost.findFirst({
    where: { user: { name: 'Amara Beer Lab' } },
    include: {
      user: { select: { name: true, email: true } },
      subscriptionPlans: {
        where: { status: 'ACTIVE' },
        include: { subscription: true }
      }
    }
  });

  if (!host) {
    console.log('Host "Amara Beer Lab" not found.');
    return;
  }

  console.log(`Active plans for ${host.user.name}:`);
  host.subscriptionPlans.forEach(sp => {
    console.log(`- Plan: ${sp.subscription.name}, Status: ${sp.status}, Price ID: ${sp.stripePriceId}`);
  });
}

main().finally(() => prisma.$disconnect());
