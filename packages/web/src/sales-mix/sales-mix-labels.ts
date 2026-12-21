// FAMA-53 (D1174): the sales-mix page's Chinese text and its text function; the English text is
// sales-mix-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type SalesMixKey, salesMixEn } from "./sales-mix-labels-en.ts";

export const salesMixZh = {
  "sm.title": "多产品本量利",
  "sm.results": "计算结果",
  "sm.description":
    "把按固定销售组合销售的多种产品看作一个组合单位：由组合单位边际贡献 W 与售价 S 求保本的组合单位、各产品数量与销售额，以及实现目标利润所需的数量与销售额，每个数字都可以手算复核。",
  "sm.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "sm.privacy":
    "发送给 AI：发送你填的各产品单价、单位变动成本、组合数，固定成本、目标利润和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "sm.teachingTitle": "教学提示",
  "sm.teachingSummary":
    "W = Σ m ×（p − v），S = Σ m × p。W > 0 时，保本组合单位 = F / W，各产品保本量为其 m 倍，保本销售额 = F × S / W，只舍入一次，不由显示的数量再算。保本点依赖销售组合：组合改变，保本点随之改变。W ≤ 0 时不用这些公式：利润最高为 −F（W = 0 时任何销量都如此，W < 0 时在不卖时取得），所以 F > 0 时无法保本。",
  "sm.inputs": "输入",
  "sm.assume.products":
    "每行一种产品：单价 p、单位变动成本 v（元）与组合数 m（一个组合单位中该产品的件数，整数）；各产品共用一组固定成本 F，销售组合不变。",
  "sm.assume.rounding":
    "数量显示两位小数（不取整到整件），金额到分，比率为百分比两位小数，都四舍五入。",
  "sm.products": "产品",
  "sm.product": "产品 {n}",
  "sm.price": "单价 p",
  "sm.variableCost": "单位变动成本 v",
  "sm.mix": "组合数 m",
  "sm.add": "增加产品",
  "sm.remove": "删除产品 {n}",
  "sm.costs": "固定成本与目标",
  "sm.fixedCosts": "固定成本 F",
  "sm.targetProfit": "目标利润 T",
  "sm.targetNote": "目标利润留空表示只算保本。",
  "sm.sample": "载入教学样例 MA-22",
  "sm.explain": "解读多产品本量利",
  "sm.pending": "正在解读。",
  "sm.fixFields": "先修正输入",
  "sm.incomplete": "填完全部输入即显示结果。",
  "sm.stale": "输入已更改，请重新解读",
  "sm.issue.whole": "请输入整数。",
  "sm.issue.amount": "请输入数字，最多 2 位小数。",
  "sm.issue.range": "须在 {min} 到 {max} 之间。",
  "sm.byProduct": "各产品",
  "sm.figure.margin": "单位边际贡献 cm",
  "sm.figure.breakEvenUnits": "保本量",
  "sm.figure.targetUnits": "目标销售量",
  "sm.mixUnit": "组合单位",
  "sm.figure.compositeMargin": "组合单位边际贡献 W",
  "sm.figure.compositePrice": "组合单位售价 S",
  "sm.figure.ratio": "加权边际贡献率",
  "sm.figure.breakEvenComposite": "保本组合单位",
  "sm.figure.breakEvenRevenue": "保本销售额",
  "sm.figure.targetComposite": "目标组合单位",
  "sm.figure.targetRevenue": "目标销售额",
} as const satisfies Record<SalesMixKey, string>;

export type SalesMixText = PageText<SalesMixKey>;
export type { SalesMixKey };

/** The page's text function: its own keys, else the shared label. */
export const salesMixText = (language: Language): SalesMixText =>
  pageText({ zh: salesMixZh, en: salesMixEn }, language);
