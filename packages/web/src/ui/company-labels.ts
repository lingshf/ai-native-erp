// FAMA-02b (D842): the companies page's text, downloaded with its lazy chunk. The entry adds only
// the navigation label `shell.companies`; the sandbox banner carries its own two strings.
import { missingCompany, unlistedCompany } from "../companies/company-lookup.tsx";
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
    "Each click adds three sandbox companies (TB01–TB03, then TB04–TB06 …) with every sample; existing ones stay unchanged.",
  "tb.generate": "Generate a teaching-sample company",
  "tb.generating": "Generating…",
  "tb.generated":
    "Created {list}. Their months stay open for you to close; finish MA-3's allocation on the segment page.",
  "tb.generatedItem": "{code} ({samples})",
  "tb.separator": ", ",
  "tb.incomplete":
    "Generation incomplete: {code} was created but not every sample was posted. Generate again for the next company.",
  "tb.completed": " Done: {list}.",
  "tb.none": "No sample company yet.",
  "tb.list": "Textbook samples",
  "tb.sectionFa": "Financial accounting (FA)",
  "tb.sectionMa": "Management accounting (MA)",
  "tb.sectionCount": "{section} · {count} samples",
  "tb.sectionCountOne": "{section} · 1 sample",
  "tb.otherChapter": "Other chapters",
  "tb.sample": "Sample",
  "tb.chapters": "Textbook chapters",
  "tb.host": "Company",
  "tb.explainColumn": "AI explanation",
  "tb.steps": "{month} · {steps} steps",
  "tb.calculator": "Calculator",
  "tb.noData": "No company data needed",
  "tb.noHost": "Generate the sample companies first",
  "tb.allHosts": "All {count} companies",
  "tb.noBudget": "Regenerate for budget data",
  "tb.explain": "Explain this example",
  "tb.loadingCompany": "Loading company…",
  "tb.missingCompany": missingCompany("en", "{code}"),
  "tb.unlistedCompany": unlistedCompany("en", "{code}"),
  "tb.notSample": "{code} is not a sample company",
  "tb.chooseCompany": "Choose company",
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
    "每点一次新建三家沙盒公司（TB01–TB03，再点是 TB04–TB06……），合起来含全部样例；已有公司不变。",
  "tb.generate": "一键生成教学样例公司",
  "tb.generating": "正在生成…",
  "tb.generated": "已生成 {list}。当月未结账，留给你练习；MA-3 的费用分摊请在部门损益页完成。",
  "tb.generatedItem": "{code}（{samples}）",
  "tb.separator": "、",
  "tb.incomplete": "生成未完成：{code} 已建好但样例未全部过账；再点生成下一家。",
  "tb.completed": "已完成：{list}。",
  "tb.none": "还没有教学样例公司。",
  "tb.list": "教材样例",
  "tb.sectionFa": "财务会计（FA）",
  "tb.sectionMa": "管理会计（MA）",
  "tb.sectionCount": "{section} · {count} 个样例",
  "tb.sectionCountOne": "{section} · 1 个样例",
  "tb.otherChapter": "其他章节",
  "tb.sample": "样例",
  "tb.chapters": "教材章节",
  "tb.host": "所在公司",
  "tb.explainColumn": "AI 讲解",
  "tb.steps": "{month} · {steps} 步",
  "tb.calculator": "计算器",
  "tb.noData": "无需公司数据",
  "tb.noHost": "先生成样例公司",
  "tb.allHosts": "全部 {count} 家",
  "tb.noBudget": "再生成可得预算",
  "tb.explain": "讲解这个例子",
  "tb.loadingCompany": "正在加载公司…",
  "tb.missingCompany": missingCompany("zh", "{code}"),
  "tb.unlistedCompany": unlistedCompany("zh", "{code}"),
  "tb.notSample": "{code} 不是样例公司",
  "tb.chooseCompany": "选择公司",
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
