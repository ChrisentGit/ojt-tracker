import { Skeleton } from "@/components/ui/skeleton";

/** Dashboard-shaped skeleton: punch clock, attention row, hours card, quick actions. */
export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-4 rounded-xl border p-5">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-14 w-56" />
        <Skeleton className="h-12 w-full rounded-lg" />
      </div>
      <Skeleton className="h-12 rounded-xl" />
      <div className="flex flex-col gap-4 rounded-xl border p-5">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-12 w-32" />
        <Skeleton className="h-3 w-full rounded-full" />
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-11 rounded-lg" />
        <Skeleton className="h-11 rounded-lg" />
      </div>
    </div>
  );
}
