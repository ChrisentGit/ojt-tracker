import { Badge } from "@/components/ui/badge";
import type { ReportListStatus } from "@/server/queries/reports";

const LABELS: Record<ReportListStatus, string> = {
  NOT_STARTED: "Not started",
  DRAFT: "Draft",
  FINAL: "Final",
  SUBMITTED: "Submitted",
};

const VARIANTS = {
  NOT_STARTED: "outline",
  DRAFT: "secondary",
  FINAL: "default",
  SUBMITTED: "default",
} as const;

export function ReportStatusBadge({ status }: { status: ReportListStatus }) {
  return <Badge variant={VARIANTS[status]}>{LABELS[status]}</Badge>;
}
