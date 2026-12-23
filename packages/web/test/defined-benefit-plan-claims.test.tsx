// FAMA-84 (D1326 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own three
// tables and exactly the claim sentence of its own `result.claims`, none of another value's; the
// task's "Claim 渲染清单" for the three remeasurement values (the sample, a and b) and each sign of
// the obligation's and the assets' parts ({OB}, {AS}), in Chinese and English; the "不说" list;
// and the two whole-set rules (d, e, e2, g), which show only the rule text and put ✦ out of
// scope, while d′ (A1 equal to the obligation) recovers.
import {
  definedBenefitPlanClaimFigures,
  definedBenefitPlanClaimText,
} from "@erp/core/contracts/defined-benefit-plan";
import {
  type DefinedBenefitPlanContrast,
  fa41Contrasts,
  fa41DefinedBenefitPlan,
  fa41RuleBreaks,
  withFa41,
} from "@erp/core/textbook";
import { afterEach, describe, expect, it } from "vitest";
import { definedBenefitPlanEn as en } from "../src/defined-benefit-plan/defined-benefit-plan-labels-en.ts";
import { definedBenefitPlanZh as zh } from "../src/defined-benefit-plan/defined-benefit-plan-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  amountsOf,
  claims,
  expectNoResult,
  explain,
  fill,
  netLiability,
  open,
  resetPage,
  rules,
  shown,
  tables,
  tablesOf,
  type Text,
  typed,
} from "./defined-benefit-plan-support.tsx";

afterEach(resetPage);

const cases: [string, DefinedBenefitPlanContrast][] = [
  ["sample", fa41DefinedBenefitPlan],
  ...Object.entries(fa41Contrasts),
];

/** The claim sentence a contrast's claims choose, as the page words it. */
function claimOf({ expected }: DefinedBenefitPlanContrast, language: Language) {
  const figures = definedBenefitPlanClaimFigures(expected, (value) => decimalText(value, language));
  return definedBenefitPlanClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /设定提存|资产上限|净资产|过去服务成本|计划修改|缩减|结算|死亡率|离职率|薪酬增长|债券|分录|过账|税|建议/u;

describe("FAMA-84 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own tables and sentence, no rule", async (_name, contrast) => {
    await typed(contrast);
    expect(tables()).toEqual(tablesOf(amountsOf(contrast)));
    expect(rules()).toEqual([]);
    const own = claimOf(contrast, "zh");
    expect(claims()).toEqual([own]);
    for (const [, another] of cases) {
      const sentence = claimOf(another, "zh");
      if (sentence !== own) expect(shown()).not.toContain(sentence);
    }
    expect(claims().join("")).not.toMatch(NEVER);
    expect(claims().join("")).not.toMatch(/[-\u2212]/u);
  });

  it.each([
    ["zh", undefined],
    ["en", en],
  ] as const)("speaks the sample's sentence in %s", async (language, t) => {
    await open("?sample=FA-41", [], t as Text | undefined);
    expect(claims()).toEqual([claimOf(fa41DefinedBenefitPlan, language)]);
  });
});

/**
 * The three remeasurement values with their fixed FA-41 witnesses (the sample, a, b), then the
 * parts' other signs: c's actuarial gain and the two zero parts (DBO1 1,110 and A1 880, the
 * sample otherwise; only their sentences are checked here).
 */
const branches: [string, DefinedBenefitPlanContrast, string, string][] = [
  [
    "loss (sample): {OB} a loss, {AS} below interest income",
    fa41DefinedBenefitPlan,
    "重新计量为损失 50.00，计入其他综合收益，以后不转入损益：义务的精算损失 40.00，计划资产回报比利息收入少 10.00。",
    "Remeasurements are a loss of 50.00, in other comprehensive income and never reclassified: an actuarial loss of 40.00 on the obligation; plan assets returned 10.00 less than interest income.",
  ],
  [
    "gain (a, A1 930): {AS} above interest income",
    fa41Contrasts.gain,
    "重新计量为利得 10.00，计入其他综合收益，以后不转入损益：义务的精算损失 40.00，计划资产回报比利息收入多 50.00。",
    "Remeasurements are a gain of 10.00, in other comprehensive income and never reclassified: an actuarial loss of 40.00 on the obligation; plan assets returned 50.00 more than interest income.",
  ],
  [
    "none (b, A1 920)",
    fa41Contrasts.none,
    "重新计量合计为 0.00，其他综合收益不变：义务的精算损失 40.00，计划资产回报比利息收入多 40.00。",
    "Remeasurements net to 0.00, so other comprehensive income is unchanged: an actuarial loss of 40.00 on the obligation; plan assets returned 40.00 more than interest income.",
  ],
  [
    "gain (c, DBO1 1,050): {OB} a gain",
    fa41Contrasts.actuarialGain,
    "重新计量为利得 50.00，计入其他综合收益，以后不转入损益：义务的精算利得 60.00，计划资产回报比利息收入少 10.00。",
    "Remeasurements are a gain of 50.00, in other comprehensive income and never reclassified: an actuarial gain of 60.00 on the obligation; plan assets returned 10.00 less than interest income.",
  ],
  [
    "{OB} zero (DBO1 1,110): no actuarial gain or loss",
    { ...fa41DefinedBenefitPlan, inputs: withFa41({ closingObligation: "1110" }) },
    "重新计量为损失 10.00，计入其他综合收益，以后不转入损益：义务没有精算利得或损失，计划资产回报比利息收入少 10.00。",
    "Remeasurements are a loss of 10.00, in other comprehensive income and never reclassified: no actuarial gain or loss on the obligation; plan assets returned 10.00 less than interest income.",
  ],
  [
    "{AS} zero (A1 880): the return equals interest income",
    { ...fa41DefinedBenefitPlan, inputs: withFa41({ closingAssets: "880" }) },
    "重新计量为损失 40.00，计入其他综合收益，以后不转入损益：义务的精算损失 40.00，计划资产回报等于利息收入。",
    "Remeasurements are a loss of 40.00, in other comprehensive income and never reclassified: an actuarial loss of 40.00 on the obligation; plan assets returned exactly interest income.",
  ],
];

describe("FAMA-84 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s in Chinese", async (_branch, contrast, sentence) => {
    await typed(contrast);
    expect(claims()).toEqual([sentence]);
  });

  it.each(branches)("%s in English", async (_branch, contrast, _zh, sentence) => {
    await typed(contrast, en);
    expect(claims()).toEqual([sentence]);
  });
});

describe("FAMA-84 whole-set rules (d, e, e2, g)", () => {
  it.each([
    ["d: A1 1,200 above the obligation", fa41RuleBreaks[0], "dbp.rule.plan_surplus"],
    [
      "e: B 941 above the assets before payment",
      fa41RuleBreaks[1],
      "dbp.rule.benefits_exceed_balance",
    ],
    [
      "e2: B 1,171 above the obligation before payment",
      fa41RuleBreaks[2],
      "dbp.rule.benefits_exceed_balance",
    ],
    ["g: A0 1,000.01 above the opening obligation", fa41RuleBreaks[3], "dbp.rule.plan_surplus"],
    [
      "both broken: only the first, benefits above a balance",
      fa41RuleBreaks[4],
      "dbp.rule.benefits_exceed_balance",
    ],
  ] as const)("%s: only the rule text, no table or claim; ✦ out of scope", async (_c, e, key) => {
    await open();
    fill(e?.inputs ?? fa41DefinedBenefitPlan.inputs);
    expect(rules()).toEqual([zh[key]]);
    expectNoResult(zh["dbp.outOfScope"]);
  });

  it("d′: A1 1,150, equal to the obligation, calculates again with no net liability", async () => {
    await open("?sample=FA-41");
    fill(withFa41({ closingAssets: "1200" }));
    expect(rules()).toEqual([
      "计划资产超过设定受益义务时形成净资产，需要资产上限测试，不在本页范围，先修改输入",
    ]);
    fill(fa41Contrasts.fullyFunded.inputs);
    expect(rules()).toEqual([]);
    expect(netLiability()[6]?.[1]).toBe("0.00");
  });

  it("d with SC cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withFa41({ closingAssets: "1200", currentServiceCost: "" }));
    expect(rules()).toEqual([]);
    expectNoResult("还缺“当期服务成本”，填完全部输入即显示结果。");
  });

  it("speaks both rules in English", async () => {
    await open("", [], en);
    fill(withFa41({ closingAssets: "1200" }));
    expect(rules()).toEqual([
      "Plan assets above the obligation make a net asset, which needs the asset ceiling and is outside this page; change the inputs",
    ]);
    fill(withFa41({ benefitsPaid: "941" }));
    expect(rules()).toEqual([
      "Benefits paid cannot exceed the obligation or the plan assets before payment; change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
