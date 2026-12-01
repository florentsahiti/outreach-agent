"use client";

import { useActionState } from "react";

import {
  createMemberAction,
  type MemberFormState,
  setPasswordAction,
  updateMemberAction,
} from "@/app/(app)/admin/team/actions";
import { Notice } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_LABELS, ROLES, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

const initialState: MemberFormState = { error: null };

type Member = { id: string; name: string; email: string; role: Role };

// Add a member (no `member`) or edit one. The password field only shows when adding: an
// existing member's password is changed with PasswordForm below.
export function MemberForm({ member, isSelf = false }: { member?: Member; isSelf?: boolean }) {
  const [state, formAction, pending] = useActionState(
    member ? updateMemberAction : createMemberAction,
    initialState,
  );
  const errors = state.fieldErrors ?? {};
  // After an error, the fields show what was typed (see MemberFormState.values).

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {member && <input type="hidden" name="userId" value={member.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" name="name" error={errors.name}>
          <Input
            id="name"
            name="name"
            defaultValue={state.values?.name ?? member?.name}
            autoComplete="off"
          />
        </Field>
        <Field label="Work email" name="email" error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={state.values?.email ?? member?.email}
            autoComplete="off"
          />
        </Field>
        {!member && (
          <Field
            label="Temporary password"
            name="password"
            error={errors.password}
            hint="At least 8 characters. Share it with them privately."
          >
            <Input id="password" name="password" type="password" autoComplete="new-password" />
          </Field>
        )}
        <Field
          label="Role"
          name="role"
          error={errors.role}
          hint={isSelf ? "You can't change your own role." : "Admins can also manage the team."}
        >
          <RoleSelect
            defaultValue={(state.values?.role as Role | undefined) ?? member?.role ?? ROLES.WORKER}
            disabled={isSelf}
          />
          {/* A disabled select isn't submitted, so send the current role along. */}
          {isSelf && <input type="hidden" name="role" value={member?.role} />}
        </Field>
      </div>

      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.saved && !pending && <Notice tone="info">Saved.</Notice>}

      <div>
        <Button type="submit" disabled={pending}>
          {pending && <Spinner />}
          {pending ? "Saving…" : member ? "Save changes" : "Add member"}
        </Button>
      </div>
    </form>
  );
}

// Sets a new password for someone who forgot theirs (there's no email reset in this app).
export function PasswordForm({ memberId }: { memberId: string }) {
  const [state, formAction, pending] = useActionState(setPasswordAction, initialState);
  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="userId" value={memberId} />
      <div className="min-w-56 flex-1">
        <Field label="New password" name="new-password" error={state.fieldErrors?.password}>
          <Input id="new-password" name="password" type="password" autoComplete="new-password" />
        </Field>
      </div>
      <Button type="submit" variant="outline" disabled={pending}>
        {pending && <Spinner />}
        {pending ? "Saving…" : "Set password"}
      </Button>
      {state.error && (
        <Notice tone="error" className="w-full">
          {state.error}
        </Notice>
      )}
      {state.saved && !pending && (
        <Notice tone="info" className="w-full">
          Password changed. Share it with them privately.
        </Notice>
      )}
    </form>
  );
}

function RoleSelect({ defaultValue, disabled }: { defaultValue: Role; disabled?: boolean }) {
  return (
    <select
      id="role"
      name="role"
      defaultValue={defaultValue}
      disabled={disabled}
      className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-tint disabled:opacity-60"
    >
      {Object.values(ROLES).map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]}
        </option>
      ))}
    </select>
  );
}

function Field({
  label,
  name,
  error,
  hint,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name} className="text-[13px]">
        {label}
      </Label>
      {children}
      {note && (
        <p className={cn("text-xs", error ? "text-destructive" : "text-muted-foreground")}>
          {note}
        </p>
      )}
    </div>
  );
}
