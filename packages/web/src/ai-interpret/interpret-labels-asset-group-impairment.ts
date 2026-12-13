// FAMA-55 (D1192 ④): the `assetGroupImpairment` scope's disclosure, matching its whitelist field
// for field. The page's privacy text repeats `summary` and the last sentence of `detail` word for
// word.
export const assetGroupImpairmentInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的商誉、资产组净额与现值、各项资产的账面价值与净额和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：可收回金额、资产组账面价值、分摊前差额、商誉减值、资产减值合计、未分摊额与资产项数，以及本页可说的结论；不发逐项分摊表。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your goodwill, the group's net fair value and value in use, each asset's carrying amount and net fair value, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: the recoverable amount, the group's carrying amount, the shortfall before allocation, the goodwill write-down, the assets' total write-down, the unallocated amount and the number of assets, and the conclusions this page may state; not the asset-by-asset allocation. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
