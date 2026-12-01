"use client";

import { SearchIcon } from "lucide-react";
import { useActionState, useState } from "react";

import { searchAction, type SearchFormState } from "@/app/(app)/search/actions";
import { Notice } from "@/components/layout/page";
import { KeywordInput } from "@/components/search/keyword-input";
import { SearchProgress } from "@/components/search/search-progress";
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
    <form action={formAction} className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="keywords" className="text-[13px]">
          Keywords and hashtags
        </Label>
        <KeywordInput keywords={keywords} onChange={setKeywords} disabled={pending} />
      </div>

      <fieldset
        disabled={pending}
        className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t pt-3"
      >
        <legend className="float-left mr-1 text-[13px] font-medium">Sources</legend>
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
            <Label
              htmlFor={`source-${source.name}`}
              className="text-[13px] font-normal text-foreground-soft"
            >
              {source.label}
            </Label>
          </div>
        ))}
        <span className="text-xs text-muted-foreground">Official APIs, public posts only</span>
        <Button type="submit" disabled={!canSubmit} className="ml-auto">
          <SearchIcon aria-hidden="true" />
          {pending ? "Searching…" : "Find conversations"}
        </Button>
      </fieldset>

      <SearchProgress active={pending} />
      {state.error && !pending && <Notice tone="error">{state.error}</Notice>}
      {!pending && keywords.length === 0 && (
        <p className="text-xs text-muted-foreground" aria-live="polite">
          Add at least one keyword: press Enter after each, or pick a suggestion.
        </p>
      )}
    </form>
  );
}
