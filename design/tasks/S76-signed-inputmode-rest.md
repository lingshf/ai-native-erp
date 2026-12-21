# S76 ⑤：有符号字段的手机键盘（剩余 5 页，Backlog 25）

- **来源**：[S76](S76.md) 有序 Backlog ⑤（D1297），即 [S75 ⑤](S75-signed-inputmode.md#backlog-25本步登记s76-候选) 登记的 Backlog 25：把 D1289 的规则用到 S75 未改的 5 页（“来由”表 #7–#11）。设计决定 **D1303**。
- **冲突域**：
  - 改：下表 5 页的输入组件（各 1 个文件）；`packages/core/src/contracts/capital-budgeting.ts`、`investment-center.ts` 各加一个导出（只读字段规则，见要求 2）；对应的既有测试文件（见“测试”）。
  - 不改：字段规则、计算、契约的其他部分；各页 CSS、文案、页面组件与钩子；`management/calculator-page.ts`（①a）；`ai-interpret/**`；`docs/demo/**`；本步范围外的页面。
  - 不新增测试文件，因此**不改** `scripts/test-shard-weights.json`。
  - 与 S76 其他项：② FA-37 按 D1304 用凭证走查，不加页面，改 FA 教材、生成器与公司页一句说明（`company-labels.ts`），不碰这 5 页的文件；③ 只改 CI 文件。文件不相交。
- **基线**：main `c0965a1`（#1157 合并后；`14b82da` 之后只改了文档，下文代码行号与 `14b82da` 相同）。
  - 凡描述现有代码的句子，都附 `c0965a1` 上核对过的 `path:line`（规则 18）。
  - **开工与 rebase 时在实际 base 上重核**；不符时停下报 PO。
- **PR 正文第一行**（开工前写好）：“任务书：`design/tasks/S76-signed-inputmode-rest.md` @ `<main 上的提交>`”（规则 22）。
- **适用规则**：规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并)，含 D1223 ②③④、D1230、D1231、D1253 ①（窄屏不适用，见“真实 Chrome 自查”），以及 S76“防止打回”新增的两条：验收命令先在基线上跑；字节预算先做原型实测。两条 PO 都已做过，结果见“基线命令”与“首屏与 bundle”。
- **本地测试**：只用 `npm run test:local` 或 `test:changed`。Web Vitest 为 `isolate: false`，不得 `vi.mock` web 模块。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- **改动性质**：只改 `inputMode`（投资中心另把消息分类中手写的“signed”改为读 core 导出，见要求 3）。不加迁移，不改字段的接受规则、文案、布局与 ✦。
- **独立 QA**：**不需要**（同 S75 ⑤：组件测试 + 评审）。
- **开工顺序**：S76 位 ⑤，位 1 有余力时；先 plan 模式。

## 来由

S75 ⑤（D1289 ①）在 `ec52483` 上清扫出 11 页带符号字段，只改了前 6 页。`c0965a1` 上重核剩余 5 页，结果如下（与 S75 表一致，行号未变）：

| # | 页面（教材） | 输入组件现状 | 带符号字段 | core 依据 |
| --- | --- | --- | --- | --- |
| 7 | 业务事件（统计事件） | `business-events/event-editor-fields.tsx:63`–`:71`：统计数量输入 `inputMode="decimal"`（`:66`） | 统计数量 `quantity`（该编辑器唯一的数值字段） | `domain/business-events.ts:242`–`:251` 的 `statisticsQuantity`：正则 `^-?…`（`:243`），负数按负值入账；infra 既有用例 `packages/infra/test/application/business-events.test.ts:307` 以 `"-3.125"` 记账成功 |
| 8 | 资本预算（MA6） | `management/capital-budgeting-inputs.tsx:23`–`:55` 的 `DecimalField` 写死 `inputMode="decimal"`（`:41`），投资额、折现率（`:129`–`:139`）与各年现金流（`:89`–`:95`）共用 | `cashFlows` | `contracts/capital-budgeting.ts:16`（注释“may be negative”）、`:25`（`SIGNED_AMOUNT`）、`:65`–`:68`（`cashFlowIssue`）；投资额与折现率的正则不收负号（`:24`、`:26`） |
| 9 | 保留或停产（MA11） | `management/keep-or-drop-inputs.tsx:40`：`inputMode="decimal"`；`:2` 已导入 `isKeepOrDropSignedField` | `otherProductsProfit` | `contracts/keep-or-drop.ts:21`（已导出）、`:45`（规则按它选正则） |
| 10 | 投资中心（MA13） | `management/investment-center-inputs.tsx:55`：`inputMode="decimal"`；另在 `:16`–`:21` 的 `kinds` 中**手写** `operatingIncome`、`projectIncome` 为 `"signed"`，用于选错误文案（`:33`–`:39`） | `operatingIncome`、`projectIncome` | `contracts/investment-center.ts:37`–`:45`（`NumberRule.signed`）、`:53`–`:60`（`rules`，未导出）、`:90` |
| 11 | 经济增加值（MA24） | `economic-value-added/economic-value-added-inputs.tsx:55`：`inputMode="decimal"` | `netProfit` | `contracts/economic-value-added.ts:39`–`:50`：已导出的 `economicValueAddedRanges`，`netProfit` 下限为负（`:42`） |

**已核实为无符号（不改）**：业务事件的现金金额（`business-events/event-editor-cash.tsx:76`）按收付方向写进借或贷（`application/business-event-cash.ts:72`–`:80`），金额本身不为负；经济增加值的其余 7 个字段下限为 0（`economic-value-added.ts:43`–`:49`；该文件 `:58`–`:59` 的正则接受负号只为把“-1”报成超出范围）。

## 要求

1. 5 页中带符号字段改用 `inputMode="text"`；其余字段保持 `decimal`。
2. 是否带符号**由各页已有的规则推出**，不另立名单（D1280 ①、D1289 ②）：

   | 页 | 推导 |
   | --- | --- |
   | 业务事件 | 统计编辑器只有数量一个数值字段，且 `statisticsQuantity` 对任何统计事件都收负数：直接写 `inputMode="text"`，加一行注释指向 D1303 与 `statisticsQuantity`。web 不得导入 `domain/**`，也不为一个恒真的判断新增 core 导出 |
   | 资本预算 | core 新导出 `isCapitalBudgetSignedField(field: CapitalBudgetField)`，放在 `CapitalBudgetField` 类型（`capital-budgeting.ts:19`）之后，一行文档注释注明 D1303。`DecimalField` 加一个 `signed: boolean` 属性：现金流行传 `isCapitalBudgetSignedField("cashFlows")`，投资额与折现率传 `isCapitalBudgetSignedField(field)` |
   | 保留或停产 | `isKeepOrDropSignedField(field)`（已导出、已导入） |
   | 投资中心 | core 新导出 `isInvestmentCenterSignedField(field)`，返回 `rules[field].signed`（`investment-center.ts:53`–`:60`），放在 `rules` 旁，一行文档注释注明 D1303；**不**写字段名 |
   | 经济增加值 | `economicValueAddedRanges[field][0] < 0n`（已导出），web 改为值导入；不新增 core 导出 |

   两个新导出仿 `isKeepOrDropSignedField`（`keep-or-drop.ts:20`–`:21`），各 ≤ 3 行。
3. **投资中心不留两份**：`investment-center-inputs.tsx:17`–`:21` 的 `kinds` 删去手写的 `operatingIncome`、`projectIncome` 两项，`issueKey`（`:33`–`:39`）改为先用 `isInvestmentCenterSignedField(field)` 判定 `"signed"`，否则读 `kinds`（只剩 `requiredRate: "percent"`）。错误文案的结果不变，由既有用例守护。
4. 不改字段规则：`-0`、前导零、千分位等的接受与否仍由 core 判定；去空格等处理不变。
5. 不改 `aria-*`、`id`、标签与 Tab 顺序；不改资本预算的增删年份按钮。
6. 不用 `decimal` + `pattern`，不加自定义负号按钮（理由见 [S74 ③](S74-input-items.md#11带符号金额能输入负号)）。

## 测试

在既有测试文件中各加一例，不另建文件：

| 用例 | 文件 | 断言 |
| --- | --- | --- |
| t1 输入模式 | `packages/web/test/{business-events,capital-budgeting,keep-or-drop,investment-center,economic-value-added}.test.tsx` | 逐个数值输入：带符号的为 `inputmode="text"`，其余为 `"decimal"`。期望由 core 的字段规则现算，不手抄名单（S75 ⑤ 先例 `bad-debt-allowance.test.tsx:218`–`:233`）：资本预算用 `capitalBudgetFieldIssues` 对该字段试 `"-1"`；保留或停产用 `keepOrDropFieldIssue(field, "-1")`；投资中心用 `investmentCenterFieldIssue(field, "-1")`；经济增加值用 `economicValueAddedFieldIssues` 对该字段试 `"-1"`；问题为空即为带符号。业务事件：打开统计事件编辑器，断言数量输入为 `"text"`，同页现金事件的金额输入仍为 `"decimal"`（数量可为负的依据是 infra 既有用例 `business-events.test.ts:307`，不在 web 重测） |
| t2 core 导出 | `packages/core/test/application/capital-budgeting.test.ts`、`investment-center.test.ts` | `isCapitalBudgetSignedField`、`isInvestmentCenterSignedField` 对每个字段：为真的恰是 `-1` 无字段问题的字段（资本预算对 `cashFlows` 用一年 `["-1"]` 试） |

- t1 须在 base 上失败、在 head 上通过；PR 正文贴 base 上一页的失败信息一次即可。
- 资本预算 t1 至少覆盖两年现金流（加一年后再断言），证明新加的行也是 `"text"`。
- 不用 `vi.mock`。

## 基线命令（PO 已在 `c0965a1` 上跑过）

| 命令 | `c0965a1` | head 应为 |
| --- | --- | --- |
| `git grep -c 'inputMode="text"' -- <5 个输入组件>` | 无命中（退出 1） | 业务事件 1；其余 4 页为表达式，不按字面量计 |
| `git grep -n -E "isCapitalBudgetSignedField\|isInvestmentCenterSignedField" -- packages` | 无命中（退出 1） | core 各 1 处定义；web 与测试中的调用 |
| `git grep -n '"signed"' -- packages/web/src/management/investment-center-inputs.tsx` | `:16`、`:18`、`:19` 三行 | 只剩类型 `:16` 与 `issueKey` 中的一处，`kinds` 中为 0 |

## 真实 Chrome 自查（D1253 ①）

**窄屏：不适用**（不改布局与 CSS）。**往返：不适用**（不改状态与文字）。

DevTools 设备模式（iPhone）下 5 页各点一个带符号字段与一个无符号字段：前者键盘含负号，后者不变。资本预算另加一年后点新行。输入一个负值，看结果与 ✦ 正常出现（业务事件为统计事件预览）。结论一句写进 PR 正文（真机可选）。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| v1 | 5 页带符号字段 `inputMode="text"`、其余字段不变，期望由要求 2 推出 | t1 |
| v2 | 两个 core 新导出与字段规则一致；投资中心 web 侧不再手写“signed”字段 | t2 + “基线命令”第 3 行 + 评审 |
| v3 | 字段规则、文案、`aria-*`、Tab 顺序不变 | 既有测试通过 + diff |
| v4 | bundle：按下节 `budgets` 运行 `Bundle measure`，作业成功 | run 链接 |
| v5 | 请求评审前，最终 head 的 CI（含 preflight）与手动 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| v6 | DoD 逐条勾选；“可读性”量测与自查写进 PR 正文；勾选与评审状态一致（D1230） | PR 正文 |

**独立 QA 不需要的理由**：只改 5 处 `inputMode`、两个只读导出与投资中心的一处同义改写；不改布局、计算、文案与 ✦；组件测试覆盖全部数值字段。**给版本管理（Demo）**：截图不变（`inputMode` 不可见）。

## 首屏与 bundle

**原型实测**（PO，`c0965a1`，本机 `npm run build --workspace @erp/web -- --manifest` 两次，`scripts/measure/bundle-compare.mjs` 比较，哈希遮蔽后的 gzip-9）：按要求 2、3 写的原型改了 7 个文件（+26 / −15 行）。首屏 D454 四项全为真（±0）；变化只在 5 条路由，其他路由与 chunk 都为 ±0：

| 路由键 | 路由 Δ | chunk Δ | 预算（路由与 chunk 各） |
| --- | --- | --- | --- |
| `src/BusinessEvents.tsx` | +5 | +5 | **≤ +32** |
| `src/management/KeepOrDrop.tsx` | +7 | +7 | **≤ +32** |
| `src/economic-value-added/EconomicValueAdded.tsx` | +15 | +15 | **≤ +32** |
| `src/management/CapitalBudgeting.tsx` | +35 | +35 | **≤ +72** |
| `src/management/InvestmentCenter.tsx` | +53 | +53 | **≤ +112** |

预算取原型值的 2 倍并向上取到 8 的倍数，最少 +32；都低于 S75 ⑤ 的 +128。原型带上述预算时 `RESULT: PASS`；原型 `npx tsc --noEmit -p tsconfig.json` 与 `npx biome check` 均通过。

`budgets`（整串交给 `Bundle measure`）：

```text
--first-screen 0 --route src/BusinessEvents.tsx=+32 --chunk src/BusinessEvents.tsx=+32 --route src/management/KeepOrDrop.tsx=+32 --chunk src/management/KeepOrDrop.tsx=+32 --route src/economic-value-added/EconomicValueAdded.tsx=+32 --chunk src/economic-value-added/EconomicValueAdded.tsx=+32 --route src/management/CapitalBudgeting.tsx=+72 --chunk src/management/CapitalBudgeting.tsx=+72 --route src/management/InvestmentCenter.tsx=+112 --chunk src/management/InvestmentCenter.tsx=+112
```

- 未列项有变化（例如 core 新导出落进某个共用 chunk）：停下报 PO，不自行加键。
- 任何一项超出：停下报 PO 与 TL，不自行放宽。PR 正文附 run 链接、`budgets:` 行与 `RESULT` 行。

## AI 能力在界面上的体现

1. **负值情形能在手机上算、能让 ✦ 解读**：项目某年净现金流为负（资本预算）、其他产品亏损（保留或停产）、中心或项目经营亏损（投资中心）、净利润为负（经济增加值）都是教材中的典型情形；业务事件的统计数量为负用于冲回多记的数量。手机上能输入负号，才能得到这些情形的结果与 ✦ 解读。
2. **不涉及**：不改 ✦ 位置、阻断理由、AI 请求、scope、答案长度（D990）与 claim 文字（规则 31）。

## 可读性

前 2 条是界面，后 3 条是代码。

1. **键盘对题**：带符号字段弹出含负号的键盘，无符号字段仍是数字键盘，不让用户在无符号字段里看到无用的负号。
2. **键盘**：Tab 顺序与焦点不变。
3. **函数与文件长度**：
   - 每页只改 `inputMode` 一行（资本预算另加 `signed` 属性及两处传参；投资中心另改 `kinds` 与 `issueKey`），不新增函数；core 两个新导出各 ≤ 3 行。
   - 文件改后行数（原型实测）：`event-editor-fields.tsx` 121 → 121（注释可 +1）、`capital-budgeting-inputs.tsx` 160 → 167、`keep-or-drop-inputs.tsx` 79 → 79、`investment-center-inputs.tsx` 97 → 96、`economic-value-added-inputs.tsx` 113 → 114；core `capital-budgeting.ts` 156 → 158、`investment-center.ts` 146 → 148。各文件比原型多出的行数 ≤ 2。
4. **重复**：每页“带符号与否”只有一处实现；投资中心消除 web 侧的手写副本（要求 3）。5 页之间不建共用模块（页面边界 D1251、D1271；各页推导来源不同）。PR 正文写明“新增重复 0 处，消除 1 处”。
5. **命名**：core 新导出与 `isKeepOrDropSignedField` 同式（`is<Page>SignedField`）；评审核对。

## 防止打回

1. 推导来源按要求 2 的表，不手写字段名单；业务事件不得导入 `domain/**`。
2. 只改 5 页；S75 ⑤ 已改的 6 页与其他页一律不碰。
3. 投资中心改 `kinds` 后，`center.issue.too_small_signed` 等文案的既有用例必须原样通过，不改用例。
4. 不改字段规则，`-0`、前导零等由 core 照旧判定。
5. bundle 超出即停，不自行放宽。
6. 开工与 rebase 时重核上文所有 `path:line`，并重跑“基线命令”。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1303 | S76 ⑤ 剩余 5 页有符号字段手机键盘（Backlog 25）：① 范围为 S75 ⑤ 清扫的 #7–#11：业务事件统计数量与 MA6 `cashFlows`、MA11 `otherProductsProfit`、MA13 `operatingIncome` 与 `projectIncome`、MA24 `netProfit`；`c0965a1` 上重核无变化，现金金额与经济增加值其余字段为无符号。② 推导沿用 D1289 ②：资本预算与投资中心在 core 新增 `is<Page>SignedField`（投资中心读 `rules[field].signed`），保留或停产用已有导出，经济增加值用已导出的下限；业务事件统计编辑器只有一个恒可为负的数值字段，直接写 `text` 并注明依据，不为恒真判断新增导出。③ 投资中心 web 侧 `kinds` 中手写的两项 “signed” 改为读 core 导出，消除重复。④ 预算按原型实测（+5、+7、+15、+35、+53 B）取 2 倍并取 8 的倍数、最少 +32：业务事件、保留或停产、经济增加值各 ≤ +32，资本预算 ≤ +72，投资中心 ≤ +112（路由与 chunk 各）；首屏与其他项 ±0。⑤ 不新增测试文件、不改权重；不需要独立 QA | 可用性 | [S75 ⑤](S75-signed-inputmode.md)（D1289）；[S76](S76.md) ⑤；TL 分配 D1303 起 |
