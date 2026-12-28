import { prisma } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { readDocumentFile } from "@/lib/storage";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return new Response("UNAUTHENTICATED", { status: 401 });
  if (!can(admin, "ai.use") && !can(admin, "documents.view")) return new Response("FORBIDDEN", { status: 403 });

  const { id } = await ctx.params;
  const doc = await prisma.aiGeneratedDocument.findUnique({ where: { id } });
  if (!doc) return new Response("NOT_FOUND", { status: 404 });

  const payload = (doc.payload ?? {}) as { storagePath?: string };
  if (!payload.storagePath) return new Response("FILE_NOT_FOUND", { status: 404 });

  const buffer = await readDocumentFile(payload.storagePath);
  if (!buffer) return new Response("FILE_NOT_FOUND", { status: 404 });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${doc.id}-${doc.language}.pdf"`,
      "Cache-Control": "private, no-store"
    }
  });
}
