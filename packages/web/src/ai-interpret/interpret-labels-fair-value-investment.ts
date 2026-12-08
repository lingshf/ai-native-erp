// FAMA-35 (D1068): the `fairValueInvestment` scope's disclosure, matching its whitelist row field for field.
export const fairValueInvestmentInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：本页股票投资的五项输入，以及服务端重算的公允价值表摘录与两种分类各七项金额",
    detail:
      "你的追问、教学模式与界面语言；买价、交易费用、处置前各期末公允价值、持有期间现金股利合计与出售价款；服务端用同一函数重算的表行数与第 1、2 行和最后一行（含公允价值、两列本期变动与累计其他综合收益）、交易性金融资产与 FVOCI 权益两列各七项金额（初始入账、公允价值变动、股利、处置、转入留存收益与损益合计）以及两列损益之差。不发公司名称、科目余额、凭证、台账数据、样例编号、完整表与分录。",
  },
  en: {
    summary:
      "Sent to AI: this page's five share-investment inputs, with the fair-value table excerpt and both classifications' seven figures recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the purchase price, transaction costs, closing fair values before the sale, total dividends and sale price; the table's row count with rows 1, 2 and the last (with fair value, both columns' change and accumulated OCI), the seven figures of the FVTPL and FVOCI equity columns (initial amount, fair-value changes, dividends, disposal, retained earnings and profit or loss) and the difference in profit or loss, recomputed on the server with the page's own function. No company name, ledger balances, journals, register data, sample id, full table or journal entries.",
  },
} as const;
