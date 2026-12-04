// FAMA-02b (D842): the companies page's text, downloaded with its lazy chunk. The entry adds only
// the navigation label `shell.companies`; the sandbox banner carries its own two strings.
import { type Language, label } from "./labels.ts";

export const companyEn = {
  "co.title": "Companies",
  "co.description":
    "Every company in this ledger. Create a real company, or a sandbox for demo and practice data.",
  "co.teachingTitle": "Teaching note",
  "co.teaching":
    "A sandbox company is a separate set of books for practice: its journals and reports never mix with a real company's, and its sandbox flag can never be changed later.",
  "co.list": "Companies in this ledger",
  "co.code": "Code",
  "co.name": "Name",
  "co.currency": "Currency",
  "co.scale": "Amount decimals",
  "co.year": "First year",
  "co.closeMode": "Close mode",
  "co.closeMode.monthly-teaching": "Monthly (teaching)",
  "co.closeMode.annual": "Annual",
  "co.kind": "Kind",
  "co.sandbox": "Sandbox",
  "co.real": "Real",
  "co.open": "Open",
  "co.selected": "Selected",
  "co.new": "New company",
  "co.sandboxField": "Practice data (sandbox)",
  "co.sandboxHint": "Cannot be changed after the company is created.",
  "co.create": "Create company",
  "co.creating": "Creating…",
  "co.created": "Company {code} was created.",
  "co.conflict":
    "Not saved: this company code already exists, or this ledger already uses the currency with a different number of decimals. Your input is kept.",
  "tb.title": "Teaching samples",
  "tb.description":
    "Each click creates three new sandbox companies (TB01, TB02, TB03, then TB04 …) that hold every textbook sample. Existing companies are never changed.",
  "tb.generate": "Generate a teaching-sample company",
  "tb.generating": "Generating…",
  "tb.generated":
    "Created {list}. Their months are left open for you to close, and MA-3's cost allocation is left for you on the segment page.",
  "tb.generatedItem": "{code} ({samples})",
  "tb.separator": ", ",
  "tb.incomplete":
    "Generation incomplete: sandbox company {code} was created, but not every sample was posted. It stays in the list; generate again to get the next company.",
  "tb.none": "No teaching-sample company yet.",
  "tb.list": "Textbook samples",
  "tb.sample": "Sample",
  "tb.chapters": "Textbook chapters",
  "tb.host": "Company",
  "tb.open": "Open",
  "tb.explainColumn": "AI explanation",
  "tb.steps": "{month} · {steps} steps",
  "tb.calculator": "Calculator",
  "tb.noData": "No company data needed",
  "tb.noHost": "Generate the teaching-sample companies first",
  "tb.allHosts": "All {count} companies",
  "tb.noBudget": "Generate again to get the budget data",
  "tb.openSample": "Open {sample}",
  "tb.explain": "Have AI explain this example",
} as const;

export const companyZh = {
  "co.title": "公司",
  "co.description": "本库的全部公司。可以新建真实公司，也可以新建用于演示与练习的沙盒公司。",
  "co.teachingTitle": "教学说明",
  "co.teaching":
    "沙盒公司是一套独立的练习账套：它的凭证与报表不会和真实公司混在一起，沙盒标记建好后不能再改。",
  "co.list": "本库的公司",
  "co.code": "代码",
  "co.name": "名称",
  "co.currency": "本位币",
  "co.scale": "金额小数位",
  "co.year": "起始年度",
  "co.closeMode": "结账方式",
  "co.closeMode.monthly-teaching": "按月（教学）",
  "co.closeMode.annual": "按年",
  "co.kind": "类型",
  "co.sandbox": "沙盒",
  "co.real": "真实",
  "co.open": "打开",
  "co.selected": "已选",
  "co.new": "新建公司",
  "co.sandboxField": "练习数据（沙盒）",
  "co.sandboxHint": "公司建好后不能再改。",
  "co.create": "创建公司",
  "co.creating": "正在创建…",
  "co.created": "已创建公司 {code}。",
  "co.conflict": "未保存：公司代码已存在，或本库已登记该币种但金额小数位不同。你的输入已保留。",
  "tb.title": "教学样例",
  "tb.description":
    "每点一次都新建三家沙盒公司（TB01、TB02、TB03，再点是 TB04……），合起来含全部教材样例；已有公司不会被改动。",
  "tb.generate": "一键生成教学样例公司",
  "tb.generating": "正在生成…",
  "tb.generated":
    "已生成 {list}。各公司当月未结账，留给你练习结账；MA-3 的费用分摊留给你在部门损益页完成。",
  "tb.generatedItem": "{code}（{samples}）",
  "tb.separator": "、",
  "tb.incomplete":
    "生成未完成：已建好沙盒公司 {code}，但样例没有全部过账。这家公司留在列表里；再点一次会生成下一家。",
  "tb.none": "还没有教学样例公司。",
  "tb.list": "教材样例",
  "tb.sample": "样例",
  "tb.chapters": "教材章节",
  "tb.host": "所在公司",
  "tb.open": "打开",
  "tb.explainColumn": "AI 讲解",
  "tb.steps": "{month} · {steps} 步",
  "tb.calculator": "计算器",
  "tb.noData": "无需公司数据",
  "tb.noHost": "先生成教学样例公司",
  "tb.allHosts": "全部 {count} 家",
  "tb.noBudget": "重新生成可得预算数据",
  "tb.openSample": "打开 {sample}",
  "tb.explain": "讲解这个例子",
} as const satisfies Record<keyof typeof companyEn, string>;

export type CompanyKey = keyof typeof companyEn;
/** Shared labels this page shows as they are. */
type SharedKey =
  | "master.loading"
  | "master.error"
  | "master.invalid"
  | "master.retry"
  | "master.loadMore";
type Params = Readonly<Record<string, string | number>>;
export type CompanyText = (key: CompanyKey | SharedKey, params?: Params) => string;

const resources = { zh: companyZh, en: companyEn } as const;
const fill = (text: string, params: Params) =>
  text.replace(/\{([^{}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`));
const isCompanyKey = (key: string): key is CompanyKey => key in companyEn;

/** The page's text function: its own keys, else the shared label. */
export function companyText(language: Language): CompanyText {
  return (key, params = {}) =>
    isCompanyKey(key) ? fill(resources[language][key], params) : label(language, key);
}
