import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Create account · Warmline" };

export default function SignupPage() {
  return (
    <AuthCard
      title="Create account"
      subtitle="Everyone on the team sees the same leads."
      footer={{ text: "Already have an account?", linkText: "Log in", href: "/login" }}
    >
      <SignupForm />
    </AuthCard>
  );
}
