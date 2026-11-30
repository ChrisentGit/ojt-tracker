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
import { Textarea } from "@/components/ui/textarea";
import {
  requirementFormSchema,
  type RequirementFormData,
  type RequirementFormInput,
} from "@/lib/validations/requirement";
import { createRequirement, updateRequirement } from "@/server/actions/checklist";

type Mode = "create" | "edit";

const COPY: Record<Mode, { title: string; description: string; submit: string; done: string }> = {
  create: {
    title: "Add requirement",
    description: "A document or form your school or company needs from you.",
    submit: "Add",
    done: "Requirement added",
  },
  edit: {
    title: "Edit requirement",
    description: "Change the name, due date, link or notes.",
    submit: "Save changes",
    done: "Requirement updated",
  },
};

export const EMPTY_REQUIREMENT: RequirementFormInput = { name: "", dueDate: "", fileUrl: "", notes: "" };

type Props = {
  mode: Mode;
  /** Initial form values; `id` is required for edit. */
  values: RequirementFormInput & { id?: string };
  /** The element that opens the dialog (rendered as the trigger). */
  trigger: React.ReactElement;
  triggerLabel: React.ReactNode;
};

export function RequirementFormDialog({ mode, values, trigger, triggerLabel }: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const copy = COPY[mode];
  // Every row has its own edit dialog, and a closing dialog stays mounted while it animates
  // out, so field ids must be unique per dialog for the labels to point at the right input.
  const uid = useId();
  const ids = {
    name: `${uid}-name`,
    due: `${uid}-due`,
    link: `${uid}-link`,
    notes: `${uid}-notes`,
  };
  const { id, ...defaultValues } = values;

  const form = useForm<RequirementFormInput, unknown, RequirementFormData>({
    resolver: zodResolver(requirementFormSchema),
    defaultValues,
  });
  const { errors } = form.formState;

  // The action re-validates, so send the raw strings rather than the parsed (null-ed) data.
  const submit = form.handleSubmit(() => {
    const input = form.getValues();
    startTransition(async () => {
      const result = mode === "create" ? await createRequirement(input) : await updateRequirement({ ...input, id });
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
            <Field data-invalid={Boolean(errors.name)}>
              <FieldLabel htmlFor={ids.name}>Name</FieldLabel>
              <Input
                id={ids.name}
                autoComplete="off"
                placeholder="e.g. Medical certificate"
                {...form.register("name")}
              />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={Boolean(errors.dueDate)}>
              <FieldLabel htmlFor={ids.due}>Due date (optional)</FieldLabel>
              <Input id={ids.due} type="date" {...form.register("dueDate")} />
              <FieldError errors={[errors.dueDate]} />
            </Field>
            <Field data-invalid={Boolean(errors.fileUrl)}>
              <FieldLabel htmlFor={ids.link}>Link to the file (optional)</FieldLabel>
              <Input
                id={ids.link}
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="https://drive.google.com/…"
                {...form.register("fileUrl")}
              />
              <FieldDescription>
                Paste a share link from Google Drive, OneDrive or similar. Check who the link is
                shared with.
              </FieldDescription>
              <FieldError errors={[errors.fileUrl]} />
            </Field>
            <Field data-invalid={Boolean(errors.notes)}>
              <FieldLabel htmlFor={ids.notes}>Notes (optional)</FieldLabel>
              <Textarea
                id={ids.notes}
                rows={2}
                placeholder="e.g. Needs the dean's signature"
                {...form.register("notes")}
              />
              <FieldError errors={[errors.notes]} />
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
