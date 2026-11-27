import { LogOut } from "lucide-react";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { requireAuth } from "@/lib/auth";
import { logout } from "@/server/actions/auth";
import { getSettings } from "@/server/queries/settings";

// Every page in this group needs a session (middleware) and saved settings.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireAuth();
  const settings = await getSettings();
  if (!settings) redirect("/setup");

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <span className="font-semibold tracking-tight">OJT Tracker</span>
        <form action={logout}>
          <Button type="submit" variant="ghost" size="sm">
            <LogOut />
            Log out
          </Button>
        </form>
      </header>
      <main className="flex flex-1 flex-col gap-6 px-4 py-6">{children}</main>
    </div>
  );
}
