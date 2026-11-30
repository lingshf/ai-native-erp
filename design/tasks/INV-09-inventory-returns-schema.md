# INV-09 库存退货：迁移 023 与存储

- Sprint：S36（[计划](S36.md#invb-des-与-inv-b-开发)；[库存设计 §15](../inventory-design.md#15-inv-b-库存退货与贷项d696d707)）　依赖：INVB-DES 合并　建议分支：`inv-09-inventory-returns-schema`
- 冲突域（逐个列文件）：
  - 新增迁移：`packages/infra/migrations/sqlite/023-inventory-returns.sql`（S36 唯一迁移，D685）；
  - 迁移执行器：`packages/infra/src/storage/migrations.ts`（`filenames` 加 023；`rebuildingParent` 泛化为“迁移文件 → 被重建的父表”；`inventoryNames` 加入新索引与触发器）；
  - 存储：`packages/infra/src/storage/inventory-writes.ts`（写退货移动、退货层、采购退货消耗与两种冲回）、`inventory-repository.ts`（后续单据查询，`:30-42`）、`inventory-rows.ts`（行映射加 `credit_id`、`source_sequence`）、`trade-reporting-inventory.ts`（子账两个分支加新种类）；
  - 端口：`packages/core/src/application/trade-inventory-repository.ts`（只加方法签名，不加业务逻辑）；契约 `packages/core/src/contracts/inventory.ts`（种类枚举 `:20` 一带加四种）；
  - 新增测试：`packages/infra/test/inventory-returns-migration.test.ts`、`packages/infra/test/inventory-returns-storage.test.ts`；`scripts/test-shard-weights.json` 追加两行（与其他改权重的切片按合并顺序串行）；
  - 受影响的 e2e 断言：无（不改页面）。检索：`git grep -n "receipt_reversal" -- packages/web/test packages/infra/test/http` 只有库存页种类标签的现有断言，必须继续成立；
  - 受影响的文档：无用户文档变化（新种类的标签与说明由 INV-12 写）；`docs/flows/inventory-flow.md` 由 Knowledge Lead 在 S36 收尾时补“退货”一段；
  - **不涉及**：领域舍入（INV-10）、贷项命令与过账（INV-11）、页面（INV-12）、`021-inventory.sql`（已合并迁移不改）。
- 类型：迁移 + 存储
- 优先级：P1（INV-B 的前置；INV-AC-22、INV-AC-30）

## 现状（main `9d19c98`）

- 移动表、层表、消耗表与触发器见 `packages/infra/migrations/sqlite/021-inventory.sql:38-120`：种类只允许四种（`:41`）；层只能由 `receipt` 建立（`:85-92`）；消耗只能挂在 `issue` 上（`:109-115`）。
- 迁移在 `BEGIN IMMEDIATE` 中运行，外键开启；重建被引用的父表靠 `rebuildingParent`（`packages/infra/src/storage/migrations.ts:480-500`），目前只对 021 / `trade_products` 生效（`:117`、`:510-511`）。
- 结构核对按对象名单与指纹判定（`migrations.ts:418-458`）；名单变化不加入时会报 `SCHEMA_MISMATCH`。
- 后续单据查询只看 `receipt`、`issue`，按 `document_id` 分组，用 `m.document_id<>?` 排除自身（`packages/infra/src/storage/inventory-repository.ts:30-42`）。
- `source_sequence` 将是单列外键，只证明目标行存在；同一发票号、商品号、行号可以出现在不同公司。
- 子账查询的两个分支（`packages/infra/src/storage/trade-reporting-inventory.ts:6-22`）只认四种。

## 设计决定（产品负责人）

按 [§15.4](../inventory-design.md#154-种类schema-与迁移-023d699d700)（D699、D700）、[§15.7](../inventory-design.md#157-取消与依赖d702)（D702）、[§15.9](../inventory-design.md#159-核对历史与重放d705)（D705）：

1. 023 以 12 步重建 `inventory_movements`：先删层与消耗的两个触发器，再建新表、复制、删旧表、改名，重建索引与全部触发器；层表与消耗表不重建。草案见 §15.4，约束逐项对照见同节表格。
2. 执行器：`rebuildingParent` 的参数改为被重建的表名，由“迁移文件 → 表名”的映射决定（021 → `trade_products`，023 → `inventory_movements`）；之后检查该表与全部引用它的子表 `foreign_key_check` 为空，否则整个迁移事务回滚（沿用 `:480-487` 的注释口径）。
3. 存储写入：
   - `sales_return`：写移动，再写层（剩余 = 原始）；
   - `purchase_return`：写移动、写消耗（层 = `source_sequence`），再扣减该层剩余；
   - `purchase_return_reversal`：写冲回移动，并把消耗量与成本加回原层；
   - `sales_return_reversal`：写冲回移动，并把退货层剩余清零（前提：剩余 = 原始，否则抛存储错误，应用层已先由 R6 拒绝）。
4. 后续单据查询：候选移动只限原始过账与两种退货：`m.kind IN ('receipt','issue','purchase_return','sales_return')`，再用现有 `NOT EXISTS` 剔除已被冲回的行。四种冲回行本身永远不是候选（它们的 `credit_id` 与被冲回的退货相同，若留作候选，逆序取消 R2 后，R2 的冲回行仍会形成“贷项组 R2”，取消 R1 仍被挡住）。按 `coalesce(credit_id, document_id)` 分组，返回 `{documents, credits}` 两组 id。端口参数 `documentId` 改为带类型的自身组 `self: {kind:"document"|"credit", id}`：发票自身排除 `NOT (m.credit_id IS NULL AND m.document_id=?)`，贷项自身排除 `m.credit_id IS NOT ?`（§15.7）。不得沿用 `m.document_id<>?` 排除贷项，否则同一发票的后续贷项会被漏掉。
7. 来源一致触发器检查来源与新行同 `company_id`（§15.4 D699）；冲回的同公司约束（`021-inventory.sql:63`）原样保留。
5. 子账查询：层分支加 `sales_return` +、`sales_return_reversal` −；消耗分支加 `purchase_return` −、`purchase_return_reversal` +。
6. 销售退货的累计已退量按 `source_sequence` 索引读取，未取消的（没有被冲回的）才计入。

用户可见变化：无（只改 schema 与存储；新种类在 INV-11 合并前不会被写入）。

## 导航与历史

不适用：不改页面。

## R3 对话框

不适用：不涉及浏览器取证。

## 夹具时间与 ID

迁移测试与存储测试的夹具沿用 `packages/infra/test/support/inventory-fixture.ts`：日期由参数传入固定值，ID 由计数器 `fixedId(n)` 生成。新增的退货夹具函数签名写成 `seedInventoryReturn(db, { date, nextId })`，由测试传入固定日期与计数器。证据：同一参数两次生成的账套，对 `inventory_movements`、`inventory_layers`、`inventory_consumptions` 按主键排序导出后的 SHA-256 相同，PR 正文附命令与完整哈希。

## 范围

1. 迁移 023 与执行器泛化。
2. 存储写入、读取与行映射。
3. 后续单据查询与子账查询。
4. 契约种类枚举。

## 入口参数与异常

不新增 HTTP 参数。存储层的异常：违反新约束时由 SQLite 抛错，映射为现有 `StorageError`；不新增错误码。

## 不在范围

- 成本计算与舍入（INV-10）；
- 贷项命令、过账、指纹（INV-11）；
- 页面与文案（INV-12）。

## 验收标准

来源文件：`packages/infra/test/inventory-returns-migration.test.ts`（下称 M），`packages/infra/test/inventory-returns-storage.test.ts`（下称 S）。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1a（INV-AC-30） | 从 020 起全链升级到 023（020 尚无库存表，021 才创建）：业务与外键断言——所有引用商品的表（含报价行）行数与 `product_id` 不变；三张库存表以 023 结构存在；`PRAGMA foreign_key_check` 为空（D657） | 集成测试 | Linux CI + Windows 本机 | M 新增 `D657 full chain from 020` |
| 1b（INV-AC-30） | 从 022 起紧邻升级到 023，种子含非空库存（收货、出库、冲回及其层与消耗）：保真断言——三张库存表行数、每行 `sequence`/`kind`/`quantity_micros`/`cost_minor` 与升级前相同；`PRAGMA foreign_key_check` 为空 | 集成测试 | Linux CI + Windows 本机 | M 新增 `D657 adjacent from 022 keeps stock` |
| 2（INV-AC-30） | 每条新约束各一正一负：种类、`credit_id` 必填性、`source_sequence` 必填性、来源一致触发器、冲回 CASE、层触发器、消耗触发器；另加跨公司负例：两家公司有相同发票号、商品号、行号，退货的 `source_sequence` 指向另一公司的移动时被拒，无写入 | 集成测试 | Linux CI | M 新增 `023 constraints …`、`023 return source other company` |
| 3 | 迁移中途失败（测试替身让复制后抛错）时整个事务回滚，版本仍为 022，表结构与数据不变 | 集成测试 | Linux CI | M 新增 `023 rolls back` |
| 4（INV-AC-22） | 子账：依次写入采购退货、销售退货及两种冲回后，每一步当前口径与各日期上，子账等于从层与移动独立重算的按科目余额 | 集成测试 | Linux CI | S 新增 `subledger includes returns` |
| 5（INV-AC-23） | 后续单据查询：退货移动按贷项归组，返回 `credits`；已冲回的不返回；同一发票两笔退货 R1、R2，以 `self={credit,R1}` 查询返回 R2；冲回 R2 后同一查询返回空（R2 的冲回行不是候选），以 `self={document,发票}` 查询不把该发票的未冲回退货当作自身排除 | 集成测试 | Linux CI | S 新增 `later groups include credits`、`later groups typed self` |
| 6 | 回归：现有库存迁移、存储、核对测试全部通过 | 集成测试 | Linux CI | `inventory-migration.test.ts`、`inventory-storage.test.ts`、`trade-reporting-inventory.test.ts` |

## 性能考虑

- **规模**：沿用 D652 工作量（200,000 移动），`packages/infra/bench/inventory-fixture.ts`。
- **迁移耗时**：12 步重建是一次 `INSERT … SELECT`，与移动数成线性；预算“待实测”，INV-09 在 PR 正文附 200,000 移动夹具上的迁移耗时原文，超过 10 s 时报 TL 再定。
- **索引**：新增两个部分索引（§15.4）；后续单据查询仍走 `product_date` 索引。
- **查询次数**：每次退货写入为常数次语句，不逐行查询。
- **前端开销**：不适用。

## 可读性

口径按[路线图 §5 ①–⑥](../roadmap.md#5-团队流程)：

- **热点文件**：`packages/infra/src/storage/migrations.ts`（实测行数在开工时贴 `wc -l` 原文），本任务净增 ≤ 40 行；`inventory-writes.ts` 若超过路线图 ③ 的热点线，退货写入放新文件 `inventory-return-writes.ts`。
- **结构**：新函数 ≤ 80 行，嵌套 ≤ 3 层；四种写入各一个函数，不写大分支函数。
- **迁移文件**：每段前写一行注释说明对应 §15.4 的哪一项。

## 设计阶段质量项

- **UI**：`not_applicable`。只改 schema 与存储，无页面引用；种类标签由 INV-12 加。
- **功能边界**：`applicable`。存储只按应用层给定的计划写入，不计算成本；约束由 schema 保证。
- **性能计划**：`applicable`。迁移耗时实测（见上）；读写路径见“性能考虑”。
- **类型**：`applicable`。TS 原生类型；行映射新增字段为 `string | null` / `number | null`。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–5 | `npx vitest run packages/infra/test/inventory-returns-migration.test.ts packages/infra/test/inventory-returns-storage.test.ts` | 本机 + CI | QA |
| 6 | `npx vitest run packages/infra/test/inventory-migration.test.ts packages/infra/test/inventory-storage.test.ts packages/infra/test/application/trade-reporting-inventory.test.ts` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries`、`npm run test:boundaries`、`npm run build` | 本机 + CI | Reviewer |

新增测试文件附 vitest 汇总行原文；迁移夹具每文件准备一次（`beforeAll`）；单个用例 > 2 s 写明原因，不加超时或重试。

## 设计自查

- [x] 1 事实断言有来源（见“现状”）
- [x] 2 无进行中的冲突 PR（S36 泳道：REFAC-44/45 写入域不相交）
- [x] 3 依赖与 [§15.16](../inventory-design.md#1516-切片) 一致
- [x] 4 新增 CSS：不适用
- [x] 5 转述带原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：不新增
- [x] 8 已通读 §5、§6、§15 与 D646–D662
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款：D657 两条路径的测法沿用 INV-01a（`inventory-migration.test.ts`），已存在
- [x] 12 受影响的 e2e：无（见冲突域检索）
- [x] 13 “可读性”一节列出热点与净增
- [x] 14 命令已在 `9d19c98` 上可运行（开发开工时在实际 base 上重跑并贴输出）
- [x] 15 门禁“无法判定”按失败处理
- [x] 16 测试满载耗时要求已写
- [x] 17 预算不矛盾；chunk 归属：不进打包产物
- [x] 18 设计阶段质量项四项已填
- [x] 19 每条验收有证据类型与平台；受影响文档已列同步时点
- [x] 20 合并后检查：无
- [x] 21 PR 正文附“断言 → 来源”
- [x] 22 无钉版本
- [x] 23 证据要求逐条写明
- [x] 24 跨文件验收：不适用（单一写入域）
- [x] 25 界面内跳转：不适用
- [x] 26 R3 对话框：不适用
- [x] 27 夹具时间与 ID：已写注入点
