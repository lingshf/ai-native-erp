import type { LedgerAccountContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;

// AI-25 (D1088): opening and closing first, then the totals and row count, then the excerpt and
// what it is — the first rows of the snapshot. It never generalises from the excerpt to the month.

// Dates are written in words: Chrome may break "2026-01-10" after a hyphen on a 390 px screen.
const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const parts = (date: string) => date.split("-").map(Number) as [number, number, number?];
const zhMonth = (month: string) => `${parts(month)[0]}年${parts(month)[1]}月`;
const enMonth = (month: string) => `${monthNames[parts(month)[1] - 1]} ${parts(month)[0]}`;
const zhDay = (date: string) => `${parts(date)[1]}月${parts(date)[2]}日`;
const enDay = (date: string) => `${monthNames[parts(date)[1] - 1]} ${parts(date)[2]}`;

const stageNames = {
  zh: { unadjusted: "调整前", adjusted: "调整后", postClosing: "结账后" },
  en: { unadjusted: "unadjusted", adjusted: "adjusted", postClosing: "post-closing" },
} as const;

function zhText(context: LedgerAccountContext) {
  const { account, month, stage, currency, total, excerpt } = context;
  const lines = excerpt.map(
    (row) => `${zhDay(row.date)} 借方 ${row.debit}，贷方 ${row.credit}，余额 ${row.balance}`,
  );
  return [
    "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
    `科目 ${account.code} ${account.name}，${zhMonth(month)}（${stageNames.zh[stage]}），金额单位 ${currency}：`,
    `期初余额 ${context.opening}，期末余额 ${context.closing}。`,
    `本月借方合计 ${context.debit}，贷方合计 ${context.credit}，共 ${total} 行`,
    context.filtered ? "（按维度筛选后）。" : "。",
    excerpt.length === 0
      ? "这个快照没有明细行，摘录为空。"
      : `摘录：${lines.join("；")}。摘录只是前 ${excerpt.length} 行，不能据此推断本月其余各行。`,
  ].join("");
}

function enText(context: LedgerAccountContext) {
  const { account, month, stage, currency, total, excerpt } = context;
  const lines = excerpt.map(
    (row) => `${enDay(row.date)} Dr ${row.debit}, Cr ${row.credit}, balance ${row.balance}`,
  );
  return [
    "Demo interpretation: a demo template with these numbers filled in, not a real analysis. ",
    `Account ${account.code} ${account.name}, ${enMonth(month)} (${stageNames.en[stage]}), in ${currency}: `,
    `opening balance ${context.opening}, closing balance ${context.closing}. `,
    `Debits total ${context.debit} and credits ${context.credit} over ${total} rows`,
    context.filtered ? " (dimension filter on). " : ". ",
    excerpt.length === 0
      ? "This snapshot has no rows, so the excerpt is empty."
      : `Excerpt: ${lines.join("; ")}. The excerpt is just the first ${excerpt.length} rows; it says nothing about the other rows of the month.`,
  ].join("");
}

export function demoLedgerAccount(context: LedgerAccountContext): Script {
  return {
    zh: {
      text: zhText(context),
      principles:
        "会计原理：明细账按日期逐笔记录一个科目的借贷发生额。本页的余额不分科目方向，一律带符号按“期初 + 借方 − 贷方”计算，所以负数就是贷方余额（收入、负债、权益类科目通常为负）。",
    },
    en: {
      text: enText(context),
      principles:
        "Accounting principles: a ledger account lists one account's debits and credits by date. This page signs each balance the same way, opening + debits − credits, whatever the account's normal side, so a negative balance is a credit balance (usual for revenue, liability and equity accounts).",
    },
  };
}
