import type { BusinessEventContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Match = BusinessEventContext["matches"][number];

// AI-26 (D1092 §4): the chosen rule revision and account first, then why it won, then the
// entries. Every claim is decided by the context: "more specific than the others" only with more
// than one candidate, "party took part" only when the chosen party scope is not `all`, "posted"
// only when `hasGl`, and "records a quantity only" only for a statistics event with no plan.

const words = {
  zh: {
    intro: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
    operation: {
      cash_service: "收付款事件",
      "cash_service.cancel": "取消收付款事件",
      statistics: "统计事件",
      "clearing.match": "往来核销事件",
      journal: "手工分录事件",
    },
    direction: { receive: "收款", pay: "付款" },
    meaning: { cash: "现金方", offset: "对方" },
    object: { exact: "按对象精确匹配", group: "按对象所属组匹配", all: "通用规则，不限对象" },
    unpostedStatus: { pending: "尚未过账", failed: "转账失败", withdrawn: "已撤回" },
  },
  en: {
    intro:
      "Demo interpretation: a demo template with these numbers filled in, not a real analysis. ",
    operation: {
      cash_service: "cash service event",
      "cash_service.cancel": "cash service cancellation",
      statistics: "statistics event",
      "clearing.match": "clearing match",
      journal: "manual journal event",
    },
    direction: { receive: "receipt", pay: "payment" },
    meaning: { cash: "cash side", offset: "offset side" },
    object: {
      exact: "an exact object match",
      group: "an object group match",
      all: "a general rule for any object",
    },
    unpostedStatus: {
      pending: "not posted yet",
      failed: "transfer failed",
      withdrawn: "withdrawn",
    },
  },
} as const;

const monthNames = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
// Dates are written in words: Chrome may break "2026-01-10" after a hyphen on a 390 px screen.
const day = (date: string, language: DemoLanguage) => {
  const [year, month, dayOfMonth] = date.split("-").map(Number);
  return language === "zh"
    ? `${year}年${month}月${dayOfMonth}日`
    : `${monthNames[month - 1]} ${dayOfMonth}, ${year}`;
};

function unposted(context: BusinessEventContext, language: DemoLanguage) {
  const { status } = context;
  const phrases = words[language].unpostedStatus;
  return status === "failed" || status === "withdrawn" ? phrases[status] : phrases.pending;
}

function zhMatch(match: Match) {
  const { account, chosen, candidates } = match;
  const why =
    candidates.length > 1
      ? `共 ${candidates.length} 组候选，选中的规则在对象与往来方两个维度上都比其他候选更具体或相同`
      : "这是唯一命中的规则";
  const party = chosen.partyScope === "all" ? "" : "，往来方也参与了匹配";
  return `${words.zh.meaning[match.meaning]}用规则第 ${match.ruleRevision} 版，记入 ${account.code} ${account.name}；${why}，${words.zh.object[chosen.objectScope]}${party}。`;
}

function enMatch(match: Match) {
  const { account, chosen, candidates } = match;
  const why =
    candidates.length > 1
      ? `of ${candidates.length} candidates it is at least as specific as every other in object and party scope`
      : "it is the only matching rule";
  const party = chosen.partyScope === "all" ? "" : "; the party was matched too";
  return `The ${words.en.meaning[match.meaning]} uses rule revision ${match.ruleRevision}, account ${account.code} ${account.name}: ${why}, ${words.en.object[chosen.objectScope]}${party}. `;
}

function zhEntries(context: BusinessEventContext) {
  const { journals } = context;
  if (!journals.length)
    return context.statistics
      ? `统计数量 ${context.statistics.quantity}：只记数量、不生成总账分录。`
      : `核销 ${context.clearingLineCount ?? 0} 行未清项，没有新的计划分录。`;
  const state = context.hasGl
    ? `已生成 ${context.postedJournalCount} 张总账凭证`
    : unposted(context, "zh");
  const each = journals.map(
    (journal) =>
      `${journal.role === "reversal" ? "冲回" : "业务"}分录借方 ${journal.debit}、贷方 ${journal.credit}${journal.debit === journal.credit ? "，计划分录借贷相等" : ""}`,
  );
  const reversal = journals.some((journal) => journal.role === "reversal")
    ? "计划中有冲回分录。"
    : "";
  return `计划了 ${journals.length} 张分录，${state}。${each.join("；")}。${reversal}`;
}

function enEntries(context: BusinessEventContext) {
  const { journals } = context;
  if (!journals.length)
    return context.statistics
      ? `Quantity ${context.statistics.quantity}: it records a quantity only and makes no general ledger entry.`
      : `It clears ${context.clearingLineCount ?? 0} open lines and plans no new entry.`;
  const state = context.hasGl
    ? `${context.postedJournalCount} posted to the general ledger`
    : unposted(context, "en");
  const each = journals.map(
    (journal) =>
      `${journal.role === "reversal" ? "reversal" : "business"} entry Dr ${journal.debit}, Cr ${journal.credit}${journal.debit === journal.credit ? ", balanced in the plan" : ""}`,
  );
  const reversal = journals.some((journal) => journal.role === "reversal")
    ? " The plan includes a reversal entry."
    : "";
  const planned = `${journals.length} ${journals.length === 1 ? "entry" : "entries"} planned`;
  return `${planned}, ${state}. ${each.join("; ")}.${reversal}`;
}

function zhText(context: BusinessEventContext) {
  const cash = context.direction
    ? `，${words.zh.direction[context.direction]} ${context.amount} ${context.currency}`
    : "";
  const cancelled = context.status === "cancelled" ? "该事件后来已被取消。" : "";
  return [
    words.zh.intro,
    `${day(context.date, "zh")}的${words.zh.operation[context.operation]}${cash}。`,
    ...context.matches.map(zhMatch),
    zhEntries(context),
    cancelled,
  ].join("");
}

function enText(context: BusinessEventContext) {
  const cash = context.direction
    ? `, a ${words.en.direction[context.direction]} of ${context.amount} ${context.currency}`
    : "";
  const cancelled = context.status === "cancelled" ? " The event was later cancelled." : "";
  return [
    words.en.intro,
    `A ${words.en.operation[context.operation]} on ${day(context.date, "en")}${cash}. `,
    ...context.matches.map(enMatch),
    enEntries(context),
    cancelled,
  ].join("");
}

export function demoBusinessEvent(context: BusinessEventContext): Script {
  return {
    zh: {
      text: zhText(context),
      principles:
        "会计原理：过账规则把业务事件映射到科目；多条规则同时命中时，只有恰好一条在服务、往来两个方向都不低于其他各条（精确高于按组，按组高于通用），它才胜出，让特殊情况覆盖一般设置。若一条服务更具体、另一条往来更具体，或最具体的不止一条，预览报规则冲突，不会任选一条。计划分录只是预览，过账后才进入总账。",
    },
    en: {
      text: enText(context),
      principles:
        "Accounting principles: a rule wins only if it alone is at least as specific as every rival on both service and party, else preview reports a conflict; planned entries are a preview till posted.",
    },
  };
}
