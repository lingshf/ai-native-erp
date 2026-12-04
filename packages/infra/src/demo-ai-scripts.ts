import type { AiInterpretContext } from "@erp/core/application";
import { aiDemoExamples } from "@erp/core/contracts";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import { demoBudget } from "./demo-ai-budget.ts";
import { type DemoTradeIntentScript, demoTradeIntentScripts } from "./demo-ai-intent-trade.ts";
import { demoTradeAnswer } from "./demo-ai-trade.ts";
import { demoVariance } from "./demo-ai-variance.ts";
import { demoCloseAnswer } from "./demo-ai-close.ts";
import { demoScenarioAnswer } from "./demo-ai-scenario.ts";

export type DemoLanguage = "zh" | "en";
export interface DemoScript {
  /** Matched against the prompt; the first matching script wins. */
  readonly match: RegExp;
  readonly memo: Record<DemoLanguage, string>;
  readonly rationale: Record<DemoLanguage, string>;
  readonly explain: Record<DemoLanguage, string>;
  readonly debit: string;
  readonly credit: string;
  readonly amount: string;
}

// D849: template accounts only (master-data.ts template): 1000 cash, 4000 service revenue, 5000 rent.
export const demoScripts: readonly DemoScript[] = [
  {
    match: /房租|\brent\b/iu,
    memo: { zh: "演示：现金支付本月房租", en: "Demo: rent paid in cash" },
    rationale: {
      zh: "演示脚本：房租是本月费用，借记 5000 租金费用；现金减少，贷记 1000 现金。",
      en: "Demo script: rent is this month's expense, so debit 5000 Rent expense; cash goes down, so credit 1000 Cash.",
    },
    explain: {
      zh: "演示讲解：支付房租让费用增加、现金减少。费用类科目增加记借方，资产类科目减少记贷方，借贷金额相等，所以利润减少 3,000，现金也减少 3,000。",
      en: "Demo explanation: paying rent raises an expense and lowers cash. Expenses increase on the debit side and assets decrease on the credit side; both sides are equal, so profit and cash each fall by 3,000.",
    },
    debit: "5000",
    credit: "1000",
    amount: "3000",
  },
  {
    match: /服务收入|\bservices?\b/iu,
    memo: { zh: "演示：收到现金服务收入", en: "Demo: cash service revenue" },
    rationale: {
      zh: "演示脚本：收到现金，借记 1000 现金；提供服务取得收入，贷记 4000 服务收入。",
      en: "Demo script: cash comes in, so debit 1000 Cash; the service earns revenue, so credit 4000 Service revenue.",
    },
    explain: {
      zh: "演示讲解：现金收入让资产增加、收入增加。资产增加记借方，收入增加记贷方，所以利润增加 5,000，现金也增加 5,000。",
      en: "Demo explanation: a cash sale raises an asset and revenue. Assets increase on the debit side and revenue increases on the credit side, so profit and cash each rise by 5,000.",
    },
    debit: "1000",
    credit: "4000",
    amount: "5000",
  },
  // FAMA-01 (D848): FA-1 step 5, the textbook sample's AI touchpoint (`fa1ServiceCycle.aiTouchpoint`).
  {
    match: /设计服务/u,
    memo: {
      zh: "演示：提供设计服务收到银行存款",
      en: "Demo: design services paid to the bank",
    },
    rationale: {
      zh: "演示脚本：银行存款增加，借记 1000；提供设计服务取得收入，贷记 4000 服务收入。",
      en: "Demo script: the bank balance goes up, so debit 1000; the design service earns revenue, so credit 4000 Service revenue.",
    },
    explain: {
      zh: "演示讲解：收到服务款让资产增加、收入增加。资产增加记借方，收入增加记贷方，所以利润增加 8,000，银行存款也增加 8,000。",
      en: "Demo explanation: payment for a service raises an asset and revenue. Assets increase on the debit side and revenue on the credit side, so profit and the bank balance each rise by 8,000.",
    },
    debit: "1000",
    credit: "4000",
    amount: "8000",
  },
];

export function demoLanguage(prompt: string): DemoLanguage {
  return /[\u3400-\u9fff]/u.test(prompt) ? "zh" : "en";
}

export function demoUnsupported(language: DemoLanguage): string {
  const lead =
    language === "zh" ? "演示模式只支持以下示例：" : "Demo mode only supports these examples: ";
  return `${lead}${aiDemoExamples[language].join(language === "zh" ? "；" : "; ")}`;
}

/** AI-02 (D851): intent-mode scripts; the first match wins. Journals reuse the two D849 scripts. */
export type DemoIntentScript =
  | {
      readonly match: RegExp;
      readonly kind: "journal";
      readonly journal: DemoScript;
    }
  | {
      readonly match: RegExp;
      readonly kind: "invoice";
      readonly side: "AP" | "AR";
      readonly quantity: string;
      readonly unitPrice: string;
      readonly currency?: string;
      /** The script applies only when the context has this party and stock product for its side. */
      readonly requires?: { readonly party: string; readonly product: string };
      readonly explanation: Record<DemoLanguage, string>;
    }
  | DemoTradeIntentScript;
const [rentScript, servicesScript] = demoScripts as [DemoScript, DemoScript];
export const demoIntentScripts: readonly DemoIntentScript[] = [
  // AI-07 (D865): redirects, orders and quotes first, so they win over every invoice below.
  ...demoTradeIntentScripts,
  // AI-03 (D853): a foreign-currency purchase; listed first so it wins over the plain one.
  {
    match: /(?:赊购|\bbuy\b.*\bon credit\b).*(?:美元|\bUSD\b)/iu,
    kind: "invoice",
    side: "AP",
    quantity: "10",
    unitPrice: "20",
    currency: "USD",
    explanation: {
      zh: "演示脚本：以美元向供应商赊购商品，生成一张美元应付（AP）发票候选：10 件，单价 20 美元，税码取该商品的默认税码。",
      en: "Demo script: a purchase on credit in USD becomes a USD AP invoice candidate: 10 units at 20 USD, using the product's default tax code.",
    },
  },
  // FAMA-05 (D859): only the exact FA-2 teaching prompt, and only with its supplier and product;
  // otherwise it falls through to the generic purchase below.
  {
    match: /^\s*向远山纸业赊购笔记本 200 本，单价 10 元[。.！!]?\s*$/u,
    kind: "invoice",
    side: "AP",
    quantity: "200",
    unitPrice: "10",
    requires: { party: "远山纸业", product: "笔记本" },
    explanation: {
      zh: "演示脚本：FA-2 教学样例，向远山纸业赊购笔记本，生成一张应付（AP）发票候选：200 本，单价 10，税码取该商品的默认税码。",
      en: "Demo script: the FA-2 teaching prompt becomes an AP invoice candidate from 远山纸业 for 200 notebooks at 10, using the product's default tax code.",
    },
  },
  {
    match: /赊购|\bbuy\b.*\bon credit\b/iu,
    kind: "invoice",
    side: "AP",
    quantity: "10",
    unitPrice: "20",
    explanation: {
      zh: "演示脚本：向供应商赊购商品，生成一张应付（AP）发票候选：10 件，单价 20，税码取该商品的默认税码。",
      en: "Demo script: a purchase on credit becomes an AP invoice candidate: 10 units at 20, using the product's default tax code.",
    },
  },
  {
    match: /赊销|\bsell\b.*\bon credit\b/iu,
    kind: "invoice",
    side: "AR",
    quantity: "5",
    unitPrice: "30",
    explanation: {
      zh: "演示脚本：赊销给客户，生成一张应收（AR）发票候选：5 件，单价 30，税码取该商品的默认税码。",
      en: "Demo script: a sale on credit becomes an AR invoice candidate: 5 units at 30, using the product's default tax code.",
    },
  },
  { match: rentScript.match, kind: "journal", journal: rentScript },
  { match: servicesScript.match, kind: "journal", journal: servicesScript },
];

export function demoIntentUnsupported(language: DemoLanguage): string {
  const lead =
    language === "zh"
      ? "演示模式的“问 AI”只支持以下示例："
      : "Demo mode Ask AI only supports these examples: ";
  return `${lead}${aiIntentDemoExamples[language].join(language === "zh" ? "；" : "; ")}`;
}

type DemoInterpretScript = Record<DemoLanguage, { text: string; principles: string }>;
/** AI-04 (D836): the fixed demo interpretation, in the requested language, with the teaching section. */
const demoStatements: DemoInterpretScript = {
  zh: {
    text: "演示解读：这是演示模式的固定文字，不是对本月数字的真实分析。利润等于本月收入减费用；资产负债表上，资产等于负债加所有者权益，本月利润会增加权益。与上月相比，请看各报表分组“本期”列的变化最大的几项。",
    principles:
      "会计原理：权责发生制——收入在赚取时、费用在发生时确认，与收付现金的时间无关；借贷记账法保证每笔凭证借贷相等，所以试算平衡。",
  },
  en: {
    text: "Demo interpretation: this is fixed demo text, not a real analysis of this month's numbers. Profit is this month's revenue less expenses; on the balance sheet, assets equal liabilities plus equity, and this month's profit adds to equity. To compare with last month, look at the report groups whose activity changed most.",
    principles:
      "Accounting principles: accrual basis — revenue is recognised when earned and expenses when incurred, whenever cash moves; double entry keeps every journal's debits equal to its credits, so the trial balance agrees.",
  },
};
/** FAMA-02b (D842): the fixed demo explanation of a teaching sample. */
const demoScenario: DemoInterpretScript = {
  zh: {
    text: "演示讲解：这是演示模式的固定文字，不是对这个样例的真实分析。样例按顺序记录一个月的业务：每一步都是一张借贷相等的凭证，月末再做调整分录，让收入和费用落在它们所属的月份。把调整后试算的借、贷合计和样例的手算数字对比：相等只说明这两个合计与手算数字一致，不能证明每张凭证都对（同样的金额记到不同科目，合计也可能相同）；不等说明数字有出入，演示 AI 不知道是哪处改动造成的。",
    principles:
      "会计原理：配比原则——当月的费用与当月赚取的收入一起确认；调整分录把预付、应计和折旧分摊到正确的期间，再由结账把损益结转到留存收益。",
  },
  en: {
    text: "Demo explanation: this is fixed demo text, not a real analysis of this sample. The sample records one month of business in order: every step is a journal whose debits equal its credits, and month-end adjusting entries put revenue and expenses in the month they belong to. Compare the adjusted trial debit and credit totals with the sample's hand-calculated figures: equal totals only mean these two totals agree with the hand-calculated figures, not that every journal is right (the same amounts in different accounts can give the same totals); different totals mean the numbers differ, and the demo AI does not know which change caused it.",
    principles:
      "Accounting principles: matching — a month's expenses are recognised with the revenue they helped earn; adjusting entries spread prepayments, accruals and depreciation into the right period, and closing then moves profit into retained earnings.",
  },
};
/** FAMA-03 (D857): the fixed demo interpretation of a cost-volume-profit result. */
const demoCvp: DemoInterpretScript = {
  zh: {
    text: "演示解读：这是演示模式的固定文字，不是对这组数字的真实分析。单价减单位变动成本是单位边际贡献，每多卖一件就多这么多钱弥补固定成本；固定成本除以单位边际贡献得到保本销量，实际销量超出保本销量的部分就是安全边际，越大越安全。经营杠杆系数说明销量变动 1% 时利润变动几个百分点；敏感性表里系数绝对值最大的因素对利润影响最大，通常是单价。",
    principles:
      "管理会计原理：成本性态——成本分为随销量变动的变动成本和在相关范围内不变的固定成本；本量利分析就建立在这一划分和“单价、单位变动成本在相关范围内不变”的假设上。",
  },
  en: {
    text: "Demo interpretation: this is fixed demo text, not a real analysis of these numbers. Price less unit variable cost is the unit contribution: each extra unit sold adds that much towards fixed costs. Fixed costs divided by unit contribution give the break-even volume, and the actual volume above it is the margin of safety — the larger, the safer. Operating leverage says how many percent profit moves when volume moves 1%; in the sensitivity table, the factor with the largest coefficient moves profit most, usually price.",
    principles:
      "Management accounting principles: cost behaviour — costs split into variable costs that move with volume and fixed costs that stay put within the relevant range; cost-volume-profit analysis rests on this split and on price and unit variable cost staying constant within that range.",
  },
};
/** AI-05 (D839): the fixed demo explanation of one home-page attention item. */
const demoInsight: DemoInterpretScript = {
  zh: {
    text: "演示讲解：这是演示模式的固定文字，不是对这一条的真实分析。首页列出的是本月需要处理的事项：逾期的应收要催收，逾期的应付要安排付款，草稿和待转队列要过账或撤回，结账阻塞项清掉后才能结账，零成本库存要核对入库成本，外币敞口说明汇率变动会影响利润。点进链接可以看到明细并在对应页面处理。",
    principles:
      "会计原理：权责发生制与期间配比——本月的业务要在本月入账、核对完毕，结账前的每个未决事项都会影响这个月报表的完整与准确。",
  },
  en: {
    text: "Demo explanation: this is fixed demo text, not a real analysis of this item. The home list shows what needs handling this month: overdue receivables to collect, overdue payables to schedule, drafts and queued events to post or withdraw, close blockers to clear before closing, zero-cost stock to check against its receipt cost, and foreign-currency exposure that exchange-rate moves will turn into gains or losses. Follow the link to see the detail and resolve it on that page.",
    principles:
      "Accounting principles: accrual and period matching — the month's business must be recorded and checked within the month; every open item left before closing affects the completeness and accuracy of that month's statements.",
  },
};
/** FAMA-06 (D862): the fixed demo interpretation of a departmental P&L. */
const demoSegment: DemoInterpretScript = {
  zh: {
    text: "演示解读：这是演示模式的固定文字，不是对这张表的真实分析。部门损益把本月的收入和费用按部门拆开：利润为负的部门要看是收入不足还是费用偏高；行政等服务部门通常只有费用，把它的费用按人数等动因分摊给受益部门后，各部门利润才可比。“未分配”是没有填部门的收入和费用，各列加上它正好等于利润表。标为“已停用”的部门保留本月的历史数字。",
    principles:
      "管理会计原理：责任会计与受益原则——按部门归集收入和费用来考核各责任中心；共同费用按受益程度（动因）分摊，分摊只在部门之间移动费用，不改变公司总利润。",
  },
  en: {
    text: "Demo interpretation: this is fixed demo text, not a real analysis of this table. The departmental P&L splits the month's revenue and expenses by department: for a department with a loss, check whether revenue is short or expenses are high. Service departments such as administration usually carry only expenses; once their costs are allocated to the departments they serve, by a driver such as headcount, departmental profits become comparable. “Unassigned” is revenue and expense without a department; the columns plus it add up to the income statement. A deactivated department keeps this month's figures for history.",
    principles:
      "Management accounting principles: responsibility accounting and the benefit principle — revenue and costs are gathered by department to assess each responsibility centre; shared costs are allocated by how much each department benefits (the driver), which moves costs between departments without changing the company's total profit.",
  },
};
const interpretScripts: Record<string, DemoInterpretScript> = {
  scenario: demoScenario,
  cvp: demoCvp,
  insight: demoInsight,
  budget: demoBudget,
  segment: demoSegment,
};
export function demoInterpretAnswer(context: AiInterpretContext): string {
  if (context.scope === "scenario") {
    const { text, principles } = demoScenarioAnswer(context)[context.language];
    return context.teaching ? `${text}\n\n${principles}` : text;
  }
  const kind = typeof context.scope === "string" ? context.scope : "";
  const script =
    context.scope === "variance"
      ? demoVariance(context)
      : ((Object.hasOwn(interpretScripts, kind) ? interpretScripts[kind] : undefined) ??
        demoStatements);
  const { text, principles } =
    demoTradeAnswer(context) ?? demoCloseAnswer(context) ?? script[context.language];
  return context.teaching ? `${text}\n\n${principles}` : text;
}
