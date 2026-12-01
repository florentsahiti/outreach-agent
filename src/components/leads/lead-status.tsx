"use client";

import { createContext, use, useOptimistic } from "react";

import { StatusBadge } from "@/components/leads/status-badge";
import type { LeadStatus } from "@/generated/prisma/enums";

type LeadState = { status: LeadStatus; finalMessage: string | null };

type LeadStatusContext = {
  state: LeadState;
  // Call inside a transition, right before the server action: the page shows the new status
  // at once. When the transition ends (server answered and the page refreshed), the real data
  // takes over; if the action failed, the old status simply comes back.
  setOptimistic: (patch: Partial<LeadState>) => void;
};

const Context = createContext<LeadStatusContext | null>(null);

// Wraps the review page. Gets the real status from the server; every status button on the
// page reads and updates it through this context, so the badge and the reply area change
// together and instantly, instead of after the ~2-3 s server refresh.
export function LeadStatusProvider({
  status,
  finalMessage,
  children,
}: LeadState & { children: React.ReactNode }) {
  const [state, setOptimistic] = useOptimistic<LeadState, Partial<LeadState>>(
    { status, finalMessage },
    (current, patch) => ({ ...current, ...patch }),
  );
  return <Context value={{ state, setOptimistic }}>{children}</Context>;
}

export function useLeadStatus(): LeadStatusContext {
  const context = use(Context);
  if (!context) throw new Error("useLeadStatus must be used inside <LeadStatusProvider>");
  return context;
}

// The status badge in the post panel, following the optimistic status.
export function LiveStatusBadge() {
  return <StatusBadge status={useLeadStatus().state.status} />;
}
