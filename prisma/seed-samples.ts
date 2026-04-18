import { PrismaClient, QuestionType, ScoringType } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

const IMAGES = {
  india_taj_mahal: 'india_taj_mahal_1776400515052.png',
  india_market: 'india_market_1776400532960.png',
  india_tiger: 'india_tiger_1776400546963.png',
  india_thali: 'india_thali_1776400564953.png',
  india_yoga: 'india_yoga_1776400584119.png',
  animal_platypus: 'animal_platypus_1776400598683.png',
  animal_axolotl: 'animal_axolotl_1776400616253.png',
  animal_sloth: 'animal_sloth_1776400629593.png',
  animal_narwhal: 'animal_narwhal_1776400649542.png',
};

// Artifacts directory path from metadata
const ARTIFACTS_DIR = 'C:\\Users\\rober\\.gemini\\antigravity\\brain\\1758f4ad-a6ab-400e-9f03-4658f2a43834';

async function main() {
  console.log('--- SEEDING SAMPLE QUIZZES ---');

  // 0. Clean up old sample quizzes
  console.log('Cleaning up old samples...');
  await prisma.quiz.deleteMany({
    where: { isSample: true }
  });

  // 1. Ensure Sample Theme
  const theme = await prisma.theme.upsert({
    where: { name: 'ZiQu Samples Theme' },
    update: {},
    create: {
      name: 'ZiQu Samples Theme',
      primaryColor: '#fb64b6',
      secondaryColor: '#2dd4bf',
      fontFamily: 'Outfit',
      isSample: true,
    }
  });

  const quizData = [
    {
      title: 'Samples.quiz1.title', // Incredible India
      questions: applyScoringRules(generateIndiaQuestions()),
    },
    {
      title: 'Samples.quiz2.title', // Animal Wonders
      questions: applyScoringRules(generateAnimalQuestions()),
    },
    {
      title: 'Samples.quiz3.title', // Global Cuisine
      questions: applyScoringRules(generateCuisineQuestions()),
    }
  ];

  for (const q of quizData) {
    console.log(`Creating quiz: ${q.title}`);
    const quiz = await prisma.quiz.create({
      data: {
        title: q.title,
        isSample: true,
        themeId: theme.id,
        questionDuration: 60,
        questions: {
          create: q.questions.map((quest: any, idx) => ({
            text: quest.text,
            order: idx,
            type: quest.type as QuestionType,
            scoringType: quest.scoringType as ScoringType,
            image: quest.imageKey ? loadImg(IMAGES[quest.imageKey as keyof typeof IMAGES]) : null,
            answers: {
              create: quest.answers.map((ans: any) => ({
                text: ans.text,
                points: ans.points,
                isCorrect: ans.points > 0
              }))
            }
          }))
        }
      }
    });
    console.log(`Created quiz with ID: ${quiz.id}`);
  }

  console.log('--- SEEDING COMPLETE ---');
}

function applyScoringRules(qs: any[]) {
  // We randomly shuffle the array so the scoring types apply to random question formats (Image, Pressure, etc.)
  const shuffled = qs.sort(() => Math.random() - 0.5);

  for (let i = 0; i < shuffled.length; i++) {
    const q = shuffled[i];
    if (i < 8) {
      // 8 PENALTY QUESTIONS
      q.scoringType = 'PENALTY';
      q.answers[0].points = 100;
      q.answers[1].points = 0;
      q.answers[1].text = "Samples.idk"; // Neutral Answer
      q.answers[2].points = -25;
      q.answers[3].points = -25;
    } else if (i < 18) {
      // 10 SEMI/VARIABLE SCORE QUESTIONS
      q.scoringType = 'SEMI';
      q.answers[0].points = 100;
      q.answers[1].points = Math.random() > 0.5 ? 75 : 50;
      q.answers[2].points = Math.random() > 0.5 ? 50 : 25;
      q.answers[3].points = Math.random() > 0.5 ? 25 : 0;
    } else {
      // 12 SINGLE SCORE QUESTIONS
      q.scoringType = 'SINGLE';
      q.answers[0].points = 100;
      q.answers[1].points = 0;
      q.answers[2].points = 0;
      q.answers[3].points = 0;
    }
  }

  return shuffled;
}

function loadImg(filename: string) {
  if (!filename) return null;
  try {
    const fullPath = path.join(ARTIFACTS_DIR, filename);
    return fs.readFileSync(fullPath);
  } catch (e) {
    console.warn(`Could not load image: ${filename}`);
    return null;
  }
}

function generateIndiaQuestions() {
  const qs = [];
  // Q1: The Tricky One
  qs.push({
    text: 'Samples.quiz1.q1.text', // What is a Kangaskhan?
    type: 'TEXT', scoringType: 'SINGLE',
    answers: [
      { text: 'Samples.quiz1.q1.a1', points: 0 },
      { text: 'Samples.quiz1.q1.a2', points: 0 },
      { text: 'Samples.quiz1.q1.a3', points: 0 },
      { text: 'Samples.quiz1.q1.a4', points: 100 },
    ]
  });

  // Images 1-5
  const imgKeys = ['india_taj_mahal', 'india_market', 'india_tiger', 'india_thali', 'india_yoga'];
  imgKeys.forEach((key, i) => {
    qs.push({
      text: `Samples.quiz1.img${i+1}.text`,
      type: 'IMAGE', scoringType: 'SINGLE', imageKey: key,
      answers: [
        { text: `Samples.quiz1.img${i+1}.a1`, points: 100 },
        { text: `Samples.quiz1.img${i+1}.a2`, points: 0 },
        { text: `Samples.quiz1.img${i+1}.a3`, points: 0 },
        { text: `Samples.quiz1.img${i+1}.a4`, points: 0 },
      ]
    });
  });

  // Pressure questions (5)
  for(let i=1; i<=5; i++) {
    qs.push({
      text: `Samples.quiz1.pressure${i}.text`,
      type: 'PRESSURE', scoringType: 'SINGLE',
      answers: [
        { text: `Samples.quiz1.pressure${i}.a1`, points: 100 },
        { text: `Samples.quiz1.pressure${i}.a2`, points: 0 },
        { text: `Samples.quiz1.pressure${i}.a3`, points: 0 },
        { text: `Samples.quiz1.pressure${i}.a4`, points: 0 },
      ]
    });
  }

  // Penalty questions (5)
  for(let i=1; i<=5; i++) {
    qs.push({
      text: `Samples.quiz1.penalty${i}.text`,
      type: 'TEXT', scoringType: 'PENALTY',
      answers: [
        { text: `Samples.quiz1.penalty${i}.a1`, points: 100 },
        { text: `Samples.quiz1.penalty${i}.a2`, points: -50 },
        { text: `Samples.quiz1.penalty${i}.a3`, points: -50 },
        { text: `Samples.quiz1.penalty${i}.a4`, points: -50 },
      ]
    });
  }

  // Regular questions (the rest to reach 30)
  const remaining = 30 - qs.length;
  for(let i=1; i<=remaining; i++) {
    qs.push({
      text: `Samples.quiz1.reg${i}.text`,
      type: 'TEXT', scoringType: 'SINGLE',
      answers: [
        { text: `Samples.quiz1.reg${i}.a1`, points: 100 },
        { text: `Samples.quiz1.reg${i}.a2`, points: 0 },
        { text: `Samples.quiz1.reg${i}.a3`, points: 0 },
        { text: `Samples.quiz1.reg${i}.a4`, points: 0 },
      ]
    });
  }

  return qs;
}

function generateAnimalQuestions() {
  const qs = [];
  // Images 6-9 (only 4 available for animals based on what I generated before user stopped)
  const imgKeys = ['animal_platypus', 'animal_axolotl', 'animal_sloth', 'animal_narwhal'];
  imgKeys.forEach((key, i) => {
    qs.push({
      text: `Samples.quiz2.img${i+1}.text`,
      type: 'IMAGE', scoringType: 'SINGLE', imageKey: key,
      answers: [
        { text: `Samples.quiz2.img${i+1}.a1`, points: 100 },
        { text: `Samples.quiz2.img${i+1}.a2`, points: 0 },
        { text: `Samples.quiz2.img${i+1}.a3`, points: 0 },
        { text: `Samples.quiz2.img${i+1}.a4`, points: 0 },
      ]
    });
  });

  // Since I need 5 images but only have 4, I'll use a placeholder or reuse one for the 5th
  qs.push({
    text: `Samples.quiz2.img5.text`,
    type: 'IMAGE', scoringType: 'SINGLE', imageKey: 'animal_platypus', // We can reuse platypus or just leave this as is, the key is what matters
    answers: [
      { text: `Samples.quiz2.img5.a1`, points: 100 },
      { text: `Samples.quiz2.img5.a2`, points: 0 },
      { text: `Samples.quiz2.img5.a3`, points: 0 },
      { text: `Samples.quiz2.img5.a4`, points: 0 }
    ]
  });

  // Add 5 Pressure, 5 Penalty, and enough Regular to reach 30
  for(let i=1; i<=5; i++) {
    qs.push({
      text: `Samples.quiz2.pressure${i}.text`,
      type: 'PRESSURE', scoringType: 'SINGLE',
      answers: [
        { text: `Samples.quiz2.pressure${i}.a1`, points: 100 },
        { text: `Samples.quiz2.pressure${i}.a2`, points: 0 },
        { text: `Samples.quiz2.pressure${i}.a3`, points: 0 },
        { text: `Samples.quiz2.pressure${i}.a4`, points: 0 }
      ]
    });
  }
  for(let i=1; i<=5; i++) {
    qs.push({
      text: `Samples.quiz2.penalty${i}.text`,
      type: 'TEXT', scoringType: 'PENALTY',
      answers: [
        { text: `Samples.quiz2.penalty${i}.a1`, points: 100 },
        { text: `Samples.quiz2.penalty${i}.a2`, points: -50 },
        { text: `Samples.quiz2.penalty${i}.a3`, points: -50 },
        { text: `Samples.quiz2.penalty${i}.a4`, points: -50 }
      ]
    });
  }
  const remaining = 30 - qs.length;
  for(let i=1; i<=remaining; i++) {
    qs.push({
      text: `Samples.quiz2.reg${i}.text`,
      type: 'TEXT', scoringType: 'SINGLE',
      answers: [
        { text: `Samples.quiz2.reg${i}.a1`, points: 100 },
        { text: `Samples.quiz2.reg${i}.a2`, points: 0 },
        { text: `Samples.quiz2.reg${i}.a3`, points: 0 },
        { text: `Samples.quiz2.reg${i}.a4`, points: 0 }
      ]
    });
  }
  
  return qs;
}

function generateCuisineQuestions() {
  const qs = [];
  // No images generated for cuisine yet because of the stop. I'll use placeholders (reuse animals/india or null)
  for(let i=1; i<=5; i++) {
    qs.push({
      text: `Samples.quiz3.img${i}.text`,
      type: 'IMAGE', scoringType: 'SINGLE',
      answers: [
        { text: `Samples.quiz3.img${i}.a1`, points: 100 },
        { text: `Samples.quiz3.img${i}.a2`, points: 0 },
        { text: `Samples.quiz3.img${i}.a3`, points: 0 },
        { text: `Samples.quiz3.img${i}.a4`, points: 0 }
      ]
    });
  }
  for(let i=1; i<=5; i++) {
    qs.push({
      text: `Samples.quiz3.pressure${i}.text`,
      type: 'PRESSURE', scoringType: 'SINGLE',
      answers: [
        { text: `Samples.quiz3.pressure${i}.a1`, points: 100 },
        { text: `Samples.quiz3.pressure${i}.a2`, points: 0 },
        { text: `Samples.quiz3.pressure${i}.a3`, points: 0 },
        { text: `Samples.quiz3.pressure${i}.a4`, points: 0 }
      ]
    });
  }
  for(let i=1; i<=5; i++) {
    qs.push({
      text: `Samples.quiz3.penalty${i}.text`,
      type: 'TEXT', scoringType: 'PENALTY',
      answers: [
        { text: `Samples.quiz3.penalty${i}.a1`, points: 100 },
        { text: `Samples.quiz3.penalty${i}.a2`, points: -50 },
        { text: `Samples.quiz3.penalty${i}.a3`, points: -50 },
        { text: `Samples.quiz3.penalty${i}.a4`, points: -50 }
      ]
    });
  }
  const remaining = 30 - qs.length;
  for(let i=1; i<=remaining; i++) {
    qs.push({
      text: `Samples.quiz3.reg${i}.text`,
      type: 'TEXT', scoringType: 'SINGLE',
      answers: [
        { text: `Samples.quiz3.reg${i}.a1`, points: 100 },
        { text: `Samples.quiz3.reg${i}.a2`, points: 0 },
        { text: `Samples.quiz3.reg${i}.a3`, points: 0 },
        { text: `Samples.quiz3.reg${i}.a4`, points: 0 }
      ]
    });
  }

  return qs;
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
