"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  entryFormSchema,
  type EntryFormData,
  type EntryFormInput,
} from "@/lib/validations/time-entry";
import { createManualEntry, updateEntry } from "@/server/actions/time";

type Mode = "create" | "edit" | "fix";

const COPY: Record<Mode, { title: string; description: string; submit: string; done: string }> = {
  create: {
    title: "Add manual entry",
    description: "For a day you forgot to clock in.",
    submit: "Add entry",
    done: "Entry added",
  },
  edit: {
    title: "Edit entry",
    description: "Times are in Manila time.",
    submit: "Save changes",
    done: "Entry updated",
  },
  fix: {
    title: "Set time-out",
    description: "This entry was left open overnight. Add when you actually left.",
    submit: "Fix entry",
    done: "Entry fixed",
  },
};

type Props = {
  mode: Mode;
  /** Initial form values; `id` is required for edit and fix. */
  values: EntryFormInput & { id?: string };
  /** The element that opens the dialog (rendered as the trigger). */
  trigger: React.ReactElement;
  triggerLabel: React.ReactNode;
};

export function EntryFormDialog({ mode, values, trigger, triggerLabel }: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const copy = COPY[mode];
  const { id, ...defaultValues } = values;

  const form = useForm<EntryFormInput, unknown, EntryFormData>({
    resolver: zodResolver(entryFormSchema),
    defaultValues,
  });
  const { errors } = form.formState;

  const submit = form.handleSubmit((data) => {
    const input = { ...data, note: data.note ?? "" };
    startTransition(async () => {
      const result =
        mode === "create" ? await createManualEntry(input) : await updateEntry({ ...input, id });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(copy.done);
      setOpen(false);
    });
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) form.reset(defaultValues);
        setOpen(next);
      }}
    >
      <DialogTrigger render={trigger}>{triggerLabel}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field data-invalid={Boolean(errors.date)}>
              <FieldLabel htmlFor="entry-date">Date</FieldLabel>
              <Input
                id="entry-date"
                type="date"
                readOnly={mode === "fix"}
                {...form.register("date")}
              />
              <FieldError errors={[errors.date]} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field data-invalid={Boolean(errors.timeIn)}>
                <FieldLabel htmlFor="entry-time-in">Time in</FieldLabel>
                <Input id="entry-time-in" type="time" {...form.register("timeIn")} />
                <FieldError errors={[errors.timeIn]} />
              </Field>
              <Field data-invalid={Boolean(errors.timeOut)}>
                <FieldLabel htmlFor="entry-time-out">Time out</FieldLabel>
                <Input
                  id="entry-time-out"
                  type="time"
                  autoFocus={mode === "fix"}
                  {...form.register("timeOut")}
                />
                <FieldError errors={[errors.timeOut]} />
              </Field>
            </div>
            <FieldDescription className="-mt-2">
              A time out earlier than the time in counts as the next day.
            </FieldDescription>
            <Field data-invalid={Boolean(errors.breakMinutes)}>
              <FieldLabel htmlFor="entry-break">Break (minutes)</FieldLabel>
              <Input
                id="entry-break"
                type="number"
                inputMode="numeric"
                min={0}
                max={720}
                {...form.register("breakMinutes", { valueAsNumber: true })}
              />
              <FieldError errors={[errors.breakMinutes]} />
            </Field>
            <Field data-invalid={Boolean(errors.note)}>
              <FieldLabel htmlFor="entry-note">Note (optional)</FieldLabel>
              <Textarea id="entry-note" rows={2} {...form.register("note")} />
              <FieldError errors={[errors.note]} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" size="lg" disabled={isPending}>
              {isPending ? "Saving…" : copy.submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
