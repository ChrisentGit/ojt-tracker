import { NotFoundState } from "@/components/shared/not-found-state";
import { Wordmark } from "@/components/shared/wordmark";

// URLs that match no route. These render outside the app shell (no header or bottom nav).
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <Wordmark className="text-sm" />
      <NotFoundState />
    </main>
  );
}
