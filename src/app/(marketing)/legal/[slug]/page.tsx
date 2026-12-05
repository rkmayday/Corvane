import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { LEGAL_DOCS, findLegalDoc, type Status } from "@/lib/legal";
import { cn } from "@/lib/utils";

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

  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 md:px-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <Link href="/legal" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Trust Center
          </Link>
          <nav aria-label="On this page" className="mt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">On this page</p>
            <ul className="mt-3 space-y-2 text-sm">
              {doc.sections.map((s) => (
                <li key={s.heading}>
                  <a href={`#${anchor(s.heading)}`} className="text-muted-foreground hover:text-foreground">
                    {s.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </aside>

      <article className="max-w-3xl">
        <Link href="/legal" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground lg:hidden">
          <ArrowLeft className="size-4" /> Trust Center
        </Link>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight lg:mt-0">{doc.title}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{doc.summary}</p>
        <p className="mt-4 text-xs text-muted-foreground">Last updated {doc.updated}</p>
        <p className="mt-6 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-xs leading-relaxed text-warning">
          Draft: not yet reviewed by a lawyer. Bracketed values are placeholders to fill in before this is published.
        </p>

        <div className="mt-10 space-y-10">
          {doc.sections.map((s) => (
            <section key={s.heading} id={anchor(s.heading)} className="scroll-mt-24">
              <h2 className="flex flex-wrap items-center gap-3 text-xl font-semibold tracking-tight">
                {s.heading}
                {s.status && <StatusBadge status={s.status} />}
              </h2>
              {s.paragraphs?.map((p) => (
                <p key={p} className="mt-3 leading-relaxed text-muted-foreground">
                  {p}
                </p>
              ))}
              {s.items && (
                <ul className="mt-3 space-y-2 text-muted-foreground">
                  {s.items.map((i) => (
                    <li key={i} className="flex gap-2.5 leading-relaxed">
                      <span className="mt-2.5 size-1 shrink-0 rounded-full bg-accent" />
                      {i}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-[11px] font-medium",
        status === "In place" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground",
      )}
    >
      {status}
    </span>
  );
}
