"use client";

import { ErrorState } from "@/components/shared/error-state";
import { Wordmark } from "@/components/shared/wordmark";

// Catches what the (app) boundary can't: errors in the app layout itself (e.g. the
// database is down when it loads settings), and errors on /login and /setup.
export default function RootError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <Wordmark className="text-sm" />
      <ErrorState {...props} />
    </main>
  );
}
