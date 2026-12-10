import type { FxRateContext } from "@erp/core/application";
import { dayInWords } from "./demo-ai-day.ts";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;

// AI-28 (D1105 §4): the quotation first (`factor` units, never "1 unit" unless factor is 1), then
// whether a later version of the same day corrected it, then the previous day by `trend` only.
// Every sentence is chosen by the context's fields; amounts are quoted, never computed here.

const trendWords = {
  zh: { up: "上升", down: "下降", flat: "持平" },
  en: { up: "higher than", down: "lower than", flat: "the same as" },
} as const;

function zhText(context: FxRateContext) {
  const { row, currency, accountingCurrency: home, correctedBy, previous, trend } = context;
  const day = dayInWords(row.validFrom, "zh");
  return [
    "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
    `${day}生效的 v${row.version}：${row.factor} ${currency} 折合 ${row.rate} ${home}`,
    `（报价单位 ${row.factor}，折合每单位 ${context.perUnit} ${home}）。`,
    correctedBy
      ? `该行已被 v${correctedBy.version} 更正，该日起按 v${correctedBy.version} 的汇率：${correctedBy.factor} ${currency} 折合 ${correctedBy.rate} ${home}。`
      : "这是该生效日的最新版本。",
    previous && trend
      ? `与上一生效日（${dayInWords(previous.validFrom, "zh")}，${previous.factor} ${currency} 折合 ${previous.rate} ${home}）相比，每单位外币的汇率${trendWords.zh[trend]}。`
      : "",
    context.type === "spot"
      ? "即期汇率：发票等按业务日期折算时使用。"
      : "期末汇率：期末外币重估时使用。",
    `折合示例：1,000 ${currency} 按本行汇率折合 ${context.example} ${home}。`,
  ].join("");
}

function enText(context: FxRateContext) {
  const { row, currency, accountingCurrency: home, correctedBy, previous, trend } = context;
  const day = dayInWords(row.validFrom, "en");
  return [
    "Demo interpretation: a demo template with these numbers filled in, not a real analysis. ",
    `Version ${row.version} from ${day}: ${row.factor} ${currency} are worth ${row.rate} ${home} `,
    `(quoted per ${row.factor}; ${context.perUnit} ${home} per unit). `,
    correctedBy
      ? `Version ${correctedBy.version} corrected this row; from that day the rate is ${correctedBy.factor} ${currency} for ${correctedBy.rate} ${home}. `
      : "This is the latest version of its day. ",
    previous && trend
      ? `Per unit of currency the rate is ${trendWords.en[trend]} on ${dayInWords(previous.validFrom, "en")} (${previous.factor} ${currency} for ${previous.rate} ${home}). `
      : "",
    context.type === "spot"
      ? "A spot rate converts invoices and other documents by business date. "
      : "A closing rate revalues foreign currency balances at period end. ",
    `Example: 1,000 ${currency} at this rate are ${context.example} ${home}.`,
  ].join("");
}

export function demoFxRate(context: FxRateContext): Script {
  return {
    zh: {
      text: zhText(context),
      principles:
        "会计原理：直接标价法下，汇率是一个报价单位的外币折合多少本币；报价单位为 100 时，汇率是 100 个外币的价格。同一生效日的更正版本取代较早版本；更晚的生效日从该日起取代本日的汇率。",
    },
    en: {
      text: enText(context),
      principles:
        "Accounting principles: a direct quote gives the accounting currency price of one quotation unit of the foreign currency; with a unit of 100 the rate is the price of 100 units. A correction replaces earlier versions of the same day; a later day replaces this day's rate from that day on.",
    },
  };
}
