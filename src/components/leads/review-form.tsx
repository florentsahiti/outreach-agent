"use client";

import { CheckIcon, RefreshCwIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { regenerateDraftAction, reviewAction } from "@/app/(app)/leads/actions";
import { Kbd } from "@/components/layout/kbd";
import { Notice } from "@/components/layout/page";
import { useLeadStatus } from "@/components/leads/lead-status";
import { showStatusToast } from "@/components/leads/status-toast";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { MAX_MESSAGE_LENGTH } from "@/lib/validation/leads";

type ReviewFormProps = {
  postId: string;
  draft: string;
  sensitive: boolean;
  canDraft: boolean;
  hasDraft: boolean;
  // Where Reject goes next: the next lead in the queue, or the list.
  nextHref: string;
};

// Shown while a lead is NEW: edit the draft, then Approve, Regenerate or Reject.
// The parent gives it key={draftId}, so a regenerated draft resets the textarea.
// The buttons carry data-shortcut="a|g|r": the keyboard shortcuts just click them, so a
// shortcut can never do something the button couldn't (disabled stays disabled).
export function ReviewForm({
  postId,
  draft,
  sensitive,
  canDraft,
  hasDraft,
  nextHref,
}: ReviewFormProps) {
  const router = useRouter();
  const { setOptimistic } = useLeadStatus();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"approve" | "reject" | "regenerate" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState(draft);
  const [confirmed, setConfirmed] = useState(false);

  const length = message.trim().length;
  const canApprove = length > 0 && length <= MAX_MESSAGE_LENGTH && (!sensitive || confirmed);

  function decide(decision: "approve" | "reject") {
    const formData = new FormData(formRef.current!);
    formData.set("decision", decision);
    setError(null);
    setBusy(decision);
    startTransition(async () => {
      // Show the outcome right away; it's undone automatically if the server refuses.
      setOptimistic(
        decision === "approve"
          ? { status: "APPROVED", finalMessage: message.trim() }
          : { status: "REJECTED" },
      );
      const result = await reviewAction({ error: null }, formData);
      setBusy(null);
      if (result.error || !result.changed) {
        setError(result.error ?? "Something went wrong. Please try again.");
        return;
      }
      showStatusToast(router, postId, result.changed);
      // Rejected: nothing left to do here, move on. Approved: stay, to copy the reply.
      if (decision === "reject") router.push(nextHref);
    });
  }

  function regenerate() {
    // A new draft replaces the text box, so don't throw away someone's edits without asking.
    if (message !== draft && !window.confirm("Write a new draft? Your edits will be lost.")) return;
    const formData = new FormData();
    formData.set("postId", postId);
    setError(null);
    setBusy("regenerate");
    startTransition(async () => {
      const result = await regenerateDraftAction({ error: null }, formData);
      setBusy(null);
      if (result.error) setError(result.error);
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        if (canApprove && !pending) decide("approve");
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="postId" value={postId} />

      {sensitive && (
        <div className="flex flex-col gap-2.5 rounded-md border border-warning-border bg-warning-soft px-3.5 py-3 text-[13px] text-warning-foreground">
          <p className="flex gap-2">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              <strong className="font-semibold">Sensitive post.</strong> Condolences only. Keep it
              short and never mention insurance or any offer.
            </span>
          </p>
          <div className="flex items-center gap-2 pl-6">
            <Checkbox
              id="confirmSensitive"
              checked={confirmed}
              onCheckedChange={(value) => setConfirmed(value === true)}
            />
            {/* Plain hidden input so the server gets the confirmation with the form. */}
            {confirmed && <input type="hidden" name="confirmSensitive" value="on" />}
            <Label
              htmlFor="confirmSensitive"
              className="text-[13px] font-normal text-warning-foreground"
            >
              I&apos;ve read the post and this reply contains no sales message.
            </Label>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="message" className="text-[13px]">
          Reply draft
        </Label>
        <Textarea
          id="message"
          name="message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={6}
          placeholder="Write the reply you'll post yourself…"
          className="text-sm leading-relaxed"
        />
        <p
          className={cn(
            "text-right font-mono text-xs tabular-nums",
            length > MAX_MESSAGE_LENGTH ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {length} / {MAX_MESSAGE_LENGTH}
        </p>
      </div>

      {error && <Notice tone="error">{error}</Notice>}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" data-shortcut="a" disabled={pending || !canApprove}>
          {busy === "approve" ? <Spinner /> : <CheckIcon aria-hidden="true" />}
          {busy === "approve" ? "Approving…" : "Approve"}
          <Kbd hint className="border-white/30 bg-white/15 text-primary-foreground">
            A
          </Kbd>
        </Button>
        {canDraft && (
          <Button
            type="button"
            variant="outline"
            data-shortcut="g"
            disabled={pending}
            onClick={regenerate}
          >
            {busy === "regenerate" ? <Spinner /> : <RefreshCwIcon aria-hidden="true" />}
            {busy === "regenerate" ? "Writing…" : hasDraft ? "Regenerate" : "Generate draft"}
            <Kbd hint>G</Kbd>
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          data-shortcut="r"
          disabled={pending}
          onClick={() => decide("reject")}
        >
          {busy === "reject" ? <Spinner /> : <XIcon aria-hidden="true" />}
          {busy === "reject" ? "Rejecting…" : "Reject"}
          <Kbd hint>R</Kbd>
        </Button>
      </div>
    </form>
  );
}
