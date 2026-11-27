import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatInManila } from "@/lib/dates";

// Placeholder home page for Sprint 0. The real dashboard arrives in Sprints 2-3.
export default function Home() {
  const now = formatInManila(new Date(), "EEE, MMM d, yyyy · h:mm a");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">OJT Tracker</h1>
        <p className="text-sm text-muted-foreground">Manila time: {now}</p>
      </div>
      <Button size="lg" className="w-full" disabled>
        <Clock />
        Clock in (coming in Sprint 2)
      </Button>
    </main>
  );
}
