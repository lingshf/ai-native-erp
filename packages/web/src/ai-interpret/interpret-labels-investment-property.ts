// FAMA-54 (D1183 ④): the `investmentProperty` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const investmentPropertyInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的成本、残值、年限与各年末公允价值和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：比较年数，折旧、公允价值变动与损益差额的合计，末年两种模式的账面价值，以及本页可说的结论；不发逐年表。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your cost, residual value, useful life and year-end fair values, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: the number of years compared, the totals of depreciation, fair value changes and the difference, both models' carrying amounts at the last year end, and the conclusions this page may state; not the year-by-year table. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
