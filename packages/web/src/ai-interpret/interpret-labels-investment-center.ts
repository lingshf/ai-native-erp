// FAMA-26 (D1007): the `investmentCenter` scope's disclosure, matching its whitelist row field for
// field.
export const investmentCenterInterpretLabels = {
  zh: {
    summary: "发送给 AI：本页投资中心的六项输入，以及服务端重算的投资报酬率、剩余收益与两种决定",
    detail:
      "你的追问、教学模式与界面语言；销售收入、营业利润、平均经营资产、要求的最低报酬率、项目投资额与项目营业利润；服务端用同一函数重算的销售利润率、资产周转率、投资报酬率、要求的报酬、剩余收益，接受项目后的数字与变化，以及按投资报酬率与按剩余收益的决定。不发公司名称、科目代码、凭证与账簿余额。",
  },
  en: {
    summary:
      "Sent to AI: this page's six investment-centre inputs, with ROI, residual income and the two decisions recomputed on the server",
    detail:
      "Your question, the teaching flag and language; sales, operating income, average operating assets, the required rate, the project's investment and its operating income; the margin, asset turnover, ROI, required return and residual income, the figures after accepting the project and their change, and the decisions by ROI and by residual income, recomputed on the server with the page's own function. No company name, account codes, journals or ledger balances.",
  },
} as const;
