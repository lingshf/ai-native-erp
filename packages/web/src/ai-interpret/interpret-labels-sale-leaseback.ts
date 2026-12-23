// FAMA-88 (D1336): the `saleLeaseback` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const saleLeasebackInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送转让是否属于销售、资产账面价值与公允价值、转让价格、年租金、租回期与折现率，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 7 项输入原文；服务端重算的结果：属于销售时的年金现值系数、租赁付款额现值、额外融资或预付租金、按市场条款计算的租回付款额现值、使用权资产、处置利得总额及其中确认与保留的部分、租赁负债与分录合计，不属于销售时的金融负债与分录合计，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: whether the transfer is a sale, the asset's carrying amount and fair value, the sale price, the annual rent, the leaseback term and the discount rate, and this page's results",
    detail:
      "Your question, the teaching flag and language; the seven inputs as typed; recomputed on the server: for a sale, the annuity factor, the lease present value, the extra financing or prepaid rent, the market-terms lease value, the right-of-use asset, the total gain with its recognised and retained parts, the lease liability and the entry total; without a sale, the financial liability and the entry total; and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
