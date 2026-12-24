// FAMA-97 (D1362, S63 rules 27, 31, D1253 ②): every contrast typed into the page shows its own
// table and exactly the sentences of its own `result.claims` — the choice claim, then the naive
// claim — and none of another contrast's, the teaching sentences only in the tip, the rounding
// footnote always; the task's "Claim 渲染清单" (the eight pairs: the sample and a–g, in Chinese,
// the sample, b and g in English, written out here); and the whole-set rule (x1, x1′), which
// shows only the rule text and puts ✦ out of scope. The page's NEVER words are checked on the
// claim sentences only: the simplifications name what the page leaves out.
import {
  unequalLifeProjectsClaimFigures,
  unequalLifeProjectsClaimText,
  unequalLifeProjectsTeaching,
} from "@erp/core/contracts/unequal-life-projects";
import {
  ma45Contrasts,
  ma45RuleBreaks,
  ma45UnequalLifeProjects,
  type UnequalLifeProjectsContrast,
  withMa45,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { unequalLifeProjectsZh as zh } from "../src/unequal-life-projects/unequal-life-projects-labels.ts";
import { unequalLifeProjectsEn as en } from "../src/unequal-life-projects/unequal-life-projects-labels-en.ts";
import {
  claims,
  commonLife,
  expectNoResult,
  explain,
  fill,
  invalidMarks,
  missingReason,
  open,
  resultTable,
  rowsOf,
  rules,
  shown,
  typed,
} from "./unequal-life-projects-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const c = ma45Contrasts;
const cases: [string, UnequalLifeProjectsContrast][] = [
  ["sample", ma45UnequalLifeProjects],
  ...Object.entries(c),
];

/** The sentences a contrast's claims choose, as the page words and groups them. */
const claimsOf = ({ inputs, expected }: UnequalLifeProjectsContrast, language: Language = "zh") =>
  unequalLifeProjectsClaimText(
    language,
    expected.claims,
    unequalLifeProjectsClaimFigures(expected, inputs, (value) => decimalText(value, language)),
  );

/** Claims the page never makes (task "三端措辞 — 不说"); checked on the claim sentences only. */
const NEVER =
  /分录|一定|保证|应当|建议|内含报酬率|回收期|现值指数|敏感|通货膨胀|journal|guarantee|should|recommend|internal rate|payback|profitability index|sensitivity|inflation/iu;

/** The claims say none of NEVER and the results none of the teaching sentences (the tip's). */
function expectOnlyClaims(language: Language) {
  for (const sentence of unequalLifeProjectsTeaching(language))
    expect(shown()).not.toContain(sentence);
  for (const sentence of claims()) expect(sentence).not.toMatch(NEVER);
}

describe("FAMA-97 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and notes; no teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(resultTable()).toEqual(rowsOf(contrast));
    const own = claimsOf(contrast);
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expectOnlyClaims("zh");
    expect(shown()).toContain(zh["ulp.rounding"]);
    expect(shown()).toContain(zh["ulp.simplified"]);
    expect(rules()).toEqual([]);
  });

  it("h: B's net present value exactly 0.00 is still acceptable; A is chosen", async () => {
    await typed(c.zeroB);
    expect(resultTable()[1]).toEqual(["净现值", "11,908.34", "0.00"]);
    expect(claims()[0]).toBe("项目 A 的等额年金 4,788.52 高于项目 B 的 0.00：选择项目 A。");
  });

  it("i: A's annuity shows 0.00 yet is below zero; the footnote says why", async () => {
    await typed(c.belowZeroA);
    expect(resultTable()[1]).toEqual(["净现值", "−0.01", "14,210.43"]);
    expect(resultTable()[2]).toEqual(["等额年金", "0.00", "3,262.82"]);
    expect(shown()).toContain(zh["ulp.rounding"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-45", [], t);
    expect(claims()).toEqual(claimsOf(ma45UnequalLifeProjects, language));
    expectOnlyClaims(language);
    expect(shown()).toContain(t["ulp.rounding"]);
    expect(shown()).toContain(t["ulp.simplified"]);
  });
});

const choice = {
  projectA: (a: string, b: string) => `项目 A 的等额年金 ${a} 高于项目 B 的 ${b}：选择项目 A。`,
  projectB: (a: string, b: string) => `项目 B 的等额年金 ${b} 高于项目 A 的 ${a}：选择项目 B。`,
  tie: (a: string) => `两个项目的等额年金相等，都是 ${a}：按等额年金无法区分。`,
  neither: () => "两个项目的净现值都小于零：两个都不可取。",
};
const naive = {
  agrees: "直接比较净现值得出的排序与等额年金相同。",
  misleads: "直接比较净现值会得出不同的排序：寿命期不同，净现值不能直接比较。",
};
type Choice = keyof typeof choice;
type Naive = keyof typeof naive;
const branches: [string, UnequalLifeProjectsContrast, Choice, Naive, string, string][] = [
  [
    "projectA, misleads (sample)",
    ma45UnequalLifeProjects,
    "projectA",
    "misleads",
    "4,788.52",
    "3,262.82",
  ],
  ["projectA, agrees (a)", c.agreesA, "projectA", "agrees", "4,788.52", "966.75"],
  ["projectB, agrees (b)", c.agreesB, "projectB", "agrees", "4,788.52", "7,854.97"],
  ["projectB, misleads (c)", c.swapped, "projectB", "misleads", "3,262.82", "4,788.52"],
  ["tie, agrees (d)", c.bothZero, "tie", "agrees", "0.00", "0.00"],
  ["tie, misleads (e)", c.equalAnnuities, "tie", "misleads", "10,000.00", "10,000.00"],
  ["neither, agrees (f)", c.neitherAgrees, "neither", "agrees", "−3,253.78", "−1,329.33"],
  ["neither, misleads (g)", c.neitherMisleads, "neither", "misleads", "−1,243.20", "−1,099.72"],
];

describe("FAMA-97 Claim 渲染清单 (D1253 ②)", () => {
  it("covers the eight pairs", () => {
    expect(new Set(branches.map(([, , which, way]) => `${which} ${way}`)).size).toBe(8);
  });

  it.each(branches)("%s", async (_branch, contrast, which, way, a, b) => {
    expect(contrast.expected.claims).toEqual({ choice: which, naive: way });
    await typed(contrast);
    expect(claims()).toEqual([choice[which](a, b), naive[way]]);
  });

  it.each([
    [
      "the sample",
      ma45UnequalLifeProjects,
      [
        "Project A's equivalent annuity 4,788.52 is higher than B's 3,262.82: choose project A.",
        "Comparing net present values directly gives a different ranking: with unequal lives they are not comparable.",
      ],
    ],
    [
      "b",
      c.agreesB,
      [
        "Project B's equivalent annuity 7,854.97 is higher than A's 4,788.52: choose project B.",
        "Comparing net present values directly gives the same ranking.",
      ],
    ],
    [
      "g",
      c.neitherMisleads,
      [
        "Both net present values are below zero: neither project is acceptable.",
        "Comparing net present values directly gives a different ranking: with unequal lives they are not comparable.",
      ],
    ],
  ] as const)("speaks %s in English", async (_case, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});

const ruleCases = ma45RuleBreaks.map(
  (rule, at) => [at === 0 ? "x1" : "x1′", rule.inputs.lifeB, rule] as const,
);

describe("FAMA-97 whole-set rule (x1, x1′)", () => {
  it.each(ruleCases)(
    "%s (nB %s): only the rule text, no table, period or claims; ✦ out of scope",
    async (_x, _n, rule) => {
      await open();
      fill(rule.inputs);
      expect(rules()).toEqual(["两个项目寿命相同，直接比较净现值，超出本页范围，先修改输入"]);
      expect(zh["ulp.rule.same_life"]).toBe(rules()[0]);
      expect(commonLife()).toBeUndefined();
      expectNoResult(zh["ulp.outOfScope"]);
      expect(explain().title).toBe("不在本页范围，先修改输入");
      expect(invalidMarks()).toHaveLength(0);
    },
  );

  it("x1 with IA cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withMa45({ lifeB: "3", investmentA: "" }));
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("investmentA"));
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(ma45RuleBreaks[0]?.inputs ?? ma45UnequalLifeProjects.inputs);
    expect(rules()).toEqual([
      "Both lives are equal, so compare net present values directly; outside this page, change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
