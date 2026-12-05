"use client";

import * as React from "react";
import { MotionConfig } from "motion/react";
import { ThemeProvider } from "next-themes";
import { startPointerTracking } from "./pointer";

/** App-wide visual providers: theme, motion preferences (honours reduced motion), pointer light. */
export function DesignProviders({ children }: { children: React.ReactNode }) {
  React.useEffect(() => startPointerTracking(), []);
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ThemeProvider>
  );
}
