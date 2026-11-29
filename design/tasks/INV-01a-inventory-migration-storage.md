# INV-01a 库存迁移与库存三表存储读写

- Sprint：S34（[库存设计 §11](../inventory-design.md#11-任务切片d653)）　依赖：实际 base 上的最新迁移（main `0143ce1` 为 020；若 QUO-01 先合并则为报价迁移，D657）　建议分支：`inv-01a-inventory-storage`
- 冲突域（逐个列文件）：
  - 新增：`packages/infra/migrations/sqlite/021-inventory.sql`（编号按合并顺序取，见“设计决定 2”）；`packages/infra/src/storage/inventory-rows.ts`、`inventory-writes.ts`、`inventory-reads.ts`；测试 `packages/infra/test/inventory-migration.test.ts`、`inventory-storage.test.ts` 与 `test/support/inventory-fixture.ts`；
  - 共享单文件：`packages/infra/src/storage/migrations.ts`（文件名列表、`inspectSchema` 期望对象、库存迁移的外键处理）；`scripts/test-shard-weights.json`（只追加两个新测试文件的权重）；
  - 测试辅助：`packages/infra/test/support/trade-invoice-list-fixture.ts` 的 `copyLedgerRows` 改为按列复制（新 `trade_products` 多两列，旧 `SELECT *` 复制会失败；见“范围 5”），并新增 `ledgerAtVersion`（与 `ledgerAt017/018/019` 共用同一停止逻辑）；`packages/infra/test/support/legacy-fixture.mjs` 的 `manifest.ledgers` 改为同时写出两个键的字面量（由 `snapshotLedger` 生成），让 CI preflight 推断出完整类型（评审 1：原先推断为 `{}`，新夹具传给 `LegacyImportSnapshot` 时报 TS2345；不改基线、不放宽类型）；
  - 已有测试（新列使其断言失效，只改写法、不改意图）：`packages/infra/test/http/trade-master.test.ts` 的 `INSERT … SELECT` 改为写明目标列；`packages/infra/test/application/trade-documents.test.ts` 的 TINV-09 V7（019→最新）迁移数改用 `latestMigrationVersion`，逐行不变按升级前的列比较（新列由 INV-AC-1 单独断言）；
  - **不涉及**：商品存储映射 `packages/infra/src/storage/trade-master.ts` 与任何 core 契约 / 领域类型（归 INV-01b、INV-02）；HTTP、Web、过账流程。
- 类型：存储（迁移 + 存储模块）
- 优先级：P1（INV-01b、03、04 的前置）

## 现状（main `0143ce1`）

- 最新迁移 `020-trade-order-invoicing-credits.sql`（`packages/infra/src/storage/migrations.ts:85-106` 共 20 个文件）。
- `trade_products` 定义在 `009-trade-master.sql:74-94`：`type IN ('expense','service')`，无存货 / 销货成本列；以外键引用它的表：`trade_order_lines`（`010-trade-documents.sql:32`）、`trade_document_lines`（`010:100`）。没有触发器或视图引用 `trade_products`（`git grep -n trade_products -- packages/infra/migrations` 只命中上述四行）。
- **执行器在外键开启、事务之中运行迁移**：`sqlite.ts:202` 在 `inspectSchema` 之后执行 `PRAGMA foreign_keys = ON`；`core.ts:58-63` 取连接后 `begin()`（`BEGIN IMMEDIATE`）再 `migrateConnection`；`legacy-import.ts:712-717` 相同。SQLite 在事务内忽略 `PRAGMA foreign_keys=OFF`，所以 §7 假设的“重建时外键关闭”在本执行器中不成立。
- **试跑**（node:sqlite，外键开启、`BEGIN IMMEDIATE` 内，父表 `p` 被子表 `c` 引用；即设计自查 11）：
  1. §7 原顺序（建新表 → 复制 → 删旧表 → 改名）：`DROP TABLE p` 报 `FOREIGN KEY constraint failed`；
  2. 同顺序加 `PRAGMA defer_foreign_keys=ON`：`COMMIT` 时报同一错误（改名不会抵消删表时累计的延迟违约）；
  3. `defer_foreign_keys=ON` 后：复制到临时表 → 删旧表 → 用新定义建同名表 → 重建索引 → 从临时表按列插回 → 删临时表：`COMMIT` 成功，`foreign_key_check` 为空，`defer_foreign_keys` 在提交后自动回到 0；
  4. 第 3 种顺序里故意少插回一行：`foreign_key_check` 报出该子行，`COMMIT` 失败，整笔回滚。

  结论：按 §7 最后一条（D657），先在执行器里为库存迁移补外键处理，不改 schema 方案。

## 设计决定（产品负责人）

1. schema 按 [§3](../inventory-design.md#3-领域模型)、[§7](../inventory-design.md#7-迁移与-schemad644)（D644、D655）。
2. **编号**（D654、D657）：送审前 `git fetch` 并按实际 base 取下一个号；报价迁移已合并则 rebase 改号，前序随之变为报价迁移。代码与测试不写死编号：`inspectSchema` 用 `filenames.indexOf(库存迁移)+1`（同 014 的写法），导出为 `inventoryMigrationVersion`；测试的紧邻路径从 `inventoryMigrationVersion - 1` 起，全链路径从 020（TINV-09）起，均由 `ledgerAtVersion` 建库。
3. **执行器外键处理**（D657）：即 D657 要求的先补执行器。只对库存迁移，在脚本前 `PRAGMA defer_foreign_keys=ON`，脚本后对 `trade_products` 及所有以外键引用它的表逐个 `PRAGMA foreign_key_check(<表>)`，非空即抛 `StorageError("SCHEMA_MISMATCH")`（整笔回滚），再把 `defer_foreign_keys` 复位。迁移脚本内按“试跑 3”的顺序重建；与 §7 写的 12 步顺序不同，原因见“现状”试跑 1、2，PR 正文写明。
   - **复位行为**（评审 3，在仓库锁定的 better-sqlite3 13.0.3 / SQLite 3.53.4 上试跑）：A 未修复的延迟违约在 `COMMIT` 时失败，之后 pragma 为 0；B 已修复的违约正常提交，`COMMIT` 自动把 pragma 复位为 0；C 开启期间，同一事务里后续的坏外键语句也被延迟、不立即报错；D 未修复违约后执行 `defer_foreign_keys=OFF`，`COMMIT` 成功——设置该 pragma 会丢弃已累计的延迟违约；E 复位后，坏外键语句立即被拒。
   - 结论：`migrateConnection` 把所有待执行迁移放在同一事务，SQLite 只在 `COMMIT` 时复位，所以显式复位必须保留，否则后续迁移都在延迟检查下运行（C）；又因复位会丢弃违约（D），检查必须在复位之前。检查能覆盖脚本可能造成的全部违约：开启前的语句都是立即检查；脚本只写 `trade_products` 与无外键的临时表，新库存表为空；对 `trade_products` 及所有引用它的表做 `foreign_key_check` 即覆盖全部。测试在库存迁移登记 `schema_migrations` 时读取该 pragma，断言为 0（去掉复位后读到 1）。
4. 存储模块只提供读写原语，不含 FIFO 计算与过账编排（INV-03/04）；行类型在 infra 内部定义，不导出到 core。
5. **用户可见变化**：无。
6. **按发票读移动的索引**（评审 2，TL 决定）：在本迁移加 `inventory_movements_document(company_id,document_id,sequence)`，避免日后再开迁移。三个读原语都用 `EXPLAIN QUERY PLAN` 断言：只有一行 `SEARCH`、无 `USE TEMP B-TREE FOR ORDER BY`。FIFO 取层改为 `INDEXED BY inventory_layers_open`，同 TORD-05（`trade-document-order-page.ts:19-24`）：没有 ANALYZE 统计时，SQLite 默认选主键 `(company_id,sequence)`，会扫完该法人全部层；试跑确认 ANALYZE 后才会选部分索引，而本仓库运行时不做 ANALYZE。

## 导航与历史

不适用：不改页面。

## 范围

1. 库存迁移：重建 `trade_products`（§7 第 1 项的约束，新列 `inventory_account`、`cogs_account`，其余列与顺序不变，重建 `trade_products_name`）；新建 `inventory_movements`、`inventory_layers`、`inventory_consumptions` 与 §7 第 2 项的两个索引，以及按发票读移动的 `inventory_movements_document`（设计决定 6）；触发器：移动与消耗只插入；层不可删、只能改剩余两列；层须对应同商品、同数量、同成本的 `receipt` 移动；消耗须指向 `issue` 移动且科目等于所耗层的科目。
2. `migrations.ts`：文件名列表、`inspectSchema` 期望对象、设计决定 3 的外键处理。
3. `inventory-rows.ts`（行类型与行映射）、`inventory-writes.ts`（插入移动 / 层 / 消耗、更新层剩余）、`inventory-reads.ts`（按发票取移动、按 FIFO 取在库层、按移动取消耗）。
4. 测试：INV-AC-1 两条路径；存储往返、FIFO 次序与触发器拒绝。
5. `copyLedgerRows` 按目标表的列复制，并断言源库多出的列（新 `trade_products` 两列）全为 NULL，避免静默丢数据。

## 入口参数与异常

不适用：不涉及 URL、查询或路径参数。

## 不在范围

- 商品映射与主数据界面（INV-01b、INV-07）；FIFO 计算、过账、取消、重放（INV-02–05）。
- 回填数据：迁移不改任何已有行。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| INV-AC-1 | 全链升级（020 起，经实际 base 上全部迁移）与紧邻升级（实际前序起只执行库存迁移）后：`foreign_key_check` 为空、`integrity_check` 为 `ok`；`trade_products`、`trade_config_history` 逐行不变（新列为 NULL）；所有引用商品的表（`pragma_foreign_key_list` 动态找出）行数与 `product_id` 逐行不变。两条路径都含真实过账夹具与 `legacy_import` 夹具 | 集成测试 | Linux CI | [§10](../inventory-design.md#10-验收标准) |
| 01a-2 | 引用商品的行缺失父商品时，库存迁移整笔回滚，库停在前序版本 | 集成测试 | Linux CI | 设计决定 3 |
| 01a-3 | 存储往返、FIFO 次序（按顺序号、跳过剩余为 0 的层）、触发器拒绝（改 / 删移动与消耗、改层身份列、删层、层无对应入库、消耗科目不符或指向非出库移动） | 集成测试 | Linux CI | 范围 1、3 |
| 01a-4 | 按发票取移动、FIFO 取层、按移动取消耗的查询计划各为一行 `SEARCH`，分别走 `inventory_movements_document`、`inventory_layers_open` 与消耗表主键，无临时排序 | 集成测试（`EXPLAIN QUERY PLAN`） | Linux CI | 设计决定 6 |
| 01a-5 | 库存迁移之后，同一迁移事务内 `defer_foreign_keys` 已复位为 0 | 集成测试 | Linux CI | 设计决定 3 |

## 性能考虑

迁移一次性执行，复制 `trade_products`（每法人通常数百行）；新表为空。FIFO 取层由部分索引支持（`INDEXED BY`），按发票取移动由 `inventory_movements_document` 支持，均由查询计划测试守住（01a-4）；读路径的耗时预算属 INV-AC-13（INV-08 测量），本任务不测。

## 可读性

- **热点文件**（路线图 §5 ③，> 800 行）：`packages/infra/test/application/trade-documents.test.ts`（4735 行）只做适配，+35 / −5：新增 `columnLists`（13 行）并给 `rowsByTable` 加可选列参数，一处断言改用 `latestMigrationVersion`；不新增用例。其余已有文件都不是热点——`migrations.ts` 462 行、`trade-invoice-list-fixture.ts` 273 行、`trade-master.test.ts` 766 行（`git show 0143ce1:<文件> | wc -l`）。
- **结构要求**：外键处理抽成 `migrations.ts` 内的独立函数，常量命名（库存迁移文件名、重建的表名）；`migrateConnection` 只加一处调用。存储三模块各管一事（行映射 / 写 / 读），行映射复用 `trade-document-rows.ts` 的 `int`、`str`。测试中的“截至某迁移”与“逐表快照”放进 `test/support/inventory-fixture.ts`，两条路径共用，不复制。
- **验收**：PR 正文“可读性”按路线图 §5 ①–⑥ 填写，列出 > 60 行的函数与改动文件的 numstat。

## 设计阶段质量项

- **UI**：`not_applicable`——不改页面与契约，无页面引用新表，不在任何页面预算路径上。
- **功能边界**：`applicable`——迁移只改 schema；存储模块只做单表读写，调用方（INV-03/04）负责事务与 FIFO；失败以 `StorageError` 抛出，由现有事务回滚。
- **性能计划**：`not_applicable`——迁移一次性、新表为空；读路径预算由 INV-AC-13 覆盖。
- **类型**：`applicable`——新 TS 文件用原生类型。

## 证据要求

| 验收 | 证据类型 → 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| INV-AC-1 | `npx vitest run packages/infra/test/inventory-migration.test.ts`；PR 正文附两条路径的 `foreign_key_check` / `integrity_check` 原文（测试打印） | 本机 + CI 成功 run | QA |
| 01a-2 | 同上文件的回滚用例 | 同上 | QA |
| 01a-3、01a-4 | `npx vitest run packages/infra/test/inventory-storage.test.ts` | 同上 | QA |
| 01a-5 | `inventory-migration.test.ts` 的复位用例；变异：去掉复位后失败（读到 1） | 同上 | QA |
| 全部 | `node scripts/slot/preflight.mjs --root .`、`npm run check`、`npm run typecheck`、`npm run check:boundaries`、`npm test`、`npm run build` 汇总行原文 | 本机 + CI | Reviewer |

- 送审前按实际 base 确认编号与前序，PR 正文写出 `git log --oneline origin/main -1` 与迁移目录列表。
- 测试满载耗时：昂贵夹具（真实过账库、legacy 库）每文件建一次（`beforeAll`，超时放宽到 120 s / 60 s，满载全量下默认 15 s 不够）；附 vitest 汇总行；单例 > 2 s 写原因。实测（单独运行）：每例 < 0.6 s；全量满载时 legacy 源用例曾到 2.5–4 s，原因是先按版本建新库，再把对账后的 legacy 库逐表复制进去（导入行只能在运行状态为 `importing` 时写入，故先在临时副本上置状态再复制）。权重估计：`inventory-migration.test.ts` 9000、`inventory-storage.test.ts` 3000。
- legacy 源复制：对账确认后的库 `VACUUM INTO` 临时文件，在其上把运行状态置回 `importing` 以满足 014 的导入触发器，复制后在目标库恢复原状态。
- 不需要真实 Chrome：不改页面与构建产物。

## 设计自查（推送前勾选，路线图 §5 设计文档自查 1–14，另加可读性一项）

- [x] 1 事实断言有来源
- [x] 2 涉及进行中的 PR 已用 `gh pr diff` 对照（QUO-01 尚无 PR；送审前复查）
- [x] 3 依赖列与泳道说明一致
- [x] 4 新增 CSS：不适用
- [x] 5 转述带上原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：不适用
- [x] 8 改动条款已通读上下文（§7 顺序差异写在设计决定 3）
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款已在实际 base 上试过（“现状”试跑 1–4）
- [x] 12 不改页面行为
- [x] 13 “可读性”一节列出热点文件与净增
- [x] 14 命令已在当前 main 实跑
- [x] 15 门禁类验收：测试失败即失败，无“无法判定”分支
- [x] 16 已写满载耗时要求；不涉及 Web 字节
