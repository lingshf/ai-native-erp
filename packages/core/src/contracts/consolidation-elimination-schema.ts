import { z } from "zod";
import { consolidationEliminationFieldIssues } from "./consolidation-elimination.ts";

// FAMA-31 (D1046): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
/** Exactly these nine fields, each by the shared field rule. A `result` sent along fails as unknown. */
export const consolidationEliminationInputSchema = z
  .strictObject({
    cost: text,
    ownershipPercent: text,
    subsidiaryOpeningEquity: text,
    subsidiaryNetIncome: text,
    subsidiaryDividends: text,
    parentOwnIncome: text,
    intraSales: text,
    intraCost: text,
    unsoldPercent: text,
  })
  .superRefine((inputs, context) => {
    for (const { path, code } of consolidationEliminationFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
