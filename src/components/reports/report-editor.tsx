"use client";

import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Italic, List, ListOrdered, Redo2, Save, Undo2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { saveReportContent, setReportStatus } from "@/server/actions/reports";

type Status = "DRAFT" | "FINAL" | "SUBMITTED";

type Props = {
  weekStart: string;
  title: string;
  content: JSONContent;
  status: Status;
  submittedAt: string | null;
};

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      h2: e.isActive("heading", { level: 2 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const buttons = [
    { label: "Bold", icon: Bold, active: state.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: "Italic", icon: Italic, active: state.italic, run: () => editor.chain().focus().toggleItalic().run() },
    {
      label: "Heading",
      icon: Heading2,
      active: state.h2,
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Bullet list",
      icon: List,
      active: state.bullet,
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Numbered list",
      icon: ListOrdered,
      active: state.ordered,
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
  ];

  return (
    <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Formatting">
      {buttons.map(({ label, icon: Icon, active, run }) => (
        <Button
          key={label}
          type="button"
          size="icon-sm"
          variant={active ? "secondary" : "ghost"}
          aria-label={label}
          aria-pressed={active}
          onClick={run}
        >
          <Icon />
        </Button>
      ))}
      <span className="mx-1 w-px self-stretch bg-border" />
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label="Undo"
        disabled={!state.canUndo}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Undo2 />
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label="Redo"
        disabled={!state.canRedo}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Redo2 />
      </Button>
    </div>
  );
}

const STATUS_STEPS: { value: Status; label: string }[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "FINAL", label: "Final" },
  { value: "SUBMITTED", label: "Submitted" },
];

export function ReportEditor({ weekStart, title: initialTitle, content, status, submittedAt }: Props) {
  const [title, setTitle] = useState(initialTitle);
  const [dirty, setDirty] = useState(false);
  const [isPending, startTransition] = useTransition();

  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] } })],
    content,
    immediatelyRender: false, // avoids SSR hydration mismatches (Tiptap + Next.js)
    onUpdate: () => setDirty(true),
    editorProps: {
      attributes: {
        class:
          "tiptap min-h-64 rounded-lg border border-input px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30",
        "aria-label": "Report text",
      },
    },
  });

  function handleSave() {
    if (!editor) return;
    startTransition(async () => {
      const result = await saveReportContent({ weekStart, title, content: editor.getJSON() });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setDirty(false);
      toast.success("Saved as a new version");
    });
  }

  function handleStatus(next: Status) {
    startTransition(async () => {
      const result = await setReportStatus({ weekStart, status: next });
      if (!result.ok) toast.error(result.error);
      else toast.success(next === "SUBMITTED" ? "Marked submitted" : `Marked ${next.toLowerCase()}`);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <Field>
        <FieldLabel htmlFor="report-title">Title</FieldLabel>
        <Input
          id="report-title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setDirty(true);
          }}
        />
      </Field>

      {editor ? (
        <div className="flex flex-col gap-2">
          <Toolbar editor={editor} />
          <EditorContent editor={editor} />
        </div>
      ) : (
        <div className="min-h-64 animate-pulse rounded-lg border bg-muted/40" aria-hidden />
      )}

      <Button type="button" size="lg" onClick={handleSave} disabled={isPending || !dirty || !title.trim()}>
        <Save />
        {isPending ? "Saving…" : dirty ? "Save changes" : "Saved"}
      </Button>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Status</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {STATUS_STEPS.map((step) => (
            <Button
              key={step.value}
              type="button"
              variant={status === step.value ? "default" : "outline"}
              className={cn("h-9", status === step.value && "pointer-events-none")}
              aria-pressed={status === step.value}
              disabled={isPending || (dirty && status !== step.value)}
              onClick={() => handleStatus(step.value)}
            >
              {step.label}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          {dirty
            ? "Save your changes before changing the status."
            : status === "SUBMITTED" && submittedAt
              ? `Submitted ${submittedAt}. Handed to your coordinator outside the app.`
              : "Final = ready to hand in. Submitted = you've handed it to your coordinator."}
        </p>
      </fieldset>
    </div>
  );
}
