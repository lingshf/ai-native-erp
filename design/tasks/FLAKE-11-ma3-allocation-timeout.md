# FLAKE-11：`ma3-allocation` 在全文件并行下撞 10 s 超时

- Sprint：[S40](S40.md) 第 3 项（D925）。类型：测试基础设施 / 偶发失败。优先级：P2。建议分支：`flake-11-ma3-allocation-timeout`。
- **负责人**：
  - **调查与修复**：Software Developer（infra 测试），由 TL 派发。
  - **独立复核**：QA Engineer，在 PR 的 head 上复跑复现命令与验收 3、4。
  - **评审**：Code Reviewer。
- 迁移：**不加**。浏览器时段：**不需要**（Node 场景测试）。数据：只用 MA-3 教学样例的虚构数据，不读真实旧账、4173 账套或 `.bak`。
- **AI 在界面上的体现**：不适用（不改界面与 AI）。**工具输入边界**：不适用（不涉及 AI 工具或请求 schema）。
- **预期打包增长**：0（只改测试与测试夹具，不改 `packages/web/src`）。
- **可读性**：不涉及界面；PR 中的耗时分解用表格（步骤 | 单独 | 并行），一眼可见时间花在哪一步。

## 现象（证据）

- **来源**：FLAKE-10 开发在 [#660](https://github.com/lingshf/ai-native-erp/pull/660)（base main `0992600`，head `5415103`）复跑分片时发现；CI 尚未见失败。
- **用例**：`packages/infra/test/scenarios/textbook/ma3-allocation.test.ts` 的整用例超时 `10_000`（:85）。单独跑能通过；在全绿的那次运行中耗时 9.4 s，离超时仅约 0.6 s 余量。
- **复现条件**：
  - 命令：分片 2 的等效命令 `npm run test:ci -- '--project=!infra-browser' --shard=2/6`。
  - 文件并行：默认并行，不加 `--no-file-parallelism`。
  - 环境：本地 16 逻辑 CPU。
  - 顺序：`TEST_FILE_ORDER=shuffle:1` 或 `shuffle:2` 时超时，`shuffle:3` 全绿。
  - base 上 `shuffle:1` 同样失败（`Test Files  1 failed | 55 passed (56)`）。加 `--no-file-parallelism` 时，三个 seed 均全绿。
  - 由此判断不是 #660 引入：infra 不加载 web 的 `setup.ts`。
- **用例做的事**（读代码所得，未计时）：启动教材 API（`startTextbookApiAt`）→ 播种 MA-3 公司（`seedMa3Company`）→ 过账 MA-3 各步（`postMa3Steps`）→ 每次断言前取全库哈希（`snapshotCompanyDb`）→ 读部门损益、请求分摊候选、过账候选、再读两次报表。
- **待证假设**（均未证实，调查时逐条证实或排除）：
  - H1：用例本身耗时接近上限（播种与过账逐笔走 HTTP，或全库哈希做了多次），在 CPU 争用下超时。
  - H2：与同 worker 的文件存在状态或 SQLite 资源竞争（如同一临时目录、文件锁或 WAL 检查点）。
  - H3：分片组成或 shuffle 顺序使某个重负载文件与本文件同时运行。

## 要做的事

1. 在复现条件下给出**耗时分解**：每一步（启动、播种、过账、各次哈希、各次读取、过账候选）单独运行与并行运行各多少毫秒，至少各 3 次取中位数。
2. 据分解证实或排除 H1–H3，写明成因。
3. **修在源头**：例如减少无谓开销（合并重复的全库哈希、用已有的批量播种辅助）或消除资源竞争。**不得只调大超时**；不删除、不削弱、不跳过断言，不改 `--no-file-parallelism` 或分片配置来躲开（D11）。如成因在共用辅助（`textbook-http.ts`、`company-db-snapshot.ts`、`ma3-segments.ts`），修法须对其他调用者行为不变，并在 PR 中列出受影响的测试文件。
4. 若查明成因不在本文件且需要改产品代码或加迁移，停下报 PO 与 TL，不擅自扩大范围。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 耗时分解表与成因（证实或排除 H1–H3 各一句，附数据） | PR 说明 | 本地 Windows + Linux CI | PR |
| 2 | 修法在源头，超时值仍为 `10_000`，断言集合不变（PR diff 中断言行只增不减） | 代码评审 | — | PR diff |
| 3 | 修复前红、修复后绿，**锁定对照条件**，防止分片成员变化造成假绿：① 开工时记下锁定 base SHA（PR 的 merge-base）；② 用 `npx vitest list --shard=2/6 '--project=!infra-browser'`（或等效命令）在锁定 base 上导出分片 2 的实际文件清单，贴 PR，并确认含 `ma3-allocation.test.ts`；③ 修复前在锁定 base 上、按该清单与 `TEST_FILE_ORDER=shuffle:1`、`shuffle:2` 运行，至少一个为红（贴原文）；④ 修复后在“锁定 base + 只有本修复的 diff”上，用**同一清单**与 `shuffle:1`、`shuffle:2`、`shuffle:3` 各连续 3 次全绿（贴原文），每次先核对实际文件清单与 ② 相同，不同则该次作废；⑤ 若 FAMA-14/15 等先合并、rebase 后分片成员变化，仍以锁定条件的红绿对照为修复证据，不用新的分片组成替代 | 命令输出 | 本地 16 逻辑 CPU | PR |
| 3b | 最终 head 补充证据：在 PR 最终 head 上，先用 `vitest list` 按默认 unit 分片（`'--project=!infra-browser' --shard=k/6`，k = 1..6）找出**实际包含** `ma3-allocation.test.ts` 的分片 k，贴出该分片的文件清单；再用默认文件并行跑该分片 k，`shuffle:1`、`shuffle:2`、`shuffle:3` 各一次全绿（贴原文）。若分片重排后所跑的分片不含 MA-3，该次是空绿，无效，须重找 k 再跑；它只证明合入后不回归，不替代验收 3 | 命令输出 | 本地 16 逻辑 CPU | PR |
| 4 | 余量：修复后单独运行 5 次的最大耗时 ≤ 5,000 ms（即超时的一半），PR 写明数值；QA 在 PR 最终 head 上独立复跑，方式同验收 3b：先确认实际包含 MA-3 的默认 unit 分片 k 并贴清单，再跑该分片 `shuffle:1`、`shuffle:2`、`shuffle:3` 各一次并贴原文；所跑分片不含 MA-3 的空绿无效 | 命令输出 | 本地 + QA | PR、QA 记录 |
| 5 | 关闭条件（同 FLAKE-10 B6）：合并后 main 的 Full 首跑为绿 | CI run | Linux CI | main Full |

## 冲突域

- `packages/infra/test/scenarios/textbook/ma3-allocation.test.ts`；必要时 `infra/test/support/ma3-segments.ts`、`textbook-http.ts`、`company-db-snapshot.ts`（只在成因指向时改，行为对其他调用者不变）。
- 与 FAMA-14、FAMA-15 的交集：两项会新增 `fa5-ratio-analysis.test.ts`、`ma7-activity-costing.test.ts` 并可能调用 `textbook-http.ts`；若本项改共用辅助，后合并者 rebase，不改他人已加的调用。
- 不碰：产品代码（D930、D931 批准的执行器与 storage/sqlite.ts 例外除外）、迁移、CI 与分片配置、`scripts/test-shard-weights.json` 的已有键（新测试文件才加键）。

## 调查结论与修法（D930–D932）

- **成因**：用例本身只占约 1 s，时间花在 `SqliteExecutor.create` 上。
  - 每个 worker 线程从头加载完整模块图：672 个文件，在 Windows 上单独运行约 1.5 s，主要是文件系统调用，成本随文件数增长。
  - 旧实现先起写 worker、再起读 worker，单独运行约 2.8 s。
  - 分片内多个文件同时启动执行器，CPU 争用把启动拉长到约 7 s。
  - 结论：H1 部分成立（用例贴近上限，但原因在启动，不在哈希或 HTTP）；H2 排除（各用例独立 `mkdtemp`）；H3 成立（并行启动执行器）。
- **修法 A**：写、读 worker 同时启动。任一 worker 启动失败（包括 `new Worker` 同步抛错）时，等全部 worker 退出后再抛出原始错误；关闭时等每个 worker 都处理完再报第一个失败。
- **修法 C**：去掉 Kysely。
  - 全仓只有 `storage/sqlite.ts` 用 Kysely，而且只用来执行原生 SQL；它占 worker 模块图中的 255 个文件。
  - 改为仓内的 `storage/sqlite-handle.ts`，保留 Kysely 单连接驱动的锁与事务语义，并删除 `kysely` 依赖。
  - 效果：worker 模块图从 672 个文件降到 426 个；单个执行器启动（单独运行）从约 1.52 s 降到约 1.04 s。
- 这是 TL 批准的产品代码例外（第 4 条）；不加迁移，超时仍为 `10_000`，测试不删、不削弱。
- **后续候选**（D932）：让 worker 与迁移不加载 zod 和 contracts 桶文件（约 120 个文件）。这要改 core 的导出结构，与 FAMA-14 合并后再评估。
## 决定

见 [S40 决定](S40.md#决定) D925。实现决定如下。

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D930 | FLAKE-11 修法 A + C（第二轮评审后修订）：① A：`SqliteExecutor.create` 让写 worker 与读 worker 同时启动；② 对外行为不变：`create` 的返回与关闭语义不变，返回前所有 worker（含校验结构的写 worker）都已就绪，作业只能在 `create` 返回后调度；③ 启动失败：先收集全部 worker 的构造与启动结果（`new Worker` 同步抛错也算失败），等全部 worker 退出后再抛出第一个原始错误；关闭时等每个 worker 都处理完，再报第一个失败；单测证明线程全部退出、文件句柄全部释放；④ C 见 D931；⑤ 不采用 B（读 worker 减为 2，并行余量不足）与 D（测试绕开 worker 路径，削弱测试，违反 D11）；⑥ 这是对“不碰产品代码”的例外，由 TL 批准 | 技术决定（TL 批准） | 本页“调查结论与修法”；D11、D925 |
| D931 | C 已采纳，在 FLAKE-11 中落地：① 用仓内 `SqliteHandle` 替换 Kysely，并删除 `kysely` 依赖与边界白名单项；② 语义与 Kysely 单连接驱动一致：每个连接一把先来先得的锁，释放时直接交给队首等待者（`COMMIT` 后才发出的查询排在已排队的查询之后）；普通查询只在执行时持锁；事务从 `BEGIN`（写连接 `BEGIN IMMEDIATE`）持锁到 `COMMIT` 或 `ROLLBACK`；`BEGIN` 失败释放锁；`COMMIT` 失败保留事务与锁；`ROLLBACK` 无论成败都结束事务并释放锁；`destroy` 关闭失败时，下次 `destroy` 重试关闭；行原样返回；③ 单测逐项覆盖，并已对照 Kysely 实现验证同样通过；④ 不采用懒加载读 worker：它会让每个读 worker 的首个作业慢约 1.4 s，改变对外行为 | 技术决定（TL 批准） | 本页“调查结论与修法”；D930 |
| D932 | FLAKE-11 并行目标：锁定分片并行时 MA-3 最大耗时 ≤ 7 s，即相对 10 s 超时余量 ≥ 3 s（原 ≤ 6 s 目标在 A + C 后实测约 6.6 s，TL 放宽）；不采用的方向：改 core 导出以避开 zod（登记为后续候选，与 FAMA-14 合并后再评估）、读 worker 后台启动（改变对外行为）、拆分 MA-3 测试文件（改变分片成员） | 技术决定（TL 批准） | 本页“调查结论与修法”；D930、D931 |