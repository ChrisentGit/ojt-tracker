import type { Metadata } from "next";
import Link from "next/link";
import { SetupWizard } from "@/components/setup/setup-wizard";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Wordmark } from "@/components/shared/wordmark";
import { requireAuth } from "@/lib/auth";
import { settingsToFormValues } from "@/lib/validations/settings";
import { getSettings } from "@/server/queries/settings";

export const metadata: Metadata = { title: "Setup · OJT Tracker" };

export default async function SetupPage() {
  await requireAuth();
  const settings = await getSettings();
  const isEditing = settings !== null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 pt-[env(safe-area-inset-top)] pb-8">
      <div className="flex items-center justify-between py-1">
        {/* Before setup there's no app to go back to, so the mark only links home when editing. */}
        {isEditing ? (
          <Link href="/" className="text-sm">
            <Wordmark />
          </Link>
        ) : (
          <Wordmark className="text-sm" />
        )}
        <ThemeToggle />
      </div>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          {isEditing ? "Edit OJT setup" : "Set up your OJT"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {isEditing
            ? "Update your dates, schedule, or company details."
            : "Not sure about something yet? Enter your best guess. You can change it here anytime."}
        </p>
      </div>
      <SetupWizard initialValues={settingsToFormValues(settings)} isEditing={isEditing} />
    </main>
  );
}
