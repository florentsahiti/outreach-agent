"use client";

import { PlusIcon, SearchIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { MAX_KEYWORDS, parseKeywords } from "@/lib/validation/search";

const SUGGESTIONS = [
  "expecting our first",
  "#newhomeowner",
  "just launched my business",
  "closed on our house",
  "just got married",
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

  const suggestions = SUGGESTIONS.filter((s) => !keywords.includes(s));

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-input bg-card py-1.5 pr-2 pl-2.5 transition-[border-color,box-shadow] duration-100 focus-within:border-primary focus-within:ring-[3px] focus-within:ring-tint">
        <SearchIcon className="size-4 text-muted-foreground" aria-hidden="true" />
        {keywords.map((keyword) => (
          <span
            key={keyword}
            className="inline-flex h-6 items-center gap-0.5 rounded-sm border border-tint-border bg-tint pr-0.5 pl-2 text-[13px] font-medium text-primary"
          >
            {keyword}
            <input type="hidden" name="keywords" value={keyword} />
            <button
              type="button"
              onClick={() => remove(keyword)}
              disabled={disabled}
              aria-label={`Remove ${keyword}`}
              className="inline-flex size-5 items-center justify-center rounded-[3px] hover:bg-primary/10"
            >
              <XIcon className="size-3.5" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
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
          placeholder={full ? `Maximum ${MAX_KEYWORDS} keywords` : "Add keyword or #hashtag"}
          className="h-6 min-w-36 flex-[1_1_180px] bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
      </div>

      {suggestions.length > 0 && !full && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="mr-0.5 text-xs text-muted-foreground">Suggestions</span>
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => add(suggestion)}
              disabled={disabled}
              className="inline-flex h-[26px] items-center gap-1 rounded-sm border bg-card px-2 text-xs text-foreground-soft transition-colors duration-100 hover:bg-subtle disabled:opacity-50"
            >
              <PlusIcon className="size-3" aria-hidden="true" />
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
