# INV-02 FIFO 纯函数

- Sprint：S34（[库存设计 §11](../inventory-design.md#11-任务切片d653)）　依赖：无（与 INV-01a 并行）　建议分支：`inv-02-inventory-fifo`
- 冲突域（逐个列文件）：
  - 新增：`packages/core/src/domain/inventory-fifo.ts`；测试 `packages/core/test/domain/inventory-fifo.test.ts`；
  - 共享单文件：`scripts/test-shard-weights.json`（只追加新测试文件一行权重；`scripts/ci.ts:110-131` 的 `shardWeightProblems` 对缺权重的测试文件报错，不加则 CI 失败。估计值 60 ms，手填）；
  - 取证所需观测点 / 新增测试文件：同上测试文件，无 `test/support/` 辅助；
  - 受影响的 e2e 断言：无（不改页面；`git grep -n "inventory" -- packages/web/test e2e` 无与本模块相关的断言）；
  - 受影响的文档引用：无（新文件，不搬移）；
  - 受影响的文档：无（不改行为、命令、配置或文案；`docs/` 中无 FIFO 计算描述，`git grep -n -i fifo -- docs` 无结果）；
  - **不涉及**：`packages/core/src/domain/index.ts`（不加导出，INV-03/04 直接从模块路径导入）、迁移 / schema、存储（INV-01a）、过账编排（INV-03/04）、契约与 HTTP。
- 类型：领域纯函数
- 优先级：P1（INV-03、04 的前置）

## 现状（main `b1c22ac`）

- 计算契约见[库存设计 §4](../inventory-design.md#4-成本方法fifod643)“计算契约”；成本舍入 D650；冲回内容 R8（§5）；守恒式 INV-AC-3（§3）。
- 共享 half-up 舍入：`packages/core/src/domain/trade-calculation-values.ts:36`（`halfUp(numerator, denominator)`，BigInt），本任务复用，不另写。
- 存储行（INV-01a）用 `number` 存数量 micros 与成本 minor：`packages/infra/src/storage/inventory-rows.ts`（`InventoryLayer`、`InventoryConsumption`）。本模块的层与消耗字段与之同名同义（不含 `company`、`product`），由 INV-03/04 映射。
- `DomainError.issue` 是封闭联合类型（`packages/core/src/domain/index.ts:21-31`），本任务不改 `index.ts`，故在本模块内以 `FifoInputError extends DomainError` 携带规则名。

## 设计决定（产品负责人）

1. **数值类型**：接口用 `number`（安全整数，与存储行一致）；层内成本的中间值 `剩余成本 × 消耗量` 用 BigInt 计算后 half-up 舍入（D650），因此乘积超出 2^53 也精确。
2. **不可变**：所有函数不修改入参，返回新数组；层按顺序号升序返回（`consume` 起）。
3. **`consumeLines`**：§4“同一发票多行同一商品按行号依次消耗”的落点。整组先比总量，不足时返回 `INSUFFICIENT_STOCK`（可用量 = 全部剩余，需求量 = 各行之和），任何一行都不扣。行号重复视为非法输入。
4. **`reverseReceipt`**（契约补充，不与 §4 冲突）：R8“取消采购发票，该层剩余归零”与 R6“实现仍断言剩余 = 原始”的纯函数落点；AC-3 的四种移动序列需要它。剩余 ≠ 原始时拒绝（`layer-consumed`）。
5. **`restore` 的防护**：消耗指向不存在的层、科目与层的固化科目不同（D655）、或退回后剩余超过原始时，拒绝且不改任何层。
6. **错误**：输入非法抛 `FifoInputError`（`DomainError("INVALID_INPUT")` 子类，带 `rule`）；库存不足不是异常，按 §4 以结果值返回 `{ ok: false, code: "INSUFFICIENT_STOCK", availableMicros, requiredMicros }`，错误码为具名常量 `INSUFFICIENT_STOCK`。
   - **合计溢出**（评审 #494）：在库量、多行需求量、跨层出库成本与层剩余的加减都用 BigInt 精确累加；结果超出安全整数（`Number.MAX_SAFE_INTEGER`）时抛 `DomainError("OVERFLOW")`（与 `checkedMinor`，`packages/core/src/domain/index.ts:54-62` 同一约定），不静默舍入。
7. **用户可见变化**：无（只新增 core 纯函数，尚无调用方）。

## 导航与历史

不适用：不改页面、地址或监听。

## 范围

1. `receive(layers, receipt)`：追加一层；数量 > 0，成本 ≥ 0（零成本合法），顺序号必须大于已有各层。
2. `consume(layers, quantityMicros)`：按顺序号从最早的剩余层扣；跳过剩余为 0 的层；不足时返回 `INSUFFICIENT_STOCK`，不扣任何层。
3. 层内成本（D650）：`q < r` 取 `halfUp(c × q, r)`；`q = r` 取 `c`。
4. `consumeLines(layers, lines)`：设计决定 3。
5. `restore(layers, consumptions)`：按消耗记录原样退回（R8）。
6. `reverseReceipt(layers, layerSequence)`：设计决定 4。
7. `availableMicros(layers)`：在库数量（层剩余之和）。

## 入口参数与异常

不适用：不涉及 URL、查询或路径参数。函数级的非法输入见设计决定 5、6。

## 不在范围

- 存储读写（INV-01a）、过账与凭证、日期链 R1–R4 与取消资格 R5–R7、R9 的判断（INV-03/04，依赖持久化的移动序列）；本模块只负责“给定层与动作，算出新层与消耗”。
- 指纹、预览与确认（INV-03/04）；重放持久化数据（INV-04 的 AC-10）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源（`inventory-fifo.test.ts` 用例） |
| --- | --- | --- | --- | --- |
| AC-3.1 入库 | 追加一层，剩余 = 原始，零成本合法；数量 ≤ 0 或非整数、成本 < 0、顺序号不前进被拒绝 | 单元测试 | Linux CI | `receive › appends…`、`receive › rejects…` |
| AC-3.2 跨层出库 | 先扣最早层再进入下一层，消耗记录带层号、固化科目、数量与成本；入参不变 | 单元测试 | Linux CI | `consume › takes from the earliest layer first…` |
| AC-3.3 层尾吃尽 | 3 单位 100 分逐个扣：33、34（33.5 half-up）、33（吃尽尾差），层归零 | 单元测试 | Linux CI | `consume › rounds partial takes half-up…` |
| AC-3.4 不足拒绝且不扣层 | 返回 `INSUFFICIENT_STOCK` 与可用量、需求量；空层集同样；层不变；多行整组不足时任一行都不扣 | 单元测试 | Linux CI | `consume › rejects short stock…`、`consumeLines › rejects the whole group…` |
| AC-3.5 按消耗退回 | 退回后层与该次出库前逐字相同；未知层、科目不符、超过原始被拒绝 | 单元测试 | Linux CI | `restore › …`（两例） |
| AC-3.6 守恒（确定性序列） | 固定种子（1、7、42、20261128）各 400 步，含 receipt、issue（1–3 行）、取消最后一组（issue_reversal、receipt_reversal），两个存货科目；**每一步**之后按科目：数量与成本各自满足 `Σreceipt − Σreceipt_reversal − Σissue + Σissue_reversal = Σ层剩余`；四种移动都出现；取消销售后所涉层与该发票过账前快照相同 | 单元测试（确定性序列） | Linux CI | `conservation over deterministic sequences › seed …` |
| 02-7 拆层与多行 | 同一发票两行乱序给出，按行号依次消耗，第二行跨层 | 单元测试 | Linux CI | `consumeLines › consumes lines of one invoice in line-number order` |
| 02-8 零成本 | 零成本层被消耗时照写消耗记录，成本 0 | 单元测试 | Linux CI | `consume › records a consumption with zero cost…` |
| 02-9 舍入精度 | `成本 × 数量` 超过 2^53 时结果仍精确（3,002,399,751） | 单元测试 | Linux CI | `consume › keeps exact rational precision…` |
| 02-10 采购冲回 | 未动层归零并返回原始数量与成本；已被消耗或不存在的层被拒绝 | 单元测试 | Linux CI | `reverseReceipt › …`（两例） |
| 02-11 合计溢出 | 在库量（`MAX_SAFE_INTEGER` 层 + 2 层）、跨层出库成本、多行需求量超出安全整数时抛 `OVERFLOW`，不返回舍入值；恰为 `MAX_SAFE_INTEGER` 的合计精确返回 | 单元测试（改前 3 例失败） | Linux CI | `safe integer totals › …`（四例） |

## 边界用例

| 情形 | 预期 | 用例 |
| --- | --- | --- |
| 零成本入库与出库 | 入库接受；出库消耗成本 0、照写消耗 | AC-3.1、02-8 |
| 拆层（一次出库跨多层；多行同商品） | 先吃尽前层再进入后层；行号顺序 | AC-3.2、02-7 |
| 数量不足（单行、多行、空层） | `INSUFFICIENT_STOCK`，可用量与需求量，不扣层 | AC-3.4 |
| 舍入（partial half-up） | 33.33→33、33.5→34 | AC-3.3 |
| 尾差（吃尽层） | 取剩余成本，三次合计等于原成本 | AC-3.3 |
| 大数 | BigInt 中间值，无精度损失；合计超出安全整数抛 `OVERFLOW` | 02-9、02-11 |
| 已清空层、乱序入参 | 跳过；按顺序号 | `consume › orders by sequence and skips emptied layers…` |

## 性能考虑

- 规模：§12 上限每商品剩余层远少于 20,000（每法人合计）；`consume` 为 O(层数 log 层数)（排序）+ O(层数)；`restore` 为 O(消耗数 × 层数)，单张发票消耗数很小。
- 读写路径、查询、分页、事务：不适用（纯函数，无 I/O）。
- 前端：不适用。
- 预算与验证：过账预算 S1/S2 由 INV-08 测量（INV-AC-13）；本任务不单测耗时。

## 可读性

口径按[路线图 §5 ①–⑥](../roadmap.md#5-团队流程)：

- **热点文件**：无。只新增两个文件（实现 278 行、测试 356 行），`scripts/test-shard-weights.json` 加一行。
- **结构要求**：一个公开函数对应 §4 的一条契约；校验（`requireQuantity`、`requireCost`、`requireRestorable`）、取成本（`takeCost`）、改剩余（`withRemaining`）各一个小函数，公开函数只组合它们；half-up 复用 `trade-calculation-values.ts:36`，不复制（④）。最长函数 `consume` 约 25 行，嵌套 ≤ 2 层（②）。
- **隐式依赖**：无模块级可变状态；不读时间、随机或环境；层顺序由 `sequence` 显式决定；测试的随机源是固定种子的 mulberry32（R4）。
- **具名常量**：错误码 `INSUFFICIENT_STOCK`；测试中的 `UNIT`、`SEEDS`、`STEPS`、`ACCOUNTS`（⑤）。
- **验收**：PR 正文“可读性”按 ①–⑥ 填写，列出改动文件的 `git diff --numstat`。

## 设计阶段质量项

- **UI**：`not_applicable`——只新增 core 纯函数，无页面引用。
- **功能边界**：`applicable`——本模块只做层与消耗的计算，不读写存储、不判断日期链与取消资格；输入非法抛 `FifoInputError`，库存不足以结果值返回，由 INV-03/04 转换为接口错误。
- **性能计划**：`not_applicable`——纯函数，不在任何已测预算路径上（过账预算由 INV-08 覆盖）。
- **类型**：`applicable`——原生 TS 类型。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| AC-3.x、02-7–02-10 | `npx vitest run packages/core/test/domain/inventory-fifo.test.ts` | 本机 + CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci`、`npm run check:boundaries` | 本机 + CI | Reviewer |

本机 npm 镜像缺 vitest 5.1.2 时，临时以 5.1.0 安装运行（不提交清单变更），以 CI 为准。不需要真实 Chrome。

## 设计自查（推送前勾选，路线图 §5 设计文档自查 1–14，另加可读性一项）

- [x] 1 事实断言有来源
- [x] 2 无进行中的冲突 PR（INV-01a 已合并，见 `b1c22ac`）
- [x] 3 依赖列与 §11 一致（无依赖）
- [x] 4 新增 CSS：不适用
- [x] 5 转述带上原限定语
- [x] 6 共享单文件 `test-shard-weights.json` 已列入冲突域
- [x] 7 入口参数：不适用
- [x] 8 改动条款已通读上下文（§3、§4、§5 R6/R8、D650、D655）
- [x] 9 导航与历史：不适用
- [x] 10 几何类验收：不适用
- [x] 11 证明条款已在实际 base 上试过（测试本机通过）
- [x] 12 不改页面行为
- [x] 13 “可读性”一节已写
- [x] 14 命令已在当前 main 实跑
- [x] 15 门禁类验收：测试失败即失败，无“无法判定”分支
- [x] 16 单文件全部用例 < 1 s；不涉及 Web 字节
