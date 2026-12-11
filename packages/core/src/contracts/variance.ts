import { z } from "zod";
import { journalDraftSchema } from "./journals.ts";
import { companyCodeSchema } from "./master-data.ts";

// FAMA-07 (D863): standard cost variances. A subpath export of its own (D814) so no other route
// loads these schemas (D454). The request shape only; signs, places and limits are checked by the
// service so each failure carries its `api.error.variance.*` key.
const decimal = z
  .string()
  .max(40)
  .regex(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/u);
const account = z.string().regex(/^[1-9]\d{3}$/u);
const verdict = z.enum(["favourable", "unfavourable", "even"]);
const kind = z.enum(["materialsPrice", "materialsQuantity", "labourRate", "labourEfficiency"]);
const role = z.enum([
  "productionCost",
  "materialsPrice",
  "materialsQuantity",
  "labourRate",
  "labourEfficiency",
  "materials",
  "wages",
]);
export const varianceInputsSchema = z.strictObject({
  units: decimal,
  standardQuantity: decimal,
  standardPrice: decimal,
  actualQuantity: decimal,
  actualPrice: decimal,
  standardHours: decimal,
  standardRate: decimal,
  actualHours: decimal,
  actualRate: decimal,
});
export const varianceAccountsSchema = z.strictObject({
  productionCost: account,
  materials: account,
  wages: account,
  materialsPrice: account,
  materialsQuantity: account,
  labourRate: account,
  labourEfficiency: account,
});
/** Without `accounts` the variances and the entry layout come back with no candidate. */
export const varianceRequestSchema = z.strictObject({
  company: companyCodeSchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/u),
  inputs: varianceInputsSchema,
  accounts: varianceAccountsSchema.optional(),
});
const costs = z.strictObject({ materials: decimal, labour: decimal, total: decimal });
export const varianceResultSchema = z.strictObject({
  company: companyCodeSchema,
  date: z.string().max(10),
  currency: z.string().length(3),
  scale: z.number().int().min(0).max(4),
  standard: costs,
  actual: costs,
  variances: z
    .array(z.strictObject({ kind, amount: decimal, verdict, roundingNote: z.boolean() }))
    .length(4),
  lines: z
    .array(z.strictObject({ role, debit: decimal, credit: decimal }))
    .min(1)
    .max(7),
  candidate: journalDraftSchema.nullable(),
});
export type VarianceInputsDto = z.infer<typeof varianceInputsSchema>;
export type VarianceAccountsDto = z.infer<typeof varianceAccountsSchema>;
export type VarianceRequestDto = z.infer<typeof varianceRequestSchema>;
export type VarianceResultDto = z.infer<typeof varianceResultSchema>;
