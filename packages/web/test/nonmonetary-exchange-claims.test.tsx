// FAMA-62 (D1240 ⑥, S63 rules 27, 31): every contrast typed into the page shows its own figures —
// the chosen column marked 本例, the other 对照 or 不适用 (k) — exactly the gain or loss sentence of
// its own `result.claims` and none of another value's, the fixed note and the entry's total. A
// loss is shown in words too (“（损失）” and 借记), not by colour alone.
import {
  nonmonetaryExchangeClaimFigures,
  nonmonetaryExchangeClaimText,
  nonmonetaryExchangePrinciple,
} from "@erp/core/contracts/nonmonetary-exchange";
import {
  fa31Contrasts,
  fa31NonmonetaryExchange,
  type NonmonetaryExchangeContrast,
  type NonmonetaryExchangeSampleMeasure,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { nonmonetaryExchangeEn as en } from "../src/nonmonetary-exchange/nonmonetary-exchange-labels-en.ts";
import { nonmonetaryExchangeZh as zh } from "../src/nonmonetary-exchange/nonmonetary-exchange-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  columnHeads,
  entries,
  entryTotal,
  fill,
  measures,
  open,
  shown,
  type Text,
} from "./nonmonetary-exchange-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, NonmonetaryExchangeContrast][] = [
  ["sample", fa31NonmonetaryExchange],
  ...Object.entries(fa31Contrasts),
];

/** The gain or loss sentence a contrast's claims choose, as the page words it ("" for none). */
function gainLossOf({ expected }: NonmonetaryExchangeContrast, language: Language) {
  const figures = nonmonetaryExchangeClaimFigures(expected, (value) =>
    decimalText(value, language),
  );
  return nonmonetaryExchangeClaimText(language, expected.claims, figures).gainLoss;
}

/** One cell as the page shows it: 不适用, the amount, or a loss with its words. */
function cell(measure: NonmonetaryExchangeSampleMeasure | null, row: "cost" | "gain") {
  if (!measure) return zh["ne.notApplicable"];
  const amount = decimalText(measure[row], "zh");
  return measure[row].startsWith("-") ? `${amount}${zh["ne.loss"]}` : amount;
}
/** The two rows in column order: fair value, then carrying amount. */
function rowsOf({ expected }: NonmonetaryExchangeContrast) {
  const fair = expected.basis === "fairValue" ? expected : expected.alternative;
  const carrying = expected.basis === "carryingAmount" ? expected : expected.alternative;
  return (["cost", "gain"] as const).map((row) => [
    zh[`ne.${row}`],
    cell(fair, row),
    cell(carrying, row),
  ]);
}

/** Claims the page never makes (task "不说"). */
const NEVER = /营业外|增值税的结论|所得税|商誉|其他综合收益|计入资本公积|公允价值变动损益/u;

describe("FAMA-62 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own figures, marks, sentence and total", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    expect(measures()).toEqual(rowsOf(contrast));
    const chosen = contrast.expected.basis === "fairValue" ? 0 : 1;
    expect(columnHeads()[chosen]).toContain(zh["ne.chosen"]);
    expect(columnHeads()[1 - chosen]).toContain(zh["ne.compared"]);
    const own = gainLossOf(contrast, "zh");
    if (own) expect(shown()).toContain(own);
    const others = cases.map(([, other]) => gainLossOf(other, "zh"));
    for (const sentence of others.filter((other) => other && other !== own))
      expect(shown()).not.toContain(sentence);
    expect(shown()).not.toMatch(NEVER);
    expect(shown()).toContain(nonmonetaryExchangePrinciple("zh"));
    expect(entryTotal()?.at(-1)).toBe(decimalText(contrast.total, "zh"));
  });

  it("b: the loss reads −50,000.00（损失）, its sentence is emphasised and says 借记", async () => {
    await open();
    fill(fa31Contrasts.loss.inputs);
    expect(measures()[1]?.[1]).toBe("−50,000.00（损失）");
    expect(document.querySelector("td.ne-loss")).toBeTruthy();
    const emphasised = document.querySelector(".ne-emphasis")?.textContent;
    expect(emphasised).toContain("借记资产处置损益");
  });

  it("c: at carrying amount there is no gain or loss sentence and no disposal line", async () => {
    await open();
    fill(fa31Contrasts.carryingBasis.inputs);
    expect(shown()).not.toContain("资产处置损益");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentence and the fixed note in %s", async (language, t) => {
    await open("?sample=FA-31", [], t as Text);
    expect(shown()).toContain(gainLossOf(fa31NonmonetaryExchange, language));
    expect(shown()).toContain(nonmonetaryExchangePrinciple(language));
    expect(shown()).toContain(t["ne.previewOnly"]);
  });
});

const line = ([account, side, amount]: readonly [string, "debit" | "credit", string]) => [
  zh[side === "debit" ? "ne.debit" : "ne.credit"],
  zh[`ne.account.${account}` as keyof typeof zh],
  decimalText(amount, "zh"),
];

describe("FAMA-62 entry preview", () => {
  it("the sample: the entry line by line, then the total 810,000.00", async () => {
    await open("?sample=FA-31");
    expect(entries()).toEqual(fa31NonmonetaryExchange.entries.map(line));
    expect(entryTotal()).toEqual([zh["ne.total"], "810,000.00"]);
  });

  it("a: a boot received debits 银行存款（收到补价）", async () => {
    await open();
    fill(fa31Contrasts.bootReceived.inputs);
    expect(entries()).toContainEqual([
      zh["ne.debit"],
      zh["ne.account.bankBootReceived"],
      "50,000.00",
    ]);
  });

  it.each([
    ["d", fa31Contrasts.noBoot, "ne.account.bankBootPaid"],
    ["e", fa31Contrasts.noFees, "ne.account.bankFees"],
    ["f", fa31Contrasts.noGainLoss, "ne.account.disposalGainLoss"],
  ] as const)("%s: the line of amount 0 is left out", async (_n, contrast, account) => {
    await open();
    fill(contrast.inputs);
    expect(entries().map(([, name]) => name)).not.toContain(zh[account]);
    for (const [, , amount] of entries()) expect(amount).not.toBe("0.00");
  });
});
