import "server-only";
import { prisma } from "@/lib/db";
import { buildAmortization, type AmortizationResult } from "@/lib/finance";
import { getLoanSettings } from "@/lib/loans";
import { reference } from "@/lib/utils";
import { amortizationPdf } from "@/lib/pdf";
import { renderPdf, type PdfBlock } from "@/lib/pdf";
import { writeDocumentFile } from "@/lib/storage";
import type { DocumentType } from "@prisma/client";
import type { Locale } from "@/lib/i18n.shared";

/**
 * BANCO UNITED AI — assistant d'analyse et de préparation documentaire.
 *
 * Principes :
 *  - L'IA n'invente aucun chiffre : tous les montants proviennent du moteur
 *    financier déterministe (src/lib/finance.ts).
 *  - L'IA n'approuve jamais un crédit, ne fixe pas les frais et n'envoie pas
 *    de document engageant : chaque document doit être validé par un humain.
 *  - L'extraction des paramètres est déterministe (aucune dépendance externe
 *    requise). Un fournisseur LLM peut être branché via AI_PROVIDER / AI_API_KEY.
 */

export type ParsedParams = {
  amountCents: number | null;
  months: number | null;
  annualRateBps: number | null;
  insuranceMonthlyCents: number | null;
  clientName: string | null;
  language: Locale;
};

const NUM = "([0-9][0-9\\s.,]*?)";

function toNumber(raw: string): number {
  return Number(raw.replace(/[\s]/g, "").replace(",", ".").replace(/\.(?=\d{3}\b)/g, ""));
}

export function parseParameters(prompt: string): ParsedParams {
  const text = prompt.toLowerCase();

  let amountCents: number | null = null;
  const amountMatch = prompt.match(new RegExp(`${NUM}\\s?(k|€|eur|euros?)`, "i"));
  if (amountMatch) {
    let value = toNumber(amountMatch[1]);
    if (/"k"/i.test(amountMatch[2] ?? "") || amountMatch[2]?.toLowerCase() === "k") value *= 1000;
    if (value > 0) amountCents = Math.round(value * 100);
  }

  let months: number | null = null;
  const monthsMatch = text.match(/(\d{1,3})\s*(mois|months|meses|monate|m\b)/);
  if (monthsMatch) months = Number(monthsMatch[1]);
  const yearsMatch = text.match(/(\d{1,2})\s*(ans|an|years?|años|jahre?)/);
  if (!months && yearsMatch) months = Number(yearsMatch[1]) * 12;

  let annualRateBps: number | null = null;
  const rateMatch = prompt.match(/(\d+(?:[.,]\d+)?)\s?%/);
  if (rateMatch) annualRateBps = Math.round(Number(rateMatch[1].replace(",", ".")) * 100);

  let insuranceMonthlyCents: number | null = null;
  const insMatch = prompt.match(/assurance[^0-9]{0,20}(\d+(?:[.,]\d+)?)\s?(€|eur)/i);
  if (insMatch) insuranceMonthlyCents = Math.round(Number(insMatch[1].replace(",", ".")) * 100);

  let clientName: string | null = null;
  const clientMatch = prompt.match(/(?:client|cliente|m\.|mme|mr|mrs)\s*:?\s+([A-ZÉÀÂÎÔÛ][\p{L}'-]+(?:\s+[A-ZÉÀÂÎÔÛ][\p{L}'-]+)?)/u);
  if (clientMatch) clientName = clientMatch[1];

  const language: Locale = /\b(months?|loan|proposal)\b/i.test(prompt)
    ? "en"
    : /\b(préstamo|meses|propuesta)\b/i.test(prompt)
      ? "es"
      : /\b(darlehen|monate|vorschlag)\b/i.test(prompt)
        ? "de"
        : "fr";

  return { amountCents, months, annualRateBps, insuranceMonthlyCents, clientName, language };
}

export type AnalysisResult = {
  reference: string;
  intent: "SIMULATION" | "PROPOSAL" | "CONTRACT_DRAFT" | "UNKNOWN";
  parameters: ParsedParams;
  missingInfo: string[];
  quote: {
    principalCents: number;
    months: number;
    annualRateBps: number;
    monthlyPaymentCents: number;
    totalInterestCents: number;
    totalRepayableCents: number;
    effectiveAnnualRatePct: number | null;
  } | null;
  rows: { number: number; dueDate: string; paymentCents: number; interestCents: number; principalCents: number; balanceCents: number }[];
  notes: string[];
};

export async function analyzePrompt(prompt: string): Promise<AnalysisResult> {
  const settings = await getLoanSettings();
  const p = parseParameters(prompt);

  const intent: AnalysisResult["intent"] = /contrat|contract|vertrag/i.test(prompt)
    ? "CONTRACT_DRAFT"
    : /proposition|proposal|propuesta|vorschlag|offre/i.test(prompt)
      ? "PROPOSAL"
      : /simul|échéancier|amorti|schedule/i.test(prompt)
        ? "SIMULATION"
        : "UNKNOWN";

  const missingInfo: string[] = [];
  if (!p.amountCents) missingInfo.push("Montant du financement");
  if (!p.months) missingInfo.push("Durée en mois");
  const rate = settings.annualRateBps;
  const notes: string[] = [];
  if (p.annualRateBps && p.annualRateBps !== rate) {
    notes.push(`Le taux est fixé à ${(rate / 100).toFixed(2)} % par la plateforme ; le taux indiqué (${(p.annualRateBps / 100).toFixed(2)} %) n'est pas appliqué.`);
  }

  let quote: AnalysisResult["quote"] = null;
  let rows: AnalysisResult["rows"] = [];

  if (p.amountCents && p.months) {
    if (rate < settings.minRateBps || rate > settings.maxRateBps) {
      return {
        reference: reference("AI"),
        intent,
        parameters: { ...p, annualRateBps: rate },
        missingInfo: ["Taux hors limites réglementaires configurées"],
        quote: null,
        rows,
        notes: [`Le taux ${(rate / 100).toFixed(2)} % est hors de la plage autorisée (${(settings.minRateBps / 100).toFixed(2)} % – ${(settings.maxRateBps / 100).toFixed(2)} %).`]
      };
    }
    if (p.amountCents < settings.minAmountCents || p.amountCents > settings.maxAmountCents) {
      notes.push("Montant hors des bornes configurées : la demande doit être revue.");
    }
    const res = buildAmortization({
      principalCents: p.amountCents,
      months: p.months,
      annualRateBps: rate,
      insuranceMonthlyCents: p.insuranceMonthlyCents ?? 0,
      startDate: new Date()
    });
    quote = {
      principalCents: res.principalCents,
      months: res.months,
      annualRateBps: res.annualRateBps,
      monthlyPaymentCents: res.totalMonthlyPaymentCents,
      totalInterestCents: res.totalInterestCents,
      totalRepayableCents: res.totalRepayableCents,
      effectiveAnnualRatePct: res.effectiveAnnualRatePct
    };
    rows = res.schedule.map((r) => ({
      number: r.number,
      dueDate: r.dueDate,
      paymentCents: r.paymentCents,
      interestCents: r.interestCents,
      principalCents: r.principalCents,
      balanceCents: r.balanceCents
    }));
  }

  return { reference: reference("AI"), intent, parameters: { ...p, annualRateBps: rate }, missingInfo, quote, rows, notes };
}

export async function saveAnalysis(adminId: string, prompt: string, result: AnalysisResult) {
  const record = await prisma.aiAnalysis.create({
    data: {
      reference: result.reference,
      adminId,
      prompt,
      intent: result.intent,
      parameters: result.parameters as unknown as object,
      result: {
        quote: result.quote,
        notes: result.notes,
        rowCount: result.rows.length,
        missingInfo: result.missingInfo
      } as object,
      missingInfo: result.missingInfo,
      status: "COMPLETED"
    }
  });
  return record;
}

export type AiDocType =
  | "LOAN_PROPOSAL"
  | "AMORTIZATION_SCHEDULE"
  | "FEE_DETAIL"
  | "REQUIREMENT_LIST"
  | "APPLICATION_SUMMARY"
  | "LOAN_CONTRACT";

export const AI_DOC_LABELS: Record<AiDocType, string> = {
  LOAN_PROPOSAL: "Proposition indicative",
  AMORTIZATION_SCHEDULE: "Tableau d'amortissement",
  FEE_DETAIL: "Détail des frais",
  REQUIREMENT_LIST: "Liste des justificatifs",
  APPLICATION_SUMMARY: "Récapitulatif de demande",
  LOAN_CONTRACT: "Projet de contrat"
};

/** Génère un document (PDF) à partir d'une analyse. Toujours au statut DRAFT. */
export async function generateAiDocument(params: {
  analysisId: string;
  adminId: string;
  type: AiDocType;
  language?: Locale;
}) {
  const analysis = await prisma.aiAnalysis.findUnique({ where: { id: params.analysisId } });
  if (!analysis) throw new Error("errors.notFound");
  const params_ = analysis.parameters as unknown as ParsedParams;
  const settings = await getLoanSettings();
  const language: Locale = params.language ?? params_.language ?? "fr";

  if (!params_.amountCents || !params_.months) throw new Error("errors.aiMissingInfo");
  const rate = settings.annualRateBps;
  const res: AmortizationResult = buildAmortization({
    principalCents: params_.amountCents,
    months: params_.months,
    annualRateBps: rate,
    insuranceMonthlyCents: params_.insuranceMonthlyCents ?? 0,
    startDate: new Date()
  });

  const clientLines = params_.clientName ? [params_.clientName] : [];
  let buffer: Buffer;
  const feeDef = await prisma.feeDefinition.findFirst({ where: { key: "APPLICATION_FEE" } });
  const feeCents = feeDef?.amountCents ?? 0;

  if (params.type === "LOAN_PROPOSAL") {
    buffer = await amortizationPdf({
      locale: language,
      reference: analysis.reference,
      clientLines,
      result: res,
      feesCents: feeCents,
      proposalMode: true
    });
  } else if (params.type === "AMORTIZATION_SCHEDULE" || params.type === "APPLICATION_SUMMARY") {
    buffer = await amortizationPdf({ locale: language, reference: analysis.reference, clientLines, result: res, feesCents: feeCents });
  } else if (params.type === "FEE_DETAIL") {
    const blocks: PdfBlock[] = [
      {
        kind: "table",
        table: {
          columns: [
            { label: "Frais", width: 300 },
            { label: "Montant", width: 120, align: "right" }
          ],
          rows: [
            ["Frais de dossier", `${(feeCents / 100).toFixed(2)} EUR`],
            ["Frais administratifs", "0,00 EUR"],
            ["Frais de service", "0,00 EUR"]
          ],
          totalsRow: ["Total des frais", `${(feeCents / 100).toFixed(2)} EUR`]
        }
      },
      { kind: "note", text: "Aucun frais caché ne peut conditionner la libération d'un prêt approuvé." }
    ];
    buffer = await renderPdf({
      locale: language,
      title: "Détail des frais",
      reference: analysis.reference,
      issuedAt: new Date(),
      clientLines,
      blocks
    });
  } else if (params.type === "REQUIREMENT_LIST") {
    const blocks: PdfBlock[] = [
      {
        kind: "table",
        table: {
          columns: [
            { label: "Justificatif", width: 300 },
            { label: "Statut", width: 120, align: "right" }
          ],
          rows: [
            ["Pièce d'identité en cours de validité", "À fournir"],
            ["Justificatif de domicile de moins de 3 mois", "À fournir"],
            ["Justificatif de revenus (3 derniers bulletins)", "À fournir"],
            ["Relevé bancaire (3 derniers mois)", "À fournir"],
            ["Contrat de travail ou attestation d'activité", "Si applicable"]
          ]
        }
      }
    ];
    buffer = await renderPdf({
      locale: language,
      title: "Liste des justificatifs",
      reference: analysis.reference,
      issuedAt: new Date(),
      clientLines,
      blocks
    });
  } else {
    buffer = await amortizationPdf({
      locale: language,
      reference: analysis.reference,
      clientLines,
      result: res,
      feesCents: feeCents,
      proposalMode: true
    });
  }

  const docType = params.type as unknown as DocumentType;
  const pdfRef = reference("AI");
  const fileName = `${pdfRef}.pdf`;
  const storagePath = `ai/${fileName}`;
  await writeDocumentFile(storagePath, buffer);

  const generated = await prisma.aiGeneratedDocument.create({
    data: {
      analysisId: analysis.id,
      type: docType,
      status: "DRAFT",
      language,
      title: `${AI_DOC_LABELS[params.type]} — ${analysis.reference}`,
      payload: {
        amountCents: res.principalCents,
        months: res.months,
        annualRateBps: res.annualRateBps,
        monthlyPaymentCents: res.totalMonthlyPaymentCents,
        totalInterestCents: res.totalInterestCents,
        totalRepayableCents: res.totalRepayableCents,
        fileName,
        storagePath,
        sizeBytes: buffer.length,
        clientName: params_.clientName
      } as object
    }
  });
  return generated;
}
