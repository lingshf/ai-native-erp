import { z } from "zod";
import { accountCodeSchema, companyCodeSchema, periodSchema } from "./master-data.ts";

// FAMA-08 (D846, D861): budgets and budget vs actual. A subpath export of its own (D814) so the CVP
// route does not load the budget schemas (D454). The request shape only; amounts, accounts and the
// row limit are checked by the service so each failure carries its `api.error.budget.*` key.
const decimal = z
  .string()
  .max(40)
  .regex(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/u);
const issues = z.array(
  z.strictObject({
    path: z.array(z.union([z.string().max(60), z.number().int().min(0)])).max(4),
    code: z.string().max(100),
  }),
);
const budgetMonth = { company: companyCodeSchema, month: periodSchema.shape.month };
const budgetCategory = z.enum(["REVENUE", "EXPENSE"]);
const budgetGroup = z.enum([
  "sales",
  "otherRevenue",
  "costOfSales",
  "operatingExpense",
  "otherExpense",
]);
const budgetRow = z.strictObject({ account: z.string().max(20), amount: z.string().max(40) });
export const budgetRequestSchema = z.strictObject(budgetMonth);
export const budgetSaveRequestSchema = z.strictObject({
  ...budgetMonth,
  revision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  rows: z.array(budgetRow).max(5000),
});
export const budgetViewSchema = z.strictObject({
  ...budgetMonth,
  revision: z.number().int().min(0),
  currency: z.string().length(3),
  scale: z.number().int().min(0).max(4),
  accounts: z
    .array(
      z.strictObject({
        code: accountCodeSchema,
        name: z.string().max(200),
        category: budgetCategory,
        reportGroup: budgetGroup,
      }),
    )
    .max(5000),
  rows: z.array(budgetRow).max(500),
});
const budgetMeasure = {
  budget: decimal,
  actual: decimal,
  variance: decimal,
  rate: decimal.nullable(),
  verdict: z.enum(["favourable", "unfavourable", "even"]),
};
export const budgetActualSchema = z.strictObject({
  ...budgetMonth,
  currency: z.string().length(3),
  scale: z.number().int().min(0).max(4),
  revision: z.number().int().min(0),
  rows: z
    .array(
      z.strictObject({
        code: accountCodeSchema,
        name: z.string().max(200),
        category: budgetCategory,
        reportGroup: budgetGroup,
        budgetable: z.boolean(),
        ...budgetMeasure,
      }),
    )
    .max(5000),
  totals: z.strictObject({
    revenue: z.strictObject(budgetMeasure),
    expense: z.strictObject(budgetMeasure),
    profit: z.strictObject(budgetMeasure),
  }),
});
export const aiBudgetDraftRequestSchema = z.strictObject({
  ...budgetMonth,
  prompt: z.string().trim().min(1).max(500),
  reportGroups: z.array(budgetGroup).min(1).max(5).optional(),
});
export const aiBudgetDraftResultSchema = z.discriminatedUnion("status", [
  z.strictObject({
    status: z.literal("candidate"),
    rows: z.array(z.strictObject({ account: accountCodeSchema, amount: decimal })).max(200),
    explanation: z.string().min(1).max(2000).optional(),
  }),
  z.strictObject({ status: z.literal("invalid"), issues: issues.min(1).max(20) }),
  z.strictObject({ status: z.literal("unsupported"), reason: z.string().min(1).max(2000) }),
]);

export type BudgetRequestDto = z.infer<typeof budgetRequestSchema>;
export type BudgetSaveRequestDto = z.infer<typeof budgetSaveRequestSchema>;
export type BudgetViewDto = z.infer<typeof budgetViewSchema>;
export type BudgetActualDto = z.infer<typeof budgetActualSchema>;
export type AiBudgetDraftRequestDto = z.infer<typeof aiBudgetDraftRequestSchema>;
export type AiBudgetDraftResultDto = z.infer<typeof aiBudgetDraftResultSchema>;
