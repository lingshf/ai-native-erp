// AI-23 (D1072): the `tradeSettlement` scope's disclosure, matching its whitelist field for field,
// and the stale-preview notice the lazy panel shows for this scope's 409 `fingerprint` / `stale`.
export const tradeSettlementInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：这份核销预览的付款 / 收款方向、币种、记账日期、项数、核销金额、现金与折扣合计；前 10 项各自的核销金额、不含税金额、税额、折扣、现金、可否取折扣与是否取折扣、累计核销与剩余金额；外币时的核销汇率、本位币与已实现汇兑损益净额及其方向，由服务端按同一命令重新预览",
    detail:
      "你的追问、教学模式与界面语言。伙伴、付款与未结项编号、单据号与科目不发送；也不发折扣截止日、维度、指纹与凭证计划。",
    stale: "数据已变化，请重新预览",
  },
  en: {
    summary:
      "Sent to AI: this settlement preview's payment / receipt side, currency, accounting date, item count, settled amount, cash and discount totals; for the first 10 items, the settled amount, net amount, tax, discount, cash, whether a discount was available and taken, the settled-to-date and remaining amounts; for a foreign currency, the settlement rate, the accounting currency and the net realized exchange difference with its direction, previewed again on the server from the same command",
    detail:
      "Your question, the teaching flag and language. The party, payment and open-item ids, document numbers and accounts are not sent, nor the discount date, dimensions, fingerprint or journal plan.",
    stale: "The data has changed. Preview again.",
  },
} as const;
