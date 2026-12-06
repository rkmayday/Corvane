import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Instrument_Serif, Pinyon_Script, Schibsted_Grotesk } from "next/font/google";

/** Headline grotesk: a free face in the tight Swiss tradition (Atlas uses the paid Suisse Intl). */
const heading = Schibsted_Grotesk({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-schibsted" });

/** Display serif for editorial accents (gallery titles, italic highlights), against Geist's uppercase. */
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument" });

/** Calligraphic script for the model names on the wallet cards (home, "One core. Nine minds."). */
const script = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--font-pinyon" });
import { CommandMenu } from "@/components/command-menu";
import { DesignProviders } from "@/design/providers";
import { INTRO_BOOT_SCRIPT, LogoIntro } from "@/components/brand/logo-intro";
import { Cursor } from "@/components/site/cursor";
import { FrostTransition } from "@/components/site/frost-transition";
import { Decoder } from "@/components/motion/decoder";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Corvane: one goal in, shipped software out", template: "%s · Corvane" },
  description:
    "Corvane is an autonomous agent that plans your project, routes each piece to the best AI tool, talks it through until it works, and ships it.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable} ${display.variable} ${heading.variable} ${script.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT_SCRIPT }} />
      </head>
      <body>
        <DesignProviders>
          {children}
          <CommandMenu />
          <LogoIntro />
          <Cursor />
          <FrostTransition />
          <Decoder />
        </DesignProviders>
      </body>
    </html>
  );
}
