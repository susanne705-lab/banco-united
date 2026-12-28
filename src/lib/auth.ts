import "server-only";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import type { AdminUser, Role, User } from "@prisma/client";

export const SESSION_COOKIE = "bu_session";
const SESSION_TTL_DAYS = 30;

export function authSecret(): string {
  return process.env.AUTH_SECRET || "dev-insecure-secret-change-me-please-0123456789";
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function randomNumericCode(digits = 6): string {
  let out = "";
  for (let i = 0; i < digits; i++) out += crypto.randomInt(0, 10);
  return out;
}

// -------------------------------------------------------------- AES (secrets 2FA)

function encryptionKey(): Buffer {
  return crypto.createHash("sha256").update("bu-enc:" + authSecret()).digest();
}

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv.toString("hex"), tag.toString("hex"), enc.toString("hex")].join(".");
}

export function decryptSecret(payload: string): string | null {
  try {
    const [ivHex, tagHex, dataHex] = payload.split(".");
    if (!ivHex || !tagHex || !dataHex) return null;
    const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

// -------------------------------------------------------------- TOTP (RFC 6238)

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function generateTotpSecret(): string {
  const buf = crypto.randomBytes(20);
  let bits = "";
  for (const b of buf) bits += b.toString(2).padStart(8, "0");
  let out = "";
  for (let i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out;
}

function base32Decode(secret: string): Buffer {
  const clean = secret.replace(/=+$/, "").toUpperCase().replace(/\s/g, "");
  let bits = "";
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx < 0) continue;
    bits += idx.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

export function totpCode(secret: string, counter: number): string {
  const key = base32Decode(secret);
  const msg = Buffer.alloc(8);
  msg.writeUInt32BE(Math.floor(counter / 2 ** 32), 0);
  msg.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac("sha1", key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code =
    ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3];
  return String(code % 1_000_000).padStart(6, "0");
}

export function verifyTotp(secret: string, code: string, window = 1): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  const counter = Math.floor(Date.now() / 30000);
  for (let i = -window; i <= window; i++) {
    if (totpCode(secret, counter + i) === code) return true;
  }
  return false;
}

export function otpauthUri(email: string, secret: string): string {
  return `otpauth://totp/BANCO%20UNITED:${encodeURIComponent(email)}?secret=${secret}&issuer=BANCO%20UNITED&period=30&digits=6`;
}

// -------------------------------------------------------------- sessions

export type SessionUser = User & { role: "USER" };
export type SessionAdmin = AdminUser & { role: Role };

export async function createSession(params: {
  userId?: string;
  adminId?: string;
  ip?: string | null;
  userAgent?: string | null;
  deviceName?: string | null;
}): Promise<string> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 3600 * 1000);
  await prisma.session.create({
    data: {
      tokenHash: sha256(token),
      userId: params.userId ?? null,
      adminId: params.adminId ?? null,
      ip: params.ip ?? null,
      userAgent: params.userAgent ?? null,
      deviceName: params.deviceName ?? null,
      expiresAt
    }
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.updateMany({
      where: { tokenHash: sha256(token), revokedAt: null },
      data: { revokedAt: new Date() }
    });
  }
  store.delete(SESSION_COOKIE);
}

export async function getCurrentSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export async function getSession() {
  const token = await getCurrentSessionToken();
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true, admin: { include: { role: true } } }
  });
  if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
  return session;
}

export async function getCurrentUser(): Promise<User | null> {
  const s = await getSession();
  if (!s || !s.user) return null;
  if (s.user.status !== "ACTIVE") return null;
  return s.user;
}

export async function getCurrentAdmin(): Promise<SessionAdmin | null> {
  const s = await getSession();
  if (!s || !s.admin || s.admin.status !== "ACTIVE") return null;
  return s.admin as SessionAdmin;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function touchSession(): Promise<void> {
  const token = await getCurrentSessionToken();
  if (!token) return;
  await prisma.session
    .updateMany({ where: { tokenHash: sha256(token) }, data: { lastSeenAt: new Date() } })
    .catch(() => undefined);
}
