# FLAKY-06：成本结转冲销 HTTP 用例 15 s 超时（D1201 ②，S66 排查）

- 来源：观察项 FLAKY-06（[S65 已知缺口第 1 条](S65.md#已知缺口)，D1201 ②）复发，跟踪 issue [#1001](https://github.com/lingshf/ai-native-erp/issues/1001)。
  - 首次：Full [49378434414](https://github.com/lingshf/ai-native-erp/actions/runs/49378434414)（main 上手动触发，实际运行 SHA `c0b3873`；TL 登记时关联 #999 head `740b99d`），unit shard 1，15,026 ms 超时。
  - 复发：main `6a5d1e5`（#1000，只改文档）push 的 Full [49383243576](https://github.com/lingshf/ai-native-erp/actions/runs/49383243576) 第 1 次尝试，unit shard 1（job 151987287328），同一用例 `TestTimeoutError: Test timed out in 15000ms`，15,035 ms；该片 164 个文件 1 个失败，1612 条用例 1 条失败。
  - 按 D1201 ② 的约定：同一用例复发即开 issue、当 Sprint 排查；不加重试、不放宽超时。
- 处置：S66 计划 D1205 排为第 1 项，开发会话 fedb845a。本项沿用 D1201 ②，不新增设计决定。测试可靠性小项：无迁移、不改产品代码。
- **状态（截至 main `3b1deb0`，D1205 ⑥）**：修复已由 [#1002](https://github.com/lingshf/ai-native-erp/pull/1002) 合并（head `5a35cff`，合并提交 `3b1deb0`），先于本任务书合并；实际做法与逐条验收见下文“[实施与验收状态](#实施与验收状态1002-已合并)”。**30 次观察尚未开始计满**，FLAKY-06 与 [#1001](https://github.com/lingshf/ai-native-erp/issues/1001) 仍开着。下文“排查 / 改动 / 验收”是派发时的规格，原文保留作对照。
- 基线：main `6a5d1e5`。开工时若行号已变，以新 main 为准，并在 PR 正文写明（规则 18）。

## 来由

用例：`packages/infra/test/http/costing-posting-activity-reversal.test.ts:33` “GL-COST-03 reversal (AC5) > reverses once with pool lines; both receipts replay after close and retirement”。同文件另有两条用例（`:92` 手工更正被拒、`:116` 51 条运行分页）。

这条用例在一个 `it` 里做完整条链：

1. 第 1 次 `overApi`：预览并过账作业基础成本（activity costing）运行；
2. 第 2 次 `overApi`：预览冲销、冲销、核对冲销凭证、再冲销得 409；
3. 读凭证链，关闭 2026-11 与 2026-12 两期，停用科目 5101，记计数；
4. 第 3 次 `overApi`：过账与冲销两张回执原样重放；
5. 再比计数。

每次 `overApi` 都先关闭 `env.store`，新建 `SqliteExecutor`（2 个读线程）与 API，结束后关闭二者并重建 store（`packages/infra/test/support/fx-worker-api.ts`）。`useInventoryLedger` 在每条用例前复制模板库。期限为全局 `testTimeout` 15,000 ms（`vitest.config.ts:109`）。

**PO 从 Full 上传的 `vitest.json` 读出的逐用例时长（ms）**（artifact `vitest-shard-unit-1-<run>-1`；同片对照取 `costing-posting-gl-check.test.ts` 最重一条）：

| Full run | SHA | 结论 | 本用例 `:33` | `:92` | `:116` | 本文件 | 同片 gl-check 最重一条 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [49331264675](https://github.com/lingshf/ai-native-erp/actions/runs/49331264675) | `4e2608a` | 通过 | 12,347 | 237 | 5,781 | 18,365 | 8,870 |
| [49369140034](https://github.com/lingshf/ai-native-erp/actions/runs/49369140034) | `9ca5766` | 通过 | 11,054 | 252 | 6,279 | 17,586 | 8,213 |
| [49370040275](https://github.com/lingshf/ai-native-erp/actions/runs/49370040275) | `02bc93f` | 通过 | 9,134 | 313 | 5,363 | 14,810 | 7,573 |
| [49377438942](https://github.com/lingshf/ai-native-erp/actions/runs/49377438942) | `c0b3873` | 通过 | 10,563 | 180 | 5,128 | 15,871 | 8,741 |
| [49378434414](https://github.com/lingshf/ai-native-erp/actions/runs/49378434414) | `c0b3873` | **失败** | **15,026** | 191 | 9,027 | 24,246 | 13,791 |
| [49379156056](https://github.com/lingshf/ai-native-erp/actions/runs/49379156056) | `4891a4c` | 通过 | 10,980 | 130 | 4,815 | 15,927 | 8,922 |
| [49383243576](https://github.com/lingshf/ai-native-erp/actions/runs/49383243576) | `6a5d1e5` | **失败** | **15,035** | 142 | 8,195 | 23,372 | 12,301 |

读法（事实）：

- 通过的 5 次中，这条用例 9.1–12.3 s，已用掉 15 s 期限的 61–82%，在这几次中都是 unit shard 1 最重的单条用例。
- 两次失败时，同片其他重用例也一起变慢：同文件 `:116` 为 8.2–9.0 s（通过时 4.8–6.3 s），gl-check 最重一条为 12.3–13.8 s（通过时 7.6–8.9 s），约 1.4–1.6 倍。

假设（未证实，由排查证实或否定）：失败的直接原因是运行机整体偏慢，而这条用例本身余量最小，最先撞到 15 s。三次 `overApi` 的启停可能是主要开销。gl-check 在慢运行中也到了 13.8 s，是同类风险（见下文“范围外的同类风险”）。

## 排查（PR 正文必须给出）

1. **阶段耗时**：在本地对 `:33` 打点（临时代码，不入库），分别给出：模板复制、3 次 `overApi` 各自的启动 / 请求 / 关闭、`journalChain`、两次 `closePeriod`、`changeAccount`、两次 `counts`。说明主要开销在哪几段。
2. **CI 逐用例时长**：上表补上 exact-head Full 与开工时 main 最新几次 Full 的 unit shard 1 逐用例时长（来源同上）。
3. **结论**：假设成立与否；不成立时写出新的原因证据，再选改动。

## 改动（开发按排查结果选择，PR 正文说明理由）

只允许改测试代码。可选手段：

- **A. 减少 API 启停**：在不改变覆盖的前提下，把不需要隔开的步骤放进同一次 `overApi`。凭证链、关账、停用科目与计数这几步必须发生在“回执重放”之前且不在 API 打开期间改库的，保持在两次 `overApi` 之间。如果某一步改成走 HTTP，须是现有端点，并写明它与原直接调用等价。
- **B. 在关账 / 停用边界拆成两条用例**：前一条“冲销一次、带资源库行”（第 1、2 步与凭证链断言），后一条“关账与停用后两张回执原样重放”（第 3–5 步）。后一条须自备前置状态，例如本文件内一个具名的准备函数先过账、冲销，再关账与停用。不得在两条 `it` 之间共享状态或依赖执行顺序。两条都留在本文件 `describe("GL-COST-03 reversal (AC5)")` 内，用例名分别写清各自断言。
- **C. A 与 B 组合**。

不论选哪种：

- 不加重试，不改 `testTimeout`、`hookTimeout`，也不给单条用例传期限参数（D1201 ②）。
- 原用例的每个断言都保留，断言的值不变（见 AC1）。
- 不改共享 support 文件（`fx-worker-api.ts`、`inventory-ledger.ts`、`costing-posting-ledger.ts`、`costing-posting-activity.ts`），这些文件被别的测试共用。确需改动时，先停下报 PO 与 TL。
- 不改产品代码，不改 `vitest.config.ts`。
- 优先不新建测试文件。确需新建时，在 `scripts/test-shard-weights.json` 登记权重（`node scripts/ci.ts weights-check`），按规则 37 设计 ≤ 10 s；同时重新给本文件估权重。
- 只改权重而不减用例耗时不算修复：本文件已单独计重 19326，换片不会改变单条用例的余量。
- 文件头注释追加一行：`// FLAKY-06 (D1201 ②): the reversal case timed out at 15 s twice in CI (c0b3873, 6a5d1e5); <实际手段>.`

## 验收

| 编号 | 验收标准 | 证据 |
| --- | --- | --- |
| AC1 | 原 `:33` 的每个 `expect` 仍在，比较的值与顺序语义不变：冲销预览的 schema、状态与四行角色，冲销 201 与回执，ABCCOST 凭证、重复冲销 409、凭证链一行 `reverse`、两期关闭与 5101 停用后的两次 200 重放与回执相等、前后计数相等。`:92`、`:116` 不变 | PR 正文“原断言 → 新位置 `path:line`”对照表；diff |
| AC2 | 拆分后（若选 B）每条用例都能单独运行通过：`npx vitest run <file> -t "<用例名>"` 逐条跑 | PR 正文贴每条单独运行的原始输出 |
| AC3 | 本文件中最重的单条用例：在 exact-head Full 的 unit 分片 `vitest.json` 中 ≤ 9,000 ms，设计目标 ≤ 7,500 ms。理由：观察到慢运行约 1.6 倍，9,000 ms × 1.6 ≈ 14.4 s，仍低于 15 s | exact-head Full 的逐用例时长（artifact 名与数值）；本地改前改后对比（同一机器，各跑 3 次，贴 `--reporter=verbose` 原始输出与机器说明） |
| AC4 | 排查三项（阶段耗时、CI 逐用例时长、结论）齐全 | PR 正文 |
| AC5 | 只改本测试文件（以及确需的新测试文件与权重键）；无迁移；不改产品代码与共享 support；首屏与全部 chunk ±0 | `git diff --stat`；不改 `packages/web/**`，Bundle 不需另测 |
| AC6 | exact-head Full 通过 | PR 的 Full 运行 |

- 写操作的异步事件行、派生文本上界、金额单位（D1201 ④）：不适用，本项只改测试，不改页面、写入字段或金额上限。
- 独立 QA 不需要（只改测试）；评审核对 AC1 覆盖不变。合并 head 须有评审结论（D1201 ③ 的 QA 部分不适用，写明）。
- **关闭**：合并后 main push Full 的 unit 分片连续 30 次本文件无超时，由 TL 在 Sprint 评审时关闭 FLAKY-06 与 [#1001](https://github.com/lingshf/ai-native-erp/issues/1001)（口径同 [FLAKY-04](FLAKY-04-fa-walkthrough-split.md)）。期间再出现超时，先附逐用例时长再判断，不加重试、不放宽超时。

## 实施与验收状态（#1002 已合并）

[#1002](https://github.com/lingshf/ai-native-erp/pull/1002) 由 fedb845a 实施，评审与 QA 均在 exact head `5a35cff` 上通过（[评审 APPROVED](https://github.com/lingshf/ai-native-erp/pull/1002#pullrequestreview-6343195998)、[QA PASS](https://github.com/lingshf/ai-native-erp/pull/1002#pullrequestreview-6343196241)），TL 合并为 `3b1deb0`。合并时本任务书还在评审中，开发按 TL 派工与 D1201 ② 执行。

**实际做法（选项 A 的变体）**：整条用例在**一次** `overApi` 里完成：过账、冲销、重复冲销 409，然后经公开 HTTP 路由关闭 2026-11、2026-12 两期并停用 5101，再在同一会话里做两次回执重放；凭证链检查放在会话结束后。原来两次关账与停用是在两次 `overApi` 之间直接改库，现在改走现有端点（期间关闭预览 / 关闭、科目 GET / PUT）。排查结论（PR 正文）：每次 `overApi` 约 2.0–2.2 s，主要是新 worker 首个请求加载服务模块图（约 1.3–1.5 s）；23 次关账合计约 0.34 s，不是瓶颈。

**原 `:33` 的断言**：原用例只消费两次预览指纹（不单独断言），显式断言 201 的只有冲销一处，过账一次只取回执。#1002 保留了冲销预览 schema / 状态 / 四行角色、冲销 201 与回执、ABCCOST 凭证、409 `already_reversed`、凭证链一行 `reverse`、两次 200 重放与回执相等、前后计数相等；评审在 exact head 上核对覆盖不变。

| 编号 | 状态 | 证据与说明 |
| --- | --- | --- |
| AC1 | 满足 | 评审结论（exact head `5a35cff`）；PR 正文列出保留的断言，没有给“原断言 → 新位置 `path:line`”对照表 |
| AC2 | 不适用 | 没有拆成两条用例（未选 B） |
| AC3 | CI 部分满足；本地部分未满足 | Full [49444813881](https://github.com/lingshf/ai-native-erp/actions/runs/49444813881)（workflow_dispatch；unit shard 1 检出 `5a35cff`）`vitest.json`：`:33` 3,597 ms、`:92` 52 ms、`:116` 5,278 ms，最重一条 5,278 ms ≤ 7,500 ms 设计目标；本文件 9,227 ms（Full 控制台报告值；同一工件 `vitest.json` 的 `endTime − startTime` 为 8,927 ms），逐用例数值取自工件。本地只有单次对比：开发 6.9 s → 2.4 s，QA 同机 6,760 → 3,193 ms；**没有“改前改后各 3 次”的原始输出** |
| AC4 | 基本满足 | 阶段耗时与结论在 PR 正文；exact-head CI 逐用例时长由评审从工件读出（见上），不在 PR 正文 |
| AC5 | **未满足（共享 support 关口）** | 除本测试文件外还改了两个共享 support 文件：`costing-posting-ledger.ts` 新增导出 `costingLedgerHttp(call)`（+36 −1，原有导出不变）；`fx-worker-api.ts` 把 `Call` 的方法类型由 `GET \| POST` 放宽为 `GET \| POST \| PUT`（+1 −1）。**TL 例外批准（D1205 ⑥）**：TL 在本任务书存在之前已认可 #1002 的计划，并批准改共享 support。PO 核对：两处都是增量，原有导出与调用者行为不变；`costingLedgerHttp.closePeriod` 与原进程内 `closeCostingPeriod`（`costing-ledger-changes.ts:23`）相同，都按月份 ≤ 目标月逐期关账，语义不变。无迁移、不改产品代码与 `packages/web/**`，Bundle 不受影响 |
| AC6 | 满足 | 上述 Full 49444813881 通过；合并后 main Full [49445682369](https://github.com/lingshf/ai-native-erp/actions/runs/49445682369)（`3b1deb0`）通过，计入观察 |
| 文件头注释 | 未加 | 本书要求的 `// FLAKY-06 (D1201 ②) …` 一行没有加；不阻塞，下次改该文件时补 |

**合并 ≠ 关闭（D1205 ⑥）**：FLAKY-06 转为观察中。从 main `3b1deb0` 起，main push Full 的 unit 分片连续 30 次本文件无超时，TL 才在 Sprint 评审时关闭 FLAKY-06 与 #1001；期间复发即重开，不加重试、不放宽超时。本项占用的开发位 1 随 #1002 合并释放（见 [S66 人员与并行](S66.md#人员与并行)）。#1002 正文提到 `costing-posting-process-reversal.test.ts` 有同样的三会话结构、尚未失败，未改；已列入 [S66 Backlog](S66.md#有序-backlogd1205) 观察项，复发才开工。

## 范围外的同类风险

- `packages/infra/test/http/costing-posting-gl-check.test.ts` 最重一条在两次慢运行中为 12.3 s、13.8 s，离 15 s 也不远，但尚未超时。本项**不改**它。开发在 PR 正文附上它在 exact-head Full 的逐用例时长，供 PO 判断是否另立 FLAKY-07。按 D1201 ②，unit 道任一 HTTP 测试 15 s 超时，都要开 issue 并在当 Sprint 排查。
- `storage-admin-cli.test.ts` 的旧 CLI 样本（S65 已知缺口 1）不属本项。

## 冲突域

- 专属文件：`packages/infra/test/http/costing-posting-activity-reversal.test.ts`；新增测试文件时还有它在 `scripts/test-shard-weights.json` 的键（只追加或改本文件自己的键）。
- 与 NAV-01s、NAV-01d（只改 `packages/web/**`）、FG32-B 任务书（`design/`）及依赖升级不相交。
- GL-COST 系列以后若在本文件加用例，后合并者 rebase 一次。
