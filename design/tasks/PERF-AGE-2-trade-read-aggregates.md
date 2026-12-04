# PERF-AGE-2 往来读取：先剖析，再消除 20 万项的全量扫描与分组，使报表首页、月份未清项与首页“需要关注”在 D797 规模 p95 ≤ 1,000 ms（D875）

- Sprint：S38 及以后（[S38 提案](S38.md#决定) D875；[S37](S37.md#决定) D871、D873、D874；[S36](S36.md) D685、D797；D657 见[库存设计](../inventory-design.md)）　建议分支：`perf-age-2-trade-read-aggregates`
- **来由**：PERF-AGE（[任务书](PERF-AGE-trade-ageing-cache.md)，PR 链接待 PERF-AGE 开 PR 后补）把“截至月末的余额”改为每项一次索引查找后，在 D797 夹具上实测如下（由 TL 转达；**暂定**：D874 只在 S37 预留编号，PERF-AGE 未合并，本节数字与依赖它们的门槛文字均为暂定，PERF-AGE 合并、D874 正式记下后按其证据重核）：
  - `open-items-2027-01`（报表首页，月份 2027-01）p95 约 1,047 ms；
  - 首页 `/api/v1/insights` p95 约 1,321 ms（同次 base 1,255 ms）；
  - 剩余耗时在对 20 万条未结项的全量扫描与 `GROUP BY`（按币种合计、分桶、首页逾期卡片），月末缓存消除不了。
- **目标**：下列读取在 D797 规模 p95 ≤ 1,000 ms（验收 5），结果与改前逐项相同，其余读取与写入不变慢（验收 6）：
  - 贸易报表首页（不选月份，`report-open-items-all-first-100`）；
  - 月份未清项（`report-open-items-2027-01-first-100`）；
  - 首页“需要关注”（`bench/insights.ts` 的 HTTP 列表与 Worker 上下文）。
- **依赖**：
  - PERF-AGE 已合并，且跑完它的迁移 R3（预期 035）；
  - 如果剖析后选的方案要加迁移：派工时没有别的迁移在途（D685），迁移号按实际前序在派工时取（按当前顺序预计 036）。迁移在途时不派本任务的第 2 阶段。
- **与 D871 的关系**：D875 不改 D871 已定的门槛（报表首页、GL 核对、首页“需要关注” p95 ≤ 1,000 ms，写入开销 ≤ base × 1.1 + 50 ms）。上面两项观测高于 D871 门槛，如何处置由门槛负责人在 PERF-AGE 合并时记入 D874；在此之前 D871 照常有效，不因本任务书转移到 PERF-AGE-2。PERF-AGE 合并后按 D874 重核本任务书的现状、目标与门槛。
- 类型：性能（读取；可能加索引或派生表）　优先级：P3

## 现状（以 PERF-AGE 合并后的 main 为准，派工时在实际 base 上重核）

| 读取点 | 位置 | 剩余的全量工作（暂定判断，待 D874 记下并经第 1 阶段证实） |
| --- | --- | --- |
| 报表首页与合计 | `trade-reporting.ts` 的 `tradeReport` → `trade-reporting-projection.ts` | 首页 100 条要先排序全部未结项；按币种合计与分桶要扫描全部未结项 |
| 月份未清项 | 同上，截至月末 | 同上，外加每项按 `month ≤ M` 取缓存行 |
| 首页“需要关注” | `insights-reads.ts` 的 `insightOpenItems` | 逾期应收、应付卡片（`overdueReceivables`、`overduePayables`，卡片 id 为 `category:currency`）对全部未结项按类别与币种分组求和；不返回桶 |
| 记账本位币余额 | `fxBalanceSql`（PERF-AGE 未缓存） | 每项现算；是否在热路径上待剖析 |

分桶取决于账龄日与 `due_date` 之差，账龄日随读取而变，所以**不能按桶预存**；能预存的是与账龄日无关的量，例如按到期日汇总的余额（见候选 B）。

## 两阶段做法（D875）

### 第 1 阶段：剖析（不改生产代码）

在 PERF-AGE 合并后的 main 上、D797 夹具、月份 2027-01 与不选月份，对三个目标读取各交一份剖析，贴在 PR 草稿正文：

1. 每条 SQL 的 `EXPLAIN QUERY PLAN` 原文；
2. 分步耗时（4 次预热 + 24 个样本的 p50、p95）：取页行、按币种合计、分桶、记账本位币余额、首页卡片分组、序列化与 Worker 往返；分步之和与端到端 p95 的差额单列；
3. 前三大耗时及其原因（全表扫描、临时 B 树排序、相关子查询等）；
4. 选定的方向（下面 A、B、C 之一或组合）、预计每个场景降到多少、是否要迁移。

剖析交给 PO 确认方向后才进第 2 阶段。PO 在 PR 中回复；方向在下面预先批准的范围内时，TL 可代 PO 确认。

### 第 2 阶段：按选定方向实现

预先批准的候选方向，按优先顺序：

- **A. 只改查询，不加迁移**：例如把合计与分桶合成一次扫描、去掉重复的投影子查询、首页 100 条改为先用已有索引取键再回表；不改表结构，也不加索引（加索引也要迁移，归入 B）。
- **B. 加索引或派生汇总表（要迁移）**：两种变体，可只加索引。**B1 只加索引**（含覆盖索引），不加表、不加触发器、不回填。**B2 派生汇总表**：例如按 `(company_id, side, currency, due_date, month)` 预存截至各月末的余额合计，由 `open_items`、`settlements`、`trade_action_items` 的 AFTER INSERT 触发器在同一事务维护（做法同 D871），读取时按到期日区间求和得到各桶与逾期合计，行数随不同到期日数增长，而不随未结项数增长。B1 能达标时优先 B1。
- **C. 首页游标、合计另取（改契约）**：首页按键集游标分页，合计与分桶改由独立请求返回。会改契约与页面，**不在预先批准范围内**：只有 A、B 都达不到门槛时才提出，由 PO 另行决定，不在本任务内做。

## 止损

- 剖析显示主要耗时在记账本位币余额（`fxBalanceSql`）、Worker 往返或序列化，而不是扫描与分组时：停下报告 PO，不自行改汇率口径或通信方式。
- 按 A、B 实现后仍有门槛超标：停下贴分解，不自行改契约（C），也不再加第二个迁移。

## 冲突域（开工时在实际 base 上重核）

- infra 读：`trade-reporting-projection.ts`、`trade-reporting.ts`、`trade-reporting-rows.ts`、`insights-reads.ts`（主改动），在需要时改 `trade-reporting-ageing.ts`、`trade-reporting-reconciliation.ts` 调用投影的方式。
- 方向 B（B1 或 B2）时另加：新迁移 `packages/infra/migrations/sqlite/0NN-*.sql`、`packages/infra/src/storage/migrations.ts`（文件名单与结构名单）、迁移测试。
- 测试：对照实现放 `test/support/`（保留改前的读取 SQL）；已有贸易报表、账龄、核对、首页测试只增不删。
- bench：`bench/trade-ageing.ts`、`bench/insights.ts` 只改门槛与加分步计时；`.github/workflows/bench.yml` 不加新作业。
- **不改**：契约、HTTP 路由、OpenAPI；`packages/web/`；AI 端点与载荷白名单；贸易单据、核销与动作的写入代码。
- 与在途工作的冲突：任何带迁移的任务（方向 B 时，D685）；FX-13a 已合并（[#594](https://github.com/lingshf/ai-native-erp/pull/594)，`383fb32`），其会计币余额列是基线的一部分，对照与验收 2 一并覆盖。

## 验收标准

1. **剖析先行**：PR 正文含第 1 阶段的四项内容，且 PR 中有 PO 或 TL 对方向的确认，确认早于第一个改生产代码的提交。
2. **对照**：在 D797 夹具与 PERF-AGE 的混合夹具（AP/AR、外币、预付预收、贷项、反向、取消、旧账期初、倒签核销）上，对每家公司、从最早记账月到最后事件月的每个月末与不选月份：
   - 报表每一页的行、按币种合计、桶，与改前读取（对照实现）逐项相同；分页顺序相同；
   - 首页“需要关注”的卡片 id、金额、条数与改前相同；
   - 账龄、GL 核对的结果与改前相同。
3. **派生表（只在 B2 时；B1 不要求本条）**：
   - 全表一致：新表每一行都等于从来源表重算的结果；
   - 只由触发器写：生产代码（`packages/*/src`）中没有对新表的 INSERT、UPDATE、DELETE，测试扫描源码断言；
   - 倒签事件更新其后各月的行。
4. **迁移（B1、B2 都适用）**，按 D657 走两条带数据的升级路径，做法同 PERF-AGE 验收 5；B1 没有新表时，下面关于新表的断言不适用，其余相同：
   - **全链**：起点为带数据的 012 库，逐个经过后续迁移升到本迁移；断言每次升级成功、来源表的行数与主键集合不变；B2 另断言新表与重算结果逐行相同；不拿 012 状态比报表读值。
   - **紧邻**：起点为紧邻的前一迁移（预期 035）的带数据库，夹具为第 2 条的混合夹具；升级前取四张来源表与 `open_item_month_balances` 的全表哈希，并用对照实现读出第 2 条的全部结果存为基线；升级后哈希不变、读取结果与基线逐项相同。
   - 空库全新安装的结构指纹与两条路径的终点相同；B2 另在 D797 夹具上记录回填耗时，预算 ≤ 60 s（B1 记录建索引耗时，同一预算）。
5. **目标读性能**：D797 夹具，月份 2027-01，4 次预热 + 24 个计量样本。

   | 基准与场景 | 计量边界 | PERF-AGE 后（暂定，待 D874） | 本任务门槛 |
   | --- | --- | --- | --- |
   | `bench/trade-ageing.ts` 的 `report-open-items-all-first-100` | PG-05 HTTP | 按 PERF-AGE 合并时的记录 | p95 ≤ 1,000 ms |
   | 同上 `report-open-items-2027-01-first-100` | PG-05 HTTP | 约 1,047 ms | p95 ≤ 1,000 ms |
   | `bench/insights.ts` 的 HTTP 列表与 Worker 上下文 | 同现有 | 约 1,321 ms | p95 ≤ 1,000 ms |

6. **不变慢**：同一次运行里先跑未改动的 base 构建（PERF-AGE 合并后的 main），再跑 head。
   - 读取：`bench/trade-ageing.ts` 的 `gl-reconciliation-2027-01`，`trade-http.ts` 的 `open-items-first-100`、`aging-current-100`、`historical-balances-2026-06`、`gl-reconciliation` 与各 `concurrent-*`，`ai-interpret-trade.ts` 的各上下文：head p95 ≤ base p95 × 1.1 + 20 ms，各自原有的绝对门槛不变。
   - 写入（只在方向 B 时，B1 与 B2 都要测）：`trade-http.ts` 的 `ap-invoice-confirm-100`、`ar-invoice-confirm-100`（HTTP，原绝对门槛 2,000 ms 不变），`trade-settlement.ts` 与 `trade-adjustments.ts` 的确认（服务层）：head p95 ≤ base p95 × 1.1 + 50 ms。
   - 某个相对门槛首轮不过时，复跑沿用 D873 的 CPU 有效性规则、ABAB 交替（每段 3 次重复）、6 个有效对（最多 10 对）与聚合方式，但 base 换成本次运行固定的 base 构建，门槛按**各场景自己的**界：每个有效对内 head、base 各取 3 次 p95 的中位数，比值 = head ÷ (1.1 × base + 20 ms)（读取）或 head ÷ (1.1 × base + 50 ms)（写入）；某场景 6 对中至少 5 对比值 ≤ 1、且 6 对比值的中位数 ≤ 1 才算该场景通过；各场景原有的绝对门槛照旧同时适用。D873 原文里的 `32b97ed`、+20 ms 与发票确认是 AI-10 的实例，不照搬。
7. **界面与打包不变**：`packages/web/` 无改动，bundle ±0；OpenAPI 文档逐字节不变。
8. **证据**：PR 正文贴第 5、6 条的原始 p95（base 与 head）、bench 作业运行编号，方向 B 时另贴回填或建索引耗时。

## R3

不改界面，不需要截图。只有方向 B 加了迁移时，合并后按 D685 跑 R3：对 R3 账套做一次升级，打开贸易报表、核对与首页，确认数字与升级前相同。方向 A 不需要 R3。

## 可读性

- 对照实现与新读取放在相邻文件，命名对应（如 `trade-reporting-projection.ts` 与 `test/support/trade-reporting-projection-reference.ts`），读者能直接比两者。
- B2 的触发器每个都附一行注释说明它维护的是哪个量、为何与账龄日无关。
