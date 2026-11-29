"use client";

import { XIcon } from "lucide-react";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { MAX_KEYWORDS, parseKeywords } from "@/lib/validation/search";

const EXAMPLES = [
  "expecting our first",
  "#newhomeowner",
  "just bought a house",
  "started my own business",
  "we got married",
  "my dad passed away",
];

type KeywordInputProps = {
  keywords: string[];
  onChange: (keywords: string[]) => void;
  disabled?: boolean;
};

// Type a keyword and press Enter or comma to turn it into a chip. Pasting "a, b, c" adds three.
// Each chip is sent to the server as a hidden <input name="keywords">.
export function KeywordInput({ keywords, onChange, disabled }: KeywordInputProps) {
  const [draft, setDraft] = useState("");
  const full = keywords.length >= MAX_KEYWORDS;

  function add(text: string) {
    onChange(parseKeywords([...keywords, text]).slice(0, MAX_KEYWORDS));
    setDraft("");
  }

  function remove(keyword: string) {
    onChange(keywords.filter((k) => k !== keyword));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if ((event.key === "Enter" || event.key === ",") && draft.trim()) {
      event.preventDefault(); // don't submit the form yet, just add the chip
      add(draft);
    } else if (event.key === "Backspace" && draft === "" && keywords.length > 0) {
      remove(keywords[keywords.length - 1]);
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-md border bg-card px-2 py-1.5 focus-within:ring-[3px] focus-within:ring-ring/50">
        {keywords.map((keyword) => (
          <span
            key={keyword}
            className="flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-sm"
          >
            {keyword}
            <input type="hidden" name="keywords" value={keyword} />
            <button
              type="button"
              onClick={() => remove(keyword)}
              disabled={disabled}
              aria-label={`Remove ${keyword}`}
              className="rounded-sm text-muted-foreground hover:text-foreground"
            >
              <XIcon className="size-3.5" />
            </button>
          </span>
        ))}
        <Input
          id="keywords"
          value={draft}
          onChange={(e) => {
            // Pasting or typing "a, b," adds every finished entry as a chip.
            const value = e.target.value;
            if (value.includes(",")) {
              const parts = value.split(",");
              add(parts.slice(0, -1).join(","));
              setDraft(parts[parts.length - 1]);
            } else {
              setDraft(value);
            }
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => draft.trim() && add(draft)}
          disabled={disabled || full}
          placeholder={
            full
              ? `Maximum ${MAX_KEYWORDS} keywords`
              : keywords.length
                ? "Add another..."
                : "e.g. expecting our first, #newhomeowner"
          }
          className="h-8 min-w-48 flex-1 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <span>Try:</span>
        {EXAMPLES.filter((example) => !keywords.includes(example)).map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => add(example)}
            disabled={disabled || full}
            className="rounded-md border px-2 py-0.5 transition-colors hover:border-ring hover:text-foreground"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
