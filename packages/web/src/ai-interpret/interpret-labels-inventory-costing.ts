// FAMA-20 (D958): the `inventoryCosting` scope's disclosure, matching its whitelist row field for
// field. Kept beside interpret-labels.ts, which takes it in, so that file stays within 250 lines.
export const inventoryCostingInterpretLabels = {
  zh: {
    summary: "发送给 AI：本页的期初、各笔收发与销售收入，以及服务端重算的三种计价方法对照",
    detail:
      "你的追问、教学模式与界面语言；期初数量与单价，各笔收发的摘要、类型、数量与购入单价，本月销售收入；服务端用同一函数重算的可供发出数量与成本，先进先出、月末一次加权平均、移动加权平均各自的发出成本、期末存货与毛利。不发公司名称、科目、凭证、往来单位与库存台账。",
  },
  en: {
    summary:
      "Sent to AI: this page's opening stock, each movement and the sales revenue, with the three costing methods recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the opening quantity and unit cost, each movement's label, kind, quantity and purchase unit cost, and the month's sales revenue; the available quantity and cost and, for first in first out, the monthly weighted average and the moving average, the cost of goods sold, ending inventory and gross profit, recomputed on the server with the page's own function. No company name, accounts, journals, parties or stock ledger.",
  },
} as const;
