import { z } from "zod";
import {
  investmentPropertyFieldIssues,
  investmentPropertyForm,
  MAX_YEARS,
} from "./investment-property.ts";

// FAMA-54 (D1183 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the four inputs as typed, m being the number of fair values; page state (focus, the
// sample loaded, field errors, the result) never travels.
const text = z.string().max(20);

/** C, R, n and FV_1..FV_m as text, then the page's own field rules, `years_exceed_life` included. */
export const investmentPropertyInputSchema = z
  .strictObject({
    cost: text,
    residual: text,
    life: text,
    fairValues: z.array(text).min(1).max(MAX_YEARS),
  })
  .superRefine((input, context) => {
    for (const { path, code } of investmentPropertyFieldIssues(investmentPropertyForm(input))) {
      // m is not on the wire: its only possible issue here belongs to the fair values sent.
      const wire = path[0] === "years" ? ["fairValues"] : [...path];
      context.addIssue({ code: "custom", path: wire, message: code });
    }
  });
