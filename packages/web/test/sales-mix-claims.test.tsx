// FAMA-53 (D1174, S63 rules 27, 31): every contrast typed into the page shows exactly the claim
// wording of its own `result.claims` — the shared text, never another value's — beside its own
// figures. Only negative figures, a negative-margin note, a missing break-even point and an
// unreachable target are accented; the widest results (11, 17) show in full with grouping.
import { salesMixClaimFigures, salesMixClaimText } from "@erp/core/contracts/sales-mix";
import { ma22Contrasts, ma22SalesMix, type SalesMixContrast } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { salesMixEn as en } from "../src/sales-mix/sales-mix-labels-en.ts";
import { salesMixZh as zh } from "../src/sales-mix/sales-mix-labels.ts";
import { type Language, label } from "../src/ui/labels.ts";
import {
  accented,
  breakEvenRevenue,
  column,
  figure,
  fill,
  open,
  shown,
  type Text,
} from "./sales-mix-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, SalesMixContrast][] = [
  ["sample", ma22SalesMix],
  ...Object.entries(ma22Contrasts),
];
const zhText = (amount: string) => decimalText(amount, "zh");

/** Each claim's note for a contrast, as the page words them; "" where nothing is said. */
function notesOf({ inputs, expected }: SalesMixContrast, language: Language) {
  const money = (amount: string) => decimalText(amount, language);
  const figures = salesMixClaimFigures({ input: inputs, result: expected }, money);
  return salesMixClaimText(language, expected.claims, figures);
}
const nonEmpty = (contrast: SalesMixContrast, language: Language) =>
  Object.values(notesOf(contrast, language)).filter((note) => note !== "");

/** What the page should accent, in its order: negative cm, its note, W < 0 and the notes. */
function accentedOf(contrast: SalesMixContrast) {
  const { expected } = contrast;
  const notes = notesOf(contrast, "zh");
  return [
    ...expected.margins.filter((margin) => margin.startsWith("-")).map(zhText),
    expected.claims.margins === "someNegative" && notes.margins,
    expected.compositeMargin.startsWith("-") && zhText(expected.compositeMargin),
    expected.breakEven === null && notes.breakEven,
    expected.claims.target === "unreachable" && notes.target,
  ].filter((text): text is string => typeof text === "string");
}

/** The figures the page shows for a contrast, as the page would show them. */
function expectFigures({ expected }: SalesMixContrast) {
  const { breakEven, target, ratio } = expected;
  expect(column(zh["sm.figure.margin"])).toEqual(expected.margins.map(zhText));
  expect(figure(zh["sm.figure.compositeMargin"])).toBe(zhText(expected.compositeMargin));
  expect(figure(zh["sm.figure.compositePrice"])).toBe(zhText(expected.compositePrice));
  expect(figure(zh["sm.figure.ratio"])).toBe(ratio === null ? undefined : `${zhText(ratio)}%`);
  expect(column(zh["sm.figure.breakEvenUnits"])).toEqual(breakEven?.units.map(zhText));
  expect(figure(zh["sm.figure.breakEvenComposite"])).toBe(
    breakEven ? zhText(breakEven.composite) : undefined,
  );
  expect(breakEvenRevenue()).toBe(breakEven ? zhText(breakEven.revenue) : undefined);
  expect(column(zh["sm.figure.targetUnits"])).toEqual(target?.units.map(zhText));
  expect(figure(zh["sm.figure.targetRevenue"])).toBe(target ? zhText(target.revenue) : undefined);
}

describe("FAMA-53 claim notes per contrast (rule 31)", () => {
  it.each(cases)("%s: only its own claims' wording, its own figures", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    const own = nonEmpty(contrast, "zh");
    for (const note of own) expect(shown()).toContain(note);
    const others = cases.flatMap(([, other]) => nonEmpty(other, "zh"));
    for (const note of others.filter((note) => !own.includes(note)))
      expect(shown()).not.toContain(note);
    expectFigures(contrast);
    expect(accented()).toEqual(accentedOf(contrast));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claims in %s", async (language, t) => {
    await open("?sample=MA-22", [], t as Text);
    for (const note of nonEmpty(ma22SalesMix, language)) expect(shown()).toContain(note);
  });

  it("1–3 never say the claims the task forbids", async () => {
    await open();
    for (const { inputs } of [ma22SalesMix, ma22Contrasts.mix, ma22Contrasts.negativeMargin]) {
      fill(inputs);
      for (const forbidden of ["分别保本", "应停产", "应多卖", "向下取整", "保本点为负"])
        expect(shown()).not.toContain(forbidden);
    }
  });

  // Review #938: 13 (W = F = 0) breaks even at every volume, so the tip may rule out break-even
  // for W ≤ 0 only when F > 0.
  it.each([
    ["zh", zh, "F > 0 时无法保本", "收不回固定成本"],
    ["en", en, "with F > 0 nothing breaks even", "never covers the fixed costs"],
  ] as const)(
    "the %s teaching tip rules out break-even for W ≤ 0 only when F > 0",
    async (language, t, qualified, unqualified) => {
      await open("", [], t as Text);
      fireEvent.click(
        screen.getByRole("checkbox", { name: label(language, "shell.showTeachingExplanations") }),
      );
      const tip = screen.getByText(t["sm.teachingSummary"]).textContent;
      expect(tip).toContain(qualified);
      expect(tip).not.toContain(unqualified);
    },
  );

  it("2: the break-even revenue is rounded once, not from the shown units", async () => {
    await open();
    fill(ma22Contrasts.mix.inputs);
    expect(breakEvenRevenue()).toBe("385,875.00");
    expect(shown()).not.toContain("385,875.90");
  });

  it("11 and 17: the widest results are shown in full with grouping and a true minus", async () => {
    await open();
    fill(ma22Contrasts.widest.inputs);
    expect(breakEvenRevenue()).toBe("599,299,993,003,007,000,069.91");
    expect(figure(zh["sm.figure.targetRevenue"])).toBe("1,198,599,986,006,014,000,139.82");
    expect(figure(zh["sm.figure.ratio"])).toBe("0.00%");
    fill(ma22Contrasts.widestLoss.inputs);
    expect(figure(zh["sm.figure.compositeMargin"])).toBe("−5,993,999,940.06");
    expect(shown()).toContain("利润最高为 −999,999,999.99");
  });
});
