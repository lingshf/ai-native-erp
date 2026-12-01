# INV-17 盘点：应用层、凭证与 HTTP

> **已拆分（D802、D803）**：开发按 [INV-17a](INV-17a-stocktake-application-core.md)（应用层编排与凭证，无契约、无 HTTP，现在可派）与 [INV-17b](INV-17b-stocktake-http.md)（契约、HTTP 与服务注册，FX-07 合并后派）两份任务书派发。本文件保留共同基线：“设计决定”、“入口参数与异常”、验收 1–11 的编号与含义。下文的“冲突域”“范围”“证据要求”被两份子任务书取代，只作历史保留；“新错误码 5 个”更正为 6 个（D803）。下表 `surplusCost` 一行的“形状错误”依赖账面快照，归 17a 应用层（`INVALID_INPUT`，路径 `lines.<i>.surplusCost`），不在 17b 契约中判定（D803 第 2 项）。

- Sprint：S37 及以后（[库存设计 §16](../inventory-design.md#16-inv-c-盘点与调整d750d765)；开发排期由 TL 定，D684）　依赖：INV-14、INV-15、INV-16　建议分支：`inv-17-stocktake-application`
- 冲突域（逐个列文件）：
  - 新增：`packages/core/src/contracts/inventory-counts.ts`、`packages/core/src/application/inventory-counts.ts`（编排）、`packages/core/src/application/inventory-count-journal.ts`（凭证分组）、`packages/infra/src/http/inventory-counts.ts`；
  - 修改：`packages/core/src/application/trade-inventory-errors.ts`（错误码，`:5-12`）、`packages/core/src/application/trade-inventory-cancel.ts`（`self.kind`、`laterCounts`）、HTTP 注册处（一行）、`packages/core/src/application/index.ts` 等导出；
  - 新增测试：`packages/infra/test/inventory-counts.integration.test.ts`（可拆两份）；`scripts/test-shard-weights.json` 追加；
  - 受影响的 e2e 断言：无；受影响的文档：无（归 INV-18）；
  - **不涉及**：`application/trade-documents.ts`、`contracts/trade-documents.ts`（热点，0 增）。
- 类型：应用层 + HTTP
- 优先级：P1

## 现状（main `c03abc8`）

- 动作确认流程：事务内先重算再比较指纹（`packages/core/src/application/trade-documents.ts:352-354`）；写入顺序凭证 → … → 库存 → 审计（`:350-378`）。
- 凭证上限 500 行（`packages/core/src/domain/journals.ts:159`）；`TRADE` 适配器登记 `INVENTORY`（`posting-adapters.ts:9`），期间模块 `trade`、`tax`（`packages/core/src/application/journals.ts:90`）。
- 库存错误码表 `trade-inventory-errors.ts:5-12`。

## 设计决定（产品负责人）

按 [§16.2](../inventory-design.md#162-批准模拟角色d752)、[§16.3](../inventory-design.md#163-账面快照与过账日d753)、[§16.8](../inventory-design.md#168-日期链取消与依赖d759)、[§16.9](../inventory-design.md#169-过账指纹与-c1c3d760)、[§16.11](../inventory-design.md#1611-期间准入d762)：

1. 命令与端点（`/api/v1/trade/inventory-counts`）：
   - `POST /`：提交 `{company, countId, countDate, note, lines:[{product, countedQuantity, surplusCost?}]}`；幂等：同 `countId` 同 `command_hash` 返回原结果，不同则冲突；
   - `GET /?company&status&cursor`、`GET /:count?company`、`GET /:count/lines?company&cursor&onlyDifferences`；
   - `POST /:count/approve/preview`、`POST /:count/approve`：`{company, accountingDate, acknowledgeSimulated:true, fingerprint?}`；
   - `POST /:count/reject`：`{company, reason}`；
   - `POST /:count/cancel/preview`、`POST /:count/cancel`：`{company, accountingDate, fingerprint?}`。
2. 每个动作先调 `nextCountState`（INV-15），非法报 `INVENTORY_COUNT_STATE`。
3. 批准判定顺序（全部在指纹比较之前）：形状（`acknowledgeSimulated`）→ 状态 → 期间 → 日期链（`INVENTORY_DATE_ORDER`）→ 账面变化（`INVENTORY_COUNT_BOOK_CHANGED`）→ 科目（`INVENTORY_COUNT_ACCOUNT_MISSING`）→ 盘盈成本（`INVENTORY_COUNT_COST_MISSING`）→ 盘亏不足（`INSUFFICIENT_STOCK`）→ 凭证行数（`INVENTORY_COUNT_JOURNAL_TOO_LARGE`）→ 指纹。
4. 写入顺序：凭证 → 事件 → 移动 → 层 → 消耗；无差异时只写事件。
5. 新错误码 5 个登记在 `trade-inventory-errors.ts` 的同一张表；商品列表参数最多 20 个并附总数。

用户可见变化：API 新增盘点端点（页面在 INV-18）。

## 导航与历史

不适用：只有 HTTP。

## R3 对话框

不适用。

## 夹具时间与 ID

集成测试注入固定时钟（`recorded_at` 固定）与固定 `countId`；夹具公司 `C1`、商品 `P-001`…，层按 §16.4 例子建立。

## 范围

契约、编排、凭证分组、错误码、HTTP 路由与集成测试。

## 入口参数与异常

| 参数 | 规则 | 违反时 |
| --- | --- | --- |
| `countId` | 1–64 字符 | 形状错误 |
| `countDate`、`accountingDate` | `YYYY-MM-DD` | 形状错误 |
| `lines` | 1–2,000 行，商品不重复 | 形状错误（`lines.<i>.product`） |
| `countedQuantity` | ≥ 0，≤ 6 位小数 | 形状错误 |
| `surplusCost` | ≥ 0 的金额，仅在实盘 > 账面时有意义 | 实盘 ≤ 账面时带它：形状错误（提交时按快照判断） |
| `product` | 当日有效、启用的库存商品 | `INVENTORY_COUNT_PRODUCT_INVALID`（`productState`: `notStock`/`inactive`/`unknown`；不用 `reason`，HTTP 的 `params.reason` 是错误码，INV-17b） |
| `acknowledgeSimulated` | 必须为 `true` | 形状错误 |
| `reason` | 1–200 字符 | 形状错误 |

## 不在范围

页面、bench、批量补科目。

## 验收标准

来源：`inventory-counts.integration.test.ts`（下称 I）。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1（INV-AC-32） | 盘亏 7、12 的凭证与消耗如 §16.4 例；按 D662 分组 | 集成 | 全平台 | I `shortage posting` |
| 2（INV-AC-33） | 盘盈 390、手工 0（零行不写、层照写）、缺成本拒绝无写入 | 集成 | 全平台 | I `surplus posting` |
| 3（INV-AC-34） | 无 `acknowledgeSimulated` 拒绝；事件记录模拟角色与 `LOCAL`；不存在不经批准的过账端点（路由表断言） | 集成 | 全平台 | I `simulated approval` |
| 4（INV-AC-35） | 迁移前库存商品有差异时 `INVENTORY_COUNT_ACCOUNT_MISSING`；无差异不要求 | 集成 | 全平台 | I `account missing` |
| 5（INV-AC-36） | 记账日早于盘点日/高水位报 `INVENTORY_DATE_ORDER`（最早日期正确）；盘点日早于高水位可提交；期间关闭拒绝 | 集成 | 全平台 | I `date chain` |
| 6（INV-AC-37） | 账面快照与 `BOOK_CHANGED`；重复商品、非库存、停用、0 行、2,001 行被拒；幂等重提与冲突 | 集成 | 全平台 | I `submit` |
| 7（INV-AC-38） | 取消冲回；§16.8 例的顺序：有效盘点阻挡早于它的发票取消并返回 `laterCounts`，盘点取消后该发票可取消 | 集成 | 全平台 | I `cancel order` |
| 8（INV-AC-39） | 核对差额 0；`asOf` 与完整重放一致；守恒 | 集成 | 全平台 | I `reconcile replay` |
| 9（INV-AC-40） | C1 成功并按计划写入一次（再次批准报 `INVENTORY_COUNT_STATE`，行数不变）；C2（新入库改变最近层；出库改变最早层）`fingerprint stale`；C3 `INSUFFICIENT_STOCK`；C2、C3 无写入 | 集成 | 全平台 | I `fingerprint` |
| 10（INV-AC-41） | 重复批准、对待批准取消、对已过账退回、对已退回任何动作均 `INVENTORY_COUNT_STATE` | 集成 | 全平台 | I `state` |
| 11（INV-AC-42） | 无差异批准与取消只写事件；凭证合计 501 行（夹具：501 个不同维度的商品）报 `JOURNAL_TOO_LARGE` | 集成 | 全平台 | I `edge` |

## 性能考虑

- **规模**：提交 ≤ 2,000 行；批量读账面、层与最近层（INV-14 端口，各一条查询）；写入在一个事务内批量插入。
- **预算**：100 行各 p95 ≤ 2,000 ms（`design/product-guidelines.md:40`），由 INV-19 测；2,000 行待实测。

## 可读性

- **热点文件**：`application/trade-documents.ts`（1102）与 `contracts/trade-documents.ts`（831）**0 增**；`trade-inventory-cancel.ts` ≤ +20；`trade-inventory-errors.ts` ≤ +15。
- **结构**：编排 `inventory-counts.ts` ≤ 400 行，提交、批准、退回、取消各一个入口函数，判定顺序按“设计决定 3”写成一串小函数；凭证分组放 `inventory-count-journal.ts`；状态转换只调 `nextCountState`，HTTP 层不判断状态。新函数 ≤ 80 行，嵌套 ≤ 3 层。
- **命名**：命令、错误码与 §16 一致。

## 设计阶段质量项

- **UI**：`not_applicable`。只有 API。
- **功能边界**：`applicable`。编排与凭证；成本与状态在 INV-15，存储在 INV-14。
- **性能计划**：`applicable`。见“性能考虑”，测量归 INV-19。
- **类型**：`applicable`。契约用现有 schema 工具；金额与数量沿用整数约定。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–11 | `npx vitest run packages/infra/test/inventory-counts.integration.test.ts` | 本机 + CI | QA |
| 回归 | 现有库存与贸易动作集成测试全绿（CI Full） | CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `c03abc8`；开工时在实际 base 上复核行号）
- [x] 2 无进行中的冲突 PR（INV-09–INV-13 须先全部合并，§16.15）
- [x] 3 依赖与 [§16.17](../inventory-design.md#1617-切片) 一致
- [x] 4 新增 CSS：不适用
- [x] 5 转述带原限定语
- [x] 6 共享单文件已列入冲突域
- [x] 7 入口参数：见上表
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
- [x] 24 跨文件验收：core 与 infra/http 两个写入域，验收经 HTTP 集成测试覆盖
- [x] 25 界面内跳转：不适用
- [x] 26 R3 对话框：不适用
- [x] 27 夹具时间与 ID：已写注入点
