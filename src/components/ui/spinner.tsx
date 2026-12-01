import { Loader2Icon } from "lucide-react";

import { cn } from "@/lib/utils";

// The small spinning circle used inside buttons while something is saving or loading.
// It takes the place of the button's icon, so the button doesn't change width.
// Decorative: the button's text ("Saving…", "Logging in…") tells screen readers what's going on.
export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2Icon
      aria-hidden="true"
      className={cn("animate-spin motion-reduce:animate-[spin_2s_linear_infinite]", className)}
    />
  );
}
