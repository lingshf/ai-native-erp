// FAMA-49 (D1142): the `economicOrderQuantity` scope's disclosure, matching its whitelist field
// for field. The page's privacy text repeats `summary` and the last sentence of `detail` word for
// word.
export const economicOrderQuantityInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的需求、订货与储存成本、交货期、安全库存与自定批量和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：经济订货量、年订货次数、订货成本、储存成本、安全库存成本与合计，交货期需求与再订货点，有自定批量时它的成本、合计与多花的金额。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your demand, order and holding costs, lead time, safety stock and custom quantity, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: the order quantity, orders a year, ordering, holding and safety stock costs and their total, lead-time demand and the reorder point, and with a custom quantity its costs, total and extra cost. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
