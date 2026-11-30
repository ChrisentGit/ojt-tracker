import { PageSkeleton } from "@/components/shared/page-skeleton";

export default function LogsLoading() {
  return <PageSkeleton blocks={["h-80", "h-64"]} />;
}
