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
  - 派工时没有别的迁移在途（D685）。AI-10 占 034，本任务的迁移号在派工时取，按当前顺序预计为 035，与 AI-10 串行。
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
- bench：新增 `packages/infra/bench/trade-ageing.ts`，加入 `.github/workflows/bench.yml` 的 `fx` 作业；`trade-http.ts` 只读其结果，不改计时边界与样本数。
- **不改**：`settlements`、`open_items`、`trade_actions` 的写入代码；契约、HTTP 路由、OpenAPI；`packages/web/`；AI 端点与载荷白名单。
- 与在途工作的冲突：任何带迁移的任务（D685）；改 `trade-reporting*.ts`、`insights-reads.ts` 的任务。AI-10 改的是单据存储，不碰投影，但迁移要串行。
- D695：不涉及网页打包。R3 只因迁移而需要。

## 手算夹具（验收 1、2 用）

一张 AR 发票：含税 1,130.00（净 1,000.00，税 130.00），记账日 2026-01-05，到期日 2026-01-31。之后依次插入（插入顺序 ≠ 日期顺序）：

1. 收款核销 400.00，日期 2026-02-10；
2. **倒签**收款核销 130.00，日期 2026-01-20（在第 1 条之后插入）；
3. 贷项或调整动作，把剩余含税减少 100.00，日期 2026-03-05。

| 截至 | 含税余额 | 账龄日 − 到期日 | 桶 | `historical_revision` |
| --- | --- | --- | --- | --- |
| 2026-01 | 1,000.00 | 0 | `notDue` | 2 |
| 2026-02 | 600.00 | 28 | `overdue1_30` | 3 |
| 2026-03 | 500.00 | 59 | `overdue31_60` | 4 |
| 不选月份 | 500.00 | 随今天变化，不断言 | — | 4 |
| 2025-12 | 不出现（记账日晚于截至日） | — | — | — |

净额与税额按核销与变更里给出的拆分逐项手算，写在测试注释里。

## 验收标准

1. **手算**：上表每一行，报表首页、单项明细、账龄、首页“需要关注”的金额与桶都与手算相同；倒签插入后，二月、三月的行被同步更新。
2. **对照**：在 D797 夹具与一个混合夹具（AP/AR、外币、预付预收、贷项、反向、取消、旧账期初）上，对每一项、从最早记账月到最后事件月的每个月末，以及不选月份：新读取与原 SQL 的余额（gross/net/tax）、`historical_revision`、桶完全相同。
3. **全表一致**：在 2 的夹具上，新表的每一行都等于从来源表重算的结果；来源表里每一项在新表都有期初行。
4. **只由触发器写**：生产代码（`packages/*/src`）中没有对新表的 INSERT、UPDATE、DELETE，测试扫描源码断言。新表不加 no-update 触发器，因为维护触发器要更新后续月份的行。
5. **迁移**，按 D657 走两条升级路径：空库全新安装与从上一迁移带数据升级（含 2 的混合夹具）结构指纹相同；升级后的新表与第 3 条的重算结果逐行相同。在 D797 夹具上记录回填耗时，预算 ≤ 60 s。
6. **读性能**：D797 夹具，月份 2027-01，PG-05 的 HTTP 边界，4 次预热 + 24 个计量样本。
   - 贸易报表首页 100 条 + 合计，选月份与不选月份各一项：p95 ≤ 1,000 ms；
   - GL 核对：p95 ≤ 1,000 ms；
   - `GET /api/v1/insights`：p95 ≤ 1,000 ms，Worker 上下文 p95 ≤ 1,000 ms；
   - AI-06 的各上下文仍满足 D864 的相对门槛。
7. **写开销**：`trade-http.ts` 的 AP/AR 发票过账与收付款核销场景，同一次运行中 head p95 ≤ 未改动 base 构建 p95 × 1.1 + 50 ms，原有 1,000 ms 绝对门槛仍通过。
8. **证据**：PR 正文贴第 6、7 条的原始 p95（base 与 head）、回填耗时，以及 bench 作业的运行编号。

## R3

不改界面，不需要截图。迁移合并后按 D685 跑 R3：对 R3 账套做一次升级，打开贸易报表、核对与首页，确认数字与升级前相同。
