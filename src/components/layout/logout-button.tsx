"use client";

import { LogOutIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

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
      <LogOutIcon aria-hidden="true" />
      {/* Icon only on phones; the text stays readable to screen readers. */}
      <span className="max-md:sr-only">{pending ? "Logging out..." : "Log out"}</span>
    </Button>
  );
}
