// FAMA-88 (D1336): the sale-and-leaseback page's Chinese text and its text function; the English
// text is sale-leaseback-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type SaleLeasebackKey, saleLeasebackEn } from "./sale-leaseback-labels-en.ts";

export const saleLeasebackZh = {
  "slb.title": "售后租回（卖方承租人）",
  "slb.description":
    "卖方将自有资产转让后再租回时，按转让是否属于销售，计算租回付款额现值、使用权资产、确认与保留的利得和会计分录；不属于销售时继续确认资产，收到的款项确认为金融负债。每个数字都可以手算复核。",
  "slb.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "slb.privacy":
    "发送给 AI：发送转让是否属于销售、资产账面价值与公允价值、转让价格、年租金、租回期与折现率，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "slb.teachingTitle": "教学提示",
  "slb.teachingSummary":
    "转让属于销售的，使用权资产按原账面价值中与租回保留的使用权有关的部分计量，只确认转让给出租人的权利有关的利得；不属于销售的，卖方继续确认该资产，收到的款项确认为金融负债。",
  "slb.inputs": "输入",
  "slb.group.transfer": "转让",
  "slb.group.leaseback": "租回",
  "slb.transfer": "转让是否属于销售",
  "slb.transfer.sale": "属于销售",
  "slb.transfer.notSale": "不属于销售",
  "slb.carryingAmount": "资产账面价值",
  "slb.fairValue": "资产公允价值",
  "slb.price": "转让价格",
  "slb.annualRent": "年租金（每年年末支付）",
  "slb.term": "租回期（年）",
  "slb.discountRate": "折现率（%）",
  "slb.sample": "载入教学样例 FA-43",
  "slb.explain": "解读售后租回",
  "slb.pending": "正在解读。",
  "slb.outOfScope": "不在本页范围，先修改输入",
  "slb.fixField": "先修正“{field}”。",
  "slb.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "slb.stale": "输入已更改，请重新解读",
  "slb.issue.required": "请填写。",
  "slb.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "slb.issue.range": "须在 {min} 到 {max} 之间。",
  "slb.rule.fair_value_below_carrying":
    "资产公允价值低于账面价值，须先按资产减值处理，不在本页范围，先修改输入",
  "slb.rule.leaseback_not_positive":
    "额外融资不少于租赁付款额现值，按市场条款计算的租回付款额现值不为正，不在本页范围，先修改输入",
  "slb.rule.leaseback_whole_asset":
    "按市场条款计算的租回付款额现值不低于资产公允价值，卖方几乎保留了全部权利，这通常说明转让不属于销售，不在本页范围，先修改输入",
  "slb.results": "计算结果",
  "slb.item": "项目",
  "slb.amount": "金额",
  "slb.account": "科目",
  "slb.debit": "借方",
  "slb.credit": "贷方",
  "slb.leasebackValue": "租回付款额现值",
  "slb.rightOfUse": "使用权资产与利得",
  "slb.journal": "会计分录",
  "slb.assetKept": "继续确认",
  "slb.notSaleNote": "本次不计算租赁付款额现值与使用权资产。",
  "slb.row.annuityFactor": "年金现值系数",
  "slb.row.presentValue": "租赁付款额现值",
  "slb.row.lessExtraFinancing": "减：额外融资（转让价格高于公允价值的部分）",
  "slb.row.addPrepaidRent": "加：预付租金（转让价格低于公允价值的部分）",
  "slb.row.marketValue": "按市场条款计算的租回付款额现值",
  "slb.row.carryingAmount": "资产账面价值",
  "slb.row.rightOfUseAsset": "使用权资产（账面价值 × 租回现值 ÷ 公允价值）",
  "slb.row.fairValue": "资产公允价值",
  "slb.row.lessCarryingAmount": "减：资产账面价值",
  "slb.row.totalGain": "处置利得总额",
  "slb.row.recognisedGain": "其中：确认的资产处置损益（转让给出租人的权利）",
  "slb.row.retainedGain": "其中：保留部分（不确认）",
  "slb.row.assetKept": "资产账面价值（继续确认）",
  "slb.row.financialLiability": "金融负债（收到的转让价款）",
  "slb.account.cash": "银行存款",
  "slb.account.rightOfUseAsset": "使用权资产",
  "slb.account.fixedAsset": "固定资产（账面价值）",
  "slb.account.leaseLiability": "租赁负债",
  "slb.account.extraFinancing": "长期应付款（额外融资）",
  "slb.account.disposalGain": "资产处置损益",
  "slb.account.financialLiability": "长期应付款（金融负债）",
  "slb.account.total": "合计",
  "slb.scope": "本页口径：",
  "slb.scope.transfer":
    "卖方（承租人）将自有资产转让给买方（出租人），再从买方租回。转让是否属于销售，按收入准则中控制权是否转移判断，由用户选择，本页不判断。",
  "slb.scope.notSale":
    "不属于销售：卖方继续确认被转让资产，账面价值不变；收到的转让价款确认为金融负债（长期应付款）。不确认使用权资产与处置利得。",
  "slb.scope.sale": "属于销售：",
  "slb.scope.sale.presentValue":
    "租回期内每年年末等额支付租金，按折现率折现，得到租赁付款额现值 L。年金现值系数按公式精确计算，页面显示四位小数；L 用精确系数计算，按分四舍五入，因此可能与“查表系数 × 租金”相差几分到几十元。",
  "slb.scope.sale.offMarket":
    "转让价格高于公允价值的部分是出租人提供的额外融资，确认为金融负债；低于公允价值的部分是预付租金，计入使用权资产。",
  "slb.scope.sale.marketValue":
    "由此得到按市场条款计算的租回付款额现值 M（高于时 L 减差额，低于时 L 加差额，相等时 M = L）。",
  "slb.scope.sale.rightOfUse": "使用权资产 = 资产账面价值 × M ÷ 公允价值，按分四舍五入。",
  "slb.scope.sale.gain":
    "处置利得总额 = 公允价值 − 账面价值，其中只确认转让给出租人的权利有关的部分（资产处置损益），其余属于租回保留的部分，不确认。",
  "slb.scope.sale.leaseLiability":
    "租赁负债：高于公允价值时为 M，额外融资另列为长期应付款；其余情形为 L。",
  "slb.scope.rounding":
    "金额以分计；舍入只有 L 与使用权资产两处，都为半分远离零（金额非负，即四舍五入）。确认的资产处置损益取分录的平衡数，因此分录借贷精确相等。",
  "slb.scope.initialOnly":
    "只算转让日的初始确认。后续的使用权资产折旧、租赁负债利息、金融负债按实际利率摊销都不在本页。",
  "slb.scope.left":
    "不涉及买方（出租人）的会计处理、期初付款、可变租赁付款额、资产减值与所得税影响。",
} as const satisfies Record<SaleLeasebackKey, string>;

export type SaleLeasebackText = PageText<SaleLeasebackKey>;
export type { SaleLeasebackKey };

/** The page's text function: its own keys, else the shared label. */
export const saleLeasebackPageText = (language: Language): SaleLeasebackText =>
  pageText({ zh: saleLeasebackZh, en: saleLeasebackEn }, language);
