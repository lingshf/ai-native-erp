// FAMA-97 (D1362) AC 5: MA-45's sentences word for word as the task book's Claim 渲染清单 and the
// PO's recompute script, chosen only by the claims, with every quoted figure grouped as the page
// and the demo answer group it. The facts and method sentences lead; the claim sentences and the
// closing sentence follow.
import {
  type ClaimLanguage,
  type UnequalLifeProjectsInput,
  unequalLifeProjectsClaimFigures,
  unequalLifeProjectsClaimText,
  unequalLifeProjectsCloseText,
  unequalLifeProjectsFactsText,
  unequalLifeProjectsMethodText,
  unequalLifeProjectsTeaching,
} from "@erp/core/contracts/unequal-life-projects";
import { describe, expect, it } from "vitest";
import { contrast, figuresOf, grouped, sample } from "../support/unequal-life-projects.ts";

function sentences(language: ClaimLanguage, input: UnequalLifeProjectsInput) {
  const result = figuresOf(input);
  const figures = unequalLifeProjectsClaimFigures(result, input, grouped);
  return [
    unequalLifeProjectsFactsText(language, figures),
    unequalLifeProjectsMethodText(language, figures),
    ...unequalLifeProjectsClaimText(language, result.claims, figures),
    unequalLifeProjectsCloseText(language, figures),
  ];
}
const claimsOf = (language: ClaimLanguage, input: UnequalLifeProjectsInput) =>
  sentences(language, input).slice(2, 4);

const zhChoice = {
  sampleA: "项目 A 的等额年金 4,788.52 高于项目 B 的 3,262.82：选择项目 A。",
  neither: "两个项目的净现值都小于零：两个都不可取。",
};
const zhNaive = {
  agrees: "直接比较净现值得出的排序与等额年金相同。",
  misleads: "直接比较净现值会得出不同的排序：寿命期不同，净现值不能直接比较。",
};
const enNaive = {
  agrees: "Comparing net present values directly gives the same ranking.",
  misleads:
    "Comparing net present values directly gives a different ranking: with unequal lives they are not comparable.",
};

describe("MA-45 sentences on the sample (projectA × misleads)", () => {
  it("in Chinese", () => {
    expect(sentences("zh", sample)).toEqual([
      "资本成本 10.00%；项目 A 原始投资 100,000.00，每年现金净流量 45,000.00，寿命 3 年；项目 B 原始投资 160,000.00，每年现金净流量 40,000.00，寿命 6 年。",
      "年金现值系数分别为 2.4869 与 4.3553，净现值分别为 11,908.34 与 14,210.43，等额年金分别为 4,788.52 与 3,262.82。",
      zhChoice.sampleA,
      zhNaive.misleads,
      "按共同年限 6 年重复投资（A 2 次，B 1 次），净现值分别为 20,855.25 与 14,210.43，排序与等额年金相同。",
    ]);
  });

  it("in English", () => {
    expect(sentences("en", sample)).toEqual([
      "Cost of capital 10.00%; project A: investment 100,000.00, 45,000.00 a year for 3 years; project B: investment 160,000.00, 40,000.00 a year for 6 years.",
      "Annuity factors 2.4869 and 4.3553; net present values 11,908.34 and 14,210.43; equivalent annuities 4,788.52 and 3,262.82.",
      "Project A's equivalent annuity 4,788.52 is higher than B's 3,262.82: choose project A.",
      enNaive.misleads,
      "Repeated over a common 6 years (A × 2, B × 1), the net present values are 20,855.25 and 14,210.43, ranked as the annuities are.",
    ]);
  });
});

describe("MA-45 claim sentences per value", () => {
  it.each([
    ["a", "项目 A 的等额年金 4,788.52 高于项目 B 的 966.75：选择项目 A。", "agrees"],
    ["b", "项目 B 的等额年金 7,854.97 高于项目 A 的 4,788.52：选择项目 B。", "agrees"],
    ["c", "项目 B 的等额年金 4,788.52 高于项目 A 的 3,262.82：选择项目 B。", "misleads"],
    ["d", "两个项目的等额年金相等，都是 0.00：按等额年金无法区分。", "agrees"],
    ["e", "两个项目的等额年金相等，都是 10,000.00：按等额年金无法区分。", "misleads"],
    ["f", zhChoice.neither, "agrees"],
    ["g", zhChoice.neither, "misleads"],
  ] as const)("%s in Chinese", (name, choice, naive) => {
    expect(claimsOf("zh", contrast(name))).toEqual([choice, zhNaive[naive]]);
  });

  it.each([
    ["a", "Project A's equivalent annuity 4,788.52 is higher than B's 966.75: choose project A."],
    ["b", "Project B's equivalent annuity 7,854.97 is higher than A's 4,788.52: choose project B."],
    ["e", "Both equivalent annuities are 10,000.00: the method cannot tell them apart."],
    ["g", "Both net present values are below zero: neither project is acceptable."],
  ] as const)("%s in English", (name, choice) => {
    const naive = name === "a" || name === "b" ? enNaive.agrees : enNaive.misleads;
    expect(claimsOf("en", contrast(name))).toEqual([choice, naive]);
  });

  it("e: a life of 1 is \"1 year\", a life of 2 \"2 years\"", () => {
    expect(sentences("en", contrast("e"))[0]).toBe(
      "Cost of capital 10.00%; project A: investment 100,000.00, 120,000.00 a year for 1 year; project B: investment 210,000.00, 131,000.00 a year for 2 years.",
    );
  });

  it("g: negative figures keep their ASCII minus, grouped", () => {
    expect(sentences("en", contrast("g"))[1]).toBe(
      "Annuity factors 2.4869 and 4.3553; net present values -3,091.66 and -4,789.57; equivalent annuities -1,243.20 and -1,099.72.",
    );
    expect(sentences("zh", contrast("g"))[4]).toBe(
      "按共同年限 6 年重复投资（A 2 次，B 1 次），净现值分别为 -5,414.47 与 -4,789.57，排序与等额年金相同。",
    );
  });

  it("i: A's annuity shown as 0.00 still loses to B's on exact values", () => {
    expect(claimsOf("en", contrast("i"))[0]).toBe(
      "Project B's equivalent annuity 3,262.82 is higher than A's 0.00: choose project B.",
    );
  });

  it("w″: the widest inputs and figures are grouped", () => {
    expect(sentences("en", contrast("w2"))[0]).toBe(
      "Cost of capital 1.00%; project A: investment 0.01, 9,999,999.99 a year for 11 years; project B: investment 9,999,999.99, 0.01 a year for 1 year.",
    );
    expect(sentences("en", contrast("w2"))[4]).toBe(
      "Repeated over a common 11 years (A × 1, B × 11), the net present values are 103,676,282.37 and -104,713,045.10, ranked as the annuities are.",
    );
  });
});

describe("MA-45 teaching paragraph", () => {
  it("has the same three sentences in both languages", () => {
    expect(unequalLifeProjectsTeaching("zh")).toEqual([
      "互斥项目寿命期相同时，直接比较净现值。",
      "寿命期不同时，可以用共同年限法：把项目重复投资到相同的年限，再比较净现值；也可以用等额年金法：净现值除以年金现值系数，比较每年相当的金额。",
      "两种方法的排序相同，都假设项目可以按原样重复投资。",
    ]);
    expect(unequalLifeProjectsTeaching("en")).toEqual([
      "When mutually exclusive projects have equal lives, compare net present values directly.",
      "With unequal lives, either repeat each project over a common period and compare net present values, or divide each net present value by its annuity factor and compare the equivalent annuities.",
      "Both rank the projects the same way and assume each can be repeated unchanged.",
    ]);
  });
});
