import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";
import type { SalesMixInput } from "./sales-mix.ts";
import type { SalesMixFigures } from "./sales-mix-calc.ts";
import type { SalesMixClaims } from "./sales-mix-claims.ts";

// FAMA-53 (D1174 ③, S63 rule 31): the words for each claim value, in Chinese and English. The
// page's notes, the demo answer and the Copilot instruction all take their sentences from here,
// chosen only by `result.claims`, so the three surfaces cannot say different things. A margin
// claim names every product it applies to; `allPositive`, a shown ratio and no target say nothing.

export type ClaimLanguage = "zh" | "en";
/** The figures a claim may quote, already formatted for the language; "" where there is none. */
export interface ClaimFigures {
  /** The mix, as "2 : 3 : 5". */
  readonly mix: string;
  readonly compositeMargin: string;
  readonly fixedCosts: string;
  readonly breakEvenComposite: string;
  readonly breakEvenRevenue: string;
  readonly targetProfit: string;
  readonly targetComposite: string;
  readonly targetRevenue: string;
  /** −F, the most profit when W ≤ 0. */
  readonly maxProfit: string;
}
type Words = (figures: ClaimFigures) => string;
type ProductWords = (products: readonly number[]) => string;
interface Language {
  readonly breakEven: Record<SalesMixClaims["breakEven"], Words>;
  readonly margins: Record<SalesMixClaims["margins"], ProductWords | null>;
  readonly ratio: Record<SalesMixClaims["ratio"], string>;
  readonly target: Record<SalesMixClaims["target"], Words | null>;
}
const say = (text: string) => () => text;
const noBreakEven = "按这个组合没有保本点；应调整价格、成本或组合。";
const noBreakEvenEn = "this mix has no break-even point, so adjust prices, costs or the mix.";

/** "产品 1、3" */
const zhProducts = (products: readonly number[]) => `产品 ${products.join("、")}`;
/** "Product 1", "Products 1 and 3", "Products 1, 3 and 5" */
function enProducts(products: readonly number[]) {
  if (products.length === 1) return `Product ${products[0]}`;
  return `Products ${products.slice(0, -1).join(", ")} and ${products.at(-1)}`;
}
const enHave = (products: readonly number[]) => (products.length === 1 ? "has" : "have");

const zh: Language = {
  breakEven: {
    positive: ({ mix, breakEvenComposite, breakEvenRevenue }) =>
      `按 ${mix} 的销售组合，卖出 ${breakEvenComposite} 个组合单位、销售额 ${breakEvenRevenue} 时保本；组合改变，保本点随之改变。`,
    zeroFixed: say("固定成本为 0，组合单位边际贡献为正，卖出即有利润，保本量为 0。"),
    flatLoss: ({ fixedCosts }) =>
      `组合单位边际贡献为 0，卖多少都亏损固定成本 ${fixedCosts}，${noBreakEven}`,
    growingLoss: ({ compositeMargin, fixedCosts }) =>
      `组合单位边际贡献为 ${compositeMargin}，小于 0：不卖时亏损固定成本 ${fixedCosts}，卖得越多亏得越多，${noBreakEven}`,
    everyVolume: say(
      "组合单位边际贡献与固定成本都为 0，卖多少利润都为 0，任何销量都保本，没有唯一的保本点。",
    ),
    onlyAtZero: ({ compositeMargin }) =>
      `固定成本为 0，组合单位边际贡献为 ${compositeMargin}，小于 0：只有不卖时保本，卖出任何数量都亏损。`,
  },
  margins: {
    allPositive: null,
    someZero: (products) =>
      `${zhProducts(products)} 的单位边际贡献为 0，不贡献利润，但按组合仍要卖出。`,
    someNegative: (products) =>
      `${zhProducts(products)} 的单位边际贡献为负，每卖一件都减少利润，拉低了加权边际贡献。`,
  },
  ratio: {
    shown: "",
    roundsToZero: "加权边际贡献率为正但不足 0.005%，显示为 0.00%。",
    notApplicable: "",
  },
  target: {
    notEntered: null,
    entered: ({ targetProfit, targetComposite, targetRevenue }) =>
      `实现目标利润 ${targetProfit} 需卖出 ${targetComposite} 个组合单位，销售额 ${targetRevenue}。`,
    equalsBreakEven: say("目标利润为 0，与保本条件相同，见上文保本说明。"),
    unreachable: ({ maxProfit, targetProfit }) =>
      `按这个组合利润最高为 ${maxProfit}，达不到目标利润 ${targetProfit}，无法实现。`,
  },
};

const en: Language = {
  breakEven: {
    positive: ({ mix, breakEvenComposite, breakEvenRevenue }) =>
      `With the sales mix ${mix}, break-even is ${breakEvenComposite} mix units and revenue of ${breakEvenRevenue}; a different mix moves the break-even point.`,
    zeroFixed: say(
      "Fixed costs are 0 and the mix unit's contribution is positive, so any sale makes a profit and the break-even volume is 0.",
    ),
    flatLoss: ({ fixedCosts }) =>
      `The mix unit's contribution is 0, so the loss is the fixed costs of ${fixedCosts} at any volume; ${noBreakEvenEn}`,
    growingLoss: ({ compositeMargin, fixedCosts }) =>
      `The mix unit's contribution is ${compositeMargin}, below 0: selling nothing loses the fixed costs of ${fixedCosts} and the more is sold the bigger the loss; ${noBreakEvenEn}`,
    everyVolume: say(
      "The mix unit's contribution and the fixed costs are both 0, so profit is 0 at any volume: every volume breaks even and there is no single break-even point.",
    ),
    onlyAtZero: ({ compositeMargin }) =>
      `Fixed costs are 0 and the mix unit's contribution is ${compositeMargin}, below 0: only selling nothing breaks even, and any sale makes a loss.`,
  },
  margins: {
    allPositive: null,
    someZero: (products) =>
      `${enProducts(products)} ${enHave(products)} a unit contribution of 0: no profit, but still sold in the mix.`,
    someNegative: (products) =>
      `${enProducts(products)} ${enHave(products)} a negative unit contribution: each unit sold reduces profit and lowers the weighted contribution.`,
  },
  ratio: {
    shown: "",
    roundsToZero:
      "The weighted contribution margin ratio is positive but under 0.005%, so it shows as 0.00%.",
    notApplicable: "",
  },
  target: {
    notEntered: null,
    entered: ({ targetProfit, targetComposite, targetRevenue }) =>
      `A target profit of ${targetProfit} needs ${targetComposite} mix units and revenue of ${targetRevenue}.`,
    equalsBreakEven: say(
      "The target profit is 0, the same condition as break-even; see the break-even note above.",
    ),
    unreachable: ({ maxProfit, targetProfit }) =>
      `With this mix profit is at most ${maxProfit}, short of the target profit of ${targetProfit}, so the target cannot be reached.`,
  },
};

const words = { zh, en } as const;

/** What `salesMixClaimFigures` reads: the input's products, F and T and the result's figures. */
interface FigureSources {
  readonly input: SalesMixInput;
  readonly result: Pick<SalesMixFigures, "compositeMargin" | "breakEven" | "target">;
}

/**
 * The claim figures of one result, each amount passed through `money` (the page groups thousands;
 * the demo answer and the instruction keep plain decimals). F and T are the normalized input.
 */
export function salesMixClaimFigures(
  { input, result }: FigureSources,
  money: (amount: string) => string,
): ClaimFigures {
  const fixedCosts = hundredths(input.fixedCosts);
  const normalized = (cents: bigint) => money(fixed(cents, 2));
  const optional = (amount?: string) => (amount === undefined ? "" : money(amount));
  return {
    mix: input.products.map((product) => String(BigInt(product.mix))).join(" : "),
    compositeMargin: money(result.compositeMargin),
    fixedCosts: normalized(fixedCosts),
    breakEvenComposite: optional(result.breakEven?.composite),
    breakEvenRevenue: optional(result.breakEven?.revenue),
    targetProfit: input.targetProfit === null ? "" : normalized(hundredths(input.targetProfit)),
    targetComposite: optional(result.target?.composite),
    targetRevenue: optional(result.target?.revenue),
    maxProfit: normalized(-fixedCosts),
  };
}

/** The products a margin claim names: the negative ones, else the zero ones. */
const namedProducts = (claims: SalesMixClaims) =>
  claims.margins === "someNegative" ? claims.negativeMarginProducts : claims.zeroMarginProducts;

/** Each claim's sentence in the answer's order; an empty string where nothing is said. */
export function salesMixClaimText(
  language: ClaimLanguage,
  claims: SalesMixClaims,
  figures: ClaimFigures,
) {
  const table = words[language];
  return {
    margins: table.margins[claims.margins]?.(namedProducts(claims)) ?? "",
    ratio: table.ratio[claims.ratio],
    breakEven: table.breakEven[claims.breakEven](figures),
    target: table.target[claims.target]?.(figures) ?? "",
  };
}
