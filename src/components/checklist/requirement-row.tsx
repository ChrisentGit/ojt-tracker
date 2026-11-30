"use client";

import { ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { RequirementFormDialog } from "@/components/checklist/requirement-form-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { requirementStatus } from "@/lib/reports/requirements";
import { cn } from "@/lib/utils";
import { deleteRequirement, setRequirementDone } from "@/server/actions/checklist";

export type RequirementRowData = {
  id: string;
  name: string;
  notes: string | null;
  dueDate: string | null;
  done: boolean;
  fileUrl: string | null;
  /** Pre-formatted on the server: "Feb 15, 2027". */
  dueLabel: string | null;
  /** Pre-formatted on the server in Manila time: "Feb 10, 2027". */
  doneLabel: string | null;
};

function DeleteButton({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteRequirement({ id });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Requirement deleted");
      setOpen(false);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Delete ${name}`} />}>
        <Trash2 />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this requirement?</AlertDialogTitle>
          <AlertDialogDescription>
            {name} will be removed from your checklist. The file behind its link isn&apos;t touched.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={isPending}>
            {isPending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** One checklist item: tick it off, open its file link, edit or delete it. */
export function RequirementRow({ item, today }: { item: RequirementRowData; today: string }) {
  const [done, setOptimisticDone] = useOptimistic(item.done);
  const [, startTransition] = useTransition();
  // Recomputed from the optimistic value so the badge updates the moment it's ticked.
  const status = requirementStatus({ dueDate: item.dueDate, done }, today);
  const checkboxId = `requirement-${item.id}`;

  function toggle(next: boolean) {
    startTransition(async () => {
      setOptimisticDone(next);
      const result = await setRequirementDone({ id: item.id, done: next });
      if (!result.ok) toast.error(result.error);
    });
  }

  return (
    <li
      className={cn(
        "flex items-start gap-1 rounded-xl border py-2 pr-1 pl-1",
        status === "overdue" && "border-destructive/40",
      )}
    >
      {/* The whole 44px square is the tap target for the 16px checkbox. */}
      <label htmlFor={checkboxId} className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
        <Checkbox
          id={checkboxId}
          checked={done}
          aria-label={`${item.name}: done`}
          onCheckedChange={(checked) => toggle(checked === true)}
        />
      </label>

      <div className="min-w-0 flex-1 space-y-1 py-2.5">
        <p className={cn("text-sm leading-snug font-medium", done && "text-muted-foreground line-through")}>
          {item.name}
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {done ? (
            <span>{item.doneLabel ? `Done ${item.doneLabel}` : "Done"}</span>
          ) : item.dueLabel ? (
            <span className={cn(status === "overdue" && "text-destructive")}>
              {status === "overdue" ? "Was due" : "Due"} {item.dueLabel}
            </span>
          ) : (
            <span>No due date</span>
          )}
          {status === "overdue" && <Badge variant="destructive">Overdue</Badge>}
          {status === "due_soon" && <Badge variant="warning">Due soon</Badge>}
        </div>
        {item.notes && <p className="text-xs whitespace-pre-line text-muted-foreground">{item.notes}</p>}
        {item.fileUrl && (
          <a
            href={item.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="-my-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            <ExternalLink className="size-4" />
            Open file
          </a>
        )}
      </div>

      <div className="flex shrink-0 items-center">
        <RequirementFormDialog
          mode="edit"
          values={{
            id: item.id,
            name: item.name,
            dueDate: item.dueDate ?? "",
            fileUrl: item.fileUrl ?? "",
            notes: item.notes ?? "",
          }}
          trigger={<Button variant="ghost" size="icon-sm" aria-label={`Edit ${item.name}`} />}
          triggerLabel={<Pencil />}
        />
        <DeleteButton id={item.id} name={item.name} />
      </div>
    </li>
  );
}
