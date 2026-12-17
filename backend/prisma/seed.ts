import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@example.com";
  const passwordHash = await argon2.hash("Demo1234!");

  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash },
    create: { email, passwordHash },
  });

  await prisma.list.deleteMany({ where: { userId: user.id } });

  const data = [
    { name: "Groceries", items: [["Milk", false], ["Eggs", true], ["Bread", false], ["Tomatoes", true]] },
    { name: "Study plan", items: [["Revise database notes", false], ["Finish assignment", true], ["Practice SQL joins", false]] },
    { name: "Weekend chores", items: [["Laundry", true], ["Clean room", false]] },
  ] as const;

  for (const l of data) {
    await prisma.list.create({
      data: {
        name: l.name,
        userId: user.id,
        items: { create: l.items.map(([text, done]) => ({ text, done })) },
      },
    });
  }
  console.log("Seeded demo@example.com / Demo1234!");
}

main().finally(() => prisma.$disconnect());