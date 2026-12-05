import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { CommandMenu } from "@/components/command-menu";
import { DesignProviders } from "@/design/providers";
import { INTRO_BOOT_SCRIPT, LogoIntro } from "@/components/brand/logo-intro";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Corvane: one goal in, shipped software out", template: "%s · Corvane" },
  description:
    "Corvane is an autonomous agent that plans your project, routes each piece to the best AI tool, talks it through until it works, and ships it.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT_SCRIPT }} />
      </head>
      <body>
        <DesignProviders>
          {children}
          <CommandMenu />
          <LogoIntro />
        </DesignProviders>
      </body>
    </html>
  );
}
