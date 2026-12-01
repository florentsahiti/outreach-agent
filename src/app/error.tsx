"use client"; // error boundaries must be Client Components

import { ErrorState } from "@/components/layout/error-state";

// Catches errors one level up: in the (app) and (auth) LAYOUTS themselves (for example the
// session check when the database is down). An error.tsx never catches errors from the layout
// in its own folder, only from what's below it, so this second boundary is needed.
export default function RootError(props: { error: unknown; retry: () => void }) {
  return <ErrorState {...props} />;
}
