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
      <label className="glass flex h-12 max-w-xl items-center gap-2.5 rounded-full px-4 focus-within:shadow-[0_0_0_1px_var(--ring)]">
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
          <ul className="glass mt-4 divide-y divide-white/[0.05] overflow-hidden rounded-2xl">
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
                className="glass lit group flex h-full flex-col rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-0.5"
              >
                <h2 className="text-lg font-medium tracking-[-0.02em]">{d.title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{d.summary}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-xs text-foreground/80">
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
