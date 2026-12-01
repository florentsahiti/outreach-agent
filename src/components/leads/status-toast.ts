"use client";

import type { useRouter } from "next/navigation";
import { toast } from "sonner";

import { undoAction } from "@/app/(app)/leads/actions";
import type { LeadStatus } from "@/generated/prisma/enums";

const MESSAGES: Partial<Record<LeadStatus, string>> = {
  APPROVED: "Lead approved",
  REJECTED: "Lead rejected",
  CONTACTED: "Marked as contacted",
  REPLIED: "Marked as replied",
  WON: "Marked as won",
  LOST: "Marked as not interested",
};

type Router = ReturnType<typeof useRouter>;

// After a status change: a 4-second toast with an Undo button. Undo asks the server to revert
// (only allowed for the same person, within a minute), then goes back to the lead.
export function showStatusToast(router: Router, postId: string, status: LeadStatus) {
  toast.success(MESSAGES[status] ?? "Saved", {
    duration: 4000,
    action: {
      label: "Undo",
      onClick: async () => {
        const result = await undoAction(postId, status);
        if (result.error) {
          toast.error(result.error);
          return;
        }
        toast("Change undone");
        router.push(`/leads/${postId}`);
        router.refresh();
      },
    },
  });
}
