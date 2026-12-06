import { ArcticFilm } from "@/components/backgrounds/arctic-film";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";
import { AmbientSound } from "@/components/site/ambient-sound";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <ArcticFilm />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <AmbientSound />
    </div>
  );
}
