import { Brand } from "@/components/layout/brand";

const STEPS = [
  "Search public posts on Bluesky and Mastodon.",
  "Review each life event and the drafted reply.",
  "Copy the reply and send it yourself. Nothing is posted for you.",
];

// Shared frame for /login and /signup: a top bar, the form card, and a short "How it works"
// so a new visitor knows what the tool does (and doesn't do) before signing in.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex h-13 items-center border-b bg-card px-4 sm:px-6">
        <Brand href="/login" tagline="Social listening for insurance agents" />
      </header>
      <main className="flex flex-1 flex-wrap items-start gap-6 px-4 py-10 sm:px-[clamp(16px,8vw,120px)] sm:py-16">
        <div className="w-full max-w-[380px] rounded-lg border bg-card p-6">{children}</div>
        <section
          aria-labelledby="how-it-works"
          className="flex max-w-[340px] flex-[1_1_260px] flex-col gap-2.5 pt-1.5"
        >
          <h2 id="how-it-works" className="text-[13px] font-semibold">
            How it works
          </h2>
          <ol className="flex flex-col gap-2.5">
            {STEPS.map((step, i) => (
              <li
                key={step}
                className="flex gap-2.5 text-[13px] leading-[19px] text-foreground-soft"
              >
                <span className="w-4 shrink-0 font-mono text-xs text-muted-foreground">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
