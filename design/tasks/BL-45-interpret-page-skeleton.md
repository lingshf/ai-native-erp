# Backlog 45：抽出 ✦ 解读页共用骨架（S85 ③）

- **来源**：#1231 评审（FA-44 可读性）：`Workspace` / `blockedReason` / `answeredKey` 几乎逐字重复 FA-43 的页面骨架，“已是第 3 份以上复制，值得开 Backlog”；#1228 评审 nit 2：`working-capital-financing-claim-text.ts:118-122` 的 `workingCapitalFinancingGrouped` 与 `managerial-statement-analysis-claim-text.ts:118` 逐字重复。main 上 `design/tasks/S84.md:157`（Backlog 表）登记为 Backlog 45（P2）。
- **排期**：S85 第三个槽位（S84.md:116 D1346 ③）。清扫项，不占决定号。**先于** S85 ① FA-45（FAMA-92，`customerLoyaltyPoints`）与 ② MA-43（FAMA-93，`safetyStock`）合并。这两页的任务书写“按 BL-45 合并后的实际导出”，所以本项合并后 helper 的导出名（下文“设计 1”）就是这两份任务书引用的契约；改名要在 PR 描述里写明。
- **基线**：`origin/main` cc4bd654。下文所有 path:line 都按这个提交核对。开工前 rebase 到最新 main，按规则 18 重新核对行号；行号偏了就改用新行号，结构变了先报 PO。
- **开工条件**：本书 PR 已合并；无其他前置。
- **性质**：只重构。页面行为、DOM、id、aria、CSS 类名、✦ 请求与回答原文都不变；现有测试断言一条不改（只许改 import 与下文“测试 2”说明的取数方式）。不需要独立 QA，由评审对截图（见“可读性”）。

## 现状

### 1. 骨架的样子（以 FA-43 为准）

`packages/web/src/sale-leaseback/SaleLeaseback.tsx`：

- `:55-60` `blockedReason(state, panel, t)`：依次为 `panel.pending` → `t("slb.pending")`（:56）；有 `state.result` → `undefined`（:57）；有 `state.rules` → `t("slb.outOfScope")`（:58）；否则 `firstFieldReason(state, t, "slb")`（:59，`packages/web/src/management/calculator-page.ts:20-29`）。
- `:63-69` `answeredKey(panel)`：`scope?.kind !== "saleLeaseback"` 时返回 `undefined`（:65）；`scope.input as unknown as SaleLeasebackInput`（:67）；`businessKey(panel.answered.company, input, fieldCodes(input))`（:68）。
- `:78-119` `Workspace`：`useSaleLeaseback()`（:80）；`useResetOnCompanyChange<PanelState>(company, closedPanel)`（:81，换公司就关面板）；`stale` 用当前 `businessKey(company, state.form, state.codes)` 比对（:83-84，当前键用 `state.codes`，不重跑字段规则，D1280 ③）；输入卡（:88）；`<section className="slb-results" aria-labelledby="slb-results">`（:89）里依次是标题 `<h3 id="slb-results">{t("slb.results")}</h3>`（:91）、`InterpretButton`（:92-105，`key={company}`，`target` 由 `company`、`thisMonth()`、`{ kind, input: { ...state.form } }` 组成，`label`/`ariaLabel` 都是 `t("slb.explain")`，`blocked={blocked}`）、`{blocked && !panel.pending && <p className="slb-note">}`（:107）、`slb.privacy` 提示（:108）、`role="status"` 的 `slb-stale`（:109-111）、规则表（:112）、结果（:113-115）。
- `:5-6` 有注释“Same import order as High-low: the preload lists match, which keeps the first screen within its budget”。import 顺序会影响首屏，所以本项必须量首屏。

### 2. 复制份数（cc4bd654）

`git grep -n "function blockedReason" cc4bd654 -- packages/web/src` 有 75 处，`function answeredKey` 有 49 处，`useResetOnCompanyChange<PanelState>` 有 48 处（48 个文件）。按骨架分成四类：

**A. 与 FA-43 逐字相同（16 页）。** 从 `blockedReason` 到文件末尾，只有前缀、`kind`、类型名、换行不同（用脚本把前缀、kind、类型名规范化后逐行比对得出）。

| # | 页面 | 前缀 | kind | 行数 | blockedReason | answeredKey | Workspace |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `packages/web/src/convertible-bond/ConvertibleBond.tsx` | `cvb` | `convertibleBond` | 125 | :56-61 | :64-70 | :79-125 |
| 2 | `packages/web/src/defined-benefit-plan/DefinedBenefitPlan.tsx` | `dbp` | `definedBenefitPlan` | 134 | :61-70 | :73-79 | :88-134 |
| 3 | `packages/web/src/enterprise-valuation/EnterpriseValuation.tsx` | `ev` | `enterpriseValuation` | 133 | :60-69 | :72-78 | :87-133 |
| 4 | `packages/web/src/equity-method-transition/EquityMethodTransition.tsx` | `emt` | `equityMethodTransition` | 137 | :64-73 | :76-82 | :91-137 |
| 5 | `packages/web/src/fair-value-measurement/FairValueMeasurement.tsx` | `fvm` | `fairValueMeasurement` | 137 | :64-73 | :76-82 | :91-137 |
| 6 | `packages/web/src/lease-or-buy/LeaseOrBuy.tsx` | `lb` | `leaseOrBuy` | 116 | :52-57 | :60-66 | :75-116 |
| 7 | `packages/web/src/lessor-lease/LessorLease.tsx` | `ll` | `lessorLease` | 116 | :52-57 | :60-66 | :75-116 |
| 8 | `packages/web/src/managerial-statement-analysis/ManagerialStatementAnalysis.tsx` | `msa` | `managerialStatementAnalysis` | 145 | :68-77 | :80-86 | :99-145 |
| 9 | `packages/web/src/option-valuation/OptionValuation.tsx` | `ov` | `optionValuation` | 121 | :52-57 | :60-66 | :75-121 |
| 10 | `packages/web/src/project-sensitivity/ProjectSensitivity.tsx` | `pjs` | `projectSensitivity` | 137 | :64-73 | :76-82 | :91-137 |
| 11 | `packages/web/src/sale-leaseback/SaleLeaseback.tsx` | `slb` | `saleLeaseback` | 119 | :55-60 | :63-69 | :78-119 |
| 12 | `packages/web/src/short-term-financing/ShortTermFinancing.tsx` | `stf` | `shortTermFinancing` | 135 | :62-71 | :74-80 | :89-135 |
| 13 | `packages/web/src/sustainable-growth/SustainableGrowth.tsx` | `sg` | `sustainableGrowth` | 124 | :55-60 | :63-69 | :78-124 |
| 14 | `packages/web/src/variable-consideration/VariableConsideration.tsx` | `vc` | `variableConsideration` | 133 | :60-69 | :72-78 | :87-133 |
| 15 | `packages/web/src/working-capital-financing/WorkingCapitalFinancing.tsx` | `wcf` | `workingCapitalFinancing` | 146 | :69-78 | :81-87 | :100-146 |
| 16 | `packages/web/src/stock-valuation/StockValuation.tsx` | `sv` | `stockValuation` | 120 | :51-56 | :59-65 | :74-120 |

**B. 缺规则分支（6 页）。** 用 `firstFieldReason`，但没有 `state.rules` → `outOfScope` 这一步，也不渲染规则表：
- `accounting-policy-change/AccountingPolicyChange.tsx:61`（answeredKey :72）
- `bond-valuation/BondValuation.tsx:51`（:58）
- `business-combination/BusinessCombination.tsx:62`（:73）
- `fx-statement-translation/FxStatementTranslation.tsx:61`（:72）
- `portfolio-risk/PortfolioRisk.tsx:56`
- `product-pricing/ProductPricing.tsx:51`

**C. 旧式 ✦ 页（27 页）。** 有 `answeredKey`，但不用 `firstFieldReason`：拦截理由是 `t(issues.size > 0 ? …fixFields : …incomplete)` 一类整句；`businessKey(company, state.form|input)` 只有两个参数；有的另带 `wireInput` 或平局分支。例：`high-low/HighLow.tsx:51`（answeredKey :58）、`financial-leverage/FinancialLeverage.tsx:58`（:66，有规则但用 fixFields）、`economic-value-added/EconomicValueAdded.tsx:59`（:70）。完整清单：asset-group-impairment、borrowing-costs、cost-of-capital、credit-policy、debt-restructuring、dividend-policy、earnings、economic-value-added、error-correction、financial-leverage、funding-need-forecast、government-grant、held-for-sale、high-low、intangible、investment-property、management/CashBudget、management/EconomicOrderQuantity、management/JointProducts、management/SupportAllocation、nonmonetary-exchange、optimal-cash-balance、provisions、revenue、sales-mix、share-based-payment、subsequent-events。

**D. 无 ✦ 骨架（26 页）。** 有 `blockedReason(state, t)`，但没有 `answeredKey`（如银行对账、利润分配、financial-instruments/*）。和本项无关。

### 3. 分组函数

- `packages/core/src/contracts/managerial-statement-analysis-claim-text.ts:118-123` `managerialStatementAnalysisGrouped`：显式拆出 ASCII `-`；`whole = "0"` 的默认值实际从不生效（`split` 的第 0 项总是字符串），整数部分为空时输出仍为空，如 `".5"` → `".5"`。它是 `:129` `format` 参数的默认值，桶文件 `managerial-statement-analysis.ts:54` 再导出了它。
- `packages/core/src/contracts/working-capital-financing-claim-text.ts:118-122` `workingCapitalFinancingGrouped`：不单独处理负号，但 `\B` 不会在 `-` 与首位数字之间匹配，所以负数结果与 MSA 版相同；整数部分为空时给 `""`。两版对所有输入等价。它是 `:128` 的默认值。
- 两者用同一正则 `/\B(?=(\d{3})+$)/gu`。全仓再无别处引用这两个名字（`git grep -n "Grouped(" cc4bd654 -- packages scripts`）。web 结果组件传入自己的 `format`（`managerial-statement-analysis-result.tsx:36`、`working-capital-financing-result.tsx:32`），但默认值仍会打进这两页的 chunk。
- 测试支持代码与 infra 演示里另有几份 `grouped`（如 `packages/core/test/support/financial-leverage.ts:58`、`packages/infra/src/demo-ai-trade.ts:20`），语义不同（bigint、U+2212），不在本项范围。

### 4. 先例

`design/tasks/S76-ma-calculator-skeleton.md`（Backlog 24，D1298）抽出了 `firstFieldReason` / `useSampleDeepLink`，当时明确不抽 `blockedReason` / `answeredKey`，理由是“需要新的类型断言”。本项按 D1346 ③ 把它们纳入：断言搬进 helper，由 15 份变成 1 份。D1298 的其余内容不变。

## 设计

### 1. web helper：`packages/web/src/management/calculator-results.tsx`

放在 `calculator-page.ts`、`page-text.ts` 旁边（同目录，web 内部引用，`scripts/check-boundaries-data.mjs` 无需改）。文件头注释写“Backlog 45：✦ 计算器页共用的结果区骨架；新 ✦ 计算器页用它，不再复制 FA-43。构建把本模块复制进每个引用它的 chunk（CHUNK-01）”。

导出两个名字，下面是草图；参数名与拆分方式可以调整，但功能、顺序与 DOM 必须如下，最终名字写进 PR 描述：

```ts
/** pending → result → rules → first field (FAMA-42, D1273 ②, D1280 ②). */
export function calculatorBlockedReason<P extends string, F extends string>(
  state: { result?: unknown; rules?: unknown; codes: ReadonlyMap<F, unknown>; issues: ReadonlyMap<F, unknown> },
  pending: boolean,
  t: PageText<…`${P}.pending` | `${P}.outOfScope` | firstFieldReason 的键…>,
  prefix: P,
): string | undefined;

/** 结果区 <section>：标题、✦、拦截说明、隐私提示、过期提示，children 放本页的规则表与结果。 */
export function CalculatorResults<P extends string, I>(props: {
  prefix: P;                       // "slb"：类名 / id / 文案键的前缀
  company: string;
  preferences: Preferences;
  t: PageText<…`${P}.results|explain|privacy|stale|pending|outOfScope` 与字段键…>;
  scope: { kind: <本页 kind>; input: … };            // 页面写出字面量 kind，类型取自 InterpretTarget["scope"]
  state: { form; codes; issues; result?; rules? };
  businessKey: (company: string, input: I, codes: …) => string;
  fieldCodes: (input: I) => …;
  children: ReactNode;             // {state.rules && <XRules …/>}{state.result && <XResult …/>}
}): JSX.Element;
```

职责（全部从现有页面搬来，不加新行为）：
- 持有面板状态：`useResetOnCompanyChange<PanelState>(company, closedPanel)`。
- answeredKey：`scope.kind` 不符时返回 `undefined`；唯一的 `as unknown as I` 连同原注释“The panel captured this page's own target…”一起搬进来。
- `stale`：当前键仍用 `businessKey(company, state.form, state.codes)`（D1280 ③），答复键用 `fieldCodes(input)`。
- 渲染：与 `SaleLeaseback.tsx:89-116` 逐元素相同。`className`、`id`、`aria-labelledby` 由前缀拼出（`${prefix}-results`、`${prefix}-head`、`${prefix}-note`、`${prefix}-stale`）；`InterpretButton` 的 `key`、`target`（`month: thisMonth()`、`input: { ...state.form }`）、`teaching`、`language`、`label`、`ariaLabel`、`onPanel`、`blocked` 不变。
- 组件文档注释用 #1231 N1 的修正写法：“a **valid** change keeps the panel and marks its answer stale; an invalid or whole-set change closes it (D1273 ②); another company starts with no panel”。

页面保留的部分：`Workspace` 仍在页面里，但只剩调用本页 hook、渲染本页输入卡、`<CalculatorResults …>{规则表}{结果}</CalculatorResults>`。页面另保留字段、校验、规则、文案键与文案、结果表、CSS、页面框架（`CompanyPage` / `PageHeader` / `MessageBar` / `TeachingTip`），以及“Same import order as High-low”那段 import 顺序。页面不再 import `InterpretButton`、`PanelState`、`closedPanel`、`useResetOnCompanyChange`、`firstFieldReason`、`thisMonth`。

不变式：
1. 每页渲染出的 DOM 与改前逐节点相同（元素、顺序、类名、id、aria、文字）。
2. ✦ 请求体与回答原文不变（`scope.kind` 与 `input` 照旧）。
3. 拦截顺序不变：pending → result → rules → 第一个字段。
4. 换公司时关面板、改输入时标过期，行为不变。
5. 新代码不引入 `any`、`!` 非空断言，也不加新的 `as`；迁移页内 `as unknown as` 为 0 处，helper 里 1 处（全仓计数见“计数”表：53 → 39）。

### 2. 迁移范围

**迁移（15 页）**：上表 A 类第 1–15 行。每页删掉 `blockedReason`、`answeredKey`、`WorkspaceProps` 以外的骨架代码（`WorkspaceProps` 可保留或内联），改用 `CalculatorResults`；若 helper 的组件形式不需要页面单独调用 `blockedReason`，页面就不再定义它。

**不迁移：**

| 页面 | 原因 |
| --- | --- |
| `stock-valuation/StockValuation.tsx`（A 类第 16 行） | `packages/web/test/calculator-page.test.tsx:21-26` 把它列为 D1298 的已迁移页，`:47-52` 断言它的源码含 `import { firstFieldReason } from "../management/calculator-page.ts";`。迁移后这个 import 会变成未用，必须删除，断言就会失败，而本项不许改断言。留到 PO 决定是否放宽（见“待 PO 决定”） |
| B 类 6 页 | 没有规则分支，DOM 也少规则表；要改 helper 才能接，且 apc、fst、bv 同样被 `calculator-page.test.tsx:22-24` 钉住 import。列为候补 |
| C 类 27 页 | 拦截文案（`fixFields` / `incomplete`）、`businessKey` 参数个数、`wireInput`、平局分支都与 FA-43 不同，迁移就会改变行为或文案 |
| 无 ✦ 骨架的 26 页（即 D 类） | 没有 ✦ 骨架 |

### 3. core 分组函数：`packages/core/src/contracts/grouped-decimal.ts`

- 新模块只导出 `groupedDecimal(value: string): string`，语义与两版原函数相同（两版等价：ASCII `-` 保留在最前，整数部分为空时输出仍为空，如 `".5"` → `".5"`；写法取较短的 WCF 版）。文件头写明 Backlog 45 与 #1228 nit 2，体例同 `gcd.ts:1-2`。
- 两个 claim-text 改为 import 它，作 `format` 的默认值；删除 `managerialStatementAnalysisGrouped`、`workingCapitalFinancingGrouped` 和桶文件 `managerial-statement-analysis.ts:54` 的再导出。
- WCF 回答不变：WCF 的值从不为负，整数部分也从不为空，所以两种语义在 WCF 的取值上结果相同。由现有 WCF claim 测试与回答原文测试证明（断言不改）。

### 4. 打包

- `packages/web/vite.config.ts:14-20` 的 `copyPerImporter([...])` 追加 `"src/management/calculator-results.tsx"` 和 `"core/src/contracts/grouped-decimal.ts"`。前者被 15 页引用，后者被 MSA、WCF 两页引用。不复制的话会各生成一个共享 chunk（CHUNK-01，D974；先例 `gcd.ts`，`packages/web/vite-copy-per-importer.ts`）。
- 构建后若仍出现新的共享 chunk（`bundle-report` 的键里多出未见过的 chunk），**停下报 PO**，不得自行给它加预算。

## 测试

1. **回归网就是现有页面测试。** 各页的 fields / loading / state-paths / races / layout / 回答原文测试不改断言。拦截顺序已有覆盖：pending 见 `sale-leaseback-races.test.tsx:75,88`；outOfScope 见 `sale-leaseback-loading.test.tsx:126`、`sale-leaseback-state-paths.test.tsx:51`；字段理由见各页 fields 测试。所以不新增 helper 的行为测试文件。
2. **`packages/web/test/results-heading.test.ts` 保持覆盖。** `:18` 的 `headingPattern` 按页面源码里的字面量 `id="x-results"` 加 `t("…")` 收集标题。迁移后这 15 页的字面量搬进 helper，会悄悄掉出 `calculators`（`:29`），测试仍绿但覆盖少了 15 页。开发须在收集处补第二种取法：从 `<CalculatorResults` 的 `prefix="x"` 收集 `{ id: x, key: "x.results" }`（与 helper 的拼法一致），让 `calculators` 的页数改前改后相同。这只改取数，`:47-72` 的断言不改。PR 描述贴改前改后的页数（`calculators.length`）。
3. **单一来源守卫（可选，放进现有文件）。** 可在 `packages/web/test/calculator-page.test.tsx` 加一条：`calculatorBlockedReason` / `CalculatorResults` 只在 `management/calculator-results.tsx` 定义，且 `copyPerImporter` 含两条新路径（仿 `:34-45`、`:61-64`）。该文件现 136 行，加完仍 ≤ 250 行。不新建测试文件，所以 `scripts/test-shard-weights.json` 不动；若确需新文件，键追加在文件末尾（D821）。
4. web 的 Vitest 跑 `isolate: false`（`packages/web/vitest.config.ts:113`），不得 `vi.mock` web 模块；需要替身就注入依赖。
5. 页面测试里的源码守卫（如 `sale-leaseback.test.tsx:232-239`、`variable-consideration.test.tsx:222-232`、`working-capital-financing-layout.test.tsx:67-73`、`convertible-bond.test.tsx:216-222`）都是否定式（不含 `useSearchParams`、不自定义 `firstFieldReason|thisMonth|gcd`、`calculateX(` 只出现一次等），迁移后仍成立，不改。

## 计数（PR 描述贴改前改后实测值）

| 计数 | 命令 | 改前（cc4bd654） | 改后 |
| --- | --- | --- | --- |
| `function blockedReason` 定义 | `git grep -n "function blockedReason" -- packages/web/src` | 75 | 60，迁移的 15 页为 0（helper 的 `calculatorBlockedReason` 不计入此式） |
| `function answeredKey` 定义 | `git grep -n "function answeredKey" -- packages/web/src` | 49 | 34，迁移的 15 页为 0；helper 内如有同名函数则为 35 |
| `useResetOnCompanyChange<PanelState>` | `git grep -n "useResetOnCompanyChange<PanelState>" -- packages/web/src` | 48 | 34（33 页 + helper） |
| `as unknown as` | `git grep -c "as unknown as" -- packages/web/src` 求和 | 53 | 39（迁移页 −15，helper +1） |
| 分组函数定义 | `git grep -n "Grouped(value: string)" -- packages/core/src` | 2 | 0；`groupedDecimal` 定义 1 处 |
| `calculators`（results-heading） | 测试里临时打印或断言前读出 | 改前实测 | 与改前相同 |

## AI 能力

不变。✦ 的 `scope.kind`、请求输入、服务端提示词与回答原文都不动；禁词与原文测试照旧通过。

## 可读性（评审项）

| 项 | 要求 | 证据 |
| --- | --- | --- |
| 函数长度 | helper 与迁移后各页的每个函数 ≤ 80 行 | 评审逐个看 |
| 嵌套 | JSX/条件嵌套 ≤ 3 层 | 评审逐个看 |
| 文件长度 | `calculator-results.tsx` ≤ 250 行；迁移页 `wc -l` 都比上表“行数”少 | PR 描述贴 15 页改前改后行数 |
| 无重复 helper | 见“计数”表：迁移页里 `blockedReason` / `answeredKey` 定义归零，分组函数只剩 1 份 | `git grep` 输出 |
| 类型 | 不新增 `any`、`!`、`as`；`as unknown as` 只剩 helper 一处（对迁移页而言） | `git grep` 输出 |
| 注释 | helper 注释写清“valid change”与换公司两条（#1231 N1）；页面不再留骨架注释 | diff |
| UI 可读性 | 两页（建议 `sale-leaseback`、`working-capital-financing`）各截 zh/红、en/绿两张，改前改后像素一致或肉眼无差；含一张“✦ 被拦截”状态 | PR 描述贴 8 张截图 |
| 390 px | 沿用 D1343 / D1344 的通用规则，迁移页在 390 px 下与改前相同，不新增横向滚动 | 上述两页各补一张 390 px 截图 |

## 冲突域

- 改：15 个迁移页、`management/calculator-results.tsx`（新）、`core/src/contracts/grouped-decimal.ts`（新）、两个 claim-text、`managerial-statement-analysis.ts`、`vite.config.ts`、`results-heading.test.ts`，以及可选的 `calculator-page.test.tsx`。
- S85 ① FA-45、② MA-43 在本项合并后才开工，新建自己的页面并引用 helper，与本项文件不重叠；`vite.config.ts` 两者都不需改。
- Backlog 46（候补）含 #1231 N1，要改 `VariableConsideration.tsx:79-81` 的 Workspace 注释。本项已把这段注释搬进 helper 并改正，所以 46 开工时去掉这一条（或改为核对 helper 注释），不要再改 VC。
- **rebase 自查**（S84.md:180 行动项 1）：rebase 解决冲突后，(1) 把每个共用文件（`vite.config.ts`、`results-heading.test.ts`、`calculator-page.test.tsx`、两个 claim-text、桶文件）与 base 做 `git diff <base> -- <file>`，确认接缝处没有丢行；(2) 重跑“计数”表全部 `git grep`，所有计数（含测试里的 `toHaveLength`、序号）按实际值核对，不信 git 的静默合并。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 新增 `packages/web/src/management/calculator-results.tsx`，导出拦截理由函数与结果区组件；导出名写进 PR 描述，作为 FAMA-92 / FAMA-93“按 BL-45 合并后的实际导出”的依据 | diff；PR 描述 |
| 2 | “迁移”中的 15 页全部改用 helper，页内不再定义 `blockedReason` / `answeredKey`；StockValuation 与 B、C、D 类页面不动 | `git grep` 输出；diff 文件清单 |
| 3 | 每个迁移页的 DOM、类名、id、aria、文字与改前相同；拦截顺序、换公司关面板、输入变化标过期的行为不变 | 现有页面测试全绿且断言未改；截图 |
| 4 | ✦ 请求与回答原文不变 | 现有回答原文 / claim 测试全绿且断言未改 |
| 5 | 分组函数合成 `core/src/contracts/grouped-decimal.ts` 的 `groupedDecimal` 一份，两个旧名与桶文件再导出删除；WCF 与 MSA 的回答不变 | `git grep -n "Grouped(" -- packages`；claim 测试 |
| 6 | 两个新模块进 `copyPerImporter`；构建后没有新的共享 chunk | `vite.config.ts` diff；`bundle-report` 键列表 |
| 7 | 现有测试断言零改动；`results-heading.test.ts` 只改取数，`calculators` 页数改前改后相同 | `git diff -- '*.test.*'`；PR 描述的页数 |
| 8 | 没有新增测试文件；如有，权重键追加在 `scripts/test-shard-weights.json` 末尾（D821）；没有 `vi.mock` web 模块 | diff |
| 9 | “计数”表各项达到改后值 | PR 描述贴命令输出 |
| 10 | “可读性”表各项满足；截图齐全 | PR 描述 |
| 11 | 预算按下节字符串通过；首屏 +0、raw +0 | measure 输出 |
| 12 | rebase 自查两步已做 | PR 描述贴 diff/grep 结论 |
| 13 | 不需要独立 QA；评审对照截图与测试结果验收 | 评审记录 |

## 性能·预算

> **已由 D1349 修改**（TL 代 PO，见本书“决定”）：下面字符串里 15 个迁移页的 `--route` 与 `--chunk` 都由 `=+0` 改为 `=+160`（gzip 字节），首屏仍 `+0`、raw `+0`；`grouped-decimal` 的两页（MSA、WCF）不得因分组函数增长；不得出现新的共享 chunk。下文“某个迁移页增长即停下报 PO”一条改为“超过 +160 即停下报 PO”。

先跑一次不带预算的读键 run（只看 `bundle-report` 列出的 route / chunk 键名），确认下面的键与实际一致。键名以读键 run 为准；如果键名格式与下文不同（例如不带 `src/` 前缀），按实际键改写，但项目不增不减。规则（`scripts/measure/bundle-budgets.mjs:16` 的 `DEFAULT_LIMIT`、`parseLimit`；`scripts/measure/README.md`）：`+0` 表示不许增长、缩小可以；未列出的项按精确 ±0 判，缩小也算失败；列出不存在的键会报用法错（exit 2）。所以 15 个迁移页的 route 与 chunk 都要列。

```
--first-screen +0 --first-screen-raw +0 \
  --route src/convertible-bond/ConvertibleBond.tsx=+0 --chunk src/convertible-bond/ConvertibleBond.tsx=+0 \
  --route src/defined-benefit-plan/DefinedBenefitPlan.tsx=+0 --chunk src/defined-benefit-plan/DefinedBenefitPlan.tsx=+0 \
  --route src/enterprise-valuation/EnterpriseValuation.tsx=+0 --chunk src/enterprise-valuation/EnterpriseValuation.tsx=+0 \
  --route src/equity-method-transition/EquityMethodTransition.tsx=+0 --chunk src/equity-method-transition/EquityMethodTransition.tsx=+0 \
  --route src/fair-value-measurement/FairValueMeasurement.tsx=+0 --chunk src/fair-value-measurement/FairValueMeasurement.tsx=+0 \
  --route src/lease-or-buy/LeaseOrBuy.tsx=+0 --chunk src/lease-or-buy/LeaseOrBuy.tsx=+0 \
  --route src/lessor-lease/LessorLease.tsx=+0 --chunk src/lessor-lease/LessorLease.tsx=+0 \
  --route src/managerial-statement-analysis/ManagerialStatementAnalysis.tsx=+0 --chunk src/managerial-statement-analysis/ManagerialStatementAnalysis.tsx=+0 \
  --route src/option-valuation/OptionValuation.tsx=+0 --chunk src/option-valuation/OptionValuation.tsx=+0 \
  --route src/project-sensitivity/ProjectSensitivity.tsx=+0 --chunk src/project-sensitivity/ProjectSensitivity.tsx=+0 \
  --route src/sale-leaseback/SaleLeaseback.tsx=+0 --chunk src/sale-leaseback/SaleLeaseback.tsx=+0 \
  --route src/short-term-financing/ShortTermFinancing.tsx=+0 --chunk src/short-term-financing/ShortTermFinancing.tsx=+0 \
  --route src/sustainable-growth/SustainableGrowth.tsx=+0 --chunk src/sustainable-growth/SustainableGrowth.tsx=+0 \
  --route src/variable-consideration/VariableConsideration.tsx=+0 --chunk src/variable-consideration/VariableConsideration.tsx=+0 \
  --route src/working-capital-financing/WorkingCapitalFinancing.tsx=+0 --chunk src/working-capital-financing/WorkingCapitalFinancing.tsx=+0
```

- CSS 不列，保持 ±0（本项不改样式）。
- 首屏不应受影响（迁移页都是懒加载路由），但 import 顺序变了，必须量；首屏或 raw 有任何增长都停下报 PO。
- 某个迁移页的 route 或 chunk 增长（例如 helper 的泛型写法比页内写法略长），**停下报 PO**，附该页改前改后字节数，以及“复制进各 chunk”与“共享 chunk”两种方案的实测值。不得自行放宽预算。
- 出现新的共享 chunk：停下报 PO（见“设计 4”）。

## 不在范围

- StockValuation、B 类 6 页、C 类 27 页、D 类 26 页的迁移。
- 输入卡、字段校验、hook（`useX`）、`businessKey` / `fieldCodes` 本身的抽取。
- 测试支持代码与 infra 演示里的 `grouped` / `demoGrouped`。
- Backlog 46 的其余条目（#1228 nit 3、#1227 N1）。
- 任何文案、样式、✦ 提示词或服务端改动。

## PO 已定

1. D1298 ②（S76）当时写明“其余 53 页不迁移，`blockedReason`、`answeredKey` 不抽”。其中“不抽”一句，以及其余 53 页中本书所列 15 页“不迁移”的部分，已由 D1346 ③ 取代（TL 决定照 D20 先例，在 D1298 原行加注，D1346 ③ 原文补“取代 D1298 ②”，不新开决定号）；D1298 ② 的其余部分（StockValuation 等未列页不迁移）与 ①③④⑤ 不变。
2. StockValuation 不随本项迁移：迁移就要改 `calculator-page.test.tsx:47-52` 的断言，与“既有断言不改”的不变量冲突。
3. B 类 6 页（无规则分支）不随本项迁移，helper 不为它们加“无规则”用法。2、3 两项在 S85 评审时作为新 Backlog 候选登记，由 PO 排序。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1349 | Backlog 45 的打包预算（TL 代 PO 决定，取代本书“性能·预算”原定的“迁移页 route 与 chunk 只许缩小”）：选“复制进各 chunk”，即 `calculator-results.tsx` 进 `copyPerImporter`；首屏 +0、raw +0；15 个迁移页的 route 与 chunk 各 ≤ +160 B gzip；`grouped-decimal` 的两页不得因分组函数增长；不得出现新的共享 chunk。理由：本项的目的是消除 15 份重复、提升可读性；每页约 +135 B 都在懒加载路由，首屏不变，也不引入新 chunk。探针实测（SLB、WCF 两页）：复制进各 chunk 每页 +132 / +139；共享 chunk 时两页 chunk 各 −412，但新增共享 chunk 759 B，两条路由各 +347 | 预算 | 本书“性能·预算”；D1346 ③；D974；D1324 |
