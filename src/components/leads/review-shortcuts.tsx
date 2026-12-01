"use client";

import { KeyboardIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Kbd } from "@/components/layout/kbd";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SHORTCUTS: [string, string][] = [
  ["Approve", "A"],
  ["Reject", "R"],
  ["Regenerate reply", "G"],
  ["Copy reply", "C"],
  ["Next lead", "J"],
  ["Previous lead", "K"],
  ["Show shortcuts", "?"],
  ["Close", "Esc"],
];

// Letters that click the button with the matching data-shortcut attribute on the page.
const BUTTON_KEYS = new Set(["a", "r", "g", "c"]);

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

// Keyboard shortcuts for the review page, plus the "Shortcuts" button and help window.
// They're off while typing in the reply (so "a" types an "a"), and with Ctrl/Cmd/Alt held
// (so browser shortcuts like Ctrl+C still work).
export function ReviewShortcuts({
  prevHref,
  nextHref,
}: {
  prevHref: string | null;
  nextHref: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      // Radix dialog handles its own keys (Esc) while it's open.
      if (document.querySelector("[role=dialog]")) return;

      const key = event.key.toLowerCase();
      // "?" is Shift + "/" on most layouts; some tools report only the physical key.
      if (key === "?" || (event.shiftKey && event.code === "Slash")) {
        event.preventDefault();
        setOpen(true);
      } else if (key === "j" && nextHref) {
        router.push(nextHref);
      } else if (key === "k" && prevHref) {
        router.push(prevHref);
      } else if (BUTTON_KEYS.has(key)) {
        const button = document.querySelector<HTMLButtonElement>(`[data-shortcut="${key}"]`);
        if (button && !button.disabled) {
          event.preventDefault();
          button.click();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, prevHref, nextHref]);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        // Phones have no keyboard shortcuts, so no button there.
        className="hidden h-7 px-2 text-[13px] md:inline-flex"
        onClick={() => setOpen(true)}
      >
        <KeyboardIcon aria-hidden="true" />
        Shortcuts
        <Kbd hint>?</Kbd>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-[15px]">Keyboard shortcuts</DialogTitle>
            <DialogDescription className="text-[13px]">
              Shortcuts are off while typing in the reply.
            </DialogDescription>
          </DialogHeader>
          <dl className="flex flex-col">
            {SHORTCUTS.map(([label, key]) => (
              <div
                key={label}
                className="flex items-center justify-between border-t py-2 text-[13px]"
              >
                <dt>{label}</dt>
                <dd>
                  <Kbd>{key}</Kbd>
                </dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </>
  );
}
