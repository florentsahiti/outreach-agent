"use client"; // error boundaries must be Client Components

import { ErrorState } from "@/components/layout/error-state";

// Catches errors in the (app) PAGES (search, leads...). The header stays, because this boundary
// sits inside the (app) layout.
export default function AppError(props: { error: unknown; retry: () => void }) {
  return <ErrorState {...props} />;
}
