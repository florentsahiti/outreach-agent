// The right half of the login screen: big title, one line under it, then the form.
export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-[28px] leading-9 font-bold tracking-[-0.01em]">{title}</h1>
        <p className="text-[13px] text-muted-foreground">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
