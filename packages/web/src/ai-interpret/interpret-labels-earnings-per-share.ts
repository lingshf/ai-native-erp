// FAMA-46 (D1135): the `earningsPerShare` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const earningsPerShareInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的利润、股数、股数变动、期权与可转换债券数据和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：归属普通股的净利润、加权平均股数、基本每股收益，各潜在普通股的编号、增量收益、增量股数、增量每股收益、加入后每股收益与是否纳入，稀释每股收益与是否亏损。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the profit, shares, share changes, options and convertible bond data you typed, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: profit available to ordinary shareholders, weighted average shares, basic EPS, each potential share's number, incremental earnings, incremental shares, incremental EPS, EPS after it and whether it is included, diluted EPS and whether there is a loss. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
