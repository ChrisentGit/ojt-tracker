"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PAPER_COOKIE, type PaperSize } from "@/lib/exports/files";
import { cn } from "@/lib/utils";

const OPTIONS: { value: PaperSize; label: string; hint: string }[] = [
  { value: "A4", label: "A4", hint: "210 × 297 mm" },
  { value: "LETTER", label: "Letter", hint: "8.5 × 11 in (short bond)" },
];

/**
 * Paper size for every download. Saved in a cookie on this device (a convenience, not data),
 * which the export routes read, so in-page download buttons elsewhere use it too.
 */
export function PaperSizeToggle({ initial }: { initial: PaperSize }) {
  const router = useRouter();
  const [paper, setPaper] = useState(initial);

  function choose(value: PaperSize) {
    setPaper(value);
    document.cookie = `${PAPER_COOKIE}=${value}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <div role="radiogroup" aria-label="Paper size" className="grid grid-cols-2 gap-2">
      {OPTIONS.map((option) => {
        const active = option.value === paper;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => choose(option.value)}
            className={cn(
              "flex min-h-11 flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors",
              active ? "border-primary bg-primary/5" : "hover:bg-muted/50",
            )}
          >
            <span className="text-sm font-medium">{option.label}</span>
            <span className="text-xs text-muted-foreground">{option.hint}</span>
          </button>
        );
      })}
    </div>
  );
}
