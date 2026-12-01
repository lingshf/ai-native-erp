# INV-14 盘点：迁移 0NN 与存储

- Sprint：S37 及以后（[库存设计 §16](../inventory-design.md#16-inv-c-盘点与调整d750d765)；开发排期由 TL 定，D684）　依赖：INV-09–INV-13 全部合并　建议分支：`inv-14-stocktake-schema`
- 冲突域（逐个列文件）：
  - 新增：`packages/infra/migrations/sqlite/0NN-inventory-counts.sql`（按合并顺序取号，D685）、`packages/infra/src/storage/inventory-counts.ts`；
  - 修改：`packages/infra/bench/inventory-fixture.ts`（`cloneStockProducts` 的 INSERT 列出目标列并带上两新列，`:152-166`；否则加列后 bench 失败）、`packages/infra/src/storage/migrations.ts`（父表映射、`inventoryNames`、`filenames`）、`inventory-repository.ts`（后续组）、`inventory-page.ts`（左连接、符号）、`inventory-rows.ts`（`documentId` 可空、盘点列）、`trade-reporting-inventory.ts`（子账分支）、`inventory-writes.ts`（写盘点移动）；
  - 新增测试：`packages/infra/test/storage/inventory-counts-migration.test.ts`、`packages/infra/test/storage/inventory-counts.test.ts`；`scripts/test-shard-weights.json` 追加两行；
  - 受影响的 e2e 断言：无；受影响的文档：无；
  - 有界外溢（D786）：类型，加运行时 schema 与显示的兼容改动，因为所需的行类型与 DTO 在 core。范围：Zod 枚举加盘点种类、三个字段放宽为可空、盘点行的显示、4 个种类文案。现有发票行照旧解析、显示不变——
    - core `application/inventory.ts`、`application/trade-inventory-repository.ts`：盘点移动种类，发票相关字段可空，`countId`、`countLineNo`、`countNumber`，组种类 `"count"`，`laterCounts`；现有移动构造处补空的盘点字段；
    - core `contracts/inventory.ts`（运行时 Zod schema）：种类枚举加盘点种类，`documentId`、`side`、`externalNo` 可空，`countId`、`countNumber`；
    - web `inventory-movements.tsx`（没有单据的行显示盘点单号，不加链接）、`ui/inventory-labels.ts`（4 个种类文案）；
  - **不涉及**：`packages/infra/src/http/`、`packages/infra/bench/inventory.ts`；core、web 除上面列出的外溢外不改。
- 类型：迁移 + 存储
- 优先级：P1（唯一加迁移的切片）

## 现状（main `c03abc8`，INV-09 合并后以 023 为准）

- 移动表 `document_id`、`line_id` NOT NULL 并以外键引用发票行（`packages/infra/migrations/sqlite/021-inventory.sql:44-45,52`）；INV-B 的 023 草案见 [§15.4](../inventory-design.md#154-种类schema-与迁移-023d699d700)。
- `trade_products` 的存货、销货成本科目列与复合外键（`021-inventory.sql:20-26`），021 用“拷出、删除、重建、回填”重建（`:1-36`）。
- 移动分页内连接 `trade_documents`（`packages/infra/src/storage/inventory-page.ts:39`），符号只在 `:19-21`。

## 设计决定（产品负责人）

按 [§16.7](../inventory-design.md#167-种类schema-与迁移-0nnd757d758)（D757、D758）、[§16.8](../inventory-design.md#168-日期链取消与依赖d759)（D759）、[§16.10](../inventory-design.md#1610-核对历史与重放d761)（D761）：

1. 迁移按 §16.7 草案：三张盘点表、移动表重建（发票列可空、盘点列、双向 CHECK、六种冲回、`inventory_movements_count` 索引、批准守卫触发器）、层与消耗触发器放宽、`trade_products` 加两列。
2. 执行器映射：0NN → `trade_products`、`inventory_movements`；结构核对名单加入新对象。
3. 存储端口（新文件）：`insertCount(header, lines)`、`insertCountEvent(event)`、`readCount(id)`、`countLines(id, cursor, onlyDifferences)`、`countPage(status, cursor)`、`bookAsOf(products, date)`、`latestLayers(products)`（合计查询数为与商品数无关的常数，且 ≤ 4，D788、D789）、`countMovements(id)`（走新索引）。状态推导用一处 SQL CASE（`countStateSql`），与 INV-15 的 `nextCountState` 状态集合一致。
4. 后续组查询：候选加 `count_surplus`、`count_shortage`；分组键带类型前缀；`self.kind` 加 `"count"`，排除式 `m.count_id IS NOT ?`；发票自身排除改为 NULL 安全的 `NOT (m.count_id IS NULL AND m.credit_id IS NULL AND m.document_id IS ?)`（[§16.8](../inventory-design.md#168-日期链取消与依赖d759)；INV-09 的原式在盘点行上为 NULL，会漏掉盘点组）；存储结果分出字段 `counts`（盘点组）。本片只证明存储层选出盘点组；把 `counts` 映射为错误参数 `laterCounts`（`INVENTORY_CANCEL_ORDER`）并实际拒绝取消，属于 INV-17（`trade-inventory-cancel.ts`），不属于 INV-15（纯领域）。
5. 移动分页左连接发票与盘点单；子账与库存页符号加入四种盘点种类。
6. bench 夹具的商品克隆改为显式列出目标列（`inventory-fixture.ts:153-156`），两新列照模板复制；本切片模板仍为空，INV-19 再配置科目。

用户可见变化：无（INV-17 接入前没有入口；移动分页对现有数据结果不变）。

## 导航与历史

不适用：不改页面。

## R3 对话框

不适用：不涉及浏览器取证。

## 夹具时间与 ID

迁移测试用固定的 020 与“前一号”种子（虚构公司 `C1`、商品 `P-001`…）；`recorded_at` 用固定字符串 `2026-06-30T00:00:00.000Z`；`count_id` 用固定字面量。不读时钟。

## 范围

迁移、执行器、`inventory-counts.ts` 存储、上述五个现有存储文件的修改与两份测试。

## 入口参数与异常

无 HTTP 参数。约束违反以 SQLite `ABORT` 抛出，由存储层转成 `StorageError`（同现有库存写入）。

## 不在范围

成本计算、凭证、HTTP、页面、bench。

## 验收标准

来源文件：迁移测试 M = `inventory-counts-migration.test.ts`，存储测试 S = `inventory-counts.test.ts`。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（INV-AC-46） | 020 全链升级：业务与外键断言，`foreign_key_check` 为空 | 迁移测试 | 全平台 | M `full chain from 020` |
| 2（INV-AC-46） | 前一号紧邻升级：非空库存（收货、出库、两种退货及冲回、层、消耗）与库存商品保真；新两列为空 | 迁移测试 | 全平台 | M `adjacent fidelity` |
| 3（INV-AC-46） | 每条新约束与触发器正、负各一条：双向 CHECK（盘点列/发票列）、事件互斥与先后、行插入守卫、批准守卫（无同凭证 `approved` 事件被拒）、商品一致、冲回同盘点、非库存商品科目为空、三表不可改不可删 | 迁移测试 | 全平台 | M `constraints` |
| 4（INV-AC-37） | `bookAsOf` 与 `latestLayers` 合计查询数为与商品数无关的常数且 ≤ 4（D788、D789）：测试计查询次数，在 1、100、501（超过 500 的分块界）、2,000（上限）个商品下都为同一个常数，且该常数 ≤ 4；返回盘点日在库量，与库存页 `asOf` 一致 | 存储测试 | 全平台 | S `book as of` |
| 5（INV-AC-38） | 后续组（存储层的组选择）：早于有效盘点的发票与贷项取消时，盘点组被选为后续组并出现在存储结果的 `counts` 字段（发票自身排除对盘点行为真）；错误参数 `laterCounts` 与应用层的拒绝属于 INV-17 验收 7；盘点冲回后不再阻挡；盘点自身排除；冲回行不是候选 | 存储测试 | 全平台 | S `later groups` |
| 8 | 加列后现有 inventory bench 夹具仍能生成并通过形状校验 | bench 夹具运行 | Linux CI | 现有 bench 作业 |
| 6（INV-AC-39） | 子账与库存页符号覆盖四种盘点种类；移动分页列出盘点移动（单号，无发票） | 存储测试 | 全平台 | S `subledger and page` |
| 7（INV-AC-41） | `countStateSql` 对五种事件组合给出的状态与固定期望表相等 | 存储测试 | 全平台 | S `state case` |

## 性能考虑

- **规模**：`bookAsOf`、`latestLayers` 合计至多 4 条查询（与商品数无关的常数）覆盖 ≤ 2,000 个商品，查询数不随商品数增长（D788、D789；商品集合不用按 500 分块的 `IN` 列表，以免查询数随商品数增长）；`countMovements` 走部分索引。
- **整体预算**：由 INV-19 的 S10–S14 端到端覆盖。

## 可读性

- **热点文件**：`migrations.ts`（526 行）≤ +20；`inventory-repository.ts`（53）≤ +15；`inventory-page.ts`（158）≤ +15；其余现有文件各 ≤ +20。
- **结构**：盘点存储全部放新文件 `inventory-counts.ts`（≤ 300 行）；状态 SQL CASE 只写一次并导出；新函数 ≤ 80 行，嵌套 ≤ 3 层。
- **命名**：表、列、种类与 §16 术语表一致。

## 设计阶段质量项

- **UI**：`not_applicable`。只改存储，无页面引用。
- **功能边界**：`applicable`。存储只读写与约束，不算成本、不判状态转换（只推导状态用于筛选）。
- **性能计划**：`applicable`。批量查询与索引见“性能考虑”。
- **类型**：`applicable`。行模型 `documentId: string | null`，新增 `countId`、`countNumber`。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–7 | `npx vitest run packages/infra/test/storage/inventory-counts-migration.test.ts packages/infra/test/storage/inventory-counts.test.ts` | 本机 + CI | QA |
| 回归 | `npx vitest run packages/infra/test/storage` | CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `c03abc8`；开工时在实际 base 上复核行号）
- [x] 2 无进行中的冲突 PR（INV-09–INV-13 须先全部合并，§16.15）
- [x] 3 依赖与 [§16.17](../inventory-design.md#1617-切片) 一致
- [x] 4 新增 CSS：不适用
- [x] 5 转述带原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：见“入口参数与异常”
- [x] 8 已通读 §4–§6、§15、§16 与 D646–D662
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款：例子数值按 §16.4、§16.5 公式手算
- [x] 12 受影响的 e2e：无
- [x] 13 “可读性”一节列出热点与净增
- [x] 14 命令在开工 base 上重跑并贴输出
- [x] 15 门禁“无法判定”按失败处理
- [x] 16 测试满载耗时：新测试文件加入分片权重，单文件 ≤ 25 s（D15）
- [x] 17 预算不矛盾；chunk 归属：不进打包产物
- [x] 18 设计阶段质量项四项已填
- [x] 19 每条验收有证据类型与平台；受影响文档已列同步时点
- [x] 20 合并后检查：迁移号与 rebase 后实际前一号一致
- [x] 21 PR 正文附“断言 → 来源”
- [x] 22 无钉版本
- [x] 23 证据要求逐条写明
- [x] 24 跨文件验收：不适用（单一写入域）
- [x] 25 界面内跳转：不适用
- [x] 26 R3 对话框：不适用
- [x] 27 夹具时间与 ID：已写注入点
