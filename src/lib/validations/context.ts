import { z } from "zod";
import { optionalText } from "./common";
import { tagList } from "./daily-log";

/** OJT context: background the AI uses for weekly reports (PLAN.md §4 Inputs). */
export const contextSchema = z.object({
  companyName: optionalText(200),
  companyOverview: optionalText(2000),
  department: optionalText(200),
  roleTitle: optionalText(200),
  supervisorName: optionalText(200),
  assignment: optionalText(2000),
  toolsUsed: tagList,
  extraContext: optionalText(2000),
});

export type ContextInput = z.input<typeof contextSchema>;
export type ContextData = z.output<typeof contextSchema>;

type SavedContext = { [K in Exclude<keyof ContextInput, "toolsUsed">]: string | null } & {
  toolsUsed: string[];
};

/** Form values from the saved Settings row (nulls become empty strings). */
export function contextToFormValues(saved: SavedContext): ContextInput {
  return {
    companyName: saved.companyName ?? "",
    companyOverview: saved.companyOverview ?? "",
    department: saved.department ?? "",
    roleTitle: saved.roleTitle ?? "",
    supervisorName: saved.supervisorName ?? "",
    assignment: saved.assignment ?? "",
    toolsUsed: saved.toolsUsed,
    extraContext: saved.extraContext ?? "",
  };
}
