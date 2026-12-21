// FAMA-75 (D1309): the `lessorLease` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const lessorLeaseInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送每期租金、租赁期、内含利率、未担保余值与使用寿命，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 5 项输入原文；服务端重算的结果：租赁收款额现值，公允价值，分类，租赁投资总额与净额，未实现融资收益，第 1 期利息收入，租赁期租金合计，以及本页可说的结论。不发逐期表、公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the rent, lease term, implicit rate, unguaranteed residual and useful life, and this page's results",
    detail:
      "Your question, the teaching flag and language; the five inputs as typed; recomputed on the server: the present value of the lease receipts, the fair value, the classification, the gross and net investment, the unearned finance income, the first period's finance income, the rent over the term, and the conclusions this page may state. No schedule, company name, ledger balances, journals, register data or sample id.",
  },
} as const;
