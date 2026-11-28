"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeTags, suggestTags } from "@/lib/tags";

type Props = {
  id: string;
  value: string[];
  onChange: (tags: string[]) => void;
  /** Ranked pool of known tags (most used first). */
  suggestions: readonly string[];
  placeholder?: string;
  invalid?: boolean;
};

/** Chips + text input. Enter or comma adds a tag; Backspace on an empty input removes the last. */
export function TagInput({ id, value, onChange, suggestions, placeholder, invalid }: Props) {
  const [draft, setDraft] = useState("");
  const matches = suggestTags(draft, suggestions, value);

  function add(tag: string) {
    if (tag.trim()) onChange(normalizeTags([...value, tag]));
    setDraft("");
  }

  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected">
          {value.map((tag) => (
            <li key={tag}>
              <Badge variant="secondary" className="h-7 gap-1 pr-1 text-sm">
                {tag}
                <button
                  type="button"
                  className="rounded-full p-0.5 hover:bg-foreground/10"
                  aria-label={`Remove ${tag}`}
                  onClick={() => onChange(value.filter((t) => t !== tag))}
                >
                  <X className="size-3.5" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        value={draft}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        enterKeyHint="enter"
        autoComplete="off"
        onChange={(event) => {
          const next = event.target.value;
          // Typing or pasting a comma commits what came before it.
          if (next.includes(",")) {
            const parts = next.split(",");
            const rest = parts.pop() ?? "";
            onChange(normalizeTags([...value, ...parts]));
            setDraft(rest);
          } else {
            setDraft(next);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            add(draft);
          } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => add(draft)}
      />
      {matches.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Suggestions">
          {matches.map((tag) => (
            <Button
              key={tag}
              type="button"
              variant="outline"
              size="sm"
              // Keep focus in the input so onBlur doesn't commit a half-typed draft first.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => add(tag)}
            >
              <Plus />
              {tag}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
