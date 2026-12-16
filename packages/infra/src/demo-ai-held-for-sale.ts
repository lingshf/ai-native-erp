import {
  type HeldForSaleContext,
  type HeldForSaleContextResult,
  heldForSaleClaimFigures,
  heldForSaleClaimText,
  heldForSalePrinciple,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<HeldForSaleContext, "input" | "result">;
type Input = Context["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo template, not a real analysis.",
};

/** A decimal string with its whole part grouped by thousands. */
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
/** The typed amount (field rules passed: at most two places, never negative) grouped to the cent. */
function amountOf(text: string): string {
  const [whole = "0", part = ""] = text.trim().replace(/^-/u, "").split(".");
  return grouped(`${BigInt(whole)}.${part.padEnd(2, "0")}`);
}

type Figures = Record<keyof Input, string>;
type Shown = Record<Exclude<keyof HeldForSaleContextResult, "claims">, string>;

interface Words {
  readonly facts: (i: Figures, r: Shown) => string;
  readonly classified: (r: Shown) => string;
  readonly closing: (r: Shown) => string;
  readonly allowance: (r: Shown) => string;
  readonly separator: string;
}

/** The answer's steps 1–4 around the two claims (D1256 回答顺序); each amount appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i, r) =>
      `原值 ${i.cost}，累计折旧 ${i.accumulatedDepreciation}，划分前已计提的减值 ${i.priorImpairment}，账面价值 ${r.bookValue}；划分时公允价值 ${i.classificationFairValue}，出售费用 ${i.classificationCostsToSell}，净额 ${r.classificationNet}；资产负债表日公允价值 ${i.closingFairValue}，出售费用 ${i.closingCostsToSell}，净额 ${r.closingNet}。`,
    classified: (r) => `划分后账面价值 ${r.carryingAmountAfterClassification}。`,
    closing: (r) => `期末账面价值 ${r.closingCarryingAmount}。`,
    allowance: (r) => `持有待售资产减值准备期末余额 ${r.impairmentAllowance}。`,
    separator: "",
  },
  en: {
    facts: (i, r) =>
      `Cost ${i.cost}, accumulated depreciation ${i.accumulatedDepreciation}, earlier impairment ${i.priorImpairment}: book value ${r.bookValue}. At classification fair value ${i.classificationFairValue} less costs to sell ${i.classificationCostsToSell} is ${r.classificationNet}; at the reporting date ${i.closingFairValue} less ${i.closingCostsToSell} is ${r.closingNet}.`,
    classified: (r) =>
      `Carrying amount after classification: ${r.carryingAmountAfterClassification}.`,
    closing: (r) => `Closing carrying amount: ${r.closingCarryingAmount}.`,
    allowance: (r) => `The allowance's closing balance is ${r.impairmentAllowance}.`,
    separator: " ",
  },
};

// Step 5: the fixed principle's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${heldForSalePrinciple("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${heldForSalePrinciple("en").join(" ")} Nothing is posted.`,
};

function groupedFigures<T extends object>(figures: T, format: (value: string) => string) {
  const entries = Object.entries(figures).filter(([key]) => key !== "claims");
  return Object.fromEntries(entries.map(([key, value]) => [key, format(String(value))]));
}

/** The answer in order: the facts, each claim with its carrying amount, the allowance. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const say = words[language];
  const typed = groupedFigures(input, amountOf) as Figures;
  const shown = groupedFigures(result, grouped) as Shown;
  const claims = heldForSaleClaimText(language, result.claims, heldForSaleClaimFigures(shown));
  return [
    say.facts(typed, shown),
    claims.classification + say.separator + say.classified(shown),
    claims.remeasurement + say.separator + say.closing(shown),
    say.allowance(shown),
  ].join(say.separator);
}

/**
 * FAMA-64 (D1256): the demo interpretation of FA-33, quoting only the context's own figures.
 * The claims are the sentences held-for-sale-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoHeldForSale(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
