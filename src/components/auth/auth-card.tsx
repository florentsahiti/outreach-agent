import Link from "next/link";

// The inside of the login / signup card: title, one-line subtitle, the form, and the link to
// the other page under a divider.
export function AuthCard({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  footer: { text: string; linkText: string; href: string };
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-[18px]">
      <div>
        <h1 className="text-lg leading-[26px] font-semibold">{title}</h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{subtitle}</p>
      </div>
      {children}
      <p className="border-t pt-3.5 text-[13px] text-muted-foreground">
        {footer.text}{" "}
        <Link href={footer.href} className="font-medium text-primary hover:text-primary-hover">
          {footer.linkText}
        </Link>
      </p>
    </div>
  );
}
