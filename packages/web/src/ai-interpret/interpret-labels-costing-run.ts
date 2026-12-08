// AI-22 (D1067): the `costingRun` scope's disclosure, matching its whitelist field for field.
export const costingRunInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：这次已记录结转的期间、订单数或分步法方法、各项金额、过账凭证各行的借贷方向、金额和科目类别，以及是否已冲销，由服务端按运行编号读取",
    detail:
      "你的追问、教学模式与界面语言；币种、来源类型（分批法、分步法或作业成本法）与期间；分批法时为订单数、直接材料、直接人工、已分配与实际制造费用、差额及方向、在产品、产成品、调整前后销售成本；分步法时为方法（加权平均或先进先出）、期初在产品、本期材料与加工成本、总成本、完工产品成本、期末在产品及其入账值与尾差；作业成本法时为总成本、各产品已显示分配额合计与尾差；过账凭证每行的借贷方向、金额与科目类别；是否已冲销。不发运行编号、批次号、凭证编号、记账日期、科目代码与名称、报表分组、维度、公司、逐批或逐产品明细、件数、完工率、约当产量与单位成本。",
  },
  en: {
    summary:
      "Sent to AI: this recorded posting's period, job count or process costing method, amounts, each posting journal line's side, amount and account category, and whether it was reversed, read on the server by its run",
    detail:
      "Your question, the teaching flag and language; the currency, source type (job, process or activity-based costing) and period; for job costing, the job count, direct materials, direct labour, applied and actual overhead, the difference and its direction, work in process, finished goods and cost of goods sold before and after adjustment; for process costing, the method (weighted average or FIFO), opening work in process, the period's materials and conversion cost, total cost, cost completed, ending work in process, its posted value and the rounding; for activity-based costing, the total cost, the products' shown allocations summed and the rounding; each posting journal line's side, amount and account category; whether it was reversed. No run id, batch number, journal id, accounting date, account code or name, report group, dimension, company, job or product detail, unit counts, completion, equivalent units or unit cost.",
  },
} as const;
