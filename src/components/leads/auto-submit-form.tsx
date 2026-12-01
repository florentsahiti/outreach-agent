"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";

// A GET form that also submits itself when a select or checkbox changes, so filters apply at
// once. Text inputs still wait for Enter (submitting on every keystroke would reload the list
// while typing).
// On submit it builds the URL itself, leaving out empty fields (?event=NEW_BABY rather than
// ?q=&status=&event=NEW_BABY), and navigates client-side. Without JavaScript it's still a
// working form.
export function AutoSubmitForm({
  action,
  ...props
}: React.ComponentProps<"form"> & { action: string }) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form
      {...props}
      action={action}
      ref={ref}
      onChange={(event) => {
        const target = event.target as HTMLElement;
        if (
          target instanceof HTMLSelectElement ||
          (target instanceof HTMLInputElement && target.type === "checkbox")
        ) {
          ref.current?.requestSubmit();
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const query = new URLSearchParams();
        for (const [key, value] of new FormData(event.currentTarget)) {
          if (typeof value === "string" && value.trim() !== "") query.append(key, value);
        }
        const qs = query.toString();
        router.push(qs ? `${action}?${qs}` : action);
      }}
    />
  );
}
