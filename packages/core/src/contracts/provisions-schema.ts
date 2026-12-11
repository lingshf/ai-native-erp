import { z } from "zod";
import { MAX_OUTCOMES, provisionFieldIssues } from "./provisions.ts";

// FAMA-48 (D1141 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The input is
// discriminated by `mode`: an outcome mode carries only its rows and the range mode only its two
// bounds, so a key of the other mode is an extra key. No UI state (focus, the sample loaded, the
// field errors, the other mode's rows kept aside) is part of it.
const text = z.string().max(20);
const common = {
  likelihood: text,
  years: text,
  rate: text,
  reimbursement: text,
  reimbursementCertainty: text,
};
const outcome = z.strictObject({ amount: text, probability: text });
const outcomes = z.array(outcome).min(1).max(MAX_OUTCOMES);

/** Exactly one mode's keys, 1–5 outcome rows, then the field rules. */
export const provisionInputSchema = z
  .discriminatedUnion("mode", [
    z.strictObject({ mode: z.literal("single"), outcomes, ...common }),
    z.strictObject({ mode: z.literal("population"), outcomes, ...common }),
    z.strictObject({ mode: z.literal("range"), low: text, high: text, ...common }),
  ])
  .superRefine((input, context) => {
    for (const { path, code } of provisionFieldIssues(input))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
