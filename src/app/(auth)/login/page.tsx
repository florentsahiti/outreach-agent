import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Log in · Warmline" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Welcome back!"
      // No sign-up link: accounts are created by an admin on the Team page.
      subtitle="No account yet? Ask your team admin to add you."
    >
      <LoginForm />
    </AuthCard>
  );
}
