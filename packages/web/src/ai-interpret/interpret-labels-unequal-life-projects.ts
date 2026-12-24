// FAMA-97 (D1362): the `unequalLifeProjects` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const unequalLifeProjectsInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送两个项目的原始投资、每年现金净流量、寿命与资本成本，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 7 项输入原文；服务端重算的结果：两个项目各自的年金现值系数、净现值、等额年金、共同年限内投资次数与共同年限净现值，共同年限，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: both projects' investment, annual cash flow and life, the cost of capital, and this page's results",
    detail:
      "Your question, the teaching flag and language; the seven inputs as typed; recomputed on the server: for each project, annuity factor, net present value, equivalent annuity, times invested over the common period and net present value over it, the common period, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
