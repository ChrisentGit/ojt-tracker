"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  settingsFormSchema,
  settingsFormToInput,
  type SettingsFormData,
  type SettingsFormInput,
} from "@/lib/validations/settings";
import { saveSettings } from "@/server/actions/settings";

const STEPS: { title: string; fields: FieldPath<SettingsFormInput>[] }[] = [
  { title: "Hours & dates", fields: ["ojtStartDate", "expectedEndDate", "requiredHours"] },
  {
    title: "Schedule",
    fields: [
      "workDays",
      "defaultDailyHours",
      "maxDailyHours",
      "countOvertime",
      "reportDueOffsetDays",
      "dtrPeriod",
    ],
  },
  {
    title: "You & company",
    fields: [
      "studentName",
      "schoolName",
      "course",
      "companyName",
      "department",
      "roleTitle",
      "supervisorName",
      "companyOverview",
    ],
  },
];

const WEEKDAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
];

const DTR_PERIODS = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "SEMI_MONTHLY", label: "Twice a month" },
] as const;

type Props = { initialValues: SettingsFormInput; isEditing: boolean };

export function SetupWizard({ initialValues, isEditing }: Props) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [isPending, startTransition] = useTransition();
  const form = useForm<SettingsFormInput, unknown, SettingsFormData>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: initialValues,
  });
  const { errors } = form.formState;
  const isLastStep = step === STEPS.length - 1;

  async function goNext() {
    const valid = await form.trigger(STEPS[step].fields);
    if (valid) setStep((s) => s + 1);
  }

  const save = form.handleSubmit((data) => {
    startTransition(async () => {
      const result = await saveSettings(settingsFormToInput(data));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(isEditing ? "Settings updated" : "You're all set!");
      router.push("/");
      router.refresh();
    });
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        // Enter on an earlier step moves forward instead of saving.
        if (isLastStep) return save(event);
        event.preventDefault();
        void goNext();
      }}
      className="flex flex-col gap-6"
    >
      <ol className="grid grid-cols-3 gap-2" aria-label="Setup steps">
        {STEPS.map((s, index) => (
          <li key={s.title} className="space-y-1.5">
            <div
              className={cn(
                "h-1.5 rounded-full bg-muted",
                index <= step && "bg-primary",
              )}
            />
            <p
              className={cn(
                "text-xs text-muted-foreground",
                index === step && "font-medium text-foreground",
              )}
              aria-current={index === step ? "step" : undefined}
            >
              {s.title}
            </p>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <FieldGroup>
          <Field data-invalid={Boolean(errors.ojtStartDate)}>
            <FieldLabel htmlFor="ojtStartDate">OJT start date</FieldLabel>
            <Input id="ojtStartDate" type="date" {...form.register("ojtStartDate")} />
            <FieldError errors={[errors.ojtStartDate]} />
          </Field>
          <Field data-invalid={Boolean(errors.expectedEndDate)}>
            <FieldLabel htmlFor="expectedEndDate">Expected end date (optional)</FieldLabel>
            <Input id="expectedEndDate" type="date" {...form.register("expectedEndDate")} />
            <FieldError errors={[errors.expectedEndDate]} />
          </Field>
          <Field data-invalid={Boolean(errors.requiredHours)}>
            <FieldLabel htmlFor="requiredHours">Required hours</FieldLabel>
            <Input
              id="requiredHours"
              type="number"
              inputMode="numeric"
              min={1}
              {...form.register("requiredHours", { valueAsNumber: true })}
            />
            <FieldError errors={[errors.requiredHours]} />
          </Field>
        </FieldGroup>
      )}

      {step === 1 && (
        <FieldGroup>
          <Controller
            control={form.control}
            name="workDays"
            render={({ field, fieldState }) => (
              <FieldSet data-invalid={fieldState.invalid}>
                <FieldLegend variant="label">Work days</FieldLegend>
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEKDAYS.map((day) => {
                    const selected = field.value.includes(day.value);
                    return (
                      <Button
                        key={day.value}
                        type="button"
                        variant={selected ? "default" : "outline"}
                        className="h-10 px-0"
                        aria-pressed={selected}
                        onClick={() =>
                          field.onChange(
                            selected
                              ? field.value.filter((d) => d !== day.value)
                              : [...field.value, day.value],
                          )
                        }
                      >
                        {day.label}
                      </Button>
                    );
                  })}
                </div>
                <FieldError errors={[fieldState.error]} />
              </FieldSet>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <Field data-invalid={Boolean(errors.defaultDailyHours)}>
              <FieldLabel htmlFor="defaultDailyHours">Hours per day</FieldLabel>
              <Input
                id="defaultDailyHours"
                type="number"
                inputMode="decimal"
                step={0.5}
                {...form.register("defaultDailyHours", { valueAsNumber: true })}
              />
              <FieldError errors={[errors.defaultDailyHours]} />
            </Field>
            <Field data-invalid={Boolean(errors.maxDailyHours)}>
              <FieldLabel htmlFor="maxDailyHours">Daily cap</FieldLabel>
              <Input
                id="maxDailyHours"
                type="number"
                inputMode="decimal"
                step={0.5}
                {...form.register("maxDailyHours", { valueAsNumber: true })}
              />
              <FieldError errors={[errors.maxDailyHours]} />
            </Field>
          </div>

          <Controller
            control={form.control}
            name="countOvertime"
            render={({ field }) => (
              <Field orientation="horizontal">
                <Checkbox
                  id="countOvertime"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
                <div className="space-y-1">
                  <FieldLabel htmlFor="countOvertime">Count overtime</FieldLabel>
                  <FieldDescription>
                    Off: time past the daily cap is shown but not credited.
                  </FieldDescription>
                </div>
              </Field>
            )}
          />

          <Field data-invalid={Boolean(errors.reportDueOffsetDays)}>
            <FieldLabel htmlFor="reportDueOffsetDays">
              Weekly report due (days after the week&apos;s Monday)
            </FieldLabel>
            <Input
              id="reportDueOffsetDays"
              type="number"
              inputMode="numeric"
              min={0}
              {...form.register("reportDueOffsetDays", { valueAsNumber: true })}
            />
            <FieldDescription>7 = due the following Monday.</FieldDescription>
            <FieldError errors={[errors.reportDueOffsetDays]} />
          </Field>

          <Controller
            control={form.control}
            name="dtrPeriod"
            render={({ field }) => (
              <FieldSet>
                <FieldLegend variant="label">DTR is signed</FieldLegend>
                <div className="grid grid-cols-2 gap-2">
                  {DTR_PERIODS.map((period) => (
                    <Button
                      key={period.value}
                      type="button"
                      variant={field.value === period.value ? "default" : "outline"}
                      className="h-10"
                      aria-pressed={field.value === period.value}
                      onClick={() => field.onChange(period.value)}
                    >
                      {period.label}
                    </Button>
                  ))}
                </div>
              </FieldSet>
            )}
          />
        </FieldGroup>
      )}

      {step === 2 && (
        <FieldGroup>
          <FieldDescription>
            All optional. Your details go on the DTR and report exports; the company background
            helps the AI write your weekly reports.
          </FieldDescription>
          {(
            [
              { name: "studentName", label: "Your full name" },
              { name: "schoolName", label: "School" },
              { name: "course", label: "Course / program" },
              { name: "companyName", label: "Company" },
              { name: "department", label: "Department / team" },
              { name: "roleTitle", label: "Role / position" },
              { name: "supervisorName", label: "Supervisor" },
            ] as const
          ).map(({ name, label }) => (
            <Field key={name} data-invalid={Boolean(errors[name])}>
              <FieldLabel htmlFor={name}>{label}</FieldLabel>
              <Input id={name} {...form.register(name)} />
              <FieldError errors={[errors[name]]} />
            </Field>
          ))}
          <Field data-invalid={Boolean(errors.companyOverview)}>
            <FieldLabel htmlFor="companyOverview">Company overview</FieldLabel>
            <textarea
              id="companyOverview"
              rows={4}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
              placeholder="What the company does, in a sentence or two"
              {...form.register("companyOverview")}
            />
            <FieldError errors={[errors.companyOverview]} />
          </Field>
        </FieldGroup>
      )}

      <div className="flex gap-2">
        {step > 0 ? (
          <Button type="button" variant="outline" size="lg" onClick={() => setStep((s) => s - 1)}>
            Back
          </Button>
        ) : (
          isEditing && (
            <Button variant="outline" size="lg" render={<Link href="/" />} nativeButton={false}>
              Cancel
            </Button>
          )
        )}
        <Button type="submit" size="lg" className="flex-1" disabled={isPending}>
          {isLastStep ? (isPending ? "Saving…" : isEditing ? "Save changes" : "Finish setup") : "Next"}
        </Button>
      </div>
    </form>
  );
}
