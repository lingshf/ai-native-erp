// FAMA-64 (D1256 ④, S63 rules 27, 31): every contrast typed into the page shows its own
// measurement table, exactly the two claim sentences of its own `result.claims` and none of
// another value's, and the fixed principle; then the task's "Claim 渲染清单" row by row. A
// write-down is said in words too (减记, 不确认), not by colour alone.
import {
  heldForSaleClaimFigures,
  heldForSaleClaimText,
  heldForSalePrinciple,
} from "@erp/core/contracts/held-for-sale";
import { type HeldForSaleContrast, fa33Contrasts, fa33HeldForSale } from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { heldForSaleEn as en } from "../src/held-for-sale/held-for-sale-labels-en.ts";
import { heldForSaleZh as zh } from "../src/held-for-sale/held-for-sale-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { fill, measurement, open, shown, type Text } from "./held-for-sale-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, HeldForSaleContrast][] = [
  ["sample", fa33HeldForSale],
  ...Object.entries(fa33Contrasts),
];

/** The two claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ expected }: HeldForSaleContrast, language: Language) {
  const figures = heldForSaleClaimFigures(expected, (value) => decimalText(value, language));
  const { classification, remeasurement } = heldForSaleClaimText(
    language,
    expected.claims,
    figures,
  );
  return [classification, remeasurement];
}

/** The amount column as the page shows it, top to bottom. */
function amountsOf({ expected }: HeldForSaleContrast) {
  return [
    expected.bookValue,
    expected.classificationNet,
    expected.classificationImpairment,
    expected.carryingAmountAfterClassification,
    expected.closingNet,
    expected.closingImpairment,
    expected.reversal,
    expected.unrecognisedIncrease,
    expected.closingCarryingAmount,
    expected.impairmentAllowance,
  ].map((amount) => decimalText(amount, "zh"));
}

/** The two sentences under the table. */
const claims = () => [...document.querySelectorAll(".hfs-claim")].map((p) => p.textContent ?? "");
const principle = (language: Language) =>
  heldForSalePrinciple(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "不允许的论断" and "三端措辞 — 不说"). */
const NEVER =
  /处置组|终止经营|出售利得|出售损失|期间计提折旧|摊销|转回划分前|递延所得税|不超过原值|全额转回|恢复到原值|划分前的减值一并调整/u;
/** The results without the fixed scope note, which names what the page leaves out. */
const claimed = () => shown().replace(zh["hfs.assume.scope"], "");

/** Opens the page with a contrast typed in. */
async function typed(contrast: HeldForSaleContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-64 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and principle", async (_name, contrast) => {
    await typed(contrast);
    expect(measurement().map((row) => row[1])).toEqual(amountsOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.some((mine) => mine.includes(sentence))) expect(shown()).not.toContain(sentence);
    expect(claimed()).not.toMatch(NEVER);
    expect(shown()).toContain(principle("zh"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the principle in %s", async (language, t) => {
    await open("?sample=FA-33", [], t as Text);
    expect(claims()).toEqual(claimsOf(fa33HeldForSale, language));
    expect(shown()).toContain(principle(language));
  });
});

describe("FAMA-64 Claim 渲染清单 (D1253 ②)", () => {
  it("sample: 减记 50,000.00 at classification; 转回 25,000.00 and nothing unrecognised", async () => {
    await open("?sample=FA-33");
    const [classification, remeasurement] = claims();
    expect(classification).toContain("减记 50,000.00");
    expect(remeasurement).toContain("转回 25,000.00");
    expect(remeasurement).not.toContain("不确认");
  });

  it("d: 不减记 at classification, with no amount", async () => {
    await typed(fa33Contrasts.laterImpairment);
    expect(claims()[0]).toContain("不减记");
    expect(claims()[0]).not.toMatch(/\d/u);
  });

  it("b: 继续减记 35,000.00 at the reporting date", async () => {
    await typed(fa33Contrasts.impairment);
    expect(claims()[1]).toContain("继续减记 35,000.00");
    expect(claims()[1]).not.toContain("转回");
  });

  it("a: 转回 50,000.00, then 35,000.00 不确认", async () => {
    await typed(fa33Contrasts.capped);
    expect(claims()[1]).toContain("转回 50,000.00");
    expect(claims()[1]).toContain("35,000.00 不确认");
  });

  it("e: only 35,000.00 不确认, with no reversal", async () => {
    await typed(fa33Contrasts.cappedWithoutImpairment);
    expect(claims()[1]).toContain("35,000.00 不确认");
    expect(claims()[1]).not.toContain("转回");
  });

  it("c: 不调整 at the reporting date, with no amount", async () => {
    await typed(fa33Contrasts.unchanged);
    expect(claims()[1]).toContain("不调整");
    expect(claims()[1]).not.toMatch(/\d/u);
  });
});
