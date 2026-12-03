# PERF-AGE 往来账龄：按月末缓存未结项余额（D871），使贸易报表与首页“需要关注”在 D797 规模 p95 ≤ 1,000 ms

- Sprint：S37 及以后（[S37 计划](S37.md#决定) D860 ⑤、D871；[S36](S36.md) D685、D657、D797）　建议分支：`perf-age-trade-ageing-cache`
- **来由（D860 ⑤）**：AI-05 的实测（D797 夹具：FX-10a + F4 的 100,000 条 USD AR，月份 2027-01）：
  - 首页 `/api/v1/insights` 的 HTTP p95 为 1,523 ms，Worker 上下文 p95 为 1,658 ms；
  - 其中投影本身约 570 ms，合计约 80 ms，前五名约 300–400 ms；
  - 贸易报表在同一规模下为 2.1–2.7 s。
  - 慢的根源：`packages/infra/src/storage/trade-reporting-projection.ts` 对每一条未结项都现算“截至日的余额”，用的是两个相关子查询：一个对 `settlements` 求和，一个对 `trade_actions` 的 `json_each(record,'$.receipt.changes')` 求和（经 `trade_action_items` 关联）。所以耗时随未结项数 × 历史事件数增长。
- **目标**：把“截至某月末的余额”预先存好，读取改为每项一次索引查找。下列读取在 D797 规模下 p95 ≤ 1,000 ms（见验收 6），结果与改前逐行相同。
- **依赖**：
  - AI-05 已合并；
  - AI-10（迁移 034）已合并，并跑完 034 的迁移 R3；派工时没有别的迁移在途（D685）。本任务的迁移号按实际前序在派工时取，按当前顺序预计为 035。
- **迁移**：只**新增一张派生表**并加触发器，不重建任何已有表。合并后按 D685 跑 R3（只做迁移后的冒烟，不涉及界面）。
- 类型：性能（存储 + 读取）　优先级：P3

## 现状（main `da9d323`）

| 读取点 | 位置 | 截至日 | 说明 |
| --- | --- | --- | --- |
| 贸易报表分页与合计 | `trade-reporting.ts` 的 `tradeReport` | 月末或 `9999-12-31` | `GET /api/v1/trade/reports/open-items`，首页 100 条 |
| 单项明细 | `trade-reporting.ts` 的 `tradeReportItem` | 同上 | 明细模式额外算 `historical_revision` |
| 账龄（AI-06 上下文） | `trade-reporting-ageing.ts` 的 `tradeAgeing` | 月末 | D864 的相对门槛 |
| GL 核对 | `trade-reporting-reconciliation.ts` | 月末（`monthReportDates`） | `/api/v1/trade/reports/reconciliation` |
| 首页“需要关注” | `insights-reads.ts:75` 的 `insightOpenItems` | 月末 | `GET /api/v1/insights` |

截至日只有两种取值：月末（`tradeReportDates`，`packages/core/src/application/trade-reporting.ts:62-68`），或“不选月份”时的 `9999-12-31`。账龄日为该月末，不选月份时为今天。所以**按月末缓存就能精确回答所有读取**，不需要按日缓存。

来源表的可变性（迁移 010、012）：

- `settlements`、`trade_actions`、`trade_action_items` 只能插入，改或删都会被触发器拒绝；
- `open_items` 只能改剩余余额（`open_items_balance_only`），不能删，而投影不读剩余余额；
- `trade_action_items` 外键指向 `trade_actions`，所以同一动作总是先插 `trade_actions`、后插关联行。

## 设计决定（产品负责人，D871）

1. **新表** `open_item_month_balances`：
   - 列：`company_id`、`item_id`、`month`（`YYYY-MM`）、`balance_gross_minor`、`balance_net_minor`、`balance_tax_minor`、`event_count`；
   - 主键 `(company_id, item_id, month)`，`WITHOUT ROWID`。
   - 每行是该项**截至该月末**的累计余额与累计事件数（结算条数 + 动作变更条数）；只在有变化的月份有行。
2. **读取**：截至月 M 的余额 = 该项 `month ≤ M` 的最后一行（一次索引查找）；不选月份时取最后一行。
   - 账龄天数照旧现算：`julianday(账龄日) − julianday(due_date)`，分桶规则不变。
   - `historical_revision` = 1 + 该行 `event_count`。
   - 记账本位币余额（`fxBalanceSql`）**不缓存**，照旧现算。
3. **维护**：只用触发器，在写入的同一事务里完成，任何写入路径（含旧账导入的期初未结项）都不会漏。
   - `open_items` AFTER INSERT：在 `accounting_date` 所在月插入期初行（余额 = 原始 gross/net/tax，`event_count` = 0）。
   - `settlements` AFTER INSERT：从结算 `accounting_date` 所在月起，扣减该月及以后各行，`event_count` + 1；该月没有行时，先按前一行（没有前一行时按原始金额）补一行再扣减。
   - `trade_action_items` AFTER INSERT：读 `trade_actions.record` 里属于该项的 `$.receipt.changes` 条目，按动作 `accounting_date` 同样处理。每一条变更计一次 `event_count`，扣减额为该条变更前后 `remainingGross/Net/Tax` 之差，与投影现在的口径一致。
   - 倒签（日期早于已有行）的事件同样更新其后所有行。
   - 新表本身禁止应用直接写：应用代码里没有它的 INSERT、UPDATE、DELETE，只由触发器写（测试 grep 断言）。
4. **回填**：迁移里用 SQL 从三张来源表一次算出全部行（同 030 的做法），不调用应用代码。
5. **投影改写**：`trade-reporting-projection.ts` 改为读新表；**保留原 SQL** 作为测试里的对照实现（`test/support/` 下，不进生产包）。
6. **止损**：如果改完后记账本位币余额或前五名仍让某项门槛超标，停下来向 PO 报告实测分解，不自行再加迁移或缓存。

## 冲突域（开工时在实际 base 上重核）

- 迁移：新增 `packages/infra/migrations/sqlite/0NN-open-item-month-balances.sql`；修改 `packages/infra/src/storage/migrations.ts`（文件名单与结构名单）。
- infra 读：`trade-reporting-projection.ts`（主改动），以及在需要时改 `trade-reporting.ts`、`trade-reporting-ageing.ts`、`trade-reporting-reconciliation.ts`、`insights-reads.ts`，只改它们调用投影的方式。
- 测试：新增 `packages/infra/test/open-item-month-balances.test.ts`、对照实现与迁移测试；已有贸易报表、账龄、核对、首页测试只增不删。
- bench：新增 `packages/infra/bench/trade-ageing.ts`；`bench/insights.ts` 只改门槛；`.github/workflows/bench.yml` 的 `fx` 作业加 `trade-ageing.ts` 与 `insights.ts`，`trade-http` 作业加 `trade-settlement.ts` 与 `trade-adjustments.ts`，并加取 base 构建的步骤。`trade-http.ts` 不改。
- **不改**：`settlements`、`open_items`、`trade_actions` 的写入代码；契约、HTTP 路由、OpenAPI；`packages/web/`；AI 端点与载荷白名单。
- 与在途工作的冲突：任何带迁移的任务（D685）；改 `trade-reporting*.ts`、`insights-reads.ts` 的任务。AI-10 改的是单据存储，不碰投影，但迁移要串行。
- D695：不涉及网页打包。R3 只因迁移而需要。

## 手算夹具（验收 1、2 用）

公司本位币 CNY。一张 CNY 的 AR 发票：含税 1,130.00（净 1,000.00，税 130.00），记账日 2026-01-05，到期日 2026-01-31。之后按下列顺序插入（插入顺序 ≠ 日期顺序）：

1. 收款核销 400.00，日期 2026-02-10；
2. 贷项或调整动作，把剩余含税减少 100.00，日期 2026-03-05；
3. **倒签**收款核销 130.00，日期 2026-01-20。插入时 2 月、3 月的行都已存在。

**新表在第 3 步前后**（`event_count` 为累计结算条数 + 动作变更条数）：

| 月份 | 第 3 步前：含税余额 / `event_count` | 第 3 步后：含税余额 / `event_count` |
| --- | --- | --- |
| 2026-01 | 1,130.00 / 0 | 1,000.00 / 1 |
| 2026-02 | 730.00 / 1 | 600.00 / 2 |
| 2026-03 | 630.00 / 2 | 500.00 / 3 |

第 3 步只改这三行，不新增行，2 月与 3 月两行的余额和 `event_count` 都变。

**贸易报表、单项明细、账龄**（第 3 步后）：

| 截至 | 含税余额 | 账龄日 − 到期日 | 桶 | `historical_revision` |
| --- | --- | --- | --- | --- |
| 2026-01 | 1,000.00 | 0 | `notDue` | 2 |
| 2026-02 | 600.00 | 28 | `overdue1_30` | 3 |
| 2026-03 | 500.00 | 59 | `overdue31_60` | 4 |
| 不选月份 | 500.00 | 随今天变化，不断言 | — | 4 |
| 2025-12 | 不出现（记账日晚于截至日） | — | — | — |

**首页“需要关注”**（`GET /api/v1/insights?month=…`，该公司只有这一张未结项；首页不返回桶）：

| 月份 | 预期 |
| --- | --- |
| 2026-01 | 没有 `overdueReceivables:CNY` 卡（该项未逾期） |
| 2026-02，第 3 步前 | `overdueReceivables:CNY`：`count` 1，`amount` "730.00"，`top` 只有这一项，`dueDate` 2026-01-31，`amount` "730.00" |
| 2026-02，第 3 步后 | 同上，金额都为 "600.00" |
| 2026-03 | 同上，金额都为 "500.00" |

本位币单据不产生外币卡。净额与税额按核销与变更里给出的拆分逐项手算，写在测试注释里。

## 验收标准

1. **手算**：上面三张表逐格相同。新表断言第 3 步前后两列；报表首页、单项明细、账龄断言第二张表；首页“需要关注”断言第三张表。
2. **对照**：在 D797 夹具与一个混合夹具（AP/AR、外币、预付预收、贷项、反向、取消、旧账期初）上，对每一项、从最早记账月到最后事件月的每个月末，以及不选月份：新读取与原 SQL 的余额（gross/net/tax）、`historical_revision`、桶完全相同。
3. **全表一致**：在 2 的夹具上，新表的每一行都等于从来源表重算的结果；来源表里每一项在新表都有期初行。
4. **只由触发器写**：生产代码（`packages/*/src`）中没有对新表的 INSERT、UPDATE、DELETE，测试扫描源码断言。新表不加 no-update 触发器，因为维护触发器要更新后续月份的行。
5. **迁移**，按 D657 走两条带数据的升级路径（做法同 #616）。两条路径的夹具与基线分开：全链只管“起点数据能一路升上来”，逐值对照只在紧邻路径做（012 上跑不了现行报表 SQL，外币等列是后来的迁移加的）。
   - **全链**：起点数据为带数据的 012 库（`settlements`、`trade_actions`、`trade_action_items` 在 012 都已存在），含 AP/AR 发票、收付款核销、预付预收、贷项、反向、取消，含一条倒签核销，逐个经过后续迁移升到本迁移。断言：每次升级成功；`open_items`、`settlements`、`trade_actions`、`trade_action_items` 的行数与主键集合与 012 起点相同；新表与第 3 条的重算结果逐行相同。不比较全表哈希，也不拿 012 状态比报表读值。
   - **紧邻**：起点为紧邻的前一迁移（届时预计 034）的带数据库，夹具为第 2 条的混合夹具（另含外币与旧账期初）。基线在升级前、在该库上取：四张源表的全表哈希；用原投影 SQL（第 4 条保留的对照实现）读出每一项在每个月末与不选月份的余额、`historical_revision`、桶，存为测试基线。升级后：全表哈希与基线相同；新表与第 3 条的重算结果逐行相同；新读取路径的结果与基线逐项逐月相同。
   - 附加对照：空库全新安装的结构指纹与两条升级路径的终点相同。
   - 在 D797 夹具上记录回填耗时，预算 ≤ 60 s。
6. **读性能**：D797 夹具，月份 2027-01，4 次预热 + 24 个计量样本。

   | 基准与场景 | 计量边界 | 原有门槛 | 本任务的门槛 |
   | --- | --- | --- | --- |
   | 新 `bench/trade-ageing.ts` 的 `report-open-items-2027-01-first-100`（首页 100 条 + 合计） | PG-05 HTTP | 无（D797 规模实测 2.1–2.7 s） | 新增：p95 ≤ 1,000 ms |
   | 同上 `report-open-items-all-first-100`（不选月份） | PG-05 HTTP | 无 | 新增：p95 ≤ 1,000 ms |
   | 同上 `gl-reconciliation-2027-01` | PG-05 HTTP | 无 | 新增：p95 ≤ 1,000 ms |
   | `bench/insights.ts` 的 HTTP 列表与 Worker 上下文 | 同现有 | p95 ≤ 2,000 ms | 收紧：p95 ≤ 1,000 ms，并加入 `bench.yml` 的 `fx` 作业 |
   | `trade-http.ts` 的 `open-items-first-100`、`aging-current-100`、`historical-balances-2026-06`、`gl-reconciliation` 与各 `concurrent-*` | 同现有（它自己的夹具） | p95 ≤ 1,000 ms | 不变 |
   | `ai-interpret-trade.ts` 的各上下文 | 同现有 | D864 的相对门槛 | 不变 |

7. **写开销**：同一次运行里先跑未改动的 base 构建，再跑 head。新增的相对门槛一律为 head p95 ≤ base p95 × 1.1 + 50 ms。

   | 基准与场景 | 计量边界与样本 | 原有绝对门槛 | 本任务的门槛 |
   | --- | --- | --- | --- |
   | `trade-http.ts` 的 `ap-invoice-confirm-100`、`ar-invoice-confirm-100`（100 行发票过账） | HTTP，同现有 | p95 ≤ 2,000 ms | 原门槛不变，另加相对门槛 |
   | `trade-settlement.ts` 的 AP、AR `confirm`（一次核销 100 条未结项） | 服务层（`TradeDocumentService.confirmSettlement`，不经 HTTP），每个样本用夹具的新副本，4 + 24 | 无 | 新增相对门槛 |
   | `trade-adjustments.ts` 的动作确认（`TradeDocumentService.confirmAction`，写 `trade_action_items`） | 服务层，同现有，4 + 24 | 无 | 新增相对门槛 |

   `trade-http.ts` 没有核销写入场景，所以核销与动作的写开销在服务层计量；这两个基准加入 `bench.yml` 的 `trade-http` 作业，只加作业步骤，不改它们的计时边界与样本数。
8. **证据**：PR 正文贴第 6、7 条的原始 p95（base 与 head）、回填耗时，以及 bench 作业的运行编号。

## R3

不改界面，不需要截图。迁移合并后按 D685 跑 R3：对 R3 账套做一次升级，打开贸易报表、核对与首页，确认数字与升级前相同。
