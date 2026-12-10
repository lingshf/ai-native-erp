// FAMA-42 (D1120): the `supportAllocation` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const supportAllocationInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的各辅助生产部门的费用、服务比例、基本生产部门个数和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文（2–3 个辅助生产部门按输入顺序的本期费用、向其他各部门提供服务的比例，基本生产部门个数）；服务端用同一函数重算的结果：各部门的编号、费用与服务基点，直接分配法、顺序分配法（各步待分配额与被忽略的基点）与交互分配法（交互后总成本）分给各基本生产部门的金额，费用合计、是否有相互服务、哪两种方法结果相同、各辅助部门是否接受其他辅助部门的服务。不发部门名称、公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: each support department's cost and service shares, the number of production departments and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs exactly as typed (for two or three support departments in input order, the cost and the share of service to every other department; the number of production departments); recomputed on the server with the page's own function: each department's number, cost and shares in basis points, what the direct, step-down (with each step's pool and the basis points left out) and reciprocal (with each total cost) methods give each production department, the cost total, whether support departments serve each other, which two methods agree and which support departments are served by another. No department names, company name, ledger balances, journals, register data or sample id.",
  },
} as const;
