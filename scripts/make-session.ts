/** Crée une session de test et imprime le cookie. Usage : tsx --conditions=react-server scripts/make-session.ts */
import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

async function main() {
  const [kind] = process.argv.slice(2);
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 86400000);

  if (kind === "admin") {
    const admin = await prisma.adminUser.findFirst({ where: { role: { key: "SUPER_ADMIN" } } });
    await prisma.session.create({ data: { tokenHash, adminId: admin!.id, expiresAt } });
    console.log(token);
  } else {
    const user = await prisma.user.findUnique({ where: { email: "demo@banco-united.eu" } });
    await prisma.session.create({ data: { tokenHash, userId: user!.id, expiresAt } });
    console.log(token);
  }
  await prisma.$disconnect();
}

main();
