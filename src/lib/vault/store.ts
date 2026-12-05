/**
 * Server-only encrypted credential store. AES-256-GCM, one random IV per secret.
 * Key: CORVANE_VAULT_KEY (base64, 32 bytes) if set, else a key file generated once at .data/vault.key (mode 600).
 * Secrets are decrypted only on the server, only when an engine needs them, and never sent to the browser.
 */

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ProviderId, VaultEntryView } from "./providers";

const DATA_DIR = path.join(process.cwd(), ".data");
const KEY_FILE = path.join(DATA_DIR, "vault.key");
const VAULT_FILE = path.join(DATA_DIR, "vault.json");

type Sealed = { iv: string; tag: string; data: string; last4: string; addedAt: string };
type VaultFile = { v: 1; entries: Partial<Record<ProviderId, Sealed>> };

let cachedKey: Buffer | null = null;

async function key(): Promise<Buffer> {
  if (cachedKey) return cachedKey;
  const fromEnv = process.env.CORVANE_VAULT_KEY;
  if (fromEnv) {
    const k = Buffer.from(fromEnv, "base64");
    if (k.length !== 32) throw new Error("CORVANE_VAULT_KEY must be 32 bytes, base64-encoded.");
    return (cachedKey = k);
  }
  await mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  try {
    cachedKey = Buffer.from((await readFile(KEY_FILE, "utf8")).trim(), "base64");
  } catch {
    cachedKey = randomBytes(32);
    await writeFile(KEY_FILE, cachedKey.toString("base64"), { mode: 0o600, flag: "wx" }).catch(async () => {
      cachedKey = Buffer.from((await readFile(KEY_FILE, "utf8")).trim(), "base64");
    });
  }
  return cachedKey!;
}

async function load(): Promise<VaultFile> {
  try {
    return JSON.parse(await readFile(VAULT_FILE, "utf8")) as VaultFile;
  } catch {
    return { v: 1, entries: {} };
  }
}

async function save(file: VaultFile) {
  await mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
  await writeFile(VAULT_FILE, JSON.stringify(file, null, 2), { mode: 0o600 });
}

export async function listEntries(): Promise<VaultEntryView[]> {
  const file = await load();
  return Object.entries(file.entries).map(([provider, s]) => ({
    provider: provider as ProviderId,
    last4: s!.last4,
    addedAt: s!.addedAt,
  }));
}

export async function putSecret(provider: ProviderId, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", await key(), iv);
  const data = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const file = await load();
  file.entries[provider] = {
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: data.toString("base64"),
    last4: secret.slice(-4),
    addedAt: new Date().toISOString(),
  };
  await save(file);
}

export async function deleteSecret(provider: ProviderId) {
  const file = await load();
  delete file.entries[provider];
  await save(file);
}

/** For engines only. Never return this from a route. */
export async function getSecret(provider: ProviderId): Promise<string | null> {
  const s = (await load()).entries[provider];
  if (!s) return null;
  const decipher = createDecipheriv("aes-256-gcm", await key(), Buffer.from(s.iv, "base64"));
  decipher.setAuthTag(Buffer.from(s.tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(s.data, "base64")), decipher.final()]).toString("utf8");
}

/** Deletes every stored credential and the encryption key file. */
export async function purgeVault() {
  const { rm } = await import("node:fs/promises");
  await rm(VAULT_FILE, { force: true });
  await rm(KEY_FILE, { force: true });
  cachedKey = null;
}
