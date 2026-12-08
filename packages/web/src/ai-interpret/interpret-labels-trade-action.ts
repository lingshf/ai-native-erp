// AI-24 (D1079): the `tradeAction` scope's disclosure, matching its whitelist field for field,
// and the stale-preview notice the lazy panel shows for this scope's 409 `fingerprint` / `stale`.
export const tradeActionInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：这项调整预览的动作种类、方向、币种、记账日期、金额与变化项数；前 10 项的项目类型、调整前后剩余金额与状态；贷项时前 10 行的数量、不含税金额、税额、可抵扣税额、退货成本与毛利影响及行数；外币时预付或贷项的汇率与本位币金额，冲抵、取消或反向的已实现汇兑损益净额及其方向，由服务端按同一命令重新预览",
    detail:
      "你的追问、教学模式与界面语言。伙伴、单据号、原因说明与科目不发送；也不发任何编号、维度、指纹与凭证计划。",
    stale: "数据已变化，请重新预览",
  },
  en: {
    summary:
      "Sent to AI: this adjustment preview's kind, side, currency, accounting date, amount and change count; for the first 10 items, the item type, the remaining amount before and after and the status; for a credit, the first 10 lines' quantity, net amount, tax, deductible tax, return cost and margin effect, and the line count; for a foreign currency, an advance's or credit's rate and accounting amount, or an apply's, cancel's or reversal's net realized exchange difference with its direction, previewed again on the server from the same command",
    detail:
      "Your question, the teaching flag and language. The party, document numbers, reason and accounts are not sent, nor any id, dimensions, fingerprint or journal plan.",
    stale: "The data has changed. Preview again.",
  },
} as const;
