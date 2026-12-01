import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type FormFieldProps = {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  error?: string;
  hint?: string;
};

// Label + soft input (gray fill, line underneath) + error or hint, wired together for screen
// readers (aria-invalid, aria-describedby). The error replaces the hint when there is one.
// The label stays visible on purpose: a placeholder alone disappears while you type.
export function FormField({
  name,
  label,
  type = "text",
  autoComplete,
  placeholder,
  error,
  hint,
}: FormFieldProps) {
  const noteId = `${name}-note`;
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={name} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? noteId : undefined}
        className={cn(
          "h-11 w-full rounded-t-md border-0 border-b-2 border-input bg-background px-3 text-sm transition-colors duration-100 outline-none placeholder:text-muted-foreground/70",
          "focus-visible:border-foreground focus-visible:bg-secondary",
          "aria-invalid:border-destructive",
        )}
      />
      {note && (
        <p
          id={noteId}
          className={error ? "text-xs text-destructive" : "text-xs text-muted-foreground"}
        >
          {note}
        </p>
      )}
    </div>
  );
}
