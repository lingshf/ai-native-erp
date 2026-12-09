# AI-24 解读扩展：贸易调整预览 + 贸易 ✦ 真实浏览器慢测（S54）

- 本文设计 D1079（PO 提议，待评审）。排入 [S54](S54.md) 第 ③ 项，丙线。
- 基线：main `997123a`。开工时在当时的 main 上重新核对“现状”，不符时以实际为准，并在 PR 正文写明。
- 不加迁移；实现中发现需要迁移、新索引或改凭证规划器，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（新增界面入口与新范围，D1010 ②）。

## 来由

- **AI ✦ 覆盖缺口**：贸易调整页（`/trade-adjustments`）有五种动作：预付 / 预收（advance）、贷项（credit，含退货）、冲抵（apply）、取消（cancel）、反向（reverse）。这是学员最难理解的一页：贷项为何减少毛利、预付款如何冲抵发票、反向一笔核销为何让未结项“复活”。核销预览已有 ✦（AI-23），调整预览还没有。
- **S53 评审遗留**：AI-23 的 ✦ 只由独立 QA 手工走过 Windows Chrome，没有进自动慢测（D1072 ④）。本项新增一个**独立的**慢测文件，同时覆盖核销 ✦ 与调整 ✦。

## 现状（main `997123a`）

- **页面**：`web/src/TradeAdjustments.tsx`；结果页签 `web/src/trade-adjustments/action-result-tab.tsx`（167 行）：`result` 为预览 `TradeActionPreviewDto` 或回执 `TradeActionReceiptDto`；`preview` 非空即预览。KPI `dl`（动作金额 + `RealizedKpi`）之后依次是预付外币摘要、变化表、贷项行表、分录预览、关联。
- **命令**（`core/src/contracts/trade-documents.ts` 第 425 行 `tradeActionCommandSchema`）：按 `kind` 区分，公共头为 `company`、`actionId`、`accountingDate`、`documentDate`、`taxDate`：
  - `advance`：`side`、`party`、`currency`、`gross`、`dimensions`；
  - `credit`：`invoiceId`、`revision`、`lines[{ sourceLineId, quantity, movement? }]`；
  - `apply`：`sourceId` / `sourceRevision`、`targetId` / `targetRevision`、`gross`；
  - `cancel`：`itemId`、`revision`、`relatedRevision`、`reason`；
  - `reverse`：`settlementId`、`reason`、`items[{ itemId, revision }]`。
- **预览**（第 506 行 `tradeActionPreviewSchema`）：`fingerprint`、`kind`、`gross`、`changes[{ before | null, after }]`（未结项 `openItemSchema`，第 378 行：`kind`、`side`、`party`、`externalNo`、`controlAccount`、`dimensions`、`currency`、各日期、`gross` / `net` / `tax`、`remainingGross` / `remainingNet` / `remainingTax`、`status`、`revision`）、`creditLines[{ sourceLineId, quantity, net, tax, deductibleTax, returnCost?, marginEffect? }]`、`links`、可选 `fx`、`journal`。
- **外币**（第 173 行 `fxActionSchema`）四种形状：贷项 `{ rate, netAccMinor, taxAccMinor, grossAccMinor }`；预付 `{ rate, grossAccMinor }`；冲抵 `{ settingsRevision, items }`；取消 / 反向 `{ items }`。`items` 每项有带符号的 `realizedAccMinor` 与 `realizedEffect`。
- **预览服务** `TradeDocumentService.previewAction(command)`（`core/src/application/trade-documents.ts` 第 407 行），只读；`use-cases.ts` 第 143 行标为 heavy。
- **核销 ✦ 先例（AI-23）**：范围 `ai-interpret-scopes/trade-settlement.ts`；请求契约 `contracts/ai-interpret-request.ts` 第 127 行；入口 `trade-settlements/settlement-interpret-button.tsx`；披露与过期文案 `ai-interpret/interpret-labels-trade-settlement.ts`。
- **过期提示**：`ai-interpret/interpret-panel.tsx` 第 73 行用 `staleSettlement(target, error) && "stale" in scope` 选择 `scope.stale`；第 95–104 行 `staleSettlement` 只认 `target.scope.kind === "tradeSettlement"` 且 409、`fieldErrors` 中 `path === "fingerprint"`、`messageKey === "api.error.tradeDocument.stale"`。
- **慢测**：`infra/test/http/ai-interpret-trade-gui.slow.test.ts`（117 行，分片权重 2726）只覆盖贸易报表 ✦（账龄、核对、未结项详情）；它复用 `support/trade-gui/` 的 harness 与 seed。
- 解读范围 48 个（`git grep -c 'kind: z.literal(' -- packages/core/src/contracts/ai-interpret.ts`）；本项加一个为 49。甲线 FAMA-37 也加一个，两项都合并后为 50。

## 设计（D1079）

### 1. 范围 `tradeAction`

- 请求 `{ kind: "tradeAction", command, fingerprint }`，与其他解读请求一样带 `company`、`month`、`teaching`、`language`。`command` 按 `tradeActionCommandSchema` 严格解析，`fingerprint` 按 64 位十六进制校验；`command.company` ≠ 请求的 `company`，或 `month` ≠ `command.accountingDate` 的月份 → 400。
- 服务端用同一 `command` 调用 `previewAction` 重算：
  - 预览本身报错（未结项修订号已变、金额超出、贷项数量超出、反向的核销不存在等）→ 沿用预览接口的同一状态码与错误码；
  - 重算的 `fingerprint` 与请求的不同 → 409 `fingerprint` / `stale`；
  - 以上任一拒绝都不调用 AI（`adapter.calls` 为空）。
- 只解读**预览**；回执不显示入口，不为回执设范围。

### 2. 上下文（只发这些键）

- **顶层**：`scope`、`teaching`、`language`、`kind`、`side`（取 `changes[0].after.side`）、`currency`（取 `changes[0].after.currency`）、`accountingDate`、`gross`、`changeCount`。
- **`changes`**：按预览顺序至多 10 项，每项只发 `itemKind`（`after.kind`）、`beforeRemaining`（`before.remainingGross`，新建的项为 `null`）、`afterRemaining`（`after.remainingGross`）、`status`（`after.status`）。超过 10 项时只发前 10 项，`changeCount` 为实际项数。
- **仅贷项**：`creditLines` 至多 10 项，每项 `quantity`、`net`、`tax`、`deductibleTax`，有值时加 `returnCost`、`marginEffect`；另加 `creditLineCount`。其他动作不带这两个键。
- **外币时**加 `fx`，按动作分两种形状：
  - `advance` / `credit`：`{ rate, accountingCurrency, accountingGross }`，`rate` 取 `fx.rate.rate`，`accountingGross` 为 `grossAccMinor` 的本位币十进制字符串；
  - `apply` / `cancel` / `reverse`：`{ accountingCurrency, realized, realizedEffect }`，按 D1072 ⑤ 的同一规则：每项按自己的 `realizedEffect` 归一（`gain` 取 +|金额|，`loss` 取 −|金额|，`none` 为 0），对**全部**项求和得 N；`realized` = |N|，方向由 N 的符号定。
  - 本位币动作不带 `fx`。
- 金额一律为对应币种的十进制字符串（`trade-amounts.ts` 的 `currencyScale`）；`marginEffect` 带符号。
- **值相等**（AC2）：上下文中每个金额与同一 `command` 的 `previewAction` 返回值对应字段相等（换成十进制字符串后），不另算；`fx.realized` 与 `realizedEffect` 按上一条由预览各项算出。
- **不发**：`reason`（学员自由文本）、任何 id 与修订号（`actionId`、`invoiceId`、`itemId`、`sourceId`、`targetId`、`settlementId`、`sourceLineId`）、`party`、`externalNo`、`controlAccount`、`dimensions`、`segments`、`links`、`journal`（含科目代码与名称）、`fingerprint`、`settingsRevision`、每项汇兑明细、`documentDate` 与 `taxDate`。
- 面板披露（`interpret-labels-trade-action.ts`，懒加载）逐字段对应上述键，并写明“伙伴、单据号、原因说明与科目不发送”。

### 3. 说明文本

- `tradeActionInstructions`（中英）：
  - 这是一份尚未过账的调整预览，金额以预览为准；
  - 按 `kind` 说明动作的含义：预付 / 预收是先付 / 先收、尚未对应发票的款项，产生一个新的未结项；贷项冲减原发票的未结余额，退货时 `returnCost` 是退回存货的成本、`marginEffect` 是对毛利的影响；冲抵把预付或贷项与发票相互抵减，两边余额同时减少；取消把未结项关闭；反向撤销一笔核销，未结项余额恢复；
  - 用 `beforeRemaining` → `afterRemaining` 说明余额如何变化；
  - 外币：预付说明本位币金额按记账日的汇率折算；外币贷项说明沿用原发票入账时的汇率（即预览所用汇率，不另查当日汇率）（[D1082](S54.md#决定) 更正）；冲抵、取消、反向按 `realizedEffect` 说明收益或损失；
  - 不评价原因、不建议操作。
- 在范围注册表中追加一条（只追加）。

### 4. 入口与过期提示

- **位置**：`action-result-tab.tsx` 的 KPI `dl` 之后、预付外币摘要之前。文案“✦ 解读这项调整”（en “✦ Explain this adjustment”）。
- **显示条件（不以 `preview` 非空为准）**：`997123a` 的 `action-commands.ts` 中，`failAction` 只在 HTTP 4xx 时清除 `preview`；网络错误或 5xx 时，此前成功的 `preview` 仍保留在页面上。所以 ✦ 依据单独的“最近一次预览结果”：
  - 每次预览请求发出时记下本次实际发送的 `buildCommand(entry)`；只有当该请求是最新一次（`sequence.current === version`）且成功时，才保存 `{ command, fingerprint }` 成对的 `previewTarget`（`fingerprint` 取自本次响应）。
  - 任何预览请求失败（4xx、5xx、网络错误）、改动作种类或任一命令字段、确认成功，都把 `previewTarget` 清为空。
  - **凡确认被拒绝而既有逻辑清除旧 `preview` 的路径**（`failAction` 的 HTTP 4xx 分支，包括指纹过期、`revision` / `stale` 等任一 4xx 拒绝，不限于 `fingerprint` 与 `FX_RATE_STALE`），都在同一处同步清除 `previewTarget`；实现上放在清除 `preview` 的同一分支里，不逐错误码列举。确认遇网络错误或 5xx（既有逻辑置 `uncertain`、不清除预览）时 `previewTarget` 也清除，✦ 隐藏。
  - ✦ 只在 `previewTarget` 非空时显示；点击发送的 `command` 与 `fingerprint` 都取自 `previewTarget`，不在点击时重新 `buildCommand`。
  - 保留的旧预览、页面错误条与确认流程的显示**不变**；本项只改 ✦ 是否出现与发送什么。
- **组件**：新增懒加载 `trade-adjustments/action-interpret-button.tsx`，结构同 `settlement-interpret-button.tsx`，按钮文案在组件文件内。`previewTarget` 在 `action-commands.ts` 的 `requestPreview` / `failAction` 内维护（小改，只增不改既有分支行为），经 `use-action-entry.ts` 与 `TradeAdjustments.tsx` 传给结果页签。
- **不改** `interpret-button.tsx`（共享按钮 ±0；D1073 只适用于 AI-23，本项不适用）。
- **过期提示**：把 `interpret-panel.tsx` 的 `staleSettlement` 改为对 `tradeSettlement` **与** `tradeAction` 两个范围都成立（判断条件其余不变；可改名为 `staleTradePreview`）。文案仍由 `"stale" in scope` 取自各自的懒加载披露文件，`tradeAction` 的为“数据已变化，请重新预览”。其他范围、其他错误仍走 `AiErrorBar`。

### 5. 页面状态转换

| 前一状态 | 事件 | 后一状态 | ✦ 入口 | 已打开的解读 |
| --- | --- | --- | --- | --- |
| 无预览 | 预览成功 | 预览 | 显示 | — |
| 预览 | 改动作种类或任一命令字段 | 草稿（预览清除） | 隐藏 | 清除 |
| 预览 | 重新预览返回 4xx | 错误（既有逻辑清除预览） | 隐藏 | 清除 |
| 预览 | 重新预览遇网络错误或 5xx | 错误（既有逻辑**保留**旧预览显示） | 隐藏 | 清除 |
| 预览 | 确认成功 | 回执 | 隐藏 | 清除 |
| 预览 | 确认返回普通 409 指纹过期（`fingerprint` / `stale`） | 错误（既有逻辑清除预览，**不**自动重新预览） | 隐藏 | 清除 |
| 预览 | 确认返回其他 4xx 拒绝（如 `revision` / `stale`、校验 400） | 错误（既有逻辑清除预览） | 隐藏 | 清除 |
| 预览 | 确认遇网络错误或 5xx | 不确定（既有逻辑保留预览） | 隐藏 | 清除 |
| 预览 | 确认返回 409 `FX_RATE_STALE`，既有逻辑带提示自动重新预览并成功 | 新预览（汇率提示保留） | 显示（新的命令 / 指纹对） | 清除 |
| 预览 | 同上，但自动重新预览失败 | 错误 | 隐藏 | 清除 |
| 预览（已打开解读） | 解读返回 409 `stale` | 预览 | 显示 | 显示过期提示 |

- 每行一个组件测试（AC4）。各行“既有逻辑”列为 `997123a` 上 `action-commands.ts` 的实际行为；本项不改确认流程与保留预览的显示。

### 6. 演示回答（`infra/src/demo-ai-trade-action.ts`）

- 五种动作 × 中英 × 教学开 / 关，另加三组外币（预付、贷项、冲抵）：
  - 预付 / 预收：引用 `gross`，说明产生新的未结项；
  - 贷项：引用 `gross` 与 `creditLines` 的 `net` / `tax`；有退货时引用 `returnCost` 与 `marginEffect`；
  - 冲抵：引用 `gross` 与两边余额变化；
  - 取消：引用 `beforeRemaining` 与状态；
  - 反向：引用恢复后的 `afterRemaining`；
  - 外币：预付 / 贷项引用 `rate` 与 `accountingGross`；冲抵引用 `realized` 并按 `realizedEffect` 说收益或损失。
- 教学开时有“会计原理”段，关时无。
- D990 长度表追加上述 26 组与一组 11 项变化的预览，每条 ≤ 1,200 字符。
- `demo-ai-interpret.ts` 分派追加一行。

### 7. 贸易 ✦ 真实浏览器慢测

- 新文件 `infra/test/http/ai-interpret-trade-action-gui.slow.test.ts`，结构同 `ai-interpret-trade-gui.slow.test.ts`：真实 Chrome、真实演示 AI 服务器，**导入**（不修改）`support/trade-gui/` 的 harness、diagnostics 与 seed。
- 两个用例：
  1. 核销：HTTP 预置一张 AR 发票与一笔收款 → 打开 `/trade-settlements` 预览 → 只用键盘聚焦并打开“✦ 解读这笔核销” → 面板显示 Demo AI 徽标，回答含预览的金额 → `Escape` 关闭，焦点回到按钮；
  2. 调整：同样预置后在 `/trade-adjustments` 做一笔贷项预览 → 同样只用键盘打开“✦ 解读这项调整”，回答含贷项金额 → 关闭。
- 两个用例各断言零写入（全表哈希与 `PRAGMA data_version`，同既有慢测的做法）。
- 在 `scripts/test-shard-weights.json` 追加权重（按本地实测，D821）。
- 不改既有的 `trade-gui-*.slow.test.ts`、`ai-interpret-trade-gui.slow.test.ts` 与 `support/trade-gui/**`。

## 冲突域

- **共用解读面板（有边界的修改）**：`web/src/ai-interpret/interpret-panel.tsx`，只做 §4 过期判断扩到 `tradeAction`；S54 内本项是唯一修改者。
- **专属文件**：`ai-interpret-scopes/trade-action.ts`（新）、`web/src/trade-adjustments/action-result-tab.tsx`、`action-interpret-button.tsx`（新）、`TradeAdjustments.tsx` 与 `use-action-entry.ts`（只为传命令与指纹）、`trade-adjustments/action-commands.ts`（只增 `previewTarget` 的记录与清除，§4；既有分支行为不变）、`web/src/ai-interpret/interpret-labels-trade-action.ts`（新）、`infra/src/demo-ai-trade-action.ts`（新）、新慢测，以及对应测试。
- **与甲线 FAMA-37 同碰（只追加）**：`contracts/ai-interpret.ts` 范围并集、`ai-interpret-request.ts`、范围注册表与 `index.ts`、`ai-interpret-instructions.ts`、`demo-ai-interpret.ts` 分派、D990 长度表、`docs/user/ai.md` 范围总数、`scripts/test-shard-weights.json`。后合并者 rebase 后只解决追加行冲突，并把范围总数再加一；有冲突解决的 rebase 不走 D1010 ③ 简化复审（D1027 / D1041）。
- **与乙线 GL-COST-04 不相交**（只同碰分片权重文件）。
- **不碰**：迁移；调整预览与过账逻辑、凭证规划器；`interpret-button.tsx`；`ui/labels.ts` 与 `ui/*-labels.ts`；`ai-panel/ai-status-bars.tsx`；核销页的 ✦ 实现（只在慢测中使用）；FA 共享面。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 范围接受与拒绝：五种动作的合规 `command` + 当前指纹各被接受；多余键或缺键、指纹格式错、公司或月份不符 → 400；预览本身报错 → 与预览接口相同的状态码和错误码；数据变化后用旧指纹 → 409 `fingerprint` / `stale`；全部拒绝的 `adapter.calls` 为空 | HTTP 测试 | Linux CI | 新增 `infra/test/http/ai-interpret-trade-action.test.ts` |
| 2 | 上下文：五种动作各一份本位币预览，外加外币预付、外币贷项、外币冲抵（差额为负、`realizedEffect` 为 `loss`，上下文为 `loss`；冲抵差额的正额恒为收益，见 [D1080](S54.md#决定)），以及 AP 外币核销的冲回（如汇率 7.30 入账、7.20 付款实现 −10.00 收益，冲回得 +10.00、`realizedEffect` 为 `loss`，上下文为 `loss`，覆盖“正额 + 损失”，D1080 ③）。每份的顶层键集**逐份**严格等于 §2 对该动作的规定（贷项才有 `creditLines`；外币才有 `fx`，且形状随动作）；每个金额**逐行**等于同一 `command` 的 `previewAction` 对应字段，不用合计代替逐行。11 项变化时只发前 10 项且 `changeCount` 为 11，被截掉的项也计入 `realized`。序列化文本不含 `reason` 原文、伙伴代码、任一 id、单据号、指纹与任一科目代码 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 零写入：解读一次（含被拒绝的一次），全表哈希与 `total_changes()` 不变；每次解读只调用一次 `previewAction` | HTTP 测试 | Linux CI | 同 1 |
| 4 | 页面：§5 状态转换表每行一个组件测试，其中必须有“成功后再预览返回 4xx”与“成功后再预览遇网络错误 / 500”两例（后者断言旧预览仍显示而 ✦ 不出现），以及普通指纹 409（无自动重新预览、✦ 隐藏）与 `FX_RATE_STALE`（自动重新预览成功、提示保留、✦ 出现）两例；点击后请求体为 `{ kind: "tradeAction", command, fingerprint }`，且等于该次成功预览实际发送的命令与其响应指纹（在预览成功后、点击前改动字段的用例中，✦ 已隐藏）；回执时不显示；`tradeAction` 与 `tradeSettlement` 遇实际 409 `stale` 响应体都显示各自的过期提示，别的 409 与其他范围显示不变；只用键盘可打开与关闭面板；中英、红绿主题；缺键测试；390 px 无横溢 | 组件测试 | Linux CI | 新增 `web/test/action-interpret.test.tsx`；`settlement-interpret` 既有测试保持通过 |
| 5 | 披露：面板逐字段列出发送键，写明伙伴、单据号、原因说明与科目不发送；中英 | 组件测试 | Linux CI | 同 4 |
| 6 | 演示回答：§6 各组引用所列金额（中英）；教学关时无“会计原理”；D990 长度表按 §6 追加，每条 ≤ 1,200 字符 | 单元测试 | Linux CI | 新增 `infra/test/demo-ai-trade-action.test.ts`；D990 长度表 |
| 7 | 慢测：§7 两个用例在 Linux CI Full 中通过；PR 贴该慢测在最终 head 的分片耗时；新文件已加分片权重（`node scripts/ci.ts weights-check`） | 慢测 | Linux CI | 新增慢测 |
| 8 | 打包：按下“预期 bundle 增长”实测，PR 贴最终 head 的 Linux CI 原始数据（逐路由 raw / gzip） | bundle-measure | Linux CI | PR |
| 9 | 文档：`docs/user/ai.md` 新增一行并写合并时的范围总数（附 grep）；[AI 史诗](AI-NATIVE-epic.md) §4 加 AI-24 行；`docs/user/` 贸易调整一节写明预览可解读 | 文档评审 | — | PR |
| 10 | 独立 QA（D989）：在合并候选 head 上复跑 4、7 与 R3，并由独立 QA 本人在真实 Windows Chrome 中对该 head 手工逐步走一遍调整 ✦（[D1084](S54.md#决定)：不用开发者的自动化测试代替，也不要求人类用户走查）；回执写 40 位 head、浏览器版本、操作步骤、截图与观察结果、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- 一次解读调用一次 `previewAction`，与学员按一次[预览]的读取量相同；不另设基准。解读路径是否经过 heavy 限制，开发在 PR 中写明；不另开绕过限制的通道。
- 慢测：新文件两个用例，目标单文件 ≤ 40 s；若使所在分片超过 D15 的分片目标，在 PR 中提出调整分片权重，不删用例。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0**（新代码全部懒加载；不改 `ui/labels.ts` 与 `ui/trade-labels.ts`） |
| `src/TradeAdjustments.tsx` 路由合计 | ≤ +512 B（入口条件、懒加载调用与传入命令和指纹） |
| 共用解读面板 | ≤ +450 B 披露文案 + 过期判断 ≤ +32 B |
| `_interpret-button.js` 与静态引入它的现有路由 | **±0**（不改 `interpret-button.tsx`；D1073 不适用） |
| 新增懒加载 chunk `action-interpret-button` | 自身 ≤ 400 B gzip（参照 D1074 ②；闭包中已有且未改动的共享 chunk 不计） |
| 其余路由 | ±0；自身 chunk ±0 且闭包增量全部来自 `TradeAdjustments` 预算 chunk 的路由，计入该预算（参照 D1074 ①） |

## 可读性

- **入口**：放在 KPI 之后，学员先看到动作金额，再看到能问什么；文案说明对象（“这项调整”）。
- **回答结构**：先一句话说这是哪种调整、金额多少；再说未结余额如何变化；贷项再说退货成本与毛利影响；外币最后说汇率或汇兑损益。金额与页面一致，带千分位。
- **教学模式开启时**：解释动作背后的会计原理（贷项为何冲减收入、反向为何恢复余额）；关时只说数字与去向。
- **代码**：新范围文件 ≤ 250 行，具名函数各 ≤ 80 行、嵌套 ≤ 3；上下文按动作分支的构造放在具名函数里，不写一个长 `switch`；`action-result-tab.tsx` 改后 ≤ 180 行；新慢测 ≤ 200 行；PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要（界面）。贷项（带退货）与外币冲抵各一张带 ✦ 的结果页签截图；两者的回答各一张；409 过期提示一张；中英、红绿主题各一张；390 px 一张。
- **迁移**：不加。

## 不在范围

- 回执（已过账调整）的 ✦；调整列表的聚合 ✦。
- 修改调整的预览、确认或自动重新预览流程。
- 改既有贸易走查慢测或 `support/trade-gui/**`。

## 设计自查

- 与预览同一口径：服务端用同一 `command` 重算，AC2 逐份、逐行断言相等，不用合计推出全称结论（S54“防止两次打回”第 2 条）。
- 解读的正是屏幕上那份：指纹不符即 409。
- 隐私：不发原因说明、伙伴、单据、科目与维度。
- 与甲线只同碰只追加文件，与乙线不相交；面板只有本项修改。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1079 | AI-24 设计：<br>① 新范围 `{ kind: "tradeAction", command, fingerprint }`，服务端用同一命令调用只读的 `previewAction` 重算；公司或月份不符 400，预览报错沿用预览接口的错误，指纹不符 409 `fingerprint` / `stale`，拒绝时不调用 AI；只解读预览；<br>② 上下文只发动作种类、方向、币种、记账日期、金额、至多 10 项未结余额变化，贷项加至多 10 行金额（含退货成本与毛利影响），外币时预付 / 贷项发汇率与本位币金额、冲抵 / 取消 / 反向按 D1072 ⑤ 发已实现汇兑损益净额与方向；金额与预览逐字段相等；不发原因说明、任何 id、伙伴、单据号、凭证计划、科目、维度与指纹；<br>③ 入口在调整结果页签 KPI 之后，懒加载，首屏 ±0，路由 ≤ +512 B，面板 ≤ +482 B，共享按钮与其静态引入路由 ±0（D1073 不适用），新懒加载 chunk ≤ 400 B；过期判断扩到 `tradeAction`，文案在懒加载披露文件；<br>④ 新增独立慢测 `ai-interpret-trade-action-gui.slow.test.ts`，真实 Chrome 覆盖核销 ✦ 与调整 ✦，只导入不修改 `support/trade-gui/**` 与既有贸易慢测；<br>⑤ ✦ 不以 `preview` 非空为准，而以最近一次成功预览实际发送的命令与响应指纹成对的 `previewTarget` 为准；任一预览失败（含网络 / 5xx，既有逻辑保留旧预览显示）、改字段、确认成功，以及任一确认拒绝（凡既有逻辑清除旧预览的 4xx 分支，与确认网络 / 5xx）都清除；普通指纹 409 不自动重新预览，`FX_RATE_STALE` 自动重新预览成功后对新的一对显示；`action-commands.ts` 允许只增此记录；页面状态转换表每行一个组件测试 | 设计（PO 提议） | S53 评审：AI ✦ 覆盖缺口与 D1072 ④ 慢测遗留；AI-23 先例；S54 D1076 |
