import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Log in · Warmline" };

export default function LoginPage() {
  return (
    <AuthCard
      title="Log in"
      subtitle="Use your agency email."
      footer={{ text: "No account yet?", linkText: "Create one", href: "/signup" }}
    >
      <LoginForm />
    </AuthCard>
  );
}
