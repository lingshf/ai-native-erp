# INV-06 库存页：只读 API 与页面

- Sprint：S34（[库存设计 §11](../inventory-design.md#11-任务切片d653)）　依赖：INV-01a（库存三表与读原语，已合并）　建议分支：`inv-06-inventory-page`
- 冲突域（逐个列文件）：
  - 新增（本片唯一写入者）：
    - 契约 `packages/core/src/contracts/inventory.ts`；服务与仓储接口 `packages/core/src/application/inventory.ts`；
    - 存储读取 `packages/infra/src/storage/inventory-page.ts`（只读 SQL，复用 `inventory-rows.ts` 的 `int`/`str` 口径）；
    - HTTP 路由 `packages/infra/src/http/inventory.ts`；
    - Web：`packages/web/src/Inventory.tsx`、`packages/web/src/inventory/`、`packages/web/src/ui/inventory-labels.ts`、`packages/web/src/pages/inventory.css`；
    - 测试：`packages/infra/test/http/inventory.test.ts` 与夹具 `packages/infra/test/support/inventory-page-fixture.ts`、`packages/web/test/inventory.test.tsx`；`scripts/test-shard-weights.json` 只追加这两个测试文件的权重。
  - 共享单文件（只加挂接行，顺序见设计 §11“并行”：01a、QUO-01 已合并，INV-01b 不碰这些文件）：
    - `packages/infra/src/http/index.ts`：一个 `inventory` 选项、一个注册调用、一个 import；
    - `packages/web/src/App.tsx`：一个懒加载、一个导航项、一个路由；
    - `packages/web/test/App.test.tsx`：UI-14 导航分组断言按链接全序精确比较（`App.test.tsx:364-421`），贸易组与全序各加一项 `shell.inventory`（2 行）；
    - `packages/web/src/ui/labels.ts`：导航标签 `shell.inventory` 中英各一行（同 QUO-01 `shell.tradeQuotes`，`labels.ts:29,93`；首屏 chunk 只多一个标签）；
    - 服务装配（设计 §11 未单列，但只读 API 走现有服务通道必须挂接；INV-01b 不写这些文件）：`core/src/application/use-cases.ts`（`ApplicationServices` 与 `applicationLanes` 各一项）、`core/src/application/master-data.ts`（`MasterDataRepository` 的 `extends` 加一项）、`core/src/application/index.ts` 与 `core/src/contracts/index.ts`（导出与 OpenAPI 合并）、`infra/src/storage/master-data.ts`（仓储展开一行）、`infra/src/workers/entry.ts` 与 `executor.ts`（构造与绑定）。
  - 取证所需观测点：无（取证只读页面 DOM 与 `scrollWidth`）。
  - 受影响的组件断言：上条 `App.test.tsx` UI-14 导航顺序。受影响的 e2e 断言：无。检索 `git grep -n "inventory" -- packages/*/test/**/*.slow.test.*` 无结果；导航只新增一项，现有导航断言按 `to=` 精确选择（例 `trade-gui-smoke.slow.test.ts` 用链接名），不受影响。
  - 受影响的文档引用：无（不搬移文件）。
  - 受影响的文档：`design/inventory-design.md:182-183` 的 §8 第 4 条描述本页，不需要改；用户手册 `docs/` 没有库存章节（`git grep -n "库存" -- docs` 无结果），合并后由 Knowledge Lead 在 INV-A 验收批次补写；本片不改 `docs/`。
  - **不涉及**：迁移 / schema；库存三表的写入（`inventory-writes.ts`）；过账流程；商品主数据（`trade-master*`、`trade-labels.ts`，归 INV-01b）；发票页（INV-07）；核对报表（INV-05）。
- 类型：功能（只读 API + 页面）
- 优先级：P1（INV-AC-11；INV-08 基准 S3–S5 的被测对象）

## 现状（main `795edee`）

- 库存三表由 `packages/infra/migrations/sqlite/021-inventory.sql` 建立；可用索引：`inventory_movements_product_date(company_id,product_id,accounting_date,sequence)`、部分索引 `inventory_layers_open(company_id,product_id,sequence) WHERE remaining_quantity_micros>0`；库存商品是 `trade_products.type='stock'`，主键 `(company_id,code)`，一个商品一行。
- 已有读原语 `infra/src/storage/inventory-reads.ts`：按发票读移动、读一个商品的剩余层（`INDEXED BY inventory_layers_open`，原因见该文件注释：无 ANALYZE 时 SQLite 选主键）、读消耗。没有按商品分页、按时点汇总或移动账的读取，也没有 HTTP 路由（`git grep -n "inventory" -- packages/infra/src/http` 无结果）与页面（`git grep -n "inventory" -- packages/web/src` 无结果）。
- 移动的有符号口径按设计 §3：入库、出库冲回为正，出库、入库冲回为负（`inventory-design.md:57,143`）。R2 保证同一商品的移动日期不回退，所以按 `(accounting_date, sequence)` 排序就是过账顺序。
- 现有分页、地址栏与对话框的写法：报价页 `TradeQuotes.tsx`、`trade-quotes/quote-list.tsx`（`useInfiniteQuery` + `OrderListMore`）；发票页筛选写地址栏（`trade-invoices/invoice-link.ts`：非法值整组忽略并提示）；发票详情对话框（`TradeInvoiceDetail.tsx`：`showModal`、Esc 关闭、焦点回到触发行）。
- 服务通道：路由读 `ApplicationServices[...]`（`core/src/application/use-cases.ts`），工人进程在 `infra/src/workers/entry.ts` 构造服务、`executor.ts` 绑定，`main.ts` 把 `executor.services()` 交给 `createApi`；`/api/v1/trade/` 前缀已由 `http/master-data.ts:24` 放行。

## 设计决定（产品负责人）

1. **接口**（全部 GET、`light` 通道、只读；公司不存在 404，商品不是该公司的库存商品 404）：
   - `GET /api/v1/trade/inventory?company=&asOf=&prefix=&limit=&cursor=`：库存商品按编码 keyset 分页，每项 `{product, name, quantityMicros, valueMinor}`。无 `asOf` 时取剩余层之和；有 `asOf` 时取截至该日（含）的移动有符号和。
   - `GET /api/v1/trade/inventory/{product}?company=&asOf=`：同一口径的单个商品（深链打开详情时取标题与汇总）。
   - `GET /api/v1/trade/inventory/{product}/movements?company=&asOf=&limit=&cursor=`：移动账，按 `(日期, 顺序号)` 升序，每行带有符号的数量与成本、结余数量与结余金额、来源发票（`documentId`、`side`、`externalNo`）。`asOf` 只截止，不改变结余口径。
   - `GET /api/v1/trade/inventory/{product}/layers?company=&limit=&cursor=`：当前剩余成本层，FIFO 顺序（顺序号升序），每行带入库日期、层科目、原始与剩余数量 / 成本。**层永远是当前状态**，不随 `asOf` 变化；界面在层表上写明“当前”。
2. **筛选“商品”**：按编码前缀（`prefix`，与商品编码同一字符集校验）。地址参数名用 `prefix`，与深链参数 `product` 区分。
3. **平均单位成本**只在界面计算显示：`在库金额 ÷ 在库数量`，四舍五入到公司币种精度；数量为 0 时显示“—”。不进接口。合法数量与金额的商可以超出 JavaScript 安全整数（如 0.000001 件、金额 1 亿），格式化全程用 BigInt，不经 `formatMinor`，不抛错。
4. **数量显示**：微单位转为最多 6 位小数，去掉末尾的 0，整数部分按语言分组。
5. **来源发票链接**：`#/trade-invoices?company=<公司>&invoice=<documentId>`（发票页已支持该深链，TINV-06），显示 `AP/AR · 外部单号`。
6. **用户可见变化**：
   - 贸易导航组新增“库存 / Inventory”入口，页面 `#/inventory?company=`；
   - 列表：商品、名称、在库数量、在库金额、平均单位成本；筛选“商品编码前缀”与“截至日期”，Enter 应用，“清除筛选”，“刷新列表”，“加载更多”；
   - 点击或 Enter 打开详情对话框（地址带 `product=`）：汇总、移动账（分页）与当前剩余成本层；教学模式逐层解释 FIFO；
   - 新增四个只读接口（见决定 1），OpenAPI 文档同步。

## 导航与历史

- **机制**：只用 react-router 的 `setSearchParams(…, { replace: true })` 改地址（同报价页、发票页）；不调用 `pushState`、`history.go`，不加 `popstate` / `hashchange` / `beforeunload` 监听。
- **注册位置与顺序**：无新监听器。
- **可接受的限制**：筛选与打开 / 关闭详情都替换当前历史项，浏览器“后退”回到进入库存页之前的页面（与发票页一致）。

## 范围

1. 契约与 OpenAPI：四个响应 schema、三个查询 schema（`contracts/inventory.ts`）。
2. 服务 `InventoryService`（`balances`、`balance`、`movements`、`layers`）：校验公司、商品、分页、日期；商品不是库存商品时 `NOT_FOUND`。
3. 存储 `inventoryPageRepository`：列表、单个、移动账、剩余层四个读取，每个请求的语句数固定（见“性能考虑”）。
4. HTTP 路由与注册；工人装配与绑定。
5. 页面：公司选择、筛选、列表、详情对话框、移动账、剩余层、教学模式说明、中英文、红绿主题、390 / 1440 宽度。

## 入口参数与异常

| 参数 | 情形 | 表现（提示文案键） | 恢复路径（可操作） |
| --- | --- | --- | --- |
| `company` | 不在已加载列表 | 红色提示 `inv.deepLink.company` · 原值；公司下拉仍可用 | 下拉显示禁用的占位项“请选择公司”，在下拉中选一个公司（只有一个公司时也能触发选择），选后地址改写 |
| `company` | 缺省 | 取第一个公司，不提示 | — |
| `asOf` | 非法日期（与接口同一 schema 校验） | 黄色提示 `inv.filterLinkInvalid`，整组筛选忽略，列表按“当前、无前缀”显示 | 提示内“清除筛选”按钮，或改筛选后应用 |
| `prefix` | 非法（不符合编码字符集） | 同上 `inv.filterLinkInvalid` | 同上 |
| `product` | 格式非法 | 黄色提示 `inv.deepLink.product` · 原值，不打开对话框 | 提示内“关闭”按钮去掉该参数；或在列表中点商品 |
| `product` | 不存在或不是库存商品（接口 404） | 对话框内提示 `inv.detail.notFound` | 关闭对话框（Esc 或“关闭”），地址去掉 `product` |
| — | 列表 / 详情其他失败 | `master.error` + “重试” | 重试 |
| — | 刷新列表 | 列表重新请求，并丢弃该公司已缓存的详情（汇总、移动账、层），再打开任一商品时重新读取 | — |
| — | 列表为空 | `inv.listEmpty`（有筛选时 `inv.listEmptyFiltered`） | 清除筛选 |

## 不在范围

- 写库存、调整、盘点（INV-C）；仓库、库位。
- 按时点的剩余层（层只有当前状态）；层的消耗明细。
- 库存数据发送给 AI（FR-T08：不自动发送）。
- 基准（INV-08）；用户手册（合并后 Knowledge Lead）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 列表只含库存商品，按编码升序 keyset 分页（第二页从游标后开始，`nextCursor` 在末页为 `null`）；当前在库 = 剩余层之和 | HTTP 集成测试 | Linux CI | 新增 `packages/infra/test/http/inventory.test.ts`“lists stock products …” |
| 2 | `asOf`：按设计 §5 示例（6/1 入 10、6/3 出 4、6/5 冲回 6/3 的出库）截至 5/31、6/1、6/4、6/5 的数量为 0、10、6、10，金额 0、1000、600、1000（同一有符号口径）；列表带 `asOf` 与单个一致 | HTTP 集成测试 | Linux CI | 同上“answers the §5 example as of each day” |
| 3 | `prefix` 只留编码以它开头的库存商品 | HTTP 集成测试 | Linux CI | 同上 |
| 4 | 移动账：升序、有符号数量与成本、结余逐行累计；第二页的结余承接第一页（开头结余由游标之前的移动汇总）；`asOf` 截止；来源发票字段正确 | HTTP 集成测试 | Linux CI | 同上“pages the signed movement ledger …” |
| 5 | 剩余层：只含剩余 > 0 的层，FIFO 顺序，带入库日期与科目，分页 | HTTP 集成测试 | Linux CI | 同上 |
| 6 | 异常：非库存商品 / 不存在商品 404；未知公司 404；非法 `asOf`、`prefix`、`limit`、`cursor`、多余参数 400；服务未就绪 503；非 GET 405 | HTTP 集成测试 | Linux CI | 同上“answers 404 … 400 …”与“answers 405 … 503 …” |
| 7 | 页面：列表与平均单位成本显示；筛选 Enter 应用并写入地址（replace）；清除；加载更多；刷新列表重新请求，并使再打开的详情与刷新后的列表一致；单位成本超出安全整数时正常显示 | 组件测试 | Linux CI（jsdom） | 新增 `packages/web/test/inventory.test.tsx`（含“refresh makes a reopened detail agree with the refreshed list”“formats a unit cost past the safe-integer range from safe inputs”） |
| 8 | 详情：点击与 Enter 打开，地址带 `product`；移动账与层表显示，来源发票链接正确；Esc 关闭并把焦点还给触发行；深链 `?product=` 直接打开 | 组件测试 | Linux CI（jsdom） | 同上 |
| 9 | 地址异常逐参数按上表：`company`、`asOf`、`prefix`、`product`（非法格式、404）；单公司账套的未知公司可通过选择该公司恢复 | 组件测试 | Linux CI（jsdom） | 同上（含“an unknown company in a one-company book is recovered by choosing that company”） |
| 10 | 中英文与教学模式：英文标签渲染；教学模式下层表逐层说明 FIFO 顺序，关闭时不显示 | 组件测试 | Linux CI（jsdom） | 同上 |
| 11 | 390 与 1440：页面级 `scrollWidth <= innerWidth`（列表与打开的对话框）；中 / 英；红 / 绿主题；键盘 Tab 到行、Enter 打开、Esc 关闭焦点回行 | 真实 Chrome 取证 | Windows 本机 Chrome（R3/4207 时段，经协调者批准） | 取证步骤见“证据要求”；截图与日志附 PR |

契约只新增 schema，不改已有请求或响应 schema。

## 性能考虑

- **规模 / 热点**：设计 §12 的工作量：一个法人 2,000 个库存商品、200,000 条移动、≤ 20,000 个剩余层。页大小：列表默认 100、上限 500（`tradeContractParts.limit`），界面每页 100；移动账与层界面每页 50。
- **读写路径与索引**：列表先在 `trade_products` 主键上按 `(company_id, code)` 取一页库存商品（CTE），再对这一页聚合：当前在库走 `inventory_layers_open`（`INDEXED BY`，原因同 `inventory-reads.ts`），历史时点走 `inventory_movements_product_date`。移动账用行值比较 `(accounting_date, sequence) > (?, ?)` 在同一索引上定位；开头结余对游标之前的移动在同一索引上求和。层走 `inventory_layers_open`。不新增索引。
- **查询次数**：列表、单个：1 条公司检查 + 1 条读取；移动账：公司 / 商品检查 + 开头结余 1 条 + 一页 1 条；层：检查 + 1 条。与页大小无关，没有逐行查询。
- **分页**：全部 keyset；聚合只覆盖当前页商品。
- **事务 / 锁 / 缓存**：`store.read` 只读事务；无缓存。
- **前端开销**：库存页单独懒加载 chunk；首屏 chunk 只多一个导航标签与一条懒加载语句。打开详情时 3 个请求（汇总、移动账首页、层首页）。
- **预算与验证方式**：S3 / S4 / S5 各 p95 ≤ 1,000 ms（设计 §12），由 INV-08 在 main 每晚 Bench 验证；本片不加基准，PR 不测时延（理由：基准夹具归 INV-08）。

## 可读性

口径按[路线图 §5 可读性 ①–⑥](../roadmap.md#5-团队流程)：

- **热点文件**（实测于 main `795edee`）：`packages/web/src/App.tsx` 535 行、`packages/infra/src/http/index.ts` 203 行、`core/src/application/use-cases.ts` 165 行、`ui/labels.ts` 160 行均不足 800 行，不是热点；本片在这些文件中只加挂接行（各 ≤ 10 行净增）。
- **结构要求**：
  - 每层一个模块：契约、服务、存储、路由各一个新文件；存储里每个读取一个函数，SQL 用具名常量；
  - 页面按职责拆：地址解析（`inventory-link.ts`）、格式化（`inventory-format.ts`）、数据请求钩子（`use-inventory.ts`）、分页区块（`paged.tsx`）、对话框焦点（`use-modal-dialog.ts`）、工作区（`inventory-workspace.tsx`：地址状态与焦点归还）、筛选表单、列表表、详情对话框、移动账表、层表各一个文件；每个文件 ≤ 200 行，函数 ≤ 40 行、嵌套 ≤ 3 层；
  - 页大小、上限等数字用具名常量（⑤）；有符号口径只在存储一处 SQL 表达（`signedQuantity` / `signedCost` 常量），不在多处重复；
  - 不复制发票页代码：复用 `OrderListMore`、`OrderListFailure`、`MessageBar`、`FastTab`、`PageHeader`、`TeachingTip`、`formatMinor`、`masterRequest`；对话框焦点按 `TradeInvoiceDetail.tsx` 的写法在新文件里实现（库存对话框内容不同，不抽公共组件以免改动发票页）；
  - 无隐式依赖：组件只通过 props 取数据，标签函数显式传入。
- **测试夹具**：确定性生成（固定编码、日期与数量），不用 `Math.random`、当前时间或 `randomUUID`（设计 §11）。
- **验收**：PR 正文“可读性”一节列出每个新文件行数与最长函数行数。

## 设计阶段质量项

- **UI**：`applicable`。主路径：选公司 → 列表 → 打开详情。沿用发票 / 报价页组件（`PageHeader`、`FastTab`、`.grid-wrap` 表格、`MessageBar`、`TeachingTip`、`dialog`）。状态：加载（`master.loading`）、空、错误 + 重试、加载更多禁用中。宽度 390 / 1440，表格放在 `.grid-wrap` 内横向滚动，页面不溢出。键盘：行内按钮可 Tab 到达、Enter 打开；对话框 Esc 关闭、焦点回到触发行。中英文、红绿主题（只用主题变量，不写颜色字面量）、教学模式开关。
- **功能边界**：存储只读 SQL → 服务校验与 404 → 路由解析查询 → 页面只消费契约 schema。页面状态归地址栏（公司、筛选、商品）与 react-query 缓存。失败边界：接口失败只影响所在区块，可重试。
- **性能计划**：`applicable`，见“性能考虑”；预算 S3–S5 由 INV-08 验证。
- **类型**：全部新代码为原生 TS；响应用 zod schema 推导类型。

## 证据要求

- 组件与 HTTP 测试：CI `test` 作业；PR 正文附两个新测试文件在本机的 vitest 汇总行原文。
- 门禁：`npm run typecheck`、`npm run check`、`npm run check:boundaries`、`npm run build`；本机 npm 镜像缺 vitest 5.1.2 时临时用 5.1.0 跑测试，以 CI 为准（PR 正文写明）。
- 真实 Chrome（验收 11）：申请并获批 R3 / 端口 4207 时段后，先 build 并确认 dist 比 HEAD 新，再启动本地服务取证；固定数据：一个公司、两个库存商品（一个有入库、出库，一个已出完），步骤与等待条件写在 PR 正文。

  | 视口 | 测量 | 阈值或比较方式（依据） | 来源 |
  | --- | --- | --- | --- |
  | 390 | 列表页 `document.documentElement.scrollWidth <= window.innerWidth` | 必须成立（路线图 §5 证据清单 9） | 取证步骤“390 列表”（中 / 红、英 / 绿） |
  | 390 | 详情对话框打开时同上 | 必须成立 | 取证步骤“390 详情” |
  | 1440 | 列表页与详情对话框同上 | 必须成立 | 取证步骤“1440 列表 / 详情” |
  | 1440 | 键盘：Tab 到第一行商品按钮、Enter 打开、Esc 关闭后 `document.activeElement` 为该按钮 | 必须成立（设计 §8 键盘） | 取证步骤“键盘” |

- 合并后检查：无（新页面，不改现有页面行为）。
- 计划批准条件：协调者派发即批准；“不涉及”限制见冲突域。

## 设计自查

- [x] 1 事实断言有来源（检索命令写在“现状”）
- [x] 2 进行中的 INV-01b 不写本片文件（派发消息与设计 §11）
- [x] 3 依赖 01a，与设计 §11 一致
- [x] 4 新 CSS 只用 `.inventory` 前缀的单类选择器，特异度 0,1,0–0,2,0，不覆盖全局规则
- [x] 5 转述保留原限定语
- [x] 6 共享单文件已列出
- [x] 7 入口参数逐个列了异常与恢复路径
- [x] 8 不改既有条款
- [x] 9 导航与历史已写
- [x] 10 几何类验收按视口列表
- [x] 11 证明条款：HTTP 用例在本机实跑
- [x] 12 无受影响的 e2e 断言（检索见冲突域）
- [x] 13 可读性一节列出热点检查与净增
- [x] 14 命令在当前 main 上可运行（`package.json` scripts）
- [x] 15 不新增门禁类验收
- [x] 16 新测试昂贵准备每文件一次（模板库 `beforeAll`）
- [x] 17 首屏只多一个导航标签与懒加载语句，库存页在独立路由 chunk
- [x] 18 设计阶段质量项四项已填
- [x] 19 每条验收写了证据类型与平台
- [x] 20 无合并后检查
- [x] 21 PR 正文附“断言 → 来源”
- [x] 22 无钉版本
- [x] 23 证据计划逐条写明
- [x] 24 跨文件验收已按文件列出（API 在 infra 测试，页面在 web 测试）
