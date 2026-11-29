"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { setDtrPeriodMark } from "@/server/actions/dtr";

type Marks = { printed: boolean; signed: boolean };
type Change = { mark: keyof Marks; done: boolean };

/** Mirrors `applyDtrMark` for instant feedback: signing implies printed, un-printing un-signs. */
function applyChange(marks: Marks, { mark, done }: Change): Marks {
  if (mark === "printed") return done ? { ...marks, printed: true } : { printed: false, signed: false };
  return done ? { printed: true, signed: true } : { ...marks, signed: false };
}

/** "Printed" and "Signed" checkboxes for one DTR period (rule 20). */
export function DtrMarks({ start, end, label, ...saved }: Marks & { start: string; end: string; label: string }) {
  const [marks, setOptimistic] = useOptimistic(saved, applyChange);
  const [isPending, startTransition] = useTransition();

  function toggle(mark: keyof Marks, done: boolean) {
    startTransition(async () => {
      setOptimistic({ mark, done });
      const result = await setDtrPeriodMark({ start, end, mark, done });
      if (!result.ok) toast.error(result.error);
    });
  }

  const box = (mark: keyof Marks, text: string) => {
    const id = `dtr-${start}-${mark}`;
    return (
      <Label
        htmlFor={id}
        className="flex min-h-11 flex-1 items-center gap-2 rounded-lg border px-3 font-normal has-data-checked:border-primary/40 has-data-checked:bg-primary/5"
      >
        <Checkbox
          id={id}
          checked={marks[mark]}
          disabled={isPending}
          aria-label={`${text}: ${label}`}
          onCheckedChange={(checked) => toggle(mark, checked === true)}
        />
        {text}
      </Label>
    );
  };

  return (
    <div className="flex gap-2">
      {box("printed", "Printed")}
      {box("signed", "Signed")}
    </div>
  );
}
