import {
  type SalesMixContext,
  type SalesMixVolume,
  salesMixClaimFigures,
  salesMixClaimText,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<SalesMixContext, "input" | "result">;
interface Words {
  readonly margins: (margins: readonly string[]) => string;
  readonly composite: (w: string, s: string, ratio: string | null) => string;
  readonly units: (volume: SalesMixVolume) => string;
  readonly separator: string;
}

/** "label1 a, label2 b" for each product's value, numbered from 1. */
const perProduct = (label: string, values: readonly string[], unit = "") =>
  values.map((value, at) => `${label}${at + 1} ${value}${unit}`);

const words: Record<DemoLanguage, Words> = {
  zh: {
    margins: (margins) => `单位边际贡献：${perProduct("产品 ", margins, " 元").join("，")}。`,
    composite: (w, s, ratio) =>
      `组合单位边际贡献 W = ${w} 元，组合单位售价 S = ${s} 元${ratio === null ? "" : `，加权边际贡献率 ${ratio}%`}。`,
    units: ({ units }) => `保本时各产品销量：${perProduct("产品 ", units, " 件").join("，")}。`,
    separator: "",
  },
  en: {
    margins: (margins) => `Unit contributions: ${perProduct("#", margins).join(", ")}.`,
    composite: (w, s, ratio) =>
      `Mix unit: W = ${w}, S = ${s}${ratio === null ? "" : `, weighted ratio ${ratio}%`}.`,
    units: ({ units }) => `Break-even units: ${perProduct("#", units).join(", ")}.`,
    separator: " ",
  },
};

// The task book's last step of the answer: break-even depends on the mix, in the principles. The
// division formulas hold only when W > 0; otherwise the principles defer to the break-even claim.
const principles = {
  zh: {
    lead: "会计原理：多产品本量利按不变的销售组合把各产品合成一个组合单位，W = Σ m·(p − v)；",
    positive:
      "W > 0 时，保本组合单位 = F / W，各产品保本量 = m × 组合单位，保本销售额 = F × S / W，只舍入一次。",
    notPositive: "W ≤ 0 时不用除法求保本，保本情况见上文。",
    tail: "保本点依赖销售组合：组合改变，保本点随之改变。本页只计算，不记账。",
  },
  en: {
    lead: "Accounting principles: a fixed sales mix makes one mix unit, W = Σ m × (p − v); ",
    positive:
      "if W > 0, break-even is F / W mix units, m times that per product, revenue F × S / W, rounded once. ",
    notPositive: "if W ≤ 0 no division gives break-even; it is as said above. ",
    tail: "Break-even depends on the mix: a new mix, a new break-even. Nothing is posted.",
  },
};

function principlesFor(language: DemoLanguage, { result }: Context): string {
  const said = principles[language];
  const positive =
    result.claims.breakEven === "positive" || result.claims.breakEven === "zeroFixed";
  return said.lead + (positive ? said.positive : said.notPositive) + said.tail;
}

/** The answer's order: each margin, W and the ratio, break-even, then the target if any. */
function sentences(language: DemoLanguage, context: Context): string {
  const said = words[language];
  const { result } = context;
  const claims = salesMixClaimText(
    language,
    result.claims,
    salesMixClaimFigures(context, (amount) => amount),
  );
  return [
    said.margins(result.margins),
    claims.margins,
    said.composite(result.compositeMargin, result.compositePrice, result.ratio),
    claims.ratio,
    result.breakEven ? said.units(result.breakEven) : "",
    claims.breakEven,
    claims.target,
  ]
    .filter(Boolean)
    .join(said.separator);
}

/**
 * FAMA-53 (D1174 ③): the demo interpretation of MA-22, quoting only the context's own figures.
 * Every claim is the sentence sales-mix-claim-text.ts gives for `result.claims`, the same words the
 * page and the Copilot instruction use (S63 rule 31).
 */
export function demoSalesMix(context: Context): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${sentences("zh", context)}`,
      principles: principlesFor("zh", context),
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${sentences("en", context)}`,
      principles: principlesFor("en", context),
    },
  };
}
