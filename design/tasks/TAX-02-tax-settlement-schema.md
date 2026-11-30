# TAX-02 月度税结算：迁移、存储与 TAX 适配器

- Sprint：S37 及以后（[税设计 §9](../tax-design.md#9-迁移草案d720)）　依赖：TAX-DES 合并（可与 TAX-01 并行）；**须等 INV-09（[#521](https://github.com/lingshf/ai-native-erp/pull/521)，迁移 023）合并后，基于届时的 main 按合并顺序取号（D685），不必等整个 INV-B；不得与其他加迁移的任务同时在途**　建议分支：`tax-02-tax-settlement-schema`
- 冲突域（逐个列文件）：
  - 新增：`packages/infra/migrations/sqlite/0NN-tax-settlement.sql`、`packages/infra/src/storage/tax-settlement-reads.ts`、`packages/infra/src/storage/tax-settlement-writes.ts`；
  - 修改：`packages/infra/src/storage/migrations.ts`（登记迁移）、`packages/infra/src/storage/master-data.ts`（挂仓储，109 行）、`packages/core/src/application/posting-adapters.ts`（加 `TAX: ["TAX"]`）、`packages/core/src/application/journals.ts:90`（期间模块改为表）；
  - 新增测试：`packages/infra/test/storage/tax-settlement.test.ts`、迁移测试一份；`scripts/test-shard-weights.json` 追加；
  - **不涉及**：HTTP、页面、`trade-documents.ts` 三个热点。
- 类型：schema + 存储　优先级：P2　**本设计唯一加迁移的切片**

## 现状（main `3b6e512`）

- 适配器 `TRADE`、`LEGACY`（`packages/core/src/application/posting-adapters.ts:9-10`）；期间模块是三元表达式（`application/journals.ts:90`）。
- 凭证来源模块在 `receipts.result $.module`，读法见 `packages/infra/src/storage/trade-reporting-reconciliation.ts:54-57`。
- `journal_entries.tax_date` 无索引（`008-journal-dates.sql:3-4`）；`journal_lines` 主键（公司，凭证，行号）（`004-journals.sql:54`）。
- 不可变触发器写法：`021-inventory.sql:67-68`。

## 设计决定（产品负责人）

1. 迁移原样按 [§9](../tax-design.md#9-迁移草案d720)：一个索引、五张表、触发器。
2. 读：`unsettledDetails(company, taxPeriod)` 按 `journal_entries(company_id, tax_date)` 取该月凭证，连 `receipts` 只留 `TRADE`，连 `journal_lines` 只留 `TAX` 控制科目且不是任何设置版本的结算科目，排除 `tax_detail_claims` 中已有的；`legacyDetails(company, taxPeriod)` 同口径但模块为 `LEGACY`，只返回条数与合计；`earlierUnsettledPeriods(company, taxPeriod)`；`positionEvents(company)`；`taxReconciliationParts(company)`（§6 的 GL、U、O 与结算单、支付合计）。
3. 写：`insertSettings`（记边界序号）、`insertStatement`（事件 + 全部分组含净额 0 + 明细 + 认领，同一事务；零额结算单 `journal_id` 为空）、`insertPayment`、`insertCancel`（事件 + 删除认领；零额结算单的取消 `journal_id` 为空）。
4. `posting-adapters.ts` 加 `TAX: ["TAX"]`；`journals.ts:90` 改为 `{ TRADE: ["trade","tax"], TAX: ["tax"] }[module] ?? []`，`TRADE`、`LEGACY` 行为不变。

用户可见变化：无（TAX-03 接入前没有入口）。

## 导航与历史

不适用。

## R3 对话框

不适用。

## 夹具时间与 ID

测试夹具用固定 `recorded_at`（如 `2026-01-01T00:00:00.000Z`）与固定 ID（`TS-000001`、`TP-000001`），在测试文件顶部常量里注入。

## 范围

迁移、存储读写、适配器登记。

## 入口参数与异常

不适用：无 URL 或命令参数。数据库约束违反按现有存储错误上抛。

## 不在范围

业务校验（R5、R8、R10、R13 由 TAX-03 做）、HTTP、页面。

## 验收标准

来源文件：`packages/infra/test/storage/tax-settlement.test.ts`（下称 S）、迁移测试（下称 M）。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（TAX-AC-16） | 两条升级路径（§9）：凭证、凭证行、receipts 行数与逐行哈希不变；五张新表为空；索引 `journal_entries_tax_date` 存在，`EXPLAIN QUERY PLAN` 显示 `unsettledDetails` 的凭证查询 `USING INDEX journal_entries_tax_date`；`foreign_key_check`、`integrity_check` 通过 | 迁移测试 | Linux CI | M |
| 2（TAX-AC-16） | 新表 UPDATE、DELETE 被拒；认领在没有取消事件时不能删，有取消事件后可删；`cancel` 不能取消 `cancel`；同一事件不能取消两次；支付必须有凭证；有凭证的事件其取消必须有凭证、零额结算单的取消不能有凭证；净额 0 的分组凭证行号必须为空 | 存储测试 | 全平台 | S `immutability` |
| 3（TAX-AC-2） | 明细口径：TRADE 发票、贷项、取消冲回的税行在内；LEGACY 不在内但计入 `legacyDetails`；`TAX` 模块行不在内；其他月不在内；结算科目上的行不在内 | 存储测试 | 全平台 | S `detail scope` |
| 4 | `EXPLAIN QUERY PLAN` 显示明细查询使用 `journal_entries_tax_date` | 存储测试 | 全平台 | S `tax date index` |
| 5（TAX-AC-12） | 写入结算单后其明细不再出现在 `unsettledDetails`；写入取消后重新出现 | 存储测试 | 全平台 | S `claims` |
| 6 | 适配器：`TAX` 只能过 `TAX` 控制科目，要求期间准入 `tax`；`TRADE`、`LEGACY` 现有测试不变 | 单元/集成 | 全平台 | 现有 journals 测试 + S `tax adapter` |

## 性能考虑

- 明细查询走新索引与主键，不全表扫描；10,000 条明细的计时由 TAX-05 给出。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 结算计算放在 `domain/` 的纯函数中（TAX-01），其他切片只调用，不复制公式。
- 热点文件（`packages/core/src/application/trade-documents.ts` 等三个 `trade-documents.ts`）不改；若必须改，每个 PR 净增 ≤ 100 行并预先说明。
- 本切片：`master-data.ts`（109）≤ +10；`journals.ts`（387）≤ +5；存储新文件各 ≤ 200 行。

## 设计阶段质量项

- **UI**：`not_applicable`。
- **功能边界**：`applicable`。只存取，不做业务校验。
- **性能计划**：`applicable`。新索引；查询计划断言（验收 4）。
- **类型**：`applicable`。行类型与契约类型分开，转换在存储层。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1 | 迁移测试命令（开工时按 `packages/infra/test` 现有迁移测试的命令写明） | CI | QA |
| 2–6 | `npx vitest run packages/infra/test/storage/tax-settlement.test.ts` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

PR 正文写明实际取得的迁移号与前序迁移。

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `3b6e512`；开工时在实际 base 上重核行号）
- [x] 2 无进行中的冲突 PR（写入域见冲突域；与 INV-B、INV-C 切片不相交，迁移按 D685 串行）
- [x] 3 依赖与 [§11](../tax-design.md#11-切片d723) 一致
- [x] 4 规则、错误码与 [§4](../tax-design.md#4-规则表) 同名
- [x] 5 验收与 TAX-AC 编号对应
- [x] 6 共享单文件已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项四项已填
- [x] 9 证据要求逐条写明
- [x] 10 无钉版本；只用虚构数据
