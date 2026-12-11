// FAMA-27 (D1017 AC 3): the task book's contrast cases on the page, every cell a hand-written
// constant. Equal prices say "等于…利润不变"; shown figures that tie but differ unrounded name the
// unrounded relation without a symbol (no "50.00 > 50.00"); a change shown as 0.00 that is not zero
// is "略增 / 略减", never "不变".
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ma14Contrasts } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { transferPricingEn as en } from "../src/management/transfer-pricing-labels-en.ts";
import { transferPricingZh as zh } from "../src/management/transfer-pricing-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { serve } from "./cvp-stub.ts";
import {
  at,
  conflicts,
  figures,
  fill,
  rangeLines,
  row,
  rows,
  type Text,
} from "./transfer-pricing-support.ts";

beforeEach(() => at("?sample=MA-14"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

async function shown(name: keyof typeof ma14Contrasts, t: Text = zh, language: "zh" | "en" = "zh") {
  serve();
  prefer(language, false, "red");
  render(<App />);
  await figures(t);
  fill(t, ma14Contrasts[name].inputs);
  return rows(await figures(t)).slice(1);
}

const equalMin = (limit: string) => `等于最低价 ${limit}，利润不变，✓ 接受`;
const equalMax = (limit: string) => `等于最高价 ${limit}，利润不变，✓ 接受`;
const conflict = (company: string, method: string, buyer: string) =>
  `⚠ 目标不一致：这笔转移让公司整体利润增加 ${company}，但按${method}，买方利润${buyer}，买方经理会拒绝。`;

// FAMA-27: the transfer-pricing page's contrasts, one test each, cell by cell.
it("2 · no idle capacity: the range is one point, the company unchanged, no conflict", async () => {
  const unchanged = [
    "50.00",
    "0.00，不变",
    "0.00，不变",
    equalMin("50.00"),
    equalMax("50.00"),
    "✓ 转移",
  ];
  expect(await shown("noIdle")).toEqual([
    ["市价", ...unchanged],
    [
      "成本加成价",
      "52.50",
      "+25,000.00，增加",
      "−25,000.00，减少",
      "52.50 > 最低价 50.00，✓ 接受",
      "52.50 > 最高价 50.00，✗ 拒绝",
      "✗ 不转移",
    ],
    ["协商价", ...unchanged],
  ]);
  expect(rangeLines()).toEqual([
    "最低价 50.00（单位变动成本 30.00 + 单位机会成本 20.00）",
    "最高价 50.00（买方外购价）",
    "公司整体利润变化：0.00，不变",
  ]);
  expect(conflicts()).toEqual([]);
});

it("3 · no range: no negotiated price, the company loses, no conflict", async () => {
  expect(await shown("noRange")).toEqual([
    [
      "市价",
      "50.00",
      "0.00，不变",
      "−50,000.00，减少",
      equalMin("50.00"),
      "50.00 > 最高价 45.00，✗ 拒绝",
      "✗ 不转移",
    ],
    [
      "成本加成价",
      "52.50",
      "+25,000.00，增加",
      "−75,000.00，减少",
      "52.50 > 最低价 50.00，✓ 接受",
      "52.50 > 最高价 45.00，✗ 拒绝",
      "✗ 不转移",
    ],
    ["协商价", "没有双方都能接受的价格"],
  ]);
  expect(rangeLines().slice(2)).toEqual([
    "公司整体利润变化：−50,000.00，减少",
    "✗ 最低价 50.00 高于最高价 45.00，没有双方都能接受的价格；不转移对公司有利。",
  ]);
  expect(conflicts()).toEqual([]);
});

it("6 · a third of a cent: each figure rounded on its own", async () => {
  expect(await shown("oneThird")).toEqual([
    [
      "市价",
      "50.00",
      "+40.00，增加",
      "0.00，不变",
      "50.00 > 最低价 36.67，✓ 接受",
      equalMax("50.00"),
      "✓ 转移",
    ],
    [
      "成本加成价",
      "52.50",
      "+47.50，增加",
      "−7.50，减少",
      "52.50 > 最低价 36.67，✓ 接受",
      "52.50 > 最高价 50.00，✗ 拒绝",
      "✗ 不转移 ⚠ 目标不一致",
    ],
    [
      "协商价",
      "43.33",
      "+20.00，增加",
      "+20.00，增加",
      "43.33 > 最低价 36.67，✓ 接受",
      "43.33 < 最高价 50.00，✓ 接受",
      "✓ 转移",
    ],
  ]);
  expect(rangeLines()[0]).toBe("最低价 36.67（单位变动成本 30.00 + 单位机会成本 6.67）");
  expect(conflicts()).toEqual([conflict("40.00", "成本加成价 52.50", "减少 7.50")]);
});

it("7 · a hidden loss: unrounded above the highest price, slightly down, a conflict", async () => {
  const [, costPlus] = await shown("hiddenLoss");
  expect(costPlus).toEqual([
    "成本加成价",
    "50.00",
    "+20.00，增加",
    "0.00，按未舍入值略减",
    "50.00 > 最低价 30.00，✓ 接受",
    "按未舍入值高于最高价 50.00，✗ 拒绝",
    "✗ 不转移 ⚠ 目标不一致",
  ]);
  expect(costPlus?.join(" ")).not.toContain("50.00 > 50.00");
  expect(conflicts()).toEqual([conflict("20.00", "成本加成价 50.00", "按未舍入值略减")]);
});

it("7b · a hidden gain: unrounded below the highest price, slightly up, transfers", async () => {
  const [, costPlus] = await shown("hiddenGain");
  expect(costPlus).toEqual([
    "成本加成价",
    "50.00",
    "+20.00，增加",
    "0.00，按未舍入值略增",
    "50.00 > 最低价 30.00，✓ 接受",
    "按未舍入值低于最高价 50.00，✓ 接受",
    "✓ 转移",
  ]);
  expect(costPlus?.join(" ")).not.toContain("不变");
  expect(conflicts()).toEqual([]);
});

it("8 · half cents: each figure rounded away from zero, two conflicts", async () => {
  expect(await shown("halfCent")).toEqual([
    [
      "市价",
      "20.00",
      "+9.99，增加",
      "−5.00，减少",
      "20.00 > 最低价 10.01，✓ 接受",
      "20.00 > 最高价 15.00，✗ 拒绝",
      "✗ 不转移 ⚠ 目标不一致",
    ],
    [
      "成本加成价",
      "15.02",
      "+5.01，增加",
      "−0.02，减少",
      "15.02 > 最低价 10.01，✓ 接受",
      "15.02 > 最高价 15.00，✗ 拒绝",
      "✗ 不转移 ⚠ 目标不一致",
    ],
    [
      "协商价",
      "12.51",
      "+2.50，增加",
      "+2.50，增加",
      "12.51 > 最低价 10.01，✓ 接受",
      "12.51 < 最高价 15.00，✓ 接受",
      "✓ 转移",
    ],
  ]);
  expect(rangeLines()[2]).toBe("公司整体利润变化：+4.99，增加");
  expect(conflicts()).toEqual([
    conflict("4.99", "市价 20.00", "减少 5.00"),
    conflict("4.99", "成本加成价 15.02", "减少 0.02"),
  ]);
});

it("7 in English: the unrounded wording, no symbol", async () => {
  await shown("hiddenLoss", en, "en");
  expect((await row(en, "Cost-plus")).slice(3, 6)).toEqual([
    "0.00, slightly down before rounding",
    "50.00 > the lowest price 30.00, ✓ accepts",
    "unrounded, above the highest price 50.00, ✗ refuses",
  ]);
});

// AUDIT-02 (D1144): the slight tone comes from transferPricingClaims; a sample with no hidden
// change shows none of its wording, in either language.
it.each([
  ["zh", zh],
  ["en", en],
] as const)("no slight wording without a hidden change (%s)", async (language, t) => {
  serve();
  prefer(language, false, "red");
  render(<App />);
  const text =
    rows(await figures(t))
      .flat()
      .join(" ") + conflicts().join(" ");
  expect(text).not.toContain(t["transfer.word.slightGain"]);
  expect(text).not.toContain(t["transfer.word.slightLoss"]);
});
