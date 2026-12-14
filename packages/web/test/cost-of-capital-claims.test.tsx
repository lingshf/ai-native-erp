// FAMA-56 (D1195 AC 6, S63 rules 27, 31): every contrast typed into the page shows exactly the
// claim wording of its own `result.claims` — the shared text, never another value's — beside its
// own figures, and the fixed note. The tax shield is quoted as its own figure: never as the
// difference of two shown WACCs (case o) and never as a product with the shown weight (case r).
// `notCheaper` is emphasised in the accent colour with its own words, not by colour alone.
import {
  costOfCapitalClaimFigures,
  costOfCapitalClaimText,
  costOfCapitalPrinciple,
} from "@erp/core/contracts/cost-of-capital";
import {
  type CostOfCapitalContrast,
  type CostOfCapitalSampleClaims,
  ma23Contrasts,
  ma23CostOfCapital,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { costOfCapitalEn as en } from "../src/cost-of-capital/cost-of-capital-labels-en.ts";
import { costOfCapitalZh as zh } from "../src/cost-of-capital/cost-of-capital-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import { estimates, fill, open, shown, summaryOf, type Text } from "./cost-of-capital-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, CostOfCapitalContrast][] = [
  ["sample", ma23CostOfCapital],
  ...Object.entries(ma23Contrasts),
];

/** The claim notes a contrast's expected claims choose, as the page words them. */
function notesOf({ inputs, expected }: CostOfCapitalContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = costOfCapitalClaimFigures(expected, inputs, format);
  return Object.values(costOfCapitalClaimText(language, expected.claims, figures));
}

/** Words only one claim value says in Chinese, whatever the figures. */
const stems = {
  debt: { absent: "没有债务", cheaper: "低于两种方法估计", notCheaper: "不低于至少一种" },
  equityGap: {
    capmHigher: "高于股利增长模型估计",
    ddmHigher: "高于 CAPM 估计",
    equal: "两种方法估计的股权资本成本相同",
  },
} as const;
/** Every stem of a claim value other than `claims`' own. */
const otherStems = (claims: CostOfCapitalSampleClaims) =>
  (Object.keys(stems) as (keyof typeof stems)[]).flatMap((claim) =>
    Object.entries(stems[claim])
      .filter(([value]) => value !== claims[claim])
      .map(([, stem]) => stem),
  );
const zhText = (value: string) => decimalText(value, "zh");
const emphasised = () => document.querySelector(".coc-emphasis")?.textContent;

/** Fills case `name` in and returns what the results section says. */
async function shownFor(name: keyof typeof ma23Contrasts) {
  await open();
  fill(ma23Contrasts[name].inputs);
  return shown();
}

describe("FAMA-56 claim notes per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claims' wording, its own figures", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    const own = notesOf(contrast, "zh");
    for (const note of own) expect(shown()).toContain(note);
    const others = cases.flatMap(([, other]) => notesOf(other, "zh"));
    for (const note of others.filter((note) => !own.includes(note)))
      expect(shown()).not.toContain(note);
    for (const stem of otherStems(contrast.expected.claims)) expect(shown()).not.toContain(stem);
    expect(shown()).toContain(costOfCapitalPrinciple("zh"));
    const { expected } = contrast;
    expect(estimates()).toEqual([
      [zh["coc.capmRow"], `${zhText(expected.equityCapm)}%`, `${zhText(expected.waccCapm)}%`],
      [zh["coc.ddmRow"], `${zhText(expected.equityDdm)}%`, `${zhText(expected.waccDdm)}%`],
    ]);
    expect(summaryOf(zh["coc.taxShield"])).toBe(zhText(expected.taxShield));
    const notCheaper = expected.claims.debt === "notCheaper";
    expect(emphasised()).toBe(notCheaper ? own[0] : undefined);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claims and the fixed note in %s", async (language, t) => {
    await open("?sample=MA-23", [], t as Text);
    for (const note of notesOf(ma23CostOfCapital, language)) expect(shown()).toContain(note);
    expect(shown()).toContain(costOfCapitalPrinciple(language));
  });

  it("the sample quotes the tax shield on the unrounded debt weight: 0.60 points", async () => {
    await open("?sample=MA-23");
    expect(shown()).toContain("按未舍入的债务权重计算，税盾效应为 0.60 个百分点");
  });

  it("the fixed note: market weights, after-tax debt, D1, the model's limits, no choice, no project rate", async () => {
    await open("?sample=MA-23");
    for (const words of ["市场价值", "rd × (1 − T)", "D1 = D0 × (1 + g)", "固定比率增长"])
      expect(shown()).toContain(words);
    expect(shown()).toContain("本页不判断哪一种更合适");
    expect(shown()).toContain("不能直接用作该项目的折现率");
  });

  it("o: the shield is 0.59, not the shown WACCs' difference 8.50 − 7.90 = 0.60", async () => {
    const text = await shownFor("shieldNotDifference");
    expect(text).toContain("税盾效应为 0.59 个百分点");
    expect(text).not.toContain("8.50");
    expect(text).not.toContain("低 0.60");
  });

  it("e: no tax says a shield of 0.00 points and never 'lower by 0.00'", async () => {
    const text = await shownFor("noTax");
    expect(text).toContain("税盾效应为 0.00 个百分点");
    expect(text).not.toContain("低 0.00");
  });

  it("r: the shield 0.01 comes from the exact weight, with no '7.14% ×' sum", async () => {
    const text = await shownFor("exactWeight");
    expect(text).toContain("税盾效应为 0.01 个百分点");
    expect(text).not.toContain("7.14% ×");
  });

  it("a: no debt quotes no tax shield figure", async () => {
    const text = await shownFor("noDebt");
    expect(text).not.toContain("税盾效应为");
    expect(text).toContain("没有利息抵税效应");
  });
});
