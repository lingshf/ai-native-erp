# FLAKE-10：`fx-entry-settlement` b5 偶发“找不到 INV-EUR”（`isolate: false` 跨文件状态）

- Sprint：下个 Sprint 候选（S39 计划的[下个 Sprint 候选](S39.md#下个-sprint-候选)）。类型：测试基础设施 / 偶发失败。优先级：P2。建议分支：`flake-10-fx-settlement-leak`。
- **负责人**：
  - **调查与修复**：Software Developer（web 测试），由 TL 派发。
  - **独立复核**：QA Engineer，在 PR 的 head 上复跑复现命令与验收 6。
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
  - 结论：未结项读取**拿到了失败响应**，而不是渲染慢、等待超时。测试的 `fetch` 桩对它认识的路径都返回成功，对未知路径返回 `404`。所以失败来自以下之一：请求没有打到本文件的桩（桩被替换、提前撤销，或请求打到了其他文件留下的模块实例），或请求路径、参数与桩不符。
- **同批完成的 web 文件**（完成顺序，不等于每个 worker 内的执行顺序）：
  `budget`、`capital-budgeting`、`ai-drafted`、`ledger-filter`、`fx-revaluations`、`ledger-reports`、`company-empty-param`、`trade-invoice-detail`、`accounts`、`cvp`、`period-close`、`fx-entry-advance`、`trade-invoices`、`overview-shared-ui`、`trade-orders`、`business-events`，然后是 `fx-entry-settlement`。
  - 其中 `capital-budgeting.test.tsx` 是 FAMA-13 新增的，分片组成刚变过。
  - `overview-shared-ui.test.tsx` 在每个用例中调用 `vi.resetModules()` 和 `vi.doMock(...)`。
- **与 #654 的区别**：[#654](https://github.com/lingshf/ai-native-erp/pull/654) 查明的是 `ai-handoff.ts` 模块级待接收交接的泄漏。现在 `packages/web/test/setup.ts` 在每个用例开始前清空全部六类页面（含 `tradeSettlements`）的交接，所以本例**不是同一泄漏**。但同属 `isolate: false`（`vitest.config.ts:107`）下的跨文件状态问题，是怀疑方向，**未证明**。

## 要做的事

1. **复现**：
   - 在 `18f73dd` 上按 CI 的分片 2 组成运行：`npm run test:ci -- '--project=!infra-browser' --shard=2/6`。依次用默认顺序、`TEST_FILE_ORDER=reverse`，以及至少 3 个 `shuffle:<seed>`。
   - 能复现后，二分出**最小前置文件集合**：前置文件 + `fx-entry-settlement.test.tsx`，在单 worker 内按顺序运行。
   - 每次运行记下命令与汇总行原文（FLAKE-09 的格式）。
2. **若 30 次内无法复现**：
   - 参照 #654 加一个只在失败时输出的诊断探针，记录以下信息：
     - 未结项请求的 URL 与响应状态；
     - 当前 `fetch` 是否为本文件的桩；
     - 在途请求；
     - 可疑模块实例的标识。
   - 探针只进测试代码，保留到下次复现。PR 中写明原因仍是**推断**，并说明下次复现时要看哪些字段。
3. **定位**：指出留下状态的文件、具体状态，以及状态在哪一步影响本文件。候选方向（只是假设）：
   - 前一文件卸载后仍在途的请求，落到本文件的 `fetch` 桩之前或之后；
   - `vi.resetModules()` 后 App 与测试导入的模块不是同一实例（缓存、查询客户端、业务日期等模块级状态）；
   - 模块级缓存跨文件保留了上一个公司或伙伴的结果。
4. **修复源头**：
   - 在泄漏的模块或文件中清理（卸载时中止请求、在 `setup.ts` 中重置模块级状态等）。
   - **不得**：放宽断言、加大超时或重试，或改 b5 的断言内容；也不得为 web 项目打开 `isolate: true`（性能代价需 TL 另批）。
5. **排查同类**：列出 `packages/web/src` 中所有模块级可变状态（顶层 `let`、模块级 `Map` 或缓存、单例）。每一项要么已在 `setup.ts` 中重置，要么写明为什么跨文件保留无害。在 PR 中用一张表列出。

## 验收标准

| # | 标准 |
| --- | --- |
| 1 | PR 写明复现命令与结果原文：失败组和最小前置集合；若无法复现，写明运行次数、seed 和探针设计。复现与否两种情况都必须有原文证据，不能只写“本地未复现” |
| 2 | 原因写明是**已证明**（附探针或二分证据）还是**推断**，并指出留下状态的文件与状态 |
| 3 | 修复在源头。`fx-entry-settlement.test.tsx` 的 b5 断言不变；没有放宽断言，没有加超时或重试；web 项目仍是 `isolate: false` |
| 4 | 回归保护：一个聚焦用例或固定顺序的组合，**修复前失败、修复后通过**；PR 中贴出 base 与 head 的结果原文。仅在无法复现时，用探针代替 |
| 5 | 同类排查表：`packages/web/src` 中的模块级可变状态逐项给出“已重置”或“无害”及理由 |
| 6 | 稳定性：修复后，复现命令（或最小前置集合）连续 20 次全绿；分片 2 组成在 3 个 shuffle seed 下全绿。QA 在 PR head 上独立复跑其中至少 5 次。合并后 main 的 Full **首跑**为绿（不计重跑） |
| 7 | `scripts/test-shard-weights.json`：只有新增测试文件时才加键（`node scripts/ci.ts weights-check` 通过）；不改其他文件的权重 |

## 冲突域

- `packages/web/test/setup.ts`：与同期任何改 `setup.ts` 的任务串行，后合并者 rebase。
- `packages/web/test/fx-entry-settlement.test.tsx`：只在需要清理时改，不改断言。
- 查明的泄漏文件或模块：只做清理或中止。
- 如新增文件：`scripts/test-shard-weights.json`，只追加。
- 不与任何迁移任务冲突。
