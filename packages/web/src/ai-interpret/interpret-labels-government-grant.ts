// FAMA-52 (D1173 ④): the `governmentGrant` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const governmentGrantInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的原价、残值、年限与补助金额和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：第 1 年与合计的总额法折旧、递延收益摊销、总额法净影响与净额法折旧，年数，以及本页可说的结论；不发逐年表。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your cost, residual value, useful life and grant, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: year 1's and the totals' gross depreciation, grant release, gross-method net effect and net-method depreciation, the number of years, and the conclusions this page may state; not the year-by-year table. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
