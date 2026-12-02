// AI-04 (D836, D852): interpret panel wording. Only the lazy panel imports this, so the first screen
// and the report route stay within budget; the button's own two words live in interpret-button.tsx.
// Each scope's disclosure matches its §2.1 whitelist row (D832) field for field.
export const interpretLabels = {
  zh: {
    title: "✦ AI 解读",
    collapse: "收起",
    empty: "点击“解读”，AI 会用文字说明本页数字；可先写一个追问。",
    question: "追问（可空，至多 500 字）",
    send: "解读",
    demoSend: "生成演示解读",
    cancel: "取消",
    answer: "解读",
    boundary: "仅为文字说明，不会修改任何数据；AI 可能出错。",
    invalid: "本页数据无法解读：",
    issues: { scope_too_large: "数据超出解读范围上限" } as Record<string, string>,
    demoScope: "演示 AI 不访问网络，数据不离开本机；回答为固定脚本。",
    scopes: {
      statements: {
        summary: "本次发送给 AI 的数据：本页各报表分组的合计、利润与现金流量三类合计",
        detail:
          "你的追问（原文，至多 500 字）、教学模式开关与界面语言；公司代码、名称、本位币与金额小数位；所选月份与上月；试算阶段；各报表分组的期初、本期、期末合计（至多 30 组）；本月与上月利润；经营、投资、筹资三类现金流入与流出合计，以及未能分类的凭证数。不发科目明细、凭证与往来单位。",
      },
      scenario: {
        summary: "本次发送给 AI 的数据：这个样例的步骤说明、手算预期数字与本公司试算合计",
        detail:
          "你的追问（原文，至多 500 字）、教学模式开关与界面语言；样例编号与月份；样例自编的每步说明（至多 30 步）；手算的试算借贷合计（调整前、调整后、结账后）与报表数字；这家沙盒公司该月调整后试算的借、贷合计。不发科目明细、其他公司数据与往来单位。",
      },
      cvp: {
        summary: "本次发送给 AI 的数据：本页五个输入与本量利计算结果",
        detail:
          "你的追问（原文，至多 500 字）、教学模式开关与界面语言；单价、单位变动成本、固定成本、目标利润、实际销量五个数字（“从本月实际取数”时也只发汇总后的这五个数）；由这五个数算出的边际贡献、保本点、目标销量、利润、安全边际、经营杠杆与敏感性，或无法计算的原因。不发公司、发票、商品与科目明细。",
      },
    },
  },
  en: {
    title: "✦ AI interpretation",
    collapse: "Collapse",
    empty:
      "Choose “Interpret” and AI explains this page's figures in words; you can add a question first.",
    question: "Follow-up question (optional, up to 500 characters)",
    send: "Interpret",
    demoSend: "Run demo interpretation",
    cancel: "Cancel",
    answer: "Interpretation",
    boundary: "Text only; it never changes any data. AI can be wrong.",
    invalid: "This page cannot be interpreted:",
    issues: { scope_too_large: "the data exceeds the interpretation limit" } as Record<
      string,
      string
    >,
    demoScope:
      "Demo AI makes no network calls; data stays on this machine and answers are scripted.",
    scopes: {
      statements: {
        summary:
          "Data sent to AI: this page's report-group totals, profit and cash flow class totals",
        detail:
          "Your question (verbatim, up to 500 characters), the teaching-mode flag and the interface language; company code, name, currency and amount scale; the selected month and the month before; the trial stage; each report group's opening, activity and closing totals (up to 30 groups); profit for this month and the month before; the operating, investing and financing cash inflow and outflow totals and the number of unclassified vouchers. No account detail, journals or parties are sent.",
      },
      scenario: {
        summary:
          "Data sent to AI: this sample's step descriptions, hand-calculated figures and this company's trial totals",
        detail:
          "Your question (verbatim, up to 500 characters), the teaching-mode flag and the interface language; the sample id and month; the sample's own description of each step (up to 30 steps); the hand-calculated trial debit and credit totals (unadjusted, adjusted, post-closing) and statement figures; this sandbox company's adjusted trial debit and credit totals for that month. No account detail, other companies' data or parties are sent.",
      },
      cvp: {
        summary: "Data sent to AI: this page's five inputs and the cost-volume-profit result",
        detail:
          "Your question (verbatim, up to 500 characters), the teaching-mode flag and the interface language; the five numbers price, unit variable cost, fixed costs, target profit and actual volume (when taken from the month's actuals, only these five summarised numbers); the contribution, break-even point, target volume, profit, margin of safety, operating leverage and sensitivity calculated from them, or why they cannot be calculated. No company, invoice, product or account detail is sent.",
      },
    },
  },
} as const;
export type InterpretText = (typeof interpretLabels)["zh" | "en"];
