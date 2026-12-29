import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";

const ROOT = path.resolve(process.cwd(), ".storage");

function safeJoin(rel: string): string {
  const full = path.resolve(ROOT, rel);
  if (!full.startsWith(ROOT)) throw new Error("INVALID_PATH");
  return full;
}

/**
 * Stockage des documents : fichier local quand le disque est inscriptible,
 * sinon (et toujours en complément) enregistrement en base (StorageObject),
 * car le système de fichiers de l'hébergeur de production est éphémère.
 */
export async function writeDocumentFile(rel: string, data: Buffer | Uint8Array): Promise<void> {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  try {
    const full = safeJoin(rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, buf);
  } catch {
    // disque non inscriptible (production) : le stockage en base suffit
  }
  try {
    await prisma.storageObject.upsert({
      where: { path: rel },
      create: { path: rel, content: buf, sizeBytes: buf.length },
      update: { content: buf, sizeBytes: buf.length }
    });
  } catch (e) {
    console.error("[storage] écriture en base impossible", e);
  }
}

export async function readDocumentFile(rel: string): Promise<Buffer | null> {
  try {
    return await fs.readFile(safeJoin(rel));
  } catch {
    // absent du disque : chercher en base
  }
  try {
    const obj = await prisma.storageObject.findUnique({ where: { path: rel } });
    if (!obj) return null;
    return Buffer.from(obj.content);
  } catch {
    return null;
  }
}

export async function documentExists(rel: string): Promise<boolean> {
  try {
    await fs.access(safeJoin(rel));
    return true;
  } catch {
    // vérifier en base
  }
  try {
    const obj = await prisma.storageObject.findUnique({ where: { path: rel }, select: { path: true } });
    return !!obj;
  } catch {
    return false;
  }
}
