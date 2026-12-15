// FAMA-59 (D1225 ④): the `debtRestructuring` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const debtRestructuringInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你选的清偿方式，填的账面余额、坏账准备、债权公允价值、相关税费，库存商品账面价值或股数、面值、每股公允价值，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你选的清偿方式与所填输入原文（只含该方式的字段）；服务端重算的结果：债权人的债权账面价值、受让资产或投资的成本与投资收益，债务人的损益（转股时另含股份公允价值、股本与股本溢价），以及本页可说的结论。分录不发送。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the settlement method, the balance, allowance, claim fair value and fees, the inventory's carrying amount or the shares, par value and share price, and this page's results",
    detail:
      "Your question, the teaching flag and language; the method and the inputs as typed (that method's fields only); recomputed on the server: the creditor's carrying amount, cost and investment income, the debtor's gain or loss (with the shares' fair value, share capital and premium for a conversion), and the conclusions this page may state. The entries are not sent. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
