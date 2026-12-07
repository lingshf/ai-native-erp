// FAMA-14 (D922) AC5: the demo statements interpretation quotes the context's ratios — FA-5's
// current ratio, return on equity and the three DuPont factors — in zh and en (D892).
import type { StatementsContext } from "@erp/core/application";
import { fa5RatioAnalysis as fa5 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";

const ratios = { ...fa5.expected.ratios, dupont: fa5.expected.dupont };
const context = (overrides: Partial<StatementsContext> = {}): StatementsContext => ({
  scope: "statements",
  teaching: false,
  language: "zh",
  company: { code: "FA5", name: "青禾文具商行", currency: "CNY", scale: 2 },
  month: "2026-01",
  previousMonth: null,
  stage: "adjusted",
  groups: [],
  profit: { month: 112_000, previousMonth: null },
  ratios,
  ...overrides,
});

describe("demo statements: ratios", () => {
  it.each([
    [
      "zh",
      [
        "流动比率 34.94",
        "净资产收益率 20.14%",
        "净利率 44.44%",
        "总资产周转率 0.44",
        "权益乘数 1.03",
      ],
    ],
    [
      "en",
      [
        "current ratio 34.94",
        "return on equity 20.14%",
        "net margin 44.44%",
        "asset turnover 0.44",
        "equity multiplier 1.03",
      ],
    ],
  ] as const)("quotes FA-5's ratios and DuPont factors (%s)", (language, figures) => {
    const text = demoInterpretAnswer(context({ language }));
    for (const figure of figures) expect(text).toContain(figure);
    expect(text).not.toMatch(/会计原理|Accounting principles/u);
  });

  it("adds the principles only when teaching", () => {
    expect(demoInterpretAnswer(context({ teaching: true }))).toContain("会计原理");
  });

  it("says not applicable instead of a number, and leaves the sentence out when ratios is null", () => {
    const notApplicable = { status: "notApplicable", reason: "nonPositiveDenominator" } as const;
    const factors = {
      status: "notApplicable",
      reason: "factorNotApplicable",
      factors: ["equityMultiplier"],
    } as const;
    const text = demoInterpretAnswer(
      context({ ratios: { ...ratios, returnOnEquity: notApplicable, dupont: factors } }),
    );
    expect(text).toContain("净资产收益率 不适用");
    expect(text).toContain("杜邦分解有因子不适用");
    expect(demoInterpretAnswer(context({ ratios: null, stage: "postClosing" }))).not.toContain(
      "财务比率",
    );
  });
});
