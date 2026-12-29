"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import {
  addLoanFee,
  approveLoan,
  authorizeDisbursement,
  executeDisbursement,
  rejectLoan,
  requestDocuments,
  reviewKyc,
  saveLoanSettings,
  startReview,
  refreshOverdueLoans,
  waiveLoanFee
} from "@/lib/loans";
import { analyzePrompt, saveAnalysis, generateAiDocument, type AiDocType } from "@/lib/ai";

export type AdminState = { ok?: boolean; error?: string; message?: string; analysisId?: string };

function err(e: unknown): AdminState {
  if (e instanceof Error) {
    if (e.message.startsWith("errors.") || e.message.startsWith("auth.")) return { error: e.message };
    return { error: "errors.generic" };
  }
  return { error: "errors.generic" };
}

function denied(): AdminState {
  return { error: "admin.noAccess" };
}

// ------------------------------------------------------------------ prêts

export async function loanDecisionAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const loanId = String(formData.get("loanId"));
  const action = String(formData.get("action"));
  const note = String(formData.get("note") ?? "").trim().slice(0, 2000);

  try {
    if (action === "start_review") {
      if (!can(admin, "loans.review")) return denied();
      await startReview(admin.id, loanId);
    } else if (action === "request_docs") {
      if (!can(admin, "loans.review")) return denied();
      await requestDocuments(admin.id, loanId, note);
    } else if (action === "approve") {
      if (!can(admin, "loans.decide")) return denied();
      await approveLoan(admin.id, loanId, note);
    } else if (action === "reject") {
      if (!can(admin, "loans.decide")) return denied();
      await rejectLoan(admin.id, loanId, note);
    } else {
      return { error: "errors.forbidden" };
    }
    revalidatePath(`/admin/loans/${loanId}`);
    revalidatePath("/admin/loans");
    return { ok: true, message: "common.saved" };
  } catch (e) {
    return err(e);
  }
}

// ------------------------------------------------------------------ décaissements

export async function disbursementAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = String(formData.get("disbursementId"));
  const action = String(formData.get("action"));
  try {
    if (action === "authorize") {
      if (!can(admin, "disbursements.authorize")) return denied();
      await authorizeDisbursement(admin.id, id);
    } else if (action === "execute") {
      if (!can(admin, "disbursements.execute")) return denied();
      const res = await executeDisbursement(admin.id, id);
      if (!res.ok) {
        revalidatePath("/admin/disbursements");
        return { error: "errors.generic" };
      }
    } else if (action === "mark_failed") {
      if (!can(admin, "disbursements.execute")) return denied();
      await prisma.disbursement.update({ where: { id }, data: { status: "FAILED", failureReason: "ADMIN_MANUAL" } });
      await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: "disbursement.failed_manual", entityType: "Disbursement", entityId: id });
    } else {
      return { error: "errors.forbidden" };
    }
    revalidatePath("/admin/disbursements");
    revalidatePath("/admin");
    return { ok: true, message: "common.saved" };
  } catch (e) {
    return err(e);
  }
}

// ------------------------------------------------------------------ KYC

export async function kycDecisionAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!can(admin, "kyc.review")) return denied();
  const kycId = String(formData.get("kycId"));
  const decision = String(formData.get("decision")) === "APPROVED" ? "APPROVED" : "REJECTED";
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  try {
    await reviewKyc(admin.id, kycId, decision, note);
    revalidatePath("/admin/kyc");
    return { ok: true, message: "common.saved" };
  } catch (e) {
    return err(e);
  }
}

// ------------------------------------------------------------------ paramètres

export async function settingsAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!can(admin, "settings.manage")) return denied();
  try {
    const settings = await saveLoanSettings({}, admin.id);

    // Frais configurables
    const feeKeys = ["APPLICATION_FEE", "ADMIN_FEE", "SERVICE_FEE", "CARD_PREMIUM", "TRANSACTION_FEE"];
    for (const key of feeKeys) {
      const raw = formData.get(`fee_${key}`);
      if (raw === null) continue;
      const cents = Math.round(Number(raw) * 100);
      if (!Number.isFinite(cents) || cents < 0) continue;
      await prisma.feeDefinition.updateMany({ where: { key }, data: { amountCents: cents, percentageBps: 0 } });
    }
    await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: "settings.updated", entityType: "SystemSetting", entityId: "loan.settings", metadata: { annualRateBps: settings.annualRateBps } });
    revalidatePath("/admin/settings");
    return { ok: true, message: "admin.settingsSaved" };
  } catch (e) {
    return err(e);
  }
}

export async function refreshOverdueAction(): Promise<void> {
  const admin = await requireAdmin();
  if (!can(admin, "repayments.manage")) return;
  const count = await refreshOverdueLoans();
  await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: "repayments.overdue_refresh", entityType: "LoanApplication", metadata: { loans: count } });
  revalidatePath("/admin/repayments");
}

// ------------------------------------------------------------------ IA

export async function aiAnalyzeAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!can(admin, "ai.use")) return denied();
  const prompt = String(formData.get("prompt") ?? "").trim().slice(0, 4000);
  if (!prompt) return { error: "errors.required" };
  try {
    const result = await analyzePrompt(prompt);
    const record = await saveAnalysis(admin.id, prompt, result);
    await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: "ai.analyzed", entityType: "AiAnalysis", entityId: record.id, metadata: { intent: result.intent } });
    revalidatePath("/admin/ai");
    redirect(`/admin/ai?a=${record.id}`);
  } catch (e) {
    if (e instanceof Error && e.message.includes("NEXT_REDIRECT")) throw e;
    return err(e);
  }
}

export async function aiGenerateAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!can(admin, "ai.use")) return denied();
  const analysisId = String(formData.get("analysisId"));
  const type = String(formData.get("type")) as AiDocType;
  const language = String(formData.get("language") ?? "fr") as "fr" | "en" | "es" | "de";
  try {
    await generateAiDocument({ analysisId, adminId: admin.id, type, language });
    await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: "ai.document_generated", entityType: "AiAnalysis", entityId: analysisId, metadata: { type, language } });
    revalidatePath("/admin/ai");
    return { ok: true, message: "common.saved" };
  } catch (e) {
    return err(e);
  }
}

export async function aiDocStatusAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = String(formData.get("docId"));
  const status = String(formData.get("status"));
  if (status === "VALIDATED") {
    if (!can(admin, "documents.manage")) return denied();
  }
  const allowed = ["DRAFT", "PENDING", "CHANGES_REQUIRED", "VALIDATED", "SENT", "ARCHIVED"];
  if (!allowed.includes(status)) return { error: "errors.forbidden" };
  await prisma.aiGeneratedDocument.update({
    where: { id },
    data: {
      status: status as "DRAFT" | "PENDING" | "CHANGES_REQUIRED" | "VALIDATED" | "SENT" | "ARCHIVED",
      validatedBy: status === "VALIDATED" ? admin.id : undefined,
      validatedAt: status === "VALIDATED" ? new Date() : undefined,
      sentAt: status === "SENT" ? new Date() : undefined
    }
  });
  await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: `ai.document_${status.toLowerCase()}`, entityType: "AiGeneratedDocument", entityId: id });
  revalidatePath("/admin/ai");
  return { ok: true, message: "common.saved" };
}

// ------------------------------------------------------------------ messagerie

export async function adminReplyAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!can(admin, "messages.reply")) return denied();
  const conversationId = String(formData.get("conversationId"));
  const body = String(formData.get("body") ?? "").trim().slice(0, 4000);
  if (!body) return { error: "errors.required" };
  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId }, include: { user: true } });
  if (!conversation) return { error: "errors.notFound" };

  await prisma.message.create({ data: { conversationId, senderType: "ADMIN", senderAdminId: admin.id, body } });
  await prisma.conversation.update({ where: { id: conversationId }, data: { status: "PENDING", updatedAt: new Date() } });
  await notify({
    userId: conversation.userId,
    type: "MESSAGE",
    title: "Nouveau message de BANCO UNITED",
    body: conversation.subject,
    link: `/dashboard/messages/${conversationId}`
  });
  await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: "message.replied", entityType: "Conversation", entityId: conversationId });
  revalidatePath(`/admin/messages/${conversationId}`);
  return { ok: true, message: "common.saved" };
}

// ------------------------------------------------------------------ cartes

export async function adminCardAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!can(admin, "cards.manage")) return denied();
  const id = String(formData.get("cardId"));
  const action = String(formData.get("action"));
  const card = await prisma.virtualCard.findUnique({ where: { id } });
  if (!card) return { error: "errors.notFound" };
  if (action === "block") await prisma.virtualCard.update({ where: { id }, data: { status: "BLOCKED", blockedAt: new Date() } });
  else if (action === "unblock") await prisma.virtualCard.update({ where: { id }, data: { status: "ACTIVE", blockedAt: null } });
  else return { error: "errors.forbidden" };
  await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: `card.${action}`, entityType: "VirtualCard", entityId: id });
  revalidatePath("/admin/cards");
  return { ok: true, message: "common.saved" };
}

// ------------------------------------------------------------------ frais / factures

export async function markInvoicePaidAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!can(admin, "fees.manage")) return denied();
  const id = String(formData.get("invoiceId"));
  const invoice = await prisma.invoice.findUnique({ where: { id }, include: { fees: true } });
  if (!invoice) return { error: "errors.notFound" };
  await prisma.invoice.update({ where: { id }, data: { status: "PAID", paidAt: new Date() } });
  await prisma.fee.updateMany({ where: { invoiceId: id }, data: { status: "PAID", paidAt: new Date() } });
  await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: "invoice.paid", entityType: "Invoice", entityId: id });
  revalidatePath("/admin/fees");
  return { ok: true, message: "common.saved" };
}

// ------------------------------------------------------------------ documents (validation)

export async function documentStatusAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!can(admin, "documents.manage")) return denied();
  const id = String(formData.get("documentId"));
  const status = String(formData.get("status"));
  const allowed = ["DRAFT", "PENDING", "CHANGES_REQUIRED", "VALIDATED", "SENT", "ARCHIVED"];
  if (!allowed.includes(status)) return { error: "errors.forbidden" };
  const doc = await prisma.document.update({
    where: { id },
    data: { status: status as "DRAFT" | "PENDING" | "CHANGES_REQUIRED" | "VALIDATED" | "SENT" | "ARCHIVED" }
  });
  await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: `document.${status.toLowerCase()}`, entityType: "Document", entityId: id });
  if (status === "SENT") {
    await notify({ userId: doc.userId, type: "DOCUMENT", title: "Nouveau document disponible", body: doc.title, link: "/dashboard/documents" });
  }
  revalidatePath("/admin/documents");
  return { ok: true, message: "common.saved" };
}

// ------------------------------------------------------------------ frais du dossier

export async function loanFeeAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  if (!can(admin, "fees.manage")) return denied();
  const loanId = String(formData.get("loanId") ?? "");
  const action = String(formData.get("action") ?? "add");
  try {
    if (action === "waive") {
      const feeId = String(formData.get("feeId") ?? "");
      await waiveLoanFee(admin.id, feeId);
      revalidatePath(`/admin/loans/${loanId}`);
      revalidatePath("/admin/fees");
      return { ok: true, message: "admin.feeWaived" };
    }
    const label = String(formData.get("label") ?? "").trim();
    const amount = Number(String(formData.get("amount") ?? "").replace(",", "."));
    if (!label) return { error: "errors.required" };
    if (!Number.isFinite(amount) || amount <= 0) return { error: "errors.invalidAmount" };
    const explanation = String(formData.get("explanation") ?? "").trim();
    await addLoanFee(admin.id, loanId, { label, amountCents: Math.round(amount * 100), explanation });
    revalidatePath(`/admin/loans/${loanId}`);
    revalidatePath("/admin/fees");
    return { ok: true, message: "admin.feeAdded" };
  } catch (e) {
    return err(e);
  }
}
