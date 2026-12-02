import { z } from "zod";
import { accountCodeSchema, companyCodeSchema, periodSchema } from "./master-data.ts";
import { dimensionCodeSchema, dimensionValueCodeSchema } from "./dimensions.ts";
import { decimalStringSchema as decimal } from "./management-decimal.ts";

// FAMA-06 (D862): departmental P&L by one dimension, and a read-only allocation candidate. Its
// own subpath (D814), so the CVP page never loads the dimension contract it depends on.
const dimension = dimensionCodeSchema;
const dimensionValue = dimensionValueCodeSchema;
const income = z.strictObject({ revenue: decimal, expense: decimal, profit: decimal });
export const segmentsQuerySchema = z.strictObject({
  company: companyCodeSchema,
  month: periodSchema.shape.month,
  dimension,
});
export const segmentsSchema = z.strictObject({
  currency: z.string().length(3),
  dimension: z.strictObject({ code: dimension, name: z.string().max(120) }),
  columns: z
    .array(income.extend({ code: dimensionValue, name: z.string().max(120), active: z.boolean() }))
    .max(50),
  unassigned: income,
  total: income,
});
export const allocationRequestSchema = z.strictObject({
  company: companyCodeSchema,
  month: periodSchema.shape.month,
  account: accountCodeSchema,
  dimension,
  source: dimensionValue,
  targets: z
    .array(
      z.strictObject({
        value: dimensionValue,
        driver: z.string().regex(/^-?(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/u),
      }),
    )
    .min(2)
    .max(200),
  language: z.enum(["zh", "en"]),
});

export type SegmentsQueryDto = z.infer<typeof segmentsQuerySchema>;
export type SegmentsDto = z.infer<typeof segmentsSchema>;
export type AllocationRequestDto = z.infer<typeof allocationRequestSchema>;
