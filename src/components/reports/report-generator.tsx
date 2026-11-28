"use client";

import { Check, ClipboardCopy, ClipboardPaste } from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { CompiledDay } from "@/lib/ai/compile";
import {
  buildWeeklyReportPrompt,
  combinePromptForChat,
  type ReportContext,
} from "@/lib/ai/prompts/weekly-report";
import type { OjtWeek } from "@/lib/reports/weeks";
import {
  DEFAULT_REPORT_OPTIONS,
  LANGUAGES,
  LENGTHS,
  TONES,
  type ReportOptionsInput,
} from "@/lib/validations/report";
import { pasteReportResult } from "@/server/actions/reports";

type Template = { id: string; name: string; sections: string[] };

type Props = {
  week: OjtWeek;
  days: CompiledDay[];
  context: ReportContext;
  templates: Template[];
  defaultTemplateId: string;
  hasReport: boolean;
  isSubmitted: boolean;
};

const TONE_LABELS = { "semi-formal": "Semi-formal", formal: "Formal" } as const;
const LENGTH_LABELS = { short: "Short", standard: "Standard", detailed: "Detailed" } as const;
const LANGUAGE_LABELS = { english: "English", filipino: "Filipino", taglish: "Taglish" } as const;

function Segmented<T extends string>(props: {
  legend: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{props.legend}</FieldLegend>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${props.options.length}, minmax(0, 1fr))` }}>
        {props.options.map((option) => (
          <Button
            key={option}
            type="button"
            variant={props.value === option ? "default" : "outline"}
            className="h-9 px-1"
            aria-pressed={props.value === option}
            onClick={() => props.onChange(option)}
          >
            {props.labels[option]}
          </Button>
        ))}
      </div>
    </FieldSet>
  );
}

/** Copies text, falling back to selecting a textarea when the Clipboard API isn't available (plain http on a LAN IP). */
async function copyText(text: string, fallback: HTMLTextAreaElement | null) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (!fallback) return false;
    fallback.focus();
    fallback.select();
    return document.execCommand("copy");
  }
}

export function ReportGenerator(props: Props) {
  const { week, days, context, templates, hasReport, isSubmitted } = props;
  const [options, setOptions] = useState<ReportOptionsInput>({
    ...DEFAULT_REPORT_OPTIONS,
    templateId: props.defaultTemplateId,
  });
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();
  const promptRef = useRef<HTMLTextAreaElement>(null);

  const template = templates.find((t) => t.id === options.templateId) ?? templates[0];
  const prompt = useMemo(
    () =>
      combinePromptForChat(
        buildWeeklyReportPrompt({ week, context, sections: template.sections, options, days }),
      ),
    [week, context, template, options, days],
  );

  const set = <K extends keyof ReportOptionsInput>(key: K, value: ReportOptionsInput[K]) =>
    setOptions((current) => ({ ...current, [key]: value }));

  async function handleCopy() {
    const ok = await copyText(prompt, promptRef.current);
    if (!ok) {
      toast.error("Couldn't copy. Open “Show prompt” and copy it by hand.");
      return;
    }
    setCopied(true);
    toast.success("Prompt copied. Paste it into your AI chat.");
    setTimeout(() => setCopied(false), 2500);
  }

  function handleUseAnswer() {
    setError(null);
    startTransition(async () => {
      const result = await pasteReportResult({ weekStart: week.weekStart, options, text: answer });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setAnswer("");
      toast.success("Draft created. Review and edit it below.");
    });
  }

  if (isSubmitted) {
    return (
      <p className="text-sm text-muted-foreground">
        This report is marked submitted. Move it back to draft below to paste a new AI answer.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4" aria-labelledby="step-options">
        <h3 id="step-options" className="text-sm font-semibold">
          1. Options
        </h3>
        <FieldSet>
          <FieldLegend variant="label">Template</FieldLegend>
          <div className="flex flex-wrap gap-1.5">
            {templates.map((t) => (
              <Button
                key={t.id}
                type="button"
                variant={options.templateId === t.id ? "default" : "outline"}
                className="h-9"
                aria-pressed={options.templateId === t.id}
                onClick={() => set("templateId", t.id)}
              >
                {t.name}
              </Button>
            ))}
          </div>
          <FieldDescription>{template.sections.join(" → ")}</FieldDescription>
        </FieldSet>
        <Segmented legend="Tone" options={TONES} labels={TONE_LABELS} value={options.tone} onChange={(v) => set("tone", v)} />
        <Segmented
          legend="Length"
          options={LENGTHS}
          labels={LENGTH_LABELS}
          value={options.length}
          onChange={(v) => set("length", v)}
        />
        <Segmented
          legend="Language"
          options={LANGUAGES}
          labels={LANGUAGE_LABELS}
          value={options.language}
          onChange={(v) => set("language", v)}
        />
        <Field>
          <FieldLabel htmlFor="report-notes">
            Extra notes for this week <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <Textarea
            id="report-notes"
            rows={2}
            placeholder="e.g. Mention that I presented in the team meeting"
            value={options.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </Field>
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="step-copy">
        <h3 id="step-copy" className="text-sm font-semibold">
          2. Copy the prompt into a free AI chat
        </h3>
        <p className="text-sm text-muted-foreground">
          Paste it into claude.ai, ChatGPT, or Gemini. Only this week&apos;s logs are included.
        </p>
        <Button type="button" size="lg" onClick={handleCopy}>
          {copied ? <Check /> : <ClipboardCopy />}
          {copied ? "Copied" : "Copy prompt"}
        </Button>
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">Show prompt</summary>
          <Textarea
            ref={promptRef}
            readOnly
            value={prompt}
            rows={10}
            className="mt-2 font-mono text-xs"
            aria-label="Prompt to copy"
          />
        </details>
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="step-paste">
        <h3 id="step-paste" className="text-sm font-semibold">
          3. Paste the AI&apos;s answer
        </h3>
        {hasReport && (
          <p className="text-sm text-muted-foreground">
            This replaces the text in the editor. The current text stays in the version history.
          </p>
        )}
        <Textarea
          rows={6}
          placeholder="Paste the whole answer here. Extra text around the JSON is fine."
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          aria-label="AI answer"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "paste-error" : undefined}
        />
        {error && (
          <p id="paste-error" role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="button" size="lg" variant="outline" onClick={handleUseAnswer} disabled={isPending || !answer.trim()}>
          <ClipboardPaste />
          {isPending ? "Checking…" : "Use this answer"}
        </Button>
      </section>
    </div>
  );
}
