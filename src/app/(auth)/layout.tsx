import Link from "next/link";

// Shared frame for /login and /signup: a small centered card on the warm background.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <Link href="/" className="mb-8 font-serif text-xl tracking-tight">
        Outreach Agent
      </Link>
      <div className="w-full max-w-sm rounded-lg border bg-card p-8">{children}</div>
    </main>
  );
}
