// FAMA-64 (D1256): the `heldForSale` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const heldForSaleInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送资产的原值、累计折旧、划分前减值，划分时与资产负债表日的公允价值和出售费用，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 7 项输入原文；服务端重算的结果：账面价值、两个时点的净额、划分时与资产负债表日的减值、转回、不确认的增加额、两个时点的账面价值、减值准备期末余额，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the asset's cost, accumulated depreciation and earlier impairment, the fair values and costs to sell at classification and at the reporting date, and this page's results",
    detail:
      "Your question, the teaching flag and language; the seven inputs as typed; recomputed on the server: the book value, both net amounts, the write-downs at classification and at the reporting date, the reversal, the unrecognised increase, both carrying amounts, the allowance's closing balance, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
