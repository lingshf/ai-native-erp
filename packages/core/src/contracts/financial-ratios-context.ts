import { z } from "zod";
import {
  type Dupont,
  dupontFactors,
  type FinancialRatios,
  type Ratio,
  type RatioKey,
  ratioKeys,
} from "./financial-ratios.ts";

// FAMA-14 (D922 ⑦, D926): the `statements` interpret context's `ratios` key. Only the server
// imports it; the ledger reports page imports `financial-ratios.ts` alone, so the browser chunk
// never builds this schema.
const shown = z.string().min(1).max(40);
const ratioSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("value"),
    numerator: shown,
    denominator: shown,
    display: shown,
  }),
  z.strictObject({
    status: z.literal("notApplicable"),
    reason: z.literal("nonPositiveDenominator"),
  }),
]);
const dupontSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("value"),
    netMargin: shown,
    assetTurnover: shown,
    equityMultiplier: shown,
    product: shown,
  }),
  z.strictObject({
    status: z.literal("notApplicable"),
    reason: z.literal("factorNotApplicable"),
    factors: z.array(z.enum(dupontFactors)).min(1).max(3),
  }),
]);
/** The `statements` context's `ratios` key (D922 ⑦): a fixed strict object, no lists to cut. */
export const financialRatiosContextSchema = z.strictObject({
  ...(Object.fromEntries(ratioKeys.map((key) => [key, ratioSchema])) as Record<
    RatioKey,
    typeof ratioSchema
  >),
  dupont: dupontSchema,
});
export type FinancialRatiosContext = z.infer<typeof financialRatiosContextSchema>;

/** The ratios as the interpret context sends them: display strings only, no exact values. */
export function financialRatiosContext(ratios: FinancialRatios): FinancialRatiosContext {
  const strip = (item: Ratio | Dupont) => {
    if (item.status !== "value") return item;
    const { exact: _, ...shown } = item;
    return shown;
  };
  return financialRatiosContextSchema.parse({
    ...Object.fromEntries(ratioKeys.map((key) => [key, strip(ratios[key])])),
    dupont: strip(ratios.dupont),
  });
}
