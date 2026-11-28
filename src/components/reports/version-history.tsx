"use client";

import { RotateCcw } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { restoreVersion } from "@/server/actions/reports";

export type VersionRow = {
  id: string;
  /** Already formatted in Manila time on the server. */
  when: string;
  label: string;
};

function RestoreButton({ version }: { version: VersionRow }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleRestore() {
    startTransition(async () => {
      const result = await restoreVersion({ versionId: version.id });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Version restored");
      setOpen(false);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="ghost" size="sm" />}>
        <RotateCcw />
        Restore
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Restore this version?</AlertDialogTitle>
          <AlertDialogDescription>
            The editor will show the text from {version.when}. Your current text stays in the history.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleRestore} disabled={isPending}>
            Restore
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function VersionHistory({ versions }: { versions: VersionRow[] }) {
  return (
    <ol className="divide-y">
      {versions.map((version, index) => (
        <li key={version.id} className="flex items-center justify-between gap-2 py-2">
          <div className="min-w-0">
            <p className="text-sm font-medium">{version.label}</p>
            <p className="text-xs text-muted-foreground">{version.when}</p>
          </div>
          {index === 0 ? <Badge variant="secondary">Latest</Badge> : <RestoreButton version={version} />}
        </li>
      ))}
    </ol>
  );
}
