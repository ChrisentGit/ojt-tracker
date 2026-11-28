"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { TagInput } from "@/components/shared/tag-input";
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
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  dailyLogSchema,
  type DailyLogData,
  type DailyLogInput,
} from "@/lib/validations/daily-log";
import { deleteDailyLog, saveDailyLog } from "@/server/actions/logs";

const TEXT_FIELDS = [
  {
    name: "achievements",
    label: "Achievements",
    placeholder: "What did you finish or get right?",
  },
  { name: "learnings", label: "Learnings", placeholder: "What did you learn?" },
  {
    name: "challenges",
    label: "Challenges",
    placeholder: "What was hard, and how did you handle it?",
  },
] as const;

type Props = {
  initialValues: DailyLogInput;
  exists: boolean;
  toolSuggestions: string[];
};

export function LogForm({ initialValues, exists, toolSuggestions }: Props) {
  const [isPending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const form = useForm<DailyLogInput, unknown, DailyLogData>({
    resolver: zodResolver(dailyLogSchema),
    defaultValues: initialValues,
  });
  const { errors, isDirty } = form.formState;

  const save = form.handleSubmit((data) => {
    startTransition(async () => {
      const result = await saveDailyLog({
        ...data,
        achievements: data.achievements ?? "",
        learnings: data.learnings ?? "",
        challenges: data.challenges ?? "",
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.data.created ? "Log saved" : "Log updated");
      form.reset(form.getValues());
    });
  });

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteDailyLog({ date: initialValues.date });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Log deleted");
      setConfirmOpen(false);
      form.reset({ ...initialValues, tasks: "", achievements: "", learnings: "", challenges: "", tools: [] });
    });
  }

  return (
    <form noValidate onSubmit={save} className="flex flex-col gap-4">
      <FieldGroup>
        <Field data-invalid={Boolean(errors.tasks)}>
          <FieldLabel htmlFor="log-tasks">Tasks</FieldLabel>
          <Textarea
            id="log-tasks"
            rows={5}
            placeholder="What did you work on today? One per line works well."
            {...form.register("tasks")}
          />
          <FieldError errors={[errors.tasks]} />
        </Field>

        {TEXT_FIELDS.map(({ name, label, placeholder }) => (
          <Field key={name} data-invalid={Boolean(errors[name])}>
            <FieldLabel htmlFor={`log-${name}`}>
              {label} <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Textarea id={`log-${name}`} rows={3} placeholder={placeholder} {...form.register(name)} />
            <FieldError errors={[errors[name]]} />
          </Field>
        ))}

        <Controller
          control={form.control}
          name="tools"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="log-tools">
                Tools <span className="font-normal text-muted-foreground">(optional)</span>
              </FieldLabel>
              <TagInput
                id="log-tools"
                value={field.value}
                onChange={field.onChange}
                suggestions={toolSuggestions}
                placeholder="Type a tool, then Enter"
                invalid={fieldState.invalid}
              />
              <FieldDescription>Software, hardware, or languages you used.</FieldDescription>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
      </FieldGroup>

      <div className="flex gap-2">
        {exists && (
          <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <AlertDialogTrigger
              render={<Button type="button" variant="outline" size="lg" aria-label="Delete log" />}
            >
              <Trash2 />
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this log?</AlertDialogTitle>
                <AlertDialogDescription>
                  The day&apos;s time entries stay. This can&apos;t be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={isPending}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        <Button type="submit" size="lg" className="flex-1" disabled={isPending || (exists && !isDirty)}>
          {isPending ? "Saving…" : exists ? (isDirty ? "Save changes" : "Saved") : "Save log"}
        </Button>
      </div>
    </form>
  );
}
