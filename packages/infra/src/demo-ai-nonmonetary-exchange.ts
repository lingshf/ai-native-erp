import {
  type NonmonetaryExchangeContext,
  nonmonetaryExchangeClaimFigures,
  nonmonetaryExchangeClaimText,
  nonmonetaryExchangePrinciple,
  nonmonetaryExchangeRatioText,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<NonmonetaryExchangeContext, "input" | "result">;
type Input = Context["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo template, not a real analysis.",
};

/** A decimal string with its whole part grouped by thousands. */
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
/** The typed amount (field rules passed: at most two places) as yuan with two places, grouped. */
function amountOf(text: string): string {
  const [whole = "0", part = ""] = text.trim().split(".");
  return grouped(`${BigInt(whole)}.${part.padEnd(2, "0")}`);
}

interface Words {
  readonly facts: (carrying: string, fairValue: string, boot: string, fees: string) => string;
  readonly boot: Record<Input["bootDirection"], (amount: string) => string>;
  readonly separator: string;
}

/** The facts before the claims, in the task book's answer order (D1240 回答顺序). */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (c, f, boot, t) => `换出资产账面价值 ${c}，公允价值 ${f}，${boot}，相关税费 ${t}。`,
    boot: {
      none: () => "无补价",
      paid: (amount) => `支付补价 ${amount}`,
      received: (amount) => `收到补价 ${amount}`,
    },
    separator: "",
  },
  en: {
    facts: (c, f, boot, t) =>
      `Carrying amount given up ${c}, fair value ${f}, ${boot}, related taxes ${t}.`,
    boot: {
      none: () => "no boot",
      paid: (amount) => `boot paid ${amount}`,
      received: (amount) => `boot received ${amount}`,
    },
    separator: " ",
  },
};

// The task book's last step of the answer: the fixed principle, then that nothing is posted.
const principles = {
  zh: `会计原理：${nonmonetaryExchangePrinciple("zh")}本页只计算，不记账。`,
  en: `Accounting principles: ${nonmonetaryExchangePrinciple("en")} Nothing is posted.`,
};

/** Step 1: C, F, the boot and T. */
function facts(say: Words, input: Input): string {
  const boot = say.boot[input.bootDirection](
    input.bootDirection === "none" ? "" : amountOf(input.boot),
  );
  return say.facts(
    amountOf(input.carryingAmount),
    amountOf(input.fairValue),
    boot,
    amountOf(input.fees),
  );
}

/** The answer in order: the facts and ratio, the basis, the gain or loss, the comparison. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const say = words[language];
  const claims = nonmonetaryExchangeClaimText(
    language,
    result.claims,
    nonmonetaryExchangeClaimFigures(result, grouped),
  );
  return [
    facts(say, input),
    nonmonetaryExchangeRatioText(language, result.bootRatio),
    claims.basis,
    claims.gainLoss,
    claims.alternative,
  ]
    .filter(Boolean)
    .join(say.separator);
}

/**
 * FAMA-62 (D1240): the demo interpretation of FA-31, quoting only the context's own figures.
 * Every claim is the sentence nonmonetary-exchange-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31). The entry is not restated.
 */
export function demoNonmonetaryExchange(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
