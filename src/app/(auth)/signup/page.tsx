import type { Metadata } from "next";
import Link from "next/link";

import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Sign up · Outreach Agent" };

export default function SignupPage() {
  return (
    <>
      <h1 className="font-serif text-2xl tracking-tight">Create an account</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Everyone on the team sees the same leads.
      </p>
      <SignupForm />
      <p className="mt-6 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </>
  );
}
