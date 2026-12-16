// FAMA-65 (D1258): the `financialLeverage` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const financialLeverageInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的边际贡献、固定经营成本、现有利息、优先股股利、税率、股数与两种方案的增发股数和新增利息，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 8 项输入原文；服务端重算的结果：息税前利润、经营杠杆系数、每股收益无差别点及该点的每股收益，两种方案各自的年利息、股数、每股收益、财务杠杆系数与总杠杆系数，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your contribution margin, fixed operating costs, existing interest, preferred dividends, tax rate, shares and both plans' new shares and additional interest, and this page's results",
    detail:
      "Your question, the teaching flag and language; the eight inputs as typed; recomputed on the server: EBIT, operating leverage, the EPS indifference point and its EPS, and each plan's interest, shares, EPS, financial and total leverage, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
