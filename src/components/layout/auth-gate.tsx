import { getCurrentUser } from "@/lib/session";

// Sends logged-out visitors to /login (getCurrentUser() redirects when there is no valid
// session). This is for the user experience only, NOT the data guard: Next renders a layout
// and its page in parallel, so every component that reads data calls getCurrentUser() or
// requireAdmin() itself.
export async function AuthGate({ children }: { children: React.ReactNode }) {
  await getCurrentUser();
  return <>{children}</>;
}
