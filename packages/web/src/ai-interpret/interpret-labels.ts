// AI-04 (D836, D852): interpret panel wording. Only the lazy panel imports this, so the first screen
// and the report route stay within budget; the button's own two words live in interpret-button.tsx.
// Each scope's disclosure matches its §2.1 whitelist row (D832) field for field.
import { specialOrderInterpretLabels } from "./interpret-labels-special-order.ts";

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
          "你的追问（原文，至多 500 字）、教学模式开关与界面语言；公司代码、名称、本位币与金额小数位；所选月份与上月；试算阶段；各报表分组的期初、本期、期末合计（至多 30 组）；本月与上月利润；经营、投资、筹资三类现金流入与流出合计，以及未能分类的凭证数；间接法的净利润、各项调整、按报表分组的营运资本变动与两法经营活动净额及差额。含财务比率：由上述合计算出的 11 个比率与杜邦分解（结账后阶段不含）。不发科目明细、凭证与往来单位。",
      },
      scenario: {
        summary: "本次发送给 AI 的数据：这个样例的步骤说明、手算预期数字与本公司试算合计",
        detail:
          "你的追问（原文，至多 500 字）、教学模式开关与界面语言；样例编号与月份；样例自编的每步说明（至多 30 步，计算器样例没有）；样例的手算数字（至多 20 项，如试算合计、毛利、保本量、各项差异）；账务样例另发这家沙盒公司该月调整后试算的借、贷合计。不发科目明细、其他公司数据与往来单位。",
      },
      cvp: {
        summary: "发送给 AI：本页五个输入与计算结果",
        detail:
          "你的追问（至多 500 字）、教学模式与界面语言；单价、单位变动成本、固定成本、目标利润、实际销量及由它们算出的结果。不发公司、发票、商品与科目明细。",
      },
      insight: {
        summary: "发送给 AI：这一条的类别、月份、笔数与金额",
        detail: "你的追问、教学模式与界面语言。不发单据号与往来方名称。",
      },
      budget: {
        summary: "发送给 AI：已保存的预算与本月实际",
        detail:
          "你的追问（至多 500 字）、教学模式与界面语言；每个科目的代码、名称、已保存预算、实际、差异与有利 / 不利（至多 200 行）。不发未保存的编辑、凭证与往来单位。",
      },
      segment: {
        summary: "发送给 AI：本月各部门及未分配的收入、费用、利润",
        detail:
          "你的追问、教学模式与界面语言；维度与各值的代码、名称、是否停用。不发科目、凭证与往来方。",
      },
      variance: {
        summary: "发送给 AI：产量、标准成本卡、实际用量与价格及四项差异",
        detail:
          "你的追问（至多 500 字）、教学模式与界面语言；产量、单位标准用量与价格、标准工时与工资率、实际用量与价格、实际工时与工资率，以及由它们算出的四项差异与有利 / 不利。不发科目、公司名称与凭证。",
      },
      ageing: {
        summary: "发送给 AI：所选方向全部往来的账龄合计与逾期最久的 10 项（不按往来单位筛选）",
        detail:
          "你的追问、教学模式与界面语言；月份、账龄日与方向；各币种账龄合计（≤10 个）；逾期项的币种、未结额、到期日、逾期天数与账龄段。不发往来单位与单号。",
      },
      reconciliation: {
        summary: "发送给 AI：截止日各控制科目的明细账、总账与差异",
        detail:
          "你的追问、教学模式与界面语言；月份与截止日；记账本位币；各控制科目（≤50 个）的代码、名称与 7 个金额。不发凭证与往来单位。",
      },
      tradeItem: {
        summary: "发送给 AI：这一未结项的类型、日期、金额、账龄与核销合计",
        detail:
          "你的追问、教学模式与界面语言；类型、方向、币种、日期、原额与未结额、账龄、核销笔数与核销合计；发票另加行数与税码。不发往来单位、单号与商品名。",
      },
      close: {
        summary: "发送给 AI：本月期间状态与结账清单的计数",
        detail:
          "你的追问、教学模式与界面语言；月份、期间状态；前期未结、草稿、队列三项的计数与最早未结前期。不发链接、凭证与队列内容。",
      },
      taxStatement: {
        summary: "发送给 AI：所选税期的销项、进项、应缴、留抵抵减与按科目合计",
        detail:
          "你的追问、教学模式与界面语言；税期与状态；会计币种与销项税、进项税、本期结算额、抵减留抵、结算后应缴；各科目（≤50 个）的代码、名称、净额与明细数；更早未结税期（前 12 个与总数）；旧账税明细数与净额；当前应缴、留抵批数与留抵合计；上一张结算单的税期与金额。不发指纹、凭证行、维度、事件、发票与往来单位。",
      },
      fxRevaluation: {
        summary: "发送给 AI：这次重估运行的对象数、收益、损失与各币种汇率",
        detail:
          "你的追问、教学模式与界面语言；范围、重估日、会计日期、是否冲销运行及冲销的重估日、是否已被冲销；对象数、收益、损失；各币种（≤20 个）的行数、汇率、版本、收益与损失；同一范围上一次原运行的重估日、收益与损失。不发对象、未结项、往来单位与凭证。",
      },
      flexibleBudget: {
        summary: "发送给 AI：本页 14 项输入与服务端重算的两张差异表",
        detail:
          "你的追问、教学模式与界面语言；14 项输入（产量、售价、单位标准成本与工时、费用率、固定预算与各项实际金额）；服务端用同一函数重算的弹性预算对比表与制造费用差异表。不发公司名称、科目、凭证与往来单位。",
      },
      capitalBudget: {
        summary:
          "发送给 AI：本页的初始投资、折现率与各年现金流量，以及服务端重算的五项指标与逐年表",
        detail:
          "你的追问、教学模式与界面语言；初始投资、折现率与 1–30 年的年末净现金流量；服务端用同一函数重算的静态与折现回收期、净现值、现值指数、内含报酬率与逐年表。不发公司名称、科目、凭证与往来单位。",
      },
      activityCosting: {
        summary: "发送给 AI：本页的产品表与作业表，以及服务端重算的分配率与两种方法的单位成本",
        detail:
          "你的追问、教学模式与界面语言；产品的产量、单位直接成本与工时，作业的成本、动因与各产品动因量；服务端用同一函数重算的分配率与两种方法的单位成本。不发公司名称、科目、凭证与往来单位。",
      },
      bankReconciliation: {
        summary: "发送给 AI：本页的两边余额与未达账项，以及服务端重算的调节表",
        detail:
          "你的追问、教学模式与界面语言；日记账与对账单余额，四类未达账项的摘要与金额；服务端用同一函数重算的调节后余额、判定与差额。不发公司名称、科目、凭证与往来单位。",
      },
      processCosting: {
        summary: "发送给 AI：本页的九项产量、完工程度与成本，以及服务端重算的两种方法对照表",
        detail:
          "你的追问、教学模式与界面语言；月初在产品、本月投产与完工的数量、完工程度与成本九项输入；服务端用同一函数重算的约当产量、两种单位成本、完工产品与月末在产品成本及两法差额。不发公司名称、科目、凭证与往来单位。",
      },
      badDebtAllowance: {
        summary: "发送给 AI：本页的账龄组与调整前余额，以及服务端重算的坏账准备与本期调整",
        detail:
          "你的追问、教学模式与界面语言；各账龄组的名称、应收余额与损失率，调整前坏账准备余额；服务端用同一函数重算的各组估计损失、应有余额、本期计提或转回、账面价值与比例。不发公司名称、科目、凭证、往来单位与账龄表。",
      },
      specialOrder: specialOrderInterpretLabels.zh,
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
          "Your question (verbatim, up to 500 characters), the teaching-mode flag and the interface language; company code, name, currency and amount scale; the selected month and the month before; the trial stage; each report group's opening, activity and closing totals (up to 30 groups); profit for this month and the month before; the operating, investing and financing cash inflow and outflow totals and the number of unclassified vouchers; the indirect method's net income, adjustments, working capital change per report group, and both methods' operating cash flow and their difference. It includes financial ratios: the 11 ratios and the DuPont analysis calculated from these totals (not at the post-closing stage). No account detail, journals or parties are sent.",
      },
      scenario: {
        summary:
          "Data sent to AI: this sample's step descriptions, hand-calculated figures and this company's trial totals",
        detail:
          "Your question (verbatim, up to 500 characters), the teaching-mode flag and the interface language; the sample id and month; the sample's own description of each step (up to 30 steps; none for a calculator sample); the sample's hand-calculated figures (up to 20, such as trial totals, gross profit, break-even volume or variances); for a ledger sample, this sandbox company's adjusted trial debit and credit totals for that month. No account detail, other companies' data or parties are sent.",
      },
      cvp: {
        summary: "Sent to AI: this page's five inputs and their result",
        detail:
          "Your question (up to 500 characters), the teaching flag and language; price, unit variable cost, fixed costs, target profit, actual volume and the figures calculated from them. No company, invoice, product or account detail.",
      },
      insight: {
        summary: "Sent to AI: this item's category, month, count and amount",
        detail:
          "Your question, the teaching flag and language. No document numbers or party names.",
      },
      budget: {
        summary: "Sent to AI: the saved budget and this month's actual",
        detail:
          "Your question (up to 500 characters), the teaching flag and language; each account's code, name, saved budget, actual, variance and favourable / unfavourable (up to 200 rows). No unsaved edits, journals or parties.",
      },
      segment: {
        summary: "Sent to AI: each value's and unassigned revenue, expense and profit this month",
        detail:
          "Your question, the teaching flag and language; dimension and value codes, names and whether deactivated. No accounts, journals or parties.",
      },
      variance: {
        summary:
          "Sent to AI: output, the standard cost card, actual usage and prices and the four variances",
        detail:
          "Your question (up to 500 characters), the teaching flag and language; units produced, standard quantity and price, standard hours and rate, actual quantity and price, actual hours and rate, and the four variances calculated from them with favourable / unfavourable. No accounts, company name or journals.",
      },
      ageing: {
        summary:
          "Sent to AI: ageing totals for the whole side and the 10 most overdue items (ignores the party filter)",
        detail:
          "Your question, the teaching flag and language; month, ageing date and side; ageing totals per currency (up to 10); overdue items' currency, open amount, due date, days overdue and ageing bucket. No parties or document numbers.",
      },
      reconciliation: {
        summary:
          "Sent to AI: each control account's subledger, ledger and difference at the cutoff",
        detail:
          "Your question, the teaching flag and language; month and cutoff; the accounting currency; each control account's code, name and seven amounts (up to 50). No journals or parties.",
      },
      tradeItem: {
        summary: "Sent to AI: this open item's kind, dates, amounts, ageing and settled total",
        detail:
          "Your question, the teaching flag and language; kind, side, currency, dates, original and open amounts, ageing, settlement count and settled total; invoice line count and tax codes. No parties, document numbers or product names.",
      },
      close: {
        summary: "Sent to AI: this month's period status and close checklist counts",
        detail:
          "Your question, the teaching flag and language; month and period status; the earlier-period, draft and queue counts and the earliest open earlier period. No links, journals or queue contents.",
      },
      taxStatement: {
        summary:
          "Sent to AI: the tax period's output, input, amount due, credit offset and account totals",
        detail:
          "Your question, the teaching flag and language; tax period and status; the accounting currency with output tax, input tax, the period amount, credit offset and payable after settlement; each account's code, name, net and detail count (up to 50); earlier unsettled periods (first 12 and the total); legacy detail count and net; the current payable, credit batches and credit total; the previous statement's period and amount. No fingerprint, journal lines, dimensions, events, invoices or parties.",
      },
      fxRevaluation: {
        summary: "Sent to AI: this revaluation run's object count, gain, loss and currency rates",
        detail:
          "Your question, the teaching flag and language; scope, revaluation date, accounting date, whether it is a reversal and of which date, whether it was reversed; object count, gain and loss; per currency (up to 20) the line count, rate, version, gain and loss; the previous original run of the same scope with its date, gain and loss. No objects, open items, parties or journals.",
      },
      flexibleBudget: {
        summary:
          "Sent to AI: this page's 14 inputs and both variance tables, recomputed on the server",
        detail:
          "Your question, the teaching flag and language; the 14 inputs (volumes, prices, unit standards and hours, the overhead rate, the fixed budget and the actual amounts); the flexible budget table and the overhead variance table, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
      },
      capitalBudget: {
        summary:
          "Sent to AI: this page's investment, discount rate and yearly cash flows, with the five measures and the yearly table recomputed on the server",
        detail:
          "Your question, the teaching flag and language; the initial investment, the discount rate and the year-end net cash flows of 1–30 years; the payback and discounted payback, net present value, profitability index, internal rate of return and the yearly table, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
      },
      activityCosting: {
        summary:
          "Sent to AI: this page's products and activities, with the rates and both methods' unit costs recomputed on the server",
        detail:
          "Your question, the teaching flag and language; each product's units, unit direct cost and labor hours, each activity's cost, driver and driver quantities; the rates and both methods' unit costs, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
      },
      bankReconciliation: {
        summary:
          "Sent to AI: this page's two balances and reconciling items, with the statement recomputed on the server",
        detail:
          "Your question, the teaching flag and language; the book and bank statement balances, each reconciling item's memo and amount; the adjusted balances, verdict and difference, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
      },
      processCosting: {
        summary:
          "Sent to AI: this page's nine units, completion and cost inputs, with both methods' comparison recomputed on the server",
        detail:
          "Your question, the teaching flag and language; the nine inputs — opening work in process, units started and completed, their completion and costs; the equivalent units, both unit costs, the cost of units completed and of ending work in process and the difference between the methods, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
      },
      badDebtAllowance: {
        summary:
          "Sent to AI: this page's ageing buckets and balance before adjustment, with the allowance and this period's adjustment recomputed on the server",
        detail:
          "Your question, the teaching flag and language; each bucket's name, receivable balance and loss rate, and the allowance before adjustment; each bucket's estimated loss, the required allowance, this period's provision or reversal, net receivables and the ratio, recomputed on the server with the page's own function. No company name, accounts, journals, parties or ageing report.",
      },
      specialOrder: specialOrderInterpretLabels.en,
    },
  },
} as const;
export type InterpretText = (typeof interpretLabels)["zh" | "en"];
