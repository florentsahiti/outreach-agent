import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormFieldProps = {
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  error?: string;
  hint?: string;
};

// Label + input + error (or hint) under it, wired together for screen readers
// (aria-invalid, aria-describedby). The error replaces the hint when there is one.
export function FormField({
  name,
  label,
  type = "text",
  autoComplete,
  error,
  hint,
}: FormFieldProps) {
  const noteId = `${name}-note`;
  const note = error ?? hint;
  return (
    <div className="flex flex-col gap-[5px]">
      <Label htmlFor={name} className="text-[13px]">
        {label}
      </Label>
      <Input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? noteId : undefined}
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
