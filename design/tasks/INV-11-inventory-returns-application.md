# INV-11 库存退货：贷项命令、过账与取消

- Sprint：S36（[计划](S36.md#invb-des-与-inv-b-开发)；[库存设计 §15](../inventory-design.md#15-inv-b-库存退货与贷项d696d707)）　依赖：INV-09、INV-10 已合并　建议分支：`inv-11-inventory-returns-application`
- 冲突域（逐个列文件）：
  - 契约：`packages/core/src/contracts/trade-documents.ts`（贷项行可选 `movement:"return"`；预览 `creditLines` 加 `returnCost`、`marginEffect`；取消拒绝参数加 `laterCredits`）；
  - 领域规则名：`packages/core/src/domain/trade-documents.ts`（`:34` 一带加 `inventoryReturnLayerShort`）；
  - 应用：新增 `packages/core/src/application/trade-inventory-return.ts`（退货计划、写入计划、取消计划）；改 `trade-inventory-credit.ts`（`assertNoInventoryCredit` 只拒绝不带 `movement` 的库存商品行）、`trade-action-credit.ts`、`trade-action-credit-line.ts`（库存行的贷记科目改为层科目与成本，尾差记销货成本）、`trade-action-cancel.ts`（贷项取消挂接退货冲回）、`trade-inventory-errors.ts`（新错误码 `INVENTORY_RETURN_LAYER_SHORT`；`INVENTORY_CANCEL_ORDER` 加 `laterCredits`）、`trade-inventory-journal.ts`（销售退货的存货 / 销货成本分组）；
  - 取消计划：`trade-inventory-cancel.ts`（原发票取消只保留 `credit_id IS NULL` 的 `receipt`/`issue`；调用后续单据查询时传 `self`）；
  - 未结项：契约 `openItemSchema`（`contracts/trade-documents.ts:292`）加 `stockLines`；存储 `packages/infra/src/storage/trade-document-open-items.ts` 与 `trade-document-rows.ts`（每页一次批读移动表）；
  - 热点：`packages/core/src/application/trade-documents.ts`（`prepared.inventory` 由 `InventoryCancelPlan` 泛化为“取消计划或退货计划”，`:350-378` 写入顺序不变）；
  - 新增测试：`packages/infra/test/application/trade-inventory-return.test.ts`（必要时拆出 `trade-inventory-return-cancel.test.ts`）；`scripts/test-shard-weights.json` 追加（按合并顺序串行）；
  - 受影响的 e2e 断言：“须随本任务改”——唯一命中 `packages/infra/test/application/trade-inventory-receipt.test.ts:211`（`inventoryRejection("INVENTORY_CREDIT_UNSUPPORTED", "lines.0.sourceLineId")`；检索 `git grep -n -i "CREDIT_UNSUPPORTED" -- packages`，其余命中都在产品代码）。该用例的请求不带 `movement`，断言继续成立，只把用例名改为“不带 movement 时仍拒绝”；成功路径写在新测试里；
  - 受影响的文档：HTTP 契约说明随 OpenAPI 生成（若有生成文件则同 PR 更新）；用户文档由 INV-12 写；
  - **不涉及**：迁移、页面、`inventory-fifo.ts`、`business-events/settings.tsx`（REFAC-44）、`TradePeriodAdmission.tsx`（REFAC-45）。
- 类型：契约 + 应用
- 优先级：P1（INV-AC-17–26）

## 现状（main `9d19c98`）

- 贷项命令 `{kind:"credit", invoiceId, revision, lines:[{sourceLineId, quantity}]}`（`packages/core/src/contracts/trade-documents.ts:350-355`）。
- 库存商品行由 `assertNoInventoryCredit` 拒绝（`packages/core/src/application/trade-inventory-credit.ts:8-18`，调用在 `trade-action-credit.ts:24`），路径 `lines.<i>.sourceLineId`。
- 贷项金额累计配额舍入（`trade-action-credit-line.ts:64-105`）；库存商品行的贷记科目是原费用行科目，即存货科目。
- 动作确认写入顺序：凭证 → 未结项与来源 → 动作 → 库存（`prepared.inventory` 为 `InventoryCancelPlan`）→ 审计（`application/trade-documents.ts:350-378`）。
- 取消门槛（`trade-action-cancel.ts`）：期初项拒绝；有未取消贷项的发票拒绝；库存冲回计划只对发票生成。
- 期初未结项不可贷（`trade-action-credit.ts:61`，D30）。
- `planInventoryCancel` 按 `document_id` 读全部移动（`trade-inventory-cancel.ts:37`），非 `receipt`/`issue` 即报错（`:47-51`）；后续组查询以 `documentId` 排除自身（`:56-66`）。
- 未结项响应（`openItemSchema`，`contracts/trade-documents.ts:292-320`）没有行级信息。

## 设计决定（产品负责人）

按 §15.1–§15.10（D696–D706）：

1. 契约：`movement` 可选，取值只有 `"return"`；非库存行带它时报形状错误，路径 `lines.<i>.movement`（D696）。响应只加字段，请求的严格 schema 只加这一可选字段，旧请求逐字兼容。
2. 退货计划：采购按源入库层（INV-10 `purchaseReturnCost`）；销售按源出库消耗（INV-10 `salesReturnPlan`，累计量来自 INV-09 的读取）。计划进入 `ctx.dependencies` 与预览（D704）。
3. 过账（D703）：采购行贷存货（层科目、层成本），尾差记商品在原发票日配置的销货成本科目；销售另加“借存货 / 贷销货成本”，按 D662 分组；零行不写，移动照写；同一张凭证。
4. 写入：在动作写入之后、审计之前写库存（D656，`credit_id` 的父记录已存在）。
5. 取消：贷项取消按 `credit_id` 生成冲回；R5/R6 扩展为单据组，拒绝参数含 `laterDocuments` 与 `laterCredits`（D702）。
6. 日期：退货按 R2 校验贷项日；冲回按 R4（D701）。
7. 错误：`INVENTORY_RETURN_LAYER_SHORT {product, available, required}` 在比较指纹之前检查（C3）。
8. 原发票取消只取原始过账移动，后续依赖按带类型的自身组排除（§15.7 D702）；`assertNoInventoryCredit` 同样只看原始移动。
9. 未结项响应加 `stockLines`（§15.11 D707）：发票项列出有原始库存移动的行 id，其他项为空数组；每页一次批读，走 `inventory_movements_document` 索引。

用户可见变化：接口层面——贷项命令接受 `movement:"return"`，库存商品行可以贷项退货；预览多出退货成本与毛利影响字段；取消拒绝多出 `laterCredits`。页面变化由 INV-12 交付。

## 导航与历史

不适用：不改页面。

## R3 对话框

不适用：不涉及浏览器取证。

## 夹具时间与 ID

集成测试夹具沿用 `packages/infra/test/support/inventory-fixture.ts` 与 `inventory-ledger.ts`：日期、单据号、动作 id 全部由参数注入（`{ date, nextId }`），不调用 `randomUUID` 或 `new Date()`。证据：同一参数两次生成后，对库存三表与 `journal_lines` 按主键导出的 SHA-256 相同，PR 正文附命令与完整哈希。被测请求的幂等键属于“不在此列”的例外类别。

## 范围

契约、应用编排、过账、取消、错误码与规则名。

## 入口参数与异常

| 参数 | 情形 | 表现 | 恢复路径 |
| --- | --- | --- | --- |
| `lines[i].movement` | 非 `"return"` 的值 | 形状错误 400，路径 `lines.<i>.movement` | 去掉或改为 `return` |
| `lines[i].movement` | 非库存行带 `movement` | 形状错误 400，同上 | 去掉该字段 |
| `lines[i].movement` | 库存行缺 `movement` | `INVENTORY_CREDIT_UNSUPPORTED`（路径 `lines.<i>.sourceLineId`） | 加 `movement:"return"` |
| `lines[i].quantity` | 超过层剩余（采购） | `INVENTORY_RETURN_LAYER_SHORT` | 减少数量 |
| `date` | 早于高水位 | `INVENTORY_DATE_ORDER`（含最早可用日期） | 改日期 |
| 取消 `actionId` | 有后续单据组 | `INVENTORY_CANCEL_ORDER`（`laterDocuments`、`laterCredits`） | 先逆序取消后续单据 |

## 不在范围

页面与文案（INV-12）、基准（INV-13）、仅价格折让（D696 否决）。

## 验收标准

来源文件：`packages/infra/test/application/trade-inventory-return.test.ts`（下称 T）。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（INV-AC-17、18） | 采购退货成本只扣源层；超可贷数量报现有错误；超层剩余报 `INVENTORY_RETURN_LAYER_SHORT`，库存三表、凭证、未结项无写入 | 集成测试 | Linux CI | T 新增 `purchase return …` |
| 2（INV-AC-19、20） | 销售退货按逆序累计配额；每科目一个新层；两次退完与一次退完累计成本相同；新层随后可被 FIFO 出库消耗且排最新 | 集成测试 | Linux CI | T 新增 `sales return …` |
| 3（INV-AC-21） | 凭证分录逐行断言（采购：AP、存货、进项税、尾差销货成本；销售：收入、销项税、AR、存货、销货成本）；按 D662 分组；零行不写而移动照写；只有一张凭证 | 集成测试 | Linux CI | T 新增 `credit journal …` |
| 4（INV-AC-22） | 每一步之后存货核对差额为 0；`asOf` 历史与重放包含新种类 | 集成测试 | Linux CI | T 新增 `reconciles after returns` |
| 5（INV-AC-23） | 贷项取消：采购加回层、销售清零新层，凭证冲回；有后续发票或贷项时拒绝，参数分别列出；有未取消贷项的发票不可取消；同发票两次退货，先取消早一笔被拒（`laterCredits` 为晚一笔）；逆序取消两笔后原发票可取消；逆序全部取消后回到初始余额 | 集成测试 | Linux CI | T 新增 `credit cancel …`、`same invoice two returns` |
| 6（INV-AC-24） | 退货早于高水位报 `INVENTORY_DATE_ORDER`；冲回日 = 取消日 | 集成测试 | Linux CI | T 新增 `return dates` |
| 7（INV-AC-25） | C1、C2、C3 各一例（先预览 A，确认 B，再确认 A） | 集成测试 | Linux CI | T 新增 `C1…C3` |
| 8（INV-AC-26） | §15.10 (a)–(d) 各一例，拒绝且无写入 | 集成测试 | Linux CI | T 新增 `unsupported …` |
| 9 | 回归：现有贷项、库存、核对测试全部通过；不带 `movement` 的非库存行贷项逐字不变 | 集成测试 | Linux CI | 现有 `trade-documents.test.ts`、`trade-inventory-issue.test.ts`、`trade-inventory-receipt.test.ts` |
| 10（INV-AC-27 数据） | 未结项响应：含库存行与非库存行的发票，`stockLines` 只列库存行；退货与退货冲回不影响该列表；非发票项为空数组；每页查询次数与改前相同加一次批读 | 集成测试 | Linux CI | T 新增 `open items stock lines` |

## 性能考虑

- **规模**：100 行贷项（D652 夹具）。
- **读写路径**：采购退货按主键读层；销售退货按主键前缀读消耗，累计量走 `inventory_movements_source` 索引；取消走 `inventory_movements_credit` 索引。批量读取，不逐行查询（沿用 `packages/infra/src/storage/inventory-batch-reads.ts:26-54` 的 `IN (…)` 批读方式）。
- **事务**：沿用动作确认的单事务。
- **未结项读**：每页（≤ 100 项）多一次批读，热读 p95 仍 ≤ 1,000 ms（[product-guidelines.md:38-40](../product-guidelines.md)）；PR 正文附改前、改后同一夹具的页读耗时原文。
- **预算**：预览、确认、取消 p95 各 ≤ 2,000 ms（[product-guidelines.md:38-40](../product-guidelines.md)），由 INV-13 测量。

## 可读性

- **热点文件**（开工时贴 `wc -l` 原文）：`application/trade-documents.ts`（1102）净增 ≤ 10；`domain/trade-documents.ts`（868）净增 ≤ 15；`contracts/trade-documents.ts`（831）净增 ≤ 25。合计不超过每 PR 100 行。
- **结构**：退货编排放新文件 `trade-inventory-return.ts`；`trade-action-credit.ts`、`trade-action-cancel.ts` 各只加挂接点（各 ≤ 30 行）；新函数 ≤ 80 行，嵌套 ≤ 3 层。
- **集中登记**：错误码只在 `trade-inventory-errors.ts`；规则名只在 `domain/trade-documents.ts`。

## 设计阶段质量项

- **UI**：`not_applicable`。只改接口与应用层；页面由 INV-12 交付，本片不触及打包产物。
- **功能边界**：`applicable`。应用层编排计划与过账；成本由 INV-10 计算；写入由 INV-09 存储完成；失败时整笔回滚。
- **性能计划**：`applicable`。见“性能考虑”，预算由 INV-13 验证。
- **类型**：`applicable`。TS 原生类型；契约用现有 schema 工具。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–8 | `npx vitest run packages/infra/test/application/trade-inventory-return.test.ts` | 本机 + CI | QA |
| 9 | `npx vitest run packages/infra/test/application/trade-documents.test.ts packages/infra/test/application/trade-inventory-issue.test.ts packages/infra/test/application/trade-inventory-receipt.test.ts packages/infra/test/application/trade-reporting-inventory.test.ts` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries`、`npm run test:boundaries`、`npm run build` | 本机 + CI | Reviewer |

附 vitest 汇总行原文；昂贵夹具每文件一次；单个用例 > 2 s 写明原因。

## 设计自查

- [x] 1 事实断言有来源（见“现状”）
- [x] 2 无进行中的冲突 PR（S36 泳道：REFAC-44/45 写入域不相交）
- [x] 3 依赖与 [§15.16](../inventory-design.md#1516-切片) 一致
- [x] 4 新增 CSS：不适用
- [x] 5 转述带原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：已逐个列出（见上表）
- [x] 8 已通读 §5、§6、§15 与 D646–D662
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款：分录逐行断言的例子在开工时于实际 base 上跑一次并贴输出
- [x] 12 受影响的 e2e：见冲突域（检索命令已列）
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
