import Link from "next/link";

import { Button } from "@/components/ui/button";

// Any URL that doesn't match a page.
export default function NotFound() {
  return (
    <main className="mx-auto grid w-full max-w-xl flex-1 content-center gap-4 px-6 py-24 text-center">
      <p className="font-mono text-xs text-muted-foreground">404</p>
      <h1 className="text-xl font-semibold tracking-[-0.01em]">Page not found</h1>
      <div>
        <Button asChild variant="outline">
          <Link href="/leads">Go to leads</Link>
        </Button>
      </div>
    </main>
  );
}
