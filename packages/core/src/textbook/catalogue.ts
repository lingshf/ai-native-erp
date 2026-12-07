// FAMA-09 (D880): the catalogue of all seven teaching samples in FAMA §2.1 order, with what the
// generator, the `scenario` scope and the companies page need: kind, page, steps and figures.
import { fa1ServiceCycle as fa1 } from "./fa1-service-cycle.ts";
import { fa2Merchandising as fa2 } from "./fa2-merchandising.ts";
import { fa3CashFlow as fa3 } from "./fa3-cash-flow.ts";
import { fa4IndirectCashFlow as fa4 } from "./fa4-indirect-cash-flow.ts";
import { fa5RatioAnalysis as fa5 } from "./fa5-ratio-analysis.ts";
import {
  fa1Figures,
  fa2Figures,
  fa3Figures,
  ma1Figures,
  ma2Figures,
  ma3Figures,
  ma4Figures,
  fa4Figures,
  ma5Figures,
  ma6Figures,
  fa5Figures,
  ma7Figures,
  fa6Figures,
  ma8Figures,
  fa7Figures,
  ma9Figures,
  fa8Figures,
} from "./figures.ts";
import { ma10Figures } from "./figures-ma10.ts";
import { fa9Figures } from "./figures-fa9.ts";
import { ma11Figures } from "./figures-ma11.ts";
import { ma1Cvp as ma1 } from "./ma1-cvp.ts";
import { ma2StandardCost as ma2 } from "./ma2-standard-cost.ts";
import { ma3Allocation as ma3 } from "./ma3-allocation.ts";
import { ma4Budget as ma4 } from "./ma4-budget.ts";
import { ma5FlexibleBudget as ma5 } from "./ma5-flexible-budget.ts";
import { ma6CapitalBudgeting as ma6 } from "./ma6-capital-budgeting.ts";
import { ma7ActivityCosting as ma7 } from "./ma7-activity-costing.ts";
import { fa6BankReconciliation as fa6 } from "./fa6-bank-reconciliation.ts";
import { ma8ProcessCosting as ma8 } from "./ma8-process-costing.ts";
import { fa7BadDebtAllowance as fa7 } from "./fa7-bad-debt-allowance.ts";
import { ma9SpecialOrder as ma9 } from "./ma9-special-order.ts";
import { fa8InventoryCosting as fa8 } from "./fa8-inventory-costing.ts";
import { ma10MakeOrBuy as ma10 } from "./ma10-make-or-buy.ts";
import { fa9InventoryWriteDown as fa9 } from "./fa9-inventory-write-down.ts";
import { ma11KeepOrDrop as ma11 } from "./ma11-keep-or-drop.ts";
import type { TextbookTradeStep } from "./trade-types.ts";
import type { TextbookFigure, TextbookReference } from "./types.ts";

export type TextbookRoute =
  | "/journals"
  | "/trade-reports"
  | "/reports"
  | "/management/cvp"
  | "/management/variance"
  | "/management/budget"
  | "/management/segments"
  // FAMA-12 (D905 ⑥): MA-5 and MA-6 join at once; FAMA-13 adds only its catalogue entry.
  | "/management/flexible-budget"
  | "/management/capital-budgeting"
  // FAMA-14 (D922 ⑩): FA-5 and MA-7's pages join at once; FAMA-15 adds only its catalogue entry.
  | "/ledger-reports"
  | "/management/activity-costing"
  // FAMA-16 (D938): FA-6 and MA-8's pages join at once; FAMA-17 adds only its catalogue entry.
  | "/bank-reconciliation"
  | "/management/process-costing"
  // FAMA-18 (D946): FA-7 and MA-9's pages join at once; FAMA-19 adds only its catalogue entry.
  | "/bad-debt-allowance"
  | "/management/special-order"
  // FAMA-20 (D957): FA-8 and MA-10's pages join at once; FAMA-21 adds only its catalogue entry.
  | "/inventory-costing"
  | "/management/make-or-buy"
  // FAMA-22 (D978): FA-9 and MA-11's pages join at once; FAMA-23 adds only its catalogue entry.
  | "/inventory-write-down"
  | "/management/keep-or-drop";
/** The three samples the generator posts, one company each (D880 table). */
export type TextbookHostSample = "FA-1" | "FA-2" | "MA-3";
export interface TextbookStepSummary {
  readonly id: string;
  readonly description: string;
}
export interface TextbookCatalogueEntry {
  readonly id: string;
  readonly title: string;
  readonly references: readonly TextbookReference[];
  readonly month: string;
  /** `ledger` samples live in a company's books; `calculator` samples need no company data. */
  readonly kind: "ledger" | "calculator";
  readonly route: TextbookRoute;
  /** The ledger reports' view to open on: FA-5's ratios (D922 ⑩), FA-3 and FA-4's cash flow (D936). */
  readonly view?: "ratios" | "cash-flow";
  /** The posted sample whose company also hosts this one; null for a calculator. */
  readonly host: TextbookHostSample | null;
  readonly steps: readonly TextbookStepSummary[];
  readonly figures: readonly TextbookFigure[];
}

const summaries = (steps: readonly TextbookStepSummary[]) =>
  steps.map(({ id, description }) => ({ id, description }));

/** FA-2's trade steps have no description of their own; this one quotes the step's data. */
function tradeStepDescription(step: TextbookTradeStep): string {
  const party = (code: string) => fa2.parties.find((item) => item.code === code)?.name ?? code;
  const { name } = fa2.product;
  switch (step.kind) {
    case "invoice":
      return step.side === "AP"
        ? `向${party(step.party)}赊购${name} ${step.quantity}，单价 ${step.unitPrice}，价税合计 ${step.gross}`
        : `向${party(step.party)}赊销${name} ${step.quantity}，单价 ${step.unitPrice}，价税合计 ${step.gross}`;
    case "return":
      return `第 ${step.invoice} 步的销售退回 ${step.quantity}，价税合计 ${step.gross}`;
    case "apply":
      return `用第 ${step.source} 步的贷项冲抵第 ${step.target} 步的发票 ${step.gross}`;
    case "settlement":
      return `${step.side === "AP" ? "支付" : "收到"}第 ${step.invoice} 步发票的款项 ${step.gross}`;
  }
}

const about = ({
  id,
  title,
  references,
}: Pick<TextbookCatalogueEntry, "id" | "title" | "references">) => ({
  id,
  title,
  references,
});
const fa1Steps = summaries(fa1.steps);
const { month } = fa1.company;
const calculator = { month, kind: "calculator", host: null, steps: [] } as const;
const fa2Steps = [
  ...summaries([fa2.opening]),
  ...fa2.steps.map((step) => ({ id: step.id, description: tradeStepDescription(step) })),
];

/** Every sample in the order of FAMA §2.1. */
export const textbookCatalogue: readonly TextbookCatalogueEntry[] = [
  {
    ...about(fa1),
    month,
    kind: "ledger",
    route: "/journals",
    host: "FA-1",
    steps: fa1Steps,
    figures: fa1Figures(fa1),
  },
  {
    ...about(fa2),
    month: fa2.company.month,
    kind: "ledger",
    route: "/trade-reports",
    host: "FA-2",
    steps: fa2Steps,
    figures: fa2Figures(fa2),
  },
  {
    ...about(fa3),
    month,
    kind: "ledger",
    route: "/ledger-reports",
    view: "cash-flow",
    host: "FA-1",
    steps: fa1Steps,
    figures: fa3Figures(fa1),
  },
  { ...about(ma1), ...calculator, route: "/management/cvp", figures: ma1Figures(ma1) },
  { ...about(ma2), ...calculator, route: "/management/variance", figures: ma2Figures(ma2) },
  {
    ...about(ma3),
    month: ma3.company.month,
    kind: "ledger",
    route: "/management/segments",
    host: "MA-3",
    steps: summaries(ma3.steps),
    figures: ma3Figures(ma3),
  },
  {
    ...about(ma4),
    month: ma4.month,
    kind: "ledger",
    route: "/management/budget",
    host: "FA-1",
    steps: fa1Steps,
    figures: ma4Figures(ma4),
  },
  {
    ...about(fa4),
    month,
    kind: "ledger",
    route: "/ledger-reports",
    view: "cash-flow",
    host: "FA-1",
    steps: fa1Steps,
    figures: fa4Figures(fa4),
  },
  {
    ...about(ma5),
    ...calculator,
    route: "/management/flexible-budget",
    figures: ma5Figures(ma5),
  },
  {
    ...about(ma6),
    ...calculator,
    route: "/management/capital-budgeting",
    figures: ma6Figures(ma6),
  },
  {
    ...about(fa5),
    month: fa2.company.month,
    kind: "ledger",
    route: "/ledger-reports",
    view: "ratios",
    host: "FA-2",
    steps: fa2Steps,
    figures: fa5Figures(fa5),
  },
  {
    ...about(ma7),
    ...calculator,
    route: "/management/activity-costing",
    figures: ma7Figures(ma7),
  },
  {
    ...about(fa6),
    ...calculator,
    route: "/bank-reconciliation",
    figures: fa6Figures(fa6),
  },
  {
    ...about(ma8),
    ...calculator,
    route: "/management/process-costing",
    figures: ma8Figures(ma8),
  },
  { ...about(fa7), ...calculator, route: "/bad-debt-allowance", figures: fa7Figures(fa7) },
  { ...about(ma9), ...calculator, route: "/management/special-order", figures: ma9Figures(ma9) },
  { ...about(fa8), ...calculator, route: "/inventory-costing", figures: fa8Figures(fa8) },
  { ...about(ma10), ...calculator, route: "/management/make-or-buy", figures: ma10Figures(ma10) },
  { ...about(fa9), ...calculator, route: "/inventory-write-down", figures: fa9Figures(fa9) },
  { ...about(ma11), ...calculator, route: "/management/keep-or-drop", figures: ma11Figures(ma11) },
];

/** The catalogue entry named `id`, or undefined when there is no such sample. */
export function textbookSample(id: unknown): TextbookCatalogueEntry | undefined {
  return textbookCatalogue.find((sample) => sample.id === id);
}
