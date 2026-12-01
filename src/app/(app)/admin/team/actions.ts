"use server";

import { isAPIError } from "better-auth/api";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { isAdmin } from "@/lib/roles";
import { getCurrentUser } from "@/lib/session";
import { createMemberSchema, passwordSchema, updateMemberSchema } from "@/lib/validation/admin";

// Admin-only actions for the team pages. Two layers of protection: each action checks the
// role itself, and the Better Auth admin endpoints it calls check it again from the session
// (that's why `headers` is passed along).

export type MemberFormState = {
  error: string | null;
  fieldErrors?: Partial<Record<"name" | "email" | "password" | "role", string>>;
  saved?: boolean;
  // What was typed, sent back on errors: React resets a form after its action runs, and the
  // fields use these as their default values so nothing has to be typed again.
  values?: { name: string; email: string; role: string };
};

const userIdSchema = z.string().min(1).max(100);

const NOT_ALLOWED: MemberFormState = { error: "Only admins can manage the team." };

// Runs an admin call. Better Auth reports problems (email taken, can't ban yourself...) as
// APIError with a readable message, which goes back to the form. Anything else is logged.
async function attempt(label: string, work: () => Promise<void>): Promise<MemberFormState> {
  try {
    await work();
    refresh();
    return { error: null, saved: true };
  } catch (error) {
    if (isAPIError(error)) {
      return { error: error.body?.message ?? error.message ?? "That didn't work." };
    }
    console.error(`[admin] ${label} failed:`, error);
    return { error: "Something went wrong. Please try again." };
  }
}

function typedValues(formData: FormData): MemberFormState["values"] {
  const get = (key: string) => String(formData.get(key) ?? "");
  return { name: get("name"), email: get("email"), role: get("role") };
}

function fieldErrors(error: z.ZodError): MemberFormState["fieldErrors"] {
  const flat = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  return {
    name: flat.name?.[0],
    email: flat.email?.[0],
    password: flat.password?.[0],
    role: flat.role?.[0],
  };
}

export async function createMemberAction(
  _prev: MemberFormState,
  formData: FormData,
): Promise<MemberFormState> {
  const user = await getCurrentUser();
  if (!isAdmin(user.role)) return NOT_ALLOWED;

  const values = typedValues(formData);
  const parsed = createMemberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: null, fieldErrors: fieldErrors(parsed.error), values };

  let newId = "";
  const state = await attempt("create member", async () => {
    const { user: created } = await auth.api.createUser({
      body: parsed.data,
      headers: await headers(),
    });
    newId = created.id;
  });
  if (state.error) return { ...state, values };

  // redirect() works by throwing, so it stays outside attempt()'s try/catch.
  redirect(`/admin/team/${newId}?created=1`);
}

export async function updateMemberAction(
  _prev: MemberFormState,
  formData: FormData,
): Promise<MemberFormState> {
  const user = await getCurrentUser();
  if (!isAdmin(user.role)) return NOT_ALLOWED;

  const userId = userIdSchema.safeParse(formData.get("userId"));
  if (!userId.success) return { error: "Invalid member" };

  const values = typedValues(formData);
  const parsed = updateMemberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: null, fieldErrors: fieldErrors(parsed.error), values };

  // An admin can't remove their own admin role: the team could end up with no admin at all.
  if (userId.data === user.id && parsed.data.role !== user.role) {
    return { error: null, fieldErrors: { role: "You can't change your own role." }, values };
  }

  const state = await attempt("update member", async () => {
    const requestHeaders = await headers();
    await auth.api.adminUpdateUser({
      body: { userId: userId.data, data: { name: parsed.data.name, email: parsed.data.email } },
      headers: requestHeaders,
    });
    await auth.api.setRole({
      body: { userId: userId.data, role: parsed.data.role },
      headers: requestHeaders,
    });
  });
  return state.error ? { ...state, values } : state;
}

export async function setPasswordAction(
  _prev: MemberFormState,
  formData: FormData,
): Promise<MemberFormState> {
  const user = await getCurrentUser();
  if (!isAdmin(user.role)) return NOT_ALLOWED;

  const userId = userIdSchema.safeParse(formData.get("userId"));
  if (!userId.success) return { error: "Invalid member" };

  const password = passwordSchema.safeParse(formData.get("password"));
  if (!password.success) {
    return { error: null, fieldErrors: { password: password.error.issues[0]?.message } };
  }

  return attempt("set password", async () => {
    await auth.api.setUserPassword({
      body: { userId: userId.data, newPassword: password.data },
      headers: await headers(),
    });
  });
}

// "Delete" in this app means deactivate: the person can't log in any more (and is logged out
// everywhere), but their searches, approvals and stats stay. Reactivating undoes it.
export async function setActiveAction(
  _prev: MemberFormState,
  formData: FormData,
): Promise<MemberFormState> {
  const user = await getCurrentUser();
  if (!isAdmin(user.role)) return NOT_ALLOWED;

  const userId = userIdSchema.safeParse(formData.get("userId"));
  if (!userId.success) return { error: "Invalid member" };
  if (userId.data === user.id) return { error: "You can't deactivate your own account." };

  const activate = formData.get("active") === "true";
  return attempt(activate ? "reactivate" : "deactivate", async () => {
    const requestHeaders = await headers();
    if (activate) {
      await auth.api.unbanUser({ body: { userId: userId.data }, headers: requestHeaders });
    } else {
      await auth.api.banUser({
        body: { userId: userId.data, banReason: `Deactivated by ${user.email}` },
        headers: requestHeaders,
      });
    }
  });
}
