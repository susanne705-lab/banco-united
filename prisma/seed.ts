import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { ROLE_PERMISSIONS, ROLE_LABELS } from "../src/lib/rbac";

const prisma = new PrismaClient();

async function main() {
  // ---------------------------------------------------------- rôles & permissions
  const roleKeys = Object.keys(ROLE_PERMISSIONS);
  const roles: Record<string, string> = {};
  for (const key of roleKeys) {
    const role = await prisma.role.upsert({
      where: { key },
      create: { key, label: ROLE_LABELS[key] ?? key, description: ROLE_LABELS[key] ?? key },
      update: { label: ROLE_LABELS[key] ?? key }
    });
    roles[key] = role.id;
  }

  const permissions = new Set(roleKeys.flatMap((k) => ROLE_PERMISSIONS[k]));
  for (const key of permissions) {
    await prisma.permission.upsert({ where: { key }, create: { key }, update: {} });
  }

  // ---------------------------------------------------------- équipe admin
  const adminPassword = await bcrypt.hash("Admin1234!", 10);
  const staff: { email: string; firstName: string; lastName: string; role: string }[] = [
    { email: "superadmin@banco-united.eu", firstName: "Alice", lastName: "Martin", role: "SUPER_ADMIN" },
    { email: "credit@banco-united.eu", firstName: "Karim", lastName: "Benali", role: "CREDIT_OFFICER" },
    { email: "finance@banco-united.eu", firstName: "Sofia", lastName: "Novak", role: "FINANCE_OFFICER" },
    { email: "support@banco-united.eu", firstName: "Lucas", lastName: "Silva", role: "SUPPORT_AGENT" },
    { email: "auditor@banco-united.eu", firstName: "Ines", lastName: "Keller", role: "AUDITOR" }
  ];
  for (const s of staff) {
    await prisma.adminUser.upsert({
      where: { email: s.email },
      create: {
        email: s.email,
        passwordHash: adminPassword,
        firstName: s.firstName,
        lastName: s.lastName,
        roleId: roles[s.role],
        permissions: []
      },
      update: {}
    });
  }

  // ---------------------------------------------------------- paramètres système
  await prisma.systemSetting.upsert({
    where: { key: "loan.settings" },
    create: {
      key: "loan.settings",
      value: {
        annualRateBps: 200,
        minRateBps: 100,
        maxRateBps: 1200,
        minAmountCents: 100000,
        maxAmountCents: 10000000,
        minMonths: 6,
        maxMonths: 84
      },
      description: "Paramètres des prêts (taux de référence en points de base et bornes)"
    },
    update: {}
  });

  const feeDefs = [
    { key: "APPLICATION_FEE", label: "Frais de dossier", description: "Frais uniques de traitement du dossier de financement (265 €, montant fixe). Réglés depuis le solde du compte (dépôt du client), jamais déduits du prêt.", amountCents: 26500, percentageBps: 0 },
    { key: "ADMIN_FEE", label: "Frais administratifs", description: "Frais administratifs éventuels.", amountCents: 0 },
    { key: "SERVICE_FEE", label: "Frais de service", description: "Frais de service éventuels.", amountCents: 0 },
    { key: "CARD_PREMIUM", label: "Frais de création de carte Premium", description: "Frais unique de création de la carte virtuelle Premium.", amountCents: 5000 },
    { key: "TRANSACTION_FEE", label: "Frais de transaction", description: "Frais éventuels de transaction.", amountCents: 0 }
  ];
  for (const f of feeDefs) {
    await prisma.feeDefinition.upsert({ where: { key: f.key }, create: f, update: {} });
  }

  // ---------------------------------------------------------- client de démonstration
  const demoPassword = await bcrypt.hash("Demo1234!", 10);
  const demo = await prisma.user.upsert({
    where: { email: "demo@banco-united.eu" },
    create: {
      email: "demo@banco-united.eu",
      passwordHash: demoPassword,
      firstName: "Camille",
      lastName: "Durand",
      phone: "+33 6 12 34 56 78",
      country: "FR",
      birthDate: new Date("1990-04-12"),
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
      kycLevel: 2,
      locale: "fr"
    },
    update: {}
  });

  await prisma.userAddress.upsert({
    where: { id: "seed-address-demo" },
    create: {
      id: "seed-address-demo",
      userId: demo.id,
      street: "12 rue de la Banque",
      city: "Paris",
      postalCode: "75002",
      country: "FR",
      isPrimary: true
    },
    update: {}
  });

  await prisma.account.upsert({
    where: { id: "seed-account-demo" },
    create: { id: "seed-account-demo", userId: demo.id, label: "Compte de réception", kind: "RECEIVING", isPrimary: true, balanceCents: 0 },
    update: {}
  });

  const existingMethod = await prisma.paymentMethod.findFirst({ where: { userId: demo.id } });
  if (!existingMethod) {
    await prisma.paymentMethod.create({
      data: {
        userId: demo.id,
        type: "BANK_ACCOUNT",
        label: "Compte courant principal",
        provider: "test",
        providerToken: "tok_seed_" + demo.id.slice(-6),
        last4: "4821",
        holderName: "Camille Durand",
        country: "FR",
        status: "VERIFIED",
        verifiedAt: new Date(),
        isPrimary: true
      }
    });
  }

  if ((await prisma.kycVerification.count({ where: { userId: demo.id } })) === 0) {
    await prisma.kycVerification.createMany({
      data: [
        { userId: demo.id, type: "EMAIL", level: 1, status: "APPROVED", reviewedAt: new Date(), note: "Vérification automatique par code" },
        { userId: demo.id, type: "PHONE", level: 1, status: "APPROVED", reviewedAt: new Date(), note: "Vérification automatique par code" },
        { userId: demo.id, type: "IDENTITY", level: 2, status: "APPROVED", reviewedAt: new Date(), note: "Contrôle manuel" }
      ]
    });
  }

  await prisma.userProfile.upsert({
    where: { userId: demo.id },
    create: { userId: demo.id, occupation: "Ingénieure", employer: "Atelier Numérique", annualIncomeCents: 4600000 },
    update: {}
  });

  console.log("Seed terminé.");
  console.log("Admin : superadmin@banco-united.eu / Admin1234!");
  console.log("Client: demo@banco-united.eu / Demo1234!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
