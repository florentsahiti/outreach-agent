import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/lib/auth";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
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
  const { id, email, name } = session.user;
  return { id, email, name };
});
