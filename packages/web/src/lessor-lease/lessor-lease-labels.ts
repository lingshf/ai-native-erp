// FAMA-75 (D1309): the lessor-lease page's Chinese text and its text function; the English text
// is lessor-lease-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type LessorLeaseKey, lessorLeaseEn } from "./lessor-lease-labels-en.ts";

export const lessorLeaseZh = {
  "ll.title": "出租人租赁",
  "ll.results": "计算结果",
  "ll.description":
    "从出租人角度把一项租赁分为融资租赁或经营租赁，再计量租赁投资与逐期利息收入，或按直线法确认的租金收入；每个数字都可以手算复核。",
  "ll.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "ll.privacy":
    "发送给 AI：发送每期租金、租赁期、内含利率、未担保余值与使用寿命，以及本页计算结果。不发逐期表、公司名称、科目余额、凭证、台账数据与样例编号。",
  "ll.teachingTitle": "教学提示",
  "ll.teachingSummary":
    "租赁实质上转移了资产几乎全部风险和报酬的，出租人按融资租赁处理：确认租赁投资净额，逐期确认利息收入；否则为经营租赁，出租人保留资产并确认租金收入。",
  "ll.inputs": "输入",
  "ll.assume.scope":
    "本页从出租人角度，对一项按期末等额收租的租赁做分类并计量：租赁期 n 期，每期末收租金 P，租赁期满资产退回出租人，届时的未担保余值 U 归出租人；内含利率 r 为每期利率。",
  "ll.assume.values":
    "租赁收款额现值 PVp 为各期租金按 r 折成的现值；公允价值 FV 为 PVp 加 U 按 r 折成的现值。内含利率按定义使二者相等（本页假设无初始直接费用），所以本页不单独输入公允价值。",
  "ll.assume.tests":
    "分类（教学简化）：租赁期达到使用寿命的 75%（n ≥ 75% × L）或租赁收款额现值达到公允价值的 90%（PVp ≥ 90% × FV），任一条满足即为融资租赁，否则为经营租赁；不判断所有权转移、优惠购买选择权与专用资产。",
  "ll.assume.measure":
    "融资租赁：租赁投资总额 G = n × P + U，租赁投资净额 N = FV，未实现融资收益 UF = G − N，按实际利率法逐期确认为利息收入。经营租赁：每期按直线法确认租金收入 P，租赁期合计 n × P；本页不算折旧。",
  "ll.group.terms": "租赁条款",
  "ll.group.asset": "租赁资产",
  "ll.rent": "每期租金",
  "ll.periods": "租赁期（期）",
  "ll.ratePercent": "每期内含利率（%）",
  "ll.unguaranteedResidual": "未担保余值",
  "ll.usefulLife": "使用寿命（期）",
  "ll.sample": "载入教学样例 FA-38",
  "ll.explain": "解读出租人租赁",
  "ll.pending": "正在解读。",
  "ll.outOfScope": "不在本页范围，先修改输入",
  "ll.fixField": "先修正“{field}”。",
  "ll.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "ll.stale": "输入已更改，请重新解读",
  "ll.issue.required": "请填写。",
  "ll.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "ll.issue.whole": "请输入整数，最多 20 个字符。",
  "ll.issue.range": "须在 {min} 到 {max} 之间。",
  "ll.rule.term_exceeds_life": "租赁期长于使用寿命，先修改输入",
  "ll.item": "项目",
  "ll.value": "值",
  "ll.amount": "金额",
  "ll.classificationTable": "分类",
  "ll.row.receiptsPresentValue": "租赁收款额现值",
  "ll.row.fairValue": "公允价值",
  "ll.row.term": "租赁期标准",
  "ll.row.presentValue": "现值标准",
  "ll.row.classification": "分类",
  "ll.test.met": "满足",
  "ll.test.notMet": "不满足",
  "ll.class.finance": "融资租赁",
  "ll.class.operating": "经营租赁",
  "ll.investment": "租赁投资",
  "ll.row.grossInvestment": "租赁投资总额",
  "ll.row.netInvestment": "租赁投资净额",
  "ll.row.unearnedFinanceIncome": "未实现融资收益",
  "ll.rental": "租金收入",
  "ll.row.rent": "每期租金收入",
  "ll.row.totalRentalIncome": "租赁期合计",
  "ll.schedule": "利息收入分摊",
  "ll.col.period": "期",
  "ll.col.opening": "期初",
  "ll.col.interest": "利息收入",
  "ll.col.receipt": "收款",
  "ll.col.closing": "期末",
  "ll.total": "合计",
  "ll.lessee":
    "本页是出租人一方；承租人如何计量租赁负债见“租赁负债（承租人）”页（/lease-liability）。",
} as const satisfies Record<LessorLeaseKey, string>;

export type LessorLeaseText = PageText<LessorLeaseKey>;
export type { LessorLeaseKey };

/** The page's text function: its own keys, else the shared label. */
export const lessorLeasePageText = (language: Language): LessorLeaseText =>
  pageText({ zh: lessorLeaseZh, en: lessorLeaseEn }, language);
