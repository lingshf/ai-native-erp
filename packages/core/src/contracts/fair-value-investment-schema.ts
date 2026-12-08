import { z } from "zod";
import { fairValueInvestmentFieldIssues } from "./fair-value-investment.ts";

// FAMA-35 (D1068): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
/** Exactly these five fields, each by `fairValueInvestmentFieldIssues`. A `result` fails as unknown. */
export const fairValueInvestmentInputSchema = z
  .strictObject({
    purchasePrice: text,
    transactionCosts: text,
    fairValues: z.array(text),
    dividends: text,
    disposalPrice: text,
  })
  .superRefine((inputs, context) => {
    for (const { path, code } of fairValueInvestmentFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
