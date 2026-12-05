"use client";

import { STACK_OPTIONS, type Mode } from "./run-request";

export type Preferences = { mode: Mode; budget: string; stack: (typeof STACK_OPTIONS)[number][] };

const KEY = "corvane:prefs";
export const DEFAULT_PREFS: Preferences = { mode: "hybrid", budget: "", stack: [] };

export function loadPreferences(): Preferences {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Partial<Preferences>;
    return {
      mode: raw.mode === "free" || raw.mode === "hybrid" || raw.mode === "paid" ? raw.mode : DEFAULT_PREFS.mode,
      budget: typeof raw.budget === "string" ? raw.budget : DEFAULT_PREFS.budget,
      stack: Array.isArray(raw.stack) ? raw.stack.filter((s): s is Preferences["stack"][number] => (STACK_OPTIONS as readonly string[]).includes(s)) : [],
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(p: Preferences) {
  window.localStorage.setItem(KEY, JSON.stringify(p));
}
