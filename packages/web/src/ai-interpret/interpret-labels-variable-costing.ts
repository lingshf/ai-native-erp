// FAMA-39 (D1090): the `variableCosting` scope's disclosure, matching its whitelist field for field.
export const variableCostingInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的九项输入、两种方法的利润表、存货中的固定制造费用与两法利润差额",
    detail:
      "你的追问、教学模式与界面语言；你填的九项输入原文（单价、单位变动生产成本、固定制造费用、单位变动销售及管理费用、固定销售及管理费用、期初存货量、期初单位固定制造费用、产量与销量）；服务端用同一函数重算的结果：变动成本法与完全成本法利润表的各行、期末存货量及其来源、单位固定制造费用（仅显示）、期初与期末存货中的固定制造费用、期初释放与本期留存的固定制造费用、两法利润差额及其方向。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the nine inputs you typed, both income statements, the fixed overhead in inventory and the profit difference",
    detail:
      "Your question, the teaching flag and language; the nine inputs exactly as typed (unit price, unit variable production cost, fixed manufacturing overhead, unit variable selling and administrative cost, fixed selling and administrative cost, beginning units, beginning fixed overhead per unit, production units and sales units); recomputed on the server with the page's own function: every line of the variable and absorption costing income statements, the ending units and where they came from, the unit fixed overhead (display only), the fixed overhead in beginning and ending inventory, the fixed overhead released from beginning inventory and retained from this period, and the profit difference with its direction. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
