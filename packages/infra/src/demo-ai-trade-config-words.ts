import { dayInWords } from "./demo-ai-day.ts";

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;
/** A list names no code when even the first is too wide; the sentence still gives the count. */
const zhList = (shown: string) => (shown ? `（${shown}）` : "");
const enList = (shown: string) => (shown ? ` (${shown})` : "");

// AI-31 (D1167 ③): what the row is, then what it does when invoicing and settling, then its date
// range and status. Every sentence about discounts, deductibility, profiles, dimension precedence,
// zero rates and the inactive state comes from `tradeConfigClaims`, never from the data directly.
// Referenced objects are named by code only: the context never reads them.
export const tradeConfigWords = {
  zh: {
    day: (date: string) => dayInWords(date, "zh"),
    intro: "演示解读：这是演示模式的模板，只把这一行配置填进来，不是真实分析。",
    list: "、",
    more: (count: number) => ` 等 ${count} 项`,
    empty: "空",
    role: { vendor: "供应商", customer: "客户", both: "供应商和客户" },
    party: (code: string, name: string, role: string) =>
      `这是交易伙伴 ${code} ${name}，可作${role}。`,
    profile: {
      AP: (code: string) => `作为供应商时，开票与付款按 AP 过账配置 ${code} 记账。`,
      AR: (code: string) => `作为客户时，开票与收款按 AR 过账配置 ${code} 记账。`,
    },
    terms: (code: string) => `付款条件引用编码 ${code}。`,
    type: { expense: "费用", service: "服务", stock: "库存" },
    product: (code: string, name: string, type: string) =>
      `这是产品 ${code} ${name}，类型为${type}。`,
    account: {
      expenseAccount: "费用",
      revenueAccount: "收入",
      inventoryAccount: "存货",
      cogsAccount: "销货成本",
      shrinkageAccount: "盘亏",
      overageAccount: "盘盈",
    },
    accounts: (pairs: string) => `开票时引用的科目编码：${pairs}。`,
    taxCodes: (count: number, shown: string) =>
      `允许 ${count} 个税码${zhList(shown)}，开票行只能选这些税码。`,
    dimensions: (count: number, shown: string) => `默认维度 ${count} 个${zhList(shown)}。`,
    productWins: "开票时产品的默认维度覆盖伙伴的同名默认维度。",
    side: { AP: "应付（AP）", AR: "应收（AR）" },
    profileRow: (code: string, name: string, side: string) =>
      `这是${side}过账配置 ${code} ${name}。`,
    profileAccounts: (control: string, advance: string, cash: string, discount: string) =>
      `开票记入控制科目 ${control}，预付或预收款记入 ${advance}，核销时的收付款走现金科目 ${cash}，现金折扣记入 ${discount}。`,
    termsRow: (code: string, name: string) => `这是付款条件 ${code} ${name}。`,
    due: (days: number) => `到期日 = 单据日 + ${days} 天。`,
    discount: {
      none: () => "没有现金折扣。",
      offer: (days: number, percent: string) =>
        `按此条件，发票在单据日起 ${days} 天内（含第 ${days} 天）核销时，可选择按本次核销部分的不含税金额享 ${percent}% 折扣；贷项等其他单据不享。是否真的可享还取决于核销日期与下面的部分核销条件。`,
      partial: "发票部分核销时，本次核销部分也可享折扣。",
      wholeOnly:
        "只有此前未核销过的发票在一次核销中结清全额时才可享折扣；先部分付款、之后再结清余额的，余额核销不享折扣。",
    },
    mode: { ordinary: "普通税码", zero: "零税率税码", exempt: "免税税码" },
    taxRow: (code: string, name: string, mode: string) => `这是税码 ${code} ${name}，${mode}。`,
    rates: (count: number, shown: string) => `共 ${count} 段税率${zhList(shown)}。`,
    rate: (from: string, to: string, percent: string) => `${from} 至 ${to} 为 ${percent}%`,
    taxAccounts: (input: string, output: string) => `进项税科目 ${input}，销项税科目 ${output}。`,
    allZero: "这是零税率 / 免税税码，各段税率都是 0。",
    deductible: {
      full: () => "采购时进项税全额可抵扣。",
      partial: (percent: string) =>
        `采购时只有 ${percent}% 可抵扣，其余计入费用（采购成本）；销售没有不可抵扣部分。`,
    },
    range: (from: string, to: string) => `日期区间 ${from} 至 ${to}。`,
    inactive: "已停用。",
    principles: {
      tradeParty:
        "会计原理：伙伴决定开票时用哪个过账配置（也就决定了应收应付的控制科目）和哪个付款条件；允许的税码限制发票行可选的税码。",
      tradeProduct:
        "会计原理：产品决定发票行记入哪个费用或收入科目；允许的税码限制发票行可选的税码。",
      tradeProfile: "会计原理：控制科目汇总同一类伙伴的全部未结发票，明细账与总账可以逐笔核对。",
      termsPlain: "会计原理：付款条件决定到期日，账龄与逾期都按到期日计算。",
      termsDiscount:
        "会计原理：现金折扣鼓励提前付款；折扣按本次核销部分的不含税金额计算，记入过账配置的折扣科目。",
      taxFull: "会计原理：可抵扣的进项税日后抵减销项税，不计入采购成本。",
      taxPartial: "会计原理：不可抵扣的进项税不能抵减销项税，只能计入采购成本或费用。",
    },
  },
  en: {
    day: (date: string) => dayInWords(date, "en"),
    intro: "Demo interpretation: a template filled with this row, not a real analysis. ",
    list: ", ",
    more: (count: number) => ` and ${count} more`,
    empty: "empty",
    role: { vendor: "a vendor", customer: "a customer", both: "a vendor and a customer" },
    party: (code: string, name: string, role: string) =>
      `This is trade party ${code} ${name}; it can act as ${role}. `,
    profile: {
      AP: (code: string) => `As a vendor it posts through AP posting profile ${code}. `,
      AR: (code: string) => `As a customer it posts through AR posting profile ${code}. `,
    },
    terms: (code: string) => `Payment terms: code ${code}. `,
    type: { expense: "expense", service: "service", stock: "stock" },
    product: (code: string, name: string, type: string) =>
      `This is product ${code} ${name}, of type ${type}. `,
    account: {
      expenseAccount: "expense",
      revenueAccount: "revenue",
      inventoryAccount: "inventory",
      cogsAccount: "cost of goods sold",
      shrinkageAccount: "shrinkage",
      overageAccount: "overage",
    },
    accounts: (pairs: string) => `Account codes it references when invoicing: ${pairs}. `,
    taxCodes: (count: number, shown: string) =>
      `Invoice lines may pick only its ${plural(count, "tax code")}${enList(shown)}. `,
    dimensions: (count: number, shown: string) => `Default dimensions: ${count}${enList(shown)}. `,
    productWins:
      "On an invoice, the product's default dimensions override the party's of the same name. ",
    side: { AP: "payables (AP)", AR: "receivables (AR)" },
    profileRow: (code: string, name: string, side: string) =>
      `This is ${side} posting profile ${code} ${name}. `,
    profileAccounts: (control: string, advance: string, cash: string, discount: string) =>
      `Invoices post to control account ${control}, advances to ${advance}, settlement payments through cash account ${cash}, and cash discounts to ${discount}. `,
    termsRow: (code: string, name: string) => `These are payment terms ${code} ${name}. `,
    due: (days: number) => `The due date is the document date plus ${days} days. `,
    discount: {
      none: () => "These terms give no cash discount. ",
      offer: (days: number, percent: string) =>
        `Under these terms an invoice settled within ${days} days of its document date (day ${days} included) may take ${percent}% off the net-of-tax amount of the part settled; credit notes and other documents never do. Whether an invoice really qualifies also depends on its settlement date and the partial-settlement rule below. `,
      partial: "When an invoice is settled in part, the part settled may also take the discount. ",
      wholeOnly:
        "Only an invoice never settled before and cleared in full in one settlement may take the discount: an invoice part-paid first and settled later gets no discount on the balance. ",
    },
    mode: {
      ordinary: "an ordinary tax code",
      zero: "a zero-rated tax code",
      exempt: "an exempt tax code",
    },
    taxRow: (code: string, name: string, mode: string) =>
      `This is tax code ${code} ${name}, ${mode}. `,
    rates: (count: number, shown: string) =>
      `It has ${plural(count, "rate segment")}${enList(shown)}. `,
    rate: (from: string, to: string, percent: string) => `${from} to ${to}: ${percent}%`,
    taxAccounts: (input: string, output: string) =>
      `Input tax account ${input}, output tax account ${output}. `,
    allZero: "This is a zero-rated or exempt tax code: every rate is 0. ",
    deductible: {
      full: () => "Purchase tax under this code is fully deductible. ",
      partial: (percent: string) =>
        `On purchases only ${percent}% of the tax is deductible; the rest goes to expense (the purchase cost). Sales have no non-deductible part. `,
    },
    range: (from: string, to: string) => `Its date range is ${from} to ${to}. `,
    inactive: "It is inactive. ",
    principles: {
      tradeParty:
        "Accounting principles: the party picks its invoices' posting profile (hence their control account) and payment terms.",
      tradeProduct:
        "Accounting principles: the product picks the expense or revenue account an invoice line posts to; its allowed tax codes limit what invoice lines may pick.",
      tradeProfile:
        "Accounting principles: a control account sums every open invoice of one kind of party, so the subledger can be matched to the ledger item by item.",
      termsPlain:
        "Accounting principles: payment terms set the due date, and ageing and overdue days count from it.",
      termsDiscount:
        "Accounting principles: a cash discount rewards early payment; it is worked out on the net-of-tax amount of the part settled and posted to the posting profile's discount account.",
      taxFull:
        "Accounting principles: deductible input tax later offsets output tax and is not part of the purchase cost.",
      taxPartial:
        "Accounting principles: non-deductible input tax cannot offset output tax, so it becomes part of the purchase cost or expense.",
    },
  },
} as const;
