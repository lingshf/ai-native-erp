// FAMA-53 (D1174 ③) AC 2 and 6: the claim gate over every sign of W, F and T, so the combinations
// the task book calls unreachable never occur; and each value's words, Chinese and English, say
// what the task book's table says and none of what it rules out.
import {
  type SalesMixClaims,
  salesMixClaimFigures,
  salesMixClaimText,
} from "@erp/core/application";
import { ma22Contrasts as contrasts, ma22SalesMix as ma22 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { salesMixClaims } from "../../src/contracts/sales-mix-claims.ts";

/** The target values each break-even value may come with (D1174, 可达组合). */
const reachable: Record<SalesMixClaims["breakEven"], readonly SalesMixClaims["target"][]> = {
  positive: ["notEntered", "entered"],
  zeroFixed: ["notEntered", "entered"],
  flatLoss: ["notEntered", "unreachable"],
  growingLoss: ["notEntered", "unreachable"],
  everyVolume: ["notEntered", "equalsBreakEven", "unreachable"],
  onlyAtZero: ["notEntered", "equalsBreakEven", "unreachable"],
};

/** Every exact fact of two products whose margins are −1, 0 or 1 cent, with F and T in {0, 1}. */
function* everyFact() {
  const signs = [-1n, 0n, 1n];
  for (const first of signs)
    for (const second of signs)
      for (const fixedCosts of [0n, 1n])
        for (const targetProfit of [null, 0n, 1n]) {
          const margins = [first, second];
          yield {
            margins,
            compositeMargin: first + second,
            compositePrice: 2n,
            fixedCosts,
            targetProfit,
          };
        }
}

describe("MA-22 claim gate", () => {
  it("reaches every reachable combination and no other", () => {
    const seen = new Set<string>();
    for (const fact of everyFact()) {
      const claims = salesMixClaims(fact);
      expect(reachable[claims.breakEven]).toContain(claims.target);
      if (fact.compositeMargin <= 0n) {
        expect(claims.ratio).toBe("notApplicable");
        expect(claims.margins).not.toBe("allPositive");
      }
      seen.add(`${claims.breakEven} ${claims.target}`);
    }
    const all = Object.entries(reachable).flatMap(([breakEven, targets]) =>
      targets.map((target) => `${breakEven} ${target}`),
    );
    expect([...seen].sort()).toEqual(all.sort());
  });
});

type Name = keyof typeof contrasts | "sample";
const scenario = (name: Name) => (name === "sample" ? ma22 : contrasts[name]);
function textOf(name: Name, language: "zh" | "en") {
  const { inputs, expected } = scenario(name);
  const figures = salesMixClaimFigures({ input: inputs, result: expected }, (amount) => amount);
  return salesMixClaimText(language, expected.claims, figures);
}

describe("MA-22 claim words", () => {
  it("1: break-even names the mix, Q and the revenue; the target Q_T and its revenue", () => {
    expect(textOf("sample", "zh")).toEqual({
      margins: "",
      ratio: "",
      breakEven:
        "按 2 : 3 : 5 的销售组合，卖出 600.00 个组合单位、销售额 414000.00 时保本；组合改变，保本点随之改变。",
      target: "实现目标利润 49000.00 需卖出 800.00 个组合单位，销售额 552000.00。",
    });
    expect(textOf("sample", "en").breakEven).toContain("With the sales mix 2 : 3 : 5");
  });

  // Each W ≤ 0 value: a phrase it says and the phrases it must not (zh, then en).
  it.each([
    ["flatLoss", "卖多少都亏损固定成本 147000.00", ["越卖越亏", "保本点为负", "无穷大"]],
    ["growingLoss", "卖得越多亏得越多", ["保本点为负", "无穷大"]],
    ["everyVolume", "任何销量都保本", ["越卖越亏", "保本量为 0"]],
    ["onlyAtZero", "只有不卖时保本", ["没有保本点", "任何销量都保本"]],
  ] as const)("%s says what it should, in both languages", (name, says, never) => {
    const zh = textOf(name, "zh");
    expect(zh.breakEven).toContain(says);
    for (const phrase of never) expect(zh.breakEven).not.toContain(phrase);
    expect(textOf(name, "en").breakEven).not.toMatch(/negative break-even|infinit/iu);
  });

  it("unreachable quotes −F and T and no target volume; equalsBreakEven none", () => {
    expect(textOf("growingLoss", "zh").target).toBe(
      "按这个组合利润最高为 -147000.00，达不到目标利润 49000.00，无法实现。",
    );
    expect(textOf("everyVolume", "en").target).toContain("profit is at most 0.00");
    expect(textOf("everyVolumeZeroTarget", "zh").target).toBe(
      "目标利润为 0，与保本条件相同，见上文保本说明。",
    );
    expect(textOf("notEntered", "zh").target).toBe("");
  });

  it("margin claims name every product, ratio roundsToZero says it is positive", () => {
    expect(textOf("zeroMargin", "zh").margins).toContain("产品 3 的单位边际贡献为 0");
    expect(textOf("negativeMargin", "en").margins).toMatch(/^Product 3 has a negative/u);
    expect(textOf("widestLoss", "en").margins).toMatch(/^Products 1, 2, 3, 4, 5 and 6 have/u);
    expect(textOf("widest", "zh").ratio).toBe("加权边际贡献率为正但不足 0.005%，显示为 0.00%。");
    expect(textOf("negativeMargin", "zh").margins).not.toContain("停产");
  });
});
