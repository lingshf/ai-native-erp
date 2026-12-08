// FAMA-28 (D1025): the `deferredTax` scope's disclosure, matching its whitelist row field for field.
export const deferredTaxInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：本页所得税的输入与各项目金额，以及服务端重算的递延所得税、所得税费用与分录",
    detail:
      "你的追问、教学模式与界面语言；税率、利润总额、不可扣除费用、免税收入，以及每个项目期初与期末的账面价值和计税基础；服务端用同一函数重算的暂时性差异、递延所得税资产与负债、应纳税所得额、当期所得税、递延所得税、所得税费用、净利润、实际税负率、税率核对与分录预览。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: this page's income tax inputs and item amounts, with the deferred tax, income tax expense and journal recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the tax rate, accounting profit, non-deductible expenses, exempt income, and each item's opening and closing carrying amount and tax base; the temporary differences, deferred tax assets and liabilities, taxable income, current tax, deferred tax, income tax expense, net profit, effective rate, rate check and journal preview, recomputed on the server with the page's own function. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
