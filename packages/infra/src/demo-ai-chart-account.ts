import type { ChartAccountContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Words = (typeof words)[DemoLanguage];

// AI-27 (D1104 ④): category and normal side first, then purpose and manual entry, then contra
// links. Every claim follows from this row's data: the side is compared with `defaultSide`, never
// stated as a rule for the whole category, and modules are named only for control accounts.
const words = {
  zh: {
    intro: "演示解读：这是演示模式的模板，只把这个科目的主数据填进来，不是真实分析。",
    category: {
      ASSET: "资产",
      LIABILITY: "负债",
      EQUITY: "权益",
      REVENUE: "收入",
      EXPENSE: "费用",
    },
    side: { DEBIT: "借", CREDIT: "贷" },
    flow: { operating: "经营活动", investing: "投资活动", financing: "筹资活动" },
    head: (account: string, category: string, side: string) =>
      `科目 ${account} 属于${category}类，正常余额在${side}方，`,
    same: "与该类别的默认方向一致。",
    opposite: "与该类别的默认方向相反。",
    control: (module: string) => `它是控制科目，由 ${module} 模块过账，不能手工记账。`,
    clearing: "它是清算科目，用于过渡收付，期末余额应为零。",
    suspense: "它是暂记科目，用于暂挂待查明的款项，期末余额应为零。",
    manual: "允许手工记账。",
    noManual: "不允许手工记账。",
    contraOf: (c: NonNullable<ChartAccountContext["contraOf"]>) =>
      `它是 ${c.code} ${c.name} 的备抵科目，余额方向与其相反。`,
    children: (count: number, codes: string) => `它有 ${count} 个备抵科目（${codes}）。`,
    more: " 等",
    list: "、",
    inactive: "该科目已停用。",
    locked: "这是内置科目，本公司按月结教学不可编辑。",
    override: (flow: string) => `现金流量分类单独指定为${flow}。`,
    principles:
      "会计原理：类别给出科目的默认余额方向——资产、费用默认在借方，负债、权益、收入默认在贷方；没有备抵关系的一般科目也可以设为相反方向。备抵科目抵减母科目，方向与母科目相反；控制科目只由业务模块过账，保证明细账与总账一致。",
  },
  en: {
    intro:
      "Demo interpretation: a demo template with this account's master data filled in, not a real analysis. ",
    category: {
      ASSET: "an asset",
      LIABILITY: "a liability",
      EQUITY: "an equity",
      REVENUE: "a revenue",
      EXPENSE: "an expense",
    },
    side: { DEBIT: "debit", CREDIT: "credit" },
    flow: { operating: "operating", investing: "investing", financing: "financing" },
    head: (account: string, category: string, side: string) =>
      `Account ${account} is ${category} account with a normal ${side} balance, `,
    same: "the same as its category's default side. ",
    opposite: "the opposite of its category's default side. ",
    control: (module: string) =>
      `It is a control account posted by the ${module} module, so manual entries are not allowed. `,
    clearing: "It is a clearing account for amounts in transit and should be zero at period end. ",
    suspense:
      "It is a suspense account for amounts awaiting investigation and should be zero at period end. ",
    manual: "Manual entries are allowed. ",
    noManual: "Manual entries are not allowed. ",
    contraOf: (c: NonNullable<ChartAccountContext["contraOf"]>) =>
      `It is a contra account of ${c.code} ${c.name}, with the opposite side. `,
    children: (count: number, codes: string) =>
      `It has ${count} contra account${count === 1 ? "" : "s"} (${codes}). `,
    more: " and more",
    list: ", ",
    inactive: "The account is inactive. ",
    locked: "It is a built-in account, not editable in this monthly-teaching company. ",
    override: (flow: string) => `Its cash flow class is set separately to ${flow}. `,
    principles:
      "Accounting principles: the category gives an account its default side — debit for assets and expenses, credit for liabilities, equity and revenue; a general account without contra links may use the other side. A contra account reduces its parent with the opposite side; a control account is posted only by its module, so the subledger agrees with the general ledger.",
  },
} as const;

/** Purpose and manual entry: modules only for control accounts, never "allowed" for them. */
function purposeText(c: ChartAccountContext, w: Words) {
  if (c.purpose === "control") return w.control(c.controlModule ?? "");
  const purpose =
    c.purpose === "clearing" ? w.clearing : c.purpose === "suspense" ? w.suspense : "";
  return purpose + (c.manualAllowed ? w.manual : w.noManual);
}

function contraText(c: ChartAccountContext, w: Words) {
  const parent = c.contraOf ? w.contraOf(c.contraOf) : "";
  const count = c.contraChildren.length + c.omittedChildren;
  if (count === 0) return parent;
  const codes = c.contraChildren.map((child) => child.code).join(w.list);
  return parent + w.children(count, codes + (c.omittedChildren ? w.more : ""));
}

function text(c: ChartAccountContext, w: Words) {
  return [
    w.intro,
    w.head(`${c.code} ${c.name}`, w.category[c.category], w.side[c.normalSide]),
    c.normalSide === c.defaultSide ? w.same : w.opposite,
    purposeText(c, w),
    contraText(c, w),
    c.active ? "" : w.inactive,
    c.editableHere ? "" : w.locked,
    c.cashFlowClassOverride ? w.override(w.flow[c.cashFlowClassOverride]) : "",
  ]
    .join("")
    .trim();
}

export function demoChartAccount(context: ChartAccountContext): Script {
  return {
    zh: { text: text(context, words.zh), principles: words.zh.principles },
    en: { text: text(context, words.en), principles: words.en.principles },
  };
}
