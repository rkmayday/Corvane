import type { Metadata } from "next";
import { AuthCard } from "@/components/site/auth-card";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="backdrop flex min-h-[calc(100dvh-4rem)] items-center justify-center px-4 py-16">
      <AuthCard mode="login" />
    </div>
  );
}
