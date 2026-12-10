import { z } from "zod";
import {
  MAX_DEPARTMENTS,
  MIN_DEPARTMENTS,
  supportAllocationFieldIssues,
} from "./support-allocation.ts";

// FAMA-42 (D1120 ④): the wire schema lives apart from the rules so the page, which calculates
// without it, does not bundle it; the server and the interpret request use it. There is no name
// field: a department's name stays on the page.
const text = z.string().max(20);
const service = z.strictObject({
  cost: text,
  toServices: z.array(text).max(MAX_DEPARTMENTS),
  toProduction: z.array(text).max(MAX_DEPARTMENTS),
});
/** Every row's slots match the counts, a department's own slot is empty, then the field rules. */
export const supportAllocationInputSchema = z
  .strictObject({
    services: z.array(service).min(MIN_DEPARTMENTS).max(MAX_DEPARTMENTS),
    productionCount: z.number().int().min(MIN_DEPARTMENTS).max(MAX_DEPARTMENTS),
  })
  .superRefine((input, context) => {
    const shapeIssue = input.services.findIndex(
      (row, i) =>
        row.toServices.length !== input.services.length ||
        row.toProduction.length !== input.productionCount ||
        row.toServices[i] !== "",
    );
    if (shapeIssue >= 0) {
      context.addIssue({ code: "custom", path: ["services", shapeIssue], message: "shape" });
      return;
    }
    for (const { path, code } of supportAllocationFieldIssues(input))
      context.addIssue({ code: "custom", path: [...path], message: code });
  });
