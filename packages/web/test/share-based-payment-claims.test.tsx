// FAMA-58 (D1217 ③, S63 rules 27, 31): every contrast typed into the page shows exactly the claim
// wording of its own `result.claims` — the shared text, never another value's — beside its own
// year table, and the fixed note. A reversal claim is emphasised and says 冲减 in words, not by
// colour alone. The entry preview swaps the sides in a reversal year and leaves out zero lines.
import {
  shareBasedPaymentClaimFigures,
  shareBasedPaymentClaimText,
  shareBasedPaymentPrinciple,
} from "@erp/core/contracts/share-based-payment";
import {
  fa29Contrasts,
  fa29ShareBasedPayment,
  type ShareBasedPaymentContrast,
  type ShareBasedPaymentSampleClaims,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { shareBasedPaymentEn as en } from "../src/share-based-payment/share-based-payment-labels-en.ts";
import { shareBasedPaymentZh as zh } from "../src/share-based-payment/share-based-payment-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import { entries, fill, open, shown, type Text, years } from "./share-based-payment-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, ShareBasedPaymentContrast][] = [
  ["sample", fa29ShareBasedPayment],
  ...Object.entries(fa29Contrasts),
];

/** The two claim notes a contrast's expected claims choose, as the page words them. */
function notesOf({ inputs, expected }: ShareBasedPaymentContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = shareBasedPaymentClaimFigures(expected, inputs, format);
  return Object.values(shareBasedPaymentClaimText(language, expected.claims, figures));
}

/** Words only one claim value says in Chinese, whatever the figures. */
const stems = {
  none: "各年确认的费用都不为负",
  some: "冲减管理费用",
  full: "全部行权",
  // The fixed note also says 不冲回已确认的费用, so the partial claim is told by its opening.
  partial: "人行权，转出",
  noExercise: "本页未录入行权",
} as const;
function ownStems({ reversal, exercise }: ShareBasedPaymentSampleClaims): string[] {
  return [stems[reversal], stems[exercise === "none" ? "noExercise" : exercise]];
}
const zhText = (value: string) => decimalText(value, "zh");
const emphasised = () => document.querySelector(".sbp-emphasis")?.textContent;

/** The year table a contrast's expected figures fill, as the page shows them in Chinese. */
function rowsOf({ expected }: ShareBasedPaymentContrast) {
  return [
    ...expected.years.map(({ year, vesting, cumulative, expense }) => [
      `第 ${year} 年`,
      zhText(String(vesting)),
      zhText(cumulative),
      zhText(expense),
    ]),
    [zh["sbp.total"], "—", "—", zhText(expected.totalExpense)],
  ];
}

const yearEntry = (year: number, amount: string) => [
  [`第 ${year} 年`, zh["sbp.debit"], zh["sbp.account.expense"], amount],
  ["", zh["sbp.credit"], zh["sbp.account.reserve"], amount],
];

describe("FAMA-58 claim notes per contrast (rule 31)", () => {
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
    expect(shown()).toContain(shareBasedPaymentPrinciple("zh"));
    expect(years()).toEqual(rowsOf(contrast));
    const reversal = contrast.expected.claims.reversal === "some";
    expect(emphasised()).toBe(reversal ? own[0] : undefined);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's claims and the fixed note in %s", async (language, t) => {
    await open("?sample=FA-29", [], t as Text);
    for (const note of notesOf(fa29ShareBasedPayment, language)) expect(shown()).toContain(note);
    expect(shown()).toContain(shareBasedPaymentPrinciple(language));
    expect(shown()).toContain(t["sbp.previewOnly"]);
  });

  it("i: one emphasised sentence names years 2 and 3 with each amount credited (D1219)", async () => {
    await open();
    fill(fa29Contrasts.allLeft.inputs);
    expect(emphasised()).toBe(
      "第 2、3 年预计可行权人数下降，累计成本低于上年，当年分别冲减管理费用 4,000.00、96,000.00。",
    );
    expect(document.querySelectorAll(".sbp-reversal")).toHaveLength(2);
  });
});

describe("FAMA-58 entry preview", () => {
  it("the sample: one entry a year, then the exercise of 25,200 shares", async () => {
    await open("?sample=FA-29");
    expect(entries()).toEqual([
      ...yearEntry(1, "100,000.00"),
      ...yearEntry(2, "104,800.00"),
      ...yearEntry(3, "97,600.00"),
      ["行权 25,200 股", zh["sbp.debit"], zh["sbp.account.cash"], "100,800.00"],
      ["", zh["sbp.debit"], zh["sbp.account.reserve"], "302,400.00"],
      ["", zh["sbp.credit"], zh["sbp.account.capital"], "25,200.00"],
      ["", zh["sbp.credit"], zh["sbp.account.premium"], "378,000.00"],
    ]);
    expect(shown()).toContain("行权后其他资本公积余额 0.00");
  });

  it("a: year 2 reverses 4,000.00 with the sides swapped, a minus in the table", async () => {
    await open();
    fill(fa29Contrasts.leaversRise.inputs);
    expect(entries().slice(2, 4)).toEqual([
      ["第 2 年", zh["sbp.debit"], zh["sbp.account.reserve"], "4,000.00"],
      ["", zh["sbp.credit"], zh["sbp.account.expense"], "4,000.00"],
    ]);
    expect(document.querySelector(".sbp-reversal")?.textContent).toBe("−4,000.00");
  });

  it("j: a zero exercise price leaves out the cash line", async () => {
    await open();
    fill(fa29Contrasts.zeroExercisePrice.inputs);
    const exercise = entries().slice(6);
    expect(exercise.map(([, , account]) => account)).toEqual([
      zh["sbp.account.reserve"],
      zh["sbp.account.capital"],
      zh["sbp.account.premium"],
    ]);
  });

  it("h: no exercise, no exercise entry and no remaining note", async () => {
    await open();
    fill(fa29Contrasts.noExercise.inputs);
    expect(entries()).toHaveLength(6);
    expect(shown()).not.toContain("行权后其他资本公积余额");
  });
});
