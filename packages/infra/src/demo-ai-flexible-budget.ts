import type { FlexibleBudgetContext, FlexibleBudgetFigures } from "@erp/core/application";
import {
  type FlexibleBudgetClaims,
  flexibleBudgetClaims,
} from "@erp/core/contracts/flexible-budget";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Variance = FlexibleBudgetFigures["overhead"]["total"];
type Verdict = Variance["verdict"];
type FixedReason = NonNullable<FlexibleBudgetClaims["fixedVolumeReason"]> | "null";
type VariableReason = NonNullable<FlexibleBudgetClaims["variableEfficiencyReason"]>;

const verdicts: Record<DemoLanguage, Record<Verdict, string>> = {
  zh: { favourable: "有利", unfavourable: "不利", even: "持平" },
  en: { favourable: "favourable", unfavourable: "unfavourable", even: "even" },
};
/** D1157: up to seven verdicts may carry the note, so each gets a mark and the note is said once. */
const roundingFootnote: Record<DemoLanguage, string> = {
  zh: "（*按未舍入差异判定）",
  en: " (*judged before rounding)",
};
const overheadNames: Record<DemoLanguage, Record<string, string>> = {
  zh: {
    variableSpending: "变动制造费用耗费差异",
    variableEfficiency: "变动制造费用效率差异",
    fixedSpending: "固定制造费用耗费差异",
    fixedVolume: "固定制造费用产量差异",
  },
  en: {
    variableSpending: "variable overhead spending variance",
    variableEfficiency: "variable overhead efficiency variance",
    fixedSpending: "fixed overhead spending variance",
    fixedVolume: "fixed overhead volume variance",
  },
};

function figuresSentence(language: DemoLanguage, { rows, overhead }: FlexibleBudgetFigures) {
  const profit = rows.find(({ key }) => key === "operatingProfit");
  const said = ({ amount, verdict, roundingNote }: Variance) => {
    const word = `${verdicts[language][verdict]}${roundingNote ? "*" : ""}`;
    return language === "zh"
      ? `${demoAmount(amount)}（${word}）`
      : `${demoAmount(amount)} (${word})`;
  };
  const parts = overhead.variances.map(
    (variance) => `${overheadNames[language][variance.kind]} ${said(variance)}`,
  );
  const shown = [
    profit?.flexibleVariance,
    profit?.volumeVariance,
    overhead.total,
    ...overhead.variances,
  ];
  const footnote = shown.some((variance) => variance?.roundingNote)
    ? roundingFootnote[language]
    : "";
  if (language === "zh")
    return `${profit ? `营业利润的弹性预算差异 ${said(profit.flexibleVariance)}，销量差异 ${said(profit.volumeVariance)}；` : ""}制造费用总差异 ${said(overhead.total)}，其中${parts.join("，")}${footnote}。`;
  return `${profit ? `Operating profit: flexible budget variance ${said(profit.flexibleVariance)}, sales volume variance ${said(profit.volumeVariance)}. ` : ""}Total overhead variance ${said(overhead.total)}: ${parts.join(", ")}${footnote}. `;
}

/** The answer's closing sentence about the volume variance, with what joins it to the text before. */
export const volumeGeneral: Record<DemoLanguage, string> = {
  zh: "；固定制造费用产量差异只说明产能利用不足或超额，不是多花了钱。",
  en: " The fixed overhead volume variance only shows capacity used below or above plan; it is not extra spending.",
};
const fixedShort: Record<DemoLanguage, Record<FixedReason, string>> = {
  zh: {
    noFixedOverhead: "无固定费用预算，产量差异为 0",
    volumeAsBudgeted: "产量等于预算，产量差异为 0",
    null: "产量差异只反映产能，非多花钱",
  },
  en: {
    noFixedOverhead: "No fixed overhead budget: zero volume variance",
    volumeAsBudgeted: "Units equal budget, so volume variance is zero",
    null: "Volume variance shows capacity use, not spending",
  },
};
const variableShort: Record<DemoLanguage, Record<VariableReason, string>> = {
  zh: { noVariableRate: "分配率为零，效率差异为 0", hoursAsStandard: "工时合标准，效率差异为 0" },
  en: {
    noVariableRate: "zero variable rate, so efficiency variance is zero",
    hoursAsStandard: "hours equal standard, so efficiency variance is zero",
  },
};
const joins = {
  zh: { lead: "。", between: "；", end: "。" },
  en: { lead: " ", between: "; ", end: "." },
} as const satisfies Record<DemoLanguage, Record<string, string>>;

/**
 * AUDIT-12 (D1161) MA5-2: with neither reason (`flexibleBudgetClaims`) the general sentence
 * stays; otherwise one short sentence replaces it, never longer than it (D990), so no answer
 * grows.
 */
export function volumeSentence(language: DemoLanguage, claims: FlexibleBudgetClaims): string {
  const { fixedVolumeReason, variableEfficiencyReason } = claims;
  if (!fixedVolumeReason && !variableEfficiencyReason) return volumeGeneral[language];
  const join = joins[language];
  const fixed = fixedShort[language][fixedVolumeReason ?? "null"];
  const variable = variableEfficiencyReason
    ? `${join.between}${variableShort[language][variableEfficiencyReason]}`
    : "";
  return `${join.lead}${fixed}${variable}${join.end}`;
}

/**
 * FAMA-12 (D903): the demo interpretation of a flexible budget, quoting the context's own
 * figures; an invalid result has no figures, so only the general explanation is given.
 */
export function demoFlexibleBudget({
  inputs,
  result,
}: Pick<FlexibleBudgetContext, "inputs" | "result">): Script {
  const filled = (language: DemoLanguage) =>
    result.status === "result" ? figuresSentence(language, result) : "";
  const volume = (language: DemoLanguage) =>
    result.status === "result"
      ? volumeSentence(language, flexibleBudgetClaims(inputs))
      : volumeGeneral[language];
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}弹性预算按实际产量重排预算，实际减弹性预算是经营控制的差异（价格、耗用与费用水平），弹性预算减静态预算是销量变化带来的差异${volume("zh")}`,
      principles:
        "管理会计原理：弹性预算——成本按性态分为变动与固定两部分，用实际业务量重算预算，才能把销量变化的影响与成本控制的好坏分开评价。",
    },
    en: {
      text: `Demo interpretation: this is a demo template with only these numbers filled in, not a real analysis. ${filled("en")}A flexible budget restates the budget at the actual volume: actual less flexible is the control variance (prices, usage and spending), flexible less static is the effect of selling a different volume.${volume("en")}`,
      principles:
        "Management accounting principles: flexible budgeting — costs split by behaviour into variable and fixed parts; restating the budget at the actual volume separates the effect of volume from how well costs were controlled.",
    },
  };
}
