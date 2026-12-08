import { z } from "zod";
import { equityMethodFieldIssues } from "./equity-method.ts";

// FAMA-30 (D1042): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
/** Exactly these six fields, each by `equityMethodFieldIssues`. A `result` sent along fails as unknown. */
export const equityMethodInputSchema = z
  .strictObject({
    cost: text,
    investeeFairNetAssets: text,
    ownershipPercent: text,
    investeeNetIncome: text,
    investeeOci: text,
    investeeDividends: text,
  })
  .superRefine((inputs, context) => {
    for (const { path, code } of equityMethodFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
