# FX-11 外币：重估预览的性能（D810、D816），恢复 F4

- Sprint：S37 及以后（[外币设计 §12](../fx-design.md#12-性能问题-11d745)；[S36 计划](S36.md#s36-期间决定) D794、D797、D810）　建议分支：`fx-11-fx-revaluation-performance`
- **来由（D810）**：FX-10b 在本机实测 F4（D797 规模，100,000 个外币未结项）：预览 p50 12.5 s、p95 18.6 s、p99 22.5 s；确认在压测器 60 s 上限内没有完成。这是 FX-07 重估的性能问题。FX-10b 因此只交 F3，F4 移到本任务。
- **拆分（D816）**：剖析证明确认慢在 U 与重估行的写入分布（按 `item_id` 散布、随运行次数增长），索引迁移解决不了，移到 [FX-12](FX-12-fx-unrealized-storage.md)。本任务只交预览优化：一次分组的对象扫描，预览 p95 ≤ 2,000 ms，**不加迁移**；F4 确认 `budget: null`，记录 p95。确认的 2,000 ms 目标与迁移都归 FX-12。**60 s 分支（D816）**：每样本 60 s 上限不提高、样本不减少。先在计时外按 F4 规格试跑 28 次确认（预热在前）：① 每个确认样本都 < 60 s → 按 F4 规格完整恢复 F4（预览 `budget` 2,000 ms，确认 `budget: null` 记录 p95）；② 任一确认样本会达到 60 s → **默认 Bench 不恢复完整 F4**，改为只恢复 **F4 预览**：同一 100,000 项种子与 28 个期末日 D₁…D₂₈，4 次预热 + 24 个计量样本，第 i 次只预览 Dᵢ、不确认不取消，预览 `budget` 2,000 ms，p95 按现有 `summarizeTradeSamples` 计算，每个样本仍须成功；预览返回的凭证计划仍按 D772 判定构造值张数、每张 ≤ 500 行且平衡、单位不拆分。**分支 ② 的证据标注**：它保留 D797 的 100,000 项基数，但不含累积的 U 与重估运行历史（每次预览都在同一未重估状态上），PR 正文与 bench 场景名须这样标注（例如 `F4-preview-no-history`）；带历史的预览、确认验收归 FX-12。完整 F4（28 次确认）连同确认 2,000 ms 目标移到 FX-12。PR 正文写明走了哪一支，并附试跑的逐样本确认耗时。
- **目标**：D797 规模下，`items` 重估的预览 p95 ≤ 2,000 ms（D794 对 F2、F3 用的同一预算，`design/product-guidelines.md:40`；按 §12 `fx-design.md:399` 由 TL 定，D810、D816）。不放宽、不删除现有测试与断言（D11），停止规则见“性能考虑”。达标后按 FX-10 的 F4 规格与 D772 判定恢复 F4：预览 `budget` 改为 2,000 ms，确认保持 `budget: null` 并记录 p95（D816）。
- **依赖**：FX-07（#560，已合并）、FX-10b 合并（F3 与 `bench/fx.ts` 的最新形状），以及 **INV-17a 合并**（冲突域都含 `infra/src/storage/` 与主数据组合文件；INV-17a 的迁移 029 也要先合并，见“迁移”）。三者都合并后才能派。
- **F4 代码的来源（D810，产品负责人）**：FX-10b 的 F4 代码不进它的 squash 合并。**FX-10b 在归档前必须把本机分支 `lingshf-fx-10b-f4` 推到 origin**，并在 FX-10b 的 PR 正文与交接里写明：该分支的精确 SHA；分支内 F4 场景、种子与判定所在文件；D810 那次本机 F4 运行的原始 bench JSON（或完整数字表与机器说明），作为改前基线收据。该分支在 FX-11 合并前不得删除。FX-11 以这个 SHA 为参考取回代码；**权威规格是 [FX-10](FX-10-fx-bench.md) 的 F4 文字（D797、D772）**，参考代码与规格不符时以规格为准，并在 PR 正文写明差异。
- **迁移**：不加（D816）。剖析已证明确认慢在 U 与重估行的写入分布，只建索引解决不了；存储结构与迁移归 FX-12。
- 冲突域（逐个列文件；开工时在实际 base 上重核）：
  - 修改（core）：`packages/core/src/application/fx-revaluation.ts`、`fx-revaluation-plan.ts`、`fx-revaluation-objects.ts`、`fx-revaluation-guard.ts`、`fx-revaluation-repository.ts`（端口形状只可增加方法或改为批量读，不改返回的业务字段）；
  - 修改（infra）：`packages/infra/src/storage/fx-revaluation.ts`、`fx-revaluation-runs.ts`；`master-data.ts`（仅当端口方法有增减时改展开行）；
  - 只在必要时修改，且有额外证据（见“共享片段”）：`packages/infra/src/storage/fx-amounts-reads.ts`、`trade-reporting-projection.ts`、`fx-amounts.ts`；
  - bench：`packages/infra/bench/fx.ts`、`fx-fixture.ts`（恢复 F4）；`.github/workflows/bench.yml` 只在“性能考虑”所述的作业外层时限情形下改 `fx` 作业的 `timeout-minutes`，别的不改；
  - 测试：`packages/infra/test/fx-revaluation*.test.ts`、`test/support/fx-revaluation-steps.ts`，新增 `packages/infra/test/fx-revaluation-equivalence.test.ts` 与它的快照文件 `packages/infra/test/fixtures/fx-revaluation-golden.json`；
- **不改**：`packages/core/src/domain/fx-revaluation.ts` 的打包器（D772，`:107-193` 已是线性）；`packages/infra/src/storage/journals.ts` 的 `hash`（所有指纹共用）；凭证服务 `packages/core/src/application/journals.ts`（整个文件不在允许名单内，见设计决定 2 的凭证一条）；契约与 HTTP 形状；`packages/web/`。
- 与在途工作的冲突：INV-17a（`infra/src/storage/`、`master-data.ts`、迁移）——所以排在它合并之后；REFAC-46 只碰契约与 web，不冲突；FX-08 若在途，只共享契约读，不冲突。
- D695：不涉及网页打包。
- 类型：性能　优先级：P1（FX 重估在常规规模下不可用）

## 现状（main `4a8cecd`）

调用链（一次预览 = 一次 `planRun`；一次确认 = 再做一次 `planRun` 后写入，D796 要求确认按指纹重算）：

- 预览、确认都完整执行 `planRun`（`packages/core/src/application/fx-revaluation.ts:70-86`）；确认再 `record`：逐张凭证 `commit`，再批量写运行、行、U（`:131-145`）。
- `planRun`（`fx-revaluation-plan.ts:88-134`）：读设置 → `assertRunnable` → 读对象 → 取汇率 → 逐对象算增量 → 打包 → 逐张凭证 `plan` → 对全部行、U、凭证计划求指纹（`:107-116`）。

热路径候选（**假设，待剖析确认**）：

| # | 位置 | 现象 | 可能的代价 |
| --- | --- | --- | --- |
| H1 | `infra/src/storage/fx-revaluation.ts:28-53` | 外币未结项走账龄投影 `aged`（`trade-reporting-projection.ts:44-53`），每行有多组相关子查询：已付（`:7-9`）、动作变化（`:12-17`，对 `trade_actions.record` 做 `json_each`）、会计币余额 `fxBalanceSql`（`fx-amounts-reads.ts:17-38`：H₀、结算、动作、U 四个子查询），再加每行一个控制段 `json_group_array` 子查询（`fx-revaluation.ts:32-34`） | 100,000 行 × 约 8 次索引查找 |
| H2 | `fx-revaluation.ts:55-68`（经 `fx-revaluation-guard.ts:23-46` 的 `assertRunnable`） | 同一投影再算一遍，只为找“期末日之后有结算或动作”的对象 | H1 的整套代价再来一次 |
| H3 | `fx-amounts-reads.ts:122-156`（`fx-revaluation.ts:29`） | 来源检查再扫一遍外币未结项 | 第三次扫描 |
| H4 | `fx-amounts-reads.ts:32-34` | U 按（法人，未结项）主键前缀求和；每次运行与取消都给每个对象加 U 行，28 次后每项约 56 行 | 随运行次数线性变慢 |
| H5 | `fx-revaluation-plan.ts:107-116`、`infra/src/storage/journals.ts:12` | 指纹对 100,000 行与 U 逐个原值调用 `hash.update` | 数百万次小调用 |
| H6 | `fx-revaluation.ts:131-145` → `application/journals.ts:172-197`、`:319` | 每张凭证各读一次公司、维度目录、科目、期间、配置戳、流水额；4 张凭证 | 次数少，预计不是主因 |
| H7 | `fx-revaluation.ts:188-208`、`fx-amounts.ts:77-93` | 行与 U 已按 500 行一条语句批量写；U 每行有外币触发器（`026-fx-amounts.sql:107-110`）与外键 | 200,000 行，需实测 |
| H8 | `fx-revaluation.ts:116-128`（取消） | 按 `source_kind`、`source_id` 取 U，主键以 `item_id` 开头（`026:55-64`），无可用索引 | 全表扫描，表越大越慢（取消不在 F4 计时内，但 FX-08 页面会用） |

确认超过 60 s 而预览约 12.5 s，说明写入或写事务内的某一步还有远大于 H1–H3 的代价；剖析必须先找到它。

## 设计决定（产品负责人）

1. **先剖析，再改**。在 F4 夹具（FX-10 的 F4 构造，D797）上分段计时：设置、`assertRunnable`、来源检查、对象读、汇率、增量、打包、凭证计划、指纹、每张凭证 `commit`、运行/行/U 写入、事务提交；对每条 SQL 取 `EXPLAIN QUERY PLAN`。结果写进 PR 正文（改前、改后两张表），并据此说明每项改动对应哪一段。不用剖析就改的“优化”不收。
2. **允许的手段**（按优先级）：
   - 一个查询读出全部对象：用按（法人，未结项）分组的派生表一次聚合已付、动作变化、H₀、结算、动作、U 与控制段，替代逐行相关子查询（N+1）；
   - H2、H3 与对象读合并或共享同一次扫描（例如同一语句带出“期末日后有变动”的标记），不再第二、三次走投影；
   - 指纹改为对规范序列化的分块整体 `update`，覆盖内容不变（D796：每一行、汇率键、设置、凭证计划），只换实现；
   - 凭证：只允许在重估自己的文件里改调用方式（例如凭证计划与指纹并行准备、减少重复的重估侧读取），**不改 `application/journals.ts`**。不随凭证变化的数据（公司、维度目录、科目、期间、配置戳）在 `application/journals.ts:172-197`、`:319` 之内读取，复用它们需要改共享凭证服务，不在本任务允许名单内：H6 预计不是主因；若剖析证明它是主因之一，**停下，带剖析表报 TL 申请扩大范围**，不自行改；
   - 写入沿用批量 `writer`；如触发器或外键是主因，先报 TL，不删触发器、不关外键。
3. **共享片段**：`fxBalanceSql`、`projection` 也供账龄、核对报表使用（FX-04）。优先写重估专用的集合式 SQL；如必须改共享片段，同一 PR 的 Bench 运行要证明 `trade-http`（`aging-current-100`、`gl-reconciliation`）、`bench`（报表与 `reports/reconciliation`）与 `fx` 作业的旧账核对步骤全部不回退（与 FX-10 F5 相同的证据）。
4. **结果不变**：任何改动都不能改变重估的会计结果：对象集合、每行字段、U 行、凭证张数与每张的行（D772 打包）、汇总，以及错误码与参数（`FX_REVALUATION_DUPLICATE`、`FX_REVALUATION_NOT_LATEST`、`FX_ITEM_SOURCE_MISSING`、`FX_RATE_MISSING` 等）。D796 的“确认只写预览所示”不变。
5. **恢复 F4**：按 FX-10 的 F4 规格（[FX-10](FX-10-fx-bench.md) 设计决定第 3 条的 F4 与 F4 对象构造、第 4 条的 F4 判定、验收 4；D797、D772），参考 FX-10b 推到 origin 的 `lingshf-fx-10b-f4` 精确 SHA 取回 F4 场景、种子与判定（与规格不符时以规格为准）；`budget`：预览从 `null` 改为 2,000 ms，确认保持 `null` 并记录 p95（D816，确认预算由 FX-12 设）。F4 的 28 个期末日、计时外取消、判定一律不改。

用户可见变化：大量外币未结项时重估预览变快；确认的提速在 FX-12；结果不变。

## 范围

重估三范围共用流程的读、计划、指纹与写入路径的性能；F4 bench 场景与预览预算。不加迁移（D816）。

## 入口参数与异常

不变：沿用 FX-07 的请求、响应与错误码。

## 不在范围

打包规则（D772）与重估会计口径；取消的计时（只要求不回退并记录数字）；FX-08 页面；报告币（FX-09）；`cash`、`gl` 范围的单独基准（对象少，沿用 FX-07 测试）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 剖析：PR 正文含改前、改后两张分段计时表（设计决定 1 的各段）与主要 SQL 的 `EXPLAIN QUERY PLAN`；改前表能解释 D810 的数字（预览约 12.5 s，确认超过 60 s 的那一段被找到并点名） | PR 正文 | 本机 + Linux CI | D810 |
| 2 | F4 恢复：`node packages/infra/bench/fx.ts` 的 F4 预览、确认分开报告，按“拆分”一条的 60 s 分支：分支 ① 全部样本成功，预览 `budget` 为 2,000 ms 且 **p95 ≤ 2,000 ms**，确认 `budget: null`、记录 p95；分支 ② 只有 F4 预览，同样全部样本成功且 p95 ≤ 2,000 ms，下文对确认的判定移到 FX-12（D816）；28 个期末日互不相同且严格递增；每次确认的凭证满足 D772 判定（构造值张数，K = 1,000 时 4 张；每张 ≤ 500 行且平衡；单位不拆分；控制行增量合计 = U 增量合计；收益对方行合计 = 控制行合计；无损失行；取消后各 U 桶恢复） | bench JSON | Linux CI | FX-AC-21、D797、D810、D816 |
| 3 | 结果等价：新测试 `fx-revaluation-equivalence.test.ts` 在一个约 2,000 个对象的确定性夹具上（多币种、多控制段、同一对象多维度键、收益与损失都有、期末日前后的结算与动作、之前已有运行与取消、零增量对象），断言预览与确认的对象行、U 行、凭证计划、汇总与改前实现的结果逐字段相同；`cash` 范围同样断言一次。**夹具按时间顺序构建**：每次运行、取消都在任何日期晚于它的活动写入之前执行；做快照的那次预览、确认时，期末日仍未结清的对象没有期末日之后的结算或动作（否则会按 `fx-revaluation.ts:55-68` 报 `FX_REVALUATION_NOT_LATEST`），期末日后有活动的两种情形只在验收 5 单独测。**快照的改前版本**：PR 的第一个提交只加本测试与快照文件 `packages/infra/test/fixtures/fx-revaluation-golden.json`，不改产品代码，快照由该提交上的实现生成（基于 FX-11 开工时的 base，PR 正文写明 base SHA 与该提交 SHA，且该提交 CI 通过）；之后的提交不得改快照。**可复现**：经应用层的 `tools` 注入固定时钟（`now`，`fx-revaluation.ts:141` 的 `recordedAt`）与按调用顺序递增的确定性 ID；快照保存全部业务字段与指纹原值，指纹必须逐字节相同；不做任何字段剔除或模糊匹配。若某个 ID 无法注入，只允许把该 ID 换成按首次出现顺序编号的占位符，并在测试里列出被替换的字段名 | 单元 / 集成 | 全平台 | 设计决定 4 |
| 4 | 现有测试：`packages/infra/test/fx-revaluation*.test.ts`、`fx-reconciliation-revaluation.test.ts`、`http/fx-revaluation.test.ts`、`packages/core/test/domain/fx-revaluation.test.ts` 全部原样通过，断言不删除、不削弱（D11）；如需改测试辅助，只增加不改语义 | 单元 / 集成 | 全平台 | D11 |
| 5 | 守卫与错误：`FX_REVALUATION_DUPLICATE`、`FX_REVALUATION_NOT_LATEST`（含期末日后有结算、有动作两种，参数 `objects`、`count` 不变）、`FX_ITEM_SOURCE_MISSING`、`FX_RATE_MISSING`、`FX_RATE_STALE` 的触发条件与参数与改前相同；每个错误一条测试，在合并后的单次扫描路径上执行 | 集成 | 全平台 | 设计决定 4 |
| 6 | 共享片段（只在改了 `fx-amounts-reads.ts`、`trade-reporting-projection.ts` 或 `fx-amounts.ts` 时适用）：同一 PR head 的 Bench 运行中 `trade-http`、`bench` 作业与 `fx` 作业的旧账核对步骤全部通过，预算常量无改动；不适用时在 PR 正文写明“未改共享片段” | Bench 运行链接 | Linux CI | 设计决定 3 |
| 7 | 无迁移（D816）：PR 不新增、不修改 `packages/infra/migrations/` 与 `storage/migrations.ts`；PR 正文写明“无迁移” | diff | 全平台 | D816 |
| 8 | 取消不回退：F4 场景计时外的取消预览、确认各记录一次 p95（`budget: null`），且不慢于改前（同一 runner 上对比），并在 PR 正文附数字；H8 若剖析为主因可一并修。**改前数字的取法**：改前确认超过 60 s，提交的 F4 场景拿不到改前的取消样本，所以用一个不提交的诊断脚本，在 base SHA 上直接经应用层准备若干次成功的运行（准备不计时、不受任何样本时限约束，至少 10 次），然后只对取消预览、确认计时；改后在同一 runner 上用同一脚本再跑一次。脚本内容贴在 PR 正文；不为此延长已提交 bench 的样本时限 | 诊断脚本输出 + bench JSON | Linux CI | H8 |

## 性能考虑

本任务就是性能修复。预算：F4 预览 p95 ≤ 2,000 ms（D810，指南 `:40`）；确认 `budget: null`，记录 p95，由 FX-12 达标（D816）。计时边界同指南：确认含校验、事务与持久提交。100 万行 GL 容量夹具（指南 `:41`）不变。

**停止规则（D11）**：

- 禁止：重试样本、跳过或减少样本、改任何现有测试或 bench 样本的时限（含压测器每样本 60 s 上限）、改任何预算常量、对失败样本降级为警告。门槛只有 F4 预览全部样本聚合后的 p95 ≤ 2,000 ms（不是逐个样本 ≤ 2,000 ms）；确认 `budget: null`，只记录 p95，不设耗时门槛（D816）。预览与确认的每个样本仍须成功（HTTP 2xx、契约解析与 D772 判定通过），任一样本失败或触及现有时限，或预览聚合 p95 > 2,000 ms，bench 就失败。若某个确认样本触及每样本 60 s 上限（确认耗时随运行次数增长，D816），按“拆分”一条的分支 ② 处理（D816，已由 TL 预先决定），不提高上限、不减少样本。
- 作业外层时限（`bench.yml` 里 `fx` 作业的 `timeout-minutes`）与上面不同：它只限整个作业的总时长。若恢复的 F4 在达标后仍因合法的总工作量（夹具构建、28 个期末日的样本、计时外取消、旧账核对）使作业总时长接近现有上限，可以提高它，但须在 PR 正文给出各步骤实测耗时，并取得 TL 同意（记在 PR 里）；这不改变任何每样本门槛。
- 若剖析后证明在不改会计口径、不删约束、不改 `application/journals.ts` 的前提下达不到 2 s，**停下并带剖析表报告 TL**，不自行放宽预算或测试。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写或改写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- `infra/src/storage/fx-revaluation.ts` ≤ 250 行（现 229）；超出就把集合式对象读拆到新文件 `fx-revaluation-objects.ts`（infra，列入冲突域）。core 的 `fx-revaluation*.ts` 各 ≤ 200 行。
- 新 SQL 的每个派生表一行注释说明它聚合什么、按什么键分组。

## 设计阶段质量项

- **UI**：`not_applicable`（无界面变化）。
- **功能边界**：`applicable`。结果不变（验收 3–5）；只改读、计划、指纹、写入的实现。
- **性能计划**：`applicable`。先剖析（验收 1），预算见“性能考虑”，F4 恢复（验收 2）。
- **类型**：`applicable`。端口类型只增不改；不加 `as`。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1 | 剖析脚本或带分段计时的本地运行，结果贴 PR 正文 | 本机 + Linux CI | 评审 |
| 2、8 | `node packages/infra/bench/fx.ts`（Bench 工作流 `fx` 作业，`workflow_dispatch` 指定 PR head）；验收 8 的改前数字另用诊断脚本（见验收 8） | Linux CI | QA |
| 3–5 | `npx vitest run packages/infra/test/fx-revaluation packages/infra/test/fx-reconciliation-revaluation.test.ts packages/infra/test/http/fx-revaluation.test.ts packages/core/test/domain/fx-revaluation.test.ts` | CI | QA |
| 6 | 同一次 Bench 运行的 `trade-http`、`bench` 作业与 `fx` 作业旧账核对步骤 | Linux CI | QA |
| 7 | `git diff --stat` base..head 不含迁移文件 | PR | 评审 |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `4a8cecd`；开工时在实际 base 上重核行号）
- [x] 2 不加迁移（D816）；存储结构与迁移归 FX-12
- [x] 3 依赖：FX-07、FX-10b、INV-17a 合并后派（D810）；F4 参考代码由 FX-10b 推到 origin 并记 SHA，规格以 FX-10 为准
- [x] 4 预算来自 D810（指南 `:40`），不由本片另设
- [x] 5 不放宽、不删除测试（D11，验收 4）；停止规则区分每样本门槛与作业外层时限
- [x] 6 共享片段的回退证据已列（验收 6）
- [x] 7 “可读性”一节列出行数上限
- [x] 8 设计阶段质量项已填
- [x] 9 证据要求逐条写明
- [x] 10 只用虚构数据；不读真实旧账
