import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/lib/auth";
import { isAdmin, ROLES, type Role } from "@/lib/roles";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

// The one place server code asks "who is logged in?". Checks the session cookie against the
// database and sends logged-out (or expired) users to /login.
// cache() makes it run at most once per request, however many components call it.
export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }

  // Only return what the UI needs, never the raw session or token.
  const { id, email, name, role } = session.user;
  return { id, email, name, role: isAdmin(role) ? ROLES.ADMIN : ROLES.WORKER };
});

// For admin-only pages and actions. A worker gets a plain 404, so the admin area doesn't
// even reveal that it exists.
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!isAdmin(user.role)) notFound();
  return user;
}
