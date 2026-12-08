import type { JournalEntryContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Summary = JournalEntryContext["accounts"][number];

/** A shown amount ("200.00") as an integer of the same scale, to compare two of the context's own. */
const units = (amount: string) => BigInt(amount.replace(".", ""));
/** The larger of an account's two sides, as the side and the shown amount. */
const mainSide = ({ debit, credit }: Summary) =>
  units(debit) >= units(credit)
    ? { side: "DEBIT" as const, amount: debit }
    : { side: "CREDIT" as const, amount: credit };
/** "累计折旧 / Accumulated depreciation" names each language's half; a single name is used as is. */
function shownName(language: DemoLanguage, { name }: Summary) {
  const halves = name.split(" / ");
  return (language === "zh" ? halves[0] : halves.at(-1)) ?? name;
}

/** The two accounts with the largest amounts, larger first, ties in code order. */
function largestTwo(accounts: readonly Summary[]) {
  return [...accounts]
    .sort((a, b) => {
      const gap = units(mainSide(b).amount) - units(mainSide(a).amount);
      return gap > 0n ? 1 : gap < 0n ? -1 : 0;
    })
    .slice(0, 2);
}

function accountClause(language: DemoLanguage, account: Summary) {
  const { side, amount } = mainSide(account);
  const name = shownName(language, account);
  if (language === "zh")
    return `${side === "DEBIT" ? "借记" : "贷记"} ${account.code} ${name} ${amount}`;
  return `${side === "DEBIT" ? "debit" : "credit"} ${account.code} ${name} ${amount}`;
}

/**
 * The chain's total only: the context's chain may start with the link that produced this journal,
 * so "corrected afterwards" would misreport a reversal's own origin, and listing up to 10 links
 * would push a long teaching answer over the interpret answer limit.
 */
function chainText(language: DemoLanguage, { chainTotal }: JournalEntryContext) {
  if (chainTotal === 0) return "";
  if (language === "zh") return `凭证链共 ${chainTotal} 条。`;
  return ` Its correction chain has ${chainTotal} link${chainTotal === 1 ? "" : "s"}.`;
}

/** GL-COST-01 (D1051): a JOBCOST journal is named as the cost posting's transfer. */
function moduleText(language: DemoLanguage, { entry }: JournalEntryContext) {
  // GL-COST-02 §7 (D1057): a PROCCOST journal is the process costing transfer.
  if (entry.module === "PROCCOST")
    return language === "zh"
      ? "这是分步法成本过账生成的成本结转凭证。"
      : " It is a cost transfer journal from a process costing posting.";
  // GL-COST-03 §7 (D1060): an ABCCOST journal is the activity costing transfer.
  if (entry.module === "ABCCOST")
    return language === "zh"
      ? "这是作业成本法成本过账生成的成本结转凭证。"
      : " It is a cost transfer journal from an activity-based costing posting.";
  if (entry.module !== "JOBCOST") return "";
  if (language === "zh") return "这是成本过账生成的成本结转凭证。";
  return " It is a cost transfer journal from a job costing posting.";
}

/** The one-sentence summary, the largest accounts, then what is left out. */
function summaryText(language: DemoLanguage, context: JournalEntryContext) {
  const { entry, accounts, omittedAccounts } = context;
  const clauses = largestTwo(accounts).map((account) => accountClause(language, account));
  if (language === "zh")
    return [
      `这张凭证记录了 ${entry.date} 的 ${entry.lineCount} 行分录，借贷各 ${entry.debit}。`,
      moduleText(language, context),
      `其中${clauses.join("，")}。`,
      omittedAccounts > 0 ? `另有 ${omittedAccounts} 个科目未列出。` : "",
      chainText(language, context),
    ].join("");
  return [
    `This journal records ${entry.lineCount} lines dated ${entry.date}, with debits and credits of ${entry.debit} each.`,
    moduleText(language, context),
    ` It includes: ${clauses.join("; ")}.`,
    omittedAccounts > 0 ? ` Another ${omittedAccounts} accounts are not listed.` : "",
    chainText(language, context),
  ].join("");
}

/** Why each quoted account sits on its side: its normal side, and a contra account's own. */
function sideReason(language: DemoLanguage, account: Summary) {
  const name = shownName(language, account);
  if (language === "zh") {
    const side = account.normalSide === "DEBIT" ? "借方" : "贷方";
    const contra = account.contraOf ? `${name}是 ${account.contraOf} 的备抵科目，` : "";
    return `${contra}${name}增加记${side}。`;
  }
  const side = account.normalSide === "DEBIT" ? "debit" : "credit";
  const contra = account.contraOf ? `, a contra account of ${account.contraOf},` : "";
  return ` ${name}${contra} increases on the ${side} side.`;
}

function principlesText(language: DemoLanguage, context: JournalEntryContext) {
  const { entry, accounts } = context;
  const reasons = largestTwo(accounts).map((account) => sideReason(language, account));
  if (language === "zh")
    return [
      "会计原理：资产、费用增加记借方，负债、权益、收入增加记贷方；备抵科目按其自身的正常方向记账。",
      ...reasons,
      entry.kind === "adjusting"
        ? "这是一张期末调整分录：按权责发生制把本期应承担的金额计入本期。"
        : "",
      entry.role === "reversal" ? "这张凭证冲销原凭证：以相反方向抵消原分录。" : "",
    ].join("");
  return [
    "Accounting principles: assets and expenses increase on the debit side; liabilities, equity and revenue increase on the credit side; a contra account follows its own normal side.",
    ...reasons,
    entry.kind === "adjusting"
      ? " This is a period-end adjusting entry: accrual accounting records the period's share in the period."
      : "",
    entry.role === "reversal"
      ? " This journal reverses the original: it posts the original's lines on the opposite sides."
      : "",
  ].join("");
}

/**
 * AI-14 (D981): the demo interpretation of one posted journal, quoting the context's own totals
 * and its two largest accounts; the principles explain each side from the account's category.
 */
export function demoJournalEntry(context: JournalEntryContext): Script {
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这张凭证的数字填进来，不是真实分析。${summaryText("zh", context)}`,
      principles: principlesText("zh", context),
    },
    en: {
      text: `Demo interpretation: a demo template with this journal's numbers filled in, not a real analysis. ${summaryText("en", context)}`,
      principles: principlesText("en", context),
    },
  };
}
