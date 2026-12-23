// FAMA-85 (D1327): the `convertibleBond` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const convertibleBondInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送债券条款、转换与赎回条款、普通债券利率、税率与股权成本，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 12 项输入原文；服务端重算的结果：每年利息、赎回年份的纯债券价值、转换价值与底线价值、投资者所得、税前筹资成本与税前股权成本，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the bond's terms, the conversion and call terms, the straight-bond rate, the tax rate and the cost of equity, and this page's results",
    detail:
      "Your question, the teaching flag and language; the twelve inputs as typed; recomputed on the server: the annual coupon, the straight-bond, conversion and floor values at the call year, what the investor receives, the pre-tax cost of financing and the pre-tax cost of equity, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
