// FG27-A (D1185 ②): the `cashForecast` scope's disclosure, matching its whitelist field for field;
// loaded with the lazy panel only. Opening the panel sends nothing; sending does.
export const cashForecastInterpretLabels = {
  zh: {
    summary:
      "打开面板不发送；提交时发送给 AI：当前假设、期初现金、各周流入/流出/净额/期末余额，以及逾期、范围外与未排期合计",
    detail:
      "你的追问、教学模式与界面语言。客户与供应商、单据号、单笔明细、快照与公司名称不发送。",
  },
  en: {
    summary:
      "Opening the panel sends nothing; Send shares with AI: the current assumptions, opening cash, each week's inflow, outflow, net and closing balance, and the overdue, beyond-range and unscheduled totals",
    detail:
      "Your question, the teaching flag and language. Customers and suppliers, document numbers, single items, the snapshot and the company name are not sent.",
  },
} as const;
