// FAMA-86 (D1331 ⑤, D1253 ②) AC 1 and 3: FA-42's claims — a fixed witness for each of the nine
// combinations of initial difference and disposal result, the gate's boundary at zero, and the
// Claim 渲染清单 row by row in Chinese and English, amounts grouped and a negative with U+2212.
import {
  calculateEquityMethodTransition as calculate,
  type EquityMethodTransitionInput,
  equityMethodTransitionClaimFigures,
  equityMethodTransitionClaimText,
  equityMethodTransitionFieldText,
} from "@erp/core/application";
import { equityMethodTransitionClaims } from "@erp/core/contracts/equity-method-transition-claims";
import {
  fa42Contrasts as contrasts,
  fa42EquityMethodTransition as fa42,
  withFa42,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

/** "-1000000000.00" → "−1,000,000,000.00", as the page groups digits and writes a minus. */
const grouped = (value: string) =>
  value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",").replace(/^-/u, "\u2212");

function figuresOf(input: EquityMethodTransitionInput) {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** The two claim sentences for a valid input, amounts grouped as the page shows them. */
function claimText(language: "zh" | "en", input: EquityMethodTransitionInput) {
  const result = figuresOf(input);
  const source = {
    ...result,
    disposalProceeds: equityMethodTransitionFieldText(input.disposalProceeds),
  };
  return equityMethodTransitionClaimText(
    language,
    result.claims,
    equityMethodTransitionClaimFigures(source, grouped),
  );
}
describe("FA-42 claims (D1331 ⑤)", () => {
  it("fixed witnesses cover all nine combinations: the sample and a–h", () => {
    const witnesses = [
      fa42,
      contrasts.noDisposalGain,
      contrasts.disposalLoss,
      contrasts.noDifference,
      contrasts.noDifferenceNoGain,
      contrasts.noDifferenceLoss,
      contrasts.bargain,
      contrasts.bargainNoGain,
      contrasts.bargainLoss,
    ];
    const seen = witnesses.map(({ inputs }) => {
      const { initialDifference, disposal } = figuresOf(inputs).claims;
      return `${initialDifference}/${disposal}`;
    });
    expect(seen).toEqual(
      ["goodwill", "none", "bargain"].flatMap((d) =>
        ["gain", "none", "loss"].map((g) => `${d}/${g}`),
      ),
    );
  });

  it("the boundary: above zero goodwill or gain, below bargain or loss, at zero none", () => {
    expect([-1n, 0n, 1n].map((value) => equityMethodTransitionClaims(value, value))).toEqual([
      { initialDifference: "bargain", disposal: "loss" },
      { initialDifference: "none", disposal: "none" },
      { initialDifference: "goodwill", disposal: "gain" },
    ]);
  });
});

describe("FA-42 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: EquityMethodTransitionInput) => [
    claimText("zh", input),
    claimText("en", input),
  ];
  const share = "按剩余比例享有的取得日可辨认净资产公允价值份额";

  it.each([
    [
      "goodwill / gain (sample)",
      fa42.inputs,
      [
        `剩余投资成本 4,000,000.00 高于${share} 3,600,000.00，差额 400,000.00 为商誉，不调整投资成本。`,
        "处置价款 2,600,000.00 高于处置部分的账面价值 2,000,000.00，处置收益 600,000.00；本年投资收益合计 800,000.00。",
      ],
      [
        "Remaining cost 4,000,000.00 is above its 3,600,000.00 share of fair net assets: 400,000.00 goodwill, no adjustment.",
        "Proceeds 2,600,000.00 exceed the 2,000,000.00 carrying amount sold: a 600,000.00 gain; investment income 800,000.00.",
      ],
    ],
    [
      "bargain, the difference without its sign (b)",
      contrasts.bargain.inputs,
      [
        `剩余投资成本 4,000,000.00 低于${share} 4,400,000.00，差额 400,000.00 调增投资成本并计入留存收益。`,
        "处置价款 2,600,000.00 高于处置部分的账面价值 2,000,000.00，处置收益 600,000.00；本年投资收益合计 800,000.00。",
      ],
      [
        "Remaining cost 4,000,000.00 is below its 4,400,000.00 share of fair net assets: 400,000.00 added to cost and retained earnings.",
        "Proceeds 2,600,000.00 exceed the 2,000,000.00 carrying amount sold: a 600,000.00 gain; investment income 800,000.00.",
      ],
    ],
    [
      "a loss without its sign (d)",
      contrasts.disposalLoss.inputs,
      [
        `剩余投资成本 4,000,000.00 高于${share} 3,600,000.00，差额 400,000.00 为商誉，不调整投资成本。`,
        "处置价款 1,800,000.00 低于处置部分的账面价值 2,000,000.00，处置损失 200,000.00；本年投资收益合计 0.00。",
      ],
      [
        "Remaining cost 4,000,000.00 is above its 3,600,000.00 share of fair net assets: 400,000.00 goodwill, no adjustment.",
        "Proceeds 1,800,000.00 are below the 2,000,000.00 carrying amount sold: a 200,000.00 loss; investment income 0.00.",
      ],
    ],
    [
      "none / none (e)",
      contrasts.noDifferenceNoGain.inputs,
      [
        `剩余投资成本 4,000,000.00 等于${share}，不调整投资成本。`,
        "处置价款 2,000,000.00 等于处置部分的账面价值，没有处置损益；本年投资收益合计 200,000.00。",
      ],
      [
        "Remaining cost 4,000,000.00 equals its share of fair net assets: no adjustment.",
        "Proceeds 2,000,000.00 equal the carrying amount sold: no gain or loss; investment income 200,000.00.",
      ],
    ],
    [
      "negative investment income keeps its sign, U+2212 (k2)",
      contrasts.negativeHalfCent.inputs,
      [
        `剩余投资成本 2,500,000.00 高于${share} 2,250,000.00，差额 250,000.00 为商誉，不调整投资成本。`,
        "处置价款 2,600,000.00 低于处置部分的账面价值 3,500,000.00，处置损失 900,000.00；本年投资收益合计 \u2212900,000.01。",
      ],
      [
        "Remaining cost 2,500,000.00 is above its 2,250,000.00 share of fair net assets: 250,000.00 goodwill, no adjustment.",
        "Proceeds 2,600,000.00 are below the 3,500,000.00 carrying amount sold: a 900,000.00 loss; investment income \u2212900,000.01.",
      ],
    ],
  ])("%s", (_, input, zh, en) => {
    expect(both(input)).toEqual([zh, en]);
  });

  it("the inputs are read normalised", () => {
    const typed = withFa42({ disposalProceeds: " 02600000.0 ", originalCost: "6000000" });
    expect(claimText("zh", typed)).toEqual(claimText("zh", fa42.inputs));
  });
});
