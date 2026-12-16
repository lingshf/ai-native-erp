import {
  type FxStatementTranslationContext,
  fxStatementTranslationClaimText,
  fxStatementTranslationClosingText,
  fxStatementTranslationNetProfitText,
  fxStatementTranslationPrinciple,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<FxStatementTranslationContext, "input" | "result">;
type Input = Context["input"];
type Result = Context["result"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo template, not a real analysis.",
};

/** A signed decimal string with its whole part grouped by thousands. */
function grouped(value: string): string {
  const [whole = "", part] = value.split(".");
  const commas = whole.replace(/\B(?=(\d{3})+$)/gu, ",");
  return part === undefined ? commas : `${commas}.${part}`;
}
/** A typed figure (field rules passed) with `places` decimals, signed and grouped. */
function typed(text: string, places: number): string {
  const trimmed = text.trim();
  const negative = trimmed.startsWith("-");
  const [whole = "0", part = ""] = trimmed.replace(/^[-+]/u, "").split(".");
  const digits = `${BigInt(whole)}.${part.padEnd(places, "0")}`;
  const zero = /^[0.]*$/u.test(digits);
  return grouped(negative && !zero ? `-${digits}` : digits);
}
const amount = (text: string) => typed(text, 2);
const rate = (text: string) => typed(text, 4);

interface Words {
  readonly facts: (input: Input, netProfit: string) => string;
  readonly lines: (result: Result) => string;
  readonly separator: string;
}

/** Steps 1 and 2 of the task book's answer order (D1251 回答顺序); each amount appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i, np) =>
      `境外子公司资产 ${amount(i.totalAssets)}、负债 ${amount(i.totalLiabilities)}、实收资本 ${amount(i.paidInCapital)}，${np}（外币）；期初未分配利润 ${amount(i.openingRetainedEarnings)} 元，期初外币报表折算差额 ${amount(i.openingTranslationDifference)} 元；期末汇率 ${rate(i.closingRate)}，实收资本的历史汇率 ${rate(i.capitalRate)}，平均汇率 ${rate(i.averageRate)}。`,
    lines: (r) =>
      `资产、负债按期末汇率折算为 ${grouped(r.assets)} 元与 ${grouped(r.liabilities)} 元；实收资本按历史汇率折算为 ${grouped(r.paidInCapital)} 元；净利润按平均汇率折算为 ${grouped(r.netProfit)} 元，期末未分配利润 ${grouped(r.closingRetainedEarnings)} 元。`,
    separator: "",
  },
  en: {
    facts: (i, np) =>
      `The subsidiary has assets ${amount(i.totalAssets)}, liabilities ${amount(i.totalLiabilities)}, paid-in capital ${amount(i.paidInCapital)} and ${np} (foreign currency); opening retained earnings ${amount(i.openingRetainedEarnings)} and opening translation difference ${amount(i.openingTranslationDifference)} (RMB); rates: closing ${rate(i.closingRate)}, capital ${rate(i.capitalRate)}, average ${rate(i.averageRate)}.`,
    lines: (r) =>
      `Translated: assets ${grouped(r.assets)}, liabilities ${grouped(r.liabilities)}, capital ${grouped(r.paidInCapital)}, net profit ${grouped(r.netProfit)}, closing retained earnings ${grouped(r.closingRetainedEarnings)}.`,
    separator: " ",
  },
};

// Step 4: the fixed principle, then that nothing is posted.
const principles = {
  zh: `会计原理：${fxStatementTranslationPrinciple("zh")}本页只计算，不记账。`,
  en: `Accounting principles: ${fxStatementTranslationPrinciple("en")} Nothing is posted.`,
};

/** The answer in order: the facts, the translated lines, the claim and the closing balance. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const netProfit = fxStatementTranslationNetProfitText(language, amount(input.netProfit));
  return [
    say.facts(input, netProfit),
    say.lines(result),
    fxStatementTranslationClaimText(language, result.claims, grouped(result.translationDifference)),
    fxStatementTranslationClosingText(language, grouped(result.closingTranslationDifference)),
  ].join(say.separator);
}

/**
 * FAMA-63 (D1251): the demo interpretation of FA-32, quoting only the context's own figures.
 * The claim and the closing balance are the sentences fx-statement-translation-claim-text.ts gives
 * for `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoFxStatementTranslation(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
