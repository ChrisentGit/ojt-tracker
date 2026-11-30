"use client";

import { House, RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  error: Error & { digest?: string };
  reset: () => void;
};

/**
 * Body of the `error.tsx` boundaries. It never shows `error.message`: in production that's
 * hidden anyway, and in dev it can be a raw Prisma error. The digest matches the server log.
 */
export function ErrorState({ error, reset }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-destructive/30 px-4 py-8 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-destructive/10">
        <TriangleAlert className="size-5 text-destructive" />
      </span>
      <div className="space-y-1">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="text-sm text-balance text-muted-foreground">
          This page couldn&apos;t load. Your saved data is fine. Try again, and if it keeps
          happening, check your connection or the database.
        </p>
        {error.digest && <p className="font-mono text-xs text-muted-foreground">Error {error.digest}</p>}
      </div>
      <div className="flex gap-2">
        <Button onClick={reset}>
          <RotateCcw />
          Try again
        </Button>
        <Button variant="outline" render={<Link href="/" />} nativeButton={false}>
          <House />
          Home
        </Button>
      </div>
    </div>
  );
}
