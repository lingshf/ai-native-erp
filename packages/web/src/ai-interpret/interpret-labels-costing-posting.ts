// GL-COST-01 (D1051): the `costingPosting` scope's disclosure, matching its whitelist row field for field.
export const costingPostingInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：本次成本过账预览的期间、订单数或分步法方法、各项金额与各行的借贷方向、金额和科目类别，由服务端重算",
    detail:
      "你的追问、教学模式与界面语言；币种、来源类型、期间与订单数；直接材料、直接人工、已分配与实际制造费用、差额及方向、在产品、产成品、调整前后销售成本；分步法时为方法（加权平均或先进先出）、期初在产品、本期材料与加工成本、总成本、完工产品成本、期末在产品及其入账值与尾差；每行的借贷方向、金额与科目类别。不发科目代码与名称、报表分组、维度、公司、批次号、运行与凭证编号、逐批明细、件数、完工率、约当产量、单位成本和记账日期。",
  },
  en: {
    summary:
      "Sent to AI: this cost posting preview's period, job count or process costing method, amounts and each line's side, amount and account category, recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the currency, source type, period and job count; direct materials, direct labour, applied and actual overhead, the difference and its direction, work in process, finished goods and cost of goods sold before and after adjustment; for process costing, the method (weighted average or FIFO), opening work in process, the period's materials and conversion cost, total cost, cost completed, ending work in process, its posted value and the rounding; each line's side, amount and account category. No account code or name, report group, dimension, company, batch number, run or journal id, job detail, unit counts, completion, equivalent units, unit cost or accounting date.",
  },
} as const;
