import { z } from "zod";
import { nonmonetaryExchangeFieldIssues } from "./nonmonetary-exchange-fields.ts";

// FAMA-62 (D1240 ②): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. A strict union by
// `bootDirection`: `none` has exactly five keys, `paid` and `received` exactly six with `boot`.
// The page's own field rules then run on them, so the schema accepts exactly what the page does.
const text = z.string();
const measured = {
  fairValueBasis: z.enum(["yes", "no"]),
  carryingAmount: text,
  fairValue: text,
};

/** The shown inputs as text in the page's order, then the page's own field rules. */
export const nonmonetaryExchangeInputSchema = z
  .discriminatedUnion("bootDirection", [
    z.strictObject({ ...measured, bootDirection: z.literal("none"), fees: text }),
    z.strictObject({
      ...measured,
      bootDirection: z.enum(["paid", "received"]),
      boot: text,
      fees: text,
    }),
  ])
  .superRefine((input, context) => {
    for (const { field, code } of nonmonetaryExchangeFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [field], message: code });
    }
  });
