import { z } from "zod";
import {
  type ManagerialStatementAnalysisField,
  managerialStatementAnalysisFieldIssues,
  managerialStatementAnalysisFields,
} from "./managerial-statement-analysis-fields.ts";

// FAMA-89 (D1337): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the ten text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. A field problem is a 400; the three whole-set rules are
// not the schema's: they answer 200 with `invalid` (as MA-40's).
const shape = Object.fromEntries(
  managerialStatementAnalysisFields.map((field) => [field, z.string()]),
);

/** The ten inputs as text, then the page's own field rules. */
export const managerialStatementAnalysisInputSchema = z
  .strictObject(shape as Record<ManagerialStatementAnalysisField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of managerialStatementAnalysisFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
