import type {
  AgeingContext,
  AiInterpretContext,
  ReconciliationContext,
  TradeItemContext,
} from "@erp/core/application";
import type { AgeingBucket } from "@erp/core/domain";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";

type Text = Record<DemoLanguage, string>;
type DemoAnswer = { readonly text: string; readonly principles: string };

/** A decimal string as integer units at its own scale; `"1130.00"` → 113000n. */
const units = (amount: string) => BigInt(amount.replace(".", ""));
const decimals = (amount: string) => amount.split(".")[1]?.length ?? 0;
export { units as demoMinorUnits, decimals as demoScale };

/** Integer units back to a decimal string with thousands separators; 113000n, 2 → "1,130.00". */
export function demoGrouped(value: bigint, scale: number): string {
  const digits = (value < 0n ? -value : value).toString().padStart(scale + 1, "0");
  const whole = digits.slice(0, digits.length - scale).replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
  return `${value < 0n ? "-" : ""}${whole}${scale ? `.${digits.slice(-scale)}` : ""}`;
}
const grouped = (amount: string) => demoGrouped(units(amount), decimals(amount));

/** part ÷ whole as a percentage with two decimals, rounded half up; "0.00" when whole is 0. */
export function demoPercent(part: bigint, whole: bigint): string {
  if (whole === 0n) return "0.00";
  const hundredths = (part * 20000n + whole) / (2n * whole);
  return `${hundredths / 100n}.${(hundredths % 100n).toString().padStart(2, "0")}`;
}

const bucketNames: Record<AgeingBucket, Text> = {
  notDue: { zh: "未到期", en: "not due" },
  overdue1_30: { zh: "1–30 天", en: "1–30 days" },
  overdue31_60: { zh: "31–60 天", en: "31–60 days" },
  overdue61_90: { zh: "61–90 天", en: "61–90 days" },
  overdue91Plus: { zh: "90 天以上", en: "over 90 days" },
};
const overdueBuckets = ["overdue1_30", "overdue31_60", "overdue61_90", "overdue91Plus"] as const;
const lead: Text = {
  zh: "演示解读（由本次发送的数字计算）：",
  en: "Demo interpretation (computed from the numbers sent): ",
};

function ageingText({ language, currencies, overdue }: AgeingContext): string {
  const own = currencies[0];
  if (!own) return lead[language];
  const overdueUnits = overdueBuckets.reduce((sum, key) => sum + units(own[key]), 0n);
  const total = grouped(own.invoiceGross);
  const late = demoGrouped(overdueUnits, decimals(own.invoiceGross));
  const ratio = demoPercent(overdueUnits, units(own.invoiceGross));
  const ages = overdueBuckets
    .filter((key) => units(own[key]) !== 0n)
    .map((key) => `${bucketNames[key][language]} ${grouped(own[key])}`);
  const first = overdue[0];
  const others = currencies.length - 1;
  const zh = [
    `${own.currency} 发票未结 ${total}，其中逾期 ${late}，占 ${ratio}%`,
    ages.length ? `；按账龄：${ages.join("，")}。` : "；没有逾期项。",
    first
      ? `逾期最久的一项逾期 ${first.overdueDays} 天，未结 ${grouped(first.remaining)} ${first.currency}。`
      : "",
    others ? `另有 ${others} 个外币分组单独列示，不与 ${own.currency} 相加。` : "",
  ];
  const en = [
    `${own.currency} open invoices total ${total}, of which ${late} (${ratio}%) is overdue`,
    ages.length ? `; by age: ${ages.join(", ")}. ` : "; nothing is overdue. ",
    first
      ? `The most overdue item is ${first.overdueDays} days overdue with ${grouped(first.remaining)} ${first.currency} open. `
      : "",
    others
      ? `${others} foreign-currency group(s) are listed separately, never added to ${own.currency}.`
      : "",
  ];
  return `${lead[language]}${(language === "zh" ? zh : en).join("").trim()}`;
}

function reconciliationRow(row: ReconciliationContext["accounts"][number], language: DemoLanguage) {
  const balanced = units(row.difference) === 0n;
  const [difference, trade] = [grouped(row.difference), grouped(row.tradeDifference)];
  return language === "zh"
    ? `${row.code} ${row.name}：明细账 ${grouped(row.subledger)}，总账 ${grouped(row.gl)}，${balanced ? "差异为 0" : `差异为 ${difference}（贸易差异 ${trade}）`}`
    : `${row.code} ${row.name}: subledger ${grouped(row.subledger)}, general ledger ${grouped(row.gl)}, ${balanced ? "the difference is 0" : `the difference is ${difference} (trade difference ${trade})`}`;
}

/** The answer limit less the lead and principles (D990). */
const accountsRoom: Record<DemoLanguage, number> = { zh: 1080, en: 940 };

function reconciliationText({ language, accounts }: ReconciliationContext): string {
  const empty: Text = {
    zh: "截止日没有控制科目余额。",
    en: "No control account has a balance at the cutoff.",
  };
  const rows = accounts.map((row) => reconciliationRow(row, language));
  const separator = language === "zh" ? "；" : "; ";
  const listed = `${demoFitted(rows, accountsRoom[language], separator, language)}${language === "zh" ? "。" : "."}`;
  return `${lead[language]}${rows.length ? listed : empty[language]}`;
}

const kindNames: Record<TradeItemContext["item"]["kind"], Text> = {
  invoice: { zh: "发票", en: "invoice" },
  credit: { zh: "贷项", en: "credit" },
  advance: { zh: "预收付款", en: "advance" },
  opening: { zh: "期初未结项", en: "opening item" },
};

function tradeItemText({ language, month, item }: TradeItemContext): string {
  const kind = kindNames[item.kind][language];
  const [original, open, settled] = [
    item.original.gross,
    item.remaining.gross,
    item.settledGross,
  ].map(grouped);
  const late =
    item.overdueDays && item.bucket
      ? { days: item.overdueDays, bucket: bucketNames[item.bucket] }
      : null;
  if (language === "zh") {
    const age = late
      ? `在 ${month} 逾期 ${late.days} 天（账龄 ${late.bucket.zh}）`
      : `在 ${month} 未逾期`;
    const due = item.dueDate ? `到期日 ${item.dueDate}，` : "";
    return `${lead.zh}这张${kind}原额 ${original}，未结 ${open} ${item.currency}；${due}${age}；已核销 ${item.settlementCount} 笔，合计 ${settled}。`;
  }
  const age = late
    ? `${late.days} days overdue in ${month} (${late.bucket.en})`
    : `not overdue in ${month}`;
  const due = item.dueDate ? `due ${item.dueDate}, ` : "";
  return `${lead.en}This ${kind} was ${original} and has ${open} ${item.currency} open; ${due}${age}; ${item.settlementCount} settlement(s) total ${settled}.`;
}

const principles: Record<"ageing" | "reconciliation" | "tradeItem", Text> = {
  ageing: {
    zh: "会计原理：谨慎性——逾期越久越难收回，账龄分析是估计坏账准备的依据；不同币种的金额不能直接相加。",
    en: "Accounting principles: prudence — the longer an amount is overdue, the less likely it is to be collected, so ageing underpins the bad-debt allowance; amounts in different currencies are never added together.",
  },
  reconciliation: {
    zh: "会计原理：总分类账与明细账平行登记——控制科目余额应等于其明细账合计，差异要查明来自期初、其他来源还是漏记。",
    en: "Accounting principles: parallel posting — a control account's balance equals the total of its subledger; any difference is traced to openings, other sources or missed postings.",
  },
  tradeItem: {
    zh: "会计原理：权责发生制——发票在赊销或赊购发生时确认应收应付，收付款只核销余额，不再确认收入或费用。",
    en: "Accounting principles: accrual basis — an invoice recognises the receivable or payable when the credit sale or purchase happens; payment only settles the balance and recognises no new revenue or expense.",
  },
};

function tradeText(context: AiInterpretContext): string | null {
  if (context.scope === "ageing") return ageingText(context);
  if (context.scope === "reconciliation") return reconciliationText(context);
  if (context.scope === "tradeItem") return tradeItemText(context);
  return null;
}

/**
 * AI-06 (D864): demo answers computed from the context's own numbers (the other scopes' demo text
 * is fixed); undefined for any other scope.
 */
export function demoTradeAnswer(context: AiInterpretContext): DemoAnswer | undefined {
  const text = tradeText(context);
  if (text === null) return undefined;
  const scope = context.scope as keyof typeof principles;
  return { text, principles: principles[scope][context.language] };
}
