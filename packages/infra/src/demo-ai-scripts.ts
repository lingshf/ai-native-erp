import type { AiInterpretContext } from "@erp/core/application";
import { aiDemoExamples } from "@erp/core/contracts";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import { demoBudgetInterpret } from "./demo-ai-budget-interpret.ts";
import { demoCvp } from "./demo-ai-cvp.ts";
import { type DemoTradeIntentScript, demoTradeIntentScripts } from "./demo-ai-intent-trade.ts";
import { demoTradeAnswer } from "./demo-ai-trade.ts";
import { demoVariance } from "./demo-ai-variance.ts";
import { demoFlexibleBudget } from "./demo-ai-flexible-budget.ts";
import { demoCapitalBudget } from "./demo-ai-capital-budget.ts";
import { demoActivityCosting } from "./demo-ai-activity-costing.ts";
import { demoBankReconciliation } from "./demo-ai-bank-reconciliation.ts";
import { demoProcessCosting } from "./demo-ai-process-costing.ts";
import { demoBadDebtAllowance } from "./demo-ai-bad-debt-allowance.ts";
import { demoSpecialOrder } from "./demo-ai-special-order.ts";
import { demoInventoryCosting } from "./demo-ai-inventory-costing.ts";
import { demoMakeOrBuy } from "./demo-ai-make-or-buy.ts";
import { demoCloseAnswer } from "./demo-ai-close.ts";
import { demoScenarioAnswer } from "./demo-ai-scenario.ts";
import { demoSegment } from "./demo-ai-segment.ts";
import { demoStatements } from "./demo-ai-statements.ts";
import { demoTaxFxAnswer } from "./demo-ai-tax-fx.ts";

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
const interpretScripts: Record<string, DemoInterpretScript> = {
  scenario: demoScenario,
  insight: demoInsight,
};
/** The scopes whose demo text quotes the context's own numbers (D863, D892), else the fixed text. */
function scopeScript(context: AiInterpretContext): DemoInterpretScript {
  if (context.scope === "statements") return demoStatements(context);
  if (context.scope === "variance") return demoVariance(context);
  if (context.scope === "cvp") return demoCvp(context);
  if (context.scope === "segment") return demoSegment(context);
  if (context.scope === "budget") return demoBudgetInterpret(context);
  if (context.scope === "flexibleBudget") return demoFlexibleBudget(context);
  if (context.scope === "capitalBudget") return demoCapitalBudget(context);
  if (context.scope === "activityCosting") return demoActivityCosting(context);
  if (context.scope === "bankReconciliation") return demoBankReconciliation(context);
  if (context.scope === "processCosting") return demoProcessCosting(context);
  if (context.scope === "badDebtAllowance") return demoBadDebtAllowance(context);
  if (context.scope === "specialOrder") return demoSpecialOrder(context);
  if (context.scope === "inventoryCosting") return demoInventoryCosting(context);
  if (context.scope === "makeOrBuy") return demoMakeOrBuy(context);
  const kind = typeof context.scope === "string" ? context.scope : "";
  return (
    (Object.hasOwn(interpretScripts, kind) ? interpretScripts[kind] : undefined) ?? demoInsight
  );
}
export function demoInterpretAnswer(context: AiInterpretContext): string {
  if (context.scope === "scenario") {
    const { text, principles } = demoScenarioAnswer(context)[context.language];
    return context.teaching ? `${text}\n\n${principles}` : text;
  }
  const { text, principles } =
    demoTradeAnswer(context) ??
    demoCloseAnswer(context) ??
    demoTaxFxAnswer(context) ??
    scopeScript(context)[context.language];
  return context.teaching ? `${text}\n\n${principles}` : text;
}
