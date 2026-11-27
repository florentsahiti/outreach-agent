"use client";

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
    <Button variant="ghost" size="sm" onClick={handleLogout} disabled={pending}>
      {pending ? "Logging out..." : "Log out"}
    </Button>
  );
}
