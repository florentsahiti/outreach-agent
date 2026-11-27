import { getCurrentUser } from "@/lib/session";

// Renders the page only after the session is confirmed against the database.
// getCurrentUser() redirects to /login when there is no valid session.
export async function AuthGate({ children }: { children: React.ReactNode }) {
  await getCurrentUser();
  return <>{children}</>;
}
