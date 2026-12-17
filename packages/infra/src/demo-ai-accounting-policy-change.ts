import {
  type AccountingPolicyChangeContext,
  type AccountingPolicyChangeContextResult,
  accountingPolicyChangeClaimFigures,
  accountingPolicyChangeClaimText,
  accountingPolicyChangeFieldText,
  accountingPolicyChangeTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<AccountingPolicyChangeContext, "input" | "result">;
type Input = AccountingPolicyChangeContext["input"];
type NumberField = Exclude<keyof Input, "practicable">;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** A typed number (field rules passed) to the cent, grouped and signed with U+2212. */
const typed = (input: Input, field: NumberField) =>
  demoAmount(accountingPolicyChangeFieldText(field, input[field]));

interface Words {
  readonly facts: (i: Input) => string;
  /** Step 3, only for a retrospective application: the two earlier tax effects. */
  readonly taxEffects: (r: AccountingPolicyChangeContextResult) => string;
  readonly separator: string;
}

/** Steps 1 and 3 of the answer (D1271); N0 and N1 are on the page and not read out. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i) =>
      `累积影响数能切实可行地确定：${i.practicable === "yes" ? "是" : "否"}；税前利润差异：上年以前各年 ${typed(i, "earlierDifference")}，上年 ${typed(i, "priorDifference")}，本年 ${typed(i, "currentDifference")}；所得税税率 ${typed(i, "taxRate")}%，盈余公积提取比例 ${typed(i, "reserveRate")}%。`,
    taxEffects: (r) =>
      `所得税影响：上年以前各年 ${demoAmount(r.earlierTaxEffect ?? "")}，上年 ${demoAmount(r.priorTaxEffect ?? "")}。`,
    separator: "",
  },
  en: {
    facts: (i) =>
      `Cumulative effect practicable: ${i.practicable}; profit-before-tax differences: earlier years ${typed(i, "earlierDifference")}, prior year ${typed(i, "priorDifference")}, this year ${typed(i, "currentDifference")}; tax rate ${typed(i, "taxRate")}%, reserve rate ${typed(i, "reserveRate")}%.`,
    taxEffects: (r) =>
      `Tax effect: earlier years ${demoAmount(r.earlierTaxEffect ?? "")}, prior year ${demoAmount(r.priorTaxEffect ?? "")}.`,
    separator: " ",
  },
};

// Step 4: the teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${accountingPolicyChangeTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${accountingPolicyChangeTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the claims, then the earlier tax effects if retrospective. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const currentDifference = accountingPolicyChangeFieldText(
    "currentDifference",
    input.currentDifference,
  );
  const figures = accountingPolicyChangeClaimFigures({ ...result, currentDifference }, demoAmount);
  const claims = accountingPolicyChangeClaimText(language, result.claims, figures);
  const retrospective = result.claims.method === "retrospective_application";
  const changes = retrospective ? [say.taxEffects(result)] : [];
  return [say.facts(input), ...claims, ...changes].join(say.separator);
}

/**
 * FAMA-69 (D1271): the demo interpretation of FA-36, quoting only the context's own figures.
 * The claims are the sentences accounting-policy-change-claim-text.ts gives for `result.claims`,
 * the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoAccountingPolicyChange(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
