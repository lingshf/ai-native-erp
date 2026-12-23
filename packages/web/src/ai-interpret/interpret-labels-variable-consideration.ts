// FAMA-90 (D1340): the `variableConsideration` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const variableConsiderationInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送固定对价、三个可能结果的金额与概率、估计方法与限制上限，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 9 项输入原文；服务端重算的结果：三个可能结果的金额 × 概率、期望值、最可能发生金额、所选估计、受限制未计入的金额、计入交易价格的可变对价与交易价格，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the fixed consideration, the three outcomes' amounts and probabilities, the method and the constraint limit, and this page's results",
    detail:
      "Your question, the teaching flag and language; the nine inputs as typed; recomputed on the server: each outcome's weighted amount, the expected value, the most likely amount, the chosen estimate, the constrained amount, the variable consideration included and the transaction price; and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
