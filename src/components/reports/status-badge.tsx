import { Badge } from "@/components/ui/badge";
import { REPORT_STATUS_LABELS, type ReportDeadline, type ReportStatusValue } from "@/lib/reports/status";

const VARIANTS = {
  NOT_STARTED: "outline",
  DRAFT: "secondary",
  FINAL: "default",
  SUBMITTED: "default",
} as const;

export function ReportStatusBadge({ status }: { status: ReportStatusValue }) {
  return <Badge variant={VARIANTS[status]}>{REPORT_STATUS_LABELS[status]}</Badge>;
}

/** "Overdue" / "Due soon" next to a report's status (rule 15); nothing otherwise. */
export function ReportDeadlineBadge({ deadline }: { deadline: ReportDeadline }) {
  if (deadline === "overdue") return <Badge variant="destructive">Overdue</Badge>;
  if (deadline === "due_soon") {
    return (
      <Badge className="bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
        Due soon
      </Badge>
    );
  }
  return null;
}
