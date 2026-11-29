# INV-08 库存基准与确定性夹具

- Sprint：S34（[库存设计 §11](../inventory-design.md#11-任务切片d653)）　依赖：INV-04（出库）、INV-05（存货核对）、INV-06（库存页 API），均已合并；基于 main `12f03ee`　分支：`lingshf-inv-08-inventory-bench`
- 冲突域（逐个列出文件，不加迁移）：
  - 新增（bench）：
    - `packages/infra/bench/inventory.ts`：S1–S6 场景与结果输出；
    - `packages/infra/bench/inventory-fixture.ts`：夹具的种子、锚点单据、商品复制与形状断言；
    - `packages/infra/bench/inventory-history.ts`：每个商品的移动计划、按 FIFO 写行、期望余额。
  - 改写（bench）：`packages/infra/bench/trade-http.ts`，只把已有的 `warmups`、`samples`、`machine`、`startProduction` 加上 `export`，供本基准复用，行为不变。
  - 共享单文件：`.github/workflows/bench.yml`，在 `trade-http` 之后加一个 `inventory` 任务。
  - **不涉及**：迁移、UI、`http/index.ts`、`App.tsx`、契约、`packages/core`、`packages/infra/src`、PR 快速测试套件。
- 类型：性能基准
- 优先级：P1（INV-AC-13）

## 现状（main `12f03ee`）

- INV-03/04 已实现库存发票的预览与确认，回执中带 `inventory` 块；INV-05 已把存货控制科目接入贸易核对；INV-06 已提供 `GET /api/v1/trade/inventory`（含 `asOf`）与 `GET /api/v1/trade/inventory/{product}/movements`。
- 每晚的 Bench（`.github/workflows/bench.yml`）已有 `trade-http` 任务：它在 100 万 GL 行的贸易夹具上启动生产进程，用 HTTP 计时，先热身 4 次、再采样 24 次，按 p95 与预算判定（`trade-http.ts` `summarizeTradeSamples`）。
- 库存方面还没有基准，也没有含库存的夹具。

## 设计决定（开发者，依据设计 §12、D652、R4）

1. **沿用 `trade-http` 的口径**：复用 `generateTradeFixture`（100 万 GL 行）、`startProduction`（生产进程，环回 HTTP/1.1 keep-alive），以及热身数、采样数和 `summarizeTradeSamples`。只把这几个符号导出，不复制代码。
2. **工作量与 §12 一致**：2,000 个库存商品，每个 100 条移动，共 200,000 条；结束时每个商品 10 个剩余层，共 20,000 个。
3. **夹具只写已经过 FIFO 纯函数计算的行**：每个商品按同一份计划（`movementPlan()`）生成移动。消耗与冲回由 `inventory-fifo.ts` 的 `receive`、`consume`、`restore`、`reverseReceipt` 计算，然后直接写库存三表。数据库触发器和外键照常启用，不能写出非法行。这些移动挂在两张锚点发票上（一张采购、一张销售，经服务过账），以满足外键。移动没有 GL 行，所以核对中存货行的 `glMinor` 为 0，差异等于负的子账。这一点按公式断言，不要求差异为 0。
4. **确定性**：id 用 `fixedId(n)`，日期和单价由序号算出（`800 + (7p + 13r) mod 400` 分）。不用随机数、当前时间或 `randomUUID`。经服务写入的种子（科目、商品、锚点发票）注入固定时钟 `SEED_CLOCK` 和顺序 id（`seedTools()`），夹具断言会检查商品配置历史和锚点凭证的时间都等于该时钟。被测的生产进程仍用真实时钟。核对场景固定 `month=2026-06`，不依赖运行当天的日期。
5. **场景顺序**：先跑读场景 S3–S6，让它们只读到生成的夹具；再跑 S1、S2。S2 每次先做一次不计时的预览，取得指纹，只对确认计时。
6. **每次采样都要校验结果**：解析契约，校验条数、余额、消耗层数和核对公式，防止返回错误数据却计为快速通过。
7. **只跑一轮**：`trade-http` 跑三轮是为了比较三次重复；这里六个场景各自已有 24 个样本，一轮就够判定。
8. **用户可见变化**：无。

## 导航与历史

不适用：不涉及页面。

## 范围

1. 确定性夹具与形状断言（三个新文件）。
2. 六个场景 S1–S6，以及输出 `artifacts/ci/inventory.json` 和 `artifacts/ci/inventory-fixture.json`。
3. `bench.yml` 中的 `inventory` 任务：沿用 `trade-http` 的门禁、安装步骤和工件上传。

## 入口参数与异常

不适用：基准没有入口参数。断言或预算失败时进程退出码为 1，JSON 中 `pass` 为 `false`。

## 不在范围

- PR 快速测试套件：按 §12，不加入；
- 期初库存（INV-D）与库存页 UI；
- 优化查询：如果某个场景超出预算，先报告，另开任务处理。

## 验收标准

来源：`node packages/infra/bench/inventory.ts` 的输出 `artifacts/ci/inventory.json`（下称 J），场景名与下表一一对应。每个场景热身 4 次、采样 24 次，p95 按 `summarizeTradeSamples` 计算。

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| INV-AC-13 S1 | 100 行销售发票预览（每行一个不同的商品、15 件，各跨两层，在 `inventory.lines` 中逐行断言 `issue` 且消耗 ≥ 2），p95 ≤ 2,000 ms | 基准 | 本机 + main 每晚 Linux Bench | J `S1-stock-invoice-preview-100` |
| INV-AC-13 S2 | 同规模发票确认，只对确认计时（含校验、事务与持久提交），回执带 100 行 `inventory`，p95 ≤ 2,000 ms | 基准 | 同上 | J `S2-stock-invoice-confirm-100` |
| INV-AC-13 S3 | 库存列表一页（100 行），数量和金额逐行等于夹具的期望当前余额，并有下一页游标，p95 ≤ 1,000 ms | 基准 | 同上 | J `S3-inventory-list-100` |
| INV-AC-13 S4 | 历史时点列表一页（`asOf=2026-03-31`），逐行等于截至该日的期望余额，p95 ≤ 1,000 ms | 基准 | 同上 | J `S4-inventory-list-as-of-100` |
| INV-AC-13 S5 | `SKU1000` 的移动账一页（100 条），末行的累计数量和金额等于期望当前余额，p95 ≤ 1,000 ms | 基准 | 同上 | J `S5-inventory-movements-100` |
| INV-AC-13 S6 | 含存货行的核对（`month=2026-06`）：每行满足 D25 公式；存货科目 1250 行直接断言夹具已知值：`glMinor`、`tradeGlMinor`、`openingGlMinor` 都为 0，子账等于夹具剩余层成本，差异等于负的子账（错误的非零 GL 会使采样失败），p95 ≤ 1,000 ms | 基准 | 同上 | J `S6-reconciliation-with-inventory` |
| 夹具 | 2,000 个商品、200,000 条移动（按种类计数）、20,000 个剩余层；剩余层成本等于子账；`foreign_key_check` 为空，`quick_check` 为 `ok` | 基准前置断言 | 同上 | `inventory-fixture.json` 的 `shape`（`assertInventoryFixture`） |
| 每晚运行 | `bench.yml` 的 `inventory` 任务运行本基准，并上传 `artifacts/ci/inventory*.json` | 工作流 | GitHub Actions | `.github/workflows/bench.yml` |

## 边界用例

| 情形 | 预期 | 来源 |
| --- | --- | --- |
| 移动含四种类型 | 每个商品都有入库、出库、入库冲回、出库冲回 | `movementPlan()`；形状断言按种类计数 |
| 历史时点在冲回之前 | `asOf` 余额包含当时的出库，不含之后的冲回 | S4 的期望值由带日期的移动累加 |
| 出库跨层 | 每次销售 15 件，层为 10 件，至少跨两层；同一商品第二次销售从部分消耗的层开始 | S1、S2 断言消耗 ≥ 2 |
| 预算判定 | 某个场景 p95 超出预算，则 `pass=false`，退出码为 1 | `summarizeTradeSamples` |

## 性能考虑

- 读场景使用 INV-06/05 的现有查询，本片不改查询。
- 生成夹具在一个事务内按步骤批量写入，并预编译语句；结束后执行 `ANALYZE` 和 `wal_checkpoint(TRUNCATE)`，与贸易夹具一致。
- 每晚任务的超时为 20 分钟，与 `trade-http` 相同。

## 可读性

口径按[路线图 §5 ①–⑥](../roadmap.md#5-团队流程)：

- **文件按职责拆分（②）**：计划与写行（`inventory-history.ts`）、种子与断言（`inventory-fixture.ts`）、场景与输出（`inventory.ts`）各一个文件，每个都不超过 300 行。每个函数只做一件事，例如 `applyReceipt`、`applyIssue`、`applyReversal`、`measure`、`measureReads`、`measurePosting`、`sale`。函数都在 80 行以内，嵌套不超过 3 层。
- **热点文件（③）**：无。`trade-http.ts`（665 行）只加了 4 个 `export`。
- **不重复（④）**：计时与汇总复用 `trade-http.ts`，FIFO 复用 `inventory-fifo.ts`；六个场景共用一个 `measure`，S3、S4 共用 `assertBalances`。
- **具名常量（⑤）**：预算 `READ_BUDGET_MS`、`POSTING_BUDGET_MS`，规模 `inventoryLoad`，以及页大小、销售行数、id 区段等，都用具名常量。
- **命名（①）**：场景名带编号和规模（如 `S3-inventory-list-100`），与验收表对应。
- **隐式依赖**：夹具依赖锚点单据满足移动的外键，依赖存货科目 1250 为 `INVENTORY` 控制科目。两者都在 `inventory-fixture.ts` 中生成，并在注释中说明原因。
- **注释（⑥）**：只写原因，例如为什么先跑读场景、为什么 S2 的预览不计时。

## 设计阶段质量项

- **UI**：`not_applicable`，不改页面。
- **功能边界**：`applicable`，只在临时目录中的新夹具上运行，不能指向用户账套。
- **性能计划**：`applicable`，即本片。
- **类型**：`applicable`，响应用契约解析，没有 `any`。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| AC-13 S1–S6、夹具 | `node packages/infra/bench/inventory.ts` | 本机（PR 中报告 p95）+ main 每晚 Bench 工件 | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries`、`npm run test:boundaries`、`npm run build` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源
- [x] 2 无冲突 PR（`bench.yml` 为共享单文件，只追加一个任务）
- [x] 3 依赖与 §11 一致（04、05、06 之后）
- [x] 4 新增 CSS：不适用
- [x] 5 转述保留了原文的限定条件（“各自单独计时”“不进 PR 快速套件”）
- [x] 6 共享单文件已列入冲突域（`bench.yml`）
- [x] 7 入口参数：不适用
- [x] 8 已通读改动条款的上下文（§10 AC-13、§11、§12）
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款已在实际 base 上试过
- [x] 12 页面行为：不适用
- [x] 13 已写“可读性”一节
- [x] 14 命令已在当前 base 上实跑
- [x] 15 门禁类验收：断言或预算失败即退出码 1
- [x] 16 Web 字节：不适用
