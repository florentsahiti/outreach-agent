import { Brand } from "@/components/layout/brand";

const STEPS = [
  "Search public posts on Bluesky and Mastodon.",
  "Review each life event and the drafted reply.",
  "Copy the reply and send it yourself. Nothing is posted for you.",
];

// Shared frame for /login and /signup: a split screen. Left, a blue brand panel that says what
// the tool does (and that it never posts for you). Right, the form on white.
// On phones the blue panel is hidden and the brand sits above the form.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <BrandPanel />
      <main className="flex flex-col bg-card px-6 py-10 sm:px-12">
        <div className="mx-auto flex w-full max-w-[360px] flex-1 flex-col">
          <Brand href="/login" />
          <div className="flex flex-1 flex-col justify-center py-12">{children}</div>
        </div>
      </main>
    </div>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-[linear-gradient(160deg,#0a63b3_0%,#004a8a_55%,#03315f_100%)] text-white lg:flex lg:flex-col lg:justify-between lg:px-16 lg:py-14 xl:px-24">
      <CurvedLines />

      <span
        aria-hidden="true"
        className="relative inline-flex size-14 items-center justify-center rounded-xl bg-white text-2xl font-bold text-primary"
      >
        W
      </span>

      <div className="relative flex max-w-md flex-col gap-6">
        <h2 className="text-5xl leading-[1.1] font-bold tracking-[-0.02em]">
          Start warm conversations.
        </h2>
        <p className="text-lg leading-relaxed text-white/85">
          Find people sharing life&apos;s big moments, and reply like a person, not a pitch.
        </p>
        <ol className="mt-2 flex flex-col gap-3">
          {STEPS.map((step, i) => (
            <li key={step} className="flex gap-3 text-[15px] leading-6 text-white/80">
              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-white/30 font-mono text-xs">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>

      <p className="relative text-sm text-white/60">
        Warmline · Public data through official APIs only.
      </p>
    </aside>
  );
}

// Faint concentric arcs in the corner of the blue panel. Decoration only.
function CurvedLines() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 800"
      preserveAspectRatio="xMaxYMid slice"
      className="pointer-events-none absolute inset-0 size-full"
      fill="none"
    >
      {Array.from({ length: 7 }, (_, i) => (
        <circle
          key={i}
          cx="640"
          cy="120"
          r={260 + i * 70}
          stroke="white"
          strokeOpacity={0.12 - i * 0.012}
        />
      ))}
    </svg>
  );
}
