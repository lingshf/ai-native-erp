import { DomainError, checkedCode, checkedTeachingMonth, type TrialStage } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { CAPITAL_BUDGET_MAX_YEARS } from "../management-accounting/capital-budgeting.ts";
import { acceptsCvp, readCvpContext, type CvpContext } from "./cvp.ts";
import { acceptsInsight, readInsightContext, type InsightContext } from "./insight.ts";
import { readBudgetContext, type BudgetContext } from "./budget.ts";
import { readScenarioContext, scenarioSample, type ScenarioContext } from "./scenario.ts";
import { acceptsSegment, readSegmentContext, type SegmentContext } from "./segment.ts";
import { readStatementsContext, type StatementsContext } from "./statements.ts";
import { acceptsVariance, readVarianceContext, type VarianceContext } from "./variance.ts";
import { acceptsAgeing, readAgeingContext, type AgeingContext } from "./ageing.ts";
import { readReconciliationContext, type ReconciliationContext } from "./reconciliation.ts";
import { acceptsTradeItem, readTradeItemContext, type TradeItemContext } from "./trade-item.ts";
import { readCloseContext, type CloseContext } from "./close.ts";
import {
  readTaxStatementContext,
  TAX_STATEMENT_MAX_ACCOUNTS,
  type TaxStatementContext,
} from "./tax-statement.ts";
import {
  acceptsFxRevaluation,
  readFxRevaluationContext,
  type FxRevaluationContext,
} from "./fx-revaluation.ts";
import {
  acceptsFlexibleBudget,
  readFlexibleBudgetContext,
  type FlexibleBudgetContext,
} from "./flexible-budget.ts";
import {
  acceptsCapitalBudget,
  readCapitalBudgetContext,
  type CapitalBudgetContext,
} from "./capital-budget.ts";
import {
  acceptsActivityCosting,
  activityCostingRefusal,
  activityCostingRows,
  readActivityCostingContext,
  type ActivityCostingContext,
} from "./activity-costing.ts";
import { ACTIVITY_COSTING_MAX_ROWS } from "../management-accounting/activity-costing.ts";
import { BANK_RECONCILIATION_MAX_ITEMS } from "@erp/core/contracts/bank-reconciliation";
import {
  acceptsBankReconciliation,
  bankReconciliationRows,
  readBankReconciliationContext,
  type BankReconciliationContext,
} from "./bank-reconciliation.ts";
import { processCostingScope, type ProcessCostingContext } from "./process-costing.ts";

export type { CvpContext } from "./cvp.ts";
export type { InsightContext } from "./insight.ts";
export type { BudgetContext } from "./budget.ts";
export type { ScenarioContext } from "./scenario.ts";
export type { SegmentContext } from "./segment.ts";
export type { StatementsContext } from "./statements.ts";
export type { VarianceContext } from "./variance.ts";
export type { AgeingContext } from "./ageing.ts";
export type { ReconciliationContext } from "./reconciliation.ts";
export type { TradeItemContext } from "./trade-item.ts";
export type { CloseContext } from "./close.ts";
export type { TaxStatementContext } from "./tax-statement.ts";
export type { FxRevaluationContext } from "./fx-revaluation.ts";
export type { FlexibleBudgetContext } from "./flexible-budget.ts";
export type { CapitalBudgetContext } from "./capital-budget.ts";
export type { ActivityCostingContext } from "./activity-costing.ts";
export type { BankReconciliationContext } from "./bank-reconciliation.ts";
export type { ProcessCostingContext } from "./process-costing.ts";
/** AI-04 (D836): one member per scope kind; later slices (AI-05/06, FAMA) add one file each. */
export type AiInterpretScope =
  | { readonly kind: "statements"; readonly stage: TrialStage }
  | { readonly kind: "scenario"; readonly sample: string }
  | { readonly kind: "cvp"; readonly inputs: Readonly<Record<string, string>> }
  | { readonly kind: "insight"; readonly category: string; readonly currency?: string | undefined }
  | { readonly kind: "budget" }
  | { readonly kind: "segment"; readonly dimension: string }
  | { readonly kind: "variance"; readonly inputs: Readonly<Record<string, string>> }
  | { readonly kind: "ageing"; readonly side?: "AP" | "AR" | undefined }
  | { readonly kind: "reconciliation" }
  | { readonly kind: "tradeItem"; readonly itemId: string }
  | { readonly kind: "close" }
  | { readonly kind: "taxStatement" }
  | { readonly kind: "fxRevaluation"; readonly runId: string }
  | { readonly kind: "flexibleBudget"; readonly inputs: Readonly<Record<string, string>> }
  | { readonly kind: "capitalBudget"; readonly inputs: CapitalBudgetScopeInputs }
  | { readonly kind: "activityCosting"; readonly inputs: unknown }
  | { readonly kind: "bankReconciliation"; readonly inputs: unknown }
  | { readonly kind: "processCosting"; readonly inputs: unknown };
/** What a caller sends; `acceptsCapitalBudget` holds it to contracts/capital-budgeting.ts. */
interface CapitalBudgetScopeInputs {
  readonly initialInvestment: string;
  readonly discountRate: string;
  readonly cashFlows: readonly string[];
}
export interface AiInterpretRequest {
  readonly company: string;
  readonly month: string;
  readonly scope: AiInterpretScope;
  readonly question?: string | undefined;
  readonly teaching: boolean;
  readonly language: "zh" | "en";
}
export type AiInterpretContext =
  | StatementsContext
  | ScenarioContext
  | CvpContext
  | InsightContext
  | BudgetContext
  | SegmentContext
  | VarianceContext
  | AgeingContext
  | ReconciliationContext
  | TradeItemContext
  | CloseContext
  | TaxStatementContext
  | FxRevaluationContext
  | FlexibleBudgetContext
  | CapitalBudgetContext
  | ActivityCostingContext
  | BankReconciliationContext
  | ProcessCostingContext;

interface ScopeEntry {
  /** The scope's own fields are valid for this request (checked before any read). */
  accepts(input: AiInterpretRequest): boolean;
  read(repo: MasterDataRepository, input: AiInterpretRequest): Promise<AiInterpretContext>;
  /** The rows counted against the §2.1 row limit. */
  rows(context: AiInterpretContext): number;
  readonly maxRows: number;
  /** Problems found after the read that make the scope `invalid` without asking the model. */
  refusal?(context: AiInterpretContext): { path: string[]; code: string }[] | undefined;
}
const stages: readonly unknown[] = ["unadjusted", "adjusted", "postClosing"];
/** The registry of read-only context builders, keyed by `scope.kind`. */
const interpretScopes: Record<AiInterpretScope["kind"], ScopeEntry> = {
  statements: {
    accepts: ({ scope }) => scope.kind === "statements" && stages.includes(scope.stage),
    read: readStatementsContext,
    rows: (context) => (context.scope === "statements" ? context.groups.length : 0),
    maxRows: 30,
  },
  scenario: {
    accepts: ({ scope, month }) =>
      scope.kind === "scenario" && scenarioSample(scope.sample)?.month === month,
    read: readScenarioContext,
    rows: (context) => (context.scope === "scenario" ? context.steps.length : 0),
    maxRows: 30,
  },
  cvp: { accepts: acceptsCvp, read: readCvpContext, rows: () => 1, maxRows: 1 },
  insight: { accepts: acceptsInsight, read: readInsightContext, rows: () => 1, maxRows: 1 },
  budget: {
    accepts: ({ scope }) => scope.kind === "budget",
    read: readBudgetContext,
    rows: (context) => (context.scope === "budget" ? context.rows.length : 0),
    maxRows: 200,
  },
  segment: {
    accepts: acceptsSegment,
    read: readSegmentContext,
    rows: (context) => (context.scope === "segment" ? context.columns.length : 0),
    maxRows: 50,
  },
  variance: { accepts: acceptsVariance, read: readVarianceContext, rows: () => 1, maxRows: 1 },
  // AI-06 (D864): over 10 currencies or 50 accounts is `invalid`; overdue items are cut to 10.
  ageing: {
    accepts: acceptsAgeing,
    read: readAgeingContext,
    rows: (context) => (context.scope === "ageing" ? context.currencies.length : 0),
    maxRows: 10,
  },
  reconciliation: {
    accepts: ({ scope }) => scope.kind === "reconciliation",
    read: readReconciliationContext,
    rows: (context) => (context.scope === "reconciliation" ? context.accounts.length : 0),
    maxRows: 50,
  },
  tradeItem: { accepts: acceptsTradeItem, read: readTradeItemContext, rows: () => 1, maxRows: 1 },
  // AI-09 (D867): at most the three blockers; the checklist never has more.
  close: {
    accepts: ({ scope }) => scope.kind === "close",
    read: readCloseContext,
    rows: (context) => (context.scope === "close" ? context.checklist.length : 0),
    maxRows: 3,
  },
  // AI-12 (D893, D894): over 50 tax accounts or 20 currencies is `invalid`, never cut.
  taxStatement: {
    accepts: ({ scope }) => scope.kind === "taxStatement",
    read: readTaxStatementContext,
    rows: (context) => (context.scope === "taxStatement" ? context.groups.length : 0),
    maxRows: TAX_STATEMENT_MAX_ACCOUNTS,
  },
  fxRevaluation: {
    accepts: acceptsFxRevaluation,
    read: readFxRevaluationContext,
    rows: (context) => (context.scope === "fxRevaluation" ? context.currencies.length : 0),
    maxRows: 20,
  },
  // FAMA-12 (D903): one calculation, never cut; the server recomputes it from the inputs.
  flexibleBudget: {
    accepts: acceptsFlexibleBudget,
    read: readFlexibleBudgetContext,
    rows: () => 1,
    maxRows: 1,
  },
  // FAMA-13 (D904 ④): one row per year; 31 years is `invalid`, never cut (cutting moves the NPV).
  capitalBudget: {
    accepts: acceptsCapitalBudget,
    read: readCapitalBudgetContext,
    rows: (context) => (context.scope === "capitalBudget" ? context.inputs.cashFlows.length : 0),
    maxRows: CAPITAL_BUDGET_MAX_YEARS,
  },
  // FAMA-15 (D923): 11–20 rows are `scope_too_large`; whole-table problems are refused (D933 ③).
  activityCosting: {
    accepts: acceptsActivityCosting,
    read: readActivityCostingContext,
    rows: activityCostingRows,
    maxRows: ACTIVITY_COSTING_MAX_ROWS,
    refusal: activityCostingRefusal,
  },
  // FAMA-16 (D935 ⑥): 11–20 items in any table are `scope_too_large`, never cut.
  bankReconciliation: {
    accepts: acceptsBankReconciliation,
    read: readBankReconciliationContext,
    rows: bankReconciliationRows,
    maxRows: BANK_RECONCILIATION_MAX_ITEMS,
  },
  processCosting: processCostingScope,
};

export function checkedInterpretRequest(input: AiInterpretRequest): ScopeEntry {
  checkedCode(input.company);
  checkedTeachingMonth(input.month);
  const scope = Object.hasOwn(interpretScopes, input.scope?.kind)
    ? interpretScopes[input.scope.kind]
    : undefined;
  if (
    !scope?.accepts(input) ||
    typeof input.teaching !== "boolean" ||
    !["zh", "en"].includes(input.language) ||
    (input.question !== undefined &&
      (typeof input.question !== "string" || input.question.length > 500))
  )
    throw new DomainError("INVALID_INPUT");
  return scope;
}

export function readInterpretContext(repo: MasterDataRepository, input: AiInterpretRequest) {
  return checkedInterpretRequest(input).read(repo, input);
}
