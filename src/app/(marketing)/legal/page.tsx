import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { LegalSearch } from "./legal-search";

export const metadata: Metadata = { title: "Legal & Trust Center" };

export default function LegalHub() {
  return (
    <>
      <PageHeader eyebrow="Legal & Trust Center" title="How Corvane handles your code, keys and trust.">
        Plain-language policies for ownership, privacy, acceptable use, AI safety and security. Search across all of
        them below.
      </PageHeader>
      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <LegalSearch />
      </section>
    </>
  );
}
