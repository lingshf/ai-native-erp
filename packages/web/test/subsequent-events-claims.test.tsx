// FAMA-66 (D1261 ④, S63 rules 27, 31): every contrast typed into the page shows its own effect
// table, exactly the claim sentences of its own `result.claims` and none of another value's, and
// the fixed teaching paragraph; then the task's "Claim 渲染清单" row by row. A decrease is said in
// words too (调减), not by colour or the minus sign alone.
import {
  subsequentEventsClaimFigures,
  subsequentEventsClaimText,
  subsequentEventsTeaching,
} from "@erp/core/contracts/subsequent-events";
import {
  type SubsequentEventsContrast,
  fa34Contrasts,
  fa34SubsequentEvents,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { subsequentEventsEn as en } from "../src/subsequent-events/subsequent-events-labels-en.ts";
import { subsequentEventsZh as zh } from "../src/subsequent-events/subsequent-events-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import { claims, effect, fill, open, shown, type Text } from "./subsequent-events-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, SubsequentEventsContrast][] = [
  ["sample", fa34SubsequentEvents],
  ...Object.entries(fa34Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ expected }: SubsequentEventsContrast, language: Language) {
  const figures = subsequentEventsClaimFigures(expected, (value) => decimalText(value, language));
  return subsequentEventsClaimText(language, expected.claims, figures);
}

/** The amount column as the page shows it, D to U. */
const amountsOf = ({ expected }: SubsequentEventsContrast) =>
  [
    expected.lossAdjustment,
    expected.taxExpenseReduction,
    expected.netProfitReduction,
    expected.surplusReserveReduction,
    expected.retainedEarningsReduction,
  ].map((amount) => decimalText(amount, "zh"));

const teaching = (language: Language) =>
  subsequentEventsTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER = /应交所得税|递延所得税|现金流量|追溯|汇算清缴之后|股利|当年报表/u;
/** The results without the fixed scope note, which names what the page leaves out. */
const claimed = () => shown().replace(zh["sev.assume.scope"], "");

/** Opens the page with a contrast typed in. */
async function typed(contrast: SubsequentEventsContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-66 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(effect().map((row) => row[1])).toEqual(amountsOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(claimed()).not.toMatch(NEVER);
    expect(shown()).toContain(teaching("zh"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=FA-34", [], t as Text);
    expect(claims()).toEqual(claimsOf(fa34SubsequentEvents, language));
    expect(shown()).toContain(teaching(language));
  });
});

describe("FAMA-66 Claim 渲染清单 (D1253 ②)", () => {
  it("sample: an adjusting event; the loss increases by 200,000.00", async () => {
    await open("?sample=FA-34");
    expect(claims()).toEqual([
      "资产负债表日已存在该状况，属于调整事项，调整报告年度报表。",
      "判决额高于已确认的预计负债，报告年度损失调增 200,000.00。",
    ]);
  });

  it("a: the loss decreases by 200,000.00, unsigned in the sentence", async () => {
    await typed(fa34Contrasts.lossDecrease);
    expect(claims()[1]).toBe("判决额低于已确认的预计负债，报告年度损失调减 200,000.00。");
  });

  it("b: the settlement equals the provision; no amount", async () => {
    await typed(fa34Contrasts.noChange);
    expect(claims()[1]).toBe("判决额等于已确认的预计负债，报告年度损益不调整。");
  });

  it("c: a non-adjusting event says one sentence, with no 调增 or 调减", async () => {
    await typed(fa34Contrasts.nonAdjusting);
    expect(claims()).toEqual([
      "资产负债表日不存在该状况，属于非调整事项，不调整报告年度报表，只在附注中披露。",
    ]);
    expect(claims().join("")).not.toMatch(/调增|调减/u);
  });

  it("speaks the English rows with the same figures", async () => {
    await open("?sample=FA-34", [], en);
    expect(claims()).toEqual([
      "The condition existed at the reporting date, so this is an adjusting event and the reporting year's statements are adjusted.",
      "The settlement exceeds the provision, so the reporting year's loss increases by 200,000.00.",
    ]);
  });
});
