import type { Metadata } from "next";
import { AuthCard } from "@/components/site/auth-card";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <div className="backdrop flex min-h-[calc(100dvh-4rem)] items-center justify-center px-4 py-16">
      <AuthCard mode="signup" />
    </div>
  );
}
