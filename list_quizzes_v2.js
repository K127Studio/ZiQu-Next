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
        quizzes.forEach(q => {
            console.log(`QUIZ_DATA|${q.title}|${q.id}|${q.host.user.name}`);
        });
    } catch (e) {
        console.error('Error fetching quizzes:', e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
