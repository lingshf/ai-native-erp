import type { CapitalStructureFigures } from "./capital-structure-calc.ts";
import type {
  CapitalStructureBest,
  CapitalStructureClaims,
  CapitalStructureLeverage,
  CapitalStructurePlan,
} from "./capital-structure-claims.ts";
import {
  type CapitalStructureInput,
  capitalStructureFieldText,
} from "./capital-structure-fields.ts";
import { groupedDecimal } from "./grouped-decimal.ts";

// FAMA-99 (D1365, S63 rule 31, D1253 ②): the facts, method, claim and closing sentences and the
// teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama99.py: FACTS, METHOD, BEST_TEXT, TIE_TEXT, LEVERAGE_TEXT, CLOSE, TEACH) counts
// them. The page, the demo answer and the Copilot instruction take their sentences from here,
// chosen only by `result.claims`; a tie names the tied plans, which the caller recomputes from
// the input (they are not in the result). Every quoted figure is grouped by `format`.

export type ClaimLanguage = "zh" | "en";
/** The shown results the sentences quote. */
export type CapitalStructureClaimSource = Pick<
  CapitalStructureFigures,
  "plan1" | "plan2" | "plan3" | "afterTaxEbit" | "leverageGain"
>;
const figureKeys = [
  "ebit",
  "taxRate",
  "riskFree",
  "marketReturn",
  "debt1",
  "debt2",
  "debt3",
  "value1",
  "value2",
  "value3",
  "cost1",
  "cost2",
  "cost3",
  "afterTaxEbit",
  "leverageGain",
] as const;
/** The quoted inputs and results, formatted for the language. */
export type CapitalStructureClaimFigures = Readonly<
  Record<(typeof figureKeys)[number], string>
>;
type Say = (figures: CapitalStructureClaimFigures) => string;
type Plan = Exclude<CapitalStructureBest, "tie">;
interface Language {
  readonly facts: Say;
  readonly method: Say;
  readonly best: (plan: Plan) => string;
  readonly tie: (plans: readonly CapitalStructurePlan[]) => string;
  readonly leverage: Record<CapitalStructureLeverage, Say>;
  readonly close: Say;
  readonly teaching: readonly string[];
}

const zhNumber = { plan1: "一", plan2: "二", plan3: "三" } as const;
const enNumber = { plan1: "1", plan2: "2", plan3: "3" } as const;

/** "a 与 b" or "a、b 与 c", and "x and y" or "x, y and z". */
const listed = (parts: readonly string[], comma: string, and: string) =>
  `${parts.slice(0, -1).join(comma)}${and}${parts.at(-1)}`;

const zh: Language = {
  facts: (f) =>
    `息税前利润 ${f.ebit}，所得税税率 ${f.taxRate}%，无风险报酬率 ${f.riskFree}%，市场平均报酬率 ${f.marketReturn}%；三个方案的债务分别为 ${f.debt1}、${f.debt2} 与 ${f.debt3}。`,
  method: (f) =>
    `企业价值分别为 ${f.value1}、${f.value2} 与 ${f.value3}，加权平均资本成本分别为 ${f.cost1}%、${f.cost2}% 与 ${f.cost3}%。`,
  best: (plan) => {
    const k = zhNumber[plan];
    return `方案${k}的企业价值最高、加权平均资本成本最低：两种方法都选方案${k}。`;
  },
  tie: (plans) => {
    const names = listed(
      plans.map((plan) => `方案${zhNumber[plan]}`),
      "、",
      "与",
    );
    return `${names}的企业价值相等、加权平均资本成本也相等：两种方法都无法区分。`;
  },
  leverage: {
    adds: (f) =>
      `最高的企业价值比债务最少的方案高出 ${f.leverageGain}：这组数字下，举债提高了企业价值。`,
    none: () => "没有方案的企业价值高于债务最少的方案：这组数字下，增加债务没有提高企业价值。",
  },
  close: (f) =>
    `每个方案的加权平均资本成本都等于税后息税前利润 ${f.afterTaxEbit} 除以企业价值，所以两种方法结论相同。`,
  teaching: [
    "企业价值比较法：息税前利润永续不变、利润全部分配时，股权价值等于净利润除以股权资本成本，加上债务得企业价值，最高者最佳。",
    "资本成本比较法：加权平均资本成本最低者最佳；按市场价值加权时两法结论相同。",
    "多借债可多得利息抵税，但会推高股权与债务的资本成本。",
  ],
};

const en: Language = {
  facts: (f) =>
    `EBIT ${f.ebit}, tax rate ${f.taxRate}%, risk-free rate ${f.riskFree}%, market return ${f.marketReturn}%; debt ${f.debt1}, ${f.debt2} and ${f.debt3} in plans 1 to 3.`,
  method: (f) =>
    `Enterprise values are ${f.value1}, ${f.value2} and ${f.value3}; weighted average costs of capital are ${f.cost1}%, ${f.cost2}% and ${f.cost3}%.`,
  best: (plan) => {
    const k = enNumber[plan];
    return `Plan ${k} has the highest enterprise value and the lowest weighted average cost of capital: both methods choose plan ${k}.`;
  },
  tie: (plans) => {
    const names = `Plans ${listed(
      plans.map((plan) => enNumber[plan]),
      ", ",
      " and ",
    )}`;
    return `${names} tie on enterprise value and on weighted average cost of capital: neither method can tell them apart.`;
  },
  leverage: {
    adds: (f) =>
      `The highest value exceeds the least-debt plan's by ${f.leverageGain}: here, borrowing adds value.`,
    none: () => "No plan's value exceeds the least-debt plan's: here, more debt adds no value.",
  },
  close: (f) =>
    `Each weighted average cost of capital is the after-tax EBIT, ${f.afterTaxEbit}, over enterprise value, so the methods agree.`,
  teaching: [
    "Enterprise value method: with EBIT constant and all earnings paid out, equity is net income over the cost of equity; plus debt, that is enterprise value, and the highest is best.",
    "Cost of capital method: the lowest weighted average cost is best; at market weights both agree.",
    "Debt adds a tax shield but raises the costs of equity and debt.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const capitalStructureTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The figures the sentences quote: inputs as canonical text and the shown results, grouped. */
export function capitalStructureClaimFigures(
  result: CapitalStructureClaimSource,
  input: CapitalStructureInput,
  format: (value: string) => string = groupedDecimal,
): CapitalStructureClaimFigures {
  const figures: CapitalStructureClaimFigures = {
    ebit: capitalStructureFieldText(input.ebit),
    taxRate: capitalStructureFieldText(input.taxRate),
    riskFree: capitalStructureFieldText(input.riskFree),
    marketReturn: capitalStructureFieldText(input.marketReturn),
    debt1: capitalStructureFieldText(input.debt1),
    debt2: capitalStructureFieldText(input.debt2),
    debt3: capitalStructureFieldText(input.debt3),
    value1: result.plan1.enterpriseValue,
    value2: result.plan2.enterpriseValue,
    value3: result.plan3.enterpriseValue,
    cost1: result.plan1.weightedAverageCost,
    cost2: result.plan2.weightedAverageCost,
    cost3: result.plan3.weightedAverageCost,
    afterTaxEbit: result.afterTaxEbit,
    leverageGain: result.leverageGain,
  };
  const entries = figureKeys.map((key) => [key, format(figures[key])]);
  return Object.fromEntries(entries) as CapitalStructureClaimFigures;
}

/** The facts sentence: the company and market inputs and each plan's debt. */
export const capitalStructureFactsText = (
  language: ClaimLanguage,
  figures: CapitalStructureClaimFigures,
) => words[language].facts(figures);

/** The method sentence: each plan's enterprise value and weighted average cost of capital. */
export const capitalStructureMethodText = (
  language: ClaimLanguage,
  figures: CapitalStructureClaimFigures,
) => words[language].method(figures);

/** The closing sentence: the after-tax EBIT that ties the two methods together. */
export const capitalStructureCloseText = (
  language: ClaimLanguage,
  figures: CapitalStructureClaimFigures,
) => words[language].close(figures);

/**
 * The best and leverage claims, as the page lists them. `bestPlans` names a tie: the plans sharing
 * the exactly highest enterprise value (capitalStructureBestPlans); it is unused otherwise.
 */
export function capitalStructureClaimText(
  language: ClaimLanguage,
  claims: CapitalStructureClaims,
  figures: CapitalStructureClaimFigures,
  bestPlans: readonly CapitalStructurePlan[],
): readonly string[] {
  const table = words[language];
  const best = claims.best === "tie" ? table.tie(bestPlans) : table.best(claims.best);
  return [best, table.leverage[claims.leverage](figures)];
}
