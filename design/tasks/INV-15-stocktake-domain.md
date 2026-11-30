# INV-15 盘点：领域纯函数

- Sprint：S37 及以后（[库存设计 §16](../inventory-design.md#16-inv-c-盘点与调整d750d765)；开发排期由 TL 定，D684）　依赖：INV-09–INV-13 全部合并（可与 INV-14 并行）　建议分支：`inv-15-stocktake-domain`
- 冲突域（逐个列文件）：
  - 新增：`packages/core/src/domain/inventory-counts.ts`；
  - 新增测试：`packages/core/test/domain/inventory-counts.test.ts`；`scripts/test-shard-weights.json` 追加一行；
  - 受影响的 e2e 断言：无；受影响的文档：无；
  - **不涉及**：`inventory-fifo.ts`（只调用其导出函数，不改）、存储、应用层、页面。
- 类型：领域纯函数
- 优先级：P1（INV-AC-32、33、41 的核心）

## 现状（main `c03abc8`）

- `packages/core/src/domain/inventory-fifo.ts`：`receive`（`:133`）、`consume`（`:155`，不足返回 `INSUFFICIENT_STOCK`，`:9`）、`restore`（`:203`）；D650 舍入在其内部。
- 代码中没有状态机或批准相关函数。

## 设计决定（产品负责人）

按 [§16.1](../inventory-design.md#161-单据与状态d750d751)（D751）、[§16.4](../inventory-design.md#164-盘亏成本d754)（D754）、[§16.5](../inventory-design.md#165-盘盈成本d755)（D755）：

1. `countDifference(book, counted)`：返回 `{kind:"surplus"|"shortage"|"none", quantity}`。
2. `shortagePlan(layers, quantity)`：直接调用 `consume`，原样返回其结果；不复制取层逻辑。
3. `surplusCost(input)`：输入盘盈数量、手工成本（可空）、最近层（可空：原始量与原始成本、层号）；返回 `{cost, source:"manual"|"latestLayer", layer?}` 或 `{missing:true}`。比例舍入复用 `inventory-fifo.ts` 已导出的 half-up 工具；未导出时在本文件写一个小函数并在注释中指向 D650，不改 `inventory-fifo.ts`。
4. `nextCountState(state, action)`：状态 `draft|submitted|posted|rejected|cancelled`，动作 `submit|approve|reject|cancel`；合法返回新状态，否则返回 `{invalid:true, state, action}`。这是全系统唯一的转换校验点。
5. 纯函数：不读时钟、不读存储、不抛业务错误（以结果类型返回）。

用户可见变化：无。

## 导航与历史

不适用：不改页面。

## R3 对话框

不适用：不涉及浏览器取证。

## 夹具时间与 ID

不适用：只用字面量输入。

## 范围

`inventory-counts.ts` 的四个函数与结果类型。

## 入口参数与异常

不适用：无 URL 或命令参数；数量为负等非法输入由调用方契约拦住，函数以断言保护。

## 不在范围

存储、凭证、指纹、页面。

## 验收标准

来源文件：`packages/core/test/domain/inventory-counts.test.ts`（下称 R）。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（INV-AC-32） | 层 L1 10/1,000、L2 10/1,300：盘亏 7 → 700（只耗 L1）；盘亏 12 → 1,260（L1 1,000 + L2 260）；盘亏 25 → `INSUFFICIENT_STOCK` | 单元测试 | Linux CI | R `shortage fifo` |
| 2（INV-AC-33） | 最近层 10/1,300 盘盈 3 → 390；最近层 3/100 盘盈 1 → 33；手工 0 → 0（`manual`）；无层无手工 → `missing` | 单元测试 | Linux CI | R `surplus cost` |
| 3（INV-AC-41） | `nextCountState` 5 态 × 4 动作全表：合法 4 条（draft→submitted、submitted→posted、submitted→rejected、posted→cancelled），其余 16 条为 invalid | 单元测试（表驱动） | Linux CI | R `state table` |
| 4 | `countDifference` 三种结果与数量 | 单元测试 | Linux CI | R `difference` |
| 5 | `shortagePlan` 与直接调用 `consume` 结果逐项相等（任意层组与数量，种子固定） | 单元测试（性质） | Linux CI | R `shortage uses consume` |

## 性能考虑

- **规模**：与层数、行数线性；无 I/O。整体预算由 INV-19 覆盖。

## 可读性

- **热点文件**：无（新文件；不改 `inventory-fifo.ts`）。
- **结构**：新文件 ≤ 200 行；函数 ≤ 80 行，嵌套 ≤ 3 层；结果用可辨识联合。盘亏取层**只**经 `consume`，不复制一份 FIFO；状态转换只在 `nextCountState`，HTTP 与界面不另写。
- **命名**：与 §16 术语表一致（surplus、shortage、count）。

## 设计阶段质量项

- **UI**：`not_applicable`。core 纯函数。
- **功能边界**：`applicable`。只算差异、成本与状态，不写入。
- **性能计划**：`not_applicable`。线性纯函数，由 INV-19 端到端覆盖。
- **类型**：`applicable`。数量与金额沿用 `inventory-fifo.ts` 的整数约定。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–5 | `npx vitest run packages/core/test/domain/inventory-counts.test.ts` | 本机 + CI | QA |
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
- [x] 20 合并后检查：无
- [x] 21 PR 正文附“断言 → 来源”
- [x] 22 无钉版本
- [x] 23 证据要求逐条写明
- [x] 24 跨文件验收：不适用（单一写入域）
- [x] 25 界面内跳转：不适用
- [x] 26 R3 对话框：不适用
- [x] 27 夹具时间与 ID：已写注入点
