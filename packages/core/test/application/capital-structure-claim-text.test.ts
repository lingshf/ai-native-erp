// FAMA-99 (D1365) AC 5: MA-46's sentences word for word as the task book's Claim 渲染清单 and the
// PO's recompute script (recompute-fama99.py), chosen only by the claims, with every quoted figure
// grouped as the page and the demo answer group it; a tie names the plans sharing the exactly
// highest value. The facts and method sentences lead; the claim sentences and the closing follow.
import {
  type CapitalStructureClaims,
  type CapitalStructureInput,
  type CapitalStructurePlan,
  type ClaimLanguage,
  capitalStructureClaimFigures,
  capitalStructureClaimText,
  capitalStructureTeaching,
} from "@erp/core/contracts/capital-structure";
import { describe, expect, it } from "vitest";
import { contrast, figuresOf, sample, sentencesOf, variant } from "../support/capital-structure.ts";

const claimsOf = (language: ClaimLanguage, input: CapitalStructureInput) =>
  sentencesOf(language, input).slice(2, 4);

const zhBest = (k: string) =>
  `方案${k}的企业价值最高、加权平均资本成本最低：两种方法都选方案${k}。`;
const zhAdds = (gain: string) =>
  `最高的企业价值比债务最少的方案高出 ${gain}：这组数字下，举债提高了企业价值。`;
const zhNone =
  "没有方案的企业价值高于债务最少的方案：这组数字下，增加债务没有提高企业价值。";
const zhTie = (names: string) =>
  `${names}的企业价值相等、加权平均资本成本也相等：两种方法都无法区分。`;
const enBest = (k: string) =>
  `Plan ${k} has the highest enterprise value and the lowest weighted average cost of capital: both methods choose plan ${k}.`;
const enAdds = (gain: string) =>
  `The highest value exceeds the least-debt plan's by ${gain}: here, borrowing adds value.`;
const enNone = "No plan's value exceeds the least-debt plan's: here, more debt adds no value.";
const enTie = (names: string) =>
  `${names} tie on enterprise value and on weighted average cost of capital: neither method can tell them apart.`;

describe("MA-46 sentences on the sample (plan2 × adds)", () => {
  it("in Chinese", () => {
    expect(sentencesOf("zh", sample)).toEqual([
      "息税前利润 5,000,000.00，所得税税率 25.00%，无风险报酬率 6.00%，市场平均报酬率 10.00%；三个方案的债务分别为 0.00、10,000,000.00 与 20,000,000.00。",
      "企业价值分别为 34,722,222.22、38,125,000.00 与 37,045,454.55，加权平均资本成本分别为 10.80%、9.84% 与 10.12%。",
      "方案二的企业价值最高、加权平均资本成本最低：两种方法都选方案二。",
      "最高的企业价值比债务最少的方案高出 3,402,777.78：这组数字下，举债提高了企业价值。",
      "每个方案的加权平均资本成本都等于税后息税前利润 3,750,000.00 除以企业价值，所以两种方法结论相同。",
    ]);
  });

  it("in English", () => {
    expect(sentencesOf("en", sample)).toEqual([
      "EBIT 5,000,000.00, tax rate 25.00%, risk-free rate 6.00%, market return 10.00%; debt 0.00, 10,000,000.00 and 20,000,000.00 in plans 1 to 3.",
      "Enterprise values are 34,722,222.22, 38,125,000.00 and 37,045,454.55; weighted average costs of capital are 10.80%, 9.84% and 10.12%.",
      "Plan 2 has the highest enterprise value and the lowest weighted average cost of capital: both methods choose plan 2.",
      "The highest value exceeds the least-debt plan's by 3,402,777.78: here, borrowing adds value.",
      "Each weighted average cost of capital is the after-tax EBIT, 3,750,000.00, over enterprise value, so the methods agree.",
    ]);
  });

  it("quotes canonical inputs whatever their form: 05000000.00 and 25.0 as typed", () => {
    const same = variant({ ebit: " 05000000.00 ", taxRate: "25.0", debt2: "10000000.0" });
    expect(sentencesOf("zh", same)).toEqual(sentencesOf("zh", sample));
  });
});

describe("MA-46 claim sentences per value", () => {
  it.each([
    ["a", zhBest("一"), zhNone],
    ["b", zhBest("三"), zhAdds("4,027,777.78")],
    ["c", zhTie("方案二与方案三"), zhAdds("3,402,777.78")],
    ["d", zhTie("方案一与方案二"), zhNone],
    ["e", zhBest("一"), zhAdds("3,402,777.78")],
    ["f", zhBest("二"), zhNone],
    ["g", zhBest("三"), zhNone],
    ["h", zhBest("三"), zhAdds("3,402,777.78")],
    ["r", zhBest("三"), zhAdds("3,402,777.78")],
    ["k", zhBest("二"), zhAdds("138,888.89")],
  ] as const)("%s in Chinese", (name, best, leverage) => {
    expect(claimsOf("zh", contrast(name))).toEqual([best, leverage]);
  });

  it.each([
    ["a", enBest("1"), enNone],
    ["c", enTie("Plans 2 and 3"), enAdds("3,402,777.78")],
    ["d", enTie("Plans 1 and 2"), enNone],
    ["k", enBest("2"), enAdds("138,888.89")],
  ] as const)("%s in English", (name, best, leverage) => {
    expect(claimsOf("en", contrast(name))).toEqual([best, leverage]);
  });

  it.each([
    [["plan1", "plan2"], "方案一与方案二", "Plans 1 and 2"],
    [["plan1", "plan3"], "方案一与方案三", "Plans 1 and 3"],
    [["plan2", "plan3"], "方案二与方案三", "Plans 2 and 3"],
    [["plan1", "plan2", "plan3"], "方案一、方案二与方案三", "Plans 1, 2 and 3"],
  ] as const)("a tie of %j is named in both languages", (plans, zhNames, enNames) => {
    const claims: CapitalStructureClaims = { best: "tie", leverage: "none" };
    const figures = capitalStructureClaimFigures(figuresOf(sample), sample);
    const tied: readonly CapitalStructurePlan[] = plans;
    const say = (language: ClaimLanguage) =>
      capitalStructureClaimText(language, claims, figures, tied);
    expect(say("zh")).toEqual([zhTie(zhNames), zhNone]);
    expect(say("en")).toEqual([enTie(enNames), enNone]);
  });

  it("w: the widest inputs and figures are grouped", () => {
    const [facts, method] = sentencesOf("en", contrast("w"));
    expect(facts).toBe(
      "EBIT 999,999,999.99, tax rate 0.00%, risk-free rate 0.00%, market return 0.01%; debt 999,999,999.99, 0.00 and 999,999,999.99 in plans 1 to 3.",
    );
    expect(method).toBe(
      "Enterprise values are 1,000,000,999,989,999.99, 999,999,999,990,000.00 and 1,400,999,999,985.99; weighted average costs of capital are 0.00%, 0.00% and 0.07%.",
    );
  });

  it("w′: the tiniest figures keep two places, the costs above 100%", () => {
    const [facts, method] = sentencesOf("zh", contrast("wp"));
    expect(facts).toBe(
      "息税前利润 0.01，所得税税率 50.00%，无风险报酬率 20.00%，市场平均报酬率 40.00%；三个方案的债务分别为 0.00、0.00 与 0.01。",
    );
    expect(method).toBe(
      "企业价值分别为 0.00、0.02 与 0.01，加权平均资本成本分别为 120.00%、20.20% 与 38.71%。",
    );
  });
});

describe("MA-46 teaching paragraph", () => {
  it("has the same three sentences in both languages", () => {
    expect(capitalStructureTeaching("zh")).toEqual([
      "企业价值比较法：息税前利润永续不变、利润全部分配时，股权价值等于净利润除以股权资本成本，加上债务得企业价值，最高者最佳。",
      "资本成本比较法：加权平均资本成本最低者最佳；按市场价值加权时两法结论相同。",
      "多借债可多得利息抵税，但会推高股权与债务的资本成本。",
    ]);
    expect(capitalStructureTeaching("en")).toEqual([
      "Enterprise value method: with EBIT constant and all earnings paid out, equity is net income over the cost of equity; plus debt, that is enterprise value, and the highest is best.",
      "Cost of capital method: the lowest weighted average cost is best; at market weights both agree.",
      "Debt adds a tax shield but raises the costs of equity and debt.",
    ]);
  });
});
