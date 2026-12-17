// SPLIT-S44 (D977): the Chinese interpret panel wording, moved out of interpret-labels.ts.
import { calculatorInterpretLabels } from "./interpret-labels-calculators.ts";
import { journalEntryInterpretLabels } from "./interpret-labels-journal-entry.ts";
import { inventoryItemInterpretLabels } from "./interpret-labels-inventory-item.ts";
import { tradeOrderInterpretLabels } from "./interpret-labels-trade-order.ts";
import { tradeQuoteInterpretLabels } from "./interpret-labels-trade-quote.ts";
import { tradeInvoiceListInterpretLabels } from "./interpret-labels-trade-invoice-list.ts";
import { tradeOrderListInterpretLabels } from "./interpret-labels-trade-order-list.ts";
import { tradeQuoteListInterpretLabels } from "./interpret-labels-trade-quote-list.ts";
import { tradeInvoiceInterpretLabels } from "./interpret-labels-trade-invoice.ts";

export const interpretLabelsZh = {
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
  invalidInputs: "页面上的输入有误或未填完，本次没有发给 AI。请先在页面上改正输入，再生成解读。",
  issues: { scope_too_large: "数据超出解读范围上限", not_found: "找不到这条记录" } as Record<
    string,
    string
  >,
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
      summary: "发送给 AI：本页的初始投资、折现率与各年现金流量，以及服务端重算的五项指标与逐年表",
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
    ...calculatorInterpretLabels.zh,
    journalEntry: journalEntryInterpretLabels.zh,
    inventoryItem: inventoryItemInterpretLabels.zh,
    tradeOrder: tradeOrderInterpretLabels.zh,
    tradeQuote: tradeQuoteInterpretLabels.zh,
    tradeInvoiceList: tradeInvoiceListInterpretLabels.zh,
    tradeOrderList: tradeOrderListInterpretLabels.zh,
    tradeQuoteList: tradeQuoteListInterpretLabels.zh,
    tradeInvoice: tradeInvoiceInterpretLabels.zh,
  },
} as const;
