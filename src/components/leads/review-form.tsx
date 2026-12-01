"use client";

import { TriangleAlertIcon } from "lucide-react";
import { useActionState, useState } from "react";

import { type ActionState, reviewAction } from "@/app/(app)/leads/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MAX_MESSAGE_LENGTH } from "@/lib/validation/leads";

const initialState: ActionState = { error: null };

type ReviewFormProps = {
  postId: string;
  draft: string;
  sensitive: boolean;
};

// Shown while a lead is NEW: edit the draft, then Approve or Reject.
// The parent gives it key={draftId}, so a regenerated draft resets the textarea.
export function ReviewForm({ postId, draft, sensitive }: ReviewFormProps) {
  const [state, formAction, pending] = useActionState(reviewAction, initialState);
  const [message, setMessage] = useState(draft);
  const [confirmed, setConfirmed] = useState(false);

  const length = message.trim().length;
  const canApprove = length > 0 && length <= MAX_MESSAGE_LENGTH && (!sensitive || confirmed);

  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="postId" value={postId} />

      <div className="grid gap-2">
        <Label htmlFor="message">Reply</Label>
        <Textarea
          id="message"
          name="message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={5}
          placeholder="Write the reply you'll post yourself..."
          className="leading-relaxed"
        />
        <p
          className={`text-right font-mono text-xs ${length > MAX_MESSAGE_LENGTH ? "text-destructive" : "text-muted-foreground"}`}
        >
          {length}/{MAX_MESSAGE_LENGTH}
        </p>
      </div>

      {sensitive && (
        <div className="grid gap-3 rounded-md border border-warning-border bg-warning-soft px-3.5 py-3 text-[13px] text-warning-foreground">
          <p className="flex gap-2">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" />
            <span>
              <strong className="font-medium">Sensitive post.</strong> This person is going through
              something hard. Only reply with real sympathy, and never mention insurance or any
              offer.
            </span>
          </p>
          <div className="flex items-center gap-2">
            <Checkbox
              id="confirmSensitive"
              checked={confirmed}
              onCheckedChange={(value) => setConfirmed(value === true)}
            />
            {/* Plain hidden input so the server gets the confirmation with the form. */}
            {confirmed && <input type="hidden" name="confirmSensitive" value="on" />}
            <Label htmlFor="confirmSensitive" className="text-[13px] text-warning-foreground">
              I&apos;ve read the post and this reply contains no sales message.
            </Label>
          </div>
        </div>
      )}

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="approve" disabled={pending || !canApprove}>
          Approve
        </Button>
        <Button type="submit" name="decision" value="reject" variant="outline" disabled={pending}>
          Reject
        </Button>
      </div>
    </form>
  );
}
