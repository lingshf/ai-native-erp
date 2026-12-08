// FAMA-30 (D1042): the `equityMethod` scope's disclosure, matching its whitelist row field for field.
export const equityMethodInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：本页长期股权投资的六项输入，以及服务端重算的初始计量、账面价值滚动、本年损益影响与分录",
    detail:
      "你的追问、教学模式与界面语言；初始投资成本、可辨认净资产公允价值、持股比例、被投资单位净利润、其他综合收益变动与现金股利；服务端用同一函数重算的应享份额、负商誉或商誉、初始账面价值、三项份额、确认与未确认的投资收益、期末账面价值与明细、本年损益影响、成本法对照与分录预览。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: this page's six long-term investment inputs, with the initial measurement, carrying amount roll-forward, profit impact and journal recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the cost, the investee's fair net assets, the ownership, the investee's net income, other comprehensive income and dividends; the share of fair value, bargain gain or goodwill, initial carrying amount, the three shares, recognised and unrecognised income, ending carrying amount and its components, profit impact, cost-method contrast and journal preview, recomputed on the server with the page's own function. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
