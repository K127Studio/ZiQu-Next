const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const columns = await prisma.$queryRaw`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'QuizHost' AND column_name = 'street'
    `;
        console.log('Column check:', JSON.stringify(columns));
    } catch (e) {
        console.error('Error checking columns:', e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
