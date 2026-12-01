# INV-17a 盘点：应用层编排与凭证（无契约、无 HTTP）

- Sprint：S37 及以后（[库存设计 §16](../inventory-design.md#16-inv-c-盘点与调整d750d765)；开发排期由 TL 定，D684）　依赖：INV-14、INV-15、INV-16（均已合并）；**合并前须在 FX-07 #560 合并后的 main 上 rebase**（D806）　建议分支：`inv-17a-stocktake-core`
- 基线：[INV-17](INV-17-stocktake-application.md) 的“设计决定”1–5、“入口参数与异常”、验收 1–11 的编号与含义不变；本任务书只划定 17a 的范围、冲突域与验收归属（D802、D803）。
- 冲突域（逐个列文件）：
  - 新增：
    - `packages/core/src/application/inventory-counts.ts`：编排；
    - `packages/core/src/application/inventory-count-journal.ts`：凭证分组；
    - `packages/core/src/application/inventory-count-writes.ts`：批准与取消的写入（D808）；
    - `packages/core/src/application/inventory-count-submit.ts`：提交校验（D808）；
    - `packages/infra/migrations/sqlite/029-inventory-count-zero-cost.sql`：零成本盘点移动的 `journal_id` 可空（D809）；
    - `packages/infra/test/storage/inventory-count-zero-cost-migration.test.ts`：迁移 029 的测试（验收 18）。
    - `packages/core/src/application/inventory-count-repository.ts`：端口类型，只有类型；
    - `packages/infra/src/storage/inventory-count-repository.ts`：端口的生产实现 `inventoryCountRepository(db)`，组合 INV-14 的 `inventoryCountStore`、现有库存写入与凭证仓储。
  - 共享主数据 store 的事务（D806）：
    - 不另开写连接，也不另写事务执行器。端口在主数据 store 的同一个 `BEGIN IMMEDIATE` 事务内运行；
    - core 侧在新文件 `application/inventory-count-repository.ts`（只有类型）中定义作用域仓储与 store。交叉放在 `read`/`write` 回调的参数上，端口方法属于回调收到的仓储，不挂在 store 上：
      ```ts
      export type InventoryCountScope = MasterDataRepository & InventoryCountRepository;
      export interface InventoryCountStore {
        read<T>(work: (repository: InventoryCountScope) => Promise<T>): Promise<T>;
        write<T>(work: (repository: InventoryCountScope) => Promise<T>): Promise<T>;
      }
      ```
      `MasterDataRepository` 用 `import type` 从 `./master-data.ts` 引入（其相对导入闭包不到达 `application/index.ts` 或 `contracts/`，验收 12 仍成立）。`InventoryCountService` 依赖 `InventoryCountStore`。**不改** `application/master-data.ts` 中的 `MasterDataStore`、`MasterDataRepository`；`InventoryCountStore` 在结构上可赋值给 `MasterDataStore`，现有服务继续用同一 store；
    - 修改 `packages/infra/src/storage/master-data.ts`，只做暴露作用域仓储所需的最小改动（现有显式签名 `:32`、`:59`、`:64` 会把端口类型抹掉（行号按 `2693074`，rebase 后复核），所以不止一行）：
      - 导入：值导入 `inventoryCountRepository`（`./inventory-count-repository.ts`），类型导入 `InventoryCountRepository`、`InventoryCountStore`（`@erp/core/application/inventory-counts` 或 core 端口文件对应的导出）；
      - 签名：`masterDataRepository` 的返回类型改为 `MasterDataRepository & InventoryCountRepository`；`createMasterDataStore` 的返回类型改为 `InventoryCountStore & { close(): Promise<void> }`；`run` 的 `work` 参数类型同步改为作用域仓储；
      - 组合：展开列表恰好新增一行 `...inventoryCountRepository(db),`；
      - 事务：`run` 的事务体（队列、`begin`/`commit`/回滚、`inspectSchema`、连接释放）不改一行；不加类型断言（`as`）；
    - #560 也改这些文件所在的主数据组合（`infra/src/storage/master-data.ts`、`core/src/application/master-data.ts`），所以 17a 可以先开发，但合并前必须在 #560 合并后的 main 上 rebase，并在 rebase 后的 head 上重跑验收 13。
  - 修改：
    - `packages/core/src/application/trade-inventory-errors.ts`：错误码表，`:5-17`；
    - `packages/core/src/domain/trade-documents.ts`：`TradeDocumentIssue["rule"]` 联合类型，`:36` 附近，每个新码一个规则名；
    - `packages/core/src/application/trade-inventory-cancel.ts`：`self.kind`，以及有效盘点阻挡更早发票取消时返回 `laterCounts`；
    - `packages/core/package.json`：`exports` 增加 `./application/inventory-counts` 一条；
    - `packages/core/test/package-exports.test.ts`：新子路径的断言，见 D803 第 1 项；
    - `scripts/check-boundaries.mjs`：在 `coreEntries`（`:50-57`）加一条服务端子路径 `"@erp/core/application/inventory-counts": "application"`（D803 第 7 项）；
    - `packages/infra/test/tooling/boundaries.test.ts`：加正例与反例，见验收 14；
    - 迁移登记（D809）：`packages/infra/src/storage/migrations.ts` 的 `filenames` 加 029，`rebuiltParentTables` 加 `["029-inventory-count-zero-cost.sql", ["inventory_movements"]]`，对象名单不变；
    - 移动类型（D809）：`packages/core/src/application/trade-inventory-repository.ts:32` 的 `journalId` 改为 `string | null`；`packages/infra/src/storage/inventory-rows.ts:40` 改用 `nullableStr`。现有读取方不使用移动的 `journalId`；
    - `scripts/test-shard-weights.json`：**插在 `packages/infra/test/storage/inventory-counts.test.ts` 一行之后**，不追加在文件末尾（#560 改的是末尾，D803 第 3 项）。
  - 新增测试：`packages/infra/test/application/inventory-counts.test.ts`，必要时拆出 `inventory-counts-cancel.test.ts`，单文件 ≤ 25 s（D15）；测试支撑可扩展 `packages/infra/test/support/inventory-ledger.ts`。
  - **不涉及**（D802、D803）：
    - 契约：`packages/core/src/contracts/**`；
    - HTTP：`packages/infra/src/http/**`；
    - 导出入口：`packages/core/src/application/index.ts`、`packages/core/src/domain/index.ts`。领域模块用相对路径导入，如 `../domain/inventory-counts.ts`；
    - 服务注册与 worker：`application/use-cases.ts`、`infra/src/workers/{entry,executor,protocol}.ts`；
    - 过账与核对：`application/posting-adapters.ts`、`application/journals.ts`、`infra/src/storage/trade-reporting-reconciliation.ts`。`storage/migrations.ts` 只允许 D809 的登记；`storage/master-data.ts` 只允许 D806 的导入、签名与一行展开；
    - 迁移：只加 029（D809，D685 的例外）。029 合并前不派其他带迁移的任务；**17a 合并后跑 R3**（TL 决定，因 029）；
    - 029 的写法（D809）：照 027 `:120-223` 重建 `inventory_movements`。先删 `inventory_layers_receipt`、`inventory_consumptions_issue` 两个触发器；新表复制 028 的全部 15 列（`sequence`…`source_sequence`、`count_id`、`count_line_no`；027 的复制列表只有前 13 列，因为 026 没有后两列，不能照抄）；建三个临时查找索引（`inventory_rebuild_layers`、`inventory_rebuild_consumptions`、`inventory_rebuild_sources`），换表后删除；重建全部五个移动索引与七个移动触发器，只改 `inventory_movements_count_event` 的 `journal_id=NEW.journal_id` 为 `journal_id IS NEW.journal_id`；按 027 `:227-249` 原文恢复两个层/消耗触发器；新表 `journal_id TEXT`（去掉 NOT NULL），加 `CHECK(journal_id IS NOT NULL OR (count_id IS NOT NULL AND cost_minor=0))`，其余列、CHECK、外键原样；
    - 热点：`application/trade-documents.ts`、`contracts/trade-documents.ts` 都是 0 增。

  上列不涉及文件都在 FX-07 #560 的改动范围内，或属于 17b（`storage/master-data.ts` 的最小改动是 D806 定的唯一例外）。实现中若发现必须改其中任一文件，**停下并报告 TL**，不要自行扩大范围。
- 类型：应用层（core + infra 存储绑定）
- 优先级：P1（INV-17 的前半）

## 现状（main `2693074`）

- `./application/*` 子路径现在只有 `./application/storage`，测试要求子路径模块一个 import 都没有（`packages/core/test/package-exports.test.ts:10-14`、`:23-42`）。编排模块必然有导入，所以 D803 第 1 项为本子路径另立规则。
- 盘点领域函数（`nextCountState`、`countDifference`、`shortagePlan`、`surplusCost`）在 `packages/core/src/domain/inventory-counts.ts:45-113`，未从 `domain/index.ts` 导出。
- 盘点存储在 `packages/infra/src/storage/inventory-counts.ts`（INV-14）：`inventoryCountStore(db)`，状态由一处 SQL CASE 推出。
- 凭证沿用 `TRADE` 适配器，它已登记 `INVENTORY`（`packages/core/src/application/posting-adapters.ts:9`）；期间准入沿用 `trade`、`tax`（D762，[§16.11](../inventory-design.md#1611-期间准入d762)）。所以不改适配器，也不改期间模块。
- 库存错误码表在 `packages/core/src/application/trade-inventory-errors.ts:5-17`，规则名联合类型在 `packages/core/src/domain/trade-documents.ts:36`。
- 现有应用层集成测试直接构造服务，不经 `use-cases.ts`，例如 `packages/infra/test/application/trade-inventory-return.test.ts:5-16`。
- 包边界：`scripts/check-boundaries.mjs:50-57` 逐条列出允许的 core 入口，未列出的 `@erp/core/...` 导入在被扫描的源码中会报错（`:94-107`）。测试目录不在扫描范围内，所以只靠导出测试证明不了生产 infra 可以导入新子路径。web 的边（`:20`）只有 `web`、`contracts`，归为 `application` 的入口会被自动拒绝。
- 分片权重：`scripts/ci.ts:128-136` 要求每个收集到的测试文件都有权重。

## 设计决定（产品负责人，D803）

1. **入口**：`@erp/core/application/inventory-counts` 导出 `InventoryCountService`，以及命令和结果类型。四个入口：`submit`、`approve`（带预览）、`reject`、`cancel`（带预览）。命令字段与 INV-17 的“设计决定 1”一致，不定义 zod schema。
2. **应用层防御校验**：
   - 形状 schema 由 17b 的契约负责。下列不变量即使直接调用应用层也必须挡住，否则会写坏数据：
     - `acknowledgeSimulated !== true`；
     - 0 行或超过 2,000 行；
     - 商品重复；
     - 实盘数 ≤ 账面数时带了 `surplusCost`。这条要读提交时的账面快照，所以**只**由 17a 判定（报 `INVALID_INPUT`，路径 `lines.<i>.surplusCost`）。17b 的契约只校验 `surplusCost` 是 ≥ 0 的金额。
   - 违反时抛 `DomainError("INVALID_INPUT", …)`，`path` 与 17b 契约将来报的路径相同，例如 `lines.<i>.product`。
   - 其余形状规则（字符长度、日期格式、小数位）只在 17b 契约里做。
3. **错误码**：新增 6 个，比 INV-17 原文的“5 个”多 1 个，这里更正。
   - `INVENTORY_COUNT_STATE`
   - `INVENTORY_COUNT_PRODUCT_INVALID`
   - `INVENTORY_COUNT_BOOK_CHANGED`
   - `INVENTORY_COUNT_ACCOUNT_MISSING`
   - `INVENTORY_COUNT_COST_MISSING`
   - `INVENTORY_COUNT_JOURNAL_TOO_LARGE`

   它们登记在 `trade-inventory-errors.ts` 的同一张表里，各对应一个规则名。商品参数最多 20 个并附总数。
4. 判定顺序与写入顺序见 INV-17 的“设计决定”第 3、4 项。状态转换只调 `nextCountState`。

## 范围

- 编排与凭证分组；
- 6 个错误码；
- 发票取消的 `laterCounts` 阻挡；
- 端口及其 infra 实现；
- 新子路径与导出测试；
- 应用层集成测试。

## 不在范围

契约、HTTP 路由、服务注册（`use-cases.ts`、worker）、`application/index.ts` 导出。这些都归 [INV-17b](INV-17b-stocktake-http.md)。页面、bench 也不在范围。

## 入口参数与异常

见 INV-17“入口参数与异常”。17a 只做上面“设计决定”第 2 项列出的防御校验，以及数据相关的 `INVENTORY_COUNT_PRODUCT_INVALID`（`notStock`/`inactive`/`unknown`）。

## 导航与历史 / R3 对话框

不适用：没有界面。

## 夹具时间与 ID

- 注入固定时钟（`recorded_at` 固定）与固定 `countId`。
- 夹具公司 `C1`，商品 `P-001`…；层按 §16.4 的例子建立。
- 复用 `useInventoryLedger`（`packages/infra/test/support/inventory-ledger.ts`）。

## 验收标准

来源：`packages/infra/test/application/inventory-counts*.test.ts`（下称 A）。测试直接构造 `InventoryCountService`，通过新子路径导入，用 infra 的端口实现。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（INV-AC-32） | 同 INV-17 验收 1 | 集成 | 全平台 | A `shortage posting` |
| 2（INV-AC-33） | 同 INV-17 验收 2 | 集成 | 全平台 | A `surplus posting` |
| 3a（INV-AC-34 的应用层部分） | 应用层拒绝 `acknowledgeSimulated !== true`，无写入；批准事件记录模拟角色与 `LOCAL`。路由表断言归 17b | 集成 | 全平台 | A `simulated approval` |
| 4（INV-AC-35） | 同 INV-17 验收 4 | 集成 | 全平台 | A `account missing` |
| 5（INV-AC-36） | 同 INV-17 验收 5 | 集成 | 全平台 | A `date chain` |
| 6a（INV-AC-37 的应用层部分） | 账面快照与 `BOOK_CHANGED`。商品重复、0 行、2,001 行由应用层以 `INVALID_INPUT` 拒绝（路径同第 2 项）。实盘数 ≤ 快照账面数的行带 `surplusCost` 时报 `INVALID_INPUT`，路径 `lines.<i>.surplusCost`，无任何写入：单头、行、事件的行数都不变（例：账面 10、实盘 10 带 `surplusCost` 0；账面 10、实盘 7 带 `surplusCost` 100，两例都被拒绝）。非库存、停用、未知商品报 `PRODUCT_INVALID`（`reason`）。幂等重提返回原结果，同 `countId` 不同 `command_hash` 报冲突。HTTP 形状错误归 17b | 集成 | 全平台 | A `submit` |
| 7（INV-AC-38） | 同 INV-17 验收 7（`laterCounts` 阻挡与解除） | 集成 | 全平台 | A `cancel order` |
| 8（INV-AC-39） | 同 INV-17 验收 8。用现有核对读取，不改 `trade-reporting-reconciliation.ts` | 集成 | 全平台 | A `reconcile replay` |
| 9（INV-AC-40） | 同 INV-17 验收 9 | 集成 | 全平台 | A `fingerprint` |
| 10（INV-AC-41） | 同 INV-17 验收 10 | 集成 | 全平台 | A `state` |
| 11（INV-AC-42） | 同 INV-17 验收 11 | 集成 | 全平台 | A `edge` |
| 12 | 子路径：`@erp/core/application/inventory-counts` 与 `exports` 一致；入口模块（沿相对导入递归）不到达 `application/index.ts`，也不导入 `@erp/core/application`、`@erp/core/contracts` 或任何 `contracts/` 模块（D803 第 1 项） | 单元 | 全平台 | `package-exports.test.ts` |
| 13 | 冲突域：在已含 #560 的 main 上，`git diff --name-only origin/main...HEAD` 只含本任务书“冲突域”所列文件；`infra/src/storage/master-data.ts` 的 diff 只含 D806 允许的导入、签名改动与恰好一行 `...inventoryCountRepository(db),`，事务体无改动、无 `as`；`core/src/application/master-data.ts` 无 diff；权重文件的块插在库存存储条目之后，不在文件末尾 | 静态 | 本机 | PR 正文附输出 |
| 15 | 回滚（D806）：用生产 store（`createMasterDataStore`，临时 SQLite 文件，已跑迁移）构造 `InventoryCountService`。准备一张已提交的盘点单（短缺与盘盈各一行），包装 `write` 回调收到的作用域仓储，让过账路径上最后一次凭证写入在委托执行后抛错（PR 写明被包装的方法名）。调用批准后：服务抛出该错误；盘点单头、行、事件，库存移动与层，凭证与凭证行的行数和内容快照与调用前相同；随后不包装再批准一次成功，证明 store 未卡在事务或锁中。另加一例：在 `write` 回调里先调用端口写入再直接抛错，结果同样无残留 | 集成 | 全平台 | A `rollback` |
| 16 | 全零成本（D809）：两例，夹具独立。例 1（商品 P1，原无库存）：一行盘盈 1，`surplusCost` 0。例 2（商品 P2）：先批准一张种子盘点 S0（P2 盘盈 2、`surplusCost` 0，**不取消**），P2 只剩零成本层；再提交一行盘亏 1。两例各自：批准预览成功，凭证计划为空；批准成功，`journal_entries` 不增，`approved` 事件 `journal_id` 为 NULL；盘点移动已写，`journal_id` 为 NULL、成本 0；例 1 建零成本层（原始 = 剩余），例 2 写消耗，账面数量随之变化。再批准同一单报 `INVENTORY_COUNT_STATE`，行数不变（同验收 9）。取消成功：`cancelled` 事件与冲回移动的 `journal_id` 为 NULL，凭证不增，数量与层恢复。例 2 取消后再取消 S0（不再被后续有效盘点阻挡，验收 7）。全程不出现 `INVALID_INPUT`（`journals.lines`） | 集成 | 全平台 | A `zero cost` |
| 17 | 混合成本（D809）：一单两行，盘盈 1 带 `surplusCost` 0，另一行盘亏成本非零。批准只建一张凭证，只含非零分组；两条移动都指向这张凭证（零成本移动不为 NULL）；取消建一张反向凭证，两条冲回移动都指向它。核对（验收 8）仍平 | 集成 | 全平台 | A `mixed cost` |
| 19 | 等值盘盈盘亏（D809，TL 决定）：两个商品，存货科目与维度相同，盘盈科目与盘亏科目配置为同一个费用科目；一单两行，盘盈成本 100、盘亏成本 100。批准建一张凭证，四行正金额（借存货 100、贷该费用 100；借该费用 100、贷存货 100），不轧差为空；两条移动都指向它，无 NULL；取消建一张反向凭证。核对仍平 | 集成 | 全平台 | A `offsetting cost` |
| 18 | 迁移 029（D809，D657）：① 从 020 起带数据的全链升级（经 021–028 到 029），020 种子中引用商品的表行数与 `product_id` 不变；② 从 028 起带数据的紧邻升级，种子含发票收发、两种退货及冲回、盘点盘盈盘亏及取消，含层与消耗。两条都断言：`inventory_movements` 逐行 15 列不变；`inventory_layers`、`inventory_consumptions` 行数与逐行内容不变；索引与触发器名单同 028；`PRAGMA foreign_key_check` 为空；两个层/消耗触发器仍在并照常拦截（各一条负例）。新约束：拒绝非盘点移动 `journal_id` 为 NULL；拒绝成本 > 0 的盘点移动 `journal_id` 为 NULL；批准与取消两条路径上，事件有凭证而移动为 NULL、或事件为 NULL 而移动有凭证，都被触发器拒绝；允许事件与移动都为 NULL 的零成本盘点移动与冲回 | 集成 | 全平台 | `inventory-count-zero-cost-migration.test.ts` |
| 14 | 包边界（D803 第 7 项）：`checkImportBoundaries` 对 `packages/infra/src/storage/inventory-count-repository.ts` 与 `packages/infra/src/workers/entry.ts` 中 `import … from '@erp/core/application/inventory-counts'` 返回空；对 `packages/web/src/app.tsx` 与 `packages/core/src/contracts/health.ts` 中同一导入均报违规；`npm run check:boundaries` 绿，且 17a 的 infra 源码确实导入了该子路径 | 单元 + 静态 | 全平台 | `boundaries.test.ts` |

## 性能考虑

- **规模**：提交 ≤ 2,000 行。账面、层与最近层用 INV-14 端口批量读取，查询数是与商品数无关的常数，≤ 4（D789）。写入在一个事务内批量插入。
- **预算**：100 行各 p95 ≤ 2,000 ms（`design/product-guidelines.md:40`），由 INV-19 经 HTTP 测；17a 不设新的时间断言。

## 可读性

- **热点文件**：`application/trade-documents.ts`、`contracts/trade-documents.ts` 都是 0 增。
- **增量上限**：`trade-inventory-cancel.ts` ≤ +20；`trade-inventory-errors.ts` ≤ +20（6 个码）；`domain/trade-documents.ts` ≤ +6。
- **结构**：编排 `inventory-counts.ts` ≤ 400 行（D808：批准/取消写入与提交校验拆到 `inventory-count-writes.ts`、`inventory-count-submit.ts`，编排约 300 行；其余新文件各 ≤ 250 行，只用相对导入），每个入口一个函数，判定顺序写成一串小函数。新函数 ≤ 80 行，嵌套 ≤ 3 层。

## 设计阶段质量项

- **UI**：`not_applicable`。没有界面，也不进打包产物。
- **功能边界**：`applicable`。编排与凭证在 17a；契约、HTTP、注册在 17b；成本与状态在 INV-15；存储在 INV-14。
- **性能计划**：`applicable`。见“性能考虑”，测量归 INV-19。
- **类型**：`applicable`。命令与结果是 TS 类型，契约 schema 在 17b 引入时必须能赋值给这些类型（17b 验收 14）。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–11、15–17、19 | `npx vitest run packages/infra/test/application/inventory-counts` | CI | QA |
| 18 | `npx vitest run packages/infra/test/storage/inventory-count-zero-cost-migration.test.ts packages/infra/test/storage/inventory-counts-migration.test.ts` | CI | QA |
| 12、14 | `npx vitest run packages/core/test/package-exports.test.ts packages/infra/test/tooling/boundaries.test.ts`、`npm run check:boundaries` | CI | QA |
| 13 | `git diff --name-only origin/main...HEAD`、`gh pr view 560 --json files`、`git diff origin/main...HEAD -- scripts/test-shard-weights.json` | PR 正文 | Reviewer |
| 回归 | 现有库存与贸易动作集成测试全绿（CI Full） | CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `2693074`；开工时在实际 base 上复核行号）
- [x] 2 冲突 PR：#560（FX-07）在途。交集是权重文件的非相邻块（D803 第 3 项），以及主数据 store 组合中的最小导入、签名与一行展开（D806）；17a 在 #560 合并后 rebase 再合并
- [x] 3 依赖与 [§16.17](../inventory-design.md#1617-切片) 一致（INV-17 拆为 17a、17b，D802）
- [x] 4 新增 CSS：不适用
- [x] 5 转述带原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：见 INV-17 与本书“设计决定”第 2 项
- [x] 8 已通读 §16 与 D750–D765
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款：例子数值按 §16.4、§16.5 手算（同 INV-17）
- [x] 12 受影响的 e2e：无
- [x] 13 “可读性”一节列出热点与净增
- [x] 14 命令在开工 base 上重跑并贴输出
- [x] 15 门禁“无法判定”按失败处理
- [x] 16 新测试文件加入分片权重，单文件 ≤ 25 s（D15）
- [x] 17 chunk 归属：不进打包产物，D695 不适用
- [x] 18 设计阶段质量项四项已填
- [x] 19 每条验收有证据类型与平台；受影响文档：无（归 INV-18）
- [x] 20 合并后检查：无
- [x] 21 PR 正文附“断言 → 来源”
- [x] 22 无钉版本
- [x] 23 证据要求逐条写明
- [x] 24 跨文件验收：core 与 infra/storage 两个写入域，经应用层集成测试覆盖
- [x] 25 界面内跳转：不适用
- [x] 26 R3 对话框：不适用（此项指界面对话框；真实账套运行时 R3 因迁移 029 在合并后需要跑，D809）
- [x] 27 夹具时间与 ID：已写注入点
