"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

import { FormField } from "@/components/auth/form-field";
import { Notice } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { signupSchema } from "@/lib/validation/auth";

type FieldErrors = Partial<Record<"name" | "email" | "password", string>>;

export function SignupForm() {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = signupSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      const errors = z.flattenError(parsed.error).fieldErrors;
      setFieldErrors({
        name: errors.name?.[0],
        email: errors.email?.[0],
        password: errors.password?.[0],
      });
      return;
    }
    setFieldErrors({});

    // Better Auth hashes the password, creates the user + account, and (autoSignIn) logs them in.
    // The server checks the same rules again (minPasswordLength in src/lib/auth.ts).
    setPending(true);
    const { error } = await authClient.signUp.email(parsed.data);
    setPending(false);

    if (error) {
      setFormError(
        error.code?.startsWith("USER_ALREADY_EXISTS")
          ? "An account with this email already exists. Try logging in."
          : (error.message ?? "Sign up failed."),
      );
      return;
    }

    router.push("/search");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <FormField name="name" label="Full name" autoComplete="name" error={fieldErrors.name} />
      <FormField
        name="email"
        label="Work email"
        placeholder="you@agency.com"
        type="email"
        autoComplete="email"
        error={fieldErrors.email}
      />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        error={fieldErrors.password}
        hint="At least 8 characters."
      />
      {formError && <Notice tone="error">{formError}</Notice>}
      <Button
        type="submit"
        disabled={pending}
        // Dark, full-width button: the login screen's one strong action.
        className="mt-3 h-11 w-full bg-foreground text-background hover:bg-foreground/85"
      >
        {pending ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
