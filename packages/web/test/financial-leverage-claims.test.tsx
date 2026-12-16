// FAMA-65 (D1258 ④, S63 rules 27, 31): every contrast and edge typed into the page shows its own
// three tables, exactly the two claim sentences of its own `result.claims` and none of another
// value's, and the fixed principle; then the task's "Claim 渲染清单" row by row. A leverage that
// does not apply says "不适用" in words, not by colour alone.
import {
  type FinancialLeverageFigures,
  financialLeverageClaimFigures,
  financialLeverageClaimText,
  financialLeveragePrinciple,
} from "@erp/core/contracts/financial-leverage";
import {
  type FinancialLeverageContrast,
  ma27Contrasts,
  ma27Edges,
  ma27FinancialLeverage,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { financialLeverageEn as en } from "../src/financial-leverage/financial-leverage-labels-en.ts";
import { financialLeverageZh as zh } from "../src/financial-leverage/financial-leverage-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  facts,
  fill,
  indifference,
  open,
  plans,
  shown,
  type Text,
} from "./financial-leverage-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, FinancialLeverageContrast][] = [
  ["sample", ma27FinancialLeverage],
  ...Object.entries(ma27Contrasts),
  ...Object.entries(ma27Edges),
];

/** The two claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ expected }: FinancialLeverageContrast, language: Language) {
  const figures = financialLeverageClaimFigures(expected as FinancialLeverageFigures, (value) =>
    decimalText(value, language),
  );
  const { leverage, choice } = financialLeverageClaimText(language, expected.claims, figures);
  return [leverage, choice];
}

const cell = (value: string | null) =>
  value === null ? zh["flv.notApplicable"] : decimalText(value, "zh");
/** Every figure column as the page shows it: the facts, both plans row by row, the point. */
function figuresOf({ expected }: FinancialLeverageContrast) {
  const { equityPlan, debtPlan } = expected;
  const rows = ["interest", "shares", "eps", "financialLeverage", "totalLeverage"] as const;
  return {
    facts: [expected.ebit, expected.operatingLeverage].map(cell),
    plans: rows.map((row) => [cell(equityPlan[row]), cell(debtPlan[row])]),
    indifference: [expected.indifferenceEbit, expected.indifferenceEps].map(cell),
  };
}
const valuesOf = (rows: (string | null)[][]) => rows.map((row) => row.slice(1));

/** The two sentences: the leverage one under the plans, the choice one under the point. */
const claims = () => [...document.querySelectorAll(".flv-claim")].map((p) => p.textContent ?? "");
const principle = (language: Language) =>
  financialLeveragePrinciple(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "不允许的论断"). */
const NEVER =
  /最优资本结构|企业价值|加权平均资本成本|风险偏好|股价最高|破产|财务困境|MM 理论|权衡理论|优序融资|相差 0\.01/u;
/** The results without the fixed scope note, which names what the page leaves out. */
const claimed = () => shown().replace(zh["flv.assume.scope"], "");

/** Opens the page with a contrast typed in. */
async function typed(contrast: FinancialLeverageContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-65 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own tables, sentences and principle", async (_name, contrast) => {
    await typed(contrast);
    const figures = figuresOf(contrast);
    expect(valuesOf(facts()).flat()).toEqual(figures.facts);
    expect(valuesOf(plans())).toEqual(figures.plans);
    expect(valuesOf(indifference()).flat()).toEqual(figures.indifference);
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
    await open("?sample=MA-27", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma27FinancialLeverage, language));
    expect(shown()).toContain(principle(language));
  });
});

const choice = () => claims()[1] ?? "";
const leverage = () => claims()[0] ?? "";
/** The financial and total leverage cells: [A's DFL, B's DFL, A's TL, B's TL]. */
const leverageCells = () => [...(plans()[3]?.slice(1) ?? []), ...(plans()[4]?.slice(1) ?? [])];

describe("FAMA-65 Claim 渲染清单 (D1253 ②)", () => {
  it("sample: debt above 1,500,000.00, no 未舍入; the four leverage cells", async () => {
    await open("?sample=MA-27");
    expect(choice()).toContain("1,500,000.00");
    expect(choice()).toContain("增加债务");
    expect(choice()).not.toContain("未舍入");
    expect(leverageCells()).toEqual(["1.23", "1.45", "2.31", "2.73"]);
  });

  it("c: 增发股票, never 增加债务", async () => {
    await typed(ma27Contrasts.equity);
    expect(choice()).toContain("增发股票");
    expect(choice()).not.toContain("增加债务");
  });

  it("b: 每股收益相等 at 0.7500", async () => {
    await typed(ma27Contrasts.indifferent);
    expect(choice()).toContain("每股收益相等");
    expect(choice()).toContain("0.7500");
  });

  it("c+: both EPS 显示都是 0.7500, the difference from 未舍入 values", async () => {
    await typed(ma27Contrasts.justAbove);
    expect(choice()).toContain("显示都是 0.7500");
    expect(choice()).toContain("未舍入");
  });

  it("z: 按分显示都是 1.00 and 略低于, never 1.00 低于 1.00", async () => {
    await typed(ma27Edges.ebitTieEquity);
    expect(choice()).toContain("按分显示都是 1.00");
    expect(choice()).toContain("略低于");
    expect(choice()).not.toContain("1.00 低于 1.00");
  });

  it("z+: 略高于 and 增加债务", async () => {
    await typed(ma27Edges.ebitTieDebt);
    expect(choice()).toContain("略高于");
    expect(choice()).toContain("增加债务");
  });

  it("d: plan B's two cells say 不适用 and the sentence names 方案乙", async () => {
    await typed(ma27Contrasts.debtNotApplicable);
    const cells = leverageCells();
    expect([cells[1], cells[3]]).toEqual([zh["flv.notApplicable"], zh["flv.notApplicable"]]);
    expect([cells[0], cells[2]]).not.toContain(zh["flv.notApplicable"]);
    expect(leverage()).toContain("方案乙");
  });

  it("g: all four cells say 不适用 and the sentence says 都不适用", async () => {
    await typed(ma27Contrasts.neither);
    expect(leverageCells()).toEqual(Array(4).fill(zh["flv.notApplicable"]));
    expect(leverage()).toContain("都不适用");
  });

  it("d in English: plan B's two cells say n/a", async () => {
    await open("", [], en);
    fill(ma27Contrasts.debtNotApplicable.inputs);
    const cells = [...(plans(en)[3]?.slice(1) ?? []), ...(plans(en)[4]?.slice(1) ?? [])];
    expect([cells[1], cells[3]]).toEqual(["n/a", "n/a"]);
  });
});
