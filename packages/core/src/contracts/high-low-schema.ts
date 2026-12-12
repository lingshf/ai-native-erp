import { z } from "zod";
import { highLowFieldIssues, highLowTie, highLowUnits, MAX_ROWS, MIN_ROWS } from "./high-low.ts";

// FAMA-51 (D1166 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the inputs: `forecast` must be present, null when none is entered, and page state
// (focus, the sample loaded, field errors, the result) never travels.
const text = z.string().max(20);

/** 2–12 periods and the forecast, then the page's own field rules and, once they pass, `tie`. */
export const highLowInputSchema = z
  .strictObject({
    rows: z
      .array(z.strictObject({ activity: text, cost: text }))
      .min(MIN_ROWS)
      .max(MAX_ROWS),
    forecast: text.nullable(),
  })
  .superRefine((input, context) => {
    const issues = highLowFieldIssues(input);
    for (const { path, code } of issues)
      context.addIssue({ code: "custom", path: [...path], message: code });
    if (!issues.length && highLowTie(highLowUnits(input)))
      context.addIssue({ code: "custom", path: ["rows"], message: "tie" });
  });
