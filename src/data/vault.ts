"use client";

/**
 * Vault data seam. DEMO: secrets are never stored here; only the provider, last four characters and date are
 * kept in this browser so the UI can show "Connected". Replace `connectKey` / `disconnect` / `useConnections`
 * with calls to your backend, which should encrypt keys at rest and never return them to the browser.
 */

import * as React from "react";
import type { ProviderId, VaultEntryView } from "@/lib/vault/providers";

const KEY = "corvane:vault-demo";
const listeners = new Set<() => void>();
let cache: VaultEntryView[] | null = null;

function read(): VaultEntryView[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]") as VaultEntryView[];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: VaultEntryView[]) {
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export async function connectKey(provider: ProviderId, secret: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const trimmed = secret.trim();
  if (trimmed.length < 8) return { ok: false, error: "Paste the full key (at least 8 characters)." };
  // Integration point: send `trimmed` to your backend here. The demo keeps only the last four characters.
  write([...read().filter((e) => e.provider !== provider), { provider, last4: trimmed.slice(-4), addedAt: new Date().toISOString() }]);
  return { ok: true };
}

export async function disconnect(provider: ProviderId) {
  write(read().filter((e) => e.provider !== provider));
}

export function clearVault() {
  write([]);
}

const EMPTY: VaultEntryView[] = [];

export function useConnections(): VaultEntryView[] {
  return React.useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => EMPTY,
  );
}
