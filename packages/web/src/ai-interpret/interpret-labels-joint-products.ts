// FAMA-44 (D1130): the `jointProducts` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const jointProductsInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的联合成本、各产品的产量、单价与加工数据和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：各产品编号、分离点售价与可变现净值，三种方法的分配金额、哪两种方法相同、各加工决策的增量。不发产品名称、公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the joint cost, each product's quantity, prices and further processing data, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: each product's number, split-off sales value and net realisable value, each method's amounts, which methods agree and each processing decision's increment. No product names, company name, ledger balances, journals, register data or sample id.",
  },
} as const;
