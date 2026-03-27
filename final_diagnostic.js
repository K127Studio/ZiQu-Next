require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const users = await prisma.user.findMany({
      where: { name: { contains: 'Amara', mode: 'insensitive' } },
      include: {
        hostProfile: {
          include: {
            subscriptionPlans: {
              where: { status: 'ACTIVE' },
              include: { subscription: true }
            }
          }
        }
      }
    });

    console.log(`Found ${users.length} users matching "Amara":`);
    users.forEach(u => {
      console.log(`- User: ${u.name} (ID: ${u.id})`);
      if (u.hostProfile) {
        if (u.hostProfile.subscriptionPlans.length === 0) {
          console.log('  Active Plans: None');
        } else {
          u.hostProfile.subscriptionPlans.forEach(sp => {
            console.log(`  Active Plan: ${sp.subscription.name} (Plan ID: ${sp.subscriptionId})`);
          });
        }
      } else {
        console.log('  Not a QuizHost');
      }
    });

  } catch (err) {
    console.error('SCRIPT ERROR:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
