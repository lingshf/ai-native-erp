// MA-4 (FAMA §4, D861): FA-1's January against a budget of revenue 15,000 and administrative
// expense 8,000. Own data in the style of textbook examples; every expected value is a
// hand-calculated constant. FAMA-09 (D880) moved the budget here so the generator writes it.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

interface BudgetLine {
  readonly budget: string;
  readonly actual: string;
  readonly variance: string;
  readonly rate: string;
  readonly verdict: "favourable" | "unfavourable";
}
const unfavourable = (budget: string, actual: string, variance: string, rate: string) =>
  ({ budget, actual, variance, rate, verdict: "unfavourable" }) satisfies BudgetLine;

export interface BudgetScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly month: string;
  readonly rows: readonly { readonly account: string; readonly amount: string }[];
  readonly expected: {
    readonly revenue: BudgetLine;
    readonly expense: BudgetLine;
    readonly profit: BudgetLine;
  };
}

export const ma4Budget: BudgetScenario = {
  id: "MA-4",
  title: "晨光设计工作室一月：预算与实际 / Budget against actual",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["7 Budgeting"] },
    { book: "renda-guanli", chapters: ["第 10 章 预算管理"] },
    { book: "cpa-caiwu-chengben", chapters: ["全面预算"] },
  ],
  month: "2026-01",
  rows: [
    { account: "4000", amount: "15000.00" },
    { account: "5300", amount: "8000.00" },
  ],
  expected: {
    // 13,000 − 15,000; −2,000 / 15,000
    revenue: unfavourable("15000.00", "13000.00", "-2000.00", "-13.33"),
    // 8,700 − 8,000; 700 / 8,000
    expense: unfavourable("8000.00", "8700.00", "700.00", "8.75"),
    // 4,300 − 7,000; −2,700 / 7,000
    profit: unfavourable("7000.00", "4300.00", "-2700.00", "-38.57"),
  },
};
