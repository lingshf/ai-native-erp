import {
  type HighLowContext,
  type HighLowContextResult,
  highLowClaimText,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<HighLowContext, "input" | "result">;
type Point = HighLowContextResult["high"];
interface Words {
  readonly points: (high: Point, low: Point) => string;
  readonly variable: (rate: string) => string;
  readonly fixed: (cost: string) => string;
  readonly forecast: (activity: string, cost: string) => string;
  readonly separator: string;
}

const words: Record<DemoLanguage, Words> = {
  zh: {
    points: (high, low) =>
      `高点为第 ${high.row} 期（业务量 ${high.activity}，成本 ${high.cost} 元），低点为第 ${low.row} 期（业务量 ${low.activity}，成本 ${low.cost} 元）。`,
    variable: (rate) => `单位变动成本 b = ${rate} 元。`,
    fixed: (cost) => `固定成本 a = ${cost} 元。`,
    forecast: (activity, cost) => `预测业务量 ${activity} 时，成本为 ${cost} 元。`,
    separator: "",
  },
  en: {
    points: (high, low) =>
      `High point: period ${high.row} (activity ${high.activity}, cost ${high.cost}); low point: period ${low.row} (activity ${low.activity}, cost ${low.cost}).`,
    variable: (rate) => `Variable cost per unit b = ${rate}.`,
    fixed: (cost) => `Fixed cost a = ${cost}.`,
    forecast: (activity, cost) => `At a forecast activity of ${activity} the cost is ${cost}.`,
    separator: " ",
  },
};

// The task book's last step of the answer: the method's limitation, in the principles.
const principles = {
  zh: "会计原理：高低点法只取业务量最高与最低的两期，b = (y高 − y低) / (x高 − x低)，a = y高 − b·x高；预测成本 y0 = a + b·x0，用未舍入的 a、b 计算，只舍入一次。方法局限：只用两期数据，受异常期影响大。本页只计算，不记账。",
  en: "Accounting principles: the high-low method takes only the periods of highest and lowest activity; b = (y high − y low) / (x high − x low), a = y high − b × x high; the forecast y0 = a + b × x0 uses the unrounded a and b and is rounded once. Limitation: only two periods are used, so an unusual period distorts the line. Nothing is posted.",
};

/** The figures and claims in the task book's order: the points, b, a, then the forecast if any. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const said = words[language];
  const claims = highLowClaimText(language, result.claims, {
    variableRate: result.variableRate,
    fixedCost: result.fixedCost,
    lowActivity: result.low.activity,
    highActivity: result.high.activity,
  });
  const forecast =
    input.forecast === null || result.forecastCost === null
      ? ""
      : said.forecast(input.forecast, result.forecastCost);
  return [
    said.points(result.high, result.low),
    claims.extremes,
    said.variable(result.variableRate),
    claims.variable,
    said.fixed(result.fixedCost),
    claims.fixed,
    forecast,
    claims.prediction,
  ]
    .filter(Boolean)
    .join(said.separator);
}

/**
 * FAMA-51 (D1166 ③): the demo interpretation of MA-21, quoting only the context's own figures.
 * Every claim is the sentence high-low-claim-text.ts gives for `result.claims`, the same words the
 * page and the Copilot instruction use (S63 rule 31).
 */
export function demoHighLow(context: Context): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${sentences("zh", context)}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${sentences("en", context)}`,
      principles: principles.en,
    },
  };
}
