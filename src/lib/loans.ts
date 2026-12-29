import "server-only";
import { prisma } from "@/lib/db";
import { buildAmortization, type AmortizationResult, type ScheduleRow } from "@/lib/finance";
import { audit } from "@/lib/audit";
import { notify, sendTemplatedEmail } from "@/lib/notify";
import { chargePayment, createPayout, submitKycCheck } from "@/lib/providers";
import { reference } from "@/lib/utils";
import { amortizationPdf, contractPdf } from "@/lib/pdf";
import type { DocumentType, LoanApplication, LoanStatus, Prisma, User } from "@prisma/client";
import type { Locale } from "@/lib/i18n.shared";
import { getDictionary, tr } from "@/lib/i18n.shared";

export type LoanSettings = {
  annualRateBps: number;
  minRateBps: number;
  maxRateBps: number;
  minAmountCents: number;
  maxAmountCents: number;
  minMonths: number;
  maxMonths: number;
};

/** Taux annuel de référence fixé par la plateforme : 2,00 %, non modifiable. */
export const FIXED_ANNUAL_RATE_BPS = 200;

export const DEFAULT_LOAN_SETTINGS: LoanSettings = {
  annualRateBps: FIXED_ANNUAL_RATE_BPS,
  minRateBps: FIXED_ANNUAL_RATE_BPS,
  maxRateBps: FIXED_ANNUAL_RATE_BPS,
  minAmountCents: 100_000,
  maxAmountCents: 10_000_000,
  minMonths: 6,
  maxMonths: 84
};

export async function getLoanSettings(): Promise<LoanSettings> {
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: ["loan.settings"] } }
  });
  const stored = (rows[0]?.value ?? {}) as Partial<LoanSettings>;
  // Le taux est fixé à 2 % par la plateforme : toute autre valeur stockée est ignorée.
  return {
    ...DEFAULT_LOAN_SETTINGS,
    ...stored,
    annualRateBps: FIXED_ANNUAL_RATE_BPS,
    minRateBps: FIXED_ANNUAL_RATE_BPS,
    maxRateBps: FIXED_ANNUAL_RATE_BPS
  };
}

export async function saveLoanSettings(input: Partial<LoanSettings>, adminId: string) {
  const current = await getLoanSettings();
  const next: LoanSettings = {
    ...current,
    ...input,
    annualRateBps: FIXED_ANNUAL_RATE_BPS,
    minRateBps: FIXED_ANNUAL_RATE_BPS,
    maxRateBps: FIXED_ANNUAL_RATE_BPS
  };
  await prisma.systemSetting.upsert({
    where: { key: "loan.settings" },
    create: { key: "loan.settings", value: next as object, description: "Paramètres des prêts", updatedBy: adminId },
    update: { value: next as object, updatedBy: adminId }
  });
  return next;
}

export function computeQuote(params: {
  amountCents: number;
  months: number;
  annualRateBps: number;
  insuranceMonthlyCents?: number;
  startDate?: Date;
}): AmortizationResult {
  return buildAmortization({
    principalCents: params.amountCents,
    months: params.months,
    annualRateBps: params.annualRateBps,
    insuranceMonthlyCents: params.insuranceMonthlyCents ?? 0,
    startDate: params.startDate ?? new Date()
  });
}

export function validateLoanInput(amountCents: number, months: number, settings: LoanSettings) {
  if (!Number.isInteger(amountCents) || amountCents < settings.minAmountCents || amountCents > settings.maxAmountCents) {
    return "errors.invalidAmount";
  }
  if (!Number.isInteger(months) || months < settings.minMonths || months > settings.maxMonths) {
    return "errors.invalidDuration";
  }
  return null;
}

export async function createLoanApplication(
  user: User,
  input: { amountCents: number; months: number; purpose?: string | null; insuranceMonthlyCents?: number }
) {
  const settings = await getLoanSettings();
  const err = validateLoanInput(input.amountCents, input.months, settings);
  if (err) throw new Error(err);

  const quote = computeQuote({
    amountCents: input.amountCents,
    months: input.months,
    annualRateBps: settings.annualRateBps,
    insuranceMonthlyCents: input.insuranceMonthlyCents ?? 0
  });

  const loan = await prisma.loanApplication.create({
    data: {
      reference: reference("LN"),
      userId: user.id,
      amountCents: input.amountCents,
      months: input.months,
      annualRateBps: settings.annualRateBps,
      insuranceMonthlyCents: input.insuranceMonthlyCents ?? 0,
      purpose: input.purpose ?? null,
      status: "DRAFT",
      monthlyPaymentCents: quote.totalMonthlyPaymentCents,
      totalInterestCents: quote.totalInterestCents,
      totalRepayableCents: quote.totalRepayableCents
    }
  });
  await audit({
    actorType: "USER",
    userId: user.id,
    actorId: user.id,
    action: "loan.draft_created",
    entityType: "LoanApplication",
    entityId: loan.id,
    metadata: { amountCents: loan.amountCents, months: loan.months }
  });
  return loan;
}

export async function submitLoanApplication(user: User, loanId: string) {
  const loan = await prisma.loanApplication.findFirst({ where: { id: loanId, userId: user.id } });
  if (!loan) throw new Error("errors.notFound");
  if (loan.status !== "DRAFT" && loan.status !== "DOCUMENTS_REQUESTED") throw new Error("errors.forbidden");
  if (!user.emailVerifiedAt) throw new Error("errors.kycRequired");

  const updated = await prisma.loanApplication.update({
    where: { id: loan.id },
    data: { status: "SUBMITTED", submittedAt: new Date() }
  });
  await audit({
    actorType: "USER",
    userId: user.id,
    actorId: user.id,
    action: "loan.submitted",
    entityType: "LoanApplication",
    entityId: loan.id
  });

  // L'IA génère le tableau d'amortissement et le formulaire d'assurance à compléter.
  const { startInsuranceFlow } = await import("@/lib/insurance");
  await startInsuranceFlow({ loan: updated, user });
  await notify({
    userId: user.id,
    type: "LOAN",
    title: "Demande envoyée",
    body: `Votre demande ${loan.reference} a bien été reçue et sera étudiée par nos équipes.`,
    link: `/dashboard/loans/${loan.id}`
  });
  await sendTemplatedEmail({
    to: user.email,
    locale: (user.locale as Locale) ?? "fr",
    key: "loanStatus",
    values: { name: user.firstName, reference: loan.reference, status: "SUBMITTED" },
    template: "loan_submitted"
  });
  await notify({
    audience: "ADMIN",
    type: "LOAN",
    title: "Nouvelle demande de financement",
    body: `${loan.reference} — ${loan.amountCents / 100} € sur ${loan.months} mois`,
    link: `/admin/loans/${loan.id}`
  });
  return updated;
}

// -------------------------------------------------------------- décision (admin)

export async function startReview(adminId: string, loanId: string) {
  const loan = await prisma.loanApplication.findUnique({ where: { id: loanId } });
  if (!loan) throw new Error("errors.notFound");
  if (loan.status !== "SUBMITTED") throw new Error("errors.forbidden");
  const updated = await prisma.loanApplication.update({
    where: { id: loanId },
    data: { status: "UNDER_REVIEW", reviewerId: adminId }
  });
  await audit({ actorType: "ADMIN", adminId, actorId: adminId, action: "loan.review_started", entityType: "LoanApplication", entityId: loanId });
  return updated;
}

export async function requestDocuments(adminId: string, loanId: string, note: string) {
  const loan = await prisma.loanApplication.findUnique({ where: { id: loanId } });
  if (!loan) throw new Error("errors.notFound");
  if (!["SUBMITTED", "UNDER_REVIEW", "DOCUMENTS_REQUESTED"].includes(loan.status)) throw new Error("errors.forbidden");
  const updated = await prisma.loanApplication.update({
    where: { id: loanId },
    data: { status: "DOCUMENTS_REQUESTED", decisionNote: note, reviewerId: adminId }
  });
  await audit({ actorType: "ADMIN", adminId, actorId: adminId, action: "loan.documents_requested", entityType: "LoanApplication", entityId: loanId, metadata: { note } });
  await notify({
    userId: loan.userId,
    type: "LOAN",
    title: "Documents complémentaires demandés",
    body: note || "Des justificatifs complémentaires sont nécessaires pour poursuivre l'étude de votre dossier.",
    link: `/dashboard/loans/${loanId}`
  });
  return updated;
}

export async function rejectLoan(adminId: string, loanId: string, note: string) {
  const loan = await prisma.loanApplication.findUnique({ where: { id: loanId } });
  if (!loan) throw new Error("errors.notFound");
  if (!["SUBMITTED", "UNDER_REVIEW", "DOCUMENTS_REQUESTED"].includes(loan.status)) throw new Error("errors.forbidden");
  if (!note.trim()) throw new Error("errors.required");
  const updated = await prisma.loanApplication.update({
    where: { id: loanId },
    data: { status: "REJECTED", decisionNote: note, decidedAt: new Date(), decidedBy: adminId, reviewerId: adminId }
  });
  await audit({ actorType: "ADMIN", adminId, actorId: adminId, action: "loan.rejected", entityType: "LoanApplication", entityId: loanId, metadata: { note } });
  await notify({
    userId: loan.userId,
    type: "LOAN",
    title: "Décision sur votre demande",
    body: `Votre demande ${loan.reference} n'a pas pu être acceptée. ${note}`,
    link: `/dashboard/loans/${loanId}`
  });
  await sendTemplatedEmail({
    to: (await prisma.user.findUnique({ where: { id: loan.userId } }))?.email ?? "",
    locale: ((await prisma.user.findUnique({ where: { id: loan.userId } }))?.locale as Locale) ?? "fr",
    key: "loanStatus",
    values: { name: "", reference: loan.reference, status: "REJECTED" }
  });
  return updated;
}

export async function approveLoan(adminId: string, loanId: string, note: string) {
  const loan = await prisma.loanApplication.findUnique({ where: { id: loanId }, include: { user: true } });
  if (!loan) throw new Error("errors.notFound");
  if (!["SUBMITTED", "UNDER_REVIEW", "DOCUMENTS_REQUESTED"].includes(loan.status)) throw new Error("errors.forbidden");

  const quote = computeQuote({
    amountCents: loan.amountCents,
    months: loan.months,
    annualRateBps: loan.annualRateBps,
    insuranceMonthlyCents: loan.insuranceMonthlyCents,
    startDate: new Date()
  });

  const updated = await prisma.loanApplication.update({
    where: { id: loanId },
    data: {
      status: "APPROVED",
      decisionNote: note,
      decidedAt: new Date(),
      decidedBy: adminId,
      reviewerId: adminId,
      monthlyPaymentCents: quote.totalMonthlyPaymentCents,
      totalInterestCents: quote.totalInterestCents,
      totalRepayableCents: quote.totalRepayableCents,
      firstPaymentDate: new Date(quote.schedule[0].dueDate)
    }
  });

  await audit({ actorType: "ADMIN", adminId, actorId: adminId, action: "loan.approved", entityType: "LoanApplication", entityId: loanId, metadata: { note } });

  // Documents générés à l'approbation : proposition + échéancier + contrat (brouillon)
  const locale = (loan.user.locale as Locale) ?? "fr";
  const clientLines = [`${loan.user.firstName} ${loan.user.lastName}`, loan.user.email];
  await storeLoanDocument({
    loan,
    user: loan.user,
    type: "LOAN_PROPOSAL",
    status: "VALIDATED",
    locale,
    title: "Proposition indicative " + loan.reference,
    buffer: await amortizationPdf({ locale, reference: loan.reference, clientLines, result: quote, proposalMode: true })
  });
  const existingSchedule = await prisma.document.findFirst({
    where: { loanId, type: "AMORTIZATION_SCHEDULE" }
  });
  if (!existingSchedule) {
    await storeLoanDocument({
      loan,
      user: loan.user,
      type: "AMORTIZATION_SCHEDULE",
      status: "SENT",
      locale,
      title: "Tableau d'amortissement " + loan.reference,
      buffer: await amortizationPdf({ locale, reference: loan.reference, clientLines, result: quote })
    });
  }

  // Contrat en attente de signature
  await prisma.loanContract.upsert({
    where: { loanId },
    create: {
      loanId,
      contractNumber: reference("CT"),
      status: "PENDING_SIGNATURE"
    },
    update: { status: "PENDING_SIGNATURE" }
  });

  await notify({
    userId: loan.userId,
    type: "LOAN",
    title: "Votre demande est approuvée",
    body: `Bonne nouvelle : votre financement ${loan.reference} est approuvé. Signez votre contrat pour poursuivre.`,
    link: `/dashboard/loans/${loanId}`
  });
  await sendTemplatedEmail({
    to: loan.user.email,
    locale,
    key: "loanStatus",
    values: { name: loan.user.firstName, reference: loan.reference, status: "APPROVED" }
  });

  return updated;
}

export async function storeLoanDocument(params: {
  loan: LoanApplication;
  user: { id: string; firstName: string; lastName: string };
  type: DocumentType;
  status: "DRAFT" | "PENDING" | "CHANGES_REQUIRED" | "VALIDATED" | "SENT" | "ARCHIVED";
  locale: Locale;
  title: string;
  buffer: Buffer;
  uploadedBy?: string;
}) {
  const ref = reference("DOC");
  const fileName = `${ref}.pdf`;
  const storagePath = `documents/${params.user.id}/${fileName}`;
  const doc = await prisma.document.create({
    data: {
      reference: ref,
      userId: params.user.id,
      loanId: params.loan.id,
      type: params.type,
      status: params.status,
      title: params.title,
      language: params.locale,
      fileName,
      storagePath,
      mimeType: "application/pdf",
      sizeBytes: params.buffer.length,
      uploadedBy: params.uploadedBy ?? "SYSTEM"
    }
  });
  // Stockage : en environnement de test, les PDF sont conservés dans .pdf-store/
  const { writeDocumentFile } = await import("@/lib/storage");
  await writeDocumentFile(storagePath, params.buffer);
  return doc;
}

// -------------------------------------------------------------- signature

export async function signContract(user: User, loanId: string, typedName: string) {
  const loan = await prisma.loanApplication.findFirst({
    where: { id: loanId, userId: user.id },
    include: { contract: true }
  });
  if (!loan) throw new Error("errors.notFound");
  if (loan.status !== "APPROVED" && loan.status !== "PENDING_SIGNATURE") throw new Error("errors.forbidden");
  if (!loan.contract) throw new Error("errors.notFound");
  if (typedName.trim().toLowerCase() !== `${user.firstName} ${user.lastName}`.trim().toLowerCase()) {
    throw new Error("errors.nameMismatch");
  }

  const signedAt = new Date();
  await prisma.loanContract.update({
    where: { id: loan.contract.id },
    data: { status: "SIGNED", signedAt, signatureName: typedName.trim() }
  });

  // Échéancier + contrat signé (PDF) + frais éventuels
  const quote = computeQuote({
    amountCents: loan.amountCents,
    months: loan.months,
    annualRateBps: loan.annualRateBps,
    insuranceMonthlyCents: loan.insuranceMonthlyCents,
    startDate: signedAt
  });

  await prisma.loanSchedule.upsert({
    where: { loanId },
    create: {
      loanId,
      startDate: signedAt,
      firstPaymentDate: new Date(quote.schedule[0].dueDate),
      rows: quote.schedule as unknown as object,
      totalInterestCents: quote.totalInterestCents,
      totalRepayableCents: quote.totalRepayableCents
    },
    update: {
      startDate: signedAt,
      firstPaymentDate: new Date(quote.schedule[0].dueDate),
      rows: quote.schedule as unknown as object,
      totalInterestCents: quote.totalInterestCents,
      totalRepayableCents: quote.totalRepayableCents
    }
  });

  const locale = (user.locale as Locale) ?? "fr";
  const clientLines = [`${user.firstName} ${user.lastName}`, user.email];
  const contractBuffer = await contractPdf({
    locale,
    reference: loan.reference,
    contractNumber: loan.contract.contractNumber,
    clientLines,
    result: quote,
    feesCents: loan.applicationFeeCents,
    startDate: signedAt,
    issuedAt: signedAt
  });
  await storeLoanDocument({
    loan,
    user,
    type: "LOAN_CONTRACT",
    status: "VALIDATED",
    locale,
    title: "Contrat de prêt " + loan.contract.contractNumber,
    buffer: contractBuffer,
    uploadedBy: "USER"
  });

  const updated = await prisma.loanApplication.update({
    where: { id: loanId },
    data: { status: "READY_FOR_DISBURSEMENT" }
  });

  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "loan.contract_signed", entityType: "LoanApplication", entityId: loanId });
  await notify({
    userId: user.id,
    type: "LOAN",
    title: "Contrat signé",
    body: `Votre contrat ${loan.contract.contractNumber} est signé. Choisissez votre moyen de réception pour être décaissé.`,
    link: `/dashboard/loans/${loanId}`
  });
  return updated;
}

// -------------------------------------------------------------- décaissement

export async function requestDisbursement(user: User, loanId: string, methodId: string) {
  const loan = await prisma.loanApplication.findFirst({ where: { id: loanId, userId: user.id } });
  if (!loan) throw new Error("errors.notFound");
  if (loan.status !== "READY_FOR_DISBURSEMENT") throw new Error("errors.forbidden");
  if (user.kycLevel < 2) throw new Error("errors.kycRequired");

  const method = await prisma.paymentMethod.findFirst({ where: { id: methodId, userId: user.id } });
  if (!method || method.status !== "VERIFIED") throw new Error("errors.methodNotVerified");

  const existing = await prisma.disbursement.findFirst({
    where: { loanId, status: { in: ["PENDING", "VERIFICATION", "AUTHORIZED", "PROCESSING"] } }
  });
  if (existing) return existing;

  const disbursement = await prisma.disbursement.create({
    data: {
      reference: reference("DS"),
      loanId,
      userId: user.id,
      amountCents: loan.amountCents,
      methodId: method.id,
      destination: `${method.label} ${method.last4 ? "•••• " + method.last4 : ""}`.trim(),
      methodType: method.type,
      status: "PENDING"
    }
  });

  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "disbursement.requested", entityType: "Disbursement", entityId: disbursement.id });
  await notify({
    audience: "ADMIN",
    type: "DISBURSEMENT",
    title: "Nouvelle demande de décaissement",
    body: `${disbursement.reference} — ${loan.amountCents / 100} €`,
    link: `/admin/disbursements`
  });
  await notify({
    userId: user.id,
    type: "DISBURSEMENT",
    title: "Décaissement demandé",
    body: `Votre demande de décaissement ${disbursement.reference} est enregistrée et attend la validation d'un administrateur.`,
    link: `/dashboard/loans/${loanId}`
  });
  return disbursement;
}

export async function authorizeDisbursement(adminId: string, disbursementId: string) {
  const ds = await prisma.disbursement.findUnique({ where: { id: disbursementId } });
  if (!ds) throw new Error("errors.notFound");
  if (ds.status !== "PENDING" && ds.status !== "VERIFICATION") throw new Error("errors.forbidden");
  const updated = await prisma.disbursement.update({
    where: { id: disbursementId },
    data: { status: "AUTHORIZED", authorizedBy: adminId, authorizedAt: new Date() }
  });
  await audit({ actorType: "ADMIN", adminId, actorId: adminId, action: "disbursement.authorized", entityType: "Disbursement", entityId: disbursementId });
  return updated;
}

export async function executeDisbursement(adminId: string, disbursementId: string) {
  const ds = await prisma.disbursement.findUnique({ where: { id: disbursementId }, include: { loan: true } });
  if (!ds) throw new Error("errors.notFound");
  if (ds.status !== "AUTHORIZED") throw new Error("errors.forbidden");

  await prisma.disbursement.update({ where: { id: disbursementId }, data: { status: "PROCESSING", processedAt: new Date() } });
  const result = await createPayout({
    amountCents: ds.amountCents,
    destination: ds.destination ?? "",
    reference: ds.reference
  });

  if (!result.ok || result.data.status !== "SUCCEEDED") {
    await prisma.disbursement.update({
      where: { id: disbursementId },
      data: { status: "FAILED", failureReason: result.ok ? result.data.message ?? "PROVIDER_FAILED" : result.error }
    });
    await audit({ actorType: "ADMIN", adminId, actorId: adminId, action: "disbursement.failed", entityType: "Disbursement", entityId: disbursementId });
    return { ok: false as const };
  }

  await prisma.disbursement.update({
    where: { id: disbursementId },
    data: { status: "SUCCEEDED", providerRef: result.data.providerRef, completedAt: new Date() }
  });

  // Échéancier → échéances de remboursement
  const schedule = await prisma.loanSchedule.findUnique({ where: { loanId: ds.loanId } });
  if (schedule) {
    const rows = schedule.rows as unknown as ScheduleRow[];
    for (const row of rows) {
      await prisma.loanPayment.upsert({
        where: { scheduleId_number: { scheduleId: schedule.id, number: row.number } },
        create: {
          scheduleId: schedule.id,
          number: row.number,
          dueDate: new Date(row.dueDate),
          paymentCents: row.paymentCents,
          principalCents: row.principalCents,
          interestCents: row.interestCents,
          insuranceCents: row.insuranceCents,
          balanceCents: row.balanceCents,
          status: "PENDING"
        },
        update: {}
      });
    }
  }

  // Compte de réception du client : mouvement de crédit
  let account = await prisma.account.findFirst({ where: { userId: ds.userId, kind: "RECEIVING" } });
  if (!account) {
    account = await prisma.account.create({
      data: { userId: ds.userId, label: "Compte de réception", kind: "RECEIVING", isPrimary: true, balanceCents: 0 }
    });
  }
  await prisma.account.update({ where: { id: account.id }, data: { balanceCents: { increment: ds.amountCents } } });
  await prisma.ledgerEntry.create({
    data: {
      accountId: account.id,
      userId: ds.userId,
      type: "CREDIT",
      amountCents: ds.amountCents,
      label: `Décaissement ${ds.reference}`,
      reference: ds.reference,
      balanceAfterCents: account.balanceCents + ds.amountCents
    }
  });

  await prisma.loanApplication.update({
    where: { id: ds.loanId },
    data: { status: "IN_REPAYMENT" }
  });

  await audit({ actorType: "ADMIN", adminId, actorId: adminId, action: "disbursement.succeeded", entityType: "Disbursement", entityId: disbursementId, metadata: { providerRef: result.data.providerRef } });
  await notify({
    userId: ds.userId,
    type: "DISBURSEMENT",
    title: "Fonds versés",
    body: `Le décaissement ${ds.reference} a été exécuté avec succès. Votre échéancier de remboursement est disponible.`,
    link: `/dashboard/loans/${ds.loanId}`
  });
  return { ok: true as const, providerRef: result.data.providerRef };
}

// -------------------------------------------------------------- remboursements

export async function payInstalment(user: User, paymentId: string) {
  const payment = await prisma.loanPayment.findUnique({
    where: { id: paymentId },
    include: { method: true, schedule: { include: { loan: true } } }
  });
  if (!payment) throw new Error("errors.notFound");
  const loan = payment.schedule.loan;
  if (loan.userId !== user.id) throw new Error("errors.forbidden");
  if (payment.status === "SUCCEEDED") return { ok: true as const };

  const method = payment.method ?? (await prisma.paymentMethod.findFirst({ where: { userId: user.id, status: "VERIFIED", isPrimary: true } })) ?? (await prisma.paymentMethod.findFirst({ where: { userId: user.id, status: "VERIFIED" } }));
  if (!method) throw new Error("errors.methodNotVerified");

  await prisma.loanPayment.update({ where: { id: payment.id }, data: { status: "PROCESSING", attemptCount: { increment: 1 }, methodId: method.id } });
  const charge = await chargePayment({ amountCents: payment.paymentCents, methodToken: method.providerToken, reference: payment.id });

  if (!charge.ok || charge.data.status !== "SUCCEEDED") {
    const reason = charge.ok ? charge.data.failureReason ?? "PAYMENT_FAILED" : charge.error;
    await prisma.loanPayment.update({ where: { id: payment.id }, data: { status: "FAILED", failureReason: reason } });
    await notify({
      userId: user.id,
      type: "REPAYMENT",
      title: "Paiement échoué",
      body: `Le paiement de l'échéance ${payment.number} a échoué (${reason}). Vous pouvez réessayer ou choisir un autre moyen de paiement.`,
      link: `/dashboard/repayments`
    });
    await sendTemplatedEmail({
      to: user.email,
      locale: (user.locale as Locale) ?? "fr",
      key: "paymentFailed",
      values: { reference: loan.reference, number: payment.number, reason }
    });
    return { ok: false as const, reason };
  }

  await prisma.loanPayment.update({
    where: { id: payment.id },
    data: { status: "SUCCEEDED", paidAt: new Date(), providerRef: charge.data.providerRef }
  });

  // Mouvement au débit du compte de réception (traçabilité)
  const account = await prisma.account.findFirst({ where: { userId: user.id, kind: "RECEIVING" } });
  if (account) {
    const newBalance = account.balanceCents - payment.paymentCents;
    await prisma.account.update({ where: { id: account.id }, data: { balanceCents: newBalance } });
    await prisma.ledgerEntry.create({
      data: {
        accountId: account.id,
        userId: user.id,
        type: "DEBIT",
        amountCents: payment.paymentCents,
        label: `Échéance ${payment.number} — ${loan.reference}`,
        reference: charge.data.providerRef,
        balanceAfterCents: newBalance
      }
    });
  }

  const remaining = await prisma.loanPayment.count({
    where: { scheduleId: payment.scheduleId, status: { not: "SUCCEEDED" } }
  });
  await prisma.loanApplication.update({
    where: { id: loan.id },
    data: { status: remaining === 0 ? "REPAID" : "IN_REPAYMENT" }
  });

  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "repayment.paid", entityType: "LoanPayment", entityId: payment.id });
  await notify({
    userId: user.id,
    type: "REPAYMENT",
    title: "Paiement reçu",
    body: `L'échéance ${payment.number} de votre prêt ${loan.reference} a été réglée.`,
    link: `/dashboard/loans/${loan.id}`
  });
  return { ok: true as const };
}

/** Passe en OVERDUE les prêts ayant une échéance échue non réglée (à appeler par tâche planifiée). */
export async function refreshOverdueLoans() {
  const overdue = await prisma.loanPayment.findMany({
    where: { status: { in: ["PENDING", "FAILED"] }, dueDate: { lt: new Date() } },
    include: { schedule: true }
  });
  const loanIds = new Set(overdue.map((p) => p.schedule.loanId));
  for (const loanId of loanIds) {
    await prisma.loanApplication.updateMany({
      where: { id: loanId, status: "IN_REPAYMENT" },
      data: { status: "OVERDUE" }
    });
  }
  return loanIds.size;
}

// -------------------------------------------------------------- KYC

export async function submitKycDocument(user: User, type: "IDENTITY" | "ADDRESS" | "INCOME", fileName: string) {
  const levelMap = { IDENTITY: 2, ADDRESS: 3, INCOME: 4 } as const;
  const provider = await submitKycCheck({ userId: user.id, type, fileName });
  const verification = await prisma.kycVerification.create({
    data: {
      userId: user.id,
      type,
      level: levelMap[type],
      status: "PENDING",
      provider: "test",
      providerRef: provider.ok ? provider.data.providerRef : null
    }
  });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "kyc.submitted", entityType: "KycVerification", entityId: verification.id, metadata: { type } });
  await notify({
    audience: "ADMIN",
    type: "VERIFICATION",
    title: "Nouveau justificatif KYC",
    body: `${user.firstName} ${user.lastName} — ${type}`,
    link: `/admin/kyc`
  });
  return verification;
}

export async function reviewKyc(adminId: string, kycId: string, decision: "APPROVED" | "REJECTED", note?: string) {
  const kyc = await prisma.kycVerification.findUnique({ where: { id: kycId } });
  if (!kyc) throw new Error("errors.notFound");
  await prisma.kycVerification.update({
    where: { id: kycId },
    data: { status: decision, note: note ?? null, reviewerId: adminId, reviewedAt: new Date() }
  });
  if (decision === "APPROVED") {
    await prisma.user.update({ where: { id: kyc.userId }, data: { kycLevel: Math.max(kyc.level, 0) } });
    const approved = await prisma.kycVerification.findMany({ where: { userId: kyc.userId, status: "APPROVED" } });
    const maxLevel = Math.max(0, ...approved.map((k) => k.level));
    await prisma.user.update({ where: { id: kyc.userId }, data: { kycLevel: maxLevel } });
  }
  await audit({ actorType: "ADMIN", adminId, actorId: adminId, action: `kyc.${decision.toLowerCase()}`, entityType: "KycVerification", entityId: kycId, metadata: { note } });
  await notify({
    userId: kyc.userId,
    type: "VERIFICATION",
    title: decision === "APPROVED" ? "Justificatif validé" : "Justificatif refusé",
    body: decision === "APPROVED" ? "Votre document a été validé." : `Votre document a été refusé. ${note ?? ""}`,
    link: "/dashboard/security"
  });
  return kyc;
}
