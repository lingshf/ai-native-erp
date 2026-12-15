import { type PageText, pageText } from "../../management/page-text.ts";
import type { Language } from "../../ui/labels.ts";
import { type AccrualKey, accrualEn } from "./accrual-labels-en.ts";

// FG32-B (D1208, D1209) §9: the accruals tab's Chinese text and its text function.
export const accrualZh = {
  "accrual.list": "应计与冲回",
  "accrual.none": "还没有应计。",
  "accrual.new": "新建应计",
  "accrual.back": "返回应计列表",
  "accrual.loadMore": "加载更多",
  "accrual.loadFailed": "应计加载失败。",
  "accrual.invalidId": "这不是有效的应计编号。",
  "accrual.notFound": "本公司没有这笔应计。",
  "accrual.pendingCount": "待冲回 {count} 笔",
  "accrual.field.kind": "类型",
  "accrual.field.name": "名称",
  "accrual.field.basis": "依据",
  "accrual.field.amount": "金额",
  "accrual.field.period": "期间（YYYY-MM）",
  "accrual.field.balanceAccount": "应计余额科目",
  "accrual.field.plAccount": "损益科目",
  "accrual.kind.expense": "应计费用",
  "accrual.kind.revenue": "应计收入",
  "accrual.column.name": "名称",
  "accrual.column.kind": "类型",
  "accrual.column.period": "期间",
  "accrual.column.amount": "金额",
  "accrual.column.reversalDate": "冲回日",
  "accrual.column.status": "状态",
  "accrual.status.pending": "待冲回",
  "accrual.status.reversed": "已冲回",
  "accrual.status.voided": "已作废",
  "accrual.preview": "预览",
  "accrual.previewAgain": "重新预览",
  "accrual.edited": "预览后字段已修改，请重新预览。",
  "accrual.confirm": "确认",
  "accrual.accrualEntry": "计提凭证",
  "accrual.reversalEntry": "冲回凭证",
  "accrual.voidEntry": "作废凭证",
  "accrual.reversalLater": "冲回日 {date}，待该期间开放后生成",
  "accrual.reversalSource": "冲回来源：本笔计提",
  "accrual.entry.date": "日期",
  "accrual.entry.account": "科目",
  "accrual.entry.debit": "借方",
  "accrual.entry.credit": "贷方",
  "accrual.reverse": "生成冲回",
  "accrual.void": "作废",
  "accrual.cancel": "取消",
  "accrual.impact.title": "两期影响",
  "accrual.impact.when": "时点",
  "accrual.impact.profit": "损益",
  "accrual.impact.reversal": "{date}（次月 1 日）",
  "accrual.impact.note": "下月实际发票全额入账后，下月只留实际与估计的差额。",
  "accrual.error.kind": "请选择类型。",
  "accrual.error.name": "请填写名称（最多 80 字）。",
  "accrual.error.basis": "请填写依据（最多 200 字）。",
  "accrual.error.amount": "金额须大于 0，最多两位小数。",
  "accrual.error.currency_scale": "公司币种须为两位小数。",
  "accrual.error.period": "期间格式为 YYYY-MM。",
  "accrual.error.account_missing": "没有这个科目。",
  "accrual.error.account_inactive": "该科目已停用。",
  "accrual.error.account_manual": "该科目不允许手工记账。",
  "accrual.error.account_control": "该科目是其他模块的控制科目。",
  "accrual.error.account_kind": "该科目的类别与应计类型不符。",
  "accrual.error.account_duplicate": "两个科目不能相同。",
  "accrual.error.period_closed": "计提期间未开放。",
  "accrual.error.period_closed.reversalPeriod": "冲回期间已关闭。",
  "accrual.error.duplicate": "该期间已有同名应计。",
  "accrual.error.turnover_exceeded": "周转额度不足。",
  "accrual.error.stale": "预览后情况已变化，请重新预览。",
  "accrual.error.command_reused": "这次确认已用于另一个请求。",
  "accrual.error.already_settled": "这笔应计已冲回或作废。",
  "accrual.error.unknown": "请求被拒绝（{reason}）。",
} as const satisfies Record<AccrualKey, string>;

export type AccrualText = PageText<AccrualKey>;
export type { AccrualKey };

/** The tab's text function: its own keys, else the shared label. */
export const accrualText = (language: Language): AccrualText =>
  pageText({ zh: accrualZh, en: accrualEn }, language);

const isKey = (key: string): key is AccrualKey => key in accrualEn;

/** A refusal or issue as one sentence: by reason and field, by reason, else the bare reason. */
export function refusalText(t: AccrualText, reason: string, field?: string): string {
  const exact = `accrual.error.${reason}${field ? `.${field}` : ""}`;
  const general = `accrual.error.${reason}`;
  if (isKey(exact)) return t(exact);
  return isKey(general) ? t(general) : t("accrual.error.unknown", { reason });
}
