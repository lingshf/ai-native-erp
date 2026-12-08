# AI-19 解读扩展：订单列表（S48 第 ① 项）

- Sprint：[S48](S48.md) 第 ① 项（D1024）。设计、查询与打包预算见 S48 D1026，并行与首屏规则见 D1027。
- 基线：main `704535a`（AI-18 #762 已合并：列表聚合写法、连接层语句计数、`aiHttpFixture` 可选时钟都已在 main）。首屏**推算** 153,794 B（见 S48 现状）；本项与 FAMA-28 中先开工者第一次 bundle-measure 在实际 base 上实测，记入 PR，按 D1027 处置。
- 依赖：AI-18（已合并）。不依赖 FAMA-28。不加迁移；如发现需要迁移或新索引，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

S45 评审的已知缺口：报价、订单、发票列表没有 ✦（D987）。S46–S47 补了订单详情、报价详情与发票列表，订单列表是下一块（S48 D1024）。

学员在订单列表上最常问的是：“这些订单一共多少、开票开到哪一步了、还有多少没开票”。这几个问题只靠聚合就能回答，不需要订单号或往来单位。所以本项只向 AI 发送当前筛选下的聚合数，聚合在一条 SQL 语句内完成，写法沿用 AI-18。

## 现状（main `704535a`）

- **订单列表**：`web/src/trade-orders/order-list.tsx`（59 行）。
  - 整个列表包在 `<FastTab id="tord-list" title={t("tord.list")}>` 里（`web/src/ui/components/index.tsx:72`）。FastTab 的标题渲染在折叠用的 `<button>` 内，**标题里不能再放按钮**；改 FastTab 组件会动首屏。
  - 内容区依次是链接警告 `OrderLinkWarning`、筛选栏 `OrderFilterBar`（`order-list-filter.tsx`）、表格 `order-list-table.tsx` 与“加载更多”。
  - 已应用的筛选写在地址栏（TORD-05 / TORD-06）：`party`、`side`、`invoicing`、`from`、`to`（`web/src/trade-order-link.ts` 的 `orderFilterKeys`），由 `useOrderFilters(...).applied` 读出。输入框里尚未应用的值不算已应用的筛选。
- **列表读端点**：`GET /api/v1/trade/orders`，查询契约是 `contracts/trade-documents.ts:654` 的 `tradeOrderListQuerySchema`（`company`、`limit`、`cursor`、`party`、`side`、`from`、`to`、`invoicing`，且 `from ≤ to`；`invoicing` 取 `none` / `partial` / `full`）。
  - 语句 `infra/src/storage/trade-document-order-page.ts` 的 `tradeOrderPageStatement`：
    - FROM：有 `invoicing` 且无 `party` 时由 `trade_order_invoicing s INDEXED BY trade_order_invoicing_status` 驱动；否则 `trade_orders o`（有 `party` 时 `INDEXED BY trade_orders_party`）以主键联接存储的开票状态；
    - 联接 `trade_order_lines`，按订单 `GROUP BY` 得行数与 `net_minor` / `tax_minor` / `gross_minor` 之和；`aiFilledColumn("tradeOrder", …)` 得 AI 起草标记；
    - 条件 `s.status`、`o.party_id`、游标、`o.side`、`o.order_date` 区间；`ORDER BY` 与 `LIMIT`。
  - 订单总是 1–100 行，内联接不会丢订单。
- **同类先例**：AI-18 `tradeInvoiceList`（D1021）——严格白名单、协议键与业务键分层、按方向 × 币种分组且不跨币种相加、币种上限 10、读取次数逐类精确并在连接层计数、懒加载按钮、单张组如实发送并在面板披露。文件：`core/src/application/ai-interpret-scopes/trade-invoice-list.ts`、`infra/src/storage/trade-invoice-list-summary.ts`、`infra/bench/ai-interpret-trade-invoice-list.ts`（+`-model.ts`）、`infra/test/http/trade-invoice-list-interpret-gui.slow.test.ts`。
- **Bench 先例**：`infra/bench/trade-order-list.ts`（TORD-03 / 05 / 06，PG-05）：10,000 张订单，p95 ≤ 1,000 ms。夹具规则写在文件头（见“性能考虑”），种子函数 `seed` 未导出。

## 设计（D1026）

- **范围**：`{ kind: "tradeOrderList", party?, side?, from?, to?, invoicing? }`。
  - 字段规则与列表查询相同：`party` 用 `companyCodeSchema`，`side` 为 `AP` / `AR`，日期用同一 `day` 规则，`invoicing` 用 `tradeOrderInvoicingStatusSchema`，`from ≤ to`。
  - 不接受 `cursor`、`limit` 与其他多余键，违者 400。
  - 未知往来单位不报错：聚合为空，与列表返回空页一致。
- **入口**：
  - 订单列表 FastTab **内容区的第一行**，在链接警告与筛选栏之上，右对齐；沿用共用解读按钮与面板。按钮懒加载，新文件 `web/src/trade-orders/order-list-interpret-button.tsx`，同 AI-18。
  - 名称“✦ AI 解读当前列表” / “✦ Interpret this list”（文案与 AI-18 `invoice-list-interpret-button.tsx` 的本地 `labels` 相同，写在新按钮文件内）。
  - 请求只带**已应用**的筛选（`filters.applied`），不带输入框中未应用的草稿。
  - 应用或清除筛选后，下一次解读用新的筛选；已打开的面板不自动重发。
  - FastTab 折叠时按钮随内容区隐藏，不另做处理。
- **载荷层级**（同 AI-18）：
  - 适配器载荷的顶层键严格为 `mode`、`prompt`、`instruction`、`context`。
  - `context` 的顶层键严格为协议键 `scope`（恒为 `"tradeOrderList"`）、`teaching`、`language`，加下表的业务白名单。
- **上下文**：业务白名单部分的键集合**严格等于**下表；`filter` 与 `groups` 每个元素的键集合也严格等于所列。

  | 键 | 内容 |
  | --- | --- |
  | `filter` | `{ side, from, to, invoicing, partyFiltered }`：`side` 为 `AP` / `AR` / `null`；`from`、`to` 为日期或 `null`；`invoicing` 为 `none` / `partial` / `full` / `null`；`partyFiltered` 为布尔，只说明有没有按往来单位筛选，**不发代码** |
  | `orderCount` | 当前筛选下的订单总张数（所有分组之和） |
  | `groups` | 按方向 × 币种分组，排序：`AP` 先于 `AR`；同一方向内，记账本位币在前，其余按币种代码升序。币种上限见下，因此至多 20 组。每组键见下 |

  每组 `groups[i]` 的键：

  | 键 | 内容 |
  | --- | --- |
  | `side`、`currency` | 方向与币种 |
  | `orderCount` | 张数（与列表在同一筛选下的行数一致） |
  | `aiFilledCount` | 其中由 AI 起草的张数（与列表的 `aiFilled` 同一片段） |
  | `lineCount` | 订单行数之和 |
  | `net`、`tax`、`gross` | 净额、税额、价税合计之和，即列表对应列之和 |
  | `noneCount`、`partialCount`、`fullCount` | 按存储的开票状态的张数，三者之和等于 `orderCount` |
  | `noneGross`、`partialGross`、`fullGross` | 三种开票状态各自的价税合计之和，三者之和等于 `gross` |

  - 金额是该币种位数的十进制字符串，按币种分组，**不跨币种相加**。张数、行数为整数。
  - **不需要营业日**：订单的开票状态是存储值，不随日期变化，所以上下文没有 `businessDay`，范围不调用时钟。
  - 不发送“已开票金额”：存储的开票状态只有三档，按行的已开票数量在列表读路径上没有，聚合它要多读发票行，超出本项（见“不在范围”）。
- **单张组与单张桶（允许，如实披露，同 AI-18 D1021）**：聚合值不做抑制、不取整、不拒绝。某组或某开票状态只有一张订单时，对应金额就是这张订单的金额。面板披露写明“组内只有一张时，合计就是该张订单的金额”，验收 5 对单张组正向断言精确金额，并断言没有任何标识。
- **聚合语句**（新文件 `infra/src/storage/trade-order-list-summary.ts`，函数 `tradeOrderListSummaryStatement`）：
  - **一条** SQL：内层为每张订单一行（订单号仅在内层使用，不出语句），外层 `GROUP BY side, currency`：

    ```sql
    SELECT side, currency, count(*), sum(ai_filled), sum(line_count), sum(net_minor), sum(tax_minor), sum(gross_minor),
           sum(invoicing='none'), sum(invoicing='partial'), sum(invoicing='full'),
           sum(CASE WHEN invoicing='none' THEN gross_minor ELSE 0 END), …
    FROM (<与列表同源的每订单查询，不带游标、ORDER BY 与 LIMIT>) GROUP BY side, currency
    ```
  - 内层与列表**同源**：从 `trade-document-order-page.ts` 抽出共用的 FROM / SELECT / WHERE 构造函数，列表与聚合都调用它；列表另加游标、`ORDER BY` 与 `LIMIT`，聚合不加。**列表语句文本逐字不变**（既有测试与 Bench 的语句断言不改）。索引选择与列表相同（`trade_orders_party` / `trade_order_invoicing_status` / 主键）。
  - 仓储方法 `tradeOrderListSummary(company, filter)` 只执行这一条语句。
- **币种上限**（同 AI-18 的 10 种）：
  - 结果中**不同币种**（AP、AR 合并去重，**含本位币**）至多 10 种，因此至多 20 组。本位币**不保留名额**：10 种可以全是外币，所以外币点查至多 10 次。
  - `rows` 为去重后的币种数，`maxRows` 为 10，走登记处既有的行数上限路径，不截断、不另写。
  - 超限判断在聚合语句之后、**任何币种点查之前**。
- **读取次数**（scope 内，固定，与订单张数和行数无关）：
  - 公司点查恰 1 次，用于本位币与位数；聚合语句恰 1 次；币种点查恰为**去重后的外币种数** k 次（沿用 `currencyScale`），0 ≤ k ≤ 10；超限时 0 次。
  - 计数分两层，同 AI-18：**仓储调用**只计范围读取函数内对当次 `repo` 的调用；**SQL 语句**在 SQLite 连接层计数，断言 `tradeOrderListSummary` 一次调用恰好执行 **1 条** SQL，且整次解读在连接上执行的语句总数只随 k 变，不随订单张数或行数变。
- **读取路径**：范围在 `readInterpretContext` 交给它的当次 `repo` 上读取，不调用自行 `store.read` 的服务方法；不调用时钟。
- **不发送**：
  - 订单号 `orderId`、`cursor`、`commandHash`、`recordedAt`、订单日期（只发筛选区间本身）；
  - 往来单位代码与名称，包括请求里的 `party` 值；
  - 产品、税码、行明细；发票与贷项的号码或 id；
  - 逐张的金额列表（单张组、单张桶的聚合值按上面的规则如实发送）。
- **演示回答**（`infra/src/demo-ai-trade-order-list.ts`）：
  - 先说张数与各组价税合计，再说开票进度：三种状态的张数与金额，未开票（`none`）与部分开票的价税合计是否非零。
  - 有多个币种时逐币种说明，不相加。
  - `orderCount` 为 0 时写“当前筛选下没有订单”。
  - `partyFiltered` 为真时写“已按往来单位筛选”，不说出单位；`invoicing` 非空时说明“只看某一开票状态”。
  - 教学模式开启时说明：“订单不记账，开票后才形成应收应付”“开票状态按订单行已开票数量（已扣贷项）判定”“未开票金额是尚未确认的收入或成本”。
  - 中英各一。
- **史诗**：实现 PR 在 [AI 史诗](AI-NATIVE-epic.md) §1 加订单列表行，§2.1 加 `tradeOrderList` 白名单行，§4、§5 加 AI-19；`docs/user/ai.md` 新增一行并写“范围总数 34”（旧行保留其版本口径）。

## 冲突域

- **core**：
  - 新 `application/ai-interpret-scopes/trade-order-list.ts`；
  - `MasterDataRepository` 追加 `tradeOrderListSummary`（只追加）；
  - 解读登记、范围枚举、`ai-interpret-instructions.ts`、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `tradeOrderList`）、OpenAPI（只追加）；必要时边界数据模块只追加。
- **infra**：
  - `storage/trade-document-order-page.ts`：抽出共用构造函数，列表语句文本不变；新 `storage/trade-order-list-summary.ts`；仓储实现只追加；
  - 新演示模板 `demo-ai-trade-order-list.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；
  - 新 `infra/test/http/ai-interpret-trade-order-list.test.ts`；新真实 Chrome 慢测 `infra/test/http/trade-order-list-interpret-gui.slow.test.ts`；
  - 新 Bench `infra/bench/ai-interpret-trade-order-list.ts`；把 `trade-order-list.ts` 中的夹具规则与 `seed` 抽到新 `infra/bench/trade-order-list-fixture.ts`，两个 Bench 共用。TORD Bench 的输出（常数断言、语句与计划断言）不变。
- **web**：
  - `trade-orders/order-list.tsx`：内容区首行加按钮；
  - 新 `trade-orders/order-list-interpret-button.tsx`（懒加载）；
  - 解读文案只追加。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- **不碰**：
  - FAMA-28：教材契约、`web/src/app/` 数据模块、走查慢测、`web/src/income-tax/`、`deferredTax` 范围；
  - `web/src/trade-invoices/`、`web/src/trade-quotes/`、`tradeOrder` / `tradeQuote` / `tradeInvoiceList` 范围与其存储文件；
  - `FastTab` 与其他共用组件、`ai-interpret.css` 与面板组件；
  - 迁移。
- **与 FAMA-28 共同的只追加文件**：见 S48 D1027。后合并者 rebase 后只解决追加行冲突；有冲突解决的 rebase 不走 D1010 ③ 简化复审。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 聚合常数：测试内建订单夹具，至少覆盖两个方向、两种币种（本位币与一种外币）、三种开票状态（含有贷项的部分开票订单），并有一组内 AI 起草与非 AI 起草的订单混合（断言该组 0 < `aiFilledCount` < `orderCount`）。无筛选时，`groups` 逐组、逐键等于测试写出的常数，排序符合设计；每组三种状态计数之和等于 `orderCount`、三种状态金额之和等于 `gross`；各组 `orderCount`、`lineCount`、`net`、`tax`、`gross` 分别等于在同一筛选下把列表端点翻到最后一页后，按方向与币种统计的结果。金额沿用已合并 AI-18 的 bigint 路径（`trade-invoice-list-summary.ts` 的 `exactMinor`，不经 `number`）；同一测试文件内另加一例，使某组价税合计超过 2^53 分（9,007,199,254,740,992，可直接写库构造），断言 `gross` 与各开票状态金额的字符串逐位等于测试用 `BigInt` 算出的值 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-trade-order-list.test.ts` |
| 2 | 筛选：`party`、`side`、`from`、`to`、`invoicing` 单独与组合（`invoicing` 无 `party`，即状态索引驱动；`invoicing` + `party`；`side` + 日期区间 + `party`）各一例。每例的分组等于测试常数，且与同一筛选下列表端点翻页的结果相等；`filter` 原样反映 `side` / `from` / `to` / `invoicing`，`partyFiltered` 为真且载荷不含该代码；未知往来单位得到空 `groups`、`orderCount` 0、200 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 不用时钟：注入计数时钟，解读一次后时钟调用次数为 0；上下文不含 `businessDay` | HTTP 测试 | Linux CI | 同 1 |
| 4 | 查询（两层计数，口径见设计“读取次数”）：① 仓储调用逐类精确——公司 1、`tradeOrderListSummary` 1、币种点查 = 去重后外币数 k；② 连接层语句计数——`tradeOrderListSummary` 一次调用恰执行 1 条 SQL，且整次解读的语句总数在同一 k 下与订单张数、行数无关。用例至少含：只有本位币（k = 0）；同一外币同时出现在 AP 与 AR（k = 1）；两种外币（k = 2）；10 种外币且无本位币（k = 10）；同一币种组合下 1 张 1 行与 50 张 20 行的两层次数都相同；`EXPLAIN QUERY PLAN` 在有 `party` 时用 `trade_orders_party`、有 `invoicing` 无 `party` 时用 `trade_order_invoicing_status`，`trade_order_lines` 走主键；列表端点与 TORD Bench 的既有断言不改、全部通过（列表语句文本不变） | HTTP 测试 + 既有测试 | Linux CI | 同 1 |
| 5 | 隐私：① 严格键：适配器载荷顶层键集合**等于** `mode`、`prompt`、`instruction`、`context`；`context` 顶层键集合**等于**协议键与业务白名单之并，`scope` 为 `"tradeOrderList"`；`filter` 与每个 `groups` 元素的键集合分别**等于**设计白名单（深度比较）。② 禁发值：夹具给往来单位代码与长名称、产品代码用独特标记；`orderId`、`commandHash`、`recordedAt` 先从列表或详情端点取回原值，订单日期取一个不在筛选边界上的独特日期。断言适配器收到的完整载荷文本不含其中任何一个，按 `party` 筛选时也测一次。③ 单张组：筛选到某组只剩一张时，该组 `gross` 及其所在开票状态的金额**等于**这张订单的价税合计（正向断言），载荷仍不含其任何标识 | HTTP 测试 | Linux CI | 同 1 |
| 6 | 错误：`from > to`、`party` 不合规、`side` 不合规、`invoicing` 不合规、带 `cursor` 或 `limit`、多余字段，均为 400；币种上限：恰 10 种币种通过，测两例（本位币 + 9 种外币；10 种外币、无本位币，币种点查 10 次），均只在 AR 一侧；11 种走既有行数上限路径，且币种点查次数为 0 | HTTP 测试 | Linux CI | 同 1 |
| 7 | 演示回答：样例写出张数、各币种价税合计与三种开票状态的张数与金额；多币种逐币种说明、不出现跨币种的总和；`orderCount` 0 时写“当前筛选下没有订单”；`partyFiltered` 为真时写“已按往来单位筛选”。中英各一；教学模式关闭时无“会计原理”。D990 长度表含 `tradeOrderList` 的样例、空结果与最坏上下文（10 种币种 × 两个方向共 20 组、金额取上限、三种状态全非零）× 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 8 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 1 |
| 9 | 界面：✦ 按钮在订单列表 FastTab 内容区首行、筛选栏之上，不在 FastTab 标题按钮内（断言按钮不是另一个按钮的后代）；请求体等于 `filters.applied`：输入框改了但未应用时请求不变，应用后请求随之改变，清除后请求不带筛选，`invoicing` 也随之变；只用键盘可打开与关闭面板，关闭后焦点回到按钮；中英、红绿；缺键测试；“本次发送给 AI 的数据”一行对白名单每个类别各有一处断言（中英；见“可读性”），且含“不含订单号与往来单位；组内只有一张时，合计就是该张订单的金额”一句 | 组件测试 | Linux CI | 新增 `web/test/trade-order-list-interpret.test.tsx` |
| 10 | E2E：新真实 Chrome 慢测。测试内建至少一张未开票与一张部分开票的订单，只用键盘在订单列表应用一个 `invoicing` 筛选后 ✦ 解读；面板引用页面上可核对的张数与价税合计（D1010 ④），并满足 PANEL-01 统一判据；390 px 下列表与面板无横溢；用例 ≤ 90 s；文件 ≤ 250 行 | 慢测 | Linux CI | 新增 `trade-order-list-interpret-gui.slow.test.ts` |
| 11 | 性能（门槛先定，见“性能考虑”）：10,000 张订单，五个场景的上下文构造 Bench p95 均 ≤ 1,000 ms；Bench 输出各场景的查询计划并断言使用设计所列索引 | Bench | Linux CI | Bench |
| 12 | 打包：**每个**合并候选 head（含每次 rebase 后）都跑 bundle-measure，同时核两项：① 本项单项按该 head 的实际 base → head 满足 D454 四条（首屏）与下表；② 该 head 的首屏绝对值 ≤ 153,954 B（D1027）。任一不满足即停下报 TL，不合并 | bundle-measure | Linux CI | PR |
| 13 | 独立 QA（D989、D1010 ②）：在合并候选 head 上复跑验收 9、10 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- **应用层**：读取次数固定（见设计“读取次数”），与订单张数、行数无关；不逐张调用，不读行明细。
- **底层 SQL**：一条语句，内层与列表同源（同一 FROM / WHERE 与索引），外层 `GROUP BY side, currency` 至多 20 组。与列表一页不同，聚合要扫描筛选范围内的全部订单及其行，所以 Bench 用最大的无筛选场景定门槛。
- **Bench 门槛**（本文先定，验收 11）：
  - 新 `infra/bench/ai-interpret-trade-order-list.ts`，经生产 worker 分派（`aiContext.interpret`），4 次预热、24 次采样，p95 ≤ 1,000 ms，不调用模型。
  - 夹具：与 TORD Bench 共用抽出的 `trade-order-list-fixture.ts`，规则不变：10,000 张订单（n = 1..10,000），每张 `1 + (n × 7919) % 20` 行，每行净额 10,000、税额 1,300、价税合计 11,300（分）；`P01` 为 n % 100 = 0，否则 `P{2 + n % 49}`；奇数 AP、偶数 AR；订单日期 n > 9,950 为 2026-12-15，否则 2026-01-01 + ((n − 1) % 334) 天；开票状态 n % 3 = 1 为 `full`，= 0 为 `partial`，= 2 为 `none`；AI 起草沿用 TORD 的 `labelHalf`（按订单号排序标偶数位，订单号定宽、与 n 同序，所以恰好标全部偶数 n，即全部 AR 订单、0 张 AP 订单）；全为本位币 CNY。共用夹具保持 TORD 的这一行为不变。
  - 五个场景：无筛选、`party=P01`、`side=AR`、订单日期 2026-12-01..2026-12-31（只含 n > 9,950 的 50 张）、`invoicing=full`（状态索引驱动）。
    - 每个场景先断言结果等于 Bench 内按上述规则独立算出的常数，再计时。
    - 无筛选的常数（金额为元，由上述规则算出）：

      | 组 | 张数 | 行数 | 净额 / 税额 / 价税合计 | AI 起草 | 未开票 张数 / 价税合计 | 部分开票 | 全部开票 |
      | --- | --- | --- | --- | --- | --- | --- | --- |
      | AP CNY | 5,000 | 55,000 | 5,500,000.00 / 715,000.00 / 6,215,000.00 | 0 | 1,666 / 2,070,838.00 | 1,667 / 2,072,420.00 | 1,667 / 2,071,742.00 |
      | AR CNY | 5,000 | 50,000 | 5,000,000.00 / 650,000.00 / 5,650,000.00 | 5,000 | 1,667 / 1,883,371.00 | 1,666 / 1,882,580.00 | 1,667 / 1,884,049.00 |

    - 计时前另断言**覆盖**：无筛选时 AP、AR 两组的 `noneCount`、`partialCount`、`fullCount` 都 > 0；`aiFilledCount` 合计为 5,000（全部 10,000 张的一半，AI 起草标记的查找按一半订单计时），且 AP 为 0、AR 等于其 `orderCount`。
    - 同一组内 AI 起草与非 AI 起草混合的计数由验收 1 的 HTTP 夹具覆盖，不在 Bench 内验证。
  - 门槛取 1,000 ms，与 TORD 列表、AI-18 发票列表解读相同。不另设语句条数硬预算，语句条数由验收 4 约束。
  - 若实测超过门槛，或需要新索引才能达到，停下报 PO 与 TL，不加迁移、不放宽。
- **上下文大小**：至多 20 组 × 14 个键，与订单张数无关。

## 预期 bundle 增长

S48 首屏上限 153,954 B（D1027，= 推算 base 153,794 + FAMA-28 的 150 + 本项 D454 余量 10）。本项首屏只能满足 D454（视同 ±0），不另分额度；这样与 FAMA-28 按任意顺序合并都不超过上限。

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项须满足 D454 四条（视同 ±0；第 ④ 条允许屏蔽哈希后 gzip-9 差 ≤ ±10 B）；每个合并候选 head 的首屏绝对值 ≤ 153,954 B |
| 订单路由（`src/trade-orders/order-list.tsx` 所在 chunk） | ≤ +512 B（按钮懒加载，只加入口） |
| 新按钮块 `src/trade-orders/order-list-interpret-button.tsx` | 单列；route ≤ +1,000 B、chunk ≤ +400 B（同 AI-18 新按钮块的口径） |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板：本 PR 单项（实际 base → head）≤ +400 B，只追加文案，不是累计额度；`_interpret-button.js` ±0 |
| 其余路由 | ±0；若因共享块出现非零（如 D1015、D1023 那样的静态共享 chunk），按 D1000 先例停下报 TL，不自行放宽 |

## 可读性

- 条件构造、聚合语句、分组排序与格式化、上下文读取各为具名函数，每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；`order-list.tsx` 与 `trade-document-order-page.ts` 改后各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。
- 面板说明用学员能懂的词，覆盖白名单每个类别：“本次发送给 AI 的数据：当前筛选（方向、订单日期区间、开票状态、是否按往来单位筛选）；按方向和币种分组的张数、由 AI 起草的张数、行数、净额 / 税额 / 价税合计，以及未开票、部分开票、全部开票的张数与价税合计。不含订单号与往来单位；组内只有一张时，合计就是该张订单的金额。”英文同构。
- 演示回答先结论后细节：“当前筛选下共 12 张销售订单，价税合计 …；其中未开票 4 张 …，部分开票 …”。

## R3 与迁移

**R3**：需要（界面）。证据：
- 中、英各一张解读面板（无筛选、按 `invoicing` 筛选各一）；
- 红绿主题各一张；
- 390 px 一张；
- 教学模式关闭一张；
- FastTab 内容区首行按钮位置一张。

**迁移**：不加。

## 不在范围

- 报价列表、发票详情的 ✦：S48 ③、⑤。
- 按行的已开票 / 未开票数量或金额的聚合、按往来单位排名、列出单张订单。
- 改 FastTab 让标题区可放操作按钮（会动首屏与全部 FastTab，另议）。
- 给 AI 写回任何数据，或代为开票。

## 设计自查

- 只读，零写入；上下文键严格等于白名单，“不发送”清单逐项以独特标记可测；面板披露覆盖每个类别。
- 筛选条件与列表同源（共用构造函数、列表语句文本不变），张数与金额可与列表翻页结果核对。
- 一条聚合语句，读取次数固定，不调用时钟；上下文大小有上限，与数据量无关；Bench 门槛先定，夹具与 TORD 共用且其结果不变。
- 冲突域不碰 FAMA-28 的教材与导航文件、其他单据的 ✦ 文件；共用文件只追加。
