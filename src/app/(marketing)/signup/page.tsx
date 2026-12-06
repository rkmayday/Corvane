import type { Metadata } from "next";
import { AuthCard } from "@/components/site/auth-card";
import { AuthShell } from "@/components/site/auth-shell";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <AuthShell src="/arctic/igloo.jpg" kicker="Sign up" line="Start" accent="building.">
      <AuthCard mode="signup" />
    </AuthShell>
  );
}
