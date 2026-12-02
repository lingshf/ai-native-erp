// FAMA-06 (D862): the departmental P&L page's text, downloaded with its lazy chunk. The entry
// adds only the navigation label `shell.segments`.
import { MasterDataFailure } from "../master-data-client.ts";
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "./page-text.ts";

export const segmentsEn = {
  "seg.title": "Allocation and departmental P&L",
  "seg.description":
    "Revenue, expense and profit of the month by one dimension, and a journal candidate that allocates one department's costs. Nothing is saved here.",
  "seg.teachingTitle": "Teaching note",
  "seg.teaching":
    "Each column gathers the revenue and expense posted with that value; “Unassigned” holds the rest, so the columns plus it equal the income statement. Allocation moves a service department's cost to the departments it serves in proportion to a driver such as headcount; company profit does not change.",
  "seg.month": "Month",
  "seg.dimension": "Dimension",
  "seg.moreDimensions": "Load more dimensions",
  "seg.listFailed": "The rest of this list could not be loaded; what is shown can still be used.",
  "seg.noDimension": "This company has no dimensions yet. Add one under Dimensions first.",
  "seg.caption": "{dimension} · {month} ({currency})",
  "seg.item": "Item",
  "seg.revenue": "Revenue",
  "seg.expense": "Expense",
  "seg.profit": "Profit",
  "seg.unassigned": "Unassigned",
  "seg.total": "Total",
  "seg.inactive": "(inactive)",
  "seg.explain": "AI interpret this P&L",
  "seg.allocate": "Allocate a department's cost",
  "seg.allocateHint":
    "Moves the source department's balance on one expense account to the targets in proportion to their drivers. Leave a driver blank to skip that department.",
  "seg.account": "Expense account",
  "seg.moreAccounts": "Load more accounts",
  "seg.source": "Source department",
  "seg.targets": "Targets and drivers",
  "seg.driver": "Driver for {value}",
  "seg.needTargets": "Enter a driver for at least two departments.",
  "seg.propose": "Propose journal",
  "seg.proposing": "Calculating…",
  "seg.candidate": "Candidate for {source} · {month} (not saved)",
  "seg.lineAccount": "Account",
  "seg.lineValue": "Department",
  "seg.debit": "Debit",
  "seg.credit": "Credit",
  "seg.fill": "Fill into a journal (not saved)",
  "seg.issue.too_many_values":
    "This dimension has more than 50 values; the table shows at most 50.",
  "seg.issue.not_expense_account": "Account {field} is not an expense account.",
  "seg.issue.too_many_targets": "At most 50 target departments.",
  "seg.issue.source_in_targets": "{field} is the source and cannot also be a target.",
  "seg.issue.duplicate_target": "{field} is listed twice.",
  "seg.issue.driver_not_positive": "Each driver must be greater than 0.",
  "seg.issue.unknown_value": "{field} is not a value of this dimension.",
  "seg.issue.reference":
    "{field} cannot be posted at the end of this month (deactivated or outside its dates).",
  "seg.issue.nothing_to_allocate":
    "{field} has no balance on this account in the month; there is nothing to allocate.",
} as const;

export const segmentsZh = {
  "seg.title": "分摊与部门损益",
  "seg.description":
    "按一个维度列出本月收入、费用和利润，并生成分摊某部门费用的凭证候选。本页不保存任何数据。",
  "seg.teachingTitle": "教学说明",
  "seg.teaching":
    "每列汇总记在该维度值上的收入和费用；没有填部门的归入“未分配”，各列加上它等于利润表。费用分摊按人数等动因把服务部门的费用转给受益部门，公司总利润不变。",
  "seg.month": "月份",
  "seg.dimension": "维度",
  "seg.moreDimensions": "加载更多维度",
  "seg.listFailed": "列表其余部分未能加载；已列出的仍可使用。",
  "seg.noDimension": "这家公司还没有维度，请先在“维度”页添加。",
  "seg.caption": "{dimension} · {month}（{currency}）",
  "seg.item": "项目",
  "seg.revenue": "收入",
  "seg.expense": "费用",
  "seg.profit": "利润",
  "seg.unassigned": "未分配",
  "seg.total": "合计",
  "seg.inactive": "（已停用）",
  "seg.explain": "让 AI 解读部门损益",
  "seg.allocate": "分摊部门费用",
  "seg.allocateHint":
    "把来源部门在一个费用科目上的本月余额按动因比例转给目标部门。动因留空表示不参与分摊。",
  "seg.account": "费用科目",
  "seg.moreAccounts": "加载更多科目",
  "seg.source": "来源部门",
  "seg.targets": "目标部门与动因",
  "seg.driver": "{value} 的动因",
  "seg.needTargets": "请至少为两个部门填写动因。",
  "seg.propose": "生成凭证候选",
  "seg.proposing": "正在计算…",
  "seg.candidate": "{source} · {month} 的分摊凭证候选（未保存）",
  "seg.lineAccount": "科目",
  "seg.lineValue": "部门",
  "seg.debit": "借方",
  "seg.credit": "贷方",
  "seg.fill": "填入凭证（不保存）",
  "seg.issue.too_many_values": "该维度超过 50 个值，表格至多显示 50 个。",
  "seg.issue.not_expense_account": "科目 {field} 不是费用科目。",
  "seg.issue.too_many_targets": "目标部门至多 50 个。",
  "seg.issue.source_in_targets": "{field} 是来源部门，不能同时作为目标。",
  "seg.issue.duplicate_target": "{field} 重复。",
  "seg.issue.driver_not_positive": "每个动因都必须大于 0。",
  "seg.issue.unknown_value": "{field} 不是这个维度的值。",
  "seg.issue.reference": "{field} 在本月末不可记账（已停用或不在有效期内）。",
  "seg.issue.nothing_to_allocate": "{field} 本月在该科目上没有余额，无可分摊。",
} as const satisfies Record<keyof typeof segmentsEn, string>;

export type SegmentsKey = keyof typeof segmentsEn;
export type SegmentsText = PageText<SegmentsKey>;

export const segmentsText = (language: Language): SegmentsText =>
  pageText({ zh: segmentsZh, en: segmentsEn }, language);

const issueKeys = new Set(Object.keys(segmentsEn).filter((key) => key.startsWith("seg.issue.")));

/** The text for an `api.error.ma.<rule>` key, or null for any other error. */
export function issueKey(messageKey: string | undefined): SegmentsKey | null {
  const key = `seg.issue.${messageKey?.replace(/^api\.error\.ma\./u, "")}`;
  return issueKeys.has(key) ? (key as SegmentsKey) : null;
}

/**
 * What a failed request says: the first `ma` rule with its field resolved by `field` (a request
 * path such as `targets.1.value` to the code the user chose), else the generic error.
 */
export function failureText(
  error: unknown,
  t: SegmentsText,
  field: (path: string) => string = () => "",
): string {
  const first = error instanceof MasterDataFailure ? error.detail?.fieldErrors[0] : undefined;
  const key = issueKey(first?.messageKey);
  return key && first ? t(key, { field: field(first.path) }) : t("master.error");
}
