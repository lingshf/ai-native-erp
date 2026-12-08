import { z } from "zod";
import { accountCodeSchema, companyCodeSchema } from "./master-data.ts";
import { dimensionMapSchema } from "./dimensions.ts";
import { journalPlanSchema } from "./journals.ts";

export {
  orderLineRemaining,
  orderLineRemainingMicros,
  tradeOrderInvoicingStatus,
} from "./trade-order-remaining.ts";

const id = z.uuidv4();
const fingerprint = z.string().regex(/^[0-9a-f]{64}$/u);
const day = z.iso.date();
const side = z.enum(["AP", "AR"]);
const poMatch = z.enum(["notApplicable", "matched", "exception"]);
const currency = z.string().regex(/^[A-Z]{3}$/u);
const lineId = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,59}$/u);
const decimal = z.string().regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/u);
const minor = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const signed = z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER);
const lines = <T extends z.ZodType>(line: T) => z.array(line).min(1).max(100);
const rounding = z.enum(["line", "document"]);
const orderLineInput = {
  lineId,
  product: companyCodeSchema,
  taxCode: companyCodeSchema,
  quantity: decimal,
  unitPrice: decimal,
  discountPercent: decimal,
  taxableCharge: decimal,
};
const orderHeader = {
  orderId: companyCodeSchema,
  side,
  party: companyCodeSchema,
  currency,
  orderDate: day,
  priceIncludesTax: z.boolean(),
  rounding,
};
export const tradeOrderCommandSchema = z.strictObject({
  company: companyCodeSchema,
  ...orderHeader,
  lines: lines(z.strictObject(orderLineInput)),
});
/** AI-10 (D870): the save request; `aiFilled` is split off before the command is hashed. */
export const tradeOrderSaveSchema = tradeOrderCommandSchema.extend({
  aiFilled: z.boolean().optional(),
});
export const tradeOrderSchema = z.strictObject({
  ...orderHeader,
  commandHash: fingerprint,
  recordedAt: z.iso.datetime({ precision: 3 }),
  aiFilled: z.boolean(),
  lines: lines(
    z.strictObject({
      ...orderLineInput,
      lineNo: z.number().int().min(1).max(100),
      net: minor,
      tax: minor,
      gross: minor,
    }),
  ),
});
export const tradeOrderInvoicingSchema = z.strictObject({
  order: tradeOrderSchema,
  invoiced: lines(z.strictObject({ lineId, invoicedQuantity: decimal, creditedQuantity: decimal })),
});
export const tradeOrderPreviewSchema = z.strictObject({
  lines: lines(
    z.strictObject({
      lineId,
      lineNo: z.number().int().min(1).max(100),
      net: minor,
      tax: minor,
      gross: minor,
    }),
  ),
  net: minor,
  tax: minor,
  gross: minor,
});
export const tradeInvoiceCommandSchema = z.strictObject({
  company: companyCodeSchema,
  documentId: id,
  side,
  party: companyCodeSchema,
  externalInvoice: z
    .string()
    .regex(/^[^\p{Cc}]*$/u)
    .max(100),
  currency,
  accountingDate: day,
  documentDate: day,
  taxDate: day,
  orderId: companyCodeSchema.nullable(),
  priceIncludesTax: z.boolean(),
  rounding,
  headerDimensions: dimensionMapSchema,
  matchingException: z
    .strictObject({
      confirmed: z.literal(true),
      reason: z
        .string()
        .regex(/^[^\p{Cc}]*$/u)
        .max(160),
    })
    .nullable(),
  lines: lines(
    z.strictObject({
      ...orderLineInput,
      taxCode: companyCodeSchema.nullable(),
      orderLineId: lineId.nullable(),
      dimensions: dimensionMapSchema,
    }),
  ),
});
const fxVersion = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
const fxRate = z.strictObject({ validFrom: day, version: fxVersion });
export const tradeInvoiceConfirmSchema = z.strictObject({
  command: tradeInvoiceCommandSchema,
  fingerprint,
  idempotencyKey: id,
  confirmation: z.literal("POST"),
  /** FX-05: required on a foreign-currency invoice, taken from the preview's `fx.rate`. */
  rate: fxRate.optional(),
  /** AI-10 (D870): the user-reported "AI drafted" label, outside the command and fingerprint. */
  aiFilled: z.boolean().optional(),
});
/** FX-05 (fx design §5.2): the accounting-currency amounts of a foreign invoice or credit note. */
const fxTotals = {
  rate: z.strictObject({
    type: z.enum(["spot", "closing"]),
    currency,
    validFrom: day,
    version: fxVersion,
    rate: z.string().regex(/^\d+\.\d{8}$/u),
    factor: z.literal([1, 10, 100, 1000, 10000]),
  }),
  netAccMinor: minor,
  taxAccMinor: minor,
  grossAccMinor: minor.min(1),
};
const fxCreditSchema = z.strictObject(fxTotals);
/**
 * FX-06: one item's H and U shares and realized difference (signed; mirrors are negated).
 * FX-14 (D895): `realizedEffect` is the booked direction, `none` exactly when the amount is 0.
 */
const fxItemShare = {
  itemId: id,
  histAccMinor: signed,
  unrealizedAccMinor: signed,
  realizedAccMinor: signed,
  realizedEffect: z.enum(["gain", "loss", "none"]),
};
const effectMatchesAmount = (share: {
  readonly realizedAccMinor: number;
  readonly realizedEffect: string;
}) => !share.realizedAccMinor === (share.realizedEffect === "none");
const effectIssue = { path: ["realizedEffect"], message: "effect_amount" };
const fxItemShares = lines(z.strictObject(fxItemShare).refine(effectMatchesAmount, effectIssue));
const fxSettlementSchema = z.strictObject({
  rate: fxTotals.rate,
  settingsRevision: fxVersion,
  items: lines(
    z
      .strictObject({ ...fxItemShare, paidAccMinor: minor, discountAccMinor: minor })
      .refine(effectMatchesAmount, effectIssue),
  ),
});
/** A credit's totals, an advance's H, an apply's shares, or a cancel's or reversal's mirror. */
const fxActionSchema = z.union([
  fxCreditSchema,
  z.strictObject({ rate: fxTotals.rate, grossAccMinor: minor.min(1) }),
  z.strictObject({ settingsRevision: fxVersion, items: fxItemShares }),
  z.strictObject({ items: fxItemShares }),
]);
const fxInvoiceSchema = z.strictObject({
  ...fxTotals,
  lines: lines(
    z.strictObject({
      lineNo: z.number().int().min(1).max(100),
      netAccMinor: minor,
      deductibleTaxAccMinor: minor,
      expenseTaxAccMinor: minor,
      grossAccMinor: minor,
    }),
  ),
});
const amounts = {
  net: minor,
  tax: minor,
  gross: minor,
  deductibleTax: minor,
  nonDeductibleTax: minor,
  expense: minor,
  cashDiscountBase: minor,
};
const treatment = z.enum(["standard", "zero", "exempt"]);
export const tradeSettlementCommandSchema = z.strictObject({
  company: companyCodeSchema,
  paymentId: id,
  side,
  party: companyCodeSchema,
  currency,
  accountingDate: day,
  documentDate: day,
  taxDate: day,
  items: lines(
    z.strictObject({
      itemId: id,
      revision: minor.min(1),
      gross: minor.min(1),
      takeDiscount: z.boolean(),
    }),
  ),
});
export const tradeSettlementConfirmSchema = z.strictObject({
  command: tradeSettlementCommandSchema,
  fingerprint,
  idempotencyKey: id,
  confirmation: z.literal("POST"),
  /** FX-06: required on a foreign-currency settlement, taken from the preview's `fx.rate`. */
  rate: fxRate.optional(),
});
const settlementAmounts = {
  gross: minor,
  cash: minor,
  discount: minor,
  allocations: lines(
    z.strictObject({
      segments: z
        .array(z.strictObject({ dimensions: dimensionMapSchema, gross: minor.min(1) }))
        .max(100)
        .optional(),
      itemId: id,
      revision: minor.min(1),
      gross: minor.min(1),
      net: minor,
      tax: minor,
      discount: minor,
      cash: minor,
      discountAvailable: z.boolean(),
      discountDate: day,
      settledGross: minor,
      remainingGross: minor,
      remainingNet: minor,
      remainingTax: minor,
    }),
  ),
};
export const tradeSettlementPreviewSchema = z.strictObject({
  fingerprint,
  ...settlementAmounts,
  journal: journalPlanSchema,
  /** FX-06: only on foreign-currency settlements. */
  fx: fxSettlementSchema.optional(),
});
export const tradeSettlementReceiptSchema = z.strictObject({
  ...settlementAmounts,
  fx: fxSettlementSchema.optional(),
  company: companyCodeSchema,
  paymentId: id,
  idempotencyKey: id,
  fingerprint,
  sourceRef: z.string().max(100),
  journalIds: z.array(id).min(1).max(2),
  postedAt: z.iso.datetime({ precision: 3 }),
});
export type TradeSettlementCommandDto = z.infer<typeof tradeSettlementCommandSchema>;
export type TradeSettlementPreviewDto = z.infer<typeof tradeSettlementPreviewSchema>;
export type TradeSettlementReceiptDto = z.infer<typeof tradeSettlementReceiptSchema>;
export const tradeCalculationSchema = z.strictObject({
  ...amounts,
  algorithm: z.literal("trade-v1-half-up-largest-remainder"),
  currency,
  scale: z.number().int().min(0).max(4),
  priceMode: z.enum(["exclusive", "inclusive"]),
  rounding,
  lines: lines(
    z.strictObject({
      ...amounts,
      id: lineId,
      taxCode: companyCodeSchema,
      treatment,
      roundingSource: z.strictObject({
        lineIndex: z.number().int().min(0).max(99),
        group: z.tuple([z.string(), treatment, z.string(), z.string()]),
        exactTaxNumerator: z.string().regex(/^\d+$/u),
        exactTaxDenominator: z.string().regex(/^[1-9]\d*$/u),
        lineRoundedTax: minor,
        adjustment: signed,
      }),
    }),
  ),
});
export const tradeLineMatchSchema = z.strictObject({
  lineId,
  orderLineId: lineId,
  orderQuantity: decimal,
  previouslyInvoiced: decimal,
  quantity: decimal,
  expectedNet: minor,
  invoiceNet: minor,
  variance: signed,
  withinTolerance: z.boolean(),
});
// The inventory block: INV-03 receipt lines (purchases), INV-04 issue lines (sales).
const inventoryLineNo = z.number().int().min(1).max(100);
export const tradeInventoryReceiptLineSchema = z.strictObject({
  kind: z.literal("receipt"),
  lineId,
  lineNo: inventoryLineNo,
  product: companyCodeSchema,
  quantity: decimal,
  inventoryAccount: accountCodeSchema,
  cost: minor,
});
export const tradeInventoryConsumptionSchema = z.strictObject({
  layerSequence: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
  inventoryAccount: accountCodeSchema,
  quantity: decimal,
  cost: minor,
});
export const tradeInventoryIssueLineSchema = z.strictObject({
  kind: z.literal("issue"),
  lineId,
  lineNo: inventoryLineNo,
  product: companyCodeSchema,
  quantity: decimal,
  cogsAccount: accountCodeSchema,
  cost: minor,
  /** Line net minus cost; negative when sold below cost. */
  margin: signed,
  consumptions: z.array(tradeInventoryConsumptionSchema).min(1),
});
export const tradeInventoryPlanSchema = z.strictObject({
  lines: z
    .array(
      z.discriminatedUnion("kind", [
        tradeInventoryReceiptLineSchema,
        tradeInventoryIssueLineSchema,
      ]),
    )
    .max(100),
});
export const tradeInvoicePreviewSchema = z.strictObject({
  fingerprint,
  side,
  externalNoNormalized: z.string().min(1).max(100),
  calculation: tradeCalculationSchema,
  poMatch,
  matches: z.array(tradeLineMatchSchema).max(100),
  dueDate: day,
  discountDate: day,
  controlAccount: accountCodeSchema,
  journal: journalPlanSchema,
  inventory: tradeInventoryPlanSchema,
  /** Only on foreign-currency invoices. */
  fx: fxInvoiceSchema.optional(),
});
export const tradeInvoiceReceiptSchema = z.strictObject({
  company: companyCodeSchema,
  documentId: id,
  idempotencyKey: id,
  fingerprint,
  sourceRef: z.string().regex(/^[ -~]{1,100}$/u),
  journalIds: z.array(id).min(1).max(2),
  poMatch,
  gross: minor,
  postedAt: z.iso.datetime({ precision: 3 }),
  /** Only on invoices with stock lines. */
  inventory: tradeInventoryPlanSchema.optional(),
  /** Only on foreign-currency invoices. */
  fx: fxInvoiceSchema.optional(),
});
export const openItemSchema = z.strictObject({
  kind: z.enum(["invoice", "advance", "credit"]),
  segments: z
    .array(
      z.strictObject({
        dimensions: dimensionMapSchema,
        gross: minor.min(1),
        remainingGross: minor,
      }),
    )
    .min(1)
    .max(100),
  discountPercent: decimal,
  allowPartialDiscount: z.boolean(),
  itemId: id,
  side,
  party: companyCodeSchema,
  externalNo: z.string().max(100),
  controlAccount: accountCodeSchema,
  dimensions: dimensionMapSchema,
  currency,
  accountingDate: day,
  documentDate: day,
  dueDate: day,
  discountDate: day,
  gross: minor,
  net: minor,
  tax: minor,
  remainingGross: minor,
  remainingNet: minor,
  remainingTax: minor,
  status: z.enum(["open", "settled", "cancelled"]),
  revision: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
});
const actionHeader = {
  company: companyCodeSchema,
  actionId: id,
  accountingDate: day,
  documentDate: day,
  taxDate: day,
};
const positive = minor.min(1);
const reason = z
  .string()
  .min(1)
  .max(160)
  .regex(/^[^\p{Cc}]*\S[^\p{Cc}]*$/u);
export const tradeActionCommandSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    ...actionHeader,
    kind: z.literal("advance"),
    side,
    party: companyCodeSchema,
    currency,
    gross: positive,
    dimensions: dimensionMapSchema,
  }),
  z.strictObject({
    ...actionHeader,
    kind: z.literal("credit"),
    invoiceId: id,
    revision: positive,
    lines: lines(
      z.strictObject({
        sourceLineId: lineId,
        quantity: decimal,
        movement: z.literal("return").optional(),
      }),
    ),
  }),
  z.strictObject({
    ...actionHeader,
    kind: z.literal("apply"),
    sourceId: id,
    sourceRevision: positive,
    targetId: id,
    targetRevision: positive,
    gross: positive,
  }),
  z.strictObject({
    ...actionHeader,
    kind: z.literal("cancel"),
    itemId: id,
    revision: positive,
    relatedRevision: positive.nullable(),
    reason,
  }),
  z.strictObject({
    ...actionHeader,
    kind: z.literal("reverse"),
    settlementId: id,
    reason,
    items: lines(z.strictObject({ itemId: id, revision: positive })),
  }),
]);
export const tradeActionConfirmSchema = z.strictObject({
  command: tradeActionCommandSchema,
  fingerprint,
  idempotencyKey: id,
  confirmation: z.literal("POST"),
  /** FX-06: required on a foreign-currency advance, taken from the preview's `fx.rate`. */
  rate: fxRate.optional(),
});
const actionResult = {
  fingerprint,
  kind: z.enum(["advance", "credit", "apply", "cancel", "reverse"]),
  gross: positive,
  changes: z
    .array(z.strictObject({ before: openItemSchema.nullable(), after: openItemSchema }))
    .min(1)
    .max(100),
  creditLines: z
    .array(
      z.strictObject({
        sourceLineId: lineId,
        quantity: decimal,
        net: minor,
        tax: minor,
        deductibleTax: minor,
        returnCost: minor.optional(),
        marginEffect: signed.optional(),
      }),
    )
    .max(100),
  links: z.array(id).max(101),
  /** Only on foreign-currency actions (FX-05 credits, FX-06 advances and item actions). */
  fx: fxActionSchema.optional(),
};
export const tradeActionPreviewSchema = z.strictObject({
  ...actionResult,
  journal: journalPlanSchema.extend({
    journals: z.array(journalPlanSchema.shape.journals.element).max(2),
  }),
});
export const tradeActionReceiptSchema = z.strictObject({
  ...actionResult,
  company: companyCodeSchema,
  actionId: id,
  idempotencyKey: id,
  sourceRef: z.string().max(100),
  journalIds: z.array(id).max(2),
  postedAt: z.iso.datetime({ precision: 3 }),
});
export const tradeActionRecordSchema = z.strictObject({
  command: tradeActionCommandSchema,
  commandHash: fingerprint,
  receipt: tradeActionReceiptSchema,
});
export const tradeActionListSchema = z.array(tradeActionRecordSchema);
export type TradeActionCommandDto = z.infer<typeof tradeActionCommandSchema>;
export type TradeActionPreviewDto = z.infer<typeof tradeActionPreviewSchema>;
export type TradeActionReceiptDto = z.infer<typeof tradeActionReceiptSchema>;
const documentLine = z.strictObject({
  lineId,
  lineNo: z.number().int().min(1).max(100),
  product: companyCodeSchema,
  account: accountCodeSchema,
  taxCode: companyCodeSchema,
  taxRateId: companyCodeSchema,
  ratePercent: decimal,
  quantity: decimal,
  unitPrice: decimal,
  discountPercent: decimal,
  taxableCharge: decimal,
  net: minor,
  tax: minor,
  gross: minor,
  deductibleTax: minor,
  orderId: companyCodeSchema.nullable(),
  orderLineId: lineId.nullable(),
  expectedNet: minor.nullable(),
  matchStatus: poMatch,
});
export const tradeInvoiceDetailSchema = z.strictObject({
  aiFilled: z.boolean(),
  actions: tradeActionListSchema,
  settlements: z.array(tradeSettlementReceiptSchema),
  document: z.strictObject({
    documentId: id,
    side,
    party: companyCodeSchema,
    externalNo: z.string().max(100),
    externalNoNormalized: z.string().min(1).max(100),
    currency,
    accountingDate: day,
    documentDate: day,
    taxDate: day,
    dueDate: day,
    discountDate: day,
    orderId: companyCodeSchema.nullable(),
    poMatch,
    exceptionReason: z.string().max(160).nullable(),
    net: minor,
    tax: minor,
    gross: minor,
    journalId: id,
    receiptKey: id,
    fingerprint,
    commandHash: fingerprint,
    postedAt: z.iso.datetime({ precision: 3 }),
    controlAccount: accountCodeSchema,
    controlDimensions: dimensionMapSchema,
    lines: lines(documentLine),
    fx: fxInvoiceSchema.optional(),
  }),
  calculation: tradeCalculationSchema,
  matches: z.array(tradeLineMatchSchema).max(100),
  receipt: tradeInvoiceReceiptSchema,
  openItem: openItemSchema,
});
const limit = z
  .string()
  .regex(/^(?:[1-9]\d?|[1-4]\d{2}|500)$/u)
  .default("100");
export const tradeCompanyQuerySchema = z.strictObject({ company: companyCodeSchema });
export const tradeInvoiceListQuerySchema = z
  .strictObject({
    company: companyCodeSchema,
    limit,
    cursor: z
      .string()
      .regex(/^[1-9]\d{0,15}$/u)
      .optional(),
    party: companyCodeSchema.optional(),
    side: side.optional(),
    from: day.optional(),
    to: day.optional(),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, { path: ["to"] });
export const openItemQuerySchema = z.strictObject({
  company: companyCodeSchema,
  limit,
  cursor: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}\|[0-9a-f-]{36}$/u)
    .optional(),
  party: companyCodeSchema.optional(),
  status: z.enum(["open", "settled", "cancelled"]).optional(),
});
export const tradeInvoicePageSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        documentId: id,
        side,
        party: companyCodeSchema,
        externalNo: z.string().max(100),
        accountingDate: day,
        documentDate: day,
        dueDate: day,
        poMatch,
        gross: minor,
        currency,
        journalId: id,
        orderId: companyCodeSchema.nullable(),
        cursor: z.string().regex(/^[1-9]\d{0,15}$/u),
        aiFilled: z.boolean(),
      }),
    )
    .max(500),
  nextCursor: z.string().nullable(),
});
export const openItemPageSchema = z.strictObject({
  /** §15.11 D707: invoice lines with original stock movements; empty on other items. */
  items: z
    .array(openItemSchema.extend({ stockLines: z.array(lineId).max(100).default([]) }))
    .max(500),
  nextCursor: z.string().nullable(),
});
/**
 * TINV-03 / TORD-06: order invoicing status, shared by the list filter, the list column and the web
 * filter options. Mirrors the domain's tradeOrderInvoicingStatuses, which contracts may not import
 * (scripts/check-boundaries.mjs); the TORD-06 filter test in
 * packages/infra/test/application/trade-documents.test.ts pins the two equal.
 */
export const tradeOrderInvoicingStatusSchema = z.enum(["none", "partial", "full"]);
export const tradeOrderListQuerySchema = z
  .strictObject({
    company: companyCodeSchema,
    limit,
    cursor: companyCodeSchema.optional(),
    party: companyCodeSchema.optional(),
    side: side.optional(),
    from: day.optional(),
    to: day.optional(),
    invoicing: tradeOrderInvoicingStatusSchema.optional(),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, { path: ["to"] });
export const tradeOrderPageSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        ...orderHeader,
        recordedAt: z.iso.datetime({ precision: 3 }),
        lineCount: z.number().int().min(1).max(100),
        net: minor,
        tax: minor,
        gross: minor,
        invoicing: tradeOrderInvoicingStatusSchema,
        aiFilled: z.boolean(),
      }),
    )
    .max(500),
  nextCursor: companyCodeSchema.nullable(),
});
export type TradeOrderPageDto = z.infer<typeof tradeOrderPageSchema>;
export type TradeOrderPreviewDto = z.infer<typeof tradeOrderPreviewSchema>;
export type TradeOrderInvoicingDto = z.infer<typeof tradeOrderInvoicingSchema>;
export type TradeInvoiceCommandDto = z.infer<typeof tradeInvoiceCommandSchema>;
export type TradeInvoicePreviewDto = z.infer<typeof tradeInvoicePreviewSchema>;
export type TradeInvoiceReceiptDto = z.infer<typeof tradeInvoiceReceiptSchema>;
export type TradeInvoicePageDto = z.infer<typeof tradeInvoicePageSchema>;
export type TradeInvoiceDetailDto = z.infer<typeof tradeInvoiceDetailSchema>;

/** Building blocks shared with the QUO-01 quote contracts (trade-quotes.ts). */
export const tradeContractParts = {
  day,
  currency,
  rounding,
  minor,
  fingerprint,
  limit,
  lines,
  orderLineInput,
};
