import { z } from "zod";
import {
  assetGroupImpairmentFieldIssues,
  assetGroupImpairmentForm,
  MAX_ASSETS,
  optionalAmount,
} from "./asset-group-impairment.ts";

// FAMA-55 (D1192): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. The keys are
// exactly the four inputs; k is the number of assets sent. An optional amount left empty or blank
// becomes null through the page's own `optionalAmount`; page state never travels. `overwrite`,
// not `transform`, keeps the schema representable in the OpenAPI document's JSON Schema.
const text = z.string().max(20);
const optional = text.nullable().overwrite(optionalAmount);

/** G, GNF, PV and the assets as text, then the page's own field rules. */
export const assetGroupImpairmentInputSchema = z
  .strictObject({
    goodwill: text,
    groupNetFairValue: optional,
    valueInUse: text,
    assets: z
      .array(z.strictObject({ carrying: text, netFairValue: optional }))
      .min(1)
      .max(MAX_ASSETS),
  })
  .superRefine((input, context) => {
    for (const { path, code } of assetGroupImpairmentFieldIssues(assetGroupImpairmentForm(input))) {
      context.addIssue({ code: "custom", path: [...path], message: code });
    }
  });
