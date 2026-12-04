// FA-4 (FAMA §2.1, FAMA-11, D902): the indirect-method reconciliation of FA-1's January. It has no
// data of its own; its expected values are hand-calculated from FA-1's vouchers (D841).
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** One stage's hand calculation; working capital is per account, grouped by the chart in tests. */
export interface IndirectCashFlowExpectation {
  readonly netIncome: string;
  readonly nonOperatingPnl: string;
  readonly nonCashAdjustments: string;
  readonly workingCapital: Readonly<Record<string, string>>;
  readonly operating: string;
  readonly directOperating: string;
  readonly difference: string;
}

export const fa4IndirectCashFlow: {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly expected: {
    readonly adjusted: IndirectCashFlowExpectation;
    readonly unadjusted: IndirectCashFlowExpectation;
  };
} = {
  id: "FA-4",
  title:
    "晨光设计工作室一月：将净利润调节为经营活动现金流量（间接法） / Cash flow statement (indirect method)",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["16 Statement of Cash Flows"] },
    { book: "chuji-shiwu", chapters: ["第八章 财务报告"] },
    { book: "cpa-kuaiji", chapters: ["财务报告"] },
  ],
  expected: {
    // A2's depreciation credits 1610 (fixed assets → investing) in a voucher without cash: +200.
    adjusted: {
      netIncome: "4300.00",
      nonOperatingPnl: "0.00",
      nonCashAdjustments: "200.00",
      workingCapital: {
        "1200": "-4000.00",
        "1220": "-2000.00",
        "2000": "1000.00",
        "2210": "0.00",
      },
      operating: "-500.00",
      directOperating: "-500.00",
      difference: "0.00",
    },
    // Before A1–A3: profit 13,000 − 5,500; no depreciation and no accrued wages yet.
    unadjusted: {
      netIncome: "7500.00",
      nonOperatingPnl: "0.00",
      nonCashAdjustments: "0.00",
      workingCapital: { "1200": "-6000.00", "1220": "-2000.00", "2210": "0.00" },
      operating: "-500.00",
      directOperating: "-500.00",
      difference: "0.00",
    },
  },
};
