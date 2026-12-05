"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { LEGAL_DOCS } from "@/lib/legal";

const anchor = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function LegalSearch() {
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();

  const hits = q
    ? LEGAL_DOCS.flatMap((doc) =>
        doc.sections
          .filter((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.items ?? [])].join(" ").toLowerCase().includes(q))
          .map((s) => ({ doc, section: s })),
      )
    : [];

  return (
    <>
      <label className="flex h-11 max-w-xl items-center gap-2 rounded-lg border border-input bg-card px-3 focus-within:border-accent">
        <Search className="size-4 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search policies: encryption, ownership, purge…"
          aria-label="Search policies"
          className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </label>

      {q ? (
        <div className="mt-8">
          <p className="text-sm text-muted-foreground">
            {hits.length} result{hits.length === 1 ? "" : "s"}
          </p>
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card/50">
            {hits.map(({ doc, section }) => (
              <li key={`${doc.slug}-${section.heading}`}>
                <Link href={`/legal/${doc.slug}#${anchor(section.heading)}`} className="block px-5 py-4 hover:bg-muted/50">
                  <p className="text-xs text-muted-foreground">{doc.title}</p>
                  <p className="mt-0.5 font-medium">{section.heading}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LEGAL_DOCS.map((d) => (
            <li key={d.slug}>
              <Link
                href={`/legal/${d.slug}`}
                className="group flex h-full flex-col rounded-xl border border-border bg-card/50 p-5 transition-colors hover:border-accent/50"
              >
                <h2 className="font-medium">{d.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{d.summary}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs text-accent">
                  Read <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
