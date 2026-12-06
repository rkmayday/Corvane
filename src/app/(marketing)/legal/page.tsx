import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { PhotoGallery } from "@/components/motion/photo-gallery";
import { LegalSearch } from "./legal-search";

export const metadata: Metadata = { title: "Legal & Trust Center" };

export default function LegalHub() {
  return (
    <>
      <PageHeader eyebrow="Legal & Trust Center" title="How Corvane handles your code, keys *and trust.*">
        Plain-language policies for ownership, privacy, acceptable use, AI safety and security. Search across all of
        them below.
      </PageHeader>

      <PhotoGallery
        eyebrow="What we promise"
        heading="Clear as *ice*"
        panels={[
          { src: "/arctic/frost-a.jpg", kicker: "Ownership", title: "Your code is *yours*", line: "Everything Corvane builds for you belongs to you, outright.", tags: ["100% yours", "Export any time", "No lock-in"] },
          { src: "/arctic/ice-shards.jpg", kicker: "Keys & data", title: "Kept *sealed*", line: "Keys encrypted at rest, projects isolated, and a purge that really deletes.", tags: ["Encryption", "Isolation", "Purge"] },
          { src: "/arctic/frost-c.jpg", kicker: "Control", title: "You hold the *brake*", line: "A three-strike circuit breaker, approval before live payments, and a slide to deploy.", tags: ["Circuit breaker", "Approvals", "Audit log"] },
        ]}
      />
      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <LegalSearch />
      </section>
    </>
  );
}
