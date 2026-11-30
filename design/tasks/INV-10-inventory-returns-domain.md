# INV-10 库存退货：成本计算纯函数

- Sprint：S36（[计划](S36.md#invb-des-与-inv-b-开发)；[库存设计 §15](../inventory-design.md#15-inv-b-库存退货与贷项d696d707)）　依赖：INVB-DES 合并（可与 INV-09 并行）　建议分支：`inv-10-inventory-returns-domain`
- 冲突域（逐个列文件）：
  - 新增：`packages/core/src/domain/inventory-returns.ts`；
  - 新增测试：`packages/core/test/domain/inventory-returns.test.ts`；`scripts/test-shard-weights.json` 追加一行（与其他改权重的切片按合并顺序串行）；
  - 受影响的 e2e 断言：无；受影响的文档：无；
  - **不涉及**：`inventory-fifo.ts`（只读引用其舍入工具，不改）、存储、应用层、页面。
- 类型：领域纯函数
- 优先级：P1（INV-AC-17、19、20 的核心）

## 现状（main `9d19c98`）

- FIFO 出库与层内舍入在 `packages/core/src/domain/inventory-fifo.ts`（287 行），D650 规则：未扣完时按剩余成本 × 消耗量 / 剩余量 half-up，最后一次吃尽尾差，中间值用 BigInt 有理数。
- 贷项金额的累计配额舍入在 `packages/core/src/application/trade-action-credit-line.ts:64-105`。

## 设计决定（产品负责人）

按 [§15.2](../inventory-design.md#152-采购退货成本与上限d697)（D697）与 [§15.3](../inventory-design.md#153-销售退货成本拆分舍入与新层d698)（D698）：

1. `purchaseReturnCost(layer, quantity)`：输入层的剩余量与剩余成本、退货量；退货量 > 剩余量时返回“层不足”结果（含可用量），否则按 D650 返回成本。
2. `salesReturnPlan(consumptions, previousReturned, quantity)`：输入原出库的消耗（层序、科目、数量、成本）、此前未取消的累计退货量与本次退货量；按消耗逆序分配，按累计配额舍入，返回按科目合计的 `{account, quantity, cost, parts}` 列表；累计超过原出库量时返回“超量”结果（应用层已先由可贷数量拦住，这里是防御）。
3. 舍入工具复用 `inventory-fifo.ts` 已导出的 half-up 有理数函数；如未导出，在本文件内写一个小函数，不改 `inventory-fifo.ts`。
4. 纯函数：不读时钟、不读存储、不抛业务错误（以结果类型返回）。

用户可见变化：无（纯函数，INV-11 接入前不被调用）。

## 导航与历史

不适用：不改页面。

## R3 对话框

不适用：不涉及浏览器取证。

## 夹具时间与 ID

不适用：纯函数测试只用字面量输入，不写账套。

## 范围

`inventory-returns.ts` 的两个函数与其结果类型。

## 入口参数与异常

不适用：无 URL 或命令参数；非法输入（数量 ≤ 0）由调用方的契约校验拦住，函数以断言保护。

## 不在范围

存储、过账、指纹、页面。

## 验收标准

来源文件：`packages/core/test/domain/inventory-returns.test.ts`（下称 R）。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（INV-AC-17） | 采购退货：层剩余 10 / 1,000 分，退 3 → 300；剩余 7 / 700 再退 7 → 700（吃尽）；剩余 3 / 100 退 1 → 33（half-up） | 单元测试 | Linux CI | R 新增 `purchase return cost` |
| 2（INV-AC-18） | 采购退货超过层剩余返回“层不足”，含可用量 | 单元测试 | Linux CI | R 新增 `purchase return layer short` |
| 3（INV-AC-19） | 销售退货：两条消耗（层 A 科目 1310 数量 4 成本 400；层 B 科目 1320 数量 6 成本 610），退 5 → 先从 B 退 5，成本 round(610×5/6)=508，返回一项 1320；再退 5 → B 剩 1（610−508=102）、A 4（400），返回两项 | 单元测试 | Linux CI | R 新增 `sales return reverse order` |
| 4（INV-AC-20） | 性质测试：任意消耗组与任意分次方式（确定性伪随机，种子固定），累计成本只取决于累计量，全退时等于原成本之和 | 单元测试 | Linux CI | R 新增 `sales return cumulative quota` |
| 5 | 超量返回“超量”结果 | 单元测试 | Linux CI | R 新增 `sales return over issued` |

## 性能考虑

- **规模**：一次计算只涉及一条出库的消耗（受单行出库跨层数限制）或一个层，复杂度与消耗数线性。
- **其余**：不适用（无 I/O、无页面）；整体预算由 INV-13 的 S7–S9 覆盖。

## 可读性

- **热点文件**：无（新文件；不改 `inventory-fifo.ts`）。
- **结构**：新文件 ≤ 200 行；每个函数 ≤ 80 行，嵌套 ≤ 3 层；结果类型用可辨识联合。
- **命名**：函数名与 §15 术语一致（采购退货、销售退货、累计配额）。

## 设计阶段质量项

- **UI**：`not_applicable`。只加 core 纯函数，无页面引用。
- **功能边界**：`applicable`。只算成本与拆分，不写入；层与消耗由调用方读好传入。
- **性能计划**：`not_applicable`。纯函数复杂度与输入线性，不在任何预算路径上单独计时；由 INV-13 端到端覆盖。
- **类型**：`applicable`。TS 原生类型；金额与数量用 `bigint` 或现有整数约定，与 `inventory-fifo.ts` 一致。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–5 | `npx vitest run packages/core/test/domain/inventory-returns.test.ts` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

附 vitest 汇总行原文；性质测试的种子写在用例名中。

## 设计自查

- [x] 1 事实断言有来源（见“现状”）
- [x] 2 无进行中的冲突 PR（S36 泳道：REFAC-44/45 写入域不相交）
- [x] 3 依赖与 [§15.16](../inventory-design.md#1516-切片) 一致
- [x] 4 新增 CSS：不适用
- [x] 5 转述带原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：不适用
- [x] 8 已通读 §5、§6、§15 与 D646–D662
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款：例子数值已按 §15.3 公式手算，写在验收 3
- [x] 12 受影响的 e2e：无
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
