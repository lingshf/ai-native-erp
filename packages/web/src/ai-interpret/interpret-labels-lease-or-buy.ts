// FAMA-77 (D1311): the `leaseOrBuy` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const leaseOrBuyInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送设备购置成本、税法折旧年限、租期、每年年末租金、期末残值变现收入、所得税税率、税前借款利率与残值折现率，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 8 项输入原文；服务端重算的结果：税后借款利率，年金现值系数，复利现值系数，每年折旧，每年折旧抵税，折旧抵税现值，租期末账面价值，残值变现利得，利得所得税，税后残值现金流，残值现值，购买的净成本现值，每年税后租金，税后租金现值，净租赁优势，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the purchase cost, tax depreciation life, lease term, annual rent, residual proceeds, income tax rate, pre-tax borrowing rate and residual discount rate, and this page's results",
    detail:
      "Your question, the teaching flag and language; the eight inputs as typed; recomputed on the server: the after-tax borrowing rate, the annuity and discount factors, the annual depreciation and its tax shield, the PV of tax shields, the book value at lease end, the gain on disposal and its tax, the after-tax residual cash flow and its PV, the net cost of buying, the annual after-tax rent and its PV, the net advantage of leasing, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
