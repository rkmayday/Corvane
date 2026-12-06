import type { Metadata } from "next";
import { AuthCard } from "@/components/site/auth-card";
import { AuthShell } from "@/components/site/auth-shell";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthShell src="/arctic/aurora-arc.jpg" kicker="Log in" line="Welcome" accent="back.">
      <AuthCard mode="login" />
    </AuthShell>
  );
}
