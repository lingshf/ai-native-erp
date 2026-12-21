// FAMA-52 (D1173): the government-grant page's Chinese text and its text function; the English
// text is government-grant-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type GovernmentGrantKey, governmentGrantEn } from "./government-grant-labels-en.ts";

export const governmentGrantZh = {
  "gg.title": "政府补助",
  "gg.results": "计算结果",
  "gg.description":
    "与资产相关的政府补助按总额法（递延收益随折旧分期转入损益）与净额法（补助冲减资产账面价值）逐年对照，每个数字都可以手算复核。",
  "gg.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "gg.privacy":
    "发送给 AI：发送你填的原价、残值、年限与补助金额和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "gg.teachingTitle": "教学提示",
  "gg.teachingSummary":
    "按精确金额，两种方法每年对利润的影响相同：折旧 − 摊销 = 净额法折旧，只是列报不同。补助以应折旧金额为上限，覆盖全部应折旧金额时净额法下不再计提折旧。按分舍入时个别年度可差一两分，总额法某年净影响甚至可为 −0.01 元，但合计永远相等。",
  "gg.inputs": "输入",
  "gg.assume.asset":
    "一项固定资产、一笔取得资产时一次收到的补助；资产取得当年年初开始折旧，按年直线法。",
  "gg.assume.methods":
    "总额法：按原价 − 残值折旧，补助以同一年限、同一进度摊销；净额法：按原价 − 残值 − 补助折旧。",
  "gg.assume.rounding":
    "每年金额用累计舍入：第 k 年 = round(k·X / n) − round((k − 1)·X / n)，四舍五入，各年合计恰为 X。",
  "gg.cost": "资产原价 C",
  "gg.residual": "预计净残值 R",
  "gg.life": "使用年限 n（年）",
  "gg.grant": "补助金额 G",
  "gg.sample": "载入教学样例 FA-26",
  "gg.explain": "解读政府补助",
  "gg.pending": "正在解读。",
  "gg.fixFields": "先修正输入",
  "gg.incomplete": "填完全部输入即显示结果。",
  "gg.stale": "输入已更改，请重新解读",
  "gg.issue.whole": "请输入整数。",
  "gg.issue.amount": "请输入数字，最多 2 位小数。",
  "gg.issue.range": "须在 {min} 到 {max} 之间。",
  "gg.issue.residual": "须不小于 0.00 且小于原价。",
  "gg.issue.exceeds": "补助不能超过原价 − 残值。",
  "gg.schedule": "逐年对照",
  "gg.year": "年度",
  "gg.yearN": "第 {n} 年",
  "gg.total": "合计",
  "gg.grossDepreciation": "总额法折旧",
  "gg.release": "递延收益摊销",
  "gg.grossNet": "总额法净影响",
  "gg.netDepreciation": "净额法折旧",
  "gg.difference": "差额",
} as const satisfies Record<GovernmentGrantKey, string>;

export type GovernmentGrantText = PageText<GovernmentGrantKey>;
export type { GovernmentGrantKey };

/** The page's text function: its own keys, else the shared label. */
export const governmentGrantText = (language: Language): GovernmentGrantText =>
  pageText({ zh: governmentGrantZh, en: governmentGrantEn }, language);
