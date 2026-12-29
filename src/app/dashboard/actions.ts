"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { destroySession, getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notify";
import { issueVirtualCard } from "@/lib/providers";
import { createLoanApplication, signContract, requestDisbursement, payInstalment, submitLoanApplication, submitKycDocument, uploadSignedContract, payLoanFee, depositToAccount } from "@/lib/loans";
import { confirmInsuranceForm, submitInsuranceForm } from "@/lib/insurance";
import { reference, last4Of } from "@/lib/utils";
import { writeDocumentFile } from "@/lib/storage";

export type State = { ok?: boolean; error?: string; message?: string };

function err(e: unknown): State {
  if (e instanceof Error) {
    const msg = e.message;
    if (msg.startsWith("errors.") || msg.startsWith("auth.")) return { error: msg };
    return { error: "errors.generic" };
  }
  return { error: "errors.generic" };
}

// ------------------------------------------------------------------ prêts

export async function createLoanAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  try {
    const amount = Number(formData.get("amount"));
    const months = Number(formData.get("months"));
    const purpose = String(formData.get("purpose") ?? "").trim();
    if (!Number.isFinite(amount) || amount <= 0) return { error: "errors.invalidAmount" };
    const loan = await createLoanApplication(user, {
      amountCents: Math.round(amount * 100),
      months: Math.round(months),
      purpose
    });
    revalidatePath("/dashboard/loans");
    redirect(`/dashboard/loans/${loan.id}`);
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("NEXT_REDIRECT")) throw e;
    return err(e);
  }
}

export async function submitLoanAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  try {
    await submitLoanApplication(user, String(formData.get("loanId")));
    revalidatePath("/dashboard/loans");
    return { ok: true, message: "dashboard.loanSubmitted" };
  } catch (e) {
    return err(e);
  }
}

export async function confirmInsuranceFormAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  try {
    const loanId = String(formData.get("loanId") ?? "");
    await confirmInsuranceForm(user, loanId);
    revalidatePath(`/dashboard/loans/${loanId}`);
    redirect(`/dashboard/loans/${loanId}/assurance`);
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("NEXT_REDIRECT")) throw e;
    return err(e);
  }
}

export async function submitInsuranceFormAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  try {
    const loanId = String(formData.get("loanId") ?? "");
    const keys = [
      "birthDate", "birthPlace", "nationality", "phone", "email", "address", "city", "postalCode", "country",
      "occupation", "employer", "annualIncome", "maritalStatus", "beneficiaryName", "beneficiaryRelation",
      "smoker", "riskySport", "healthConditions", "existingInsurance", "consent"
    ] as const;
    const input: Record<string, string> = {};
    for (const k of keys) input[k] = String(formData.get(k) ?? "");
    await submitInsuranceForm(user, loanId, input);
    revalidatePath(`/dashboard/loans/${loanId}`);
    revalidatePath("/dashboard/documents");
    redirect(`/dashboard/loans/${loanId}/assurance?submitted=1`);
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("NEXT_REDIRECT")) throw e;
    return err(e);
  }
}

export async function signContractAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  try {
    await signContract(user, String(formData.get("loanId")), String(formData.get("typedName") ?? ""));
    revalidatePath("/dashboard/loans");
    return { ok: true, message: "dashboard.signed" };
  } catch (e) {
    if (e instanceof Error && e.message === "errors.nameMismatch") return { error: "errors.nameMismatch" };
    return err(e);
  }
}

export async function uploadSignedContractAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const loanId = String(formData.get("loanId") ?? "");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "errors.required" };
  if (file.size > 8 * 1024 * 1024) return { error: "errors.fileTooLarge" };
  const allowed = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
  if (file.type && !allowed.includes(file.type)) return { error: "errors.fileType" };
  try {
    await uploadSignedContract(user, loanId, {
      name: file.name || "contrat-signe.pdf",
      mimeType: file.type || "application/pdf",
      sizeBytes: file.size,
      buffer: Buffer.from(await file.arrayBuffer())
    });
    revalidatePath(`/dashboard/loans/${loanId}`);
    revalidatePath("/dashboard/loans");
    return { ok: true, message: "dashboard.signedContractReceived" };
  } catch (e) {
    return err(e);
  }
}

export async function payLoanFeeAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const loanId = String(formData.get("loanId") ?? "");
  const feeId = String(formData.get("feeId") ?? "") || undefined;
  try {
    const result = await payLoanFee(user, loanId, feeId);
    revalidatePath(`/dashboard/loans/${loanId}`);
    revalidatePath("/dashboard/loans");
    revalidatePath("/dashboard/accounts");
    if (!result.ok) return { error: "dashboard.paymentFailed" };
    return { ok: true, message: "dashboard.feePaid" };
  } catch (e) {
    return err(e);
  }
}

export async function depositAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  try {
    const amount = Number(String(formData.get("amount") ?? "").replace(",", "."));
    if (!Number.isFinite(amount) || amount <= 0) return { error: "errors.invalidAmount" };
    const methodId = String(formData.get("methodId") ?? "");
    const result = await depositToAccount(user, Math.round(amount * 100), methodId);
    revalidatePath("/dashboard/accounts");
    revalidatePath("/dashboard");
    if (!result.ok) return { error: "dashboard.paymentFailed" };
    return { ok: true, message: "dashboard.depositDone" };
  } catch (e) {
    return err(e);
  }
}

export async function requestDisbursementAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  try {
    await requestDisbursement(user, String(formData.get("loanId")), String(formData.get("methodId")));
    revalidatePath("/dashboard/loans");
    return { ok: true, message: "dashboard.disbursementRequested" };
  } catch (e) {
    return err(e);
  }
}

export async function payInstalmentAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  try {
    const result = await payInstalment(user, String(formData.get("paymentId")));
    revalidatePath("/dashboard");
    if (!result.ok) return { error: "dashboard.paymentFailed" };
    return { ok: true, message: "dashboard.paymentDone" };
  } catch (e) {
    return err(e);
  }
}

// ------------------------------------------------------------------ moyens de paiement

export async function addPaymentMethodAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const type = String(formData.get("type") ?? "BANK_ACCOUNT") as "BANK_ACCOUNT" | "CARD" | "WALLET";
  const label = String(formData.get("label") ?? "").trim().slice(0, 80);
  const number = String(formData.get("number") ?? "").trim();
  const holder = String(formData.get("holder") ?? "").trim().slice(0, 80);
  if (!label || number.replace(/\s/g, "").length < 4) return { error: "errors.required" };

  const last4 = last4Of(number);
  // Tokenisation : le numéro complet n'est jamais stocké, seul un jeton de prestataire est conservé.
  const token = "tok_" + reference("M").toLowerCase().replace(/[^a-z0-9]/g, "") + last4;
  const existingCount = await prisma.paymentMethod.count({ where: { userId: user.id } });

  const method = await prisma.paymentMethod.create({
    data: {
      userId: user.id,
      type,
      label,
      provider: "test",
      providerToken: token,
      last4,
      holderName: holder || null,
      country: user.country,
      status: "PENDING_VERIFICATION",
      isPrimary: existingCount === 0
    }
  });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "payment_method.added", entityType: "PaymentMethod", entityId: method.id, metadata: { type, last4 } });
  revalidatePath("/dashboard/accounts");
  return { ok: true, message: "dashboard.methodAdded" };
}

export async function verifyPaymentMethodAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const id = String(formData.get("methodId"));
  const method = await prisma.paymentMethod.findFirst({ where: { id, userId: user.id } });
  if (!method) return { error: "errors.notFound" };
  await prisma.paymentMethod.update({ where: { id }, data: { status: "VERIFIED", verifiedAt: new Date() } });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "payment_method.verified", entityType: "PaymentMethod", entityId: id });
  revalidatePath("/dashboard/accounts");
  return { ok: true, message: "dashboard.methodVerified" };
}

export async function setPrimaryMethodAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const id = String(formData.get("methodId"));
  const method = await prisma.paymentMethod.findFirst({ where: { id, userId: user.id } });
  if (!method) return { error: "errors.notFound" };
  await prisma.paymentMethod.updateMany({ where: { userId: user.id }, data: { isPrimary: false } });
  await prisma.paymentMethod.update({ where: { id }, data: { isPrimary: true } });
  revalidatePath("/dashboard/accounts");
  return { ok: true, message: "common.saved" };
}

export async function deleteMethodAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const id = String(formData.get("methodId"));
  await prisma.paymentMethod.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/dashboard/accounts");
  return { ok: true, message: "common.saved" };
}

// ------------------------------------------------------------------ cartes

export async function requestCardAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const tier = String(formData.get("tier") ?? "FREE") === "PREMIUM" ? "PREMIUM" : "FREE";
  if (user.kycLevel < 2) return { error: "errors.kycRequired" };

  const issued = await issueVirtualCard({ tier, holderName: `${user.firstName} ${user.lastName}` });
  if (!issued.ok) return { error: "errors.generic" };

  const feeCents = tier === "PREMIUM" ? 5000 : 0;

  const card = await prisma.virtualCard.create({
    data: {
      userId: user.id,
      tier,
      status: "REQUESTED",
      label: tier === "PREMIUM" ? "Carte virtuelle Premium" : "Carte virtuelle Free",
      maskNumber: "•••• " + issued.data.last4,
      holderName: `${user.firstName} ${user.lastName}`,
      monthlyLimitCents: tier === "PREMIUM" ? 500000 : 50000,
      dailyLimitCents: tier === "PREMIUM" ? 100000 : 20000,
      feeCents,
      provider: "test",
      providerRef: issued.data.providerRef
    }
  });

  if (feeCents > 0) {
    const invoice = await prisma.invoice.create({
      data: {
        number: reference("INV"),
        userId: user.id,
        cardId: card.id,
        amountCents: feeCents,
        status: "ISSUED",
        dueDate: new Date(Date.now() + 14 * 24 * 3600 * 1000),
        notes: "Frais de création — Carte virtuelle Premium"
      }
    });
    await prisma.fee.create({
      data: {
        reference: reference("FEE"),
        userId: user.id,
        invoiceId: invoice.id,
        definitionKey: "CARD_PREMIUM",
        label: "Frais de création de carte Premium",
        amountCents: feeCents,
        status: "DUE",
        dueDate: invoice.dueDate,
        explanation: "Frais unique de création de la carte virtuelle Premium."
      }
    });
  }

  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "card.requested", entityType: "VirtualCard", entityId: card.id, metadata: { tier } });
  await notify({
    userId: user.id,
    type: "CARD",
    title: "Carte demandée",
    body: `Votre ${tier === "PREMIUM" ? "carte Premium" : "carte Free"} a été créée et attend son activation.`,
    link: "/dashboard/cards"
  });
  revalidatePath("/dashboard/cards");
  return { ok: true, message: "dashboard.cardRequested" };
}

export async function cardStatusAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const id = String(formData.get("cardId"));
  const action = String(formData.get("action"));
  const card = await prisma.virtualCard.findFirst({ where: { id, userId: user.id } });
  if (!card) return { error: "errors.notFound" };

  if (action === "activate") {
    if (card.status !== "REQUESTED") return { error: "errors.forbidden" };
    await prisma.virtualCard.update({ where: { id }, data: { status: "ACTIVE", activatedAt: new Date() } });
    await notify({ userId: user.id, type: "CARD", title: "Carte activée", body: "Votre carte virtuelle est active.", link: "/dashboard/cards" });
    revalidatePath("/dashboard/cards");
    return { ok: true, message: "dashboard.cardActivated" };
  }
  if (action === "block") {
    if (card.status !== "ACTIVE") return { error: "errors.forbidden" };
    await prisma.virtualCard.update({ where: { id }, data: { status: "BLOCKED", blockedAt: new Date() } });
    await notify({ userId: user.id, type: "CARD", title: "Carte bloquée", body: "Votre carte virtuelle est bloquée.", link: "/dashboard/cards" });
    revalidatePath("/dashboard/cards");
    return { ok: true, message: "dashboard.cardBlocked" };
  }
  if (action === "unblock") {
    if (card.status !== "BLOCKED") return { error: "errors.forbidden" };
    await prisma.virtualCard.update({ where: { id }, data: { status: "ACTIVE", blockedAt: null } });
    await notify({ userId: user.id, type: "CARD", title: "Carte débloquée", body: "Votre carte virtuelle est de nouveau active.", link: "/dashboard/cards" });
    revalidatePath("/dashboard/cards");
    return { ok: true, message: "dashboard.cardUnblocked" };
  }
  return { error: "errors.forbidden" };
}

export async function updateCardLimitsAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const id = String(formData.get("cardId"));
  const daily = Math.round(Number(formData.get("dailyLimit")) * 100);
  const monthly = Math.round(Number(formData.get("monthlyLimit")) * 100);
  const card = await prisma.virtualCard.findFirst({ where: { id, userId: user.id } });
  if (!card) return { error: "errors.notFound" };
  if (!Number.isFinite(daily) || !Number.isFinite(monthly) || daily <= 0 || monthly <= 0) return { error: "errors.invalidAmount" };
  const maxDaily = card.tier === "PREMIUM" ? 1000000 : 100000;
  const maxMonthly = card.tier === "PREMIUM" ? 5000000 : 500000;
  await prisma.virtualCard.update({
    where: { id },
    data: { dailyLimitCents: Math.min(daily, maxDaily), monthlyLimitCents: Math.min(monthly, maxMonthly) }
  });
  const online = formData.get("online") === "on";
  const contactless = formData.get("contactless") === "on";
  const international = formData.get("international") === "on";
  await prisma.virtualCard.update({ where: { id }, data: { onlineEnabled: online, contactlessEnabled: contactless, internationalEnabled: international } });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "card.limits_updated", entityType: "VirtualCard", entityId: id });
  revalidatePath("/dashboard/cards");
  return { ok: true, message: "common.saved" };
}

// ------------------------------------------------------------------ documents & KYC

export async function uploadDocumentAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const kind = String(formData.get("kind") ?? "IDENTITY");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "errors.required" };
  if (file.size > 8 * 1024 * 1024) return { error: "errors.fileTooLarge" };

  const buffer = Buffer.from(await file.arrayBuffer());
  const ref = reference("DOC");
  const ext = (file.name.split(".").pop() ?? "bin").toLowerCase().slice(0, 5);
  const storagePath = `uploads/${user.id}/${ref}.${ext}`;
  await writeDocumentFile(storagePath, buffer);

  await prisma.document.create({
    data: {
      reference: ref,
      userId: user.id,
      type: kind as "IDENTITY" | "PROOF_OF_ADDRESS" | "INCOME",
      status: "PENDING",
      title: file.name.slice(0, 120),
      language: user.locale,
      fileName: `${ref}.${ext}`,
      storagePath,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      uploadedBy: "USER"
    }
  });

  if (kind === "IDENTITY" || kind === "PROOF_OF_ADDRESS" || kind === "INCOME") {
    const map = { IDENTITY: "IDENTITY", PROOF_OF_ADDRESS: "ADDRESS", INCOME: "INCOME" } as const;
    await submitKycDocument(user, map[kind], file.name);
  }
  revalidatePath("/dashboard/documents");
  return { ok: true, message: "dashboard.kycUploaded" };
}

// ------------------------------------------------------------------ messagerie

export async function sendMessageAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const conversationId = String(formData.get("conversationId") ?? "");
  const body = String(formData.get("body") ?? "").trim().slice(0, 4000);
  if (!body) return { error: "errors.required" };

  const conversation = await prisma.conversation.findFirst({ where: { id: conversationId, userId: user.id } });
  if (!conversation) return { error: "errors.notFound" };

  await prisma.message.create({ data: { conversationId, senderType: "USER", senderUserId: user.id, body } });
  await prisma.conversation.update({ where: { id: conversationId }, data: { status: "OPEN", updatedAt: new Date() } });
  await notify({ audience: "ADMIN", type: "MESSAGE", title: "Nouveau message client", body: `${user.firstName} ${user.lastName} — ${conversation.subject}`, link: `/admin/messages/${conversationId}` });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "message.sent", entityType: "Conversation", entityId: conversationId });
  revalidatePath(`/dashboard/messages/${conversationId}`);
  return { ok: true, message: "common.saved" };
}

export async function startConversationAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const subject = String(formData.get("subject") ?? "").trim().slice(0, 140);
  const body = String(formData.get("body") ?? "").trim().slice(0, 4000);
  if (!subject || !body) return { error: "errors.required" };
  const conversation = await prisma.conversation.create({
    data: {
      reference: reference("CV"),
      userId: user.id,
      subject,
      messages: { create: { senderType: "USER", senderUserId: user.id, body } }
    }
  });
  await notify({ audience: "ADMIN", type: "MESSAGE", title: "Nouvelle conversation", body: `${user.firstName} ${user.lastName} — ${subject}`, link: `/admin/messages/${conversation.id}` });
  redirect(`/dashboard/messages/${conversation.id}`);
}

// ------------------------------------------------------------------ notifications / profil / sécurité

export async function markNotificationsReadAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  await prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/dashboard/notifications");
}

export async function updateProfileAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const firstName = String(formData.get("firstName") ?? "").trim().slice(0, 80);
  const lastName = String(formData.get("lastName") ?? "").trim().slice(0, 80);
  const phone = String(formData.get("phone") ?? "").trim().slice(0, 30);
  const occupation = String(formData.get("occupation") ?? "").trim().slice(0, 120);
  const employer = String(formData.get("employer") ?? "").trim().slice(0, 120);
  const income = Number(formData.get("annualIncome") ?? 0);
  if (!firstName || !lastName) return { error: "errors.required" };

  await prisma.user.update({ where: { id: user.id }, data: { firstName, lastName, phone: phone || null } });
  await prisma.userProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      occupation: occupation || null,
      employer: employer || null,
      annualIncomeCents: Number.isFinite(income) && income > 0 ? Math.round(income * 100) : null
    },
    update: {
      occupation: occupation || null,
      employer: employer || null,
      annualIncomeCents: Number.isFinite(income) && income > 0 ? Math.round(income * 100) : null
    }
  });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.profile_updated", entityType: "User", entityId: user.id });
  revalidatePath("/dashboard/profile");
  return { ok: true, message: "common.saved" };
}

export async function changePasswordAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  if (!(await verifyPassword(current, user.passwordHash))) return { error: "auth.invalidCredentials" };
  if (next.length < 8) return { error: "errors.passwordShort" };
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next) } });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.password_changed", entityType: "User", entityId: user.id });
  return { ok: true, message: "dashboard.passwordChanged" };
}

export async function revokeSessionAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const id = String(formData.get("sessionId"));
  await prisma.session.updateMany({ where: { id, userId: user.id }, data: { revokedAt: new Date() } });
  revalidatePath("/dashboard/security");
  return { ok: true, message: "dashboard.revoked" };
}

export async function updateLocaleThemeAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const locale = String(formData.get("locale") ?? user.locale);
  const theme = String(formData.get("theme") ?? user.theme);
  await prisma.user.update({ where: { id: user.id }, data: { locale, theme } });
  revalidatePath("/dashboard/settings");
  return { ok: true, message: "common.saved" };
}

// ------------------------------------------------------------------ tickets

export async function createTicketAction(_prev: State, formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const subject = String(formData.get("subject") ?? "").trim().slice(0, 140);
  const category = String(formData.get("category") ?? "GENERAL");
  const message = String(formData.get("message") ?? "").trim().slice(0, 4000);
  if (!subject || !message) return { error: "errors.required" };

  const ticket = await prisma.ticket.create({
    data: { reference: reference("TK"), userId: user.id, subject, category, status: "OPEN" }
  });
  await prisma.conversation.create({
    data: {
      reference: reference("CV"),
      userId: user.id,
      subject: `[Ticket ${ticket.reference}] ${subject}`,
      messages: { create: { senderType: "USER", senderUserId: user.id, body: message } }
    }
  });
  await notify({ audience: "ADMIN", type: "SUPPORT", title: "Nouveau ticket support", body: `${ticket.reference} — ${subject}`, link: "/admin/messages" });
  revalidatePath("/dashboard/messages");
  return { ok: true, message: "common.saved" };
}

// ------------------------------------------------------------------ RGPD

export async function requestAccountDeletionAction(_prev: State, _formData: FormData): Promise<State> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  try {
    const anonymous = `deleted-${user.id}@banco-united.invalid`;
    await prisma.$transaction([
      prisma.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: new Date() } }),
      prisma.userAddress.deleteMany({ where: { userId: user.id } }),
      prisma.userProfile.deleteMany({ where: { userId: user.id } }),
      prisma.paymentMethod.updateMany({ where: { userId: user.id }, data: { label: "Moyen supprimé", status: "DISABLED" } }),
      prisma.virtualCard.updateMany({ where: { userId: user.id }, data: { status: "BLOCKED", blockedAt: new Date(), holderName: "TITULAIRE SUPPRIMÉ" } }),
      prisma.user.update({
        where: { id: user.id },
        data: {
          email: anonymous,
          firstName: "Compte",
          lastName: "supprimé",
          phone: null,
          birthDate: null,
          passwordHash: "!deleted",
          twoFactorEnabled: false,
          twoFactorSecret: null,
          status: "CLOSED",
          marketingOptIn: false
        }
      })
    ]);
    await audit({ actorType: "USER", actorId: user.id, userId: user.id, action: "GDPR_DELETE_REQUEST", entityType: "User", entityId: user.id, metadata: { mode: "anonymisation" }, ip: null });
  } catch (e) {
    return err(e);
  }
  await destroySession();
  redirect("/login?deleted=1");
}
