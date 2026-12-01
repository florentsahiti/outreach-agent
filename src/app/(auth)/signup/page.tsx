import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Create account · Warmline" };

export default function SignupPage() {
  return (
    <AuthCard
      title="Create your account"
      prompt={{ text: "Already have an account?", linkText: "Log in.", href: "/login" }}
    >
      <SignupForm />
    </AuthCard>
  );
}
