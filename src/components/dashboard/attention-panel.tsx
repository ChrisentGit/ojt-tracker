import {
  ChevronRight,
  CircleCheck,
  FileClock,
  FileWarning,
  type LucideIcon,
  NotebookPen,
  Signature,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AttentionItem, AttentionKind } from "@/lib/reports/attention";
import { cn } from "@/lib/utils";

const ICONS: Record<AttentionKind, LucideIcon> = {
  NEEDS_FIX: TriangleAlert,
  REPORT_OVERDUE: FileWarning,
  REPORT_DUE_SOON: FileClock,
  MISSING_LOG: NotebookPen,
  DTR_UNSIGNED: Signature,
};

const TONES: Record<AttentionItem["tone"], string> = {
  urgent: "text-destructive",
  warning: "text-warning",
  info: "text-muted-foreground",
};

/** Dashboard list of everything that needs doing: missing logs, reports, DTR, NEEDS_FIX. */
export function AttentionPanel({ items }: { items: AttentionItem[] }) {
  if (items.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border p-3 text-sm">
        <CircleCheck className="size-4 shrink-0 text-primary" />
        <span>
          <span className="font-medium">All caught up.</span>{" "}
          <span className="text-muted-foreground">No missing logs, due reports or unsigned DTRs.</span>
        </span>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Needs attention
          <span className="rounded-full bg-warning/15 px-2 py-0.5 font-mono text-xs font-semibold text-warning tabular-nums">
            {items.length}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-2">
        <ul className="flex flex-col">
          {items.map((item) => {
            const Icon = ICONS[item.kind];
            return (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted/50"
                >
                  <Icon className={cn("size-4 shrink-0", TONES[item.tone])} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{item.title}</span>
                    <span className="block text-xs text-muted-foreground">{item.detail}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
