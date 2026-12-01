"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

import { FormField } from "@/components/auth/form-field";
import { Notice } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { isAdmin } from "@/lib/roles";
import { loginSchema } from "@/lib/validation/auth";

type FieldErrors = Partial<Record<"email" | "password", string>>;

export function LoginForm() {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    // 1. Validate in the browser first, so obvious mistakes don't need a server round trip.
    const parsed = loginSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      const errors = z.flattenError(parsed.error).fieldErrors;
      setFieldErrors({ email: errors.email?.[0], password: errors.password?.[0] });
      return;
    }
    setFieldErrors({});

    // 2. Ask Better Auth to check the password. On success it sets the session cookie.
    setPending(true);
    const { data, error } = await authClient.signIn.email(parsed.data);
    setPending(false);

    if (error) {
      // A wrong password shows under the password field; anything else (network, server) above
      // the button.
      if (error.status === 401) {
        setFieldErrors({ password: "Email or password is incorrect." });
      } else {
        setFormError(error.message ?? "Login failed. Please try again.");
      }
      return;
    }

    // 3. Admins start on the team dashboard, workers on search. This only picks the first page:
    //    the admin pages check the role on the server themselves.
    //    refresh() makes server components re-read the new cookie.
    router.push(isAdmin(data?.user.role) ? "/admin/team" : "/search");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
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
        autoComplete="current-password"
        error={fieldErrors.password}
      />
      {formError && <Notice tone="error">{formError}</Notice>}
      <Button
        type="submit"
        disabled={pending}
        // Dark, full-width button: the login screen's one strong action.
        className="mt-3 h-11 w-full bg-foreground text-background hover:bg-foreground/85"
      >
        {pending ? "Logging in..." : "Log in now"}
      </Button>
    </form>
  );
}
