const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const fs = require('fs');

async function main() {
  try {
    const hosts = await prisma.quizHost.findMany({
      where: {
        user: { name: { contains: 'Amara', mode: 'insensitive' } }
      },
      include: {
        user: { select: { name: true, email: true } },
        subscriptionPlans: {
          include: { subscription: true }
        }
      }
    });

    let output = '';
    for (const host of hosts) {
      output += `Host: ${host.user.name} (${host.id})\n`;
      output += '  Plans:\n';
      for (const plan of host.subscriptionPlans) {
        output += `    - ID: ${plan.id}, Status: ${plan.status}, SessionsLeft: ${plan.sessionsLeft}, Max: ${plan.subscription?.maxSessionsPerMonth}, Created: ${plan.createdAt}\n`;
      }
    }
    fs.writeFileSync('plan_diag.txt', output);
    console.log('Diagnostic written to plan_diag.txt');
  } catch (error) {
    console.error('Error checking plans:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
