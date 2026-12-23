// FAMA-87 (D1332): the `projectSensitivity` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const projectSensitivityInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送项目的投资、寿命、销量、价格与成本、税率与折现率，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 8 项输入原文；服务端重算的结果：单位边际贡献、年折旧额、年税后营业现金流量、年金现值系数与净现值，五个变量各自的临界值、变动率、+10% 后净现值与敏感系数，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the project's investment, life, volume, price and costs, tax rate and discount rate, and this page's results",
    detail:
      "Your question, the teaching flag and language; the eight inputs as typed; recomputed on the server: the unit contribution margin, annual depreciation, after-tax operating cash flow, annuity factor and NPV, each of the five variables' break-even value, change, NPV at +10% and coefficient, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
