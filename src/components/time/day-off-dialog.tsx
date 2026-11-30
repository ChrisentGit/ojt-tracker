"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useState, useTransition } from "react";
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
import { DAY_OFF_REASONS } from "@/lib/hours/days-off";
import { dayOffFormSchema, type DayOffFormData, type DayOffFormInput } from "@/lib/validations/day-off";
import { addDayOff } from "@/server/actions/days-off";

type Props = {
  /** `yyyy-MM-dd` the date field starts on (usually today). */
  defaultDate: string;
  /** The element that opens the dialog (rendered as the trigger). */
  trigger: React.ReactElement;
  triggerLabel: React.ReactNode;
};

/** Mark a date as a holiday or day off: a date plus a reason, with quick picks. */
export function DayOffDialog({ defaultDate, trigger, triggerLabel }: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const uid = useId();
  const defaultValues: DayOffFormInput = { date: defaultDate, reason: "" };

  const form = useForm<DayOffFormInput, unknown, DayOffFormData>({
    resolver: zodResolver(dayOffFormSchema),
    defaultValues,
  });
  const { errors } = form.formState;
  const reason = form.watch("reason");

  const submit = form.handleSubmit((data) => {
    startTransition(async () => {
      const result = await addDayOff(data);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Day off added");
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
          <DialogTitle>Add a day off</DialogTitle>
          <DialogDescription>
            A holiday, a day with no work, or your leave. It won&apos;t count as a work day, so your
            projected finish date moves to match.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <FieldGroup>
            <Field data-invalid={Boolean(errors.date)}>
              <FieldLabel htmlFor={`${uid}-date`}>Date</FieldLabel>
              <Input id={`${uid}-date`} type="date" {...form.register("date")} />
              <FieldError errors={[errors.date]} />
            </Field>
            <Field data-invalid={Boolean(errors.reason)}>
              <FieldLabel htmlFor={`${uid}-reason`}>Reason</FieldLabel>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick picks">
                {DAY_OFF_REASONS.map((pick) => (
                  <Button
                    key={pick}
                    type="button"
                    size="sm"
                    // Same selected style as the report generator's option chips.
                    variant={reason === pick ? "default" : "outline"}
                    aria-pressed={reason === pick}
                    onClick={() => form.setValue("reason", pick, { shouldValidate: true })}
                  >
                    {pick}
                  </Button>
                ))}
              </div>
              <Input
                id={`${uid}-reason`}
                autoComplete="off"
                placeholder="or type one, e.g. Typhoon, no classes"
                {...form.register("reason")}
              />
              <FieldDescription>Shown on the Time page and in your DTR&apos;s Remarks column.</FieldDescription>
              <FieldError errors={[errors.reason]} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="submit" size="lg" disabled={isPending}>
              {isPending ? "Saving…" : "Add day off"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
