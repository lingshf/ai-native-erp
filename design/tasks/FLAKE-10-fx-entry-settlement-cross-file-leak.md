# FLAKE-10：`fx-entry-settlement` b5 偶发“找不到 INV-EUR”（`isolate: false` 跨文件状态）

- Sprint：下个 Sprint 候选（S39 计划的[下个 Sprint 候选](S39.md#下个-sprint-候选)）。类型：测试基础设施 / 偶发失败。优先级：P2。建议分支：`flake-10-fx-settlement-leak`。
- **负责人**：
  - **调查与修复**：Software Developer（web 测试），由 TL 派发。
  - **独立复核**：QA Engineer，在 PR 的 head 上复跑复现命令与验收 B2、B5。
  - **评审**：Code Reviewer。
- 迁移：**不加**。浏览器时段：**不需要**（jsdom 单元测试）。数据：只用测试夹具中的虚构数据。
- **工具输入边界**：不适用（不涉及 AI 工具或请求 schema）。
- **预期打包增长**：0。若修法需要改 `packages/web/src`，受影响路由 ≤ +40 B，首屏 ±0，共享块 ±0，超出停下报 TL。

## 现象（证据）

- main `18f73dd`，Full [47457456274](https://github.com/lingshf/ai-native-erp/actions/runs/47457456274)。
- **首跑失败**：`full (unit shard 2)` attempt 1，job `145474412739`。`test/fx-entry-settlement.test.tsx > b5: USD lists only USD open items, asks before clearing them and pins the previewed rate` 在 `:148` `await screen.findByText("INV-EUR")` 报 `Unable to find an element with the text: INV-EUR`。汇总为 `Test Files  1 failed | 55 passed (56)`，`Tests  1 failed | 471 passed (472)`。
- **重跑通过**：attempt 2 的分片 2 为绿，整个 run 结论 success。
- **产物**：两次尝试的 `vitest-shard-unit-2-47457456274-1` 与 `-2` 都在，可对照。
- **失败时的 DOM（从日志摘录）**：
  - 付款与收款页已渲染，但伙伴代码为空，币种选中 EUR，未结项表 `<tbody />` 为空；
  - 页面上有 `role="alert"`，文字为“请求失败。请检查连接和目标库配置后重试。”。
  - 这条是页面的**通用失败提示**，不能据此断定是未结项读取的 HTTP 失败，也不能据此排除交接或其他前置状态的影响。它只说明页面某次读取走了失败分支；是哪次读取、为什么失败，都待证。
- **待证假设**（均未证明，调查时逐条证实或排除）：
  - H1：未结项读取得到失败响应——请求没打到本文件的 `fetch` 桩（桩被替换或提前撤销），或打到了别的文件留下的模块实例，或路径、参数与桩不符（桩对未知路径返回 `404`）；
  - H2：失败的是另一次读取（公司、币种、业务日期等），未结项读取根本没有发出；
  - H3：残留的前置状态（交接、草稿、会话存储、模块级缓存等）改变了页面初始状态或请求参数。#654 之后 `setup.ts` 每个用例前清空六类交接，但这只排除“交接未取走”这一种形式，不排除交接相关的其他残留；
  - H4：分片组成变化使某个前置文件首次与本文件同 worker。
- **同批完成的 web 文件**（完成顺序，不等于每个 worker 内的执行顺序）：
  `budget`、`capital-budgeting`、`ai-drafted`、`ledger-filter`、`fx-revaluations`、`ledger-reports`、`company-empty-param`、`trade-invoice-detail`、`accounts`、`cvp`、`period-close`、`fx-entry-advance`、`trade-invoices`、`overview-shared-ui`、`trade-orders`、`business-events`，然后是 `fx-entry-settlement`。
  - 其中 `capital-budgeting.test.tsx` 是 FAMA-13 新增的，分片组成刚变过。
  - `overview-shared-ui.test.tsx` 在每个用例中调用 `vi.resetModules()` 和 `vi.doMock(...)`。
- **与 #654 的关系**：[#654](https://github.com/lingshf/ai-native-erp/pull/654) 查明的是 `ai-handoff.ts` 模块级待接收交接的泄漏，修法是在 `packages/web/test/setup.ts` 每个用例前清空六类页面（含 `tradeSettlements`）的交接。本例是否与它同源**待证**（见 H3）；两者同属 `isolate: false`（`vitest.config.ts:107`）下的跨文件状态怀疑方向。

## 要做的事

分两个交付阶段。阶段 A 可以单独合并，但**不关闭**本任务；只有阶段 B 满足关闭门槛才关闭。

### 阶段 A：复现或诊断

1. **复现**：
   - 在 `18f73dd` 上按 CI 的分片 2 组成运行：`npm run test:ci -- '--project=!infra-browser' --shard=2/6`。依次用默认顺序、`TEST_FILE_ORDER=reverse`，以及至少 3 个 `shuffle:<seed>`。
   - 能复现后，二分出**最小前置文件集合**：前置文件 + `fx-entry-settlement.test.tsx`，在单 worker 内按顺序运行。
   - 每次运行记下命令与汇总行原文（FLAKE-09 的格式）。
2. **30 次内无法复现**：参照 #654 加一个只在失败时输出的诊断探针（只进测试代码），用来在下次出现时区分 H1–H4。探针至少记录：
   - b5 期间页面发出的**每一次**请求的 URL、响应状态，以及是否由本文件的 `fetch` 桩应答；
   - 首屏时的交接、`sessionStorage`、草稿等前置状态；
   - 在途请求，以及可疑模块实例的标识。
   - 探针 PR 写明“未复现、原因未知”，并说明下次出现时看哪些字段。**探针或连续绿跑都不能替代阶段 B 的“修复前红、修复后绿”。**

### 阶段 B：根因修复（关闭本任务）

3. **定位**：用复现或探针证据，指出是哪次读取失败、留下状态的文件、具体状态，以及状态在哪一步影响本文件；H1–H4 逐条写“证实 / 排除 / 无证据”。
4. **修复源头**：
   - 在泄漏的模块或文件中清理（卸载时中止请求、在 `setup.ts` 中重置模块级状态等）。
   - **不得**：放宽断言、加大超时或重试，或改 b5 的断言内容；也不得为 web 项目打开 `isolate: true`（性能代价需 TL 另批）。
5. **排查同类**：列出 `packages/web/src` 中所有模块级可变状态（顶层 `let`、模块级 `Map` 或缓存、单例）。每一项要么已在 `setup.ts` 中重置，要么写明为什么跨文件保留无害。在 PR 中用一张表列出。

## 验收标准

**阶段 A（诊断交付，不关闭本任务）**

| # | 标准 |
| --- | --- |
| A1 | PR 写明复现命令与结果原文：复现时给失败组与最小前置集合；未复现时给运行次数、seed 原文 |
| A2 | 未复现时：探针覆盖上面第 2 步列出的字段，不改任何断言；PR 标明“诊断交付，FLAKE-10 仍打开”。独立 QA 用受控的一红一绿验证探针：受控红（人为让一次读取失败）时探针有输出，受控绿时静默；输出要能区分 HTTP 状态码、无响应与响应解析错误 |

**阶段 B（根因修复，关闭门槛：B1–B6 全部满足）**

| # | 标准 |
| --- | --- |
| B1 | 原因写明是**已证明**（附复现或探针证据），H1–H4 逐条结论；指出失败的读取、留下状态的文件与状态 |
| B2 | **修复前红、修复后绿**：一个聚焦用例或固定顺序的组合，在 base 上失败、在 head 上通过，PR 贴两边结果原文。这一条不能用探针、连续绿跑或“未复现”代替 |
| B3 | 修复在源头。`fx-entry-settlement.test.tsx` 的 b5 断言不变；没有放宽断言，没有加超时或重试，现有测试不删除、不削弱、不跳过（D11）；web 项目仍是 `isolate: false` |
| B4 | 同类排查表：`packages/web/src` 中的模块级可变状态逐项给出“已重置”或“无害”及理由 |
| B5 | 稳定性佐证（不替代 B2、B6）：修复后 B2 的最小复现组合连续 20 次全绿；完整分片 2 在 3 个 shuffle seed 下各跑 1 次全绿；QA 在 PR head 上独立复跑最小组合至少 5 次 |
| B6 | **关闭条件**：合并后 main 的 Full **首跑**为绿（不计重跑）；若首跑因本用例失败，任务重新打开 |
| B7 | `scripts/test-shard-weights.json`：只有新增测试文件时才加键（`node scripts/ci.ts weights-check` 通过）；不改其他文件的权重 |

## 冲突域

- `packages/web/test/setup.ts`：与同期任何改 `setup.ts` 的任务串行，后合并者 rebase。
- `packages/web/test/fx-entry-settlement.test.tsx`：只在需要清理时改，不改断言。
- 查明的泄漏文件或模块：只做清理或中止。
- 如新增文件：`scripts/test-shard-weights.json`，只追加。
- 不与任何迁移任务冲突。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D920 | FLAKE-10 根因与修法：① 已证明：`company-empty-param.test.tsx` 的 `/trade-settlements` 对照用例以 CNY 公司 DEFAULT 打开付款页，页面把草稿写入 `sessionStorage["erp.tradeSettlements.v1.DEFAULT"]`（币种 CNY），该文件不清会话存储；`setup.ts` 只清 `localStorage`，同 worker 后跑的 `fx-entry-settlement.test.tsx` 读到这份草稿，草稿保留自身币种（FX-08b），页面按 CNY 读币种精度（桩无 CNY，`404`，显示带[重试]的 `CurrencyScaleFailure`）并按 CNY 读未结项（空表），于是找不到 INV-EUR；② 修法在源头：`packages/web/test/setup.ts` 每个用例前与 `localStorage` 一并清空 `sessionStorage`，任何文件留下的页面草稿都到不了后续文件；不改断言、不加超时或重试、web 仍 `isolate: false`（D11）；③ 证据：两文件单 worker（`--no-file-parallelism`）base 红、head 绿，反序为绿；修复后该组合连续 20 次绿，完整分片 2 三个 shuffle seed 各 1 次绿 | 实现决定（开发者定，待评审） | 本页；D11、D825；[#654](https://github.com/lingshf/ai-native-erp/pull/654) |
