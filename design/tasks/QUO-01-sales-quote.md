# QUO-01 销售报价单：录入、列表、详情、转销售订单

- Sprint：S34　依赖：[库存设计 §13](../inventory-design.md#13-销售报价单能否作为-s34-第一个开发切片d654)（D654、D657）；FEAT-02　建议分支：`quo-01-sales-quote`
- 冲突域（逐个列文件）：
  - 迁移：新 `packages/infra/migrations/sqlite/022-trade-quotes.sql`（报价三表与不可改触发器；INV-01a 先合并占用 021，本任务 rebase 后改号为 022）；
  - 共享单文件（与 INV-01a / INV-06 串行，谁先合并谁取下一个号，后合并者 rebase 改号并按 D657 出证据）：
    - `packages/infra/src/storage/migrations.ts`：文件名列表加 022（导出 `quoteMigrationVersion`），`inspectSchema` 加报价三表；
    - `packages/infra/src/http/index.ts`：`CreateApiOptions.tradeQuotes` 与一行 `registerTradeQuoteRoutes`；
    - `packages/web/src/App.tsx`：懒加载 `TradeQuotes`、贸易组导航在“订单”前加“报价”、`/trade-quotes` 路由；
    - `packages/web/src/ui/labels.ts`：`shell.tradeQuotes`（导航文案）；
    - 组装点：`core/src/contracts/index.ts`（OpenAPI 合并）、`core/src/application/use-cases.ts`、`core/src/application/index.ts`、`core/src/domain/index.ts`、`infra/src/workers/executor.ts`、`infra/src/workers/entry.ts`、`infra/src/storage/master-data.ts`；
  - 订单热点（只抽取，不改行为）：`core/src/application/trade-documents.ts` 抽出 `insertOrder` 供转换复用；`core/src/domain/trade-documents.ts` 导出已有校验 helper；`core/src/contracts/trade-documents.ts` 导出共用片段 `tradeContractParts`、`tradeOpenApiParts`；
  - 订单页组件（只泛化 props，订单页行为不变）：`web/src/trade-orders/order-draft.ts`、`order-entry-commands.ts`、`order-general-tab.tsx`、`order-lines-tab.tsx`、`order-messages.tsx`、`order-view-amounts.ts`、`order-view-facts.tsx`、`use-order-entry.ts`；新 `order-failure.ts`、`order-line-edits.ts`（从 `order-entry-commands.ts` 抽出，供两页共用）；
  - 新增测试文件：`infra/test/trade-quotes-migration.test.ts`、`infra/test/application/trade-quotes.test.ts`、`infra/test/http/trade-quotes.test.ts`、`web/test/trade-quotes.test.tsx`；升级前账本用 main 已有的 `ledgerAtVersion`；INV-01a 的 `infra/test/inventory-migration.test.ts` 改为容许 021 之后新增的空表，并按实际迁移步数断言外键检查；
  - 受影响的 e2e 断言：无（`git grep -n "trade-quotes\|tquo" -- e2e` 无结果；导航顺序断言在 `packages/web/test/App.test.tsx` 的 UI-14 用例，随本任务改）；
  - 受影响的文档引用：无（只新增文件）；
  - 受影响的文档：`docs/` 用户手册的贸易章节、CHANGELOG——合并后由 Knowledge Lead 在 S34 文档批次补“销售报价单”；
  - **不涉及**：过账、凭证、未结项、库存（不查在库、不预约）、采购侧、订单与发票的现有接口。
- 类型：新功能（FEAT-02 第一个切片）
- 优先级：P2（补齐销售流程最前一步；不碰会计不变量）

## 现状（main `0143ce1`）

- 订单只能直接录入：`packages/web/src/TradeOrders.tsx`，后端 `POST /api/v1/trade/orders`（`infra/src/http/trade-documents.ts`）。没有报价表：`git grep -n "quote" -- packages/infra/migrations` 无结果。
- 立项时最新迁移为 `020-trade-order-invoicing-credits.sql`；INV-01a（#493）已先合并并占用 `021-inventory-foundation`，本任务的实际前序是 021，迁移号为 022。

## 设计决定（产品负责人）

1. **只做销售**：报价固定 `side=AR`，客户须能做应收（与 AR 订单同一校验）。
2. **编号**：报价号由用户录入，规则同订单号，公司内唯一。同内容重复提交幂等返回原报价；内容不同返回 409 `duplicate`。
3. **有效期**：`quoteDate`、`validUntil` 均必填，`validUntil ≥ quoteDate`，否则 400 `validity`（字段 `validUntil`）。
4. **只增不改**：报价不能编辑、删除（表有 `no_update`/`no_delete` 触发器）。保存前可预览金额，预览按报价日期计价，不占号。
5. **转订单**：`POST /api/v1/trade/quotes/{quoteId}/convert`，体 `{company, orderId, orderDate}`。界面默认订单号 = 报价号、订单日期 = 服务端业务日（见 8）。
   - 报价已过期（见 6）不能转换：写事务内返回 409 `expired`（字段 `quoteId`），不写订单、不标记报价；此前已成功的同一转换请求仍按幂等返回原订单。
   - 须 `quoteDate ≤ orderDate ≤ validUntil`：早于报价日期返回 `validity`，晚于有效期返回 `expired`（字段 `orderDate`）。
   - 订单按 `orderDate` 当日的主数据与税率**重新计价**，不搬报价金额；报价行的商品、税码、数量、单价、折扣、应税附加原样带入。报价保留原金额。
   - 一张报价只转一次：再以相同订单号、日期转换幂等返回同一订单；其他请求 409 `converted`（字段 `quoteId`）；订单号已被占用返回 409 `duplicate`（字段 `orderId`），报价不被标记。
   - 建订单与记录转换在同一写事务中。
6. **状态**：存储只区分“未转换 / 已转换”；服务端每次读取按当前业务日（服务器 UTC 日期）派生 `status`：已转换 `converted`；未转换且业务日 > `validUntil` 为 `expired`；否则 `open`。API 返回 `status`，界面只显示服务端状态，不用浏览器日期判断。
7. **不过账**：报价不生成凭证、未结项；不做库存检查。
8. **默认日期（D659）**：新建报价的报价日期、有效期至，以及转订单的订单日期，默认取服务端业务日（`GET /api/v1/trade/business-day` 返回 `{businessDay}`，即服务器 UTC 日期），不用浏览器本地日期；业务日读取完成前表单不显示。每次打开新建报价或转订单表单都重新读取业务日（该查询 `staleTime: 0`、挂载时必刷新），只用本次打开后取得的值作初始值，不沿用缓存中的旧日期；之后的读取不覆盖用户已填写的日期。同一标签页跨过 UTC 午夜后再打开表单，默认值为新日期。浏览器本地日期早于服务端业务日时，用默认值保存的报价为 `open`，且可转订单。
9. **用户可见变化**：
   - 侧栏“贸易”组新增“销售报价单”（在“采购 / 销售订单”之前），地址 `#/trade-quotes?company=&quote=`。
   - 新页面：录入报价（预览金额、保存）、报价列表（状态：有效 / 已过期 / 已转订单）、只读详情、转为销售订单（成功后链接到订单）。
   - 新接口：`GET/POST /api/v1/trade/quotes`、`POST /api/v1/trade/quotes/preview`、`GET /api/v1/trade/quotes/{quoteId}`、`POST /api/v1/trade/quotes/{quoteId}/convert`、`GET /api/v1/trade/business-day`（OpenAPI 同步）。
   - 新建报价与转订单的默认日期为服务端业务日（D659）。
   - 订单页无变化。

## 导航与历史

不加监听。地址只用 `useSearchParams` 写 `company`、`quote`，均为 `replace`；离开守卫复用订单页的 `useOrderLeaveGuard`（同一机制与文案）。

## 范围

报价录入、预览、列表（keyset 分页）、只读详情、转销售订单；中英文、红绿主题、键盘与教学模式沿用订单页。

## 入口参数与异常

| 参数 | 情形 | 表现（提示文案键） | 恢复路径（可操作） |
| --- | --- | --- | --- |
| `company` | 不在已加载列表 | `tord.deepLink.company` 警示条 | 页头公司选择框改选 |
| `quote` | 不存在（`NOT_FOUND`） | 详情区 `tquo.notFound` | “关闭”按钮 |
| `quote` | 其他失败 | 详情区 `master.error` | 关闭后重新打开 |
| — | 公司列表读取失败 | `master.error` | “重试”按钮 |
| — | 只有一个公司 | 选择框只有一项，其余照常 | — |

## 不在范围

编辑 / 作废报价、采购报价、报价打印、部分转换、库存检查、报价审批。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 两条升级路径：全链 020→022（新增对象含报价三表与 6 个触发器）、紧邻 021→022（新增对象恰为报价三表与 6 个触发器）；原有对象定义与版本行不变 | 集成测试 | Linux CI | `trade-quotes-migration.test.ts`（`describe.each` 两条路径） |
| 2 | D657：含商品、AR 订单与订单行的账本（紧邻路径另含 021 的库存商品、入库移动与成本层）升级后，所有原表逐行不变，报价表为空，`foreign_key_check` 为空，`integrity_check` 为 `ok`；随后建报价并转订单，报价行引用商品，检查仍通过 | 集成测试 | Linux CI | 同上 |
| 3 | 建报价幂等、内容不同 409、有效期倒置 400；预览金额 = 保存金额 | 集成测试 | Linux CI | 新增 `application/trade-quotes.test.ts` |
| 4 | 转换按订单日期重新计价（改税率后取新税率，报价金额不变）；已过期报价（固定业务日，409 `expired`/`quoteId`，不写订单）、订单日期晚于有效期或早于报价日、二次转换、订单号被占用均被拒且报价不被标记；同请求重试幂等（过期后重放仍返回原订单）；`status` 在 `validUntil` 当天为 `open`、次日为 `expired` | 集成测试 | Linux CI | 同上 |
| 5 | 五个路由的状态码与契约（400/404/409）；OpenAPI 含报价路径 | 集成测试 | Linux CI | 新增 `http/trade-quotes.test.ts` |
| 6 | 页面：导航可达；保存提交一条合法命令并打开该报价；服务端字段错误标在对应字段；列表三种状态（取自服务端 `status`）；转换成功显示订单链接；过期报价显示原因且无转换表单；转换时服务端答 409 过期则刷新并显示过期原因；中英文案键一致 | jsdom 测试 | Linux CI | 新增 `web/test/trade-quotes.test.tsx` |
| 6a | D659 跨日：浏览器本地 11-28、服务端业务日 11-29 时，新建表单与转订单的默认日期为 11-29，用默认值保存的报价为 `open` 且转订单成功；按生产查询配置，同一标签页跨日后再打开新建或转订单表单，默认值为新日期，用户已填的日期不被覆盖；业务日接口返回服务端日期、503 未初始化、405 非 GET | jsdom 与集成测试 | Linux CI | `web/test/trade-quotes.test.tsx`、`http/trade-quotes.test.ts` |
| 7 | 订单页行为不变 | jsdom 与集成测试 | Linux CI | 现有 `web/test/trade-orders.test.tsx`、`infra/test/application/trade-documents.test.ts` 全部通过 |

## 性能考虑

- **规模 / 热点**：与订单同量级，每张 ≤ 100 行，列表一页 ≤ 500。
- **读写路径与索引**：按主键 `(company_id, quote_id)` keyset 分页；转换按主键与 `UNIQUE(company_id, order_id)` 查找；不新增其他索引。
- **查询次数**：列表每页固定 1 次（行数、金额由行表聚合，与页大小无关）；详情 2 次（头与行、转换记录）。
- **分页**：keyset（`cursor` = 上页最后的报价号）。
- **事务**：保存、转换各一个写事务，走现有 write 通道。
- **前端开销**：页面懒加载为独立 chunk，入口只多一个导航文案。
- **预算与验证**：未单测基准；读写路径与订单同构，沿用订单的现有预算。

## 可读性

- **热点文件**：`core/src/application/trade-documents.ts`（1088 行）净增 +24，只抽出 `insertOrder` 与加委托；`infra/test/application/trade-documents.test.ts`（4810 行）只改 2 行（最新版本号）。报价用例全部放在新文件。
- **结构要求**：报价领域规则在 `domain/trade-quotes.ts`，用例在 `application/trade-quotes.ts`，存储在 `storage/trade-quotes.ts`，路由在 `http/trade-document-quotes.ts`。前端报价页放在 `trade-quotes/`，复用订单组件时只泛化 props；订单页里的行编辑与失败映射抽成 `order-line-edits.ts`、`order-failure.ts` 两页共用，`order-entry-commands.ts` 因此净减 31 行。
- **验收**：PR 正文“可读性”一节列出以上数字。

## 设计阶段质量项

- **UI**：applicable。沿用订单页的 FastTab、命令条、错误条、行表、KPI 与列表样式（页面根类 `trade-orders trade-quotes`）；空、加载、错误、保存成功、转换成功与过期状态见验收 6；中英、红绿、教学模式沿用现有组件。
- **功能边界**：applicable。报价不过账；转换只经 `insertOrder` 建订单，与订单录入同一校验与计价。
- **性能计划**：applicable，见上节；无新增预算。
- **类型**：applicable。新代码均为 TS 原生类型，契约用 zod 推导。

## 证据要求

typecheck、`npm run check`、`check:boundaries`、全部测试与 build 在 PR 中通过；真实 Chrome 取证交给 QA 按路线图 §5 清单执行（390 / 1440 视口，中英、红绿）。
