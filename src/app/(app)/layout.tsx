import { LogOut } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/shared/bottom-nav";
import { ThemeToggle } from "@/components/shared/theme-toggle";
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
      <header className="sticky top-0 z-40 flex items-center justify-between border-b bg-background/90 pt-[env(safe-area-inset-top)] pr-2 pl-4 backdrop-blur">
        <Link href="/" className="py-3 font-mono text-sm font-semibold tracking-tight">
          OJT<span className="text-primary">{"//"}</span>TRACKER
        </Link>
        <div className="flex items-center">
          <ThemeToggle />
          <form action={logout}>
            <Button type="submit" variant="ghost" size="icon" className="size-11" aria-label="Log out">
              <LogOut className="size-5" />
            </Button>
          </form>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-5 px-4 pt-5 pb-28">{children}</main>
      <BottomNav />
    </div>
  );
}
