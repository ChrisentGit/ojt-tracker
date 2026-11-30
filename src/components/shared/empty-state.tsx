import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  /** Usually one button that fixes the emptiness ("Add a log"). */
  action?: React.ReactNode;
  /** `page` stands alone with a dashed border; `inline` sits inside a card. */
  variant?: "page" | "inline";
};

/** What a list shows when there's nothing in it yet: what's missing and what to do about it. */
export function EmptyState({ icon: Icon, title, description, action, variant = "page" }: Props) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 text-center",
        variant === "page" ? "rounded-xl border border-dashed px-4 py-8" : "py-4",
      )}
    >
      <span className="flex size-10 items-center justify-center rounded-full bg-muted">
        <Icon className="size-5 text-muted-foreground" />
      </span>
      <div className="space-y-1">
        <p className="text-sm font-medium">{title}</p>
        {description && <p className="text-sm text-balance text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
