import { Skeleton } from "@/components/ui/skeleton";

/** Generic loading shape for app pages: a title, then a few card-sized blocks. */
export function PageSkeleton({ blocks = ["h-24", "h-40", "h-40"] }: { blocks?: string[] }) {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      {blocks.map((height, i) => (
        <Skeleton key={i} className={`${height} rounded-xl`} />
      ))}
    </div>
  );
}
