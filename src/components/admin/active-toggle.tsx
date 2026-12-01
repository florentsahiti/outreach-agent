"use client";

import { useActionState } from "react";

import { type MemberFormState, setActiveAction } from "@/app/(app)/admin/team/actions";
import { Notice } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

const initialState: MemberFormState = { error: null };

// Deactivate (the app's "delete") or reactivate a member. Asks first before deactivating,
// since it logs them out immediately.
export function ActiveToggle({
  memberId,
  name,
  active,
}: {
  memberId: string;
  name: string;
  active: boolean;
}) {
  const [state, formAction, pending] = useActionState(setActiveAction, initialState);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (
          active &&
          !window.confirm(`Deactivate ${name}? They'll be logged out and can't log in.`)
        ) {
          event.preventDefault();
        }
      }}
      className="flex flex-col items-start gap-2"
    >
      <input type="hidden" name="userId" value={memberId} />
      <input type="hidden" name="active" value={String(!active)} />
      {active ? (
        <Button
          type="submit"
          variant="outline"
          disabled={pending}
          className="text-destructive hover:text-destructive"
        >
          {pending && <Spinner />}
          {pending ? "Deactivating…" : "Deactivate member"}
        </Button>
      ) : (
        <Button type="submit" disabled={pending}>
          {pending && <Spinner />}
          {pending ? "Reactivating…" : "Reactivate member"}
        </Button>
      )}
      {state.error && <Notice tone="error">{state.error}</Notice>}
    </form>
  );
}
