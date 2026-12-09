import { z } from "zod";
import { variableCostingFieldIssues } from "./variable-costing.ts";

// FAMA-39 (D1090): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it.
const text = z.string().max(40);
/** Exactly these nine fields, each by `variableCostingFieldIssues` (both cross-field rules too). */
export const variableCostingInputSchema = z
  .strictObject({
    unitPrice: text,
    unitVariableProductionCost: text,
    fixedManufacturingOverhead: text,
    unitVariableSellingAdmin: text,
    fixedSellingAdmin: text,
    beginningUnits: text,
    beginningFixedOverheadPerUnit: text,
    productionUnits: text,
    salesUnits: text,
  })
  .superRefine((inputs, context) => {
    for (const { path, code } of variableCostingFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
