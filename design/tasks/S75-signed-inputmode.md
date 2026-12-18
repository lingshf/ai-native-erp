# S75 ⑤：有符号字段的手机键盘（前 6 页）

- **来源**：[S75](S75.md) 有序 Backlog ⑤（D1283），即 Backlog 21（[S74](S74.md) 期间登记）：把 [S74 ③](S74-input-items.md#11带符号金额能输入负号) 的负号规则（D1280 ①）推广到其他有带符号字段的页面；D1283 定本步最多改 6 页，其余进 S76。设计决定 D1289。
- **冲突域**：
  - 改：下表“本步范围”6 页的输入组件（各 1 个文件）与对应的 `packages/web/test/*.test.tsx`；`packages/core/src/contracts/bad-debt-allowance.ts`、`deferred-tax.ts` 各加一个导出（只读字段规则，见要求 2）。
  - 不改：字段规则、计算、契约的其他部分；各页 CSS、文案、页面组件与钩子；`ai-interpret/**`；`docs/demo/**`；本步范围外的页面。
  - 与 S75 其他项：④（FAMA-70 文案）只改 `funding-need-forecast*` 与 claim 文字；⑤ 期间若 ② 或 ③ 在跑，三者文件不相交。不碰 `scripts/ci.ts` 与 workflow。
- **基线**：main `ec52483`（#1132 合并后）。
  - 凡描述现有代码的句子，都附 `ec52483` 上核对过的 `path:line`（规则 18）。
  - **开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- **PR 正文第一行**（开工前写好）：“任务书：`design/tasks/S75-signed-inputmode.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，含 D1223 ②③④、D1230、D1231、D1253 ①（窄屏不适用，见“真实 Chrome 自查”）。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`。Web Vitest 为 `isolate: false`，不得 `vi.mock` web 模块。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：只改 `inputMode`。不加迁移，不改字段的接受规则、文案、布局与 ✦。
- **独立 QA**：**不需要**（同 S74 ③：组件测试 + 评审）。
- **开工顺序**：S75 位 ⑤，先 plan 模式。

## 来由

S74 ③ 把 FA-36、FA-32 的带符号金额改成 `inputMode="text"`（iOS 的 `decimal` 键盘没有负号），并记下 Backlog 21：其他页面同样有带符号字段。`ec52483` 上逐页清扫（core 字段规则中下限为负或正则接受负号、且负数是合法值的字段）结果如下。已由 S74 修好的 3 页（`accounting-policy-change/accounting-policy-change-inputs.tsx:92`、`fx-statement-translation/fx-statement-translation-inputs.tsx:73`、`bank/bank-reconciliation-inputs.tsx:37`）不列。

| # | 页面（教材） | 输入组件现状 | 带符号字段 | core 依据 |
| --- | --- | --- | --- | --- |
| 1 | 每股收益（FA23） | `earnings/earnings-per-share-field.tsx:63`：`whole(kind) ? "numeric" : "decimal"` | `signedAmount` 类（如净利润）与 `signedShares` 类（股数变动） | `earnings-per-share-field.tsx:10`、`:16`、`:24`；core `earnings-per-share.ts:82`、`:87`–`:91` |
| 2 | 坏账准备（FA7） | `receivables/bad-debt-allowance-inputs.tsx:47`：`field === "label" ? "text" : "decimal"` | `existingAllowance` | `bad-debt-allowance.ts:33`（正则 `^-?…`），其余字段不接受负号 |
| 3 | 利润分配（FA10） | `equity/profit-appropriation-inputs.tsx:63`：`"decimal"` | `openingRetained`、`netProfit` | `profit-appropriation.ts:30`–`:31`、`:39`（已导出 `profitAppropriationFieldKind`，web `:3` 已导入） |
| 4 | 递延所得税（FA11） | `income-tax/deferred-tax-field.tsx:54`：`"decimal"` | `accountingProfit` | `deferred-tax.ts:33`、`:59`–`:62`（`bounds` 未导出） |
| 5 | 权益法（FA12） | `long-term-investment/equity-method-field.tsx:33`：`"decimal"` | `investeeNetIncome`、`investeeOci` | `equity-method.ts:39`–`:40`、`:47`–`:50`（已导出 `equityMethodLimits`，web `:27` 已用） |
| 6 | 合并抵销（FA13） | `consolidation/consolidation-field.tsx:33`：`"decimal"` | `subsidiaryNetIncome`、`parentOwnIncome` | `consolidation-elimination.ts:54`、`:62`、`:64`、`:73`–`:76`（已导出 `consolidationEliminationLimits`，web `:27` 已用） |
| 7 | 业务事件（统计数量） | `business-events/event-editor-fields.tsx:66` | 统计数量 | `domain/business-events.ts:242`–`:250` |
| 8 | 资本预算（MA6） | `management/capital-budgeting-inputs.tsx:41` | `cashFlows` | `capital-budgeting.ts:16`、`:25`、`:66` |
| 9 | 保留或停产（MA11） | `management/keep-or-drop-inputs.tsx:40` | `otherProductsProfit` | `keep-or-drop.ts:21`（已导出 `isKeepOrDropSignedField`）、`:25`、`:45` |
| 10 | 投资中心（MA13） | `management/investment-center-inputs.tsx:55` | `operatingIncome`、`projectIncome` | `investment-center.ts:53`–`:60`、`:90` |
| 11 | 经济增加值（MA24） | `economic-value-added/economic-value-added-inputs.tsx:55` | `netProfit` | `economic-value-added.ts:42` |

**已核实为无符号（不改）**：正则接受 `-` 只为把 “-1” 报成超出范围、或下限 ≥ 0 的字段，例如分摊动因（`application/management-accounting/allocation.ts:88`）、预算（`domain/budgets.ts:33`）、现金预算（`contracts/cash-budget.ts:69`、`:88`–`:94`）、现金预测（`cash-forecast.ts:47`–`:50`）、最佳现金持有量（`optimal-cash.ts:31`–`:34`）、资本成本（`cost-of-capital.ts:37`–`:40`）、转移定价（`transfer-pricing.ts:88`）、缴税（`application/tax-settlement-requests.ts:59`）等；对负下限字面量的全仓 grep 无其他命中。

**本步范围（D1289 ①）**：11 页超过 D1283 的 6 页上限。取 #1–#6：
1. 先改 #1 每股收益：`signedShares` 今天是 `numeric`，手机上**完全无法**输入负号，最严重；
2. 再按财务会计教材顺序取 FA7、FA10、FA11、FA12、FA13；
3. #7–#11（业务事件与 4 个管理会计页）记为 Backlog 25（TL 分配），S76 候选，规则同本书。

## 要求

1. 6 页中带符号字段改用 `inputMode="text"`；其余字段保持现状（`decimal`，每股收益的无符号股数仍为 `numeric`，坏账准备的 `label` 仍为 `text`）。
2. 是否带符号**由各页已有的规则推出**，不另立名单（D1280 ①）：

   | 页 | 推导 |
   | --- | --- |
   | 每股收益 | web 字段类型名以 `signed` 开头（`earnings-per-share-field.tsx:10`）。**不**读 `bounds[kind][0]`：`signedShares` 的显示下限是 `"1"`（`:20`），不反映可为负 |
   | 坏账准备 | core 新导出 `isBadDebtAllowanceSignedField(field)`，由该字段规则的正则是否接受前导负号推出（`bad-debt-allowance.ts:33`），不写字段名；`label` 不是数值字段，为 false |
   | 利润分配 | `profitAppropriationFieldKind(field) === "signedAmount"`（已导出） |
   | 递延所得税 | core 新导出 `isDeferredTaxSignedField(field)`：`field !== "item" && bounds(field).min < 0n`（`deferred-tax.ts:59`–`:62`）；`item` 不是数值字段，为 false |
   | 权益法 | `equityMethodLimits(field).min` 以 `-` 开头（`equity-method.ts:47`–`:50`） |
   | 合并抵销 | `consolidationEliminationLimits(field).min` 以 `-` 开头（`consolidation-elimination.ts:73`–`:76`） |

   两个新导出仿 `isKeepOrDropSignedField`（`keep-or-drop.ts:21`）：一行文档注释注明 D1289，放在规则旁；core 内若有同一判断的现有写法，改为调用它，不留两份。
3. 不改字段规则：`-0`、前导零、千分位等的接受与否仍由 core 判定；输入的去空格等处理不变。
4. 不改 `aria-*`、`id`、标签与 Tab 顺序。
5. 不用 `decimal` + `pattern`，不加自定义负号按钮（理由见 [S74 ③](S74-input-items.md#11带符号金额能输入负号)）。

## 测试

在 6 页既有测试文件中各加一例，不另建文件（分片权重因此不变）：

| 用例 | 文件 | 断言 |
| --- | --- | --- |
| t1 输入模式 | `packages/web/test/{earnings-per-share,bad-debt-allowance,profit-appropriation,deferred-tax,equity-method,consolidation-elimination}.test.tsx` | 逐字段：带符号字段 `inputMode="text"`，其余为改前的值。期望由 core 字段表与要求 2 的推导现算，不手抄名单（S74 ③ t1 先例，`S74-input-items.md:88`） |
| t2 core 导出 | core 两页既有测试（无则放 t1 所在文件） | `isBadDebtAllowanceSignedField`、`isDeferredTaxSignedField` 对全部**数值**字段：为真的恰是 `-1` 无字段问题的字段（用各页字段规则本身验证：对每个数值字段试 `-1`，字段问题为空即为带符号）；非数值字段 `label`（坏账准备）、`item`（递延所得税）不试 `-1`，断言其值为 false |

- t1 须在 base 上失败、在 head 上通过；PR 正文贴 base 上一页的失败信息一次即可。
- 不用 `vi.mock`。

## 真实 Chrome 自查（D1253 ①）

**窄屏：不适用**（不改布局与 CSS）。**往返：不适用**（不改状态与文字）。

DevTools 设备模式（iPhone）下 6 页各点一个带符号字段与一个无符号字段：前者键盘含负号，后者不变；每股收益另点一个 `signedShares` 字段。输入一个负值，看结果与 ✦ 正常出现。结论一句写进 PR 正文（真机可选）。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| v1 | 6 页带符号字段 `inputMode="text"`、其余字段不变，期望由要求 2 推出 | t1 |
| v2 | 两个 core 新导出与字段规则一致；core 内无第二份同一判断 | t2 + 评审 |
| v3 | 字段规则、文案、`aria-*`、Tab 顺序不变 | 既有测试通过 + diff |
| v4 | bundle：按下节 `budgets` 运行 `Bundle measure`，作业成功 | run 链接 |
| v5 | 请求评审前，最终 head 的 CI（含 preflight）与手动 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| v6 | DoD 逐条勾选；“可读性”量测与自查写进 PR 正文；勾选与评审状态一致（D1230） | PR 正文 |

**独立 QA 不需要的理由**：只改 6 个 `inputMode` 属性与两个只读导出；不改布局、计算、文案与 ✦；组件测试覆盖全部字段。**给版本管理（Demo）**：截图不变（`inputMode` 不可见）。

## 首屏与 bundle

| 项 | 预算 |
| --- | --- |
| 首屏 JS | **±0**（6 页均为懒加载路由；不动 `ui/labels.ts`） |
| 6 页各自的路由与 chunk | 各 **≤ +128 B**（S74 ③ 先例 `S74-input-items.md:138`；本步只加一个判断，预计远小于此）。plan 阶段在 base 上用 `Bundle measure` 实测，按实测值收紧后写进 PR 正文 |
| 其他路由、chunk 与 CSS | ±0 |

路由键在 plan 阶段从 `Bundle measure` 日志核对（预期为 `src/earnings/EarningsPerShare.tsx`、`src/receivables/BadDebtAllowance.tsx`、`src/equity/ProfitAppropriation.tsx`、`src/income-tax/DeferredTax.tsx`、`src/long-term-investment/EquityMethod.tsx`、`src/consolidation/ConsolidationElimination.tsx`），每页 `--route <键>=+N --chunk <键>=+N`，`--first-screen 0`。

- 若 core 新导出使某个共用 chunk 变化，未列项会报变化：停下报 PO，不自行加键。
- 任何一项超出：停下报 PO 与 TL，不自行放宽。PR 正文附 run 链接、`budgets:` 行与 `RESULT` 行。

## AI 能力在界面上的体现

1. **负值情形能在手机上算、能让 ✦ 解读**：亏损（每股收益、递延所得税、权益法、合并抵销）、期初未分配利润为负（利润分配）、坏账准备借方余额（坏账准备）都是教材中的典型情形；手机上能输入负数，才能得到这些情形的结果与 ✦ 解读。
2. **不涉及**：不改 ✦ 位置、阻断理由、AI 请求、scope、答案长度（D990）与 claim 文字（规则 31）。

## 可读性

前 2 条是界面，后 3 条是代码。

1. **键盘对题**：带符号字段弹出含负号的键盘，无符号字段仍是数字键盘，不让用户在无符号字段里看到无用的负号。
2. **键盘**：Tab 顺序与焦点不变。
3. **函数与文件长度**：
   - 每页只改 `inputMode` 一行（必要时加一个具名常量或一行判断），不新增函数；core 两个新导出各 ≤ 5 行。
   - 文件改后行数增加 ≤ 3 行：`earnings-per-share-field.tsx`（今 105）、`bad-debt-allowance-inputs.tsx`（今 182，已偏长，本步不拆）、`profit-appropriation-inputs.tsx`（今 106）、`deferred-tax-field.tsx`（今 64）、`equity-method-field.tsx`（今 50）、`consolidation-field.tsx`（今 50）；core `bad-debt-allowance.ts`（今 127）、`deferred-tax.ts`（今 149）各增加 ≤ 6 行。
4. **重复**：每页“带符号与否”只有一处实现；6 页之间不建共用模块（页面边界 D1251、D1271；各页推导来源不同）。PR 正文写明“新增重复 0 处”。
5. **命名**：core 新导出与 `isKeepOrDropSignedField` 同式（`is<Page>SignedField`）；评审核对。

## 防止打回

1. 推导来源按要求 2 的表，不手写字段名单；每股收益不得读 `bounds[kind][0]`。
2. 只改 6 页；#7–#11 一律不碰，哪怕顺手。
3. 不改字段规则，`-0`、前导零等由 core 照旧判定。
4. bundle 超出即停，不自行放宽。
5. 开工与 rebase 时重核上表所有 `path:line`。

## Backlog 25（本步登记，S76 候选）

#7 业务事件统计数量、#8 MA6 资本预算 `cashFlows`、#9 MA11 保留或停产 `otherProductsProfit`（可直接用已导出的 `isKeepOrDropSignedField`）、#10 MA13 投资中心、#11 MA24 经济增加值：按本书规则改 `inputMode`，路径与依据见“来由”表。编号 25 由 TL 分配；TL 已接受要求 2 的两个 core 只读导出。

## 决定

| 决定 | 内容 |
| --- | --- |
| D1289 | S75 ⑤ 有符号字段手机键盘：① `ec52483` 上清扫出 11 页（S74 已修 3 页除外），按 D1283 上限取 6 页：每股收益（`signedShares` 今为 `numeric`，最严重）与 FA7、FA10、FA11、FA12、FA13；业务事件与 MA6、MA11、MA13、MA24 记为 Backlog 25（S76 候选）。② 是否带符号由各页已有规则推出（每股收益用字段类型名，坏账准备与递延所得税在 core 新增 `is<Page>SignedField` 导出，其余用已导出的规则或下限），不手写名单。③ 只改 `inputMode`；首屏 ±0，各页路由与 chunk ≤ +128 B，plan 实测收紧。④ 不需要独立 QA。 |
