import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

/** Export RGPD : copie structurée des données personnelles du client connecté. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("UNAUTHENTICATED", { status: 401 });

  const [profile, addresses, kyc, loans, payments, methods, cards, documents, conversations, notifications, simulations, invoices, fees] =
    await Promise.all([
      prisma.userProfile.findUnique({ where: { userId: user.id } }),
      prisma.userAddress.findMany({ where: { userId: user.id } }),
      prisma.kycVerification.findMany({ where: { userId: user.id } }),
      prisma.loanApplication.findMany({ where: { userId: user.id }, include: { contract: true, schedule: true } }),
      prisma.loanPayment.findMany({ where: { schedule: { loan: { userId: user.id } } } }),
      prisma.paymentMethod.findMany({ where: { userId: user.id }, select: { id: true, type: true, label: true, last4: true, isPrimary: true, status: true, createdAt: true } }),
      prisma.virtualCard.findMany({ where: { userId: user.id }, select: { id: true, tier: true, maskNumber: true, label: true, status: true, createdAt: true, transactions: true } }),
      prisma.document.findMany({ where: { userId: user.id }, select: { reference: true, type: true, language: true, status: true, createdAt: true } }),
      prisma.conversation.findMany({ where: { userId: user.id }, include: { messages: true } }),
      prisma.notification.findMany({ where: { userId: user.id } }),
      prisma.simulation.findMany({ where: { userId: user.id } }),
      prisma.invoice.findMany({ where: { userId: user.id } }),
      prisma.fee.findMany({ where: { userId: user.id } })
    ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    notice:
      "Copie des données personnelles conservées par BANCO UNITED (environnement de test). Les écritures comptables et financières sont conservées de façon anonyme pendant la durée légale.",
    account: {
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      country: user.country,
      birthDate: user.birthDate,
      locale: user.locale,
      currency: user.currency,
      marketingOptIn: user.marketingOptIn,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt
    },
    profile,
    addresses,
    kyc,
    loans,
    payments,
    paymentMethods: methods,
    cards,
    documents,
    conversations,
    notifications,
    simulations,
    invoices,
    fees
  };

  await audit({
    actorType: "USER",
    actorId: user.id,
    userId: user.id,
    action: "GDPR_EXPORT",
    entityType: "User",
    entityId: user.id,
    ip: null
  });

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="banco-united-donnees-${user.id}.json"`,
      "Cache-Control": "private, no-store"
    }
  });
}
