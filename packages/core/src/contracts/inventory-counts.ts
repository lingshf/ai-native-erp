import { z } from "zod";
import { journalPlanSchema } from "./journals.ts";
import { companyCodeSchema } from "./master-data.ts";
import { tradeContractParts } from "./trade-documents.ts";

const { day, minor, fingerprint, limit } = tradeContractParts;

// INV-17b (INV-17 decision 1): stocktake submission, approval, rejection, cancellation and reads.
// Shape rules only; anything that needs the book (a surplus cost on a non-surplus line) is 17a's.
/** INV-17 decision 1: a count has 1 to 2,000 lines (17a's `COUNT_LINE_LIMIT`). */
export const INVENTORY_COUNT_LINE_LIMIT = 2000;
const countId = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/u);
const countNumber = z.string().regex(/^SC-\d{6}$/u);
const lineNo = z.string().regex(/^[1-9]\d{0,3}$/u);
/** A non-negative decimal with at most six places, as the trade documents write quantities. */
const decimal = z.string().regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/u);
const count = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const signed = z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER);
const state = z.enum(["submitted", "posted", "rejected", "cancelled"]);

export const inventoryCountIdSchema = countId;
export const inventoryCountStateSchema = state;

const countLineInput = z.strictObject({
  product: companyCodeSchema,
  countedQuantity: decimal,
  /** §16.5: the manual total cost of a surplus; whether the line is a surplus is 17a's check. */
  surplusCost: decimal.nullable().optional(),
});
export const inventoryCountSubmitSchema = z.strictObject({
  company: companyCodeSchema,
  countId,
  countDate: day,
  note: z.string().max(200),
  lines: z
    .array(countLineInput)
    .min(1)
    .max(INVENTORY_COUNT_LINE_LIMIT)
    .superRefine((lines, context) => {
      const seen = new Set<string>();
      lines.forEach(({ product }, index) => {
        if (seen.has(product))
          context.addIssue({
            code: "custom",
            path: [index, "product"],
            message: "duplicate product",
          });
        seen.add(product);
      });
    }),
});
/** Approve and its preview: `acknowledgeSimulated` must be `true` (INV-AC-34). */
export const inventoryCountApproveSchema = z.strictObject({
  company: companyCodeSchema,
  accountingDate: day,
  acknowledgeSimulated: z.literal(true),
  fingerprint: fingerprint.optional(),
});
export const inventoryCountRejectSchema = z.strictObject({
  company: companyCodeSchema,
  reason: z.string().max(200).regex(/\S/u),
});
export const inventoryCountCancelSchema = z.strictObject({
  company: companyCodeSchema,
  accountingDate: day,
  fingerprint: fingerprint.optional(),
});
export const inventoryCountCompanyQuerySchema = z.strictObject({ company: companyCodeSchema });
export const inventoryCountListQuerySchema = inventoryCountCompanyQuerySchema.extend({
  status: state.optional(),
  cursor: countNumber.optional(),
  limit,
});
export const inventoryCountLinesQuerySchema = inventoryCountCompanyQuerySchema.extend({
  cursor: lineNo.optional(),
  onlyDifferences: z.enum(["true", "false"]).default("false"),
  limit,
});

const summaryShape = {
  company: companyCodeSchema,
  countId,
  number: countNumber,
  countDate: day,
  note: z.string().max(200),
  commandHash: z.string().min(1),
  recordedAt: z.string().min(1).max(40),
  state,
  lineCount: count,
  differenceCount: count,
  accountingDate: day.nullable(),
};
export const inventoryCountSummarySchema = z.strictObject(summaryShape);
export const inventoryCountEventSchema = z.strictObject({
  company: companyCodeSchema,
  countId,
  kind: z.enum(["approved", "rejected", "cancelled"]),
  accountingDate: day.nullable(),
  journalId: z.string().min(1).nullable(),
  reason: z.string().max(200).nullable(),
  receiptKey: z.string().min(1),
  recordedAt: z.string().min(1).max(40),
});
export const inventoryCountSchema = z.strictObject({
  ...summaryShape,
  events: z.array(inventoryCountEventSchema).max(2),
});
/** Quantities are integer micros (1 unit = 1,000,000); the surplus cost is in minor units. */
export const inventoryCountLineSchema = z.strictObject({
  lineNo: z.number().int().min(1).max(INVENTORY_COUNT_LINE_LIMIT),
  product: companyCodeSchema,
  bookQuantityMicros: signed,
  countedQuantityMicros: count,
  surplusCostMinor: minor.nullable(),
});
export const inventoryCountPageSchema = z.strictObject({
  items: z.array(inventoryCountSummarySchema).max(500),
  nextCursor: countNumber.nullable(),
});
export const inventoryCountLinePageSchema = z.strictObject({
  items: z.array(inventoryCountLineSchema).max(500),
  nextCursor: lineNo.nullable(),
});
const directionTotal = z.strictObject({
  lines: z.number().int().min(0),
  costMinor: z.number().int().min(0),
});
/** §16.9: what approve or cancel would post; `journal` is null when nothing carries cost. */
export const inventoryCountPreviewSchema = z.strictObject({
  fingerprint,
  journal: journalPlanSchema.nullable(),
  /** D823: shortage and surplus line counts and costs, from the same postings as the journal. */
  summary: z.strictObject({ shortage: directionTotal, surplus: directionTotal }),
});

export type InventoryCountSubmitInput = z.infer<typeof inventoryCountSubmitSchema>;
export type InventoryCountApproveInput = z.infer<typeof inventoryCountApproveSchema>;
export type InventoryCountRejectInput = z.infer<typeof inventoryCountRejectSchema>;
export type InventoryCountCancelInput = z.infer<typeof inventoryCountCancelSchema>;
export type InventoryCountDto = z.infer<typeof inventoryCountSchema>;
export type InventoryCountPreviewDto = z.infer<typeof inventoryCountPreviewSchema>;
