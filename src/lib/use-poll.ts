"use client";

import * as React from "react";

/** Fetches JSON now and every `intervalMs`, while the tab is visible. */
export function usePoll<T>(url: string, intervalMs = 2000) {
  const [data, setData] = React.useState<T | null>(null);
  const [error, setError] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setData((await res.json()) as T);
      setError(false);
    } catch {
      setError(true);
    }
  }, [url]);

  React.useEffect(() => {
    void load();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, intervalMs);
    return () => clearInterval(t);
  }, [load, intervalMs]);

  return { data, error, reload: load };
}
