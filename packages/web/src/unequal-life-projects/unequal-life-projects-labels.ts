// FAMA-97 (D1362): the unequal-life projects page's Chinese text and its text function; the
// English text is unequal-life-projects-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type UnequalLifeProjectsKey,
  unequalLifeProjectsEn,
} from "./unequal-life-projects-labels-en.ts";

export const unequalLifeProjectsZh = {
  "ulp.title": "寿命期不同的互斥项目",
  "ulp.description":
    "本页比较两个寿命期不同的互斥项目：分别算出净现值与等额年金，并把两个项目重复投资到共同年限后再算净现值；两种方法的排序相同。",
  "ulp.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "ulp.privacy":
    "发送给 AI：发送两个项目的原始投资、每年现金净流量、寿命与资本成本，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "ulp.teachingTitle": "教学提示",
  "ulp.inputs": "输入",
  "ulp.assume.units": "两个寿命为整数（年），其余最多 2 位小数，都不带符号。",
  "ulp.projectA": "项目 A",
  "ulp.projectB": "项目 B",
  "ulp.discounting": "折现",
  "ulp.investmentA": "项目 A 原始投资",
  "ulp.annualCashFlowA": "项目 A 每年现金净流量",
  "ulp.lifeA": "项目 A 寿命（年）",
  "ulp.investmentB": "项目 B 原始投资",
  "ulp.annualCashFlowB": "项目 B 每年现金净流量",
  "ulp.lifeB": "项目 B 寿命（年）",
  "ulp.discountRate": "资本成本（%）",
  "ulp.sample": "载入教学样例 MA-45",
  "ulp.explain": "解读寿命期不同的互斥项目",
  "ulp.pending": "正在解读。",
  "ulp.outOfScope": "不在本页范围，先修改输入",
  "ulp.fixField": "先修正“{field}”。",
  "ulp.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "ulp.stale": "输入已更改，请重新解读",
  "ulp.issue.required": "请填写。",
  "ulp.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "ulp.issue.whole": "请输入整数，最多 20 个字符。",
  "ulp.issue.range": "须在 {min} 到 {max} 之间。",
  "ulp.rule.same_life": "两个项目寿命相同，直接比较净现值，超出本页范围，先修改输入",
  "ulp.results": "计算结果",
  "ulp.commonLife": "共同年限：{years} 年",
  "ulp.table": "等额年金与共同年限",
  "ulp.col.item": "项目",
  "ulp.col.projectA": "项目 A",
  "ulp.col.projectB": "项目 B",
  "ulp.row.annuityFactor": "年金现值系数",
  "ulp.row.netPresentValue": "净现值",
  "ulp.row.equivalentAnnuity": "等额年金",
  "ulp.row.timesInvested": "共同年限内投资次数",
  "ulp.row.commonPeriodValue": "共同年限净现值",
  "ulp.rounding":
    "各值由精确值分别舍入一次；论断按精确值判定：净现值显示为 0.00 时可能略大于或小于零，两个等额年金显示相同时仍可能有高低。",
  "ulp.simplified": "教学简化：",
  "ulp.simplified.exclusive": "两个项目互斥，只能选一个；",
  "ulp.simplified.cashFlow":
    "每个项目在开始时一次投入原始投资，此后每年年末的现金净流量相等，寿命期末没有残值；",
  "ulp.simplified.rate": "两个项目按同一资本成本折现；",
  "ulp.simplified.commonLife":
    "共同年限取两个寿命的最小公倍数，假设每个项目都能按原样重复投资，现金流量不变；",
  "ulp.simplified.reject":
    "两个项目的净现值都小于零时都不可取；寿命相同的互斥项目直接比较净现值，不在本页；",
  "ulp.simplified.journal": "本页不生成凭证；",
  "ulp.simplified.exact": "每个值由精确值各自舍入一次；论断按精确值判定。",
} as const satisfies Record<UnequalLifeProjectsKey, string>;

export type UnequalLifeProjectsText = PageText<UnequalLifeProjectsKey>;
export type { UnequalLifeProjectsKey };

/** The page's text function: its own keys, else the shared label. */
export const unequalLifeProjectsPageText = (language: Language): UnequalLifeProjectsText =>
  pageText({ zh: unequalLifeProjectsZh, en: unequalLifeProjectsEn }, language);
