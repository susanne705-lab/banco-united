import { prisma } from "@/lib/db";
import { getCurrentUser, getCurrentAdmin } from "@/lib/auth";
import { readDocumentFile } from "@/lib/storage";
import { can } from "@/lib/rbac";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  const admin = await getCurrentAdmin();
  if (!user && !admin) return new Response("UNAUTHENTICATED", { status: 401 });

  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return new Response("NOT_FOUND", { status: 404 });

  if (user && doc.userId !== user.id) return new Response("FORBIDDEN", { status: 403 });
  if (!user && admin && !can(admin, "documents.view")) return new Response("FORBIDDEN", { status: 403 });

  const buffer = await readDocumentFile(doc.storagePath);
  if (!buffer) return new Response("FILE_NOT_FOUND", { status: 404 });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": doc.mimeType || "application/octet-stream",
      "Content-Disposition": `inline; filename="${doc.reference}-${doc.language}.pdf"`,
      "Cache-Control": "private, no-store"
    }
  });
}
