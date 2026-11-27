import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Log in · Outreach Agent" };

export default function LoginPage() {
  return (
    <>
      <h1 className="font-serif text-2xl tracking-tight">Log in</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Review leads and approve replies.</p>
      <LoginForm />
      <p className="mt-6 text-sm text-muted-foreground">
        No account?{" "}
        <Link href="/signup" className="text-foreground underline underline-offset-4">
          Sign up
        </Link>
      </p>
    </>
  );
}
