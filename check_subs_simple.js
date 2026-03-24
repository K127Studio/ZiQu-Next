const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const subs = await prisma.subscription.findMany({
    select: { id: true, name: true, maxQuizzes: true }
  });
  console.log('Subscriptions:', subs);
}

main().finally(() => prisma.$disconnect());
