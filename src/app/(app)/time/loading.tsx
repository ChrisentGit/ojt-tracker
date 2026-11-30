import { PageSkeleton } from "@/components/shared/page-skeleton";

export default function TimeLoading() {
  return <PageSkeleton blocks={["h-11", "h-12", "h-20", "h-20", "h-20"]} />;
}
