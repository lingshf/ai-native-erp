// FAMA-25 (D994): the `profitAppropriation` scope's disclosure, matching its whitelist row field
// for field.
export const profitAppropriationInterpretLabels = {
  zh: {
    summary: "发送给 AI：本页利润分配的八项输入，以及服务端重算的公积、可供分配利润与分录",
    detail:
      "你的追问、教学模式与界面语言；年初未分配利润、本年净利润、法定盈余公积比例与累计上限比例、法定盈余公积年初余额、注册资本、任意盈余公积比例与宣告的现金股利；服务端用同一函数重算的弥补亏损、提取基数、法定与任意盈余公积、可供投资者分配的利润、期末未分配利润与会计分录。不发公司名称、科目代码、凭证与账簿余额。",
  },
  en: {
    summary:
      "Sent to AI: this page's eight profit-appropriation inputs, with the reserves, distributable profit and entries recomputed on the server",
    detail:
      "Your question, the teaching flag and language; opening retained earnings, the year's net profit, the statutory reserve rate and cap ratio, the statutory reserve's opening balance, registered capital, the discretionary reserve rate and the declared cash dividend; the loss made good, appropriation base, statutory and discretionary reserves, profit available to investors, ending retained earnings and journal entries, recomputed on the server with the page's own function. No company name, account codes, journals or ledger balances.",
  },
} as const;
