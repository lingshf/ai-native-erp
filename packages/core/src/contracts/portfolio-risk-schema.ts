import { z } from "zod";
import {
  type PortfolioRiskField,
  portfolioRiskFieldIssues,
  portfolioRiskFields,
} from "./portfolio-risk-fields.ts";

// FAMA-83 (D1322 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict object
// of exactly the six text keys; the page's own field rules then run on them, so the schema
// accepts exactly what the page does. Every field problem is a 400; there is no whole-set rule.
const shape = Object.fromEntries(portfolioRiskFields.map((field) => [field, z.string()]));

/** The six inputs as text, then the page's own field rules. */
export const portfolioRiskInputSchema = z
  .strictObject(shape as Record<PortfolioRiskField, z.ZodString>)
  .superRefine((input, context) => {
    for (const { field, code } of portfolioRiskFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
