import { House, SearchX } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

/** Body of the `not-found.tsx` pages: a bad link or a week outside the OJT. */
export function NotFoundState() {
  return (
    <EmptyState
      icon={SearchX}
      title="Page not found"
      description="This link doesn't match anything in your tracker. It may be a week outside your OJT dates."
      action={
        <Button variant="outline" render={<Link href="/" />} nativeButton={false}>
          <House />
          Back to home
        </Button>
      }
    />
  );
}
