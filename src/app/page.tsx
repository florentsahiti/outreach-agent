import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <h1 className="text-3xl font-semibold tracking-tight">Social Listening Outreach Agent</h1>
      <p className="leading-relaxed text-muted-foreground">
        Find public posts about life events, let AI classify them and draft a thoughtful reply, then
        review every message yourself. Nothing is ever sent automatically.
      </p>
      <div className="flex gap-3">
        <Button asChild>
          <Link href="/search">Start a search</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/leads">View leads</Link>
        </Button>
      </div>
    </main>
  );
}
