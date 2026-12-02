import { z } from "zod";
import { accountCodeSchema, companyCodeSchema, periodSchema } from "./master-data.ts";

// FAMA-03 (D844): the read-only management accounting endpoints. A subpath export (D814): it
// stays out of the barrel and out of the first screen. Numbers travel as decimal strings.
const input = z.string().regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/u);
const decimal = z
  .string()
  .max(40)
  .regex(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/u);
const issues = z
  .array(
    z.strictObject({
      path: z.array(z.union([z.string().max(60), z.number().int().min(0)])).max(4),
      code: z.string().max(100),
    }),
  )
  .min(1)
  .max(60);

export const cvpInputsSchema = z.strictObject({
  price: input,
  unitVariableCost: input,
  fixedCost: input,
  targetProfit: input,
  actualVolume: input,
});
export const cvpFactorSchema = z.enum(["price", "unitVariableCost", "fixedCost", "actualVolume"]);
export const cvpResultSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("result"),
    unitContribution: decimal,
    contributionRatio: decimal,
    breakEvenVolume: decimal,
    breakEvenSales: decimal,
    targetVolume: decimal,
    targetSales: decimal,
    actualSales: decimal,
    actualContribution: decimal,
    actualProfit: decimal,
    marginOfSafety: z.strictObject({
      volume: decimal,
      sales: decimal,
      ratio: decimal.nullable(),
    }),
    operatingLeverage: decimal.nullable(),
    sensitivity: z
      .array(
        z.strictObject({
          factor: cvpFactorSchema,
          profit: decimal,
          coefficient: decimal.nullable(),
        }),
      )
      .length(4),
  }),
  z.strictObject({ status: z.literal("invalid"), issues }),
]);

export const cvpActualsRequestSchema = z.strictObject({
  company: companyCodeSchema,
  month: periodSchema.shape.month,
  product: companyCodeSchema,
  expenseAccounts: z.array(accountCodeSchema).max(50),
});
export const cvpActualsResultSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("result"),
    currency: z.string().length(3),
    volume: decimal,
    revenue: decimal,
    cost: decimal,
    price: decimal,
    unitVariableCost: decimal,
    fixedCost: decimal,
  }),
  z.strictObject({ status: z.literal("invalid"), issues }),
]);

export type CvpInputsDto = z.infer<typeof cvpInputsSchema>;
export type CvpResultDto = z.infer<typeof cvpResultSchema>;
export type CvpActualsRequestDto = z.infer<typeof cvpActualsRequestSchema>;
export type CvpActualsResultDto = z.infer<typeof cvpActualsResultSchema>;
