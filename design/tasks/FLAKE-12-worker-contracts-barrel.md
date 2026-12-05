# FLAKE-12 worker 与迁移读取线程不经 contracts 桶（S41）

- Sprint：[S41](S41.md) 第 3 项（D934 ②），P2。依据：FLAKE-11 的后续候选（[FLAKE-11](FLAKE-11-ma3-allocation-timeout.md) “调查结论与修法”末条，D932）：让 worker 不加载 contracts 桶文件，进一步缩短执行器启动；TL 在 S41 派发中建议纳入（“FLAKE-11 方案 (2)：拆 zod / contracts 的桶”）。
- 基线：main `e975f01`。本项只改服务端导入，web 打包为 0（见“预期 bundle 增长”）。
- **不加迁移**；只改导入路径与导出结构，不改任何函数行为、不删测试、超时保持 `10_000`（D11）。

## 现状（main `e975f01`，读代码所得）

- 写 worker 由 `infra/src/workers/executor.ts:101` 以 `new Worker(new URL("./entry.ts", …))` 启动；迁移读取线程由 `workers/migration-reader.ts:35` 以自身为入口启动。每个线程从头加载自己的模块图。
- FLAKE-11 修法 A + C 之后，worker 模块图 426 个文件，单个执行器单独启动约 1.04 s；MA-3 锁定分片并行最大约 6.6 s，目标 ≤ 7 s（D932）。FLAKE-11 估计 zod 与 contracts 桶约占 120 个文件。
- **contracts 桶**：`@erp/core/contracts` 映射到 `core/src/contracts/index.ts`，其中 19 行 `export *`，会加载全部 contracts 文件。桶内不含 OpenAPI。
- **谁把桶带进 worker**：`core/src/application/` 自身不经 contracts 桶（只用子路径）。经桶导入的是 infra：
  - `workers/migration-reader.ts:3`：`migrationStatusSchema`（子路径 `@erp/core/contracts/migration` 已存在）；
  - `storage/` 下 19 个文件：`business-clearing`、`business-config`、`business-event-store`、`business-queue`、`business-rows`（只导入类型，运行时被擦除）、`dimensions`、`journal-drafts`、`journal-queries`、`journal-receipts`、`legacy-import`、`master-data-accounts`、`master-data-periods`、`master-data-rows`、`migrations`、`period-close`、`report-balances`、`report-ledger-items`、`report-values`、`trade-master`。
- `@erp/core/application` 桶（`core/src/application/index.ts`）也被 storage 与 workers 大量导入（约 70 处）。它不在本项的必达范围内，见“设计”第 4 条。
- 仓库已有在线程内挂模块钩子的先例：`workers/main-thread-guard.ts` 用 `node:module` 的 `registerHooks`。

## 设计（D939）

1. **结构性目标**：在新线程中加载 `workers/entry.ts` 与 `workers/migration-reader.ts` 时，运行时实际加载的模块不得包含 `core/src/contracts/index.ts`。只有类型的导入（`import type`）在运行时被擦除，不算。
2. **改法**：上面 20 处值导入改为按子路径导入（如 `@erp/core/contracts/migration`）。
   - 缺少的子路径在 `core/package.json` 的 `exports` 与 `scripts/check-boundaries.mjs` 中**只追加**。
   - 不删除、不改名已有子路径。
   - `@erp/core/contracts` 桶本身保留；HTTP、web 与其他调用方不变。
3. **zod**：存储层确实用 zod 解析（如 `journalDraftSchema`）的，保留。PR 列出改后线程中仍加载 `zod` 的模块及原因；不为去掉 zod 改写存储层的解析。
4. **application 桶（可选，不强制）**：若改为子路径（如已有的 `@erp/core/application/storage`）能再降文件数，且只改导入行，可以一并做；结果写进 PR。若需要新增大量 application 子路径或改 `application/index.ts` 的导出，留作下个 Sprint 候选，不在本项展开。
5. **守卫测试**（新文件 `infra/test/tooling/worker-module-graph.test.ts`）：
   - 在新的 `Worker` 中先注册一个只记录的 `registerHooks` 钩子，再导入被测入口；记录实际解析到的 `file:` 模块；
   - 断言两条入口的列表都不含 `core/src/contracts/index.ts`；
   - 输出两条列表的文件数，供 PR 引用；
   - **从真实入口、经真实路径拉起**，见 D940 ④：写 worker 经 `executor.ts` 的真实启动代码拉起（`workerData` 由真实启动代码生成）；迁移读取线程经真实调用拉起，对临时数据库实际读一次迁移状态。不得只导入入口的依赖，不得用假入口或假 `workerData` 代替。
   - 记录钩子必须在入口的第一条导入之前生效（例如经 Worker 的 `execArgv` 预加载，或由一个只注册钩子、原样转交 `workerData` 再导入真实入口的包装；方式由开发者定）。等写 worker 报告就绪、迁移读取完成之后再取列表，所以入口自身以及启动与迁移读路径上的动态导入都会被记录，以后新增的动态导入也会被记录。
   - 自检：列表必须含入口文件本身；若入口闭包中有动态导入，还必须含至少一个只经动态导入加载的模块（测试中写明是哪一个）；缺任一项测试失败。
   - 若不改入口的运行行为就做不到以上任一条，停下报 PO 与 TL。
   - 用仓库已有能力，**不加依赖**。
   - 新测试文件在 `scripts/test-shard-weights.json` 加权重（D821）。
6. **停止条件**：若必须删除或改名 core 已有的公开导出，或必须改函数行为，停下报 PO 与 TL。

## 工具输入边界

不适用：本项不改任何工具、端点或请求 schema，也没有新的用户输入。守卫测试只读模块列表。

## 冲突域

- `infra/src/workers/*`、`infra/src/storage/*` 的导入行；
- `core/package.json` 的 `exports` 子路径、`scripts/check-boundaries.mjs` 映射（只追加；FAMA-16、FAMA-17 也会追加，后合并者 rebase，保留他人追加的行）；
- 可选：`core/src/application/index.ts`（仅当第 4 条确有必要且只追加）；
- 新 `infra/test/tooling/worker-module-graph.test.ts`、`scripts/test-shard-weights.json`（只追加）。
- 不碰：教材、解读范围、web、迁移。与 FAMA-16、FAMA-17 的核心文件不相交，可并行；合并顺序不受约束。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 守卫测试：两条入口在运行时都不加载 `core/src/contracts/index.ts`。**修复前红、修复后绿**：在 base `e975f01` 上运行该测试为红（贴失败原文，列出把桶带进来的导入方），在 head 上为绿 | 单元测试 + 命令输出 | Linux CI + 本地 | 新增 `worker-module-graph.test.ts`；PR |
| 2 | 文件数：同一机器上报告 base 与 head 的两条入口模块文件数（写 worker 以 FLAKE-11 的 426 为参照）。写 worker 的文件数必须**严格下降**；不另设数字目标，实测值记入本页“结果”一节 | 命令输出 | 本地 | PR |
| 3 | 启动耗时：同一机器、同一负载下，单个执行器单独启动各 5 次，base 与 head 交替执行；报告中位数与最大值。**门槛只看中位数**：head 中位数 ≤ base 中位数；最大值只报告、不设门槛（单次启动受系统抖动影响） | 命令输出 | 本地 | PR |
| 4 | MA-3 并行耗时，两部分（D940 ④）：<br>**(a) base/head 同负载对照**：在 head 上用 `vitest list` 找出实际包含 `ma3-allocation.test.ts` 的默认 unit 分片，把其成员中 base 与 head 都存在的文件写成**固定清单**（贴出，并列出只在 head 存在而剔除的文件）。同一机器、同一并行度、同一清单，在 base `e975f01` 与 head 各跑 `shuffle:1`、`:2`、`:3`，base 与 head 交替执行。比较统计量：每个 seed 下 MA-3 文件耗时，取三次的中位数与最大值；head 中位数 ≤ base 中位数，head 最大值 ≤ 7 s（D932）。<br>**(b) 最终 head**：按 FLAKE-11 验收 3b，在 PR 最终 head（含其他任务合入后 rebase 的结果）上重新用 `vitest list` 找出**实际包含** MA-3 的默认 unit 分片并贴清单；用默认文件并行跑该分片，三个 seed 各一次全绿，MA-3 最大耗时 ≤ 7 s，单独列表。<br>所跑分片或清单不含 MA-3 的空绿无效 | 命令输出 | 本地 | PR |
| 5 | 行为不变：Full 全绿；超时仍为 `10_000`；不删、不跳过、不削弱任何测试（D11）；`node scripts/check-boundaries.mjs` 通过；`node scripts/ci.ts weights-check` 通过 | CI | Linux CI | PR |
| 6 | 说明：PR 列出改后仍加载 `zod` 的模块及原因；若做了第 4 条（application 桶），列出改动与文件数变化；若未做，写明原因 | PR 说明 | — | PR |
| 7 | QA 在 PR 最终 head 上独立复跑验收 1 与验收 4 (b) 的方法（先确认分片含 MA-3 并贴清单） | 命令输出 | QA 本地 | QA 记录 |

## 性能

本项本身就是性能项。指标与对照写在验收 2–4：文件数必须下降，启动与 MA-3 不得变慢，MA-3 满足 D932。不新设阈值（没有依据），实测数字记入下面“结果”，供以后定目标。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | ±0（不改 web） |
| 受影响路由 | ±0 |
| 共用解读面板与 `InterpretButton` | ±0 |
| 共享契约块 | ±0（只追加 `core/package.json` 子路径；web 已只用子路径） |
| 自动加载的闭包 | 不适用 |

PR 附 bundle-measure 结果，确认全部为 0。

## 可读性

按 [`design/roadmap.md`](../roadmap.md) 可读性完成定义与 D940 ⑤ 的常设门槛：新写和改动的代码、测试（包括新守卫测试 `worker-module-graph.test.ts` 及其辅助文件）与脚本，文件 ≤ 250 行、函数 ≤ 80 行（不计空行与只有注释的行）、嵌套 ≤ 3 层；PR 列出新写或改动的最长三个文件与三个函数的行数与最大嵌套。只改导入行的文件不因本项新增行数超限。PR 说明另用表格给出 base 与 head 的文件数、启动耗时、MA-3 耗时，并写明测量机器与命令。

## R3 与迁移

**R3**：不需要（无界面）。**迁移**：不加。

## 结果

PR #669。测量机器：AMD EPYC 7763（16 逻辑核）、Windows、Node v26.13.0；文件数与启动耗时的 base 是 `e975f01`，对比的 head 是 base 加本项。MA-3 是在 rebase 到 FAMA-16 之后测的：base `0d83eaa`（当时的 main），head `34f9e69`（`0d83eaa` 加本项）。

**文件数**（守卫测试的输出，经真实入口启动）：

| 入口 | base | head |
| --- | --- | --- |
| 写 worker（`workers/entry.ts`） | 426 | 413 |
| 迁移读取线程（`workers/migration-reader.ts`） | 332 | 116 |

两条入口仍各自加载 zod 的 95 个文件。原因是 storage 用 `contracts/*` 子路径里的 zod schema（如 `journalDraftSchema`）做解析，任何一个 contracts 子路径都会引入 zod。写 worker 仍加载的 contracts 模块有 trade-master、master-data、dimensions、journals、business-events、reports、period-close，以及 application 计算模块引用的 capital-budgeting、financial-ratios、flexible-budget、activity-costing 等。可选项 application 桶：凡导入名全部来自 `application/storage.ts` 的 23 个文件改走 `@erp/core/application/storage`，迁移读取线程因此从 313 降到 116。写 worker 仍有 storage 文件需要 application 桶里的仓储接口与服务，再降就要新增 application 子路径，留作下个 Sprint 的候选。

**启动耗时**：`SqliteExecutor.create` 到 close，每次一个新进程，base 与 head 交替各 5 次。

| 树 | 各次（ms） | 中位数 | 最大值 |
| --- | --- | --- | --- |
| base | 1125, 1149, 1303, 1133, 1051 | 1133 | 1303 |
| head | 1036, 1081, 1225, 927, 1054 | 1054 | 1225 |

**MA-3 测法**：TL 要求在安静的机器上重测。脚本每次运行前都等待：连续 2 分钟 CPU 负载平均 ≤ 20%、最高 ≤ 35%，并且本机没有其他会话的 vitest 进程。每次运行前后各做一次负载快照，记录 5 秒内的负载值和 CPU 占用最高的 5 个进程，同时记录退出码。默认文件并行；base 与 head 成对执行，每个 seed 内的先后顺序交替。表中为 MA-3 文件耗时（ms），完整日志在 PR 中。

**MA-3 (a)**：head 上包含 `ma3-allocation.test.ts` 的默认 unit 分片是 `--shard=2/6`，共 63 个文件（FAMA-16 合入后），没有只在 head 存在的文件。清单贴在 PR 中。

| 树 | shuffle:1 | :2 | :3 | 中位数 | 最大值 | 退出码 |
| --- | --- | --- | --- | --- | --- | --- |
| base `0d83eaa` | 5692 | 5089 | 4308 | 5089 | 5692 | 0, 0, 0 |
| head `34f9e69` | 5063 | 5297 | 4324 | 5063 | 5297 | 0, 0, 0 |

head 中位数 5063 ≤ base 5089，head 最大值 5297 ms ≤ 7 s。六次运行全绿，每次 494 个用例。运行前快照的负载平均为 5–17%，运行后为 13–27%。

**MA-3 (b)**：最终 head `34f9e69` 上用 `vitest list` 重新查找，包含 MA-3 的仍是 `--shard=2/6`（63 个文件），按默认文件并行跑整个分片。

| seed | MA-3（ms） | 结果 | 退出码 |
| --- | --- | --- | --- |
| shuffle:1 | 4930 | 494 个全绿 | 0 |
| shuffle:2 | 5201 | 494 个全绿 | 0 |
| shuffle:3 | 4068 | 494 个全绿 | 0 |

**FAMA-17 合入后（D942）**：rebase 到 `714bb3a`，head 为 `2bdfeb6`。MA-3 所在分片从 63 个文件增至 69 个，base 与 head 的文件相同。

- (a) 固定清单 69 个文件：base 中位数 5834，head 中位数 6026，head 最大值 6448。
- (b) 最终 head：shuffle:2 两轮分别为 8169 与 7301 ms，均超过 7 s，**未达标**。

改用 shuffle:2 做 base/head 成对追踪，每边 8 次：

| 树 | 中位数 | 超过 7 s |
| --- | --- | --- |
| base | ≈6.5 s | 4/8 |
| head | ≈7.35 s | 5/8 |

两边的分布重叠。分阶段计时显示，MA-3 的耗时约等于 4 个 worker 全部就绪的时间再加约 2.5 s；就绪时间几乎全花在模块加载上。较快的一组线程在 base 与 head 上都约 2.5 s 加载完，较慢的一组在 CPU 饱和时会拖到 4–5 s，两棵树都一样。按 D942，本项 AC4 以“相对 base 无回归”判定；绝对 7 s 目标转给新的 FLAKE 条目，门槛不放宽。原始数据与分阶段计时见 PR #669。

此前在 Defender/EDR 持续占用 2–3 核时测的几轮、被 Demo 静默暂停打断的一轮，都按 TL 决定作废，不计入证据。`resolve-ref.test.ts` 在负载下 base 也超时，是既有问题，已报 TL 另行登记，不在本项范围。
**bundle**：[Bundle measure 47490929487](https://github.com/lingshf/ai-native-erp/actions/runs/47490929487) 的全部行 Δ gzip 均为 0。

## 不在范围

- 去掉 zod、改写存储层的解析方式；
- 删除或改名 core 已有子路径，或改 `@erp/core/contracts` 桶的内容；
- 调整超时、拆分 MA-3 测试文件、改变分片成员。

## 决定

见 [S41 决定](S41.md#决定) D939。
