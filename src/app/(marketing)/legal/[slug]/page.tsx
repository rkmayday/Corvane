import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, FileWarning } from "lucide-react";
import { LEGAL_DOCS, findLegalDoc, type Status } from "@/lib/legal";
import { cn } from "@/lib/utils";
import { Toc } from "./toc";

export function generateStaticParams() {
  return LEGAL_DOCS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const doc = findLegalDoc((await params).slug);
  return { title: doc?.title ?? "Legal" };
}

const anchor = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export default async function LegalDocPage({ params }: { params: Promise<{ slug: string }> }) {
  const doc = findLegalDoc((await params).slug);
  if (!doc) notFound();
  const index = LEGAL_DOCS.findIndex((d) => d.slug === doc.slug);
  const next = LEGAL_DOCS[(index + 1) % LEGAL_DOCS.length];
  const items = doc.sections.map((s) => ({ id: anchor(s.heading), label: s.heading }));

  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 md:px-6 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <div className="sticky top-24 space-y-4">
          <Link href="/legal" className="inline-flex items-center gap-1.5 px-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Trust Center
          </Link>
          <Toc items={items} />
        </div>
      </aside>

      <article className="max-w-[68ch]">
        <Link href="/legal" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground lg:hidden">
          <ArrowLeft className="size-4" /> Trust Center
        </Link>
        <p className="eyebrow mt-4 lg:mt-0">Legal &amp; Trust · Updated {doc.updated}</p>
        <h1 className="mt-4 text-[clamp(2.6rem,5.4vw,4.6rem)] font-semibold uppercase leading-[0.92] tracking-[-0.05em] text-[#f3efe6]">{doc.title}</h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{doc.summary}</p>

        <div className="glass mt-8 flex gap-3 rounded-2xl p-4 text-sm" style={{ boxShadow: "0 0 0 1px rgb(240 178 74 / 0.28)" }}>
          <FileWarning className="mt-0.5 size-4 shrink-0 text-warning" />
          <p className="leading-relaxed text-muted-foreground">
            <span className="text-foreground">Draft.</span> Not yet reviewed by a lawyer. Bracketed values are placeholders to fill in before this is
            published.
          </p>
        </div>

        <div className="mt-12 space-y-12">
          {doc.sections.map((s, n) => (
            <section key={s.heading} id={anchor(s.heading)} className="scroll-mt-28">
              <div className="flex flex-wrap items-baseline gap-3 border-t border-white/[0.06] pt-6">
                <span className="font-mono text-xs text-muted-foreground">{String(n + 1).padStart(2, "0")}</span>
                <h2 className="text-xl font-medium tracking-[-0.02em]">{s.heading}</h2>
                {s.status && <StatusBadge status={s.status} />}
              </div>
              {s.paragraphs?.map((p) => (
                <p key={p} className="mt-3 leading-[1.75] text-muted-foreground">
                  {p}
                </p>
              ))}
              {s.items && (
                <ul className="mt-4 space-y-2.5">
                  {s.items.map((i) => (
                    <li key={i} className="flex gap-3 leading-relaxed text-muted-foreground">
                      <span className="mt-[0.7em] h-px w-3 shrink-0 bg-white/30" />
                      {i}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <Link href={`/legal/${next.slug}`} className="glass lit group mt-16 flex items-center justify-between rounded-2xl p-5">
          <span>
            <span className="eyebrow">Next</span>
            <span className="mt-1 block text-lg font-medium">{next.title}</span>
          </span>
          <ArrowRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
        </Link>
      </article>
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
        status === "In place" ? "bg-success/12 text-success" : "bg-white/[0.06] text-muted-foreground",
      )}
    >
      <span className={cn("size-1.5 rounded-full", status === "In place" ? "bg-success" : "bg-white/30")} />
      {status}
    </span>
  );
}
