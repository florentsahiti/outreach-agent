"use client";

import { LogOutIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  // Next keeps a page you leave alive but hidden (React <Activity>), with its state. Without
  // this, the sidebar would still say "Logging out..." when you log back in. The cleanup runs
  // when the page is hidden (or the button unmounts), so it comes back as a fresh "Log out".
  useLayoutEffect(() => () => setPending(false), []);

  async function handleLogout() {
    setPending(true);
    // Deletes the session in the database and clears the cookie.
    const { error } = await authClient.signOut();
    if (error) {
      setPending(false);
      toast.error("Could not log out. Please try again.");
      return;
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleLogout}
      disabled={pending}
      className="h-7 px-2 text-[13px]"
    >
      {pending ? <Spinner /> : <LogOutIcon aria-hidden="true" />}
      {/* Icon only on phones; the text stays readable to screen readers. */}
      <span className="max-md:sr-only">{pending ? "Logging out…" : "Log out"}</span>
    </Button>
  );
}
