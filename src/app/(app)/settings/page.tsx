import { CalendarCog, CalendarOff, Download, ListChecks } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ContextForm } from "@/components/settings/context-form";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { contextToFormValues } from "@/lib/validations/context";
import { toManilaDateString } from "@/lib/dates";
import { splitDaysOff } from "@/lib/hours/days-off";
import { getChecklist } from "@/server/queries/checklist";
import { getDaysOff } from "@/server/queries/days-off";
import { getToolSuggestions } from "@/server/queries/logs";
import { getSettings } from "@/server/queries/settings";

export const metadata: Metadata = { title: "Settings · OJT Tracker" };

export default async function SettingsPage() {
  const [settings, toolSuggestions, checklist, daysOff] = await Promise.all([
    getSettings(),
    getToolSuggestions(),
    getChecklist(),
    getDaysOff(),
  ]);
  if (!settings) return null; // the layout already redirects to /setup
  const upcomingDaysOff = splitDaysOff(daysOff, toManilaDateString(new Date())).upcoming.length;

  return (
    <>
      <PageHeader title="Settings" />

      <Card>
        <CardHeader>
          <CardTitle>OJT context</CardTitle>
          <CardDescription>
            Background for your weekly reports. The AI only uses what you write here and in your logs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ContextForm initialValues={contextToFormValues(settings)} toolSuggestions={toolSuggestions} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dates, hours & schedule</CardTitle>
          <CardDescription>
            Start date, required hours, work days, daily cap, report due day, and your name, school
            and course for exports.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="w-full" render={<Link href="/setup" />} nativeButton={false}>
            <CalendarCog />
            Edit in setup wizard
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Holidays & days off</CardTitle>
          <CardDescription>
            {upcomingDaysOff === 0
              ? "Nothing coming up. Add holidays, suspensions or leave so they don't count as work days."
              : `${upcomingDaysOff} coming up. They don't count as work days, so your projected finish matches.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="w-full" render={<Link href="/time/days-off" />} nativeButton={false}>
            <CalendarOff />
            Manage days off
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Requirements checklist</CardTitle>
          <CardDescription>
            {checklist.progress.total === 0
              ? "MOA, medical certificate, evaluation and other documents."
              : `${checklist.progress.done} of ${checklist.progress.total} done. MOA, medical certificate, evaluation and other documents.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="w-full" render={<Link href="/checklist" />} nativeButton={false}>
            <ListChecks />
            Open checklist
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Exports & backup</CardTitle>
          <CardDescription>DTR and report PDFs/Word files, the full compilation, and a JSON backup of all data.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="w-full" render={<Link href="/exports" />} nativeButton={false}>
            <Download />
            Open exports
          </Button>
        </CardContent>
      </Card>
    </>
  );
}
