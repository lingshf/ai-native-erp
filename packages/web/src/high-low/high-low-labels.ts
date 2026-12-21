// FAMA-51 (D1166): the high-low page's Chinese text and its text function; the English text is
// high-low-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type HighLowKey, highLowEn } from "./high-low-labels-en.ts";

export const highLowZh = {
  "hl.title": "高低点法",
  "hl.results": "计算结果",
  "hl.description":
    "按业务量最高、最低的两期，把混合成本拆成 y = a + b·x：b 为单位变动成本，a 为固定成本，并可预测某一业务量下的成本，每个数字都可以手算复核。",
  "hl.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "hl.privacy":
    "发送给 AI：发送你填的各期业务量与成本、预测业务量和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "hl.teachingTitle": "教学提示",
  "hl.teachingSummary":
    "高低点按业务量选取，不按成本。b = (y高 − y低) / (x高 − x低)，a = y高 − b·x高；预测 y0 = a + b·x0 用未舍入的 a、b 算出，只舍入一次。预测业务量超出观测范围属外推；b ≤ 0 或 a < 0 说明这两期不能代表成本性态。",
  "hl.inputs": "输入",
  "hl.assume.periods":
    "每行是一期的业务量 x（整数，如机器工时）与该期混合成本总额 y（元）；各期属于同一相关范围、同一成本结构。",
  "hl.assume.points":
    "只取业务量最高与最低的两期；其余各期只用于判断高低点是否也是成本最高、最低的两期，以及预测的相关范围。",
  "hl.assume.rounding": "b 显示四位小数，a 与预测成本显示到分，都四舍五入。",
  "hl.periods": "观测期",
  "hl.period": "第 {n} 期",
  "hl.activity": "业务量 x",
  "hl.cost": "成本总额 y",
  "hl.add": "增加一期",
  "hl.remove": "删除第 {n} 期",
  "hl.forecastGroup": "预测",
  "hl.forecast": "预测业务量 x0",
  "hl.forecastNote": "留空表示不预测。",
  "hl.sample": "载入教学样例 MA-21",
  "hl.explain": "解读高低点法",
  "hl.pending": "正在解读。",
  "hl.fixFields": "先修正输入",
  "hl.incomplete": "填完全部输入即显示结果。",
  "hl.stale": "输入已更改，请重新解读",
  "hl.issue.whole": "请输入整数。",
  "hl.issue.amount": "请输入数字，最多 2 位小数。",
  "hl.issue.range": "须在 {min} 到 {max} 之间。",
  "hl.tieHighest": "第 {rows} 期业务量并列最高。",
  "hl.tieLowest": "第 {rows} 期业务量并列最低。",
  "hl.tieNote": "高点与低点须各为唯一一期，不出结果。",
  "hl.points": "高低点",
  "hl.high": "高点",
  "hl.low": "低点",
  "hl.figure.period": "期",
  "hl.breakdown": "成本分解",
  "hl.figure.variableRate": "单位变动成本 b",
  "hl.figure.fixedCost": "固定成本 a",
  "hl.figure.forecastCost": "预测成本 y0",
} as const satisfies Record<HighLowKey, string>;

export type HighLowText = PageText<HighLowKey>;
export type { HighLowKey };

/** The page's text function: its own keys, else the shared label. */
export const highLowText = (language: Language): HighLowText =>
  pageText({ zh: highLowZh, en: highLowEn }, language);
