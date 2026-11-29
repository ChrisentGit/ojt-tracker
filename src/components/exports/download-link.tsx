import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * A plain link to an export route (`/api/exports/...`). The route answers with
 * `Content-Disposition: attachment`, so the browser saves the file (most reliable on phones).
 * Paper size comes from the cookie the /exports toggle sets.
 */
export function DownloadLink({
  href,
  label,
  ariaLabel,
  size = "sm",
  className,
}: {
  href: string;
  label: string;
  ariaLabel?: string;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  return (
    <Button
      variant="outline"
      size={size}
      className={className}
      aria-label={ariaLabel}
      render={<a href={href} download />}
      nativeButton={false}
    >
      <Download />
      {label}
    </Button>
  );
}

export const exportUrls = {
  dtr: (start: string, end: string) => `/api/exports/dtr?start=${start}&end=${end}`,
  report: (week: string, format: "pdf" | "docx") => `/api/exports/report?week=${week}&format=${format}`,
  compilation: (format: "pdf" | "docx") => `/api/exports/compilation?format=${format}`,
  backup: () => "/api/exports/backup",
};
