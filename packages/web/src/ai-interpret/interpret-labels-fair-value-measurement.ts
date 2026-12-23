// FAMA-82 (D1321): the `fairValueMeasurement` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const fairValueMeasurementInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送主要市场的选择、两个市场的价格、交易费用与运输费用，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 7 项输入原文；服务端重算的结果：两个市场的净额与价格减运输费用、计量所用市场与公允价值，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the principal market chosen, each market's price, transaction costs and transport costs, and this page's results",
    detail:
      "Your question, the teaching flag and language; the seven inputs as typed; recomputed on the server: each market's net and price less transport costs, the market used and the fair value, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
