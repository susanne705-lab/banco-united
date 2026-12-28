import "server-only";
import { prisma } from "@/lib/db";

export async function audit(params: {
  actorType: "USER" | "ADMIN" | "SYSTEM";
  actorId?: string | null;
  userId?: string | null;
  adminId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorType: params.actorType,
        actorId: params.actorId ?? null,
        userId: params.userId ?? null,
        adminId: params.adminId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: (params.metadata ?? {}) as object,
        ip: params.ip ?? null
      }
    });
  } catch (e) {
    console.error("[audit] failed", e);
  }
}
