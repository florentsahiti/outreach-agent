import { LogoutButton } from "@/components/layout/logout-button";
import { getCurrentUser } from "@/lib/session";

// Reads the session, so it renders behind a <Suspense> boundary in the app layout.
export async function UserMenu() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center gap-2">
      <span className="hidden font-mono text-xs text-muted-foreground sm:inline">{user.email}</span>
      <LogoutButton />
    </div>
  );
}
