import type { CvpContext, CvpFigures } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;

function figuresSentence(language: DemoLanguage, figures: CvpFigures): string {
  const { marginOfSafety: safety, operatingLeverage: leverage } = figures;
  const zh = [
    `单位边际贡献 ${demoAmount(figures.unitContribution)}`,
    `保本量 ${demoAmount(figures.breakEvenVolume)}`,
    `保本额 ${demoAmount(figures.breakEvenSales)}`,
    `安全边际 ${demoAmount(safety.volume)}`,
  ];
  const en = [
    `unit contribution ${demoAmount(figures.unitContribution)}`,
    `break-even volume ${demoAmount(figures.breakEvenVolume)}`,
    `break-even sales ${demoAmount(figures.breakEvenSales)}`,
    `margin of safety ${demoAmount(safety.volume)}`,
  ];
  if (safety.ratio !== null) {
    zh.push(`安全边际率 ${demoAmount(safety.ratio)}%`);
    en.push(`margin of safety ratio ${demoAmount(safety.ratio)}%`);
  }
  if (leverage !== null) {
    zh.push(`经营杠杆系数 ${demoAmount(leverage)}`);
    en.push(`operating leverage ${demoAmount(leverage)}`);
  }
  return language === "zh"
    ? `这组数字的${zh.join("，")}。`
    : `For these numbers: ${en.join(", ")}. `;
}

/**
 * FAMA-10 (D892): the demo interpretation of a cost-volume-profit result, quoting the context's
 * own figures; an invalid result has no figures, so only the general explanation is given.
 */
export function demoCvp({ result }: Pick<CvpContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "result" ? figuresSentence(language, result) : "";
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}单价减单位变动成本是单位边际贡献，每多卖一件就多这么多钱弥补固定成本；固定成本除以单位边际贡献得到保本销量，实际销量超出保本销量的部分就是安全边际，越大越安全。经营杠杆系数说明销量变动 1% 时利润变动几个百分点。`,
      principles:
        "管理会计原理：成本性态——成本分为随销量变动的变动成本和在相关范围内不变的固定成本；本量利分析就建立在这一划分和“单价、单位变动成本在相关范围内不变”的假设上。",
    },
    en: {
      text: `Demo interpretation: this is a demo template with only these numbers filled in, not a real analysis. ${filled("en")}Price less unit variable cost is the unit contribution: each extra unit sold adds that much towards fixed costs. Fixed costs divided by unit contribution give the break-even volume, and the actual volume above it is the margin of safety — the larger, the safer. Operating leverage says how many percent profit moves when volume moves 1%.`,
      principles:
        "Management accounting principles: cost behaviour — costs split into variable costs that move with volume and fixed costs that stay put within the relevant range; cost-volume-profit analysis rests on this split and on price and unit variable cost staying constant within that range.",
    },
  };
}
