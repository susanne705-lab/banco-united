import "server-only";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), ".storage");

function safeJoin(rel: string): string {
  const full = path.resolve(ROOT, rel);
  if (!full.startsWith(ROOT)) throw new Error("INVALID_PATH");
  return full;
}

export async function writeDocumentFile(rel: string, data: Buffer | Uint8Array): Promise<void> {
  const full = safeJoin(rel);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, data);
}

export async function readDocumentFile(rel: string): Promise<Buffer | null> {
  try {
    return await fs.readFile(safeJoin(rel));
  } catch {
    return null;
  }
}

export async function documentExists(rel: string): Promise<boolean> {
  try {
    await fs.access(safeJoin(rel));
    return true;
  } catch {
    return false;
  }
}
