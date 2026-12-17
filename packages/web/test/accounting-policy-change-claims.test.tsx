// FAMA-69 (D1271 ④, S63 rules 27, 31): every contrast typed into the page shows its own effect
// table, exactly the claim sentences of its own `result.claims` and none of another value's, and
// the fixed teaching paragraph; then the task's "Claim 渲染清单" row by row. A decrease is said in
// words too (调减, 减少), not by colour or the minus sign alone.
import {
  accountingPolicyChangeClaimFigures,
  accountingPolicyChangeClaimText,
  accountingPolicyChangeFieldText,
  accountingPolicyChangeTeaching,
} from "@erp/core/contracts/accounting-policy-change";
import {
  type AccountingPolicyChangeContrast,
  fa36AccountingPolicyChange,
  fa36Contrasts,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { accountingPolicyChangeEn as en } from "../src/accounting-policy-change/accounting-policy-change-labels-en.ts";
import { accountingPolicyChangeZh as zh } from "../src/accounting-policy-change/accounting-policy-change-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  amounts,
  claims,
  fill,
  open,
  shown,
  type Text,
} from "./accounting-policy-change-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, AccountingPolicyChangeContrast][] = [
  ["sample", fa36AccountingPolicyChange],
  ...Object.entries(fa36Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them; A2 to two places. */
function claimsOf({ inputs, expected }: AccountingPolicyChangeContrast, language: Language) {
  const currentDifference = accountingPolicyChangeFieldText(
    "currentDifference",
    inputs.currentDifference,
  );
  const figures = accountingPolicyChangeClaimFigures({ ...expected, currentDifference }, (value) =>
    decimalText(value, language),
  );
  return accountingPolicyChangeClaimText(language, expected.claims, figures);
}

/** The amount column as the page shows it, T0 to N2; null is "不计算". */
const amountsOf = ({ expected }: AccountingPolicyChangeContrast) =>
  [
    expected.earlierTaxEffect,
    expected.priorOpeningAdjustment,
    expected.priorTaxEffect,
    expected.priorNetProfitAdjustment,
    expected.cumulativeEffect,
    expected.surplusReserveAdjustment,
    expected.retainedEarningsAdjustment,
    expected.currentTaxEffect,
    expected.currentNetProfitEffect,
  ].map((amount) => (amount === null ? zh["apc.notComputed"] : decimalText(amount, "zh")));

const teaching = (language: Language) =>
  accountingPolicyChangeTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"), FA-35's wording included. */
const NEVER =
  /前期差错|追溯重述|以前年度损益调整|会计估计变更|应交所得税|递延所得税|现金流量|附注|更好/u;
/** What each method's sentences never say. */
const NEVER_FOR = {
  retrospective_application: /不追溯|未来适用法|不计算累积影响数/u,
  prospective_application: /追溯调整法|累积影响数（税后）|累积影响数为|调增|调减/u,
} as const;
/** The results without the fixed scope note, which names what the page leaves out. */
const claimed = () => shown().replace(zh["apc.assume.scope"], "");

/** Opens the page with a contrast typed in. */
async function typed(contrast: AccountingPolicyChangeContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-69 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(amounts()).toEqual(amountsOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(claimed()).not.toMatch(NEVER);
    expect(claims().join("")).not.toMatch(NEVER_FOR[contrast.expected.claims.method]);
    expect(shown()).toContain(teaching("zh"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=FA-36", [], t as Text);
    expect(claims()).toEqual(claimsOf(fa36AccountingPolicyChange, language));
    expect(shown()).toContain(teaching(language));
  });
});

const retrospective =
  "累积影响数能切实可行地确定，采用追溯调整法：调整本年年初留存收益和比较报表相关数字。";
const prospective =
  "累积影响数不能切实可行地确定，采用未来适用法：不计算累积影响数，年初留存收益不调整。";
const sampleCurrent =
  "本年税前利润增加 200,000.00，所得税费用增加 50,000.00，净利润增加 150,000.00。";
const currentDecrease =
  "本年税前利润减少 200,000.00，所得税费用减少 50,000.00，净利润减少 150,000.00。";

describe("FAMA-69 Claim 渲染清单 (D1253 ②)", () => {
  it("sample: retrospective; 900,000.00 raises opening retained earnings", async () => {
    await open("?sample=FA-36");
    expect(claims()).toEqual([
      retrospective,
      "累积影响数（税后）为 900,000.00，本年年初留存收益调增，其中盈余公积 90,000.00、未分配利润 810,000.00。",
      sampleCurrent,
    ]);
  });

  it("a: a reduction of 600,000.00, unsigned in the sentence", async () => {
    await typed(fa36Contrasts.cumulativeDecrease);
    expect(claims()[1]).toBe(
      "累积影响数（税后）为减少 600,000.00，本年年初留存收益调减，其中盈余公积 60,000.00、未分配利润 540,000.00。",
    );
  });

  it("b and f: no cumulative effect; f's net profit unaffected though A2 is not 0", async () => {
    await typed(fa36Contrasts.cumulativeNone);
    expect(claims()).toEqual([
      retrospective,
      "累积影响数为 0.00，年初留存收益不调整。",
      sampleCurrent,
    ]);
    cleanup();
    await typed(fa36Contrasts.fullyTaxed);
    expect(claims()[2]).toBe("本年净利润不受影响。");
  });

  it("c, c2 and c3: prospective; earlier years are not carried back", async () => {
    await typed(fa36Contrasts.prospective);
    expect(claims()).toEqual([prospective, "以前各年的差异不追溯。", sampleCurrent]);
    cleanup();
    await typed(fa36Contrasts.prospectiveDecrease);
    expect(claims()[2]).toBe(currentDecrease);
    cleanup();
    await typed(fa36Contrasts.prospectiveNone);
    expect(claims()[2]).toBe("本年净利润不受影响。");
  });

  it("e and g: a zero tax rate still says 所得税费用增加 0.00; g's profit falls", async () => {
    await typed(fa36Contrasts.untaxed);
    expect(claims()[2]).toBe(
      "本年税前利润增加 200,000.00，所得税费用增加 0.00，净利润增加 200,000.00。",
    );
    cleanup();
    await typed(fa36Contrasts.currentDecrease);
    expect(claims()[2]).toBe(currentDecrease);
  });

  it("speaks the English rows with the same figures", async () => {
    await open("?sample=FA-36", [], en);
    expect(claims()).toEqual([
      "The cumulative effect is practicable, so the change is applied retrospectively: opening retained earnings and comparatives are adjusted.",
      "The cumulative effect after tax is 900,000.00, raising opening retained earnings: surplus reserve 90,000.00, undistributed profit 810,000.00.",
      "This year profit before tax rises by 200,000.00, tax expense by 50,000.00 and net profit by 150,000.00.",
    ]);
  });
});
