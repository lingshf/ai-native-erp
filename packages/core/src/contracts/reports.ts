import { z } from "zod";
import {
  companyCodeSchema,
  accountCodeSchema,
  accountSchema,
  periodSchema,
  companiesQuerySchema,
} from "./master-data.ts";
import { dimensionMapSchema, dimensionCodeSchema, dimensionValueCodeSchema } from "./dimensions.ts";
const minor = z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER);
const nonnegative = minor.min(0);
export const reportWatermarkQuerySchema = z
  .string()
  .regex(/^(?:0|[1-9]\d*)$/u)
  .max(16)
  .refine((value) => Number.isSafeInteger(Number(value)));
const stage = z.enum(["unadjusted", "adjusted", "postClosing"]);
/** The `/api/v1/reports/<kind>` routes; all return the same report body (FAMA-04 adds cash-flow). */
export const reportKinds = [
  "trial",
  "income",
  "balance-sheet",
  "cash-flow",
  "reconciliation",
] as const;
const scope = { company: companyCodeSchema, month: periodSchema.shape.month };
const snapshotQuery = {
  watermark: reportWatermarkQuerySchema.optional(),
  accountRevision: reportWatermarkQuerySchema.optional(),
};
const completeSnapshot = (value: { watermark?: string; accountRevision?: string }) =>
  (value.watermark === undefined) === (value.accountRevision === undefined);
export const reportQuerySchema = z
  .strictObject({
    ...scope,
    stage: stage.default("adjusted"),
    ...snapshotQuery,
  })
  .refine(completeSnapshot);
export const ledgerQuerySchema = z
  .strictObject({
    ...scope,
    stage: stage.default("adjusted"),
    ...snapshotQuery,
    account: accountCodeSchema,
    limit: companiesQuerySchema.shape.limit,
    cursor: z
      .string()
      .regex(/^[A-Za-z0-9_-]+$/u)
      .max(2048)
      .optional(),
    dimension: dimensionCodeSchema.optional(),
    value: z.union([dimensionValueCodeSchema, z.literal("~")]).optional(),
  })
  .refine((value) => (value.dimension === undefined) === (value.value === undefined))
  .refine(completeSnapshot);
export const ledgerCursorSchema = z.strictObject({
  ...scope,
  stage,
  account: accountCodeSchema,
  dimension: dimensionCodeSchema.nullable(),
  value: dimensionValueCodeSchema.nullable(),
  watermark: nonnegative,
  accountRevision: nonnegative,
  date: z.iso.date(),
  entryId: z.uuidv4(),
  lineNo: z.number().int().min(1).max(2000),
});
const row = accountSchema.extend({
  opening: minor,
  debit: nonnegative,
  credit: nonnegative,
  closing: minor,
  yearNet: minor,
  incomeNet: minor,
  normalBalance: minor,
  abnormal: z.boolean(),
});
const income = z.strictObject({ revenue: minor, expense: minor, profit: minor });
/** FAMA-04 (D843): fixed class order; at most 100 unclassified vouchers are listed. */
const cashFlow = z.strictObject({
  classes: z.array(
    z.strictObject({
      cashFlowClass: z.enum(["operating", "investing", "financing"]),
      inflow: nonnegative,
      outflow: nonnegative,
      net: minor,
    }),
  ),
  opening: minor,
  closing: minor,
  change: minor,
  unclassified: z.strictObject({
    count: nonnegative,
    cashNet: minor,
    items: z
      .array(
        z.strictObject({
          entryId: z.uuidv4(),
          sourceRef: z.string().max(100),
          date: z.iso.date(),
          cashNet: minor,
        }),
      )
      .max(100),
  }),
  /** FAMA-11 (D902): net income reconciled to operating cash flow; net credits, minor units. */
  indirect: z.strictObject({
    basisStage: z.enum(["unadjusted", "adjusted"]),
    netIncome: minor,
    nonOperatingPnl: minor,
    nonCashAdjustments: minor,
    workingCapital: z
      .array(z.strictObject({ reportGroup: accountSchema.shape.reportGroup, change: minor }))
      .max(30),
    operating: minor,
    directOperating: minor,
    difference: minor,
  }),
});
export const reportSchema = z.strictObject({
  ...scope,
  watermark: nonnegative,
  accountRevision: nonnegative,
  currency: z.string().regex(/^[A-Z]{3}$/u),
  scale: z.number().int().min(0).max(4),
  stage,
  basis: z.literal("current-account-configuration"),
  trial: z.strictObject({ rows: z.array(row).max(9000), debit: nonnegative, credit: nonnegative }),
  groups: z.array(
    z.strictObject({
      reportGroup: accountSchema.shape.reportGroup,
      category: accountSchema.shape.category,
      opening: minor,
      activity: minor,
      closing: minor,
      accounts: z.array(accountCodeSchema),
    }),
  ),
  income: z.strictObject({ month: income, ytd: income }),
  balanceSheet: z.strictObject({
    assets: minor,
    liabilities: minor,
    capitalAndRetained: minor,
    currentEarnings: minor,
    equity: minor,
  }),
  equitySummary: z.strictObject({
    opening: minor,
    movements: minor,
    profit: minor,
    closing: minor,
  }),
  contraGroups: z.array(
    z.strictObject({
      account: accountCodeSchema,
      gross: minor,
      contra: minor,
      net: minor,
      accounts: z.array(accountCodeSchema),
    }),
  ),
  cashFlow,
  reconciliation: z.strictObject({
    checks: z.array(
      z.strictObject({
        id: z.enum([
          "trial",
          "tb.unadjusted",
          "tb.adjusted",
          "tb.postClosing",
          "balanceSheet",
          "equitySummary",
          "profit",
          "cashFlow",
        ]),
        left: minor,
        right: minor,
        difference: minor,
        pass: z.boolean(),
      }),
    ),
    allPass: z.boolean(),
  }),
});
export const ledgerSchema = z.strictObject({
  ...scope,
  stage,
  account: accountCodeSchema,
  currency: z.string().regex(/^[A-Z]{3}$/u),
  scale: z.number().int().min(0).max(4),
  opening: minor,
  debit: nonnegative,
  credit: nonnegative,
  closing: minor,
  total: nonnegative,
  watermark: nonnegative,
  accountRevision: nonnegative,
  items: z
    .array(
      z.strictObject({
        entryId: z.uuidv4(),
        lineNo: z.number().int().min(1).max(2000),
        date: z.iso.date(),
        sourceRef: z.string().max(100),
        memo: z.string().max(200),
        debit: nonnegative,
        credit: nonnegative,
        dimensions: dimensionMapSchema,
        balance: minor,
      }),
    )
    .max(500),
  nextCursor: z.string().max(2048).nullable(),
});
export type ReportDto = z.infer<typeof reportSchema>;
export type LedgerDto = z.infer<typeof ledgerSchema>;
