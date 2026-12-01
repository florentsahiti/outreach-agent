import { cn } from "@/lib/utils";

// A keyboard key, like the "A" next to Approve. Hidden from screen readers when it's only a
// visual hint on a button (the button's text already says what it does).
export function Kbd({
  children,
  className,
  hint = false,
}: {
  children: React.ReactNode;
  className?: string;
  hint?: boolean;
}) {
  return (
    <kbd
      aria-hidden={hint || undefined}
      className={cn(
        "inline-flex h-[18px] min-w-4 items-center justify-center rounded-sm border bg-subtle px-1 font-mono text-[11px] font-normal text-muted-foreground",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
