import "server-only";
import { prisma } from "@/lib/db";
import { buildAmortization, type AmortizationResult } from "@/lib/finance";
import { amortizationPdf } from "@/lib/pdf";
import { insurancePdf, type InsuranceAnswers } from "@/lib/insurance-pdf";
import { writeDocumentFile } from "@/lib/storage";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { reference } from "@/lib/utils";
import type { LoanApplication, User } from "@prisma/client";
import type { Locale } from "@/lib/i18n.shared";

/**
 * Assurance de prêt — parcours automatisé par l'IA.
 *
 * 1. À la soumission de la demande de prêt : l'IA produit le tableau
 *    d'amortissement (moteur financier déterministe + PDF) et émet un
 *    questionnaire d'assurance que le client doit compléter.
 * 2. Quand le client a répondu : l'IA reprend ses réponses et rédige
 *    l'attestation d'assurance de prêt (PDF) rattachée au dossier.
 */

export const INSURANCE_FORM_REF_PREFIX = "AS";

export function quoteForLoan(loan: LoanApplication, startDate: Date = new Date()): AmortizationResult {
  return buildAmortization({
    principalCents: loan.amountCents,
    months: loan.months,
    annualRateBps: loan.annualRateBps,
    insuranceMonthlyCents: loan.insuranceMonthlyCents,
    startDate
  });
}

async function saveLoanPdf(params: {
  userId: string;
  loanId: string;
  type: "AMORTIZATION_SCHEDULE" | "LOAN_INSURANCE";
  status: "DRAFT" | "VALIDATED" | "SENT";
  locale: Locale;
  title: string;
  buffer: Buffer;
  uploadedBy: string;
}) {
  const ref = reference("DOC");
  const fileName = `${ref}.pdf`;
  const storagePath = `documents/${params.userId}/${fileName}`;
  await writeDocumentFile(storagePath, params.buffer);
  return prisma.document.create({
    data: {
      reference: ref,
      userId: params.userId,
      loanId: params.loanId,
      type: params.type,
      status: params.status,
      title: params.title,
      language: params.locale,
      fileName,
      storagePath,
      mimeType: "application/pdf",
      sizeBytes: params.buffer.length,
      uploadedBy: params.uploadedBy
    }
  });
}

export async function startInsuranceFlow(params: { loan: LoanApplication; user: User }) {
  const { loan, user } = params;
  const locale = (user.locale as Locale) ?? "fr";
  const startedAt = new Date();

  // 1) Tableau d'amortissement généré par l'IA (calcul déterministe + PDF)
  const quote = quoteForLoan(loan, startedAt);
  await prisma.loanSchedule.upsert({
    where: { loanId: loan.id },
    create: {
      loanId: loan.id,
      startDate: startedAt,
      firstPaymentDate: new Date(quote.schedule[0].dueDate),
      rows: quote.schedule as unknown as object,
      totalInterestCents: quote.totalInterestCents,
      totalRepayableCents: quote.totalRepayableCents
    },
    update: {
      startDate: startedAt,
      firstPaymentDate: new Date(quote.schedule[0].dueDate),
      rows: quote.schedule as unknown as object,
      totalInterestCents: quote.totalInterestCents,
      totalRepayableCents: quote.totalRepayableCents
    }
  });
  await prisma.loanApplication.update({
    where: { id: loan.id },
    data: {
      monthlyPaymentCents: quote.totalMonthlyPaymentCents,
      totalInterestCents: quote.totalInterestCents,
      totalRepayableCents: quote.totalRepayableCents,
      firstPaymentDate: new Date(quote.schedule[0].dueDate)
    }
  });

  const clientLines = [`${user.firstName} ${user.lastName}`, user.email];
  const scheduleBuffer = await amortizationPdf({
    locale,
    reference: loan.reference,
    clientLines,
    result: quote,
    issuedAt: startedAt
  });
  const existingSchedule = await prisma.document.findFirst({
    where: { loanId: loan.id, type: "AMORTIZATION_SCHEDULE" }
  });
  if (!existingSchedule) {
    await saveLoanPdf({
      userId: user.id,
      loanId: loan.id,
      type: "AMORTIZATION_SCHEDULE",
      status: "SENT",
      locale,
      title: `Tableau d'amortissement ${loan.reference}`,
      buffer: scheduleBuffer,
      uploadedBy: "AI"
    });
  }

  // 2) Questionnaire d'assurance à compléter par le client
  const form = await prisma.loanInsuranceForm.upsert({
    where: { loanId: loan.id },
    create: { reference: reference(INSURANCE_FORM_REF_PREFIX), loanId: loan.id, status: "PENDING" },
    update: {}
  });

  await audit({
    actorType: "SYSTEM",
    action: "ai.amortization_generated",
    entityType: "LoanApplication",
    entityId: loan.id,
    metadata: { rows: quote.schedule.length, insuranceForm: form.reference }
  });

  await notify({
    userId: user.id,
    type: "LOAN",
    title: "Votre échéancier est prêt",
    body: `Le tableau d'amortissement ${loan.reference} a été généré. Confirmez pour recevoir le formulaire d'assurance de prêt.`,
    link: `/dashboard/loans/${loan.id}`
  });

  return { form, quote };
}

/** Le client confirme depuis le pop-up qu'il souhaite remplir le formulaire d'assurance. */
export async function confirmInsuranceForm(user: User, loanId: string) {
  const loan = await prisma.loanApplication.findFirst({ where: { id: loanId, userId: user.id } });
  if (!loan) throw new Error("errors.notFound");
  if (loan.status === "REJECTED") throw new Error("errors.forbidden");

  const existing = await prisma.loanInsuranceForm.findUnique({ where: { loanId: loan.id } });
  if (!existing) throw new Error("errors.notFound");

  if (existing.status === "SUBMITTED") return existing;
  if (existing.status === "CONFIRMED") return existing;

  const form = await prisma.loanInsuranceForm.update({
    where: { loanId: loan.id },
    data: { status: "CONFIRMED", confirmedAt: new Date() }
  });

  await audit({
    actorType: "USER",
    userId: user.id,
    actorId: user.id,
    action: "insurance.form_confirmed",
    entityType: "LoanInsuranceForm",
    entityId: form.reference
  });

  // Le message contenant le formulaire n'est envoyé qu'après confirmation.
  await notify({
    userId: user.id,
    type: "DOCUMENT",
    title: "Formulaire d'assurance disponible",
    body: `Confirmation reçue. Complétez le formulaire d'assurance de votre prêt ${loan.reference} : l'IA rédigera ensuite votre attestation.`,
    link: `/dashboard/loans/${loan.id}/assurance`
  });

  return form;
}

export type InsuranceFieldKey = keyof InsuranceAnswers;

const REQUIRED_FIELDS: InsuranceFieldKey[] = [
  "birthDate",
  "birthPlace",
  "address",
  "city",
  "postalCode",
  "country",
  "phone",
  "occupation",
  "maritalStatus",
  "beneficiaryName",
  "beneficiaryRelation",
  "smoker",
  "riskySport"
];

const ALL_FIELDS: InsuranceFieldKey[] = [
  "birthDate",
  "birthPlace",
  "nationality",
  "phone",
  "email",
  "address",
  "city",
  "postalCode",
  "country",
  "occupation",
  "employer",
  "annualIncome",
  "maritalStatus",
  "beneficiaryName",
  "beneficiaryRelation",
  "smoker",
  "riskySport",
  "healthConditions",
  "existingInsurance",
  "consent"
];

export function parseInsuranceAnswers(input: Partial<Record<InsuranceFieldKey, unknown>>): InsuranceAnswers {
  const out = {} as InsuranceAnswers;
  for (const key of ALL_FIELDS) {
    const raw = input[key];
    out[key] = typeof raw === "string" ? raw.trim().slice(0, 500) : "";
  }
  return out;
}

export async function submitInsuranceForm(user: User, loanId: string, input: Partial<Record<InsuranceFieldKey, unknown>>) {
  const loan = await prisma.loanApplication.findFirst({ where: { id: loanId, userId: user.id } });
  if (!loan) throw new Error("errors.notFound");
  if (loan.status === "REJECTED") throw new Error("errors.forbidden");

  const existingForm = await prisma.loanInsuranceForm.findUnique({ where: { loanId: loan.id } });
  if (!existingForm) throw new Error("errors.notFound");
  if (existingForm.status === "PENDING" || !existingForm.confirmedAt) throw new Error("errors.insuranceNotConfirmed");

  const answers = parseInsuranceAnswers(input);
  for (const key of REQUIRED_FIELDS) {
    if (!answers[key]) throw new Error("errors.required");
  }
  if (answers.smoker !== "yes" && answers.smoker !== "no") throw new Error("errors.required");
  if (answers.riskySport !== "yes" && answers.riskySport !== "no") throw new Error("errors.required");
  if (answers.consent !== "yes") throw new Error("errors.required");

  const form = await prisma.loanInsuranceForm.upsert({
    where: { loanId: loan.id },
    create: { reference: reference(INSURANCE_FORM_REF_PREFIX), loanId: loan.id, status: "SUBMITTED", answers: answers as unknown as object, submittedAt: new Date() },
    update: { status: "SUBMITTED", answers: answers as unknown as object, submittedAt: new Date() }
  });

  const locale = (user.locale as Locale) ?? "fr";
  const issuedAt = new Date();
  const quote = quoteForLoan(loan, issuedAt);

  const buffer = await insurancePdf({
    locale,
    reference: form.reference,
    loanReference: loan.reference,
    clientLines: [`${user.firstName} ${user.lastName}`, user.email],
    insuredName: `${user.firstName} ${user.lastName}`,
    answers,
    principalCents: quote.principalCents,
    months: quote.months,
    premiumCents: loan.insuranceMonthlyCents,
    issuedAt
  });

  const doc = await saveLoanPdf({
    userId: user.id,
    loanId: loan.id,
    type: "LOAN_INSURANCE",
    status: "VALIDATED",
    locale,
    title: `Attestation d'assurance de prêt ${loan.reference}`,
    buffer,
    uploadedBy: "AI"
  });

  await prisma.loanInsuranceForm.update({ where: { loanId: loan.id }, data: { documentId: doc.id } });

  await audit({
    actorType: "USER",
    userId: user.id,
    actorId: user.id,
    action: "insurance.form_submitted",
    entityType: "LoanInsuranceForm",
    entityId: form.reference
  });
  await audit({
    actorType: "SYSTEM",
    action: "ai.loan_insurance_generated",
    entityType: "Document",
    entityId: doc.id,
    metadata: { loanId: loan.id, form: form.reference }
  });

  const { postLoanSystemMessage } = await import("@/lib/loans");
  await postLoanSystemMessage(
    loan,
    `Attestation d'assurance de prêt ${loan.reference} générée (formulaire ${form.reference}). ` +
      "Votre dossier est transmis à notre comité d'analyse. Étapes suivantes dans ce fil : approbation, signature du contrat, renvoi du contrat signé, règlement des frais de dossier puis décaissement."
  );

  await notify({
    userId: user.id,
    type: "DOCUMENT",
    title: "Attestation d'assurance disponible",
    body: `L'IA a rédigé votre attestation d'assurance de prêt ${loan.reference} à partir de vos réponses. Elle est disponible dans vos documents.`,
    link: `/dashboard/loans/${loan.id}`
  });
  await notify({
    audience: "ADMIN",
    type: "DOCUMENT",
    title: "Assurance de prêt générée",
    body: `${user.firstName} ${user.lastName} — ${loan.reference} : formulaire d'assurance complété, attestation générée par l'IA.`,
    link: `/admin/loans/${loan.id}`
  });

  return doc;
}
