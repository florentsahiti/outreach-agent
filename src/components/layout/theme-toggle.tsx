"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "light", label: "Light theme", icon: SunIcon },
  { value: "dark", label: "Dark theme", icon: MoonIcon },
] as const;

// True only in the browser. The server can't know the saved theme (it lives in localStorage),
// so the pressed state is only shown after hydration, avoiding a mismatch.
function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

// The Light / Dark switch at the bottom of the sidebar. next-themes stores the choice in
// localStorage and sets class="dark" on <html>, which switches every color variable at once.
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const isClient = useIsClient();

  return (
    <div
      role="group"
      aria-label="Theme"
      // Hidden in the phone top bar, which has no room for it.
      className="hidden gap-0.5 rounded-md bg-secondary p-0.5 md:inline-flex"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = isClient && resolvedTheme === value;
        return (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={active}
            onClick={() => setTheme(value)}
            className={cn(
              "inline-flex h-6 w-7 items-center justify-center rounded-sm transition-colors duration-100",
              active
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
