# INV-17b 盘点：契约、HTTP 与服务注册

- Sprint：S37 及以后（[库存设计 §16](../inventory-design.md#16-inv-c-盘点与调整d750d765)；开发排期由 TL 定，D684）　依赖：INV-17a 合并、**FX-07（#560）合并**（共享注册文件，D802）　建议分支：`inv-17b-stocktake-http`
- 基线：[INV-17](INV-17-stocktake-application.md) 的“设计决定”1–5、“入口参数与异常”、验收编号与含义不变；应用层由 [INV-17a](INV-17a-stocktake-application-core.md) 提供（D802、D803）。
- 冲突域（逐个列文件；INV-17 原文只写了“HTTP 注册处（一行）”，低估了范围，这里按 D803 第 5 项更正）：
  - 新增：
    - `packages/core/src/contracts/inventory-counts.ts`：请求、响应 schema，以及 OpenAPI 片段；
    - `packages/infra/src/http/inventory-counts.ts`：路由。
  - 修改：
    - 契约子路径与 OpenAPI 汇总：只登记专用子路径 `@erp/core/contracts/inventory-counts`（`packages/core/package.json`）与 `contracts/openapi/`，**不进** `packages/core/src/contracts/index.ts` barrel（D814）；
    - 应用层导出：`packages/core/src/application/index.ts`，导出 `InventoryCountService` 类型，供 `use-cases.ts` 与 HTTP 使用；
    - 服务注册：`packages/core/src/application/use-cases.ts`（`ApplicationServices` 增加 `inventoryCounts`，并在方法分级表里登记，同 `:43`、`:127` 的 `inventory`）；
    - worker 构造（**必改**）：`packages/infra/src/workers/entry.ts`。生产服务在 `:43-48` 的 `services: ApplicationServices` 中构造，这里必须加 `inventoryCounts: new InventoryCountService(…)`，使用 17a 的 infra 端口实现。即使沿用现有消息协议，这一处也必改；
    - worker 绑定：`packages/infra/src/workers/executor.ts`（`bind`，同 `:264-267`）；只有需要新的消息类型时才改 `protocol.ts`；
    - HTTP 注册：`packages/infra/src/http/index.ts`（同 `:20`、`:47`、`:151` 的 `inventory`）；
    - `scripts/test-shard-weights.json`：插在 `packages/infra/test/http/inventory.test.ts` 一行之后。
  - 新增测试：`packages/infra/test/http/inventory-counts.test.ts`，单文件 ≤ 25 s（D15）。
  - **不涉及**：
    - 应用层编排与凭证（17a）；
    - `application/trade-documents.ts`、`contracts/trade-documents.ts`，两者都是热点，0 增；
    - 迁移；
    - web。
- 类型：契约 + HTTP + 注册
- 优先级：P1（INV-17 的后半）

## 现状（main `2693074`；开工时在实际 base 上复核，FX-07 合并后行号会变）

- 现有库存服务的注册路径共四处：
  - `ApplicationServices.inventory`（`packages/core/src/application/use-cases.ts:11`、`:43`）；
  - 分级表（`:127`）；
  - worker 绑定（`packages/infra/src/workers/executor.ts:264-267`）；
  - HTTP（`packages/infra/src/http/index.ts:20`、`:47`、`:151`）。
- 这四个文件 FX-07 #560 都会改，所以 17b 排在 FX-07 合并之后（D802）。
- 17a 已把 `inventoryCountRepository(db)` 展开进主数据 store（D806），`createMasterDataStore` 的返回类型已是 `InventoryCountStore & { close(): Promise<void> }`。所以 `entry.ts` 把同一个 `store` 直接传给 `InventoryCountService`：不加类型断言（`as`），不另建 store、连接或事务；17b 不再改 `infra/src/storage/master-data.ts`。
- REFAC-46a 也改 `contracts/` 与 `packages/core/package.json`。17b 与 46a 谁后合并，谁就 rebase 并采用对方的布局。

## 设计决定

见 INV-17“设计决定”1：端点、命令与幂等规则。另有三条：

1. HTTP 层只解析契约并调用 17a 的服务，不判断状态，也不重复应用层的校验。
2. 契约 schema 的推导类型必须能赋值给 17a 的命令类型；编译期断言放在测试里。
3. 错误按现有约定返回 `params.reason`，与 `trade-inventory-errors.ts` 的 6 个码一致。

## 范围

契约、路由、服务注册、HTTP 集成测试。

## 不在范围

编排与凭证（17a）、页面与文档（INV-18）、bench（INV-19）。

## 入口参数与异常

INV-17“入口参数与异常”中的形状规则在本任务的契约中实现，违反时返回 400，不调用应用层。**例外**：“实盘不大于账面时带 `surplusCost`”要读账面快照，由 17a 的应用层判定（`INVALID_INPUT`，路径 `lines.<i>.surplusCost`，D803 第 2 项）。契约对 `surplusCost` 只校验它是 ≥ 0 的金额，并照常把请求交给应用层。

## 导航与历史 / R3 对话框

不适用：只有 HTTP。

## 夹具时间与 ID

同 17a：注入固定时钟和固定 `countId`，夹具公司 `DEFAULT`（库存测试种子模板的公司）。

## 验收标准

来源：`packages/infra/test/http/inventory-counts.test.ts`（下称 H），经生产 HTTP 服务器（`server.http`）执行。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 3b（INV-AC-34 的 HTTP 部分） | 缺 `acknowledgeSimulated` 时返回 400，无写入；路由表断言不存在不经批准的过账端点 | 集成 | 全平台 | H `simulated approval` |
| 6b（INV-AC-37 的 HTTP 部分） | 形状错误（重复商品、0 行、2,001 行、`countId` 长度、日期格式、数量小数位、`reason` 长度）由契约返回 400 并带路径，应用层未被调用。不含依赖账面的 `surplusCost` 规则：该例经 HTTP 到达应用层，返回 17a 的 `INVALID_INPUT` 与路径 `lines.<i>.surplusCost`，无写入 | 集成 | 全平台 | H `shape` |
| 12 | INV-17“设计决定”1 的每个端点都有往返测试：2xx 响应能通过契约 schema 解析；列表的 `status`、`cursor` 与 `onlyDifferences` 生效；6 个错误码作为 `params.reason` 返回 | 集成 | 全平台 | H `endpoints` |
| 13 | 生产组合：测试用 `workers/entry.ts` 构造的 `ApplicationServices`（生产 worker 路径，不用测试自行注入的服务），经 HTTP 完成一次提交、批准预览与批准，凭证与事件已落库。不在 HTTP 层直接构造服务；`entry.ts` 传给 `InventoryCountService` 的是与其他服务相同的 `store`，无 `as`（D806） | 集成 | 全平台 | H `wiring` |
| 14 | 契约推导类型能赋值给 17a 的命令类型（D803 第 2 项）；OpenAPI 生成通过，`verifyOpenApi` 绿 | 单元 + 生成 | 全平台 | H / `npm run openapi` |

验收 1、2、4、5、7–11 已由 17a 在应用层覆盖。17b 只用 H `endpoints` 各抽一例回归，不重复全部用例。

## 性能考虑

- HTTP 层不增加查询。100 行 p95 ≤ 2,000 ms 由 INV-19 经本任务的端点测量。
- **D695 / D814**：契约 schema 只走专用子路径，不登记 contracts barrel（D814，协调者决定），服务端与 INV-18 的懒路由按子路径导入，共享 contracts chunk 与首屏 ±0；PR 按 D695 说明 bundle 影响，由评审实测。

## 可读性

- **热点**：`application/trade-documents.ts`、`contracts/trade-documents.ts` 都是 0 增。
- **新文件**：路由文件 ≤ 300 行，契约文件 ≤ 300 行。
- **注册文件**：每个文件只增加与 `inventory` 同形的几行。

## 设计阶段质量项

- **UI**：`not_applicable`。只有 API；首屏影响见 D695 一行。
- **功能边界**：`applicable`。HTTP 只解析并转发。
- **性能计划**：`applicable`。测量归 INV-19。
- **类型**：`applicable`。见验收 14。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 3b、6b、12–14 | `npx vitest run packages/infra/test/http/inventory-counts.test.ts`、`npm run openapi` | CI | QA |
| 首屏 | bundle-measure，对比确切合并基 | PR 正文 | Reviewer |
| 回归 | CI Full 绿 | CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（按 `2693074`；FX-07 合并后在实际 base 上复核行号）
- [x] 2 冲突 PR：FX-07 #560 改全部注册文件，所以本任务排在它合并之后；与 REFAC-46a 按“现状”的规则 rebase
- [x] 3 依赖：INV-17a、FX-07
- [x] 4 新增 CSS：不适用
- [x] 5 转述带原限定语
- [x] 6 共享单文件已逐个列入冲突域
- [x] 7 入口参数：见 INV-17
- [x] 8 已通读 §16 与 D750–D765
- [x] 9–10 导航、几何：不适用
- [x] 11 证明条款：由 17a 覆盖
- [x] 12 受影响的 e2e：无
- [x] 13 “可读性”一节列出热点与净增
- [x] 14 命令在开工 base 上重跑并贴输出
- [x] 15 门禁“无法判定”按失败处理
- [x] 16 新测试文件加入分片权重，单文件 ≤ 25 s
- [x] 17 chunk 归属：见“性能考虑”中的 D695 一行
- [x] 18 设计阶段质量项四项已填
- [x] 19 每条验收有证据类型与平台；受影响文档：无（归 INV-18）
- [x] 20 合并后检查：无
- [x] 21 PR 正文附“断言 → 来源”
- [x] 22 无钉版本
- [x] 23 证据要求逐条写明
- [x] 24 跨文件验收：经 HTTP 集成测试覆盖
- [x] 25–26 界面内跳转、R3：不适用
- [x] 27 夹具时间与 ID：已写注入点
