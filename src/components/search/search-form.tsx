"use client";

import { useActionState, useState } from "react";

import { searchAction, type SearchFormState } from "@/app/(app)/search/actions";
import { KeywordInput } from "@/components/search/keyword-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

type SearchFormProps = {
  sources: { name: string; label: string }[];
};

const initialState: SearchFormState = { error: null };

export function SearchForm({ sources }: SearchFormProps) {
  // useActionState runs the server action and gives back its result + a pending flag.
  const [state, formAction, pending] = useActionState(searchAction, initialState);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>(sources.map((s) => s.name));

  const canSubmit = keywords.length > 0 && selected.length > 0 && !pending;

  return (
    <form action={formAction} className="grid gap-8">
      <section className="grid gap-2">
        <Label htmlFor="keywords">Keywords or hashtags</Label>
        <KeywordInput keywords={keywords} onChange={setKeywords} disabled={pending} />
      </section>

      <fieldset className="grid gap-3" disabled={pending}>
        <legend className="mb-3 text-sm font-medium">Sources</legend>
        {sources.map((source) => (
          <div key={source.name} className="flex items-center gap-2">
            <Checkbox
              id={`source-${source.name}`}
              name="sources"
              value={source.name}
              checked={selected.includes(source.name)}
              onCheckedChange={(checked) =>
                setSelected((current) =>
                  checked ? [...current, source.name] : current.filter((n) => n !== source.name),
                )
              }
            />
            <Label htmlFor={`source-${source.name}`} className="font-normal">
              {source.label}
            </Label>
          </div>
        ))}
      </fieldset>

      {state.error && (
        <p role="alert" className="rounded-md bg-[#fdebec] px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}

      <div className="flex items-center gap-4">
        <Button type="submit" disabled={!canSubmit}>
          {pending ? "Searching..." : "Search"}
        </Button>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {pending
            ? "Fetching public posts and classifying them with AI, then drafting replies. This can take up to a minute."
            : keywords.length === 0
              ? "Add at least one keyword to search."
              : `${keywords.length} keyword${keywords.length > 1 ? "s" : ""} ready.`}
        </p>
      </div>
    </form>
  );
}
