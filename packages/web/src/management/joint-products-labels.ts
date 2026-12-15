// FAMA-44 (D1130): the joint products page's Chinese text and its text function; the English
// text is joint-products-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type JointKey, jointProductsEn } from "./joint-products-labels-en.ts";
import { type PageText, pageText } from "./page-text.ts";

export const jointProductsZh = {
  "joint.title": "联产品成本分配",
  "joint.description":
    "同一原料、同一工序在分离点同时产出几种主要产品：同一组输入并排算出实物数量法、分离点售价法与可变现净值法的联合成本分配，并判断每个产品应在分离点出售还是进一步加工，每个数字都可以手算复核。",
  "joint.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "joint.privacy":
    "发送给 AI：发送你填的联合成本、各产品的产量、单价与加工数据和本页计算结果。不发产品名称、公司名称、科目余额、凭证、台账数据与样例编号。",
  "joint.teachingTitle": "教学提示",
  "joint.teachingSummary":
    "三种方法用不同的权数分配同一笔联合成本，结果不同，但合计都等于联合成本。是否进一步加工只看增量：加工后收入减加工成本再减分离点售价。联合成本是沉没成本，不论用哪种方法分配，都与这个决策无关。",
  "joint.inputs": "输入",
  "joint.jointCost": "联合成本",
  "joint.products": "联产品（2–3 个）",
  "joint.furtherNote": "进一步加工的两项同填或同空；假定加工不改变产量。",
  "joint.field.name": "名称（仅本页显示）",
  "joint.field.quantity": "分离点产量",
  "joint.field.splitPrice": "分离点单价",
  "joint.field.furtherCost": "进一步加工成本",
  "joint.field.finalPrice": "加工后单价",
  "joint.remove": "删除 {code}",
  "joint.add": "添加联产品",
  "joint.sample": "载入教学样例 MA-18",
  "joint.issue.required": "请填写。",
  "joint.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "joint.issue.too_large": "不能超过 {max}。",
  "joint.issue.out_of_range": "须在 {min} 到 {max} 之间。",
  "joint.issue.quantity": "须为 {min} 到 {max} 的整数。",
  "joint.issue.further_incomplete": "加工成本与加工后单价须同填或同空。",
  "joint.issue.nrv_not_positive": "{code} 的可变现净值（产量 × 加工后单价 − 加工成本）须大于 0。",
  "joint.results": "三种方法比较",
  "joint.explain": "解读联产品分配与加工决策",
  "joint.incomplete": "填完全部输入即显示结果。",
  "joint.fixFields": "先修正输入",
  "joint.pending": "正在解读。",
  "joint.stale": "输入已更改，请重新解读",
  "joint.column.product": "产品",
  "joint.column.physical": "实物数量法",
  "joint.column.salesValue": "分离点售价法",
  "joint.column.netRealisable": "可变现净值法",
  "joint.total": "合计",
  "joint.identity": "每种方法分给各产品的合计都是 {total}，等于联合成本。",
  "joint.unitCosts": "单位成本",
  "joint.unitNote": "各方法分得金额 ÷ 分离点产量，四舍五入到分，只供显示。",
  "joint.decisions": "分离点出售还是进一步加工",
  "joint.column.nrv": "可变现净值",
  "joint.column.splitValue": "分离点售价",
  "joint.column.increment": "增量利润",
  "joint.column.choice": "决策",
  "joint.choice.process": "进一步加工",
  "joint.choice.sell": "分离点出售",
  "joint.choice.indifferent": "无差别",
  "joint.noDecision": "没有产品填了进一步加工数据，不作加工决策。",
  "joint.irrelevant":
    "增量利润 = 可变现净值 − 分离点售价。加工与否都不改变联合成本，所以它与加工决策无关。",
  "joint.methods": "三种方法怎样分配",
  "joint.method.physical": "实物数量法：按各产品的分离点产量分配。",
  "joint.method.salesValue": "分离点售价法：按产量 × 分离点单价分配。",
  "joint.method.netRealisable":
    "可变现净值法：按产量 × 加工后单价 − 加工成本分配；不加工的产品按分离点售价。",
  "joint.rounding": "金额以分计；分不尽的几分按余数从大到小各加 1 分，余数相同按输入顺序。",
} as const satisfies Record<JointKey, string>;

export type JointText = PageText<JointKey>;
export type { JointKey };

/** The page's text function: its own keys, else the shared label. */
export const jointProductsText = (language: Language): JointText =>
  pageText({ zh: jointProductsZh, en: jointProductsEn }, language);
