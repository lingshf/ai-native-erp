// FAMA-95 (D1353, S63 rules 27, 31, D1253 ②): every contrast typed into the page shows its own
// table and exactly the sentences of its own `result.claims` — the cheaper claim, then the
// tradeOff claim — and none of another contrast's, the teaching sentences only in the tip, the
// rounding footnote always; the task's "Claim 渲染清单" (the six pairs: sample, a, b, c, e, f, in
// Chinese, the sample, b and f in English, written out here); and the whole-set rule (x1, x2),
// which shows only the rule text and puts ✦ out of scope. The page's NEVER words are checked on
// the claim sentences only: the simplifications name what the page leaves out.
import { gradualSupplyClaimText, gradualSupplyTeaching } from "@erp/core/contracts/gradual-supply";
import {
  type GradualSupplyContrast,
  ma44Contrasts,
  ma44GradualSupply,
  ma44RuleBreaks,
  withMa44,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gradualSupplyZh as zh } from "../src/gradual-supply/gradual-supply-labels.ts";
import { gradualSupplyEn as en } from "../src/gradual-supply/gradual-supply-labels-en.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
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
} from "./gradual-supply-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const c = ma44Contrasts;
const cases: [string, GradualSupplyContrast][] = [
  ["sample", ma44GradualSupply],
  ...Object.entries(c),
];

/** The sentences a contrast's claims choose, as the page words them. */
const claimsOf = ({ expected }: GradualSupplyContrast, language: Language = "zh") =>
  gradualSupplyClaimText(language, expected.claims);

/** Claims the page never makes (task "三端措辞 — 不说"); checked on the claim sentences only. */
const NEVER =
  /分录|一定|保证|应当|应该|建议|最优|最佳|数量折扣|缺货|保险储备|journal|guarantee|should|recommend|optimal|best|quantity discount|shortage|stockout|stock-out|safety stock/iu;

/** The claims say none of NEVER and the results none of the teaching sentences (the tip's). */
function expectOnlyClaims(language: Language) {
  for (const sentence of gradualSupplyTeaching(language)) expect(shown()).not.toContain(sentence);
  for (const sentence of claims()) expect(sentence).not.toMatch(NEVER);
}

describe("FAMA-95 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and notes; no teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(resultTable()).toEqual(rowsOf(contrast));
    const own = claimsOf(contrast);
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expectOnlyClaims("zh");
    expect(shown()).toContain(zh["gs.rounding"]);
    expect(shown()).toContain(zh["gs.simplified"]);
    expect(rules()).toEqual([]);
  });

  it("t: both totals show 11,334.94, yet making is cheaper; the footnote says why", async () => {
    await typed(c.equalShown);
    expect(resultTable().at(-1)).toEqual(["总成本", "11,334.94", "11,334.94"]);
    expect(claims()[0]).toBe("自制的总成本低于外购。");
    expect(shown()).toContain(zh["gs.rounding"]);
  });

  it("o: a carrying cost per unit shown 0.00 still gives a result", async () => {
    await typed(c.least);
    expect(resultTable()[0]).toEqual(["单位储存变动成本", "0.00", "0.00"]);
    expect(shown()).toContain(zh["gs.rounding"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-44", [], t);
    expect(claims()).toEqual(claimsOf(ma44GradualSupply, language));
    expectOnlyClaims(language);
    expect(shown()).toContain(t["gs.rounding"]);
    expect(shown()).toContain(t["gs.simplified"]);
  });
});

const cheaper = {
  make: "自制的总成本低于外购。",
  buy: "外购的总成本低于自制。",
  same: "自制与外购的总成本相同。",
};
const tradeOff = {
  yes: "一个方案的购置成本较低，另一个的存货相关总成本较低，所以比较两项之和。",
  no: "一个方案的购置成本与存货相关总成本都不高于另一个。",
};
const branches: [string, GradualSupplyContrast, keyof typeof cheaper, keyof typeof tradeOff][] = [
  ["make, yes (sample)", ma44GradualSupply, "make", "yes"],
  ["make, no (a)", c.lowSetup, "make", "no"],
  ["buy, yes (b)", c.highSetup, "buy", "yes"],
  ["buy, no (c)", c.costlyMake, "buy", "no"],
  ["same, yes (e)", c.sameTradeOff, "same", "yes"],
  ["same, no (f)", c.sameNoTradeOff, "same", "no"],
];

describe("FAMA-95 Claim 渲染清单 (D1253 ②)", () => {
  it("covers the six pairs", () => {
    expect(new Set(branches.map(([, , which, trade]) => `${which} ${trade}`)).size).toBe(6);
  });

  it.each(branches)("%s", async (_branch, contrast, which, trade) => {
    expect(contrast.expected.claims).toEqual({ cheaper: which, tradeOff: trade });
    await typed(contrast);
    expect(claims()).toEqual([cheaper[which], tradeOff[trade]]);
  });

  it.each([
    [
      "the sample",
      ma44GradualSupply,
      [
        "Making costs less in total than buying.",
        "One option costs less to acquire and the other less to hold, so the totals are compared.",
      ],
    ],
    [
      "b",
      c.highSetup,
      [
        "Buying costs less in total than making.",
        "One option costs less to acquire and the other less to hold, so the totals are compared.",
      ],
    ],
    [
      "f",
      c.sameNoTradeOff,
      [
        "Making and buying cost the same in total.",
        "One option is no higher on both acquisition and inventory cost.",
      ],
    ],
  ] as const)("speaks %s in English", async (_case, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
  });
});

const ruleCases = ma44RuleBreaks.map(
  (rule, at) => [`x${at + 1}`, rule.inputs.dailyOutput, rule] as const,
);

describe("FAMA-95 whole-set rule (x1, x2)", () => {
  it.each(ruleCases)(
    "%s (p %s): only the rule text, no table or claims; ✦ out of scope",
    async (_x, _p, rule) => {
      await open();
      fill(rule.inputs);
      expect(rules()).toEqual(["日产量须高于每日耗用量，超出本页范围，先修改输入"]);
      expect(zh["gs.rule.output_not_above_usage"]).toBe(rules()[0]);
      expectNoResult(zh["gs.outOfScope"]);
      expect(explain().title).toBe("不在本页范围，先修改输入");
      expect(invalidMarks()).toHaveLength(0);
    },
  );

  it("x3: p 10.01, just above the daily usage, gives a result", async () => {
    await typed(c.justAboveUsage);
    expect(rules()).toEqual([]);
    expect(resultTable()).toEqual(rowsOf(c.justAboveUsage));
  });

  it("x1 with Km cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withMa44({ dailyOutput: "10", setupCost: "" }));
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("setupCost"));
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(ma44RuleBreaks[0]?.inputs ?? ma44GradualSupply.inputs);
    expect(rules()).toEqual([
      "Daily output must be above daily usage, outside this page; change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
