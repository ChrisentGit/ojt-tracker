import { cn } from "@/lib/utils";

/** The `OJT//TRACKER` mark used in the app header, login and setup. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-mono font-semibold tracking-tight", className)}>
      OJT<span className="text-primary">{"//"}</span>TRACKER
    </span>
  );
}
