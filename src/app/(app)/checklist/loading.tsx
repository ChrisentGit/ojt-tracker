import { PageSkeleton } from "@/components/shared/page-skeleton";

export default function ChecklistLoading() {
  return <PageSkeleton blocks={["h-20", "h-16", "h-16", "h-16", "h-16"]} />;
}
