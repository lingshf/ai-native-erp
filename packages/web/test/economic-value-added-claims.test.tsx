// FAMA-57 (D1213 ③, S63 rules 27, 31): every contrast typed into the page shows exactly the claim
// wording of its own `result.claims` — the shared text, never another value's — beside its own
// figures, and the fixed note. Value is judged only by the sign of EVA, never by comparing the
// shown ROIC with the rate (cases i, k). `destroyed` is emphasised with its own words, not by
// colour alone.
import {
  economicValueAddedClaimFigures,
  economicValueAddedClaimText,
  economicValueAddedPrinciple,
} from "@erp/core/contracts/economic-value-added";
import {
  type EconomicValueAddedContrast,
  type EconomicValueAddedSampleClaims,
  ma24Contrasts,
  ma24EconomicValueAdded,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { economicValueAddedEn as en } from "../src/economic-value-added/economic-value-added-labels-en.ts";
import { economicValueAddedZh as zh } from "../src/economic-value-added/economic-value-added-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  figureOf,
  figures,
  fill,
  open,
  shown,
  type Text,
} from "./economic-value-added-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, EconomicValueAddedContrast][] = [
  ["sample", ma24EconomicValueAdded],
  ...Object.entries(ma24Contrasts),
];

/** The claim notes a contrast's expected claims choose, as the page words them (ROIC is a row). */
function notesOf({ inputs, expected }: EconomicValueAddedContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = economicValueAddedClaimFigures(expected, inputs, format);
  const { roic: _row, ...notes } = economicValueAddedClaimText(language, expected.claims, figures);
  return Object.values(notes).filter((note): note is string => note !== undefined);
}

/** Words only one value claim or combination says in Chinese, whatever the figures. */
const stems = {
  created: "，创造了价值",
  breakEven: "既没有创造也没有损失价值",
  destroyed: "损失了价值",
  profitWithoutValue: "有会计利润但没有创造价值",
  valueWithoutProfit: "净利润不为正，但加回",
} as const;
/** The stems `claims` chooses. */
function ownStems({ value, profit }: EconomicValueAddedSampleClaims): string[] {
  const own: string[] = [stems[value]];
  if (profit === "profitable" && value === "destroyed") own.push(stems.profitWithoutValue);
  if (profit === "notProfitable" && value === "created") own.push(stems.valueWithoutProfit);
  return own;
}
const zhText = (value: string) => decimalText(value, "zh");
const emphasised = () => document.querySelector(".eva-emphasis")?.textContent;

/** The table a contrast's expected figures fill, as the page shows them in Chinese. */
function rowsOf({ expected }: EconomicValueAddedContrast) {
  const roic = expected.roic === null ? zh["eva.roicHidden"] : `${zhText(expected.roic)}%`;
  return [
    [zh["eva.adjustmentRow"], zhText(expected.adjustment)],
    [zh["eva.nopatRow"], zhText(expected.nopat)],
    [zh["eva.capitalRow"], zhText(expected.capital)],
    [zh["eva.chargeRow"], zhText(expected.charge)],
    [zh["eva.evaRow"], zhText(expected.eva)],
    [zh["eva.roicRow"], roic],
  ];
}

describe("FAMA-57 claim notes per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claims' wording, its own figures", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    const own = notesOf(contrast, "zh");
    for (const note of own) expect(shown()).toContain(note);
    const others = cases.flatMap(([, other]) => notesOf(other, "zh"));
    for (const note of others.filter((note) => !own.includes(note)))
      expect(shown()).not.toContain(note);
    const mine = ownStems(contrast.expected.claims);
    for (const stem of Object.values(stems).filter((stem) => !mine.includes(stem)))
      expect(shown()).not.toContain(stem);
    expect(shown()).toContain(economicValueAddedPrinciple("zh"));
    expect(figures()).toEqual(rowsOf(contrast));
    const destroyed = contrast.expected.claims.value === "destroyed";
    expect(emphasised()).toBe(destroyed ? own[0] : undefined);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claims and the fixed note in %s", async (language, t) => {
    await open("?sample=MA-24", [], t as Text);
    for (const note of notesOf(ma24EconomicValueAdded, language)) expect(shown()).toContain(note);
    expect(shown()).toContain(economicValueAddedPrinciple(language));
  });

  it("the fixed note: interest and R&D after tax, construction left out, only the sign of EVA", async () => {
    await open("?sample=MA-24");
    for (const words of ["利息按税后加回", "研究开发费用按投资对待", "不计入调整后资本"])
      expect(shown()).toContain(words);
    expect(shown()).toContain("价值是否创造只看 EVA 的符号");
  });

  it("i: the shown ROIC equals the rate, yet the value claim follows EVA's sign", async () => {
    await open();
    fill(ma24Contrasts.shownRoicEqualsRate.inputs);
    const { expected } = ma24Contrasts.shownRoicEqualsRate;
    expect(figureOf(zh["eva.evaRow"])).toBe(zhText(expected.eva));
    expect(shown()).toContain(stems[expected.claims.value]);
  });
});
