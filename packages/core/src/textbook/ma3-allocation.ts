// MA-3 (FAMA §4): departmental P&L and an overhead allocation by headcount. Own data in the
// style of textbook examples; every expected value is a hand-calculated constant.
import type { SegmentAmounts, SegmentLine, SegmentScenario } from "./segment-types.ts";

const line = (account: string, debit: string, credit: string, value: string | null = null) =>
  ({ account, debit, credit, value }) satisfies SegmentLine;
const amounts = (revenue: string, expense: string, profit: string): SegmentAmounts => ({
  revenue,
  expense,
  profit,
});
const zero = amounts("0.00", "0.00", "0.00");

export const ma3Allocation: SegmentScenario = {
  id: "MA-3",
  title: "青石设计公司：部门损益与费用分摊 / Departmental P&L and cost allocation",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["9 Responsibility Accounting and Decentralization"] },
    { book: "renda-guanli", chapters: ["责任会计"] },
    { book: "cpa-caiwu-chengben", chapters: ["产品成本计算"] },
  ],
  company: {
    name: "青石设计公司 / Bluestone Design Co.",
    currency: "CNY",
    scale: 2,
    year: 2026,
    closeMode: "monthly-teaching",
    month: "2026-01",
  },
  accounts: [
    {
      code: "5300",
      name: "管理费用 / Administrative expense",
      category: "EXPENSE",
      reportGroup: "operatingExpense",
      normalSide: "DEBIT",
      contraOf: null,
    },
  ],
  dimension: {
    code: "DEPT",
    name: "部门 / Department",
    values: [
      { code: "ADMIN", name: "行政部 / Administration" },
      { code: "SALES", name: "销售部 / Sales" },
      { code: "DESIGN", name: "设计部 / Design" },
    ],
    accounts: ["4000", "5300"],
  },
  steps: [
    {
      id: "1",
      date: "2026-01-10",
      description: "销售部设计服务收入 / Sales department service revenue",
      lines: [line("1000", "30000.00", ""), line("4000", "", "30000.00", "SALES")],
    },
    {
      id: "2",
      date: "2026-01-12",
      description: "设计部设计服务收入 / Design department service revenue",
      lines: [line("1000", "20000.00", ""), line("4000", "", "20000.00", "DESIGN")],
    },
    {
      id: "3",
      date: "2026-01-20",
      description: "行政部管理费用 / Administration expense",
      lines: [line("5300", "18000.00", "", "ADMIN"), line("1000", "", "18000.00")],
    },
    {
      id: "4",
      date: "2026-01-20",
      description: "销售部管理费用 / Sales department expense",
      lines: [line("5300", "6000.00", "", "SALES"), line("1000", "", "6000.00")],
    },
    {
      id: "5",
      date: "2026-01-20",
      description: "设计部管理费用 / Design department expense",
      lines: [line("5300", "7000.00", "", "DESIGN"), line("1000", "", "7000.00")],
    },
    {
      id: "6",
      date: "2026-01-25",
      description: "未分部门的管理费用 / Expense without a department",
      lines: [line("5300", "1000.00", ""), line("1000", "", "1000.00")],
    },
  ],
  allocation: {
    account: "5300",
    source: "ADMIN",
    // Headcount 4 : 5; 18,000 × 4/9 = 8,000 and 18,000 × 5/9 = 10,000.
    targets: [
      { value: "SALES", driver: "4" },
      { value: "DESIGN", driver: "5" },
    ],
    lines: [
      line("5300", "8000.00", "0", "SALES"),
      line("5300", "10000.00", "0", "DESIGN"),
      line("5300", "0", "18000.00", "ADMIN"),
    ],
  },
  // 1,000,000 fen / 3 = 333,333 r 1; the one fen goes to the last row on a tie.
  rounding: { amount: "10000.00", shares: ["3333.33", "3333.33", "3333.34"] },
  expected: {
    before: {
      columns: {
        ADMIN: amounts("0.00", "18000.00", "-18000.00"),
        DESIGN: amounts("20000.00", "7000.00", "13000.00"),
        SALES: amounts("30000.00", "6000.00", "24000.00"),
      },
      unassigned: amounts("0.00", "1000.00", "-1000.00"),
      // 30,000 + 20,000; 18,000 + 6,000 + 7,000 + 1,000
      total: amounts("50000.00", "32000.00", "18000.00"),
    },
    after: {
      columns: {
        ADMIN: zero,
        // 7,000 + 10,000; 20,000 − 17,000
        DESIGN: amounts("20000.00", "17000.00", "3000.00"),
        // 6,000 + 8,000; 30,000 − 14,000
        SALES: amounts("30000.00", "14000.00", "16000.00"),
      },
      unassigned: amounts("0.00", "1000.00", "-1000.00"),
      total: amounts("50000.00", "32000.00", "18000.00"),
    },
  },
};
