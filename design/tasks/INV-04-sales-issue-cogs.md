# INV-04 销售出库与销货成本、销售发票取消、指纹含所耗层

- Sprint：S34（[库存设计 §11](../inventory-design.md#11-任务切片d653)）　依赖：INV-03（#497，同一挂接点与契约，串行）、INV-02、INV-01a/b、INV-06（均已合并）；基于 main `5a4f422`　分支：`lingshf-inv-04-sales-issue-cogs`
- 冲突域（逐个列文件，写入范围与 INV-03 相同，不加迁移）：
  - 新增（core）：`packages/core/src/application/trade-inventory-{issue,issue-write,invoice,journal}.ts`；
  - 新增（infra）：`packages/infra/src/storage/inventory-batch-reads.ts`（按批读取层与消耗）；
  - 改写（core，INV-03 已有）：`trade-inventory-{receipt,cancel,lines,errors,repository}.ts`；
  - 热点挂接点：`application/trade-documents.ts`（`prepare` 与 `confirm` 改调发票级分派）、`domain/trade-documents.ts`（规则名与出库行类型）；
  - 小改动：`application/trade-invoice-journal.ts`（第三遍压入销货成本行）、`contracts/trade-documents.ts`（`kind: "issue"`、所耗层、出库成本与毛利）、`infra/src/storage/inventory-repository.ts`（三个批量读接到 core 接口）、`infra/src/workers/protocol.ts`（白名单参数加三项）、`domain/inventory-fifo.ts`（`restore` 按层序号建 `Map`，行为不变）；
  - 新增测试：`packages/infra/test/application/trade-inventory-issue.test.ts`、`packages/infra/test/support/inventory-ledger.ts`（INV-03 与 INV-04 共用的夹具，INV-03 测试改为引用，用例不变）；
  - 共享单文件：`scripts/test-shard-weights.json`，新增一行；
  - **不涉及**：迁移；Web；`http/*`（INV-03 已透传 `params`）；`posting-adapters.ts`（INV-03 已登记 `INVENTORY`）。
- 类型：应用层过账编排 + 契约
- 优先级：P1（INV-05、INV-07、INV-08 的前置）

## 现状（main `5a4f422`）

- INV-03 已完成采购方向：AP 发票的库存行生成入库计划，进入预览与指纹；确认时写移动与层；取消按 R5–R9 冲回层；错误经 worker 与 HTTP 带 `params`。
- AR 发票仍拒绝库存商品（规则 `product`）；`trade-inventory-cancel.ts` 只认 `receipt` 移动。
- FIFO 纯函数 `consumeLines`、`restore`、`reverseReceipt` 已在 `domain/inventory-fifo.ts`（INV-02）；存储已有消耗表及其读写原语（INV-01a）。

## 设计决定（开发者，依据 §4、§5）

1. **出库成本（§4、D648）**：同一商品的各行合为一组，按行号调用 `consumeLines` 一次消耗该商品的未耗尽层（层按序列先进先出）。每行得到 `cost` 与所耗层明细（层序列、固化的存货科目、数量、成本）。毛利 `margin = 行净额 − cost`，可为负。销货成本科目取发票日有效配置的 `cogsAccount`。
2. **库存不足（§5 表、C3）**：一组的需求合计大于可用量时，整张发票被拒：`INSUFFICIENT_STOCK`，路径为该组第一行的 `lines.<i>.quantity`，`params` 为 `{product, availableQuantity, requiredQuantity}`（十进制数量字符串）。预览与确认都先规划再比较指纹，因此 C3 返回库存不足而不是 `stale`。
3. **凭证（D662，评审后修改）**：同一凭证在原有控制行、收入行、税行之后，先压借方、再压贷方：销货成本按“科目 + 维度”合计，每张发票每组一行；存货按“所耗层固化的科目 + 维度”合计，每组一行。“维度”指发票行的显式维度与默认维度（发票方默认维度被商品默认维度覆盖）：两者都相同的行解析出的凭证维度必然相同，所以合并不丢信息；有一项不同就分行。分录行取组内第一行的维度。层级明细只留在库存移动与消耗记录里，不进分录。合计为 0 的组不压分录行，但仍写移动与消耗记录。
   - **行为变化**：首版按出库行逐行压“借销货成本、贷所耗层科目”。一张 100 行的应税库存发票，只要有一行跨两个存货科目，就有 3×100 + 100 + 101 = 501 行，超过 `TRADE` 凭证 500 行上限而被拒（评审 #498）。改为合计后，同一维度下为 300 + 1 + 2 = 303 行。
   - **剩余上限**：控制行、收入行、税行仍按发票行逐行压（原有行为，本片不改）。100 行发票若每行维度都不同，销货成本与存货也无法合并，仍可能超过 500 行；这时拒绝为原有的凭证行数校验。
4. **指纹（C1–C3）**：计划整体（含每行所耗层与成本）进入指纹，沿用 INV-03 的位置。B 只取 A 用不到的余量、成本不变时（C1），A 的指纹不变；B 改变了 A 的所耗层或成本时（C2），A 返回 `fingerprint stale`，不写任何东西。
5. **写入（D656）**：确认时在同一事务内，发票、凭证、未结项写完之后，每个出库行写一条 `issue` 移动及其所耗各层的消耗记录；然后一次读出所有被消耗的层，每层只改一次剩余（扣去本发票对该层的消耗合计）。审计最后写，任何一步失败都整笔回滚。
6. **取消（R5–R9）**：现有门槛与 INV-03 的日期链、最后一组检查不变。冲回计划：一次读出该发票全部出库移动的消耗、一次读出涉及的层，用 `restore` 把所耗层加回，再对入库层用 `reverseReceipt` 归零；每条原移动写一条反向移动（`receipt` → `receipt_reversal`，`issue` → `issue_reversal`）。原凭证整张冲回，销货成本行随之冲回。
7. **按批读取（评审 #498）**：规划时一次读出发票所涉全部商品的未耗尽层，再按商品分组；写入与取消各按序列一次读层、一次读消耗。读次数与发票行数、所耗层数无关。
8. **错误传输**：新增规则名 `inventoryInsufficientStock`；worker 白名单 `INVENTORY_ERROR_PARAMS` 加 `product`、`availableQuantity`、`requiredQuantity`，经真实 `SqliteExecutor` 与 HTTP 测到 `params`。

## 用户可见变化

- 销售发票（及其 API）接受库存商品。过账时按 FIFO 结转销货成本：同一张凭证多出“借销货成本、贷存货”分录，按科目与维度合计，每组一行（D662）；不按发票行或成本层分行，层明细见库存页的移动与消耗。
- 发票预览与回执的 `inventory.lines` 新增 `kind: "issue"` 行：`cogsAccount`、`cost`（出库成本）、`margin`（毛利）、`consumptions`（所耗层明细）。页面暂不显示，由 INV-07 负责。
- 销售发票可以取消：所耗层的剩余数量与成本恢复到该发票过账之前；取消须按逆序进行（与采购相同的 `inventoryCancelOrder`）。
- 新增一种拒绝：`api.error.tradeDocument.inventoryInsufficientStock`，`params` 为 `{reason: "INSUFFICIENT_STOCK", product, availableQuantity, requiredQuantity}`，路径为不足商品的第一行数量。
- 预览之后、确认之前有别的销售消耗了同一批库存时，确认返回 `fingerprint stale`（需重新预览）或库存不足。

## 导航与历史

不适用：不改页面、地址或监听。

## 范围

1. 过账：AR 发票的库存行生成出库计划，计划进入预览与指纹；凭证加销货成本行；确认时写移动、消耗并扣减层。
2. 取消：销售发票按 R5–R9 恢复所耗层；与采购在同一序列中按逆序取消。
3. 错误：库存不足的规则名与 worker 参数。

## 入口参数与异常

不新增路由。现有 `POST /trade/invoices/preview|confirm` 的库存不足拒绝为 400 `INVALID_REQUEST`，`fieldErrors` 为 `[{path: "lines.<i>.quantity", messageKey: "api.error.tradeDocument.inventoryInsufficientStock"}]`，`params` 见上文。C2 为现有的 409 `CONFLICT`（`stale`）。

## 不在范围

- 存货核对（INV-05）；
- 页面显示出库成本、毛利与新拒绝的文案（INV-07）；
- 性能预算 S1/S2（INV-08）；
- 库存行的贷项仍被拒绝（INV-03 的 AC-8，不变）。

## 验收标准

来源文件：`packages/infra/test/application/trade-inventory-issue.test.ts`（下称 I）；`packages/infra/test/application/trade-inventory-receipt.test.ts`（下称 R，INV-03，回归）。

| 编号 | 验收 | 证据类型 | 平台 | 来源用例 |
| --- | --- | --- | --- | --- |
| INV-AC-5 | 两张采购（BOLT 10×2.00、10×4.00）后，一张销售发票含两行 BOLT 各 6：凭证依次为控制行、各行收入与销项税，再按 D662 合为“借 5000 2982、贷 1310 2982”各一行，借贷平衡；第一行成本 1278，第二行按行号接着消耗，跨两层，成本 852+852；毛利为净额减成本；预览与回执的计划相同；层剩余与消耗记录符合 FIFO；`foreign_key_check` 为空 | 集成测试 | Linux CI | I `AC-5 posts revenue…` |
| INV-AC-5（不足） | 无库存的单行，以及合计超出余量的同商品两行：预览与确认都拒绝 `INSUFFICIENT_STOCK`，`params` 正确；库存三表、凭证、未结项、发票均不变 | 集成测试 | Linux CI | I `AC-5 refuses short stock…` |
| INV-AC-6（出库） | 按 §5 示例：采购 06-01、销售 06-03、06-05 取消销售之后，补录 06-02 的销售预览与确认都被拒绝，`earliestDate` 为 06-05（高水位不降低）；历史时点 06-04、06-05 的数量与金额与示例一致；06-04 取消采购被拒，06-05 取消成功 | 集成测试 | Linux CI | I `AC-6 runs the §5 example…` |
| INV-AC-7（销售与逆序） | 入、出、出三张发票：先取消采购或第一张销售被拒，`laterDocuments` 列出之后的发票，且不写入；逆序取消后每张销售涉及的层与该发票过账之前的快照逐字相同；采购取消后层剩余为 0、记录保留；重复取消被现有门槛拒绝且不产生移动；另一商品 NUT 的层始终不动；移动种类依次为 2×`receipt`、3×`issue`、3×`issue_reversal`、`receipt_reversal` | 集成测试 | Linux CI | I `AC-7 cancels purchase, sale, sale…` |
| INV-AC-10 | 移动序列含四种移动，重启后从移动与消耗用 INV-02 纯函数重放，得到与存储逐字相同的层、消耗与在库结果 | 集成测试 | Linux CI | I `AC-10 rebuilds the same layers…` |
| INV-AC-15（销售） | 测试替身让出库写入之后的审计步骤抛错：库存三表、凭证、未结项、发票与事务前相同；同一幂等键重试只产生一组；`foreign_key_check` 为空 | 集成测试 | Linux CI | I `AC-15 a failure after the issue writes…` |
| INV-AC-16 C1 | 均一成本层：B 只取 A 用不到的余量，A 确认成功，成本等于预览 | 集成测试 | Linux CI | I `AC-16 C1…` |
| INV-AC-16 C2 | 两层成本不同（2.00、4.00），B 取走第一层 3 个，A 的所耗层与成本改变但余量仍足：A 返回 `CONFLICT`/`stale`，不写任何东西 | 集成测试 | Linux CI | I `AC-16 C2…` |
| INV-AC-16 C3 | B 使余量不足：A 返回 `INSUFFICIENT_STOCK`（先于指纹检查），不写任何东西 | 集成测试 | Linux CI | I `AC-16 C3…` |
| 04-1 零成本 | 零成本层出库：计划成本 0、毛利等于净额；写消耗，凭证无销货成本行 | 集成测试 | Linux CI | I `writes the consumptions of a zero-cost issue…` |
| 04-2 错误参数（生产路径） | 经真实 `SqliteExecutor` worker 与 HTTP：库存不足返回 400，`params` 为 `{reason, product, availableQuantity, requiredQuantity}`，字段错误路径正确 | 集成测试（worker + HTTP） | Linux CI | I `keeps reason, product…` |
| 04-3 D662 上限（确认与取消） | BOLT 先入 50.5 个（科目 1310），改绑到 1320 后再入 60 个；NUT 分两层各入 5 个（均为 1310）；100 行应税销售各 1 个（前 90 行 BOLT，后 10 行 NUT），第 51 行跨两个科目的层：确认成功，凭证 303 行（≤ 500）；1310 贷方等于 BOLT 第一层与 NUT 两层原成本之和，1320 贷方等于从第二层取走的成本，5000 借方等于计划成本合计；取消也成功，冲回凭证 303 行，三科目净额回到销售前，层剩余与销售前相同。去掉合计时该用例失败（501 行） | 集成测试 | Linux CI | I `posts and cancels a 100-line taxed sale of two SKUs…` |
| 04-4 D662 维度 | DEPT 为 D1、D2、D1 的三行：销货成本与存货各两行，D1 组合计 2 个的成本，D2 组一行 | 集成测试 | Linux CI | I `keeps lines with different dimensions apart…` |
| 04-5 按批读取 | 上述 100 行发票：预览 + 确认共读未耗尽层 2 次、读层 1 次；取消的预览 + 确认共读消耗 2 次、读层 2 次（每次调用一条 SQL），与行数和 SKU 数无关（两个 SKU 仍各 1 次） | 集成测试 | Linux CI | I `posts and cancels a 100-line taxed sale of two SKUs…` |
| 回归 | INV-03 的 AC-4/6/7/8/15 全部照旧通过（夹具迁到共用模块，用例不变） | 集成测试 | Linux CI | R（9 例） |

## 边界用例

| 情形 | 预期 | 用例 |
| --- | --- | --- |
| 库存不足：单行无库存 | `INSUFFICIENT_STOCK`，可用 0 | I AC-5（不足） |
| 库存不足：同商品多行合计超出 | 整组拒绝，路径为第一行，`requiredQuantity` 为合计 | I AC-5（不足） |
| 库存不足：预览后被别的销售耗掉（C3） | 确认时拒绝，先于指纹检查，不写入 | I AC-16 C3 |
| 跨层消耗 | 一行跨两层，消耗按层序列；贷方按所耗层科目合计 | I AC-5 |
| 跨层且跨科目、100 行 | 凭证 303 行，确认与取消都在 500 行上限内，金额按科目核对 | I 04-3 |
| 维度不同的行 | 分行；维度相同的行合计 | I 04-4 |
| 逆序取消 | 非最后一组被拒；逆序取消逐张恢复层 | I AC-7 |
| 取消日早于高水位 | `INVENTORY_DATE_ORDER` | I AC-6 |
| 重放指纹：别的销售只取余量（C1） | 指纹不变，确认成功 | I AC-16 C1 |
| 重放指纹：别的销售改变所耗层（C2） | `stale`，不写入 | I AC-16 C2 |
| 重放：同一幂等键 | 回执相同，不再写入 | I AC-15 |
| 零成本 | 写消耗，不压 0 金额分录 | I 04-1 |

## 性能考虑

- 规划一次读出发票所涉商品的未耗尽层（`inventory_layers_open` 部分索引，商品数 ≤ 100，逐个占位符）；写入一次按主键读被消耗的层；取消一次读消耗、一次读层（序列表以一个 JSON 参数经 `json_each` 传入，不受变量个数限制）。不再有按商品、按层或按移动的逐条查询（评审 #498 的 N+1）。
- 内存归集也是线性：写入一趟遍历全部消耗，按层序号用 `Map` 累加数量与成本，再按层序号的 `Map` 取层，缺层仍拒绝，每层只更新一次；取消用的 `restore`（`domain/inventory-fifo.ts`）同样按层序号建 `Map`，不再对每条消耗扫描全部层。单行跨 20,000 层时比较次数从约 4 亿降到约 4 万（评审 #498 第二轮）。
- 写入的插入条数随出库行与所耗层数线性增长，层更新每层一次，都在同一个事务内。
- 预算由 INV-08 的 S1/S2 测量；本片不单测耗时。

## 可读性

口径按[路线图 §5 ①–⑥](../roadmap.md#5-团队流程)：

- **热点文件（③）**：
  - `application/trade-documents.ts`：1091 → 1102 行（+13 −14 改动行，biome 格式化把账户角色数组拆为多行）。挂接点仍为 INV-03 的位置：`prepare` 改调 `planInvoiceInventory` 并把计划交给凭证；`confirm` 改调 `writeInvoiceInventory`。方向判断与分派都在新文件里。
  - `domain/trade-documents.ts`：842 → 868 行，净增 26，只加规则名与出库行、所耗层类型。
- **新模块（②）**：每个文件一个职责。
  - `trade-inventory-invoice`（40 行）：按发票方向分派规划，按行种类分派写入；
  - `trade-inventory-issue`（92 行）：出库的规划（`planInventoryIssue` → `issueGroup` → `issueLine`）；
  - `trade-inventory-issue-write`（89 行）：出库的写入（`writeIssueLines` → `writeIssueLine`；`tallied` 一趟按层归集，`lowered` 算层剩余）；
  - `trade-inventory-journal`（79 行）：出库计划按 D662 合计成分录金额（`inventoryIssuePostings` → `summed`）与科目角色；“维度相同”由调用方以 `DimensionGroup` 显式传入，本文件不读发票；
  - infra `inventory-batch-reads`（58 行）：三个批量读，各一条 SQL。

  函数都不超过 30 行；最长的是取消的 `reversedLayers`（约 26 行），其次是 `planInventoryIssue`（约 20 行）。
- **不重复（④）**：
  - 出库与恢复只调 INV-02 的 `consumeLines`、`restore`、`reverseReceipt`，不另写 FIFO；
  - 入库与出库共用 `stockLines`（挑出库存行）与 `distinct`；入库改写为同一形状（`planInventoryReceipt` / `writeReceiptLine`）；
  - 凭证中“发票方 + 商品”默认维度原有三处拼写，合为 `lineDefaults`；
  - 测试夹具从 INV-03 测试中抽到 `test/support/inventory-ledger.ts`，两片共用；失败审计与读次数计数共用同一个仓储替换函数 `withRepository`。
- **隐式依赖**：写入只拿显式的 `PostedInvoice`（company、documentId、accountingDate、journalId），不依赖整条命令；仓储依赖用 `Pick<TradeInventoryRepository, …>` 列出实际用到的方法；取消的反向移动种类由 `reversalKinds` 一张表给出，遇到别的种类直接拒绝。
- **具名常量（⑤）**：`INSUFFICIENT_STOCK`（复用 INV-02 的常量）、`reversalKinds`、`INVENTORY_ERROR_PARAMS`。
- **确定性夹具**：id 由 `fixedId(n)` 生成，日期固定；不用 `randomUUID`、`Math.random` 或当前时间。

## 设计阶段质量项

- **UI**：`not_applicable`。只改响应结构，页面显示由 INV-07 负责。
- **功能边界**：`applicable`。只处理销售出库与取消；贷项拒绝不变。
- **性能计划**：`not_applicable`。由 INV-08 覆盖。
- **类型**：`applicable`。core 中是 TS 类型，契约中是 zod discriminated union。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| AC-5/6/7/10/15/16、04-1 至 04-5 | `npx vitest run packages/infra/test/application/trade-inventory-issue.test.ts` | 本机 + CI | QA |
| 回归 | `npx vitest run packages/infra/test/application/trade-inventory-receipt.test.ts packages/infra/test/application/trade-documents.test.ts packages/infra/test/http/inventory-errors.test.ts packages/core/test/domain/inventory-fifo.test.ts packages/core/test/contracts/contracts.test.ts` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries`、`npm run test:boundaries`、`npm run build` | 本机 + CI | Reviewer |

本机 npm 镜像缺 vitest 5.1.2，因此临时用 5.1.0 运行，不提交清单变更；结果以 CI 为准。本片无 UI，不需要 Chrome。

## 设计自查

- [x] 1 事实断言有来源
- [x] 2 无冲突 PR
- [x] 3 依赖与 §11 一致（INV-03 之后串行）
- [x] 4 新增 CSS：不适用
- [x] 5 转述带上原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：不新增
- [x] 8 已通读改动条款的上下文（§4、§5 R1–R9、C1–C3、D648、D656）
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款已在实际 base 上试过
- [x] 12 页面行为不变
- [x] 13 已写“可读性”一节
- [x] 14 命令已在当前 base 上实跑
- [x] 15 门禁类验收：测试失败即判定失败
- [x] 16 不涉及 Web 字节
