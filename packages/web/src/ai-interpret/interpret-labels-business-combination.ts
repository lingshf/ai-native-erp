// FAMA-79 (D1315): the `businessCombination` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const businessCombinationInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送合并类型、支付的对价、取得的股权比例、被合并方账面净资产、可辨认净资产公允价值与合并方资本公积（股本溢价），以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 6 项输入原文；服务端重算的结果：非同一控制下的可辨认净资产公允价值份额、商誉、计入营业外收入与少数股东权益，同一控制下的初始投资成本、差额、冲减资本公积（股本溢价）、冲减留存收益与计入资本公积（股本溢价），以及本页可说的结论。不发合并日分录、公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the combination type, the consideration paid, the share acquired, the acquiree's book net assets, the identifiable net assets at fair value and the acquirer's share premium, and this page's results",
    detail:
      "Your question, the teaching flag and language; the six inputs as typed; recomputed on the server: not under common control, the share of net assets at fair value, the goodwill, the non-operating income and the non-controlling interest; under common control, the initial cost, the difference, the reductions of share premium and of retained earnings and the addition to share premium; and the conclusions this page may state. No combination-date entry, company name, ledger balances, journals, register data or sample id.",
  },
} as const;
