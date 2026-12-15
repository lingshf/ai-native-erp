import {
  type ShareBasedPaymentContext,
  shareBasedPaymentClaimFigures,
  shareBasedPaymentClaimText,
  shareBasedPaymentPrinciple,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<ShareBasedPaymentContext, "input" | "result">;
type Year = Context["result"]["years"][number];
type Exercise = NonNullable<Context["result"]["exercise"]>;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo template, not a real analysis.",
};

/** A decimal string or count with its whole part grouped by thousands. */
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
/** The typed amount (field rules passed: at most two places) as yuan with two places. */
function amountOf(text: string): string {
  const [whole = "0", part = ""] = text.trim().split(".");
  return `${BigInt(whole)}.${part.padEnd(2, "0")}`;
}

interface Words {
  readonly grant: (fairValue: string, options: string) => string;
  readonly year: (year: Year) => string;
  /** A reversal year: its credit is told once, in the reversal claim (D1219). */
  readonly reversalYear: (year: Year) => string;
  readonly identity: string;
  readonly entry: (exercise: Exercise) => string;
  readonly separator: string;
}

/** The figures around the claims, in the task book's answer order (D1217 回答顺序, D1219). */
const words: Record<DemoLanguage, Words> = {
  zh: {
    grant: (fv, options) => `授予日每份公允价值 ${fv}，共授予 ${options} 份。`,
    year: (y) => `第 ${y.year} 年可行权 ${y.vesting} 人，累计 ${y.cumulative}，费用 ${y.expense}。`,
    reversalYear: (y) => `第 ${y.year} 年可行权 ${y.vesting} 人，累计 ${y.cumulative}。`,
    identity: "各年费用合计等于实际可行权人数的总成本。",
    entry: (e) =>
      `行权 ${e.shares} 股：收到价款 ${e.cash}，股本 ${e.shareCapital}，股本溢价 ${e.premium}。`,
    separator: "",
  },
  en: {
    grant: (fv, options) => `Grant: ${fv} × ${options} options.`,
    year: (y) => `Year ${y.year}: ${y.vesting} vest, cum. ${y.cumulative}, exp. ${y.expense}.`,
    reversalYear: (y) => `Year ${y.year}: ${y.vesting} vest, cum. ${y.cumulative}.`,
    identity: "The expenses sum to the vested persons' total cost.",
    entry: (e) =>
      `Exercise: ${e.shares} shares; cash ${e.cash}; capital ${e.shareCapital}; premium ${e.premium}.`,
    separator: " ",
  },
};

// The task book's last step of the answer: the fixed note, then that nothing is posted.
const principles = {
  zh: `会计原理：${shareBasedPaymentPrinciple("zh")}本页只计算，不记账。`,
  en: `Accounting principles: ${shareBasedPaymentPrinciple("en")} Nothing is posted.`,
};

const groupedYear = (y: Year): Year => ({
  ...y,
  cumulative: grouped(y.cumulative),
  expense: grouped(y.expense),
});
const groupedExercise = (e: Exercise): Exercise => ({
  shares: grouped(e.shares),
  cash: grouped(e.cash),
  transfer: grouped(e.transfer),
  shareCapital: grouped(e.shareCapital),
  premium: grouped(e.premium),
  remaining: grouped(e.remaining),
});

/** The answer in order: grant, each year, reversals, the identity, the exercise entry and claim. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const options = BigInt(input.grantees.trim()) * BigInt(input.optionsPerPerson.trim());
  const claims = shareBasedPaymentClaimText(
    language,
    result.claims,
    shareBasedPaymentClaimFigures(result, input, grouped),
  );
  const said = [
    say.grant(grouped(amountOf(input.fairValue)), grouped(String(options))),
    ...result.years.map((year) =>
      (year.expense.startsWith("-") ? say.reversalYear : say.year)(groupedYear(year)),
    ),
    claims.reversal,
    say.identity,
  ];
  if (result.exercise) said.push(say.entry(groupedExercise(result.exercise)));
  return [...said, claims.exercise].join(say.separator);
}

/**
 * FAMA-58 (D1217): the demo interpretation of FA-29, quoting only the context's own figures.
 * Every claim is the sentence share-based-payment-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoShareBasedPayment(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
