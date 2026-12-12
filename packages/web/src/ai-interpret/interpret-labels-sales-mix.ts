// FAMA-53 (D1174): the `salesMix` scope's disclosure, matching its whitelist field for field. The
// page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const salesMixInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的各产品单价、单位变动成本、组合数，固定成本、目标利润和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：各产品单位边际贡献，组合单位边际贡献、售价与加权边际贡献率，保本与目标的组合单位、各产品数量与销售额，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your products' prices, variable costs and mix counts, the fixed costs, the target profit, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: each product's unit contribution, the mix unit's contribution, price and weighted ratio, the break-even and target mix units, product units and revenue, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
