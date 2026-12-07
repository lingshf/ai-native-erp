// AI-15 (D995): the `inventoryItem` scope's disclosure, matching its whitelist row field for field.
export const inventoryItemInterpretLabels = {
  zh: {
    summary:
      "本次发送给 AI 的数据：币种、计价方法、结存、按类型汇总的收发、当前成本层（不含产品名称、单号与往来单位）",
    detail:
      "你的追问、教学模式与界面语言；查询日；结存与平均成本；各类型收发的笔数、数量与金额；前 10 个剩余成本层的入库日与数量、成本，另报未列出与已用完的层数。成本层是当前状态，不按查询日回溯。",
  },
  en: {
    summary:
      "Sent to AI this time: currency, costing method, balance, movements summed by kind, current cost layers (no product name, document numbers or parties)",
    detail:
      "Your question, the teaching flag and language; the as-of day; balance and average cost; count, quantity and value per movement kind; the first 10 open cost layers with received day, quantity and cost, plus how many are not listed or used up. Layers are current, not rolled back to the as-of day.",
  },
} as const;
