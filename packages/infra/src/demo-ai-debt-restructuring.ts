import {
  type DebtRestructuringContext,
  debtRestructuringClaimFigures,
  debtRestructuringClaimText,
  debtRestructuringPrinciple,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<DebtRestructuringContext, "input" | "result">;
type Input = Context["input"];
type Debtor = Context["result"]["debtor"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo template, not a real analysis.",
};

/** A decimal string or count with its whole part grouped by thousands. */
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
/** The typed amount (field rules passed: at most two places) as yuan with two places, grouped. */
function amountOf(text: string): string {
  const [whole = "0", part = ""] = text.trim().split(".");
  return grouped(`${BigInt(whole)}.${part.padEnd(2, "0")}`);
}

interface Words {
  readonly claim: (method: Input["method"], b: string, a: string, f: string) => string;
  readonly creditor: (cost: string, carrying: string) => string;
  readonly inventory: (carrying: string) => string;
  readonly shares: (shares: string, fairValue: string, capital: string, premium: string) => string;
  readonly separator: string;
}

/** The figures around the claims, in the task book's answer order (D1225 回答顺序). */
const words: Record<DemoLanguage, Words> = {
  zh: {
    claim: (method, b, a, f) =>
      `${method === "asset" ? "以资产清偿" : "债务转为权益工具"}：应收账款余额 ${b}，坏账准备 ${a}，放弃债权的公允价值 ${f}。`,
    creditor: (cost, carrying) => `债权人受让资产成本 ${cost}，债权账面价值 ${carrying}。`,
    inventory: (carrying) => `债务人用于清偿的存货账面价值 ${carrying}。`,
    shares: (n, fv, capital, premium) =>
      `债务人发行 ${n} 股，公允价值 ${fv}，股本 ${capital}，股本溢价 ${premium}。`,
    separator: "",
  },
  en: {
    claim: (method, b, a, f) =>
      `${method === "asset" ? "Settled with inventory" : "Debt to equity"}: receivable ${b}, allowance ${a}, fair value ${f}.`,
    creditor: (cost, carrying) => `Creditor's cost ${cost}; carrying amount ${carrying}.`,
    inventory: (carrying) => `The debtor's inventory is carried at ${carrying}.`,
    shares: (n, fv, capital, premium) =>
      `The debtor issues ${n} shares: fair value ${fv}, capital ${capital}, premium ${premium}.`,
    separator: " ",
  },
};

// The task book's last step of the answer: the fixed note, then that nothing is posted.
const principles = {
  zh: `会计原理：${debtRestructuringPrinciple("zh")}本页只计算，不记账。`,
  en: `Accounting principles: ${debtRestructuringPrinciple("en")} Nothing is posted.`,
};

/** Step 4: the inventory's carrying amount, or the shares issued. */
function debtorFigures(say: Words, input: Input, debtor: Debtor): string {
  if (input.method === "asset") return say.inventory(amountOf(input.inventoryCarrying));
  if (!("premium" in debtor)) throw new TypeError("equity debtor expected");
  const { fairValue, shareCapital, premium } = debtor;
  const shares = grouped(String(BigInt(input.shares.trim())));
  return say.shares(shares, grouped(fairValue), grouped(shareCapital), grouped(premium));
}

/** The answer in order: the claim, the creditor's figures and claim, the debtor's and claim. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const claims = debtRestructuringClaimText(
    language,
    result.method,
    result.claims,
    debtRestructuringClaimFigures(result, grouped),
  );
  return [
    say.claim(
      input.method,
      amountOf(input.balance),
      amountOf(input.allowance),
      amountOf(input.fairValue),
    ),
    say.creditor(grouped(result.creditor.cost), grouped(result.creditor.carrying)),
    claims.creditor,
    debtorFigures(say, input, result.debtor),
    claims.debtor,
  ].join(say.separator);
}

/**
 * FAMA-59 (D1225): the demo interpretation of FA-30, quoting only the context's own figures.
 * Every claim is the sentence debt-restructuring-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31). The entries are not restated.
 */
export function demoDebtRestructuring(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
