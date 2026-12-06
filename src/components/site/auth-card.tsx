"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, Github, Info, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/logo";
import { ModeSelector } from "@/components/command-center/mode-selector";
import { DEFAULT_PREFS, loadPreferences, savePreferences } from "@/lib/preferences";
import type { Mode } from "@/lib/run-request";
import { cn } from "@/lib/utils";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  );
}

/** Sign-in surface. Accounts aren't switched on yet (Corvane runs single-user), and the page says so plainly. */
export function AuthCard({ mode }: { mode: "login" | "signup" }) {
  const [email, setEmail] = React.useState("");
  const [notice, setNotice] = React.useState(false);
  const [step, setStep] = React.useState(0);

  if (mode === "signup" && step > 0) return <Onboarding step={step} setStep={setStep} />;

  const pretend = () => {
    setNotice(true);
    if (mode === "signup") setStep(1);
  };

  return (
    <div className="w-full max-w-sm">
      <div className="flex flex-col items-start">
        <LogoMark className="size-10" />
        <h1 className="app-title mt-6 !text-[clamp(2rem,3vw,2.6rem)] uppercase !tracking-[-0.045em]">{mode === "login" ? "Log in" : "Create your account"}</h1>
        <p className="mt-2 font-[family-name:var(--font-display)] text-lg italic text-[#f3efe6]/60">
          {mode === "login" ? "Sign in to your projects and agents." : "Then connect your AI accounts in about a minute."}
        </p>
      </div>

      <div className="mt-8 space-y-2.5">
        <Button variant="secondary" className="w-full" onClick={pretend}>
          <Github /> Continue with GitHub
        </Button>
        <Button variant="secondary" className="w-full" onClick={pretend}>
          <GoogleIcon /> Continue with Google
        </Button>
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          pretend();
        }}
        className="space-y-2.5"
      >
        <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/55" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="glass h-11 w-full rounded-xl px-3.5 text-sm outline-none focus:shadow-[0_0_0_1px_var(--ring)]"
        />
        <Button type="submit" className="w-full">
          <Mail /> Email me a magic link
        </Button>
      </form>

      <AnimatePresence>
        {notice && mode === "login" && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-5 flex gap-2.5 rounded-lg border border-border bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground"
          >
            <Info className="mt-0.5 size-4 shrink-0 text-accent" />
            <p>
              Accounts aren&apos;t switched on yet: this Corvane runs as a single-user app on your machine, so there&apos;s
              nothing to sign in to.{" "}
              <Link href="/projects" className="text-accent underline-offset-4 hover:underline">
                Open the app
              </Link>
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-8 text-sm text-muted-foreground">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href="/signup" className="text-foreground underline-offset-4 hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have one?{" "}
            <Link href="/login" className="text-foreground underline-offset-4 hover:underline">
              Log in
            </Link>
          </>
        )}
      </p>
      <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
        By continuing you agree to the{" "}
        <Link href="/legal/terms" className="underline underline-offset-2">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/legal/privacy" className="underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}

const CONNECT = [
  { name: "GitHub", why: "Push generated repos" },
  { name: "Anthropic", why: "Claude and Claude Code" },
  { name: "OpenAI", why: "ChatGPT models" },
  { name: "Figma", why: "Design files and tokens" },
  { name: "Lovable", why: "App scaffolds" },
  { name: "Base44", why: "Managed-backend MVPs" },
];

/** Optional 60-second onboarding: connect accounts, pick a default mode, launch. */
function Onboarding({ step, setStep }: { step: number; setStep: (n: number) => void }) {
  const [mode, setMode] = React.useState<Mode>(DEFAULT_PREFS.mode);
  React.useEffect(() => setMode(loadPreferences().mode), []);

  return (
    <div className="w-full max-w-lg">
      <div className="mb-6 flex items-center gap-2">
        {[1, 2, 3].map((n) => (
          <span key={n} className={cn("h-1 flex-1 rounded-full transition-colors", n <= step ? "bg-accent" : "bg-muted")} />
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}>
          {step === 1 && (
            <>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/50">01 / 03 · optional</p>
              <h1 className="mt-2 text-[clamp(1.8rem,2.8vw,2.4rem)] font-semibold uppercase leading-[0.95] tracking-[-0.045em]">Connect the AIs you already use</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">Corvane uses your own accounts and keys. You can do this later in the Vault.</p>
              <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                {CONNECT.map((c) => (
                  <li key={c.name}>
                    <Link href="/vault" className="glass flex items-center justify-between rounded-xl px-4 py-3 text-sm">
                      <span>
                        <span className="font-medium">{c.name}</span>
                        <span className="block text-xs text-muted-foreground">{c.why}</span>
                      </span>
                      <ArrowRight className="size-4 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {step === 2 && (
            <>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/50">02 / 03</p>
              <h1 className="mt-2 text-[clamp(1.8rem,2.8vw,2.4rem)] font-semibold uppercase leading-[0.95] tracking-[-0.045em]">How should Corvane spend?</h1>
              <p className="mt-1.5 mb-6 text-sm text-muted-foreground">Your default for new builds. Change it per build any time.</p>
              <ModeSelector value={mode} onChange={setMode} />
            </>
          )}
          {step === 3 && (
            <div className="text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-success/15 text-success">
                <Check className="size-6" />
              </span>
              <h1 className="mt-5 text-[clamp(2rem,3vw,2.8rem)] font-semibold uppercase leading-none tracking-[-0.045em]">You&apos;re <em className="font-[family-name:var(--font-display)] font-normal normal-case">set.</em></h1>
              <p className="mt-1.5 text-sm text-muted-foreground">Describe your first project and Corvane takes it from there.</p>
              <Button asChild className="mt-6">
                <Link href="/new">
                  Start your first build <ArrowRight />
                </Link>
              </Button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      {step < 3 && (
        <div className="mt-8 flex justify-between">
          <Button variant="ghost" onClick={() => setStep(step + 1)}>
            Skip
          </Button>
          <Button
            onClick={() => {
              if (step === 2) savePreferences({ ...loadPreferences(), mode });
              setStep(step + 1);
            }}
          >
            Continue <ArrowRight />
          </Button>
        </div>
      )}
    </div>
  );
}
