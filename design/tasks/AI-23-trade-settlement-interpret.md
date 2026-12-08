# AI-23 解读扩展：付款 / 收款核销预览（S53 第 ③ 项）

- 来源：TL 要求 S53 第三名额从与 FA 共享面不冲突的域补一条，优先管理会计教程场景缺口或 AI ✦ 覆盖缺口。本文设计 D1072（PO 提议，待评审）。排入 [S53](S53.md) 第 ③ 项，丙线。
- 基线：main `2eb1285`。开工时在当时的 main 上重新核对“现状”，不符时以实际为准，并在 PR 正文写明。
- 不加迁移；实现中发现需要迁移、新索引或改凭证规划器，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（新增界面入口与新范围，D1010 ②）。

## 来由

付款 / 收款核销（`/trade-settlements`）是贸易流程里最容易算错的一步：现金折扣要拆成不含税金额与税额，部分核销留下余额，外币核销还产生已实现汇兑损益。页面已有 ✦“AI 建议核销”（`settlement-ai-suggest.tsx`，建议勾选哪些未结项），但**预览结果没有解读入口**。学员点了[预览]，看到折扣、现金与汇兑损益，无法问“这些数字是怎么来的”。已过账的核销可以从发票详情的 ✦（`tradeInvoice`，含该发票的核销合计）间接了解，过账前没有任何解释。

为什么选这一条而不是新的管理会计教程样例：新样例要改教程目录、`web/src/app/` 导航、`labels.ts` 与硬编码的样例数，这些属于 FAMA-36 正在修改的 FA 共享面（D1041 单一修改人）。本项只碰贸易核销页与只追加的解读注册文件。

## 现状（main `2eb1285`）

- 页面 `web/src/TradeSettlements.tsx`；结果页签 `web/src/trade-settlements/settlement-result-tab.tsx`（60 行）：`result` 为预览 `TradeSettlementPreviewDto` 或回执 `TradeSettlementReceiptDto`，显示金额、现金、折扣三个 KPI，外币时显示 `SettlementFxSummary`，再列逐项分配表。
- 命令与预览契约：`core/src/contracts/trade-documents.ts`，`tradeSettlementCommandSchema`（公司、付款 id、方向 AP / AR、伙伴、币种、三个日期、`items` 每项 `itemId` / `revision` / `gross` / `takeDiscount`）；预览含 `fingerprint`、`gross` / `cash` / `discount`、`allocations`（每项 `gross` / `net` / `tax` / `discount` / `cash` / `discountAvailable` / `discountDate` / `settledGross` / `remainingGross` / `remainingNet` / `remainingTax`，可选 `segments`）、`journal`、外币时 `fx`（`rate`、`settingsRevision`、每项 `realizedAccMinor` 与 `realizedEffect`）。
- 预览服务 `TradeDocumentService.previewSettlement(command)`（`core/src/application/trade-documents.ts:604`）：在 `store.read` 中执行，只读；`ai-intent-settlement.ts` 与 `ai-composition.ts` 已把它当读取使用。
- 过期指纹的既有约定：`tradeDocumentError("fingerprint", "stale", true)` → 409（`inventory-counts.ts:154`；`journals.ts:310` 同理）。
- 贸易 ✦ 先例：`web/src/trade-invoices/invoice-interpret-button.tsx`（AI-21，懒加载，文案在文件内，不进 `ui/labels.ts`）；范围 `ai-interpret-scopes/trade-invoice.ts`（白名单、金额为 `currency` 的十进制字符串）。
- 首屏：`ui/trade-labels.ts` 被 `ui/labels.ts` 引入，属于首屏，本项不得往里加文案。
- 解读范围 46 个（`git grep -c 'kind: z.literal(' -- packages/core/src/contracts/ai-interpret.ts`）。FAMA-36 也加一个，两项都合并后为 48。

## 设计（D1072）

### 1. 范围 `tradeSettlement`

- 请求 `{ kind: "tradeSettlement", command, fingerprint }`，与其他解读请求一样带 `company`、`month`、`teaching`、`language`。`command` 按 `tradeSettlementCommandSchema` 严格解析，`fingerprint` 按 64 位十六进制校验；`command.company` ≠ 请求的 `company`，或 `month` ≠ `command.accountingDate` 的月份 → 400。
- 服务端用同一 `command` 调用 `previewSettlement` 重算：
  - 预览本身报错（未结项已变化、金额超出、选了不可用的折扣等）→ 沿用预览接口的同一状态码与错误码；选了不可用的折扣时预览已拒绝（`trade-settlement-allocation.ts` 的 `takeDiscount` / `reference`），不会产生可解读的上下文；
  - 重算的 `fingerprint` 与请求的不同 → 409 `fingerprint` / `stale`（既有约定），前端提示“数据已变化，请重新预览”；
  - 以上任一拒绝都不调用 AI（`adapter.calls` 为空）。
- **为什么带指纹重算，而不是让前端把预览结果发上来**：数字以服务端为准，前端不能伪造；指纹保证解读的正是学员屏幕上那份预览，数据变了就拒绝而不是悄悄解读另一份。
- 只解读**预览**。已过账的回执不显示本入口（回执可从发票详情的 ✦ 了解），本项不为回执设范围。

### 2. 上下文（只发这些键）

- 顶层：`scope`、`teaching`、`language`、`side`（AP / AR）、`currency`、`accountingDate`、`itemCount`。
- 合计：`gross`、`cash`、`discount`。
- `allocations`：按 `command.items` 的顺序至多 10 项，每项只发 `gross`、`net`、`tax`、`discount`、`cash`、`discountAvailable`、`takeDiscount`（取自命令）、`settledGross`、`remainingGross`。超过 10 项时只发前 10 项，`itemCount` 为实际项数。
- 外币时多一个 `fx`：`rate`、`accountingCurrency`、`realized`、`realizedEffect`。
  - **方向归一**：`realizedAccMinor` 的正负不表示收益或损失。同一个正数在收款可为收益、在付款可为损失（`core/test/domain/fx-settlement.test.ts` 的付款镜像：+1200 为 `loss`）。所以先按预览每一项自己的 `realizedEffect` 把金额归一：`gain` 取 +|金额|，`loss` 取 −|金额|，`none` 为 0。
  - **净额**：对预览的**全部**项（不是截断后的 10 项摘录）求归一后金额的整数和，记为 N（本位币最小单位）。`realized` = |N| 的十进制字符串；`realizedEffect` = N > 0 为 `gain`，N < 0 为 `loss`，N = 0 为 `none`。
  - 本位币核销不带 `fx`。
- 金额一律为对应币种的十进制字符串（`trade-amounts.ts` 的 `currencyScale`，同 `tradeInvoice`）。
- **值相等**（AC2）：上下文中的每个金额与同一 `command` 的 `previewSettlement` 返回值对应字段相等（换成十进制字符串后），不另算；`fx.realized` 与 `fx.realizedEffect` 按上一条由预览各项算出。
- **各项金额的含义**：`gross` 是本次核销的含税金额，`net` 与 `tax` 是**这笔核销金额**的构成（不是折扣的拆分）；`discount` 按该项的 `net` 计算，`cash` = `gross` − `discount`。
- **不发**：伙伴、付款 id、未结项 id 与修订号、单据号、`discountDate`、`remainingNet` / `remainingTax`、维度与 `segments`、`fingerprint`、凭证计划（含科目代码与名称）、`settingsRevision`、每项汇兑明细、`documentDate` 与 `taxDate`。
- 面板披露（`interpret-labels-trade-settlement.ts`，懒加载）逐字段对应上述键，并写明“伙伴、单据号与科目不发送”。

### 3. 说明文本

- `tradeSettlementInstructions`（中英）：
  - 这是一份尚未过账的核销预览，金额以预览为准；
  - 核销金额与折扣：每项核销金额 `gross` 由不含税金额 `net` 与税额 `tax` 构成；`discount` > 0 时说明它减少了实付 / 实收现金（`cash` = `gross` − `discount`）。不要把 `net`、`tax` 说成折扣的拆分，不推算折扣的税额；
  - 部分核销：`remainingGross` > 0 时说明余额仍挂在未结项上；
  - 外币：说明已实现汇兑损益来自核销汇率与原记账汇率之差，`realizedEffect` 给出方向；
  - 不建议操作，不评价伙伴。
- 在范围注册表中追加一条（只追加）。

### 4. 入口

- 位置：结果页签 `settlement-result-tab.tsx` 的 KPI 行之后、外币摘要之前。文案“✦ 解读这笔核销”（en “✦ Explain this settlement”）。
- 只在 `result` 是预览时显示；回执、预览加载中、预览失败时不显示。命令或页签输入在预览之后被修改，预览失效的既有行为不变；入口随预览一起消失。
- 组件懒加载（同 `invoice-interpret-button.tsx`：`lazy(() => import(...))`，按钮文案在组件文件内），`InterpretButton` 留在 `_interpret-button.js` 共享块。
- **过期提示的接线**：共用面板现在没有按范围改错误文案的入口：`InterpretButton` 只收目标、设置与按钮文案；面板的错误由 `AiErrorBar`（`ai-panel/ai-status-bars.tsx`）显示，它只认六种固定原因，其余一律显示通用的 `ai.error`。本项按下面的方式接线：
  1. **首选不改 `interpret-button.tsx`**（±0）。它按 D432 被多个已有路由静态引入，任何增长都会落到这些路由上。若实现确需改它（例如改为由按钮传入提示文案），按 TL 例外 D1073：共享按钮 chunk ≤ +48 B gzip；静态依赖它的现有路由，各自增量只能来自该共享按钮（≤ +48 B），这些路由的源码与自身 chunk ±0；首屏 ±0；PR 以最终 head 的 CI raw / gzip 数据逐路由列出。
  2. `interpret-panel.tsx`（懒加载块）在显示错误前判断：面板已收到的 `target.scope.kind` 为 `"tradeSettlement"`，且错误是 HTTP 409、错误详情指向 `fingerprint` 且原因为 `stale` 时，用同一 `MessageBar`（`tone="danger"`、`role="alert"`）显示“数据已变化，请重新预览”（en “The data has changed. Preview again.”）；**其他任何范围、其他任何错误（含别的 409）仍交给 `AiErrorBar`，显示不变**。判断依据以实际错误响应体为准，开发在 PR 中贴出该响应体。
  3. 该文案放在懒加载的披露文件 `interpret-labels-trade-settlement.ts`，与披露文案同一份；不改 `AiErrorBar`、`ai-status-bars.tsx` 与 `ui/*-labels.ts`（它们被首屏的 AI 面板引用）。
- 演示 AI 下面板显示 Demo AI 徽标（共用面板既有行为，不改面板）。

### 5. 演示回答（`infra/src/demo-ai-trade-settlement.ts`）

- 三种情形 × 中英 × 教学开 / 关：
  - 全额核销并取得现金折扣：引用 `discount` 与 `cash`，说明核销金额由 `net` 与 `tax` 构成、折扣减少现金；
  - 部分核销：引用 `settledGross` 与 `remainingGross`；
  - 外币核销：付款一组、收款一组，引用 `rate` 与 `realized`，按 `realizedEffect` 说收益或损失。
- 教学开时有“会计原理”段（现金折扣为何减少实付 / 实收现金、汇兑损益为何在核销时实现），关时无。
- D990 长度表追加上述 16 组以及一组 10 项上限、外币的预览，每条 ≤ 1,200 字符。
- `demo-ai-interpret.ts` 分派追加一行。

## 冲突域

- **共用解读面板（有边界的修改）**：`web/src/ai-interpret/interpret-panel.tsx`，只做上面“过期提示的接线”第 2 条；不改其他行为与样式。FAMA-36 不改该文件，S53 内本项是唯一修改者。`interpret-button.tsx` 首选不改；确需改时只做第 1 条所述的最小改动，按 D1073。
- **专属文件**：`ai-interpret-scopes/trade-settlement.ts`（新）、`web/src/trade-settlements/settlement-result-tab.tsx`、`web/src/trade-settlements/settlement-interpret-button.tsx`（新）、`web/src/ai-interpret/interpret-labels-trade-settlement.ts`（新）、`infra/src/demo-ai-trade-settlement.ts`（新），以及对应测试。若需把 `command` 与 `fingerprint` 传到结果页签，可改 `web/src/TradeSettlements.tsx` 与 `trade-settlements/` 内的状态文件。新测试文件在 `scripts/test-shard-weights.json` 追加权重（D821）。
- **与 FAMA-36 同碰（只追加）**：`contracts/ai-interpret.ts` 范围并集、范围注册表与 `index.ts`、`demo-ai-interpret.ts` 分派、D990 长度表、`docs/user/ai.md` 范围总数、`scripts/test-shard-weights.json`。后合并者 rebase 后只解决追加行冲突，并把范围总数再加一；有冲突解决的 rebase 不走 D1010 ③ 简化复审（D1027 / D1041）。
- **与 FLAKE-19 不相交**：不改 `infra/test/support/trade-gui/**`、`trade-gui-*.slow.test.ts` 与 `web/src/trade-reports/**`。本项不加走查慢测步骤（见验收 8）。
- **不碰**：迁移；核销预览与过账逻辑、凭证规划器；`ui/labels.ts` 与 `ui/*-labels.ts`；`ai-panel/ai-status-bars.tsx` 与 `ai-interpret.css`；“AI 建议核销”；FA 共享面。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 范围接受与拒绝：合规 `command` + 当前指纹被接受；`command` 多余键或缺键、指纹格式错、公司或月份不符 → 400；预览本身报错 → 与预览接口相同的状态码和错误码；选了不可用的折扣 → 与预览接口相同的拒绝；数据变化后用旧指纹 → 409 `fingerprint` / `stale`；全部拒绝的 `adapter.calls` 为空 | HTTP 测试 | Linux CI | 新增 `ai-interpret-trade-settlement*.test.ts` |
| 2 | 上下文：本位币全额带折扣、部分核销、外币各一份预览（用既有贸易测试夹具）。顶层键集严格等于 §2；每个金额等于同一 `command` 的 `previewSettlement` 对应字段。外币至少两份：付款且某项 `realizedAccMinor` 为正、`realizedEffect` 为 `loss`，上下文为 `loss`；收款且原始金额为正、为 `gain`，上下文为 `gain`；`realized` 等于按 §2 方向归一后**全部项**净额的绝对值。另有一份超过 10 项的外币预览，被截掉的项也计入净额；11 项时只发前 10 项且 `itemCount` 为 11；序列化文本不含伙伴代码、付款 id、未结项 id、单据号、指纹与任一科目代码 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 零写入：解读一次（含被拒绝的一次），全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 1 |
| 4 | 页面：预览后结果页签显示“✦ 解读这笔核销”，点击后请求体为 `{ kind: "tradeSettlement", command, fingerprint }` 且与预览所用命令相同；回执、加载中、预览失败时不显示；用实际的 409 `fingerprint` / `stale` 响应体时显示“数据已变化，请重新预览”；用别的 409 或其他错误时仍显示 `AiErrorBar` 的原文案；其他范围的既有解读遇到 409 `stale` 时显示不变；只用键盘可打开与关闭面板；中英、红绿主题；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/settlement-interpret.test.tsx` |
| 5 | 披露：面板逐字段列出发送键，写明伙伴、单据号与科目不发送；中英 | 组件测试 | Linux CI | 同 4 |
| 6 | 演示回答：三种情形各引用 §5 所列金额（中英）；教学关时无“会计原理”；D990 长度表按 §5 追加，每条 ≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 7 | 打包：按下“预期 bundle 增长”实测，PR 贴最终 head 的 Linux CI 原始数据；增量归属按 D1074（自身 chunk ±0、闭包增量全部来自 `TradeSettlements` 预算 chunk 的路由计入该预算；新增懒加载 chunk `settlement-interpret-button` 自身 ≤ 400 B gzip，闭包中未改动的共享 chunk 不计） | bundle-measure | Linux CI | PR |
| 8 | 真实浏览器：独立 QA 在合并候选 head 上用 Windows Chrome 走一遍（预览 → 只用键盘打开 ✦ → 演示回答引用金额、显示 Demo AI 徽标 → 关闭），以及 390 px 无横溢。本项不改贸易走查慢测（FLAKE-19 的冲突域）；把 ✦ 加入走查慢测列入 S54 候选 | QA 回执 | Windows Chrome | QA |
| 9 | 文档：`docs/user/ai.md` 新增一行并写合并时的范围总数（附 grep）；[AI 史诗](AI-NATIVE-epic.md) §4 加 AI-23 行；`docs/user/` 付款与核销一节写明预览可解读 | 文档评审 | — | PR |
| 10 | 独立 QA（D989）：在合并候选 head 上复跑验收 4、8 与 R3；回执写 40 位 head、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- 一次解读调用一次 `previewSettlement`，与学员按一次[预览]的读取量相同；`items` 由命令契约限制上限，不另设基准。HTTP 测试断言每次解读只调用一次预览。
- `previewSettlement` 在 `use-cases.ts` 中标为 heavy。解读路径是否经过同一限制，开发在 PR 中写明；不为解读另开绕过限制的通道。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0**（新代码全部懒加载；不改 `ui/labels.ts` 与 `ui/trade-labels.ts`） |
| `src/TradeSettlements.tsx` 路由合计 | ≤ +512 B（入口条件、懒加载调用与把命令和指纹传入结果页签） |
| 共用解读面板 | ≤ +450 B（披露文案，D1052）+ 过期判断 ≤ +160 B，合计 ≤ +610 B |
| `_interpret-button.js` | 首选 **±0**（不改 `interpret-button.tsx`）；确需改时 ≤ +48 B gzip（D1073） |
| 静态引入共享按钮的现有路由 | ±0；按钮确需改时，各路由增量只能来自共享按钮且 ≤ +48 B，路由源码与自身 chunk ±0（D1073），逐路由列出 CI raw / gzip |
| 新增懒加载 chunk `settlement-interpret-button` | 自身 ≤ 400 B gzip（D1074 ②；不算既有路由，闭包中已有且未改动的共享 chunk 不计） |
| 其余路由 | ±0；自身 chunk ±0 且闭包增量全部来自 `TradeSettlements` 预算 chunk 的路由，计入该 ≤ +512 B 预算，不算其他路由增长（D1074 ①） |

- 不从别的路由抽取代码，不适用 D1063 / D1064。共享按钮的例外只按 D1073，增量归属只按 D1074，不援引其他例外。

## 可读性

- **入口**：放在三个 KPI 之后，学员先看到数字，再看到能问什么；文案说明对象（“这笔核销”）。
- **回答结构**：先一句话说这笔核销付了 / 收了多少现金、核销了多少；再依次说折扣、余额、汇兑损益（没有的就不提）。金额与页面一致，带千分位。
- **教学模式开启时**：解释现金折扣与汇兑损益在核销时实现的道理；关时只说数字与去向。
- **代码**：新范围文件 ≤ 250 行，具名函数各 ≤ 80 行、嵌套 ≤ 3；`settlement-result-tab.tsx` 改后 ≤ 100 行；PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要（界面）。本位币带折扣与外币各一张带 ✦ 的结果页签截图；外币的回答一张；409 提示一张；中英、红绿主题各一张；390 px 一张。
- **迁移**：不加。

## 不在范围

- 回执（已过账核销）的 ✦；核销列表的聚合 ✦。
- 修改“AI 建议核销”或其上下文。
- 把 ✦ 加入贸易走查慢测（S54 候选）。

## 设计自查

- 与预览同一口径：服务端用同一 `command` 重算，AC2 断言逐字段相等，不另算。
- 解读的正是屏幕上那份：指纹不符即 409，不悄悄解读另一份。
- 隐私：不发伙伴、单据、科目与维度；比 `tradeInvoice` 少发标识符。
- 与 FA 共享面、FLAKE-19 均不相交，可与两条线并行。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1072 | AI-23 核销预览 ✦ 设计：<br>① 新范围 `{ kind: "tradeSettlement", command, fingerprint }`，服务端用同一命令调用只读的 `previewSettlement` 重算；公司或月份不符 400，预览报错沿用预览接口的错误，指纹不符 409 `fingerprint` / `stale`，拒绝时不调用 AI；只解读预览，不为回执设范围；<br>② 上下文只发方向、币种、记账日期、项数、三项合计、至多 10 项分配的金额与折扣标志，外币时加汇率、本位币与已实现汇兑损益净额及方向；金额与预览逐字段相等；不发伙伴、付款与未结项 id、单据号、指纹、凭证计划、科目与维度；<br>③ 入口在结果页签 KPI 之后，懒加载，首屏 ±0，路由 ≤ +512 B，面板 ≤ +610 B，`_interpret-button.js` 首选 ±0（不改 `interpret-button.tsx`），确需改时按 D1073；过期提示由懒加载的面板按 `target.scope.kind` 为 `tradeSettlement` 且错误为 409 `fingerprint` / `stale` 时显示，文案在懒加载的披露文件；其他范围与其他错误仍走 `AiErrorBar`，不改 `AiErrorBar`；<br>④ 不改贸易走查慢测，真实浏览器由独立 QA 走查；慢测步骤列入 S54 候选；<br>⑤ 外币汇兑损益按预览每项的 `realizedEffect` 归一为收益正、损失负，对全部项求净额定方向；核销金额的 `net` / `tax` 是核销金额的构成，不当作折扣拆分；选了不可用的折扣沿用预览的拒绝，不调用 AI | 设计（PO 提议） | TL S53 第三名额要求；AI-21 `tradeInvoice` 先例；D1041 |