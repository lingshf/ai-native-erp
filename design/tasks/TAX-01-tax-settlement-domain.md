# TAX-01 月度税结算：纯函数

- Sprint：S37 及以后（[税设计](../tax-design.md)；[S36 计划](S36.md#s36-期间决定) D684）　依赖：TAX-DES 合并（可与 TAX-02 并行）　建议分支：`tax-01-tax-settlement-domain`
- 冲突域（逐个列文件）：
  - 新增：`packages/core/src/domain/tax-settlement.ts`；在 `packages/core/src/domain/index.ts` 导出；
  - 新增测试：`packages/core/test/domain/tax-settlement.test.ts`；`scripts/test-shard-weights.json` 追加一行（与其他改权重的切片按合并顺序串行）；
  - **不涉及**：存储、应用层、HTTP、页面。
- 类型：领域纯函数　优先级：P2

## 现状（main `3b6e512`）

- 没有税结算代码；税科目行由 `packages/core/src/application/trade-invoice-journal.ts:140-143` 按发票行生成，带维度、不带税码。
- 普通凭证行数上限 500（`packages/core/src/domain/journals.ts:159`）。

## 设计决定（产品负责人）

按 [§4](../tax-design.md#4-规则表) 与 [§6](../tax-design.md#6-核对d719)：

1. `settlementPlan(details, settlementAccount)`：输入明细（`entryId`、`lineNo`、`account`、`dimensions`、`netMinor` = 借 − 贷，`accountType` 资产/负债）；按（科目，维度规范化 JSON）分组，组按（科目，维度）排序编号，**保留净额为 0 的组**（它们的明细同样要认领）；输出全部组（非零组带凭证行号）、凭证行（R6：非零组各一行，`amount` ≠ 0 时加结算科目行；全部组为 0 时凭证行为空，表示零额结算单）、`inputMinor`、`outputMinor`、`amount`（R7）；凭证行数 > 500 时返回“过大”结果。
2. `taxPosition(events)`：输入按序的有效事件（结算 `amount` 与税期、支付金额）；按 R9 返回应缴与留抵批次（产生事件序号、来源税期、剩余额）：负结算先冲应缴，超出部分才建批次；批次按产生顺序先进先出。
3. `reconcileTax(input)`：输入各科目的 GL、未认领、其他来源，以及有效结算单与支付合计；按 §6 返回每个科目的差额与头寸自检结果。
4. 纯函数：不读时钟、不读存储，结果用可辨识联合返回，不抛业务错误；金额用 `bigint` 计算，输出前按现有 `checkedMinor`（`packages/core/src/domain/index.ts:55`）约定转换。

用户可见变化：无。

## 导航与历史

不适用。

## R3 对话框

不适用。

## 夹具时间与 ID

不适用：测试只用字面量输入。

## 范围

三个函数与其类型。

## 入口参数与异常

不适用：无 URL 或命令参数；调用方保证输入形状。

## 不在范围

读明细、写结算单、过账、页面。

## 验收标准

来源文件：`packages/core/test/domain/tax-settlement.test.ts`（下称 D）。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（TAX-AC-1） | [§4](../tax-design.md#4-规则表) 例的五步：应缴 400 → 支付后 0 → 留抵（2026-08，600）→ 应缴 300 → 更正后应缴 350；去掉最后两个事件后回到 0 与（2026-08，600） | 单元测试 | Linux CI | D `position example` |
| 2（TAX-AC-3） | 分组：两条同科目同维度明细合并，不同维度分开，净额 0 的组不出凭证行；结算科目行为合计的相反数；借贷平衡 | 单元测试 | Linux CI | D `plan groups` |
| 2a（TAX-AC-21） | 净额为零：同组原发票 100 + 冲回 −100 → 1 组净额 0、明细 2 条、凭证行为空、`amount` 0；跨组销项 300、进项 300 → 凭证 2 行、无结算科目行、无零额行 | 单元测试 | Linux CI | D `plan zero` |
| 3（TAX-AC-9） | 500 个非零组且 `amount` ≠ 0（凭证 501 行）返回“过大”；499 个非零组成功；另加 600 个净额 0 的组不影响结果 | 单元测试 | Linux CI | D `plan too large` |
| 4（TAX-AC-4） | 两个留抵批次（7 月 100、8 月 200），9 月应缴 250 → 冲抵 7 月 100、8 月 150，剩（2026-08，50） | 单元测试 | Linux CI | D `carry forward fifo` |
| 4a（TAX-AC-1） | 应缴 400 时结算 −200 / −400 / −600：应缴 200 无批次；应缴 0 无批次；应缴 0、批次 200 | 单元测试 | Linux CI | D `negative against payable` |
| 4b（TAX-AC-1） | 乱序：先建 2026-09 批次 100、再建 2026-08 批次 100，结算 150 → 剩（2026-08，50），不是（2026-09，50） | 单元测试 | Linux CI | D `fifo by creation` |
| 5（TAX-AC-14） | 核对：相符时差额全 0；一个科目其他来源多 40 时只有该科目差额 40；头寸自检不成立时标出 | 单元测试 | Linux CI | D `reconcile` |
| 6 | 维度键顺序不同的同一维度视为同组 | 单元测试 | Linux CI | D `dimension key order` |

## 性能考虑

- 线性于明细数；10,000 条明细一次分组为内存操作。整体预算由 TAX-05 覆盖。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 结算计算放在 `domain/` 的纯函数中（TAX-01），其他切片只调用，不复制公式。
- 热点文件（`packages/core/src/application/trade-documents.ts` 等三个 `trade-documents.ts`）不改；若必须改，每个 PR 净增 ≤ 100 行并预先说明。
- 本切片：新文件 ≤ 250 行；每个函数 ≤ 80 行。

## 设计阶段质量项

- **UI**：`not_applicable`。只加 core 纯函数。
- **功能边界**：`applicable`。只计算，不读写。
- **性能计划**：`not_applicable`。由 TAX-05 端到端覆盖。
- **类型**：`applicable`。金额 `bigint`；结果为可辨识联合。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–6 | `npx vitest run packages/core/test/domain/tax-settlement.test.ts` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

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
