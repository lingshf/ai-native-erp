import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
const names: Record<DemoLanguage, Record<string, string>> = {
  zh: {
    materialsPrice: "材料价格差异",
    materialsQuantity: "材料数量差异",
    labourRate: "人工工资率差异",
    labourEfficiency: "人工效率差异",
  },
  en: {
    materialsPrice: "materials price variance",
    materialsQuantity: "materials quantity variance",
    labourRate: "labour rate variance",
    labourEfficiency: "labour efficiency variance",
  },
};
const verdicts: Record<DemoLanguage, Record<string, string>> = {
  zh: { favourable: "有利", unfavourable: "不利", even: "持平" },
  en: { favourable: "favourable", unfavourable: "unfavourable", even: "even" },
};
/** D1157: after a verdict whose shown amount's sign disagrees with it (`roundingNote`). */
const demoRoundingNote: Record<DemoLanguage, string> = {
  zh: "，按未舍入差异判定",
  en: ", judged before rounding",
};

/** A decimal string with thousands separators and a true minus sign: "-1050.00" → "−1,050.00". */
export function demoAmount(amount: string): string {
  const negative = amount.startsWith("-");
  const [whole = "0", fraction] = amount.slice(negative ? 1 : 0).split(".");
  const text = `${whole.replace(/\B(?=(\d{3})+$)/gu, ",")}${fraction ? `.${fraction}` : ""}`;
  return negative ? `\u2212${text}` : text;
}

type Variance = { kind: string; amount: string; verdict: string; roundingNote: boolean };
function variancesOf(context: { readonly variances?: unknown }): Variance[] {
  if (!Array.isArray(context.variances)) return [];
  return context.variances.filter(
    (item): item is Variance =>
      typeof item?.kind === "string" &&
      typeof item.amount === "string" &&
      typeof item.verdict === "string" &&
      typeof item.roundingNote === "boolean",
  );
}

/**
 * FAMA-07 (D863): the demo interpretation of standard cost variances, a template filled from the
 * §2.1 payload's four variances; the rest is fixed demo text.
 */
export function demoVariance(context: { readonly variances?: unknown }): Script {
  const variances = variancesOf(context);
  const list = (language: DemoLanguage, open: string, close: string) =>
    variances
      .map(({ kind, amount, verdict, roundingNote }) => {
        const word = verdicts[language][verdict] ?? verdict;
        const note = roundingNote ? demoRoundingNote[language] : "";
        return `${names[language][kind] ?? kind} ${demoAmount(amount)}${open}${word}${note}${close}`;
      })
      .join(language === "zh" ? "；" : "; ");
  return {
    zh: {
      text: `演示解读：这是演示模式的固定文字，只把本次的四项差异填进来，不是真实分析。${list("zh", "（", "）")}。实际高于标准是不利差异，低于标准是有利差异，按未舍入的差异判定。价格、工资率差异通常追问采购价格与工资水平，数量、效率差异追问车间的用料与工时。`,
      principles:
        "管理会计原理：标准成本法——事先为单位产品定出用量与价格标准，事后把实际成本拆成“价格”与“用量”两部分差异，分别落实到采购、人事与生产部门，实现责任控制。",
    },
    en: {
      text: `Demo interpretation: this is fixed demo text with only this run's four variances filled in, not a real analysis. ${list("en", " (", ")")}. Actual above standard is unfavourable and below standard favourable, judged on the unrounded variance. Price and rate variances point to purchasing prices and pay levels; quantity and efficiency variances to material and hours used on the shop floor.`,
      principles:
        "Management accounting principles: standard costing — set usage and price standards per unit in advance, then split the actual cost into price and usage variances so each is traced to purchasing, personnel or production for responsibility control.",
    },
  };
}
