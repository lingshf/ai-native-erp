// FAMA-99 (D1365, S63 rules 27, 31, D1253 ②): every contrast typed into the page shows its own
// tables and exactly the sentences of its own `result.claims` — the best claim, then the leverage
// claim — and none of another contrast's, the teaching sentences only in the tip, the rounding
// footnote always; the task's "Claim 渲染清单" (the eight pairs: a–h in Chinese, the sample, b
// and c in English, written out here); and the whole-set rules (x1–x5, x3′ not broken), which
// show only the rule text and put ✦ out of scope. The page's NEVER words are checked on the
// claim sentences only: the simplifications name what the page leaves out.
import {
  capitalStructureClaimFigures,
  capitalStructureClaimText,
  capitalStructureTeaching,
  capitalStructureTiedPlans,
} from "@erp/core/contracts/capital-structure";
import {
  type CapitalStructureContrast,
  ma46CapitalStructure,
  ma46Contrasts,
  ma46RuleBreaks,
  withMa46,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { capitalStructureZh as zh } from "../src/capital-structure/capital-structure-labels.ts";
import { capitalStructureEn as en } from "../src/capital-structure/capital-structure-labels-en.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  afterTaxEbit,
  afterTaxEbitOf,
  claims,
  expectNoResult,
  explain,
  fill,
  invalidMarks,
  missingReason,
  open,
  planTable,
  planTables,
  rowsOf,
  rules,
  shown,
  typed,
} from "./capital-structure-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const c = ma46Contrasts;
const cases: [string, CapitalStructureContrast][] = [
  ["sample", ma46CapitalStructure],
  ...Object.entries(c),
];

/** The sentences a contrast's claims choose, as the page words and groups them. */
function claimsOf({ inputs, expected }: CapitalStructureContrast, language: Language = "zh") {
  const figures = capitalStructureClaimFigures(expected, inputs, (value) =>
    decimalText(value, language),
  );
  const tied = expected.claims.best === "tie" ? capitalStructureTiedPlans(inputs) : [];
  return capitalStructureClaimText(language, expected.claims, figures, tied);
}

/** Claims the page never makes (task "三端措辞 — 不说"); checked on the claim sentences only. */
const NEVER =
  /分录|一定|保证|应当|建议|每股收益|无差别|MM 理论|权衡理论|破产|增长|账面|journal|guarantee|should|recommend|earnings per share|indifference|modigliani|trade-off|bankruptcy|growth|book value/iu;

/** The claims say none of NEVER and the results none of the teaching sentences (the tip's). */
function expectOnlyClaims(language: Language) {
  for (const sentence of capitalStructureTeaching(language))
    expect(shown()).not.toContain(sentence);
  for (const sentence of claims()) expect(sentence).not.toMatch(NEVER);
}

describe("FAMA-99 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: own tables, sentences and notes; no teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(afterTaxEbit()).toBe(afterTaxEbitOf(contrast));
    expect(planTables()).toEqual(rowsOf(contrast));
    const own = claimsOf(contrast);
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expectOnlyClaims("zh");
    expect(shown()).toContain(zh["csd.rounding"]);
    expect(shown()).toContain(zh["csd.simplified"]);
    expect(rules()).toEqual([]);
  });

  it("r: plans 2 and 3 both show 38,125,000.00, yet plan 3 is best; the footnote says why", async () => {
    await typed(c.roundedTie);
    expect(planTable("plan2")[3]).toEqual(["企业价值", "38,125,000.00"]);
    expect(planTable("plan3")[3]).toEqual(["企业价值", "38,125,000.00"]);
    expect(claims()[0]).toBe("方案三的企业价值最高、加权平均资本成本最低：两种方法都选方案三。");
    expect(shown()).toContain(zh["csd.rounding"]);
  });

  it("k: the claims follow the betas as entered; plan 2 adds 138,888.89", async () => {
    await typed(c.flatBeta);
    expect(planTable("plan1")[0]).toEqual(["债务市场价值", "5,000,000.00"]);
    expect(claims()[1]).toBe(
      "最高的企业价值比债务最少的方案高出 138,888.89：这组数字下，举债提高了企业价值。",
    );
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-46", [], t);
    expect(claims()).toEqual(claimsOf(ma46CapitalStructure, language));
    expectOnlyClaims(language);
    expect(shown()).toContain(t["csd.rounding"]);
    expect(shown()).toContain(t["csd.simplified"]);
  });
});

const best = {
  plan1: "方案一的企业价值最高、加权平均资本成本最低：两种方法都选方案一。",
  plan2: "方案二的企业价值最高、加权平均资本成本最低：两种方法都选方案二。",
  plan3: "方案三的企业价值最高、加权平均资本成本最低：两种方法都选方案三。",
  tie23: "方案二与方案三的企业价值相等、加权平均资本成本也相等：两种方法都无法区分。",
  tie12: "方案一与方案二的企业价值相等、加权平均资本成本也相等：两种方法都无法区分。",
};
const adds = (gain: string) =>
  `最高的企业价值比债务最少的方案高出 ${gain}：这组数字下，举债提高了企业价值。`;
const none = "没有方案的企业价值高于债务最少的方案：这组数字下，增加债务没有提高企业价值。";
const branches: [string, CapitalStructureContrast, keyof typeof best, string][] = [
  ["plan1, none (a)", c.noDebtBest, "plan1", none],
  ["plan3, adds (b)", c.mostDebtBest, "plan3", adds("4,027,777.78")],
  ["tie, adds (c)", c.tieAdds, "tie23", adds("3,402,777.78")],
  ["tie, none (d)", c.tieNone, "tie12", none],
  ["plan1, adds (e)", c.firstAdds, "plan1", adds("3,402,777.78")],
  ["plan2, none (f)", c.secondNone, "plan2", none],
  ["plan3, none (g)", c.thirdNone, "plan3", none],
  ["plan3, adds (h)", c.thirdAdds, "plan3", adds("3,402,777.78")],
];

describe("FAMA-99 Claim 渲染清单 (D1253 ②)", () => {
  it("covers the eight pairs with the sample's plan 2, adds", () => {
    const pairs = branches.map(([, { expected }]) => JSON.stringify(expected.claims));
    expect(new Set(pairs).size).toBe(7);
    expect(ma46CapitalStructure.expected.claims).toEqual({ best: "plan2", leverage: "adds" });
    expect(pairs).not.toContain(JSON.stringify(ma46CapitalStructure.expected.claims));
  });

  it.each(branches)("%s", async (_branch, contrast, which, leverage) => {
    await typed(contrast);
    expect(claims()).toEqual([best[which], leverage]);
  });

  it.each([
    [
      "the sample",
      ma46CapitalStructure,
      [
        "Plan 2 has the highest enterprise value and the lowest weighted average cost of capital: both methods choose plan 2.",
        "The highest value exceeds the least-debt plan's by 3,402,777.78: here, borrowing adds value.",
      ],
    ],
    [
      "b",
      c.mostDebtBest,
      [
        "Plan 3 has the highest enterprise value and the lowest weighted average cost of capital: both methods choose plan 3.",
        "The highest value exceeds the least-debt plan's by 4,027,777.78: here, borrowing adds value.",
      ],
    ],
    [
      "c",
      c.tieAdds,
      [
        "Plans 2 and 3 tie on enterprise value and on weighted average cost of capital: neither method can tell them apart.",
        "The highest value exceeds the least-debt plan's by 3,402,777.78: here, borrowing adds value.",
      ],
    ],
  ] as const)("speaks %s in English", async (_case, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});

const ruleText = {
  market_not_above_risk_free: "市场平均报酬率不高于无风险报酬率，超出本页范围，先修改输入",
  interest_not_below_ebit: "有方案的利息不低于息税前利润，股权价值不为正，超出本页范围，先修改输入",
} as const;
const ruleCases = ma46RuleBreaks.map((rule, at) => [`x${at + 1}`, rule] as const);

describe("FAMA-99 whole-set rules (x1–x5)", () => {
  it.each(ruleCases)("%s: only the rule text; ✦ out of scope", async (_x, rule) => {
    await open();
    fill(rule.inputs);
    const codes = rule.issues as (keyof typeof ruleText)[];
    expect(rules()).toEqual(codes.map((code) => ruleText[code]));
    expect(rules()).toEqual(codes.map((code) => zh[`csd.rule.${code}`]));
    expect(afterTaxEbit()).toBeUndefined();
    expectNoResult(zh["csd.outOfScope"]);
    expect(invalidMarks()).toHaveLength(0);
  });

  it("x3′: Kd3 24.99 keeps interest below EBIT; plan 3 is worth 20,011,363.64", async () => {
    await typed(c.interestJustBelow);
    expect(rules()).toEqual([]);
    expect(planTable("plan3")[3]).toEqual(["企业价值", "20,011,363.64"]);
    expect(planTable("plan3")[4]).toEqual(["加权平均资本成本", "18.74%"]);
  });

  it("x1 with EBIT cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withMa46({ marketReturn: "6", ebit: "" }));
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("ebit"));
  });

  it("speaks the rules in English", async () => {
    await open("", [], en);
    fill(withMa46({ marketReturn: "6" }));
    expect(rules()).toEqual([
      "The market return is not above the risk-free rate; outside this page, change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
    fill(withMa46({ debtRate3: "25" }));
    expect(rules()).toEqual([
      "A plan's interest is not below EBIT, so its equity value is not positive; outside this page, change the inputs",
    ]);
  });
});
