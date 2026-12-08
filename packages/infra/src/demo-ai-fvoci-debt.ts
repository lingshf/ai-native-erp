import type { FvociDebtContext } from "@erp/core/application";
import { demoDebtInvestment } from "./demo-ai-debt-investment.ts";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<FvociDebtContext["result"], { status: "ok" }>;

const negative = (amount: string) => amount.startsWith("-");

/** Interest income is FIN-1's, for periods 1..d. */
function interestSentence(language: DemoLanguage, figures: Figures) {
  const { effectiveRatePercent: rate, totalInterestIncome: total, scheduleRows: d } = figures;
  if (language === "zh")
    return `利息收入与以摊余成本计量的债权投资相同：按实际利率 ${rate} % 乘期初摊余成本，第 1 至 ${d} 期合计 ${total} 元。`;
  return `Interest income is the same as at amortised cost: ${rate} % of opening amortised cost, ${total} over periods 1 to ${d}. `;
}

/** Each period's change goes to OCI; a negative accumulated amount midway changes no gain. */
function fairValueSentence(language: DemoLanguage, figures: Figures) {
  const last = figures.scheduleExcerpt.at(-1);
  if (!last) return "";
  const dippedMidway = figures.scheduleExcerpt
    .slice(0, -1)
    .some((row) => negative(row.accumulatedOci));
  const zh = language === "zh";
  const midway = zh
    ? "中途累计为负不影响总收益：总收益只取决于出售价款与摊余成本。"
    : "A negative accumulated amount midway changes nothing: the gain depends only on the price and amortised cost. ";
  const said = zh
    ? `每期末累计其他综合收益 = 公允价值 − 摊余成本，本期变动计入其他综合收益而非损益；处置日先按价款 ${last.fairValue} 元重估，变动 ${last.fairValueChange} 元，累计 ${last.accumulatedOci} 元。`
    : `Each period end, accumulated OCI is fair value minus amortised cost and the change goes to OCI, not profit; at disposal the bond is first revalued to the price ${last.fairValue}, a change of ${last.fairValueChange}, accumulated ${last.accumulatedOci}. `;
  return said + (dippedMidway ? midway : "");
}

/** The reclassification and the gain, its direction, and a hold to maturity's zero. */
function disposalSentence(language: DemoLanguage, { disposal }: Figures) {
  const { price, amortisedCost, ociReclassified, totalGain } = disposal;
  const zh = language === "zh";
  if (Number(totalGain) === 0)
    return zh
      ? `出售价款等于摊余成本 ${amortisedCost} 元（如持有至到期按面值收回），累计其他综合收益为 0，总收益为 0，没有转出分录。`
      : `The price equals amortised cost ${amortisedCost} (as when held to maturity): nothing accumulated in OCI, a total gain of 0 and no reclassification entry.`;
  const reversed = negative(ociReclassified);
  if (zh)
    return `再把累计的 ${ociReclassified} 元从其他综合收益转入投资收益${reversed ? "（累计为负，方向相反：借投资收益、贷其他综合收益）" : ""}；总收益 ${totalGain} 元 = 价款 ${price} 元 − 摊余成本 ${amortisedCost} 元。`;
  return `Then the accumulated ${ociReclassified} moves from OCI to investment income${reversed ? " (negative, so the entry is reversed)" : ""}; the total gain ${totalGain} is the price ${price} less amortised cost ${amortisedCost}.`;
}

const outOfScope = {
  zh: "减值与权益工具（FIN-3、FIN-4）不在本页，本页也不记账。",
  en: "Impairment and equity instruments (FIN-3, FIN-4) are not on this page, and nothing is posted.",
};
const principles = {
  zh: `会计原理：其他债权投资与债权投资只差公允价值一层——摊余成本与利息收入照实际利率法计算，公允价值与摊余成本之差记在其他综合收益。累计法：先算公允价值 − 摊余成本得到累计额，本期变动是累计额之差；出售时先按价款重估，再把累计额转入投资收益。${outOfScope.zh}`,
  en: `Accounting principles: FVOCI debt differs from amortised cost by one layer of fair value: interest follows the effective interest method; fair value less amortised cost sits in OCI. Accumulated method: first take fair value minus amortised cost; each change is the difference; on sale, revalue to the price, then reclassify the total to investment income. ${outOfScope.en}`,
};

/**
 * FAMA-34 (D1059): the demo interpretation of a debt investment at FVOCI, quoting the context's own
 * figures. A whole-set refusal is FIN-1's, so its sentence is FIN-1's and quotes no schedule figure.
 */
export function demoFvociDebt({
  inputs,
  result,
}: Pick<FvociDebtContext, "inputs" | "result">): Script {
  const refused = result.status === "invalid" ? demoDebtInvestment({ inputs, result }) : undefined;
  const filled = (language: DemoLanguage) =>
    result.status === "invalid"
      ? ""
      : interestSentence(language, result) +
        fairValueSentence(language, result) +
        disposalSentence(language, result);
  return {
    zh: {
      text:
        refused?.zh.text ??
        `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: principles.zh,
    },
    en: {
      text:
        refused?.en.text ??
        `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles: principles.en,
    },
  };
}
