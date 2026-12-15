# FLAKY-07：成本过账 GL 核对 HTTP 用例 15 s 超时（D1201 ②，S69 ①）

- 来源：跟踪 issue [#1041](https://github.com/lingshf/ai-native-erp/issues/1041)；[S68 已知缺口 1](S68.md#已知缺口)；[FLAKY-06 任务书“范围外的同类风险”](FLAKY-06-costing-reversal-timeout.md#范围外的同类风险)早已点名本文件。
- 排序：S69 第 1 项（[S69](S69.md)，D1224 ①）。本项沿用 D1201 ②（不加重试、不放宽超时），不新增设计决定。
- 测试可靠性小项：无迁移，不改产品代码，不改 `packages/web/**`。独立 QA 不需要（只改测试）；评审核对断言覆盖不变。
- 基线：main `7d7f2ad`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）。开工与 rebase 时重核，不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FLAKY-07-gl-check-timeout.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用（含 D1223 ②③④ 新增的三条）。本地只用 `npm run test:local` 或 `test:changed`；Demo 窗口内不在本地跑任何 Vitest（规则 16）。

## 来由

**主条目**：main `8fac888`（#1021，只改文档）push 的 Full [49502874830](https://github.com/lingshf/ai-native-erp/actions/runs/49502874830)，unit shard 1，用例 `packages/infra/test/http/costing-posting-gl-check.test.ts:109` “GL-COST-04 activity costing check (AC2) > nets each distinct pool account, first occurrence first” `TestTimeoutError: Test timed out in 15000ms`。之后的 main Full 都为绿。

**逐用例时长**（ms，取自各 run 的 unit shard 1 工件 `vitest-shard-unit-1-<run>-1` 中 `vitest.json` 的 `duration`；PO 在本文 PR 中下载复核，命令与原始输出见 PR 正文）：

| 用例 | 行 | [49502874830](https://github.com/lingshf/ai-native-erp/actions/runs/49502874830) `8fac888`（失败） | [49579842484](https://github.com/lingshf/ai-native-erp/actions/runs/49579842484) `eb77634` | [49595059208](https://github.com/lingshf/ai-native-erp/actions/runs/49595059208) `b7066f1` | [49600103016](https://github.com/lingshf/ai-native-erp/actions/runs/49600103016) `7381f17` | [49618859311](https://github.com/lingshf/ai-native-erp/actions/runs/49618859311) `7d7f2ad` |
| --- | --- | --- | --- | --- | --- | --- |
| AC1 第 1 条 | `:68` | 14,274 | 11,183 | 7,899 | 7,847 | 8,068 |
| AC1 第 2 条 | `:88` | 5,041 | 4,677 | 2,645 | 2,747 | 3,114 |
| **AC2 第 1 条** | `:109` | **15,026（超时）** | 11,805 | 10,116 | 10,498 | 9,013 |
| AC2 第 2 条 | `:133` | 5,274 | 3,679 | 2,197 | 3,531 | 3,212 |
| AC3 | `:143` | 4,574 | 3,900 | 2,621 | 2,654 | 3,032 |
| 合计 | | 44,189 | 35,244 | 25,478 | 27,277 | 26,439 |

- 失败运行中 AC1 第 1 条也到了 14,274 ms，同样差点超时；所以本项处理 AC1、AC2 两组，不只处理超时的那一条。
- 绿运行中 AC2 第 1 条仍为 9.0–11.8 s，距 15 s 只剩 3.2–6.0 s。

**结构**（`7d7f2ad`）：

- `useInventoryLedger`（`test/support/inventory-ledger.ts:142`）给每条用例准备迁移后的账簿副本。
- 手工凭证由 `postManualJournal`（`test/support/costing-gl-check.ts:9`）**直接在 `env.store` 上**保存、预览、确认，不经 HTTP。
- `overApi`（`test/support/fx-worker-api.ts:23–45`）先关闭 `env.store`，开新的 `SqliteExecutor` 与 API，结束后再重建 store。所以手工凭证只能落在两次 API 会话之间，于是每次预览都包在自己的 `overApi` 里：`preview()`（`costing-posting-gl-check.test.ts:59–65`）。
- 各用例的 API 会话数：

  | 用例 | 行 | 预览 | 手工凭证 | `overApi` 次数 |
  | --- | --- | --- | --- | --- |
  | AC1 第 1 条 | `:68–86` | 3 | 2 | 3 |
  | AC1 第 2 条 | `:88–97` | 1 | 2 | 1 |
  | **AC2 第 1 条（超时）** | `:109–131` | 3 | 3 | 3 |
  | AC2 第 2 条 | `:133–137` | 1 | 0 | 1 |
  | AC3 | `:143–180` | 多次 | 0 | **1**（已合并；`:141–142` 的注释记下“每次启动约 1 s，八次启动超过 15 s”） |

- 每次 `overApi` 的开销：`fx-worker-api.ts:48–49` 的注释写“约 1 s”；FLAKY-06 的排查实测为 2.0–2.2 s，主要是新 worker 首个请求加载服务模块图（约 1.3–1.5 s）（[FLAKY-06 实施与验收状态](FLAKY-06-costing-reversal-timeout.md#实施与验收状态1002-已合并)）。
- 同文件已有不开 worker 的 `overServices`（`fx-worker-api.ts:52–67`），按注释“跳过 worker 的启动与关闭”，在进程内服务上跑同一套 HTTP 路由；`bank-statements.test.ts:25`、`accruals.test.ts:32–33` 等在用。

**假设**（未证实，由排查证实或否定）：AC1 第 1 条与 AC2 第 1 条的主要开销是各自 3 次 `overApi` 启停，再加运行机整体偏慢；与 FLAKY-06 同类。

**次要观察（登记，不修）**：同一 SHA 手动触发的 Full [49502934553](https://github.com/lingshf/ai-native-erp/actions/runs/49502934553)，browser shard 3，`packages/infra/test/http/ai-command-gui.slow.test.ts:70` “off, en, green, 390 px: the hint, the guide and long page names fit the bar (NAV-01e e7)” 失败：`TimeoutError: locator.waitFor: Timeout 10000ms exceeded`，等待的是对话框里的 “AI is not set up: type a page name here to jump to it.” 可见（`:76` `aiCommandLabels.en.offJump`；`test/support/business-events-gui.ts:208–209` 的 `visible`）。失败点是可见性等待，不是几何断言（日志：`gh run view 49502934553 --log-failed`）。

## 排查（PR 正文必须给出）

1. **阶段耗时**：在本地对 `:109` 与 `:68` 打点（临时代码，不入库），分别给出：模板复制、每次 `overApi` 的启动 / 预览请求 / 关闭、每笔手工凭证。说明主要开销在哪几段。
2. **CI 逐用例时长**：从 exact-head Full 与开工时 main 最新 3 次 Full 读出本文件各用例的时长，列表（同 FLAKY-06 的表）。不假定本文件固定在 unit shard 1：分片随权重变化，本项与 FAMA-59、UI-18 也可能同时改权重。逐个下载各 unit 分片工件，在 `vitest.json` 的 `testResults[*].name` 中按本文件路径定位，表中写明实际的分片号、attempt 与工件名。若已拆分用例，列出全部新用例，并注明每条对应原 5 条中的哪一条（`:68`、`:88`、`:109`、`:133`、`:143`）；不要求改后工件里仍只有 5 条。
3. **结论**：假设成立与否；不成立时写出新的原因证据，再选改动。
4. **e7 观察**：只读诊断，不改代码。查 49502934553 browser shard 3 的工件（若已过期，写明）：失败时页面状态、该用例在之后各次 main Full 的结果与时长。结论写“与主条目同源 / 不同源 / 无法判定”及依据，不另做修复。

## 改动（开发按排查结果选择，PR 正文说明理由）

只允许改测试代码。可选手段（可组合）：

- **A. 每条用例只开一次 `overApi`**（FLAKY-06 的做法）：把 AC1、AC2 中“凭证 → 预览”的交替放进一次 `overApi`，手工凭证改走现有 HTTP 端点：保存草稿 `POST /api/v1/journals/drafts`、预览 `POST /api/v1/journals/preview`、确认 `POST /api/v1/journals/confirm`（`packages/infra/src/http/journals.ts:59–97`）。草稿的日期、科目、金额与借贷方向与 `postManualJournal` 原样一致。
  - 现成的 HTTP 写法见 `test/support/textbook-http.ts:164` `postDraft`，但它的 `Call` 类型（`:17`）与 `fx-worker-api.ts:12` 的不同，不能直接传入。
- **B. 改用 `overServices`**：在进程内的成本过账服务上跑同一条 HTTP 预览路由，不开 worker；手工凭证仍可用 `postManualJournal` 直接写 `env.store`，不必改走 HTTP。前提：`fx-worker-api.ts:49–50` 的注释要求“wiring 测试保留 `overApi`”，所以 **AC3（`:143–180`）保持 `overApi` 不变**，作为本文件对 worker 接线的覆盖；可行性（`createApi` 只给成本过账服务时，该路由所需的其他服务是否齐全）由开发在排查中确认；PR 正文说明 AC1、AC2 改用进程内服务后，被测的 GL 核对逻辑与 HTTP 契约没有变（同一路由、同一 schema、同一服务类）。
- **C. 拆分用例**：A 或 B 之后最重的一条仍超过 AC3 的上限时，按断言组拆成两条（每条自备前置状态，不共享状态、不依赖执行顺序），留在原 `describe` 内。

**预先批准的共享 support 改动**：只允许在 `test/support/costing-gl-check.ts` **新增**一个导出（例如 A 用的 `postManualJournalOver(call, company, day, entry)`，或 B 用的进程内服务构造函数）。`postManualJournal`、`countingCostingService` 的签名与行为都不变（`git grep -l "postManualJournal\|countingCostingService" -- packages` 在 `7d7f2ad` 上另有 6 个使用者：`application/costing-posting-gl-check-reads.test.ts`、`application/costing-posting-job-gl-check-reads.test.ts`、`scenarios/ma7-…`、`ma8-…`、`ma15-…` 与 `support/costing-job-gl-check.ts`）。也可以写在本测试文件里，PR 正文说明选择。

不论选哪种：

- 不加重试，不改 `testTimeout` / `hookTimeout`（`vitest.config.ts:109–116`），不给单条用例传期限参数（D1201 ②）。
- 原用例的每个 `expect` 都保留，比较的值不变（见 AC1）。
- 除上面一个新增导出外，不改共享 support（`fx-worker-api.ts`、`inventory-ledger.ts`、`costing-posting-ledger.ts` 等）。确需改动时先停下报 PO 与 TL。
- 不改产品代码与 `vitest.config.ts`。优先不新建测试文件；确需新建时在 `scripts/test-shard-weights.json` 登记权重，按规则 37 设计 ≤ 10 s。
- 只改权重不算修复（本文件已单独计重 18000，`scripts/test-shard-weights.json:631`）。
- 文件头注释追加一行：`// FLAKY-07 (D1201 ②): the pool-account case timed out at 15 s on main 8fac888; <实际手段>.`

## 验收

| 编号 | 验收标准 | 证据 |
| --- | --- | --- |
| AC1 | 原 5 条用例的每个 `expect` 仍在，比较的值与顺序语义不变；AC3（`:143–180`）仍用 `overApi` 且不变 | PR 正文“原断言 → 新位置 `path:line`”对照表；diff |
| AC2 | 若拆分，每条都能单独运行通过（`npm run test:local -- <file> -t "<用例名>"`，Demo 窗口外） | PR 正文贴原始输出 |
| AC3 | 本文件最重的单条用例在 exact-head Full 中实际含本文件的 unit 分片（按排查 2 定位）的 `vitest.json` 中 ≤ 9,000 ms，设计目标 ≤ 7,500 ms（依据同 FLAKY-06：慢运行约 1.6 倍，9,000 × 1.6 ≈ 14.4 s < 15 s）；同时报本文件总时长 | 工件名与数值；本地改前改后各跑 3 次 `npm run test:local -- <file> --reporter=verbose` 的原始输出与机器说明 |
| AC4 | 排查 1–4 齐全 | PR 正文 |
| AC5 | diff 只含本测试文件、`costing-gl-check.ts` 的一个新增导出（若放在 support 中）以及确需的新测试文件与权重键；无迁移；不改产品代码；首屏与全部 chunk ±0 | `git diff --stat`；不改 `packages/web/**`，Bundle 不需另测 |
| AC6 | 请求评审时 exact head 的 CI（含 preflight）与 Full 都已通过（D1223 ④） | 运行链接 |

- 写操作的异步事件行、派生文本上界、金额单位（D1201 ④）：不适用，只改测试。
- 跨页面状态变化的受影响读取（D1223 ③）：不适用，不改命令或读取。
- **关闭**：合并后 main push Full 的 unit 分片连续 30 次本文件无超时，TL 在 Sprint 评审时关闭 FLAKY-07 与 #1041（口径同 FLAKY-06）。期间复发即重开，先附逐用例时长再判断。e7 在同一窗口内观察 browser shard 3：再失败一次即另立 FLAKY-08，不并入本项。

## 范围外的同类风险

- `packages/infra/test/http/costing-posting-job-gl-check.test.ts`（权重 32432，`scripts/test-shard-weights.json:661`）有同样的“每次预览一个 `overApi`”写法（`:28–34`）。本项不改它；开发在 PR 正文附上它在 exact-head Full 的逐用例时长，供 PO 判断是否需要后续项。
- `costing-posting-process-reversal.test.ts` 的三会话结构仍按 S66 观察项处理。

## 可读性

- **热点文件**（路线图 §5 ③，base 行数 > 800）：无。涉及的文件：`costing-posting-gl-check.test.ts` 181 行，`costing-gl-check.ts` 82 行，都不是热点。
- **结构**：凭证与预览交替的流程在 AC1、AC2 的 3 条用例里出现，按 ④ 抽一个具名函数（如 `previewAfter(call, journals, request)`）或在用例内保持顺序直写，二选一并说明；不要每条用例各写一遍会话与凭证步骤。新增的 HTTP 凭证函数 ≤ 40 行。
- **注释**：只解释为什么减少 worker 启动（沿用 `:141–142` 的写法），不留打点代码。
- PR 正文“可读性”一节按路线图 §5 ①–⑥ 逐条写。

## 冲突域

- **专属**：`packages/infra/test/http/costing-posting-gl-check.test.ts`；`test/support/costing-gl-check.ts` 只新增一个导出。
- **只读**：`ai-command-gui.slow.test.ts`、`business-events-gui.ts`（e7 只诊断）。
- 与 S69 的 FAMA-59（教材共享面、解读登记、新页面）和 UI-18（`packages/web/src` 下“资产”子组 8 个页面的文件及其测试）**不相交**，可同时派发。
- 与 v0.44.0 发布不相交：不碰 `docs/demo/**`、`docs/release/**`、端口 4173/4392/4393。

## 决定

本项不新增决定。依据：D1201 ②（不加重试、不放宽超时）；D1205 ⑥（合并 ≠ 关闭，30 次观察）；D1223 ②④；D1224 ①。
