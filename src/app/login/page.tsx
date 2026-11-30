import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Wordmark } from "@/components/shared/wordmark";

export const metadata: Metadata = { title: "Log in · OJT Tracker" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col px-4 pt-[env(safe-area-inset-top)]">
      <div className="flex justify-end py-1">
        <ThemeToggle />
      </div>
      <div className="flex flex-1 flex-col justify-center gap-6 pb-16">
        <div className="space-y-2">
          <h1 className="text-2xl">
            <Wordmark />
          </h1>
          <p className="text-sm text-muted-foreground">Log in to continue.</p>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
