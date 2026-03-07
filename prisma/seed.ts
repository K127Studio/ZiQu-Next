import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = "admin@ziqu.com";
  const adminPassword = "password123"; // Cambia questa password in produzione!
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      password: hashedPassword,
      role: "SUPERUSER",
    },
    create: {
      email: adminEmail,
      name: "Super Admin",
      password: hashedPassword,
      role: "SUPERUSER",
    },
  });

  console.log({ admin });

  // Creazione di un Host di esempio
  const hostEmail = "host@test.com";
  const hostPassword = "password123";
  const hashedHostPassword = await bcrypt.hash(hostPassword, 10);

  const hostUser = await prisma.user.upsert({
    where: { email: hostEmail },
    update: {
      password: hashedHostPassword,
      role: "QUIZ_HOST",
    },
    create: {
      email: hostEmail,
      name: "Test Quiz Host",
      password: hashedHostPassword,
      role: "QUIZ_HOST",
      hostProfile: {
        create: {
          logo: "https://api.dicebear.com/7.x/initials/svg?seed=TH",
          banner: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1000",
        },
      },
    },
    include: {
      hostProfile: true,
    }
  });

  console.log({ hostUser });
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
