// AI-28 (D1105 §5): the rate table's ✦ wording. The privacy line is the opening clause of the
// panel's fxRate disclosure, word for word.
export const rateInterpretWords = {
  zh: {
    column: "AI 解读",
    open: "解读",
    name: (validFrom: string, version: number) => `✦ 解读 ${validFrom} v${version}`,
    privacy: "打开面板不发送；提交时发送给 AI",
    busy: "先收起当前解读",
    pending: "解读中",
    changed: "汇率已更新，请重新解读",
    stale: "汇率列表已过时：请刷新后再解读",
    refresh: "刷新列表",
    missing: (validFrom: string, version: number) =>
      `v${version}（${validFrom}）不在已载入的分页中：按‘下一页’载入到该行，再按它的 ✦ 重新解读`,
  },
  en: {
    column: "AI interpret",
    open: "Explain",
    name: (validFrom: string, version: number) => `✦ Explain ${validFrom} v${version}`,
    privacy: "Opening the panel sends nothing; Send shares with AI",
    busy: "Close the open interpretation first",
    pending: "Interpreting",
    changed: "The rate has been updated; interpret again",
    stale: "The rate list is out of date: refresh it, then interpret again",
    refresh: "Refresh list",
    missing: (validFrom: string, version: number) =>
      `v${version} (${validFrom}) is not on the loaded pages: use Next page to load it, then press its ✦ again`,
  },
} as const;
export type RateInterpretWords = (typeof rateInterpretWords)[keyof typeof rateInterpretWords];
