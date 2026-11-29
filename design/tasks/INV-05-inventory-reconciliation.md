# INV-05 存货核对：按层科目的报表行、历史时点

- Sprint：S34（[库存设计 §11](../inventory-design.md#11-任务切片d653)）　依赖：INV-01a（库存三表）、INV-04（出库与冲回的数据形态，#498）；均已合并；基于 main `f225114`　分支：`lingshf-inv-05-inventory-reconciliation`
- 冲突域（逐个列文件，不加迁移）：
  - 新增（infra）：`packages/infra/src/storage/trade-reporting-inventory.ts`（存货子账的 CTE）；
  - 改写（infra）：`packages/infra/src/storage/trade-reporting-reconciliation.ts`（科目范围加 `INVENTORY`，子账并入存货子账）；
  - 报表领域类型：`packages/core/src/domain/trade-reporting.ts`（`TradeReconciliationRow` 字段注释写明存货口径，结构不变）；
  - 报表页核对节：`packages/web/src/ui/trade-report-labels.ts`（`trpt.reconcileNote` 中英文说明存货口径）；其组件测试 `packages/web/test/trade-reports.test.tsx` 中按旧文案匹配的一条断言改为匹配新文案；
  - 新增测试：`packages/infra/test/application/trade-reporting-inventory.test.ts`；夹具 `packages/infra/test/support/legacy-journal.ts`（经 `masterDataRepository` 在一个事务内导入一张历史凭证，与导入器同一写法）；`scripts/test-shard-weights.json` 追加一行；
  - **不涉及**：迁移；契约 `contracts/trade-reporting.ts`（行结构不变）；`http/*`（不加路由）；`App.tsx`；`contracts/trade-documents.ts`；`packages/web/src/trade-invoices/`（INV-07 并行）。
- 类型：报表查询 + 页面说明
- 优先级：P1（INV-AC-9；INV-08 基准 S6 的被测对象）

## 现状（main `f225114`）

- 贸易核对 `tradeReconciliationRepository`（`infra/src/storage/trade-reporting-reconciliation.ts`）只列 AP/AR 控制科目：子账为未结项余额，`tradeGl` 为 `TRADE` 来源的 GL，`opening` 为旧账期初未结项；公式按 D25：`otherSource = GL − tradeGL − openingGL`，`tradeDifference = tradeGL + openingGL − subledger`。
- INV-03/04 已让 `TRADE` 凭证借贷存货控制科目：入库借层固化科目，出库按所耗层的固化科目合计贷记（D662），取消整张冲回原凭证。层明细只在 `inventory_movements`、`inventory_layers`、`inventory_consumptions` 中（`migrations/sqlite/021-inventory.sql`）。
- 冲回移动的成本等于原移动的成本，`reverses_sequence` 指向原移动（`core/src/application/trade-inventory-cancel.ts` `writeInventoryCancel`）。
- 存货科目不在核对表里：`accounts_in_scope` 只取 `control_module IN('AP','AR')`。

## 设计决定（开发者，依据 §5、§6、D649、D655）

1. **同一张表、同一行结构**：存货控制科目作为普通行出现在核对表中，与 AP/AR 同列、同公式、按科目编码排序。行结构不变，所以 AP/AR 行的 JSON 与改动前逐字相同（AC-9 末条）。
2. **存货子账只有一条规则**：截至 cutoff 的移动成本带符号和，按层固化科目归属：
   - `receipt` 为正、`receipt_reversal` 为负，归到该入库（冲回时为被冲回的入库）的层科目；
   - `issue` 为负、`issue_reversal` 为正，按该出库（冲回时为被冲回的出库）的消耗记录，归到各消耗的层科目，金额取消耗成本。
   当前口径用 cutoff `9999-12-31`（`tradeReportDates` 现有约定），历史月末用月末日。不另写“剩余层之和”的第二条规则：设计 §3 的守恒式保证两者相等，测试在每一步断言两者一致。
3. **不看商品当前配置**（D655）：归属只读层与消耗上固化的科目，改绑后旧层余额仍归原科目。
4. **期初与其他来源**（D649）：存货科目的 `openingGlMinor` 为 0（期初 CTE 只读未结项，自然为 0）；旧账导入（`LEGACY`）的存货 GL 不是 `TRADE` 来源，落在 `otherSourceMinor`，不抹平。
5. **科目范围**：`control_module IN('AP','AR','INVENTORY')` 的控制科目，加上子账出现的科目；无移动的存货科目显示一行零。
6. **页面**：报表页核对节不改组件，表格自然多出存货行；说明文字写明存货口径。不加列、不加路由。

## 用户可见变化

- “往来未结项与账龄”页的“GL 核对”表多出存货控制科目行（例如 1310、改绑后的 1320），与 AP/AR 科目按编码一起排列；列与公式不变。存货行的“子账”为按层固化科目汇总的在库成本，“期初”为 0，旧账导入的存货余额显示在“其他来源 GL”。
- 选历史月末时，存货行按截至月末的库存移动计算，与当月之后的取消无关。
- 核对说明（中 / 英）从“全部 AP/AR”改为“全部 AP/AR 与存货控制科目”，并说明存货子账口径。
- `GET /api/v1/trade/reports/reconciliation` 的 `rows` 多出存货科目行；行结构不变。

## 导航与历史

不适用：不改地址、参数与监听。

## 范围

1. 存货子账 CTE（新模块），接入现有核对查询。
2. 核对科目范围加 `INVENTORY` 控制科目。
3. 领域类型注释与页面说明文字。

## 入口参数与异常

不新增参数与错误；`month` 的校验与 404 照旧。

## 不在范围

- 期初库存（INV-D）；
- 核对的性能基准 S6（INV-08）；
- 库存页（INV-06，已合并）与发票页（INV-07）。

## 验收标准

来源文件：`packages/infra/test/application/trade-reporting-inventory.test.ts`（下称 C）；`packages/infra/test/application/trade-documents.test.ts`（下称 D，回归）。

| 编号 | 验收 | 证据类型 | 平台 | 来源用例 |
| --- | --- | --- | --- | --- |
| INV-AC-9a 改绑 | BOLT 02-01 入库 10 借 1310 → 新版本改绑 1320 → 02-02 入库 10 借 1320 → 02-03 一次出库 15 跨两层，分别贷 1310 与 1320 → 02-04 取消该出库。在 02-01…02-04 每一步的日期上（及当前口径），1310、1320 两行的 `tradeDifferenceMinor` 为 0，子账等于预期值，并等于从层与移动独立重算的按科目余额；改绑前 1320 行为 0 | 集成测试 | Linux CI | C `AC-9 rebinding…` |
| INV-AC-9b 任意序列 | 确定性序列（BOLT / NUT 采购，NUT 改绑 1320，跨层跨科目销售，再逆序取消全部单据）：每次过账或取消之后，在每个已出现的日期与当前口径上，各存货科目 `tradeDifferenceMinor` 为 0；当前口径的子账等于剩余层成本按层科目之和；全部取消后两行为 0 | 集成测试 | Linux CI | C `AC-9 any posting and cancellation sequence…` |
| INV-AC-9c 旧账 | 旧账导入一张借 1310 100、贷 3000 100 的历史凭证：1310 行 GL 与 `otherSourceMinor` 各加 100，`openingGlMinor`、`tradeDifferenceMinor` 为 0，子账不变 | 集成测试 | Linux CI | C `AC-9 legacy inventory GL…` |
| INV-AC-9d AP/AR 不变 | 同一序列的账套上，在每个出现过的日期与当前口径，AP/AR 各行与冻结的改动前查询（`test/support/trade-reporting-legacy.ts`）逐字相同；多出的行恰为 1310、1320 | 集成测试 | Linux CI | C `AC-9 keeps AP/AR rows…` |
| 回归 | 无存货科目的账套，核对结果与冻结查询逐字相同（D51 对比照旧） | 集成测试 | Linux CI | D `D51 …`（`expectLegacyReports`） |

## 边界用例

| 情形 | 预期 | 用例 |
| --- | --- | --- |
| 历史时点：取消发生在之后 | 截至出库日的子账含出库，不含之后的冲回；GL 同理，差异为 0 | C AC-9a |
| 历史时点：改绑之前 | 新科目行为 0 | C AC-9a |
| 取消冲回（出库） | 冲回按原消耗记录回到各层科目 | C AC-9a、AC-9b |
| 取消冲回（入库） | 冲回归到被冲回入库的层科目，金额为原成本 | C AC-9b |
| 零余额：全部冲回 | 子账、GL 均为 0，行仍在 | C AC-9b |
| 零余额：存货科目无移动 | 显示零行（改绑前的 1320、1 月末的 1310） | C AC-9a |
| 多层科目：一次出库跨两科目 | 子账与 GL 各自按科目减少 | C AC-9a |
| 旧账存货 GL | 只进 `otherSourceMinor` | C AC-9c |

## 性能考虑

- 存货子账一条聚合：按公司、日期过滤移动，入库类按主键连层，出库类按主键前缀连消耗；均为主键或前缀查找，不逐行查询。
- 预算 S6 由 INV-08 在 main 每晚基准测量；本片不单测耗时。

## 可读性

口径按[路线图 §5 ①–⑥](../roadmap.md#5-团队流程)：

- **新模块（②）**：`trade-reporting-inventory.ts` 只有一个函数 `inventorySubledger(company, cutoff)`，返回 CTE 片段与它自己的参数，SQL 与参数放在一起，调用方不需要知道其中的占位符个数。
- **核对查询**：`trade-reporting-reconciliation.ts` 只多两处挂接：把原子账 CTE 改名为 `open_item_subledger` 后与 `inventory_subledger` 合并为 `subledger`；科目范围加 `INVENTORY`。公式函数 `reconciliationRow` 不变。
- **不重复（④）**：存货行沿用 AP/AR 的同一公式、同一 GL 拆分与同一行映射；子账只有一条规则（移动带符号和），当前口径与历史时点共用。
- **命名**：CTE 以内容命名（`open_item_subledger`、`inventory_subledger`）；带符号规则写在模块注释里，与设计 §6 一一对应。
- **隐式依赖**：存货子账依赖“冲回成本等于原成本、`reverses_sequence` 指向原移动”，在模块注释中写明出处（`trade-inventory-cancel.ts`）。
- **确定性夹具**：id 由 `fixedId(n)` 生成，日期固定；不用 `randomUUID`、`Math.random` 或当前时间。

## 设计阶段质量项

- **UI**：`applicable`。只改核对说明文字；表格组件不变，多出的行由数据带来。真实 Chrome 取证：1440 与 390、中 / 英，含存货行的核对表。
- **功能边界**：`applicable`。只读报表，不写任何表。
- **性能计划**：`not_applicable`。由 INV-08 覆盖。
- **类型**：`applicable`。行结构不变，只加注释。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| AC-9a–d | `npx vitest run packages/infra/test/application/trade-reporting-inventory.test.ts` | 本机 + CI | QA |
| 回归 | `npx vitest run packages/infra/test/application/trade-documents.test.ts packages/infra/test/legacy-import-execute.test.ts packages/infra/test/legacy-opening-items.test.ts packages/web/test/trade-reports.test.tsx` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries`、`npm run test:boundaries`、`npm run build` | 本机 + CI | Reviewer |
| 页面 | 真实 Chrome（R3 / 4207 时段）：核对表含 1310、1320 行；1440 与 390；中 / 英 | PR 附图 | QA |

本机 npm 镜像缺 vitest 5.1.2 时临时用 5.1.0 运行，不提交清单变更；结果以 CI 为准。

## 设计自查

- [x] 1 事实断言有来源
- [x] 2 无冲突 PR（INV-07 只写 `trade-invoices/`）
- [x] 3 依赖与 §11 一致（01a、04 之后）
- [x] 4 新增 CSS：不适用
- [x] 5 转述带上原限定语
- [x] 6 共享单文件已列入冲突域（`test-shard-weights.json`）
- [x] 7 入口参数：不新增
- [x] 8 已通读改动条款的上下文（§5、§6、D649、D655、D662）
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款已在实际 base 上试过
- [x] 12 页面行为：只改说明文字与数据行
- [x] 13 已写“可读性”一节
- [x] 14 命令已在当前 base 上实跑
- [x] 15 门禁类验收：测试失败即判定失败
- [x] 16 Web 字节：只改标签文本
