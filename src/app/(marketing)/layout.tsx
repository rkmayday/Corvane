import { NightSky } from "@/components/backgrounds/night-sky";
import { SiteFooter, SiteHeader } from "@/components/site/site-chrome";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <NightSky />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
