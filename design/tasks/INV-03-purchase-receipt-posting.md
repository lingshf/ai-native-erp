# INV-03 采购入库过账与采购发票取消

- Sprint：S34（[库存设计 §11](../inventory-design.md#11-任务切片d653)）　依赖：INV-01a、INV-01b、INV-02（均已合并）；rebase 到 main `d3d923f`（含 INV-06 #496）　分支：`lingshf-inv-03-purchase-receipt-posting`
- 冲突域（逐个列文件）：
  - 新增（core）：`packages/core/src/application/trade-inventory-{repository,errors,lines,dates,receipt,cancel,credit}.ts`；
  - 新增（infra）：`packages/infra/src/storage/inventory-repository.ts`（把 INV-01a 的读写原语组合成 core 接口，并加高水位、之后发票、取层三个查询）；
  - 新增测试：`packages/infra/test/application/trade-inventory-receipt.test.ts`、`packages/infra/test/http/inventory-errors.test.ts`；
  - 热点挂接点：`packages/core/src/application/trade-documents.ts`、`packages/core/src/domain/trade-documents.ts`（规则名与库存类型）；
  - 契约：`packages/core/src/contracts/trade-documents.ts`，定义预览与回执中 `inventory` 的整体结构，以及入库行；
  - 小改动：`posting-adapters.ts`（TRADE 登记 INVENTORY）、`trade-action-{cancel,context,credit}.ts`、`trade-adjustments.ts`、`trade-invoice-{calculation,account-roles}.ts`、`master-data.ts`（core 仓储接口加库存）、`application/index.ts`（导出）；`infra/src/storage/{inventory-rows,master-data}.ts`、`infra/src/http/errors.ts`（`params` 透传）、`infra/src/workers/protocol.ts`（worker 错误载荷新增 `inventory` 一种，跨线程保留 `reason` 与参数）；
  - 共享单文件：`scripts/test-shard-weights.json`，新增两个测试文件各一行；
  - 受影响的 Web 测试：`packages/web/test/trade-invoices.test.tsx` 的预览夹具补 `inventory: { lines: [] }`，因为契约要求必填。页面代码不改，INV-07 负责显示；
  - **不涉及**：迁移；`http/index.ts`、`App.tsx`、Web 库存页（INV-06，PR #496）；销售出库与销货成本（INV-04）。
- 类型：应用层过账编排 + 契约
- 优先级：P1（INV-04、INV-07 的前置）

## 现状（main `9d7dcfb`；rebase 后 `d3d923f`）

- 库存三表与读写原语见 INV-01a（`infra/src/storage/inventory-*.ts`），库存商品主数据见 INV-01b（`type='stock'`，含 `inventoryAccount`、`cogsAccount`），FIFO 纯函数见 INV-02（`domain/inventory-fifo.ts`）。
- 发票的准备与确认在 `application/trade-documents.ts` 中。`resolveLines` 对 AP 只接受 `expense` 商品，库存商品一律被拒为 `product`。
- 取消门槛：`trade-action-cancel.ts`。依次检查已取消或已撤销、未结项已结算、有贷项。`TRADE` 适配器尚未登记 `INVENTORY`（`posting-adapters.ts:9`）。

## 设计决定（开发者，依据 §5）

1. **入库成本**：等于发票计算中该行的 `expense`，即行净额加不可抵扣税。这与凭证借方同源，不另算一遍。科目取发票日有效配置的 `inventoryAccount`，写入层时固化（D655）。
2. **契约结构**：`inventory: { lines: [...] }`，每行按 `kind` 区分（discriminated union）。本片只有 `kind: "receipt"`（行号、商品、数量、存货科目、成本）。INV-04 加 `kind: "issue"`（所耗层、出库成本、毛利），不需改动外层结构。预览中 `inventory` 必填，没有库存行时为空数组；回执只在有库存行时带 `inventory`。
3. **指纹**：FIFO 计划（每行入库成本与科目）进入指纹数组。主数据改动导致成本或科目变化时，返回 `fingerprint stale`。
4. **日期链（R1–R4）**：高水位等于该商品全部移动的最大记账日期。新过账与取消冲回的日期都必须 ≥ 每个涉及商品的高水位，否则拒绝 `INVENTORY_DATE_ORDER`，`params.earliestDate` 为最早可用日期。预览与确认用同一检查。
5. **取消（R5–R9）**：现有门槛先行。之后对每个涉及的商品，该发票必须是有效序列中的最后一组，否则拒绝 `INVENTORY_CANCEL_ORDER`；`params.laterDocuments` 列出之后的发票，最多 `INVENTORY_LATER_DOCUMENTS_SHOWN = 10` 张，以逗号分隔。满足条件时，用 FIFO `reverseReceipt` 把层剩余归零（剩余 ≠ 原始时断言失败），并写入 `receipt_reversal` 移动，日期为取消日（R4）。层记录保留。
6. **贷项**：贷项行指向库存商品发票行时拒绝 `INVENTORY_CREDIT_UNSUPPORTED`，路径为 `lines.<i>.sourceLineId`。
7. **写入顺序（D656）**：在同一事务内，按发票、凭证、未结项，然后库存移动，最后成本层的顺序写入。取消时先写动作记录，再写冲回移动。审计在最后写入，任何一步失败都整笔回滚。
8. **错误传输**：`TradeInventoryError` 是 `DomainError("INVALID_INPUT")` 的子类，携带 `tradeDocument` 规则名（`inventoryDateOrder` / `inventoryCancelOrder` / `inventoryCreditUnsupported`）。HTTP 错误体的 `params` 为 `{ reason, ...params }`，其他错误的 `params` 仍为 `{}`。生产环境经 SQLite worker 执行（`main.ts`），worker 只回传安全载荷：`workers/protocol.ts` 为它新增显式的 `kind: "inventory"`，只带 `reason`、`path` 与白名单参数 `earliestDate`、`laterDocuments`（`INVENTORY_ERROR_PARAMS`），主线程据此重建 `TradeInventoryError`。

## 用户可见变化

- 采购发票与采购订单的 API 接受库存商品（页面入口不在本片：采购订单下拉仍只列费用商品）；销售方向仍拒绝库存商品（规则 `product`），由 INV-04 开放。
- 采购发票含库存商品时，凭证借方由费用科目改为存货科目（含不可抵扣税），并生成一层。
- 发票预览响应新增 `inventory` 块；含库存行的发票，回执也带 `inventory`。页面暂不显示，由 INV-07 负责。
- 新增三种拒绝，对应的 `messageKey` 与 `params` 如下：
  - `api.error.tradeDocument.inventoryDateOrder`，`params.earliestDate`；
  - `api.error.tradeDocument.inventoryCancelOrder`，`params.laterDocuments`；
  - `api.error.tradeDocument.inventoryCreditUnsupported`。

  三者都带 `params.reason`。

## 导航与历史

不适用：不改页面、地址或监听。

## 范围

1. 过账：AP 发票的库存行生成入库计划，计划进入预览和指纹；确认时同一事务写入移动与层。
2. 取消：采购发票按 R5–R9 冲回层。
3. 贷项：库存行的贷项被拒绝。
4. `TRADE` 适配器登记 `INVENTORY`。
5. HTTP 错误体透传 `params`。

## 入口参数与异常

不新增路由。现有 `POST /trade/invoices/preview|confirm`、`POST /trade/open-items/:id/actions/*` 的新拒绝都是 400 `INVALID_REQUEST`，`fieldErrors` 与 `params` 见上文“用户可见变化”。

## 不在范围

- 销售出库、销货成本、所耗层的指纹、销售发票取消（INV-04）；
- C1–C3 的出库情形（INV-04 的 AC-16）；
- 存货核对（INV-05）；
- 页面显示（INV-07）；
- 库存页（INV-06）。

## 验收标准

来源文件：`packages/infra/test/application/trade-inventory-receipt.test.ts`（下称 R）；`packages/infra/test/http/inventory-errors.test.ts`（下称 E）。

| 编号 | 验收 | 证据类型 | 平台 | 来源用例 |
| --- | --- | --- | --- | --- |
| INV-AC-4 | 采购 BOLT 100×1.00，VAT 13%，50% 可抵扣：凭证依次为贷 2100 113.00、借 1310 106.50、借 1400 6.50，借贷平衡；生成一层，原始与剩余均为 100 单位、106.50，固化科目 1310；预览中的计划与回执一致 | 集成测试 | Linux CI | R `AC-4 debits inventory…` |
| INV-AC-6（入库） | 早于高水位的预览与确认都被拒绝，`earliestDate` 为高水位；取消之后高水位不降低，取消本身与之后的入库也不能早于高水位 | 集成测试 | Linux CI | R `AC-6 rejects receipts dated before…`、`AC-6 keeps the high-water after a cancellation…` |
| INV-AC-7（采购） | 两张发票各含 BOLT：先取消前一张被拒，`laterDocuments` 列出后一张；取消后一张后，前一张可以取消（R7）；被取消的层剩余为 0，记录保留，未涉及的层逐字不动；重复取消被现有门槛拒绝，且不产生移动（R9）；`foreign_key_check` 为空 | 集成测试 | Linux CI | R `AC-7 cancels only the last group…`、`AC-7 keeps the existing gates…` |
| INV-AC-8 | 对库存行开贷项被拒绝（`INVENTORY_CREDIT_UNSUPPORTED`，路径 `lines.0.sourceLineId`）；非库存行的贷项照常过账，并照旧阻止取消 | 集成测试 | Linux CI | R `AC-8 refuses a credit on a stock line…` |
| INV-AC-15（采购） | 测试替身让库存写入之后的审计步骤抛错：之后库存三表、凭证、未结项、发票均与事务前相同；同一幂等键重试后只产生一组；重放返回同一回执，也不再写入 | 集成测试 | Linux CI | R `AC-15 a failure after the inventory writes…` |
| 03-1 零成本与非库存 | 零价入库生成成本 0 的层；非库存发票的计划为空，回执不带 `inventory`，不写入移动 | 集成测试 | Linux CI | R `records a zero-cost receipt…` |
| 03-2 错误参数（生产路径） | 经真实 `SqliteExecutor` worker 与 HTTP：发票预览早于高水位返回 400，`params` 为 `{reason: INVENTORY_DATE_ORDER, earliestDate}`；取消非最后一组返回 `{reason: INVENTORY_CANCEL_ORDER, laterDocuments}`；字段错误各自正确。去掉 protocol 修复时该用例失败（`params: {}`） | 集成测试（worker + HTTP） | Linux CI | R `keeps reason, earliestDate and laterDocuments across the SQLite executor` |
| 03-3 错误格式 | formatter 对 `TradeInventoryError` 输出 `params`；其他领域拒绝的 `params` 为 `{}` | 单元测试 | Linux CI | E（两例） |

## 边界用例

| 情形 | 预期 | 用例 |
| --- | --- | --- |
| 不可取消的门槛：已取消、已结算、有贷项（现有） | 先于库存检查拒绝，规则不变 | R AC-7（重复取消）、R AC-8（有贷项） |
| 不可取消的门槛：不是最后一组（R6） | `INVENTORY_CANCEL_ORDER`，列出之后的发票 | R AC-7 |
| 不可取消的门槛：取消日早于高水位（R2/R4） | `INVENTORY_DATE_ORDER` | R AC-6（取消后） |
| 重放：同一幂等键 | 返回同一回执，不再写移动或层 | R AC-15 |
| 重试：失败回滚后再用同一键确认 | 只产生一组 | R AC-15 |
| 零成本 | 真实零成本层，不视为缺成本 | R 03-1 |
| 贷项拒绝 | 只拒绝库存行；非库存贷项不变 | R AC-8 |
| 同一发票多行同商品 | 每行一层，行号依次；取消时整组判断 | R AC-7（两行 BOLT 发票） |

## 性能考虑

- 预览新增三类查询：每个涉及商品的高水位，按 `(company, product, accounting_date, sequence)` 索引；取消时还查之后的发票（上限 10 条）与层（按主键）。
- 写入随库存行数线性增长，每行一条移动加一层，都在同一个事务内。
- 预算由 INV-08 的 S1/S2 测量；本片不单测耗时。

## 可读性

口径按[路线图 §5 ①–⑥](../roadmap.md#5-团队流程)：

- **热点文件（③）**：
  - `application/trade-documents.ts`：1088 → 1103 行，净增 15。挂接点有五处：
    - `resolveLines` 改调 `invoiceLineAccount`；
    - `prepare` 调用 `planInventoryReceipt`，计划写入指纹与预览；
    - `confirm` 展开 `inventoryReceiptField` 并调用 `writeInventoryReceipt`；
    - `confirmAction` 调用 `writeInventoryCancel`；
    - 预览类型加 `inventory`。
  - `domain/trade-documents.ts`：829 → 848 行，净增 19，只加三个规则名与库存计划类型。
- **新模块（②）**：每个文件一个职责，均不超过 110 行。
  - `trade-inventory-repository`：接口与行类型；
  - `-errors`：错误码常量与错误类；
  - `-lines`：科目角色表；
  - `-dates`：R2；
  - `-receipt`：入库的计划与写入；
  - `-cancel`：R5–R8 的计划与写入；
  - `-credit`：贷项拒绝。

  最长的函数是 `planInventoryCancel`，约 30 行。
- **不重复（④）**：入库成本取自发票计算的 `expense`；层归零复用 INV-02 的 `reverseReceipt`；存储复用 INV-01a 的读写原语，行类型由 core 定义、infra 再导出，不维护两份。原 `resolveLines` 中的方向与类型分支改为 `invoiceLineAccount` 的一张角色表；`trade-invoice-account-roles.ts` 直接用解析出的 `role`，不再重算。
- **隐式依赖**：库存写入的参数逐个解构传入（company、documentId、accountingDate、journalId），不依赖整条命令。仓储通过 `MasterDataRepository extends TradeInventoryRepository` 显式声明。
- **具名常量（⑤）**：`INVENTORY_DATE_ORDER`、`INVENTORY_CANCEL_ORDER`、`INVENTORY_CREDIT_UNSUPPORTED`、`INVENTORY_LATER_DOCUMENTS_SHOWN`。
- **确定性夹具（R4）**：测试 id 由 `fixedId(n)` 枚举生成，日期固定，不用 `randomUUID`、`Math.random` 或当前时间。

## 设计阶段质量项

- **UI**：`not_applicable`。只改响应结构，页面显示由 INV-07 负责。
- **功能边界**：`applicable`。只处理采购方向；销售方向的库存行仍拒绝，库存变化只挂在发票上。
- **性能计划**：`not_applicable`。由 INV-08 覆盖。
- **类型**：`applicable`。core 中是 TS 类型，契约中是 zod schema。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| AC-4/6/7/8/15、03-1、03-2 | `npx vitest run packages/infra/test/application/trade-inventory-receipt.test.ts` | 本机 + CI | QA |
| 03-3 | `npx vitest run packages/infra/test/http/inventory-errors.test.ts` | 本机 + CI | QA |
| 回归 | `npx vitest run packages/infra/test/application/trade-documents.test.ts packages/web/test/trade-invoices.test.tsx` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries`、`npm run test:boundaries`、`npm run build` | 本机 + CI | Reviewer |

本机 npm 镜像缺 vitest 5.1.2，因此临时用 5.1.0 运行，不提交清单变更；结果以 CI 为准。不需要真实 Chrome。

## 设计自查

- [x] 1 事实断言有来源
- [x] 2 无冲突 PR（INV-06 #496 的文件不碰）
- [x] 3 依赖与 §11 一致
- [x] 4 新增 CSS：不适用
- [x] 5 转述带上原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：不新增
- [x] 8 已通读改动条款的上下文（§5 R1–R9、D655、D656）
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款已在实际 base 上试过
- [x] 12 页面行为不变（只补测试夹具）
- [x] 13 已写“可读性”一节
- [x] 14 命令已在当前 main 上实跑
- [x] 15 门禁类验收：测试失败即判定失败
- [x] 16 不涉及 Web 字节
