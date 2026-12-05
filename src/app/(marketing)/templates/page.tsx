import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { TemplateGrid } from "./template-grid";

export const metadata: Metadata = { title: "Templates" };

export default function TemplatesPage() {
  return (
    <>
      <PageHeader eyebrow="Templates" title="One-click goal starters.">
        Pre-engineered goals with routing already set. Pick one, tweak the sentence if you like, and launch.
      </PageHeader>
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6">
        <TemplateGrid />
      </section>
    </>
  );
}
