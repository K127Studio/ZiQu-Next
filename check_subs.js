const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const subscriptions = await prisma.subscription.findMany();
  console.log('Subscriptions:', JSON.stringify(subscriptions, null, 2));
  
  const hostsWithPlans = await prisma.quizHost.findMany({
    include: {
      subscription: true,
      subscriptionPlans: true
    },
    take: 5
  });
  console.log('Sample Hosts:', JSON.stringify(hostsWithPlans, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
