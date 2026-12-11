// FAMA-10 (D892): the four demo interpretation templates quote the context's own numbers, in zh and
// en, and leave out a sentence whose context item is missing instead of throwing.
import {
  calculateCvp,
  calculateCapitalBudget,
  calculateFlexibleBudget,
  type BudgetContext,
  type SegmentContext,
} from "@erp/core/application";
import { ma5FlexibleBudget, ma6CapitalBudgeting } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoBudgetInterpret } from "../src/demo-ai-budget-interpret.ts";
import { demoCapitalBudget } from "../src/demo-ai-capital-budget.ts";
import { demoCvp } from "../src/demo-ai-cvp.ts";
import { demoFlexibleBudget } from "../src/demo-ai-flexible-budget.ts";
import type { DemoLanguage } from "../src/demo-ai-scripts.ts";
import { demoSegment } from "../src/demo-ai-segment.ts";
import { demoStatements, type DemoStatementsInput } from "../src/demo-ai-statements.ts";

const languages: readonly DemoLanguage[] = ["zh", "en"];
const disclaimer: Record<DemoLanguage, RegExp> = {
  zh: /^演示解读：这是演示模式的模板/u,
  en: /^Demo interpretation: this is a demo template/u,
};

const statements: DemoStatementsInput = {
  company: { code: "S1", name: "Sample", currency: "CNY", scale: 2 },
  profit: { month: 430_000, previousMonth: 120_050 },
  cashFlow: {
    operating: { inflow: 800_000, outflow: 850_000 },
    investing: { inflow: 0, outflow: 1_200_000 },
    financing: { inflow: 5_000_000, outflow: 0 },
    unclassifiedCount: 0,
  },
};

describe("demoStatements", () => {
  it.each(languages)("quotes profit, its change and every cash flow net (%s)", (language) => {
    const { text } = demoStatements(statements)[language];
    expect(text).toMatch(disclaimer[language]);
    for (const figure of ["4,300.00", "1,200.50", "3,099.50", "\u2212500.00", "\u221212,000.00"])
      expect(text).toContain(figure);
    expect(text).toContain("50,000.00");
    expect(text).toContain("37,500.00");
  });

  it.each(languages)("leaves out the cash flow and comparison when missing (%s)", (language) => {
    const bare = { company: statements.company, profit: { month: -5, previousMonth: null } };
    const { text } = demoStatements(bare)[language];
    expect(text).toContain("\u22120.05");
    expect(text).not.toMatch(/现金流量表|Cash flow statement|上月|last month/u);
  });

  it("uses the company's decimal places", () => {
    const yen = { ...statements, company: { ...statements.company, scale: 0 } };
    expect(demoStatements(yen).en.text).toContain("430,000");
  });
});

// FAMA-11 (D902): FA-1's adjusted reconciliation, 4,300.00 + 200.00 − 5,000.00 = −500.00.
const indirect = {
  basisStage: "adjusted" as const,
  netIncome: 430_000,
  nonOperatingPnl: 0,
  nonCashAdjustments: 20_000,
  workingCapital: [
    { reportGroup: "receivables" as const, change: -600_000 },
    { reportGroup: "payables" as const, change: 100_000 },
  ],
  operating: -50_000,
  directOperating: -50_000,
  difference: 0,
};

describe("demoStatements indirect method", () => {
  it.each(languages)("quotes net income, each adjustment and both methods (%s)", (language) => {
    const cashFlow = statements.cashFlow && { ...statements.cashFlow, indirect };
    const { text } = demoStatements({ ...statements, cashFlow })[language];
    expect(text).toMatch(
      language === "zh" ? /间接法：净利润 4,300\.00/u : /Indirect method: net income 4,300\.00/u,
    );
    for (const figure of ["200.00", "\u22125,000.00", "\u2212500.00"])
      expect(text).toContain(figure);
    expect(text).toMatch(
      language === "zh" ? /直接法为 \u2212500\.00/u : /direct method gives \u2212500\.00/u,
    );
  });

  it.each(languages)("leaves out the indirect sentence when it is missing (%s)", (language) => {
    expect(demoStatements(statements)[language].text).not.toMatch(/间接法|Indirect method/u);
  });
});

const cvpInputs = {
  price: "60",
  unitVariableCost: "36",
  fixedCost: "12000",
  targetProfit: "6000",
  actualVolume: "800",
};

describe("demoCvp", () => {
  it.each(languages)("quotes contribution, break-even, safety and leverage (%s)", (language) => {
    const { text } = demoCvp({ result: calculateCvp(cvpInputs) })[language];
    expect(text).toMatch(disclaimer[language]);
    for (const figure of ["24.00", "500.00", "30,000.00", "300.00", "37.50%", "2.67"])
      expect(text).toContain(figure);
  });

  it.each(languages)("leaves out the ratio and leverage when they are null (%s)", (language) => {
    const { text } = demoCvp({ result: calculateCvp({ ...cvpInputs, actualVolume: "0" }) })[
      language
    ];
    expect(text).not.toMatch(/安全边际率|经营杠杆系数 \d|safety ratio|operating leverage \d/u);
  });

  it.each(languages)("keeps only the general text for an invalid result (%s)", (language) => {
    const { text } = demoCvp({ result: calculateCvp({ ...cvpInputs, price: "36" }) })[language];
    expect(text).toMatch(disclaimer[language]);
    expect(text).not.toMatch(/这组数字的|For these numbers/u);
  });
});

const column = (code: string, name: string, revenue: string, expense: string, profit: string) => ({
  code,
  name,
  active: true,
  revenue,
  expense,
  profit,
});
const segment: Pick<SegmentContext, "columns" | "unassigned"> = {
  columns: [
    column("ADMIN", "Admin", "0.00", "18000.00", "-18000.00"),
    column("DESIGN", "Design", "20000.00", "7000.00", "13000.00"),
    column("SALES", "Sales", "30000.00", "6000.00", "24000.00"),
  ],
  unassigned: { revenue: "0.00", expense: "1000.00", profit: "-1000.00" },
};

describe("demoSegment", () => {
  it.each(languages)("quotes each column, unassigned and the total (%s)", (language) => {
    const { text } = demoSegment(segment)[language];
    expect(text).toMatch(disclaimer[language]);
    expect(text).toMatch(/Admin(费用| expense) 18,000\.00/u);
    expect(text).toMatch(/Design(利润| profit) 13,000\.00/u);
    expect(text).toMatch(/Sales(利润| profit) 24,000\.00/u);
    expect(text).toContain("\u22121,000.00");
    expect(text).toMatch(/(合计利润|total profit) 18,000\.00/u);
  });

  it.each(languages)("totals only the unassigned amounts without columns (%s)", (language) => {
    const { text } = demoSegment({ ...segment, columns: [] })[language];
    expect(text).toMatch(/(合计利润|total profit) \u22121,000\.00/u);
  });
});

const budgetRow = (
  code: string,
  values: [budget: string, actual: string, variance: string, rate: string | null],
  verdict: BudgetContext["rows"][number]["verdict"],
) => {
  const [budget, actual, variance, rate] = values;
  return { code, name: `Account ${code}`, budget, actual, variance, rate, verdict };
};
const budget: Pick<BudgetContext, "rows"> = {
  rows: [
    budgetRow("4000", ["15000.00", "13000.00", "-2000.00", "-13.33"], "unfavourable"),
    budgetRow("5300", ["8000.00", "8700.00", "700.00", "8.75"], "unfavourable"),
    budgetRow("5400", ["0.00", "0.00", "0.00", null], "even"),
  ],
};

describe("demoBudgetInterpret", () => {
  it.each(languages)("quotes every row and marks the unfavourable ones (%s)", (language) => {
    const { text } = demoBudgetInterpret(budget)[language];
    expect(text).toMatch(disclaimer[language]);
    for (const figure of ["15,000.00", "13,000.00", "\u22122,000.00", "\u221213.33%", "8.75%"])
      expect(text).toContain(figure);
    expect(text.match(/不利）|\(unfavourable\)/gu)).toHaveLength(2);
  });

  it.each(languages)("leaves out a null rate and an empty table (%s)", (language) => {
    const row = budgetRow("5400", ["0.00", "0.00", "0.00", null], "even");
    expect(demoBudgetInterpret({ rows: [row] })[language].text).not.toMatch(/差异率|rate /u);
    expect(demoBudgetInterpret({ rows: [] })[language].text).not.toMatch(/逐行看|Line by line/u);
  });
});

// FAMA-12 (D903): MA-5's hand-calculated figures appear in the demo text, in zh and en.
describe("demoFlexibleBudget", () => {
  const inputs = ma5FlexibleBudget.inputs as Parameters<typeof calculateFlexibleBudget>[0];

  it.each(languages)("quotes the profit split and the four overhead variances (%s)", (language) => {
    const { text } = demoFlexibleBudget({ inputs, result: calculateFlexibleBudget(inputs) })[
      language
    ];
    expect(text).toMatch(disclaimer[language]);
    for (const figure of ["\u22124,690.00", "\u22127,200.00", "2,920.00", "260.00", "160.00"])
      expect(text).toContain(figure);
    expect(text).toContain("500.00");
    expect(text).toContain("2,000.00");
    expect(text).toContain(language === "zh" ? "不利" : "unfavourable");
  });

  it.each(languages)("keeps only the general text for an invalid result (%s)", (language) => {
    const result = calculateFlexibleBudget({ ...inputs, budgetUnits: "0" });
    const { text } = demoFlexibleBudget({ inputs, result })[language];
    expect(text).toMatch(disclaimer[language]);
    expect(text).not.toMatch(/营业利润的弹性预算差异|Operating profit:/u);
  });
});

// FAMA-13 (D904): MA-6's hand-calculated measures appear in the demo text, in zh and en.
describe("demoCapitalBudget", () => {
  const inputs = {
    ...ma6CapitalBudgeting.inputs,
    cashFlows: [...ma6CapitalBudgeting.inputs.cashFlows],
  };
  const answer = (overrides: Partial<typeof inputs>, language: DemoLanguage) => {
    const asked = { ...inputs, ...overrides };
    return demoCapitalBudget({ inputs: asked, result: calculateCapitalBudget(asked) })[language];
  };

  it.each(languages)("quotes the NPV, the IRR and the payback (%s)", (language) => {
    const { text } = answer({}, language);
    expect(text).toMatch(disclaimer[language]);
    for (const figure of ["19,932.82", "17.23%", "3.33", "4.20", "1.1993"])
      expect(text).toContain(figure);
  });

  it.each(languages)("gives the reason when the IRR does not apply (%s)", (language) => {
    const { text } = answer({ initialInvestment: "100", cashFlows: ["230", "-132"] }, language);
    expect(text).toContain(language === "zh" ? "多次变号" : "more than once");
    expect(text).not.toMatch(/内含报酬率 \d|internal rate of return \d/u);
  });

  it.each(languages)("keeps only the general text for an invalid result (%s)", (language) => {
    const { text } = answer({ initialInvestment: "0" }, language);
    expect(text).toMatch(disclaimer[language]);
    expect(text).not.toMatch(/净现值 [\d−]|net present value is [\d−]/u);
  });
});
