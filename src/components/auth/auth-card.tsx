import Link from "next/link";

// The right half of the login / signup screen: big title, the link to the other page right
// under it, then the form.
export function AuthCard({
  title,
  prompt,
  children,
}: {
  title: string;
  prompt: { text: string; linkText: string; href: string };
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-9 font-bold tracking-[-0.01em]">{title}</h1>
        <p className="text-[13px] text-muted-foreground">
          {prompt.text}{" "}
          <Link
            href={prompt.href}
            className="font-medium text-foreground underline underline-offset-2 hover:text-primary"
          >
            {prompt.linkText}
          </Link>
        </p>
      </div>
      {children}
    </div>
  );
}
