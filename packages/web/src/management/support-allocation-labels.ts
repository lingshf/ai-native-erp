// FAMA-42 (D1120): the support allocation page's Chinese text and its text function; the English
// text is support-allocation-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "./page-text.ts";
import { type SupportKey, supportAllocationEn } from "./support-allocation-labels-en.ts";

export const supportAllocationZh = {
  "support.title": "辅助生产费用分配",
  "support.description":
    "把机修、供电、蒸汽等辅助生产部门的费用分到基本生产部门：同一组输入并排算出直接分配法、顺序分配法与交互分配法的结果，看清三种方法为什么不同，每个数字都可以手算复核。",
  "support.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "support.privacy":
    "发送给 AI：发送你填的各辅助生产部门的费用、服务比例、基本生产部门个数和本页计算结果。不发部门名称、公司名称、科目余额、凭证、台账数据与样例编号。",
  "support.teachingTitle": "教学提示",
  "support.teachingSummary":
    "直接分配法忽略辅助部门之间的相互服务；顺序分配法按输入顺序分配，向已分配完的部门提供的服务不再计入；交互分配法把相互服务全部精确解出。三种方法分给基本生产部门的合计都等于辅助生产费用合计。",
  "support.inputs": "输入",
  "support.orderNote": "辅助生产部门的输入顺序就是顺序分配法的分配顺序，可用“上移”调整。",
  "support.services": "辅助生产部门（2–3 个）",
  "support.production": "基本生产部门（2–3 个）",
  "support.field.name": "名称（仅本页显示）",
  "support.field.cost": "本期费用",
  "support.field.share": "{from} → {to} %",
  "support.moveUp": "上移",
  "support.moveUpLabel": "上移 {code}",
  "support.remove": "删除 {code}",
  "support.addService": "添加辅助生产部门",
  "support.addProduction": "添加基本生产部门",
  "support.sample": "载入教学样例 MA-17",
  "support.issue.required": "请填写。",
  "support.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "support.issue.too_small": "不能小于 {min}。",
  "support.issue.too_large": "不能超过 {max}。",
  "support.issue.sum_not_100": "{code} 的服务比例合计须为 100.00 %。",
  "support.issue.production_share_required": "{code} 至少要向一个基本生产部门提供服务。",
  "support.results": "三种方法比较",
  "support.explain": "解读三种方法比较",
  "support.incomplete": "填完全部输入即显示结果。",
  "support.fixFields": "先修正输入",
  "support.pending": "正在解读。",
  "support.stale": "输入已更改，请重新解读",
  "support.column.department": "基本生产部门",
  "support.column.direct": "直接分配法",
  "support.column.stepDown": "顺序分配法",
  "support.column.reciprocal": "交互分配法",
  "support.total": "合计",
  "support.identity": "每种方法分给基本生产部门的合计都是 {total}，等于辅助生产费用合计。",
  "support.direct.title": "直接分配法",
  "support.direct":
    "每个辅助部门的费用只按它向基本生产部门提供服务的比例分配，辅助部门之间的相互服务全部忽略。",
  "support.stepDown.title": "顺序分配法",
  "support.stepDown":
    "按 {order} 的顺序：每一步的待分配额 = 本部门费用 + 前面各步分给它的金额，按它向排在后面的辅助部门与全部基本生产部门的比例分配。",
  "support.stepDown.pool": "{code} 待分配 {pool}",
  "support.stepDown.ignored": "{code} 向已分配完的部门提供的 {share} % 不再计入。",
  "support.reciprocal.title": "交互分配法（代数法）",
  "support.reciprocal":
    "精确解 Tᵢ = cᵢ + Σ Tⱼ × sⱼᵢ，再把交互后的费用按比例分给基本生产部门，只舍入一次。",
  "support.reciprocal.totalCost": "{code} 交互后总成本 {amount}",
  "support.reciprocal.note": "交互后总成本含相互服务的重复计算，不求合计。",
  "support.rounding": "金额以分计；分不尽的几分按余数从大到小各加 1 分，余数相同按输入顺序。",
} as const satisfies Record<SupportKey, string>;

export type SupportText = PageText<SupportKey>;
export type { SupportKey };

/** The page's text function: its own keys, else the shared label. */
export const supportAllocationText = (language: Language): SupportText =>
  pageText({ zh: supportAllocationZh, en: supportAllocationEn }, language);
