// FAMA-42 (D1120): the `supportAllocation` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const supportAllocationInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的各辅助生产部门的费用、服务比例、基本生产部门个数和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文（2–3 个辅助生产部门依次的费用与服务比例、基本生产部门个数）；服务端用同一函数重算的结果：各部门编号、费用与服务基点，三种方法分给各基本生产部门的金额（顺序法含各步待分配额与被忽略的基点，交互法含交互后总成本）、费用合计、有无相互服务、哪两种方法相同、各辅助部门是否受其他辅助部门服务。不发部门名称、公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: each support department's cost and service shares, the number of production departments and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs exactly as typed (each support department's cost and service shares, in order; the number of production departments); recomputed on the server with the page's own function: each department's number, cost and basis-point shares, each method's amounts per production department (with step-down pools and ignored basis points, and reciprocal total costs), the cost total, whether support departments serve each other, which two methods agree and which support departments another serves. No department names, company name, ledger balances, journals, register data or sample id.",
  },
} as const;
