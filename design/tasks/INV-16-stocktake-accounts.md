# INV-16 盘点：商品的盘盈、盘亏科目

- Sprint：S37 及以后（[库存设计 §16](../inventory-design.md#16-inv-c-盘点与调整d750d765)；开发排期由 TL 定，D684）　依赖：INV-14（两列）　建议分支：`inv-16-stocktake-accounts`
- 冲突域（逐个列文件）：
  - 修改：`packages/core/src/contracts/trade-master.ts`、`packages/core/src/domain/trade-master.ts`（科目类别）、`packages/core/src/domain/trade-master-product.ts`（库存商品必填）、`packages/infra/src/storage/trade-master.ts`（列映射）；
  - 测试：改现有 trade-master 契约、领域与存储测试，不新增文件；
  - 受影响的 e2e 断言：无（表单字段归 INV-18）；受影响的文档：归 INV-18；
  - **不涉及**：`packages/web/`、盘点编排。
- 类型：主数据
- 优先级：P1（INV-AC-35）

## 现状（main `c03abc8`）

- 科目类别校验在 `packages/core/src/domain/trade-master.ts:230-234`：`cogsAccount` 须 EXPENSE，`inventoryAccount` 须 INVENTORY 控制科目。
- 商品字段 `inventoryAccount`、`cogsAccount`（`trade-master.ts:57-58`）；商品快照是 JSON，配置历史无需改结构。

## 设计决定（产品负责人）

按 [§16.6](../inventory-design.md#166-科目配置d756)（D756）：

1. 商品新增可选字段 `shrinkageAccount`、`overageAccount`。
2. 类别：`shrinkageAccount` 同 `cogsAccount`（EXPENSE）；`overageAccount` 为 EXPENSE 或 REVENUE。
3. 库存商品**新建或修改版本**时两者必填，缺则配置校验拒绝（字段路径同现有科目字段）；非库存商品带它们是形状错误。
4. 读取已有（迁移前）库存商品时两字段为 `null`，不报错；盘点时由 INV-17 拒绝。

用户可见变化：无（表单字段在 INV-18 才出现；API 客户端可直接使用）。

## 导航与历史

不适用。

## R3 对话框

不适用。

## 夹具时间与 ID

沿用现有 trade-master 测试的固定日期与商品编号。

## 范围

契约、校验、存储映射与对应测试。

## 入口参数与异常

主数据命令新增两个字段；错误沿用现有配置校验的错误码与字段路径。

## 不在范围

表单界面、盘点编排、批量补科目。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（INV-AC-35） | 新建库存商品缺任一科目被拒；修改已有库存商品（保存新版本）缺科目被拒 | 集成 | 全平台 | trade-master 测试新增用例 |
| 2（INV-AC-35） | 盘亏科目为 REVENUE、盘盈科目为 ASSET 被拒；盘盈科目为 EXPENSE 或 REVENUE 通过 | 单元测试 | 全平台 | 同上 |
| 3 | 非库存商品带两字段为形状错误 | 单元测试 | 全平台 | 同上 |
| 4 | 迁移前库存商品读出两字段为 `null`，配置历史快照含新字段 | 集成 | 全平台 | 同上 |

## 性能考虑

不适用：单条主数据写入，路径不变。

## 可读性

- **热点文件**：`domain/trade-master.ts`、`trade-master-product.ts`、`contracts/trade-master.ts` 各 ≤ +20；`storage/trade-master.ts` ≤ +10。
- **结构**：类别判断加在 `trade-master.ts:230-234` 的同一个 `switch`，不另起函数；必填规则与存货科目写在同一处。

## 设计阶段质量项

- **UI**：`not_applicable`。表单归 INV-18。
- **功能边界**：`applicable`。只管配置正确性，不涉及盘点。
- **性能计划**：`not_applicable`。单条写入。
- **类型**：`applicable`。`string | null`，与现有科目字段一致。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–4 | `npx vitest run packages/core/test packages/infra/test/storage -t "trade master"`（以实际测试名为准，PR 中贴命令） | 本机 + CI | QA |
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
- [x] 24 跨文件验收：core 与 infra 两个写入域，验收 4 跨二者
- [x] 25 界面内跳转：不适用
- [x] 26 R3 对话框：不适用
- [x] 27 夹具时间与 ID：已写注入点
