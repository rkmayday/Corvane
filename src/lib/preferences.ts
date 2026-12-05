"use client";

import { STACK_OPTIONS, type Mode } from "./run-request";

export type Preferences = {
  mode: Mode;
  budget: string;
  stack: (typeof STACK_OPTIONS)[number][];
  /** Global monthly spend limit in USD; blank = none. */
  monthlyLimit: string;
  autoPush: { enabled: boolean; privateRepo: boolean; branch: string };
  /** Ask providers not to retain prompts, where they support it. */
  zeroRetention: Record<"anthropic" | "openai" | "google" | "deepseek", boolean>;
};

const KEY = "corvane:prefs";

export const DEFAULT_PREFS: Preferences = {
  mode: "hybrid",
  budget: "",
  stack: [],
  monthlyLimit: "",
  autoPush: { enabled: false, privateRepo: true, branch: "main" },
  zeroRetention: { anthropic: true, openai: true, google: true, deepseek: true },
};

export function loadPreferences(): Preferences {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Partial<Preferences>;
    return {
      mode: raw.mode === "free" || raw.mode === "hybrid" || raw.mode === "paid" ? raw.mode : DEFAULT_PREFS.mode,
      budget: typeof raw.budget === "string" ? raw.budget : DEFAULT_PREFS.budget,
      stack: Array.isArray(raw.stack)
        ? raw.stack.filter((s): s is Preferences["stack"][number] => (STACK_OPTIONS as readonly string[]).includes(s))
        : [],
      monthlyLimit: typeof raw.monthlyLimit === "string" ? raw.monthlyLimit : "",
      autoPush: { ...DEFAULT_PREFS.autoPush, ...(raw.autoPush ?? {}) },
      zeroRetention: { ...DEFAULT_PREFS.zeroRetention, ...(raw.zeroRetention ?? {}) },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(p: Preferences) {
  window.localStorage.setItem(KEY, JSON.stringify(p));
}

export function clearPreferences() {
  for (const key of Object.keys(window.localStorage)) {
    if (key.startsWith("corvane:")) window.localStorage.removeItem(key);
  }
}
