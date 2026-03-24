const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const hosts = await prisma.quizHost.findMany({
    include: {
      _count: { select: { quizzes: true } },
      subscription: true,
      subscriptionPlans: {
        where: { status: "ACTIVE" },
        include: { subscription: true }
      }
    }
  });
  
  hosts.forEach(h => {
    console.log(`Host: ${h.id}`);
    console.log(`  Quizzes: ${h._count.quizzes}`);
    console.log(`  Base Sub: ${h.subscription?.name || 'None'} (limit: ${h.subscription?.maxQuizzes})`);
    console.log(`  Active Plans: ${h.subscriptionPlans.length}`);
    if (h.subscriptionPlans.length > 0) {
      console.log(`    Plan 0 Sub: ${h.subscriptionPlans[0].subscription.name} (limit: ${h.subscriptionPlans[0].subscription.maxQuizzes})`);
    }
    console.log('---');
  });
}

main().finally(() => prisma.$disconnect());
