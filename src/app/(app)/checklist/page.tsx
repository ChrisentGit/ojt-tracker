import { ListChecks, Plus } from "lucide-react";
import type { Metadata } from "next";
import { EMPTY_REQUIREMENT, RequirementFormDialog } from "@/components/checklist/requirement-form-dialog";
import { RequirementRow } from "@/components/checklist/requirement-row";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { formatDateOnlyLabel, formatInManila } from "@/lib/dates";
import { getChecklist } from "@/server/queries/checklist";

export const metadata: Metadata = { title: "Checklist · OJT Tracker" };

const DATE_LABEL: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };

function AddButton({ variant }: { variant: "default" | "outline" }) {
  return (
    <RequirementFormDialog
      mode="create"
      values={EMPTY_REQUIREMENT}
      trigger={<Button variant={variant} />}
      triggerLabel={
        <>
          <Plus />
          Add
        </>
      }
    />
  );
}

export default async function ChecklistPage() {
  const { items, progress, today } = await getChecklist();
  const overdue = items.filter((item) => item.status === "overdue").length;

  return (
    <>
      <PageHeader
        title="Requirements"
        description="School and company documents. Tick each one once it's submitted."
        action={items.length > 0 && <AddButton variant="outline" />}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No requirements yet"
          description="Add the documents your school or company asks for, like the MOA or a medical certificate."
          action={<AddButton variant="default" />}
        />
      ) : (
        <>
          <div className="space-y-3 rounded-xl border p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-sm">
                <span className="font-mono text-lg font-semibold tracking-tight tabular-nums">
                  {progress.done}
                </span>{" "}
                <span className="text-muted-foreground">
                  of <span className="font-mono tabular-nums">{progress.total}</span> done
                </span>
              </p>
              {overdue > 0 && (
                <p className="text-sm font-medium text-destructive">{overdue} overdue</p>
              )}
            </div>
            <div
              role="progressbar"
              aria-label="Requirements done"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.percent}
              aria-valuetext={`${progress.done} of ${progress.total} done`}
              className="h-2 overflow-hidden rounded-full bg-primary/15"
            >
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress.percent}%` }} />
            </div>
          </div>

          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <RequirementRow
                key={item.id}
                today={today}
                item={{
                  id: item.id,
                  name: item.name,
                  notes: item.notes,
                  dueDate: item.dueDate,
                  done: item.done,
                  fileUrl: item.fileUrl,
                  dueLabel: item.dueDate ? formatDateOnlyLabel(item.dueDate, DATE_LABEL) : null,
                  doneLabel: item.doneAt ? formatInManila(new Date(item.doneAt), "MMM d, yyyy") : null,
                }}
              />
            ))}
          </ul>
        </>
      )}
    </>
  );
}
