require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const hosts = await prisma.quizHost.findMany({
    include: {
      user: { select: { name: true, email: true } },
      subscriptionPlans: {
        where: { status: 'ACTIVE' },
        include: { subscription: true }
      }
    }
  });

  console.log('All hosts with active plans:');
  hosts.forEach(host => {
    console.log(`Host: ${host.user.name} (${host.user.email})`);
    if (host.subscriptionPlans.length === 0) {
      console.log('  No active plans');
    } else {
      host.subscriptionPlans.forEach(sp => {
        console.log(`  - Plan: ${sp.subscription.name}, Status: ${sp.status}`);
      });
    }
  });
}

main().finally(() => prisma.$disconnect());
