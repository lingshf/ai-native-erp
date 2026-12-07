// AI-14 (D981): the `journalEntry` scope's disclosure, matching its whitelist row field for field.
export const journalEntryInterpretLabels = {
  zh: {
    summary: "发送给 AI：这张已过账凭证按科目汇总的借贷与凭证链",
    detail:
      "你的追问、教学模式与界面语言；本位币；凭证日期、类型、角色、来源模块、借贷合计与行数；按科目代码升序至多 40 个科目的代码、名称、类别、正常方向、备抵对象与借贷合计，另报未列出的科目数；凭证链的操作与日期（至多 10 条）及总数；是否有业务事件。不发来源号、摘要、维度、外币明细与任何编号。",
  },
  en: {
    summary: "Sent to AI: this posted journal's per-account totals and its chain",
    detail:
      "Your question, the teaching flag and language; the accounting currency; the journal's date, kind, role, module, totals and line count; up to 40 accounts by code with code, name, category, normal side, contra account and totals, plus the number not listed; chain operations with dates (at most 10) and their total; whether it has a business event. No source reference, memo, dimensions, foreign-currency details or ids.",
  },
} as const;
