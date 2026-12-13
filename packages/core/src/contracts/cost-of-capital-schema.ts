import { z } from "zod";
import { costOfCapitalFieldIssues } from "./cost-of-capital.ts";

// FAMA-56 (D1195 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the ten inputs as decimal text; the page's own field rules (below_risk_free included)
// then run on them, so every input the page accepts is accepted here too.
const text = z.string().max(20);

/** The ten inputs as text, then the page's own field rules. */
export const costOfCapitalInputSchema = z
  .strictObject({
    riskFree: text,
    beta: text,
    marketReturn: text,
    dividend: text,
    price: text,
    growth: text,
    debtRate: text,
    taxRate: text,
    debtValue: text,
    equityValue: text,
  })
  .superRefine((input, context) => {
    for (const { path, code } of costOfCapitalFieldIssues(input)) {
      context.addIssue({ code: "custom", path: [...path], message: code });
    }
  });
