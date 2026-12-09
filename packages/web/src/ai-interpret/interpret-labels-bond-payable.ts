// FAMA-37 (D1077 ⑤): the `bondPayable` scope's disclosure, matching its whitelist field for field.
export const bondPayableInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的七项输入、拆分与转股结果、逐期表第 1、2 行与转股期一行、转股分录",
    detail:
      "你的追问、教学模式与界面语言；你填的七项输入原文（面值、票面利率、期数、市场利率、发行价款、转股期与股本面值）；服务端用同一函数重算的拆分结果（负债成分、权益成分、初始利息调整、每期票面利息、市场利率）、逐期表行数与第 1、2 行和转股期一行，以及转股结果（至转股的利息费用合计、转股时摊余成本与剩余利息调整、股本、资本公积）和转股分录。不发送完整逐期表和其他分录，也不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the seven inputs you typed, the split and conversion results, schedule rows 1, 2 and the conversion period, and the conversion entry",
    detail:
      "Your question, the teaching flag and language; the seven inputs exactly as typed (face value, coupon rate, periods, market rate, proceeds, conversion period and share capital); recomputed on the server with the page's own function: the split (liability and equity components, initial interest adjustment, coupon per period, market rate), the schedule row count with rows 1, 2 and the conversion period, the conversion results (interest expense to conversion, amortised cost and interest adjustment left at conversion, share capital, capital reserve) and the conversion entry. Not the full schedule or the other entries, and no company name, ledger balances, journals, register data or sample id.",
  },
} as const;
