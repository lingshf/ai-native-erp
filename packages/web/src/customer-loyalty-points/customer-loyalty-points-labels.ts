// FAMA-92 (D1347): the loyalty-points page's Chinese text and its text function; the English
// text is customer-loyalty-points-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type CustomerLoyaltyPointsKey,
  customerLoyaltyPointsEn,
} from "./customer-loyalty-points-labels-en.ts";

export const customerLoyaltyPointsZh = {
  "clp.title": "奖励积分",
  "clp.description":
    "由合同价款、商品单独售价与授予积分的数量、单价和预计兑换率，把交易价格分摊到商品与奖励积分，再按兑换进度确认积分收入并给出合同负债期末余额。每个数字都可以手算复核。",
  "clp.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "clp.privacy":
    "发送给 AI：发送合同价款、商品单独售价、授予与兑换的积分、每积分单独售价、预计兑换率与以前期间已确认的积分收入，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "clp.teachingTitle": "教学提示",
  "clp.teachingSummary":
    "奖励积分是单项履约义务：交易价格按单独售价的相对比例分摊，分摊至积分的部分在积分兑换前是合同负债。",
  "clp.inputs": "输入",
  "clp.group.contract": "合同与分摊",
  "clp.group.redemption": "期末兑换",
  "clp.contractPrice": "合同价款",
  "clp.goodsStandalonePrice": "商品单独售价",
  "clp.pointsGranted": "授予积分数",
  "clp.pointValue": "每积分单独售价",
  "clp.expectedRedemptionRate": "预计兑换率（%）",
  "clp.pointsRedeemed": "截至期末累计已兑换积分",
  "clp.expectedTotalRedemption": "期末预计兑换积分总数",
  "clp.priorPointsRevenue": "以前期间已确认的积分收入",
  "clp.sample": "载入教学样例 FA-45",
  "clp.explain": "解读奖励积分",
  "clp.pending": "正在解读。",
  "clp.outOfScope": "不在本页范围，先修改输入",
  "clp.fixField": "先修正“{field}”。",
  "clp.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "clp.stale": "输入已更改，请重新解读",
  "clp.issue.required": "请填写。",
  "clp.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "clp.issue.whole": "请输入整数，最多 20 个字符。",
  "clp.issue.range": "须在 {min} 到 {max} 之间。",
  "clp.rule.expected_exceeds_granted": "期末预计兑换积分总数超过授予积分数，先修改输入",
  "clp.rule.redeemed_exceeds_expected": "累计已兑换积分超过期末预计兑换积分总数，先修改输入",
  "clp.rule.prior_exceeds_cumulative":
    "以前期间已确认的积分收入超过累计应确认的积分收入，本页不处理收入冲回，先修改输入",
  "clp.results": "计算结果",
  "clp.allocation": "交易价格分摊",
  "clp.item": "项目",
  "clp.col.standalone": "单独售价",
  "clp.col.ratio": "分摊比例（%）",
  "clp.col.allocated": "分摊的交易价格",
  "clp.row.goods": "商品",
  "clp.row.points": "奖励积分",
  "clp.row.total": "合计",
  "clp.revenue": "积分收入与合同负债",
  "clp.amount": "金额",
  "clp.row.cumulativeRevenue": "累计应确认的积分收入",
  "clp.row.priorRevenue": "减：以前期间已确认的积分收入",
  "clp.row.currentRevenue": "本期确认的积分收入",
  "clp.row.pointsAllocated": "分摊至积分的交易价格",
  "clp.row.lessCumulative": "减：累计应确认的积分收入",
  "clp.row.contractLiability": "合同负债期末余额",
  "clp.rounding":
    "各值由精确值分别舍入，分摊表两行相加可能与合计相差 0.01，合同负债可能与上两行相减相差 0.01。",
  "clp.scope": "本页口径：",
  "clp.scope.obligations": "合同只有两项履约义务：商品与奖励积分；商品在销售时交付。",
  "clp.scope.pointsPrice":
    "积分的单独售价 = 授予积分数 × 每积分单独售价 × 预计兑换率，本页不另行估计。",
  "clp.scope.cumulative":
    "积分收入按“已兑换积分 ÷ 预计兑换总数”的比例累计计算，预计兑换总数变化时在本期一次调整（本期 = 累计 − 以前期间已确认）。",
  "clp.scope.prior":
    "以前期间已确认的积分收入由用户输入，不得超过本期末累计应确认的积分收入；本页不处理收入冲回。",
  "clp.scope.excluded": "本页不处理积分有效期、合同变更与积分转让，也不生成凭证。",
  "clp.scope.rounding":
    "每个值由精确值各自舍入一次：分摊表两行相加可能与合计相差 0.01，两行比例相加可能与 100.00 相差 0.01，合同负债可能与“分摊至积分 − 累计收入”的显示值相差 0.01；论断按精确值判定。",
} as const satisfies Record<CustomerLoyaltyPointsKey, string>;

export type CustomerLoyaltyPointsText = PageText<CustomerLoyaltyPointsKey>;
export type { CustomerLoyaltyPointsKey };

/** The page's text function: its own keys, else the shared label. */
export const customerLoyaltyPointsPageText = (language: Language): CustomerLoyaltyPointsText =>
  pageText({ zh: customerLoyaltyPointsZh, en: customerLoyaltyPointsEn }, language);
