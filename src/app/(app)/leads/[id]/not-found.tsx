import Link from "next/link";

import { Button } from "@/components/ui/button";

// Shown when /leads/[id] calls notFound() (an unknown or deleted lead).
export default function LeadNotFound() {
  return (
    <main className="mx-auto grid w-full max-w-xl gap-4 px-6 py-24 text-center">
      <h1 className="text-xl font-semibold tracking-[-0.01em]">Lead not found</h1>
      <p className="text-sm text-muted-foreground">
        This lead doesn&apos;t exist, or it was removed.
      </p>
      <div>
        <Button asChild variant="outline">
          <Link href="/leads">Back to all leads</Link>
        </Button>
      </div>
    </main>
  );
}
