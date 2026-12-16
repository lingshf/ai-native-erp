// FAMA-62 (D1240 ④): the `nonmonetaryExchange` scope's disclosure, matching its whitelist field
// for field. The page's privacy text repeats `summary` and the last sentence of `detail` word for
// word.
export const nonmonetaryExchangeInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你选的计量基础，填的换出资产账面价值与公允价值、补价方向与金额、相关税费，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你选的计量基础与补价方向，所填输入原文（无补价时不含补价）；服务端重算的结果：计量基础、补价比例、换入资产成本与换出资产损益、另一基础的成本与损益（不适用时为空），以及本页可说的结论。分录不发送。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the basis you chose, the carrying amount and fair value given up, the boot's direction and amount, the related taxes, and this page's results",
    detail:
      "Your question, the teaching flag and language; the basis, the boot's direction and the inputs as typed (no boot when there is none); recomputed on the server: the basis, the boot ratio, the cost of the asset received and the gain or loss, the other basis's cost and gain or loss (empty when it does not apply), and the conclusions this page may state. The entry is not sent. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
