import { cn } from "@/lib/utils";

// The frame every logged-in page sits in: left aligned, capped width, same padding everywhere.
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <main
      className={cn("flex w-full max-w-[1160px] flex-col gap-4 px-4 pt-6 pb-12 sm:px-8", className)}
    >
      {children}
    </main>
  );
}

// Page title (20px semibold), one line of explanation, and optional actions on the right.
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 pb-1">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="text-xl leading-7 font-semibold tracking-[-0.01em]">{title}</h1>
        {description && (
          <p className="text-[13px] leading-5 text-muted-foreground">{description}</p>
        )}
      </div>
      {actions}
    </header>
  );
}

// White bordered panel (8px radius). Shadows are only for things that float.
export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-lg border bg-card", className)}>{children}</div>;
}

// Colored notice line: errors, warnings (sample data, demo mode) and plain info.
export function Notice({
  tone,
  children,
  className,
}: {
  tone: "error" | "warning" | "info";
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    error: "border-destructive/30 bg-destructive-soft text-destructive",
    warning: "border-warning-border bg-warning-soft text-warning-foreground",
    info: "border-tint-border bg-tint text-primary",
  };
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-md border px-3 py-2 text-[13px]", tones[tone], className)}
    >
      {children}
    </p>
  );
}
