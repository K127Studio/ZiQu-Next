require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixMultipleActivePlans() {
  const hosts = await prisma.quizHost.findMany({
    include: {
      user: { select: { name: true } },
      subscriptionPlans: {
        where: { status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  for (const host of hosts) {
    if (host.subscriptionPlans.length > 1) {
      const [newestActive, ...olderActive] = host.subscriptionPlans;
      console.log(`Host "${host.user.name}" has ${host.subscriptionPlans.length} active plans. Keeping plan ${newestActive.id} ACTIVE.`);
      
      const oldIds = olderActive.map(p => p.id);
      const res = await prisma.subscriptionPlan.updateMany({
        where: { id: { in: oldIds } },
        data: { status: 'EXPIRED' }
      });
      console.log(`  -> Marked ${res.count} older plans as EXPIRED.`);
    }
  }
}

fixMultipleActivePlans()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
