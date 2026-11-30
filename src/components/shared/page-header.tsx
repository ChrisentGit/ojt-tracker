import { ChevronLeft } from "lucide-react";
import Link from "next/link";

type Props = {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** A "‹ Label" link above the title, for pages one level down (DTR sheets, a report week). */
  back?: { href: string; label: string };
  /** Right-aligned slot next to the title: a button or a badge. */
  action?: React.ReactNode;
};

/** The title block at the top of every app page, so spacing and type match everywhere. */
export function PageHeader({ title, description, back, action }: Props) {
  return (
    <div className="flex flex-col gap-1">
      {back && (
        <Link
          href={back.href}
          className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start pr-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  );
}
