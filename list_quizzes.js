const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const quizzes = await prisma.quiz.findMany({
            include: {
                host: {
                    include: {
                        user: true
                    }
                }
            }
        });
        console.log('Quizzes:', JSON.stringify(quizzes, (key, value) =>
          typeof value === 'bigint' ? value.toString() : 
          (key === 'logo' || key === 'image' || key === 'soundtrack' || key === 'bgImage' ? '[Buffer]' : value), 
          2));
    } catch (e) {
        console.error('Error fetching quizzes:', e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
