import { Initials } from "@/components/layout/brand";
import { LogoutButton } from "@/components/layout/logout-button";
import { initialsOf } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";

// Bottom of the sidebar: who is logged in, and Log out.
// Reads the session, so it renders behind a <Suspense> boundary in the app layout.
export async function UserMenu() {
  const user = await getCurrentUser();
  return (
    <div className="flex items-center gap-2 md:flex-col md:items-stretch">
      <div className="flex min-w-0 items-center gap-2">
        <Initials text={initialsOf(user.name || user.email)} className="size-[26px]" />
        <div className="hidden min-w-0 flex-col md:flex">
          <span className="truncate text-[13px] font-medium">{user.name}</span>
          <span className="truncate text-xs text-muted-foreground">{user.email}</span>
        </div>
      </div>
      <div className="md:flex md:justify-end">
        <LogoutButton />
      </div>
    </div>
  );
}

export function UserMenuSkeleton() {
  return <div className="h-[26px] w-40 animate-pulse rounded-md bg-muted md:h-16 md:w-full" />;
}
