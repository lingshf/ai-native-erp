import { z } from "zod";
import { fixedAssetDepreciationFieldIssues } from "./fixed-asset-depreciation.ts";

// FAMA-38 (D1086): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
/** Exactly these four fields, each by `fixedAssetDepreciationFieldIssues` (residual < cost too). */
export const fixedAssetDepreciationInputSchema = z
  .strictObject({
    cost: text,
    residualValue: text,
    usefulLifeYears: text,
    method: text,
  })
  .superRefine((inputs, context) => {
    for (const { path, code } of fixedAssetDepreciationFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
