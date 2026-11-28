"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { TagInput } from "@/components/shared/tag-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { contextSchema, type ContextData, type ContextInput } from "@/lib/validations/context";
import { saveContext } from "@/server/actions/settings";

const SHORT_FIELDS = [
  { name: "companyName", label: "Company" },
  { name: "department", label: "Department / team" },
  { name: "roleTitle", label: "Role / position" },
  { name: "supervisorName", label: "Supervisor" },
] as const;

const LONG_FIELDS = [
  {
    name: "companyOverview",
    label: "Company overview",
    placeholder: "What the company does, in a sentence or two",
  },
  {
    name: "assignment",
    label: "Current assignment / projects",
    placeholder: "e.g. IT help desk, asset inventory, internal website updates",
  },
  {
    name: "extraContext",
    label: "Extra notes for the AI",
    placeholder: "e.g. I'm on the IT support desk, not in development",
  },
] as const;

type Props = { initialValues: ContextInput; toolSuggestions: string[] };

export function ContextForm({ initialValues, toolSuggestions }: Props) {
  const [isPending, startTransition] = useTransition();
  const form = useForm<ContextInput, unknown, ContextData>({
    resolver: zodResolver(contextSchema),
    defaultValues: initialValues,
  });
  const { errors, isDirty } = form.formState;

  const save = form.handleSubmit((data) => {
    // Back to form-input shape (empty strings instead of null) for the action's schema.
    const input: ContextInput = Object.fromEntries(
      Object.entries(data).map(([key, value]) => [key, value ?? ""]),
    ) as ContextInput;
    startTransition(async () => {
      const result = await saveContext(input);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Context saved");
      form.reset(form.getValues());
    });
  });

  return (
    <form noValidate onSubmit={save} className="flex flex-col gap-4">
      <FieldGroup>
        {SHORT_FIELDS.map(({ name, label }) => (
          <Field key={name} data-invalid={Boolean(errors[name])}>
            <FieldLabel htmlFor={`ctx-${name}`}>{label}</FieldLabel>
            <Input id={`ctx-${name}`} {...form.register(name)} />
            <FieldError errors={[errors[name]]} />
          </Field>
        ))}
        {LONG_FIELDS.map(({ name, label, placeholder }) => (
          <Field key={name} data-invalid={Boolean(errors[name])}>
            <FieldLabel htmlFor={`ctx-${name}`}>{label}</FieldLabel>
            <Textarea id={`ctx-${name}`} rows={3} placeholder={placeholder} {...form.register(name)} />
            <FieldError errors={[errors[name]]} />
          </Field>
        ))}
        <Controller
          control={form.control}
          name="toolsUsed"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="ctx-tools">Tools & technologies</FieldLabel>
              <TagInput
                id="ctx-tools"
                value={field.value}
                onChange={field.onChange}
                suggestions={toolSuggestions}
                placeholder="Type a tool, then Enter"
              />
              <FieldDescription>These also show up as suggestions in your daily logs.</FieldDescription>
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
      </FieldGroup>
      <Button type="submit" size="lg" disabled={isPending || !isDirty}>
        {isPending ? "Saving…" : isDirty ? "Save context" : "Saved"}
      </Button>
    </form>
  );
}
