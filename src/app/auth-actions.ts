"use server";

import { headers, cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  createSession,
  destroySession,
  getCurrentUser,
  hashPassword,
  randomNumericCode,
  sha256,
  verifyPassword,
  verifyTotp,
  encryptSecret,
  decryptSecret,
  generateTotpSecret
} from "@/lib/auth";
import { audit } from "@/lib/audit";
import { notify, queueEmail, sendTemplatedEmail } from "@/lib/notify";
import type { Locale } from "@/lib/i18n";

export type ActionState = { ok?: boolean; error?: string; message?: string; code?: string; secret?: string };

const emailSchema = z.string().email();

async function meta() {
  const h = await headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
    userAgent: h.get("user-agent") ?? null
  };
}

// ------------------------------------------------------------------ inscription

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const country = String(formData.get("country") ?? "").trim();
  const birthDateRaw = String(formData.get("birthDate") ?? "").trim();
  const street = String(formData.get("address") ?? "").trim();
  const city = String(formData.get("city") ?? "").trim();
  const postalCode = String(formData.get("postalCode") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  const accept = formData.get("accept");

  if (!firstName || !lastName || !email || !phone || !country || !street || !city || !postalCode) {
    return { error: "errors.required" };
  }
  if (!emailSchema.safeParse(email).success) return { error: "errors.invalidEmail" };
  if (password.length < 8) return { error: "errors.passwordShort" };
  if (password !== confirm) return { error: "errors.passwordMismatch" };
  if (!accept) return { error: "errors.required" };

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "errors.emailExists" };

  if (birthDateRaw && new Date(birthDateRaw).getTime() > Date.now() - 18 * 365 * 24 * 3600 * 1000) {
    return { error: "errors.adultOnly" };
  }

  const locale = (await cookies()).get("bu_lang")?.value ?? "fr";
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      firstName,
      lastName,
      phone,
      country,
      birthDate: birthDateRaw ? new Date(birthDateRaw) : null,
      locale,
      addresses: { create: { street, city, postalCode, country, isPrimary: true } }
    }
  });

  // Code de vérification email (affiché dans l'environnement de test)
  const code = randomNumericCode(6);
  await prisma.verificationToken.create({
    data: { userId: user.id, type: "EMAIL", tokenHash: sha256(code), expiresAt: new Date(Date.now() + 15 * 60 * 1000) }
  });

  await sendTemplatedEmail({ to: email, locale: locale as Locale, key: "welcome", values: { name: firstName } });
  await sendTemplatedEmail({ to: email, locale: locale as Locale, key: "verify", values: { code } });

  const { ip, userAgent } = await meta();
  await createSession({ userId: user.id, ip, userAgent, deviceName: (userAgent ?? "").slice(0, 60) });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.registered", entityType: "User", entityId: user.id, ip });
  await notify({
    userId: user.id,
    type: "ACCOUNT",
    title: "Bienvenue chez BANCO UNITED",
    body: "Votre compte est créé. Vérifiez votre email pour activer toutes les fonctionnalités.",
    link: "/verify-email"
  });

  redirect("/verify-email");
}

// ------------------------------------------------------------------ connexion

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "errors.required" };

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { error: "auth.invalidCredentials" };
  if (user.status !== "ACTIVE") return { error: "auth.accountLocked" };

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.login_failed", entityType: "User", entityId: user.id });
    return { error: "auth.invalidCredentials" };
  }

  const { ip, userAgent } = await meta();

  if (user.twoFactorEnabled && user.twoFactorSecret) {
    const store = await cookies();
    store.set("bu_2fa_pending", sha256("2fa:" + user.id + ":" + Date.now()).slice(0, 32) + "." + user.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 600
    });
    redirect("/two-factor");
  }

  await createSession({ userId: user.id, ip, userAgent, deviceName: (userAgent ?? "").slice(0, 60) });
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.logged_in", entityType: "User", entityId: user.id, ip });
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  await destroySession();
  if (user) {
    await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.logged_out", entityType: "User", entityId: user.id });
  }
  redirect("/login");
}

// ------------------------------------------------------------------ 2FA (connexion)

export async function twoFactorLoginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const code = String(formData.get("code") ?? "").trim();
  const store = await cookies();
  const pending = store.get("bu_2fa_pending")?.value;
  if (!pending) return { error: "errors.invalidCode" };
  const userId = pending.split(".")[1];
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.twoFactorSecret) return { error: "errors.invalidCode" };
  const secret = decryptSecret(user.twoFactorSecret);
  if (!secret || !verifyTotp(secret, code)) return { error: "errors.invalidCode" };

  const { ip, userAgent } = await meta();
  await createSession({ userId: user.id, ip, userAgent, deviceName: (userAgent ?? "").slice(0, 60) });
  store.delete("bu_2fa_pending");
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.logged_in_2fa", entityType: "User", entityId: user.id, ip });
  redirect("/dashboard");
}

// ------------------------------------------------------------------ mot de passe oublié

export async function forgotPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { error: "errors.required" };
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = randomNumericCode(6) + randomNumericCode(6);
    await prisma.verificationToken.create({
      data: { userId: user.id, type: "RESET", tokenHash: sha256(token), expiresAt: new Date(Date.now() + 30 * 60 * 1000) }
    });
    await sendTemplatedEmail({
      to: user.email,
      locale: (user.locale as Locale) ?? "fr",
      key: "reset",
      values: { link: `/reset-password?token=${token}` }
    });
    // Environnement de test : le lien est renvoyé pour pouvoir poursuivre le parcours.
    if (process.env.NODE_ENV !== "production") {
      return { ok: true, message: "auth.forgotSent", code: `/reset-password?token=${token}` };
    }
  }
  return { ok: true, message: "auth.forgotSent" };
}

export async function resetPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const token = String(formData.get("token") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  if (password.length < 8) return { error: "errors.passwordShort" };
  if (password !== confirm) return { error: "errors.passwordMismatch" };

  const record = await prisma.verificationToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!record || record.type !== "RESET" || record.consumedAt || record.expiresAt < new Date()) {
    return { error: "errors.invalidCode" };
  }
  await prisma.user.update({ where: { id: record.userId }, data: { passwordHash: await hashPassword(password) } });
  await prisma.verificationToken.update({ where: { id: record.id }, data: { consumedAt: new Date() } });
  await prisma.session.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } });
  await audit({ actorType: "USER", userId: record.userId, actorId: record.userId, action: "user.password_reset", entityType: "User", entityId: record.userId });
  return { ok: true, message: "auth.resetDone" };
}

// ------------------------------------------------------------------ vérifications

export async function sendEmailCodeAction(_prev: ActionState): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const code = randomNumericCode(6);
  await prisma.verificationToken.create({
    data: { userId: user.id, type: "EMAIL", tokenHash: sha256(code), expiresAt: new Date(Date.now() + 15 * 60 * 1000) }
  });
  await queueEmail({ to: user.email, subject: "Vérification", body: `Code : ${code}`, template: "verify_email" });
  return { ok: true, message: "auth.codeSent", code };
}

export async function verifyEmailAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const code = String(formData.get("code") ?? "").trim();
  const record = await prisma.verificationToken.findFirst({
    where: { userId: user.id, type: "EMAIL", tokenHash: sha256(code), consumedAt: null, expiresAt: { gt: new Date() } }
  });
  if (!record) return { error: "errors.invalidCode" };

  await prisma.verificationToken.update({ where: { id: record.id }, data: { consumedAt: new Date() } });
  await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date(), kycLevel: Math.max(user.kycLevel, 1) } });
  await prisma.kycVerification.create({ data: { userId: user.id, type: "EMAIL", level: 1, status: "APPROVED", reviewedAt: new Date(), note: "Vérification automatique par code" } });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.email_verified", entityType: "User", entityId: user.id });
  return { ok: true, message: "auth.emailVerified" };
}

export async function sendPhoneCodeAction(_prev: ActionState): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const code = randomNumericCode(6);
  await prisma.verificationToken.create({
    data: { userId: user.id, type: "PHONE", tokenHash: sha256(code), expiresAt: new Date(Date.now() + 15 * 60 * 1000) }
  });
  return { ok: true, message: "auth.codeSent", code };
}

export async function verifyPhoneAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const code = String(formData.get("code") ?? "").trim();
  const record = await prisma.verificationToken.findFirst({
    where: { userId: user.id, type: "PHONE", tokenHash: sha256(code), consumedAt: null, expiresAt: { gt: new Date() } }
  });
  if (!record) return { error: "errors.invalidCode" };
  await prisma.verificationToken.update({ where: { id: record.id }, data: { consumedAt: new Date() } });
  await prisma.user.update({ where: { id: user.id }, data: { phoneVerifiedAt: new Date() } });
  await prisma.kycVerification.create({ data: { userId: user.id, type: "PHONE", level: 1, status: "APPROVED", reviewedAt: new Date(), note: "Vérification automatique par code" } });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.phone_verified", entityType: "User", entityId: user.id });
  return { ok: true, message: "auth.phoneVerified" };
}

// ------------------------------------------------------------------ 2FA (réglage)

export async function startTwoFactorAction(_prev: ActionState): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const secret = generateTotpSecret();
  await prisma.user.update({ where: { id: user.id }, data: { twoFactorPending: encryptSecret(secret) } });
  return { ok: true, message: "auth.twoFactorSetup", secret };
}

export async function confirmTwoFactorAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || !user.twoFactorPending) return { error: "errors.forbidden" };
  const code = String(formData.get("code") ?? "").trim();
  const secret = decryptSecret(user.twoFactorPending);
  if (!secret || !verifyTotp(secret, code)) return { error: "errors.invalidCode" };
  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: true, twoFactorSecret: user.twoFactorPending, twoFactorPending: null }
  });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.2fa_enabled", entityType: "User", entityId: user.id });
  return { ok: true, message: "auth.twoFactorEnabled" };
}

export async function disableTwoFactorAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { error: "errors.forbidden" };
  const password = String(formData.get("password") ?? "");
  if (!(await verifyPassword(password, user.passwordHash))) return { error: "auth.invalidCredentials" };
  await prisma.user.update({ where: { id: user.id }, data: { twoFactorEnabled: false, twoFactorSecret: null, twoFactorPending: null } });
  await audit({ actorType: "USER", userId: user.id, actorId: user.id, action: "user.2fa_disabled", entityType: "User", entityId: user.id });
  return { ok: true, message: "auth.twoFactorDisabled" };
}

// ------------------------------------------------------------------ admin login

export async function adminLoginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "errors.required" };

  const admin = await prisma.adminUser.findUnique({ where: { email }, include: { role: true } });
  if (!admin || admin.status !== "ACTIVE") return { error: "auth.invalidCredentials" };
  const valid = await verifyPassword(password, admin.passwordHash);
  if (!valid) return { error: "auth.invalidCredentials" };

  const { ip, userAgent } = await meta();
  await createSession({ adminId: admin.id, ip, userAgent, deviceName: (userAgent ?? "").slice(0, 60) });
  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await audit({ actorType: "ADMIN", adminId: admin.id, actorId: admin.id, action: "admin.logged_in", entityType: "AdminUser", entityId: admin.id, ip });
  redirect("/admin");
}

export async function adminLogoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}
