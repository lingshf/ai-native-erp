# AI-20 解读扩展：报价列表（S48 第 ③ 项）

- Sprint：[S48](S48.md) 第 ③ 项（D1024）。设计、查询与打包预算见本文 D1032；并行与首屏规则见 S48 D1027 与本文“预期 bundle 增长”（S48 首屏上限由 D1031 更新）。
- 基线：main `e797ad8`（AI-19 #767 已合并：订单列表聚合、`exactMinor`、`currencyScales`、连接层语句计数、`aiHttpFixture` 可选时钟都已在 main）。#767 在 CI 上实测首屏 153,794 B，AI-19 为 ±0。
- 依赖：AI-19（已合并）。不依赖 FAMA-28、FAMA-29。不加迁移；如发现需要迁移或新索引，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

S45 评审的已知缺口：报价、订单、发票列表没有 ✦（D987）。S47 补了报价详情（AI-17）与发票列表（AI-18），S48 ① 补了订单列表（AI-19），报价列表是剩下的一块（S48 D1024）。

学员在报价列表上最常问：“报了多少价、还有多少有效、过期了多少、转成订单的有多少”。这些问题只靠聚合就能回答，不需要报价号或客户。所以本项只发聚合，写法沿用 AI-19。与 AI-19 不同的是：报价的状态不是存储值，而是按服务器营业日推导（`open` / `expired` / `converted`），所以本项要读一次时钟。

## 现状（main `e797ad8`）

- **报价列表**：`web/src/trade-quotes/quote-list.tsx`（130 行）。
  - 整个列表包在 `<FastTab id="tquo-list" title={t("tquo.list")}>` 里。FastTab 的标题渲染在折叠用的 `<button>` 内，**标题里不能再放按钮**（同 AI-19）。
  - 内容区依次是加载提示、失败提示、空列表提示、表格 `QuoteTable` 与“加载更多”（`OrderListMore`）。列号：报价号（含 AI 起草标记）、客户、报价日期、有效期至、行数、价税合计、状态。
  - **没有筛选**：列表按公司列出全部报价，按报价号升序分页。
  - 状态徽章 `QuoteStatusBadge` 用服务端返回的 `status`。
- **列表读端点**：`GET /api/v1/trade/quotes`，查询契约 `contracts/trade-quotes.ts:47` 的 `tradeQuoteListQuerySchema`（只有 `company`、`limit`、`cursor`）。
  - 语句 `infra/src/storage/trade-quotes.ts` 的常量 `quotePageSql`：`trade_quotes q LEFT JOIN trade_quote_conversions c`（主键联接）再联接 `trade_quote_lines l`（主键），按报价 `GROUP BY q.quote_id` 得行数与 `net_minor` / `tax_minor` / `gross_minor` 之和；`aiFilledColumn("tradeQuote", …)` 得 AI 起草标记；条件 `q.company_id=?`、游标；`ORDER BY q.quote_id LIMIT ?`。
  - 报价总是 1–100 行，内联接不会丢报价。
  - 状态不在 SQL 里：`TradeQuoteService` 用 `domain/trade-quotes.ts` 的 `quoteStatus(quote, businessDay(now))` 逐张推导——有转换记录为 `converted`；否则营业日（服务器时钟的 UTC 日期）**大于** `validUntil` 为 `expired`，否则 `open`（有效期最后一天仍为 `open`）。
- **报价只有销售方向**（QUO-01，无 `side` 字段）。迁移 `022-trade-quotes.sql`：`trade_quotes`、`trade_quote_lines`、`trade_quote_conversions` 三表都以 `(company_id, quote_id[, …])` 为主键，没有其他索引。
- **同类先例**：
  - AI-19 `tradeOrderList`（D1026）：`core/src/application/ai-interpret-scopes/trade-order-list.ts`、`infra/src/storage/trade-order-list-summary.ts`、`infra/bench/ai-interpret-trade-order-list.ts`（+`-model.ts`）、`infra/bench/trade-order-list-fixture.ts`、`web/src/trade-orders/order-list-interpret-button.tsx`、`infra/test/http/trade-order-list-interpret-gui.slow.test.ts`。
  - AI-18 `tradeInvoiceList`（D1021）：按营业日推导状态的列表聚合，范围读一次时钟，Bench 用生产 worker 的系统时钟。
  - AI-17 `tradeQuote`（D1012）：报价详情 ✦，范围读一次时钟。
- **Bench**：报价列表目前没有 Bench；本项新增夹具与 Bench（见“性能考虑”）。

## 设计（D1032）

- **范围**：`{ kind: "tradeQuoteList" }`。不接受 `cursor`、`limit`、`party`、`status` 或其他任何键，违者 400。
- **入口**：
  - 报价列表 FastTab **内容区的第一行**，在加载提示、空列表提示与表格之上，右对齐；沿用共用解读按钮与面板。按钮懒加载，新文件 `web/src/trade-quotes/quote-list-interpret-button.tsx`，同 AI-19。
  - 名称“✦ AI 解读当前列表” / “✦ Interpret this list”（文案与 AI-19 `order-list-interpret-button.tsx` 的本地 `labels` 相同，写在新按钮文件内）。
  - 列表为空时按钮仍可用，解读结果为“没有报价”；列表加载中或加载失败时按钮照常显示（解读不依赖列表页的数据）。
  - 列表分页只影响表格：聚合覆盖**全部**报价，不只是已加载的页。面板披露写明这一点。
  - FastTab 折叠时按钮随内容区隐藏，不另做处理。
- **载荷层级**（同 AI-19）：
  - 适配器载荷的顶层键严格为 `mode`、`prompt`、`instruction`、`context`。
  - `context` 的顶层键严格为协议键 `scope`（恒为 `"tradeQuoteList"`）、`teaching`、`language`，加下表的业务白名单。
- **上下文**：业务白名单部分的键集合**严格等于**下表；`groups` 每个元素的键集合也严格等于所列。

  | 键 | 内容 |
  | --- | --- |
  | `businessDay` | 判定状态所用的营业日（`YYYY-MM-DD`），与列表端点同一规则 |
  | `quoteCount` | 报价总张数（所有分组之和） |
  | `groups` | 按币种分组，排序：记账本位币在前，其余按币种代码升序。币种上限见下，因此至多 10 组。每组键见下 |

  每组 `groups[i]` 的键：

  | 键 | 内容 |
  | --- | --- |
  | `currency` | 币种 |
  | `quoteCount` | 张数 |
  | `aiFilledCount` | 其中由 AI 起草的张数（与列表的 `aiFilled` 同一片段） |
  | `lineCount` | 报价行数之和 |
  | `net`、`tax`、`gross` | 净额、税额、价税合计之和，即列表对应列之和 |
  | `openCount`、`expiredCount`、`convertedCount` | 按状态的张数，三者之和等于 `quoteCount` |
  | `openGross`、`expiredGross`、`convertedGross` | 三种状态各自的价税合计之和，三者之和等于 `gross` |

  - 金额是该币种位数的十进制字符串，按币种分组，**不跨币种相加**。张数、行数为整数。
  - 没有方向：报价只有销售方向，分组不带 `side`。
  - 不发送“即将过期”“剩余天数”或报价日期分布：本项只按既有三种状态聚合（S48 D1024 的范围）；详情 ✦（AI-17）已覆盖单张报价的剩余天数。
- **状态在 SQL 内推导，规则与领域函数一致**：
  - 聚合语句以营业日为参数，按 `CASE WHEN c.order_id IS NOT NULL THEN 'converted' WHEN ? > q.valid_until THEN 'expired' ELSE 'open' END` 得每张报价的状态。比较是 `YYYY-MM-DD` 字符串比较，与 `quoteStatus` 的 `day > quote.validUntil` 同一规则。
  - 验收 2 在固定时钟下逐张核对：同一营业日下，列表端点翻页得到的每张状态，与聚合按状态计数一致；有效期最后一天为 `open`，次日为 `expired`；已转换而有效期已过的仍为 `converted`。
- **单张组与单张桶（允许，如实披露，同 AI-19）**：聚合值不做抑制、不取整、不拒绝。某组或某状态只有一张报价时，对应金额就是这张报价的金额。面板披露写明“组内只有一张时，合计就是该张报价的金额”，验收 5 对单张组正向断言精确金额，并断言没有任何标识。
- **聚合语句**（新文件 `infra/src/storage/trade-quote-list-summary.ts`，函数 `tradeQuoteListSummaryStatement(company, businessDay)`）：
  - **一条** SQL：内层为每张报价一行（报价号与订单号仅在内层使用，不出语句），外层 `GROUP BY currency`：

    ```sql
    SELECT currency, count(*), sum(ai_filled), sum(line_count), sum(net_minor), sum(tax_minor), sum(gross_minor),
           sum(status='open'), sum(status='expired'), sum(status='converted'),
           sum(CASE WHEN status='open' THEN gross_minor ELSE 0 END), …
    FROM (<与列表同源的每报价查询，不带游标、ORDER BY 与 LIMIT，另加上面的状态 CASE>) GROUP BY currency
    ```
  - 内层与列表**同源**：从 `trade-quotes.ts` 的 `quotePageSql` 抽出共用的 FROM / SELECT / GROUP BY 片段，列表与聚合都使用它；列表另加游标、`ORDER BY` 与 `LIMIT`，聚合另加状态列。**列表语句文本逐字不变**（新增一条测试断言抽出后拼成的列表语句与改动前的常量逐字相等）。
  - 仓储方法 `tradeQuoteListSummary(company, businessDay)` 只执行这一条语句。金额沿用 AI-18 / AI-19 的 bigint 路径（`exactMinor`，不经 `number`）。
- **币种上限**（同 AI-19 的 10 种）：
  - 结果中**不同币种**（**含本位币**）至多 10 种。本位币**不保留名额**：10 种可以全是外币，所以外币点查至多 10 次。
  - `rows` 为币种数，`maxRows` 为 10，走登记处既有的行数上限路径，不截断、不另写。
  - 超限判断在聚合语句之后、**任何币种点查之前**。
- **读取次数**（scope 内，固定，与报价张数和行数无关）：
  - 时钟恰 1 次（营业日；同一值既作语句参数，也写进 `businessDay`）；公司点查恰 1 次，用于本位币与位数；聚合语句恰 1 次；币种点查恰为外币种数 k 次（沿用 `currencyScales`），0 ≤ k ≤ 10；超限时 0 次。
  - 计数分两层，同 AI-19：**仓储调用**只计范围读取函数内对当次 `repo` 的调用；**SQL 语句**在 SQLite 连接层计数，断言 `tradeQuoteListSummary` 一次调用恰好执行 **1 条** SQL，且整次解读在连接上执行的语句总数只随 k 变，不随报价张数或行数变。
- **读取路径**：范围在 `readInterpretContext` 交给它的当次 `repo` 上读取，不调用自行 `store.read` 的服务方法；时钟用登记处注入的时钟（同 AI-17、AI-18）。
- **不发送**：
  - 报价号 `quoteId`、转换后的订单号 `orderId`、`cursor`、`commandHash`、`recordedAt`；
  - 报价日期、有效期至（只发营业日本身）；
  - 客户代码与名称；产品、税码、行明细；
  - 逐张的金额列表（单张组、单张桶的聚合值按上面的规则如实发送）。
- **演示回答**（`infra/src/demo-ai-trade-quote-list.ts`）：
  - 先说张数与各币种价税合计，再说三种状态：有效、已过期、已转订单的张数与金额；有效报价的价税合计是“还可能成交”的部分。
  - 有多个币种时逐币种说明，不相加。
  - `quoteCount` 为 0 时写“目前没有报价”。
  - 写明状态按营业日 `businessDay` 判定。
  - 教学模式开启时说明：“报价不记账，转成订单后也不记账，开票后才形成应收”“有效期最后一天仍有效，过期后不能再转订单”“转换率 = 已转订单张数 / 报价张数，是销售漏斗的一环”。转换率只在演示文字中由整数张数说明，不作为上下文字段。
  - 中英各一。
- **史诗**：实现 PR 在 [AI 史诗](AI-NATIVE-epic.md) §1 加报价列表行，§2.1 加 `tradeQuoteList` 白名单行，§4、§5 加 AI-20；`docs/user/ai.md` 新增一行并写合并时的范围总数（旧行保留其版本口径；AI-19 后为 34，FAMA-28、FAMA-29 各加 1，按实际合并顺序计数，并附 `contracts/ai-interpret.ts` 的枚举 grep）。

## 冲突域

- **core**：
  - 新 `application/ai-interpret-scopes/trade-quote-list.ts`；
  - `MasterDataRepository`（或 AI-19 追加 `tradeOrderListSummary` 的同一接口）追加 `tradeQuoteListSummary`（只追加）；
  - 解读登记、范围枚举、`ai-interpret-instructions.ts`、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `tradeQuoteList`）、OpenAPI（只追加）；必要时边界数据模块只追加。
  - 不改 `domain/trade-quotes.ts` 的 `quoteStatus`；SQL 与它同一规则由验收 2 核对。
- **infra**：
  - `storage/trade-quotes.ts`：抽出共用片段，列表语句文本不变；新 `storage/trade-quote-list-summary.ts`；仓储实现只追加；
  - 新演示模板 `demo-ai-trade-quote-list.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；
  - 新 `infra/test/http/ai-interpret-trade-quote-list.test.ts`；新真实 Chrome 慢测 `infra/test/http/trade-quote-list-interpret-gui.slow.test.ts`；
  - 新 Bench `infra/bench/ai-interpret-trade-quote-list.ts` 与夹具 `infra/bench/trade-quote-list-fixture.ts`；`infra/bench/ai-origin-seed.ts` 的 `sources` 只追加 `tradeQuote: { table: "trade_quotes", id: "quote_id" }`（既有两种的行为不变）。
- **web**：
  - `trade-quotes/quote-list.tsx`：内容区首行加按钮；
  - 新 `trade-quotes/quote-list-interpret-button.tsx`（懒加载）；
  - 解读文案只追加。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- **不碰**：
  - FAMA-28 / FAMA-29：教材契约、`web/src/app/` 数据模块、走查慢测、`web/src/income-tax/`、`web/src/management/`、`deferredTax` / `jobCosting` 范围；
  - `web/src/trade-orders/`、`web/src/trade-invoices/`、AI-17 的 `quote-interpret-button.tsx` 与 `tradeQuote` 范围、`tradeOrderList` / `tradeInvoiceList` 范围与其存储文件（只 import `exactMinor`、`currencyScales` 等既有导出，不改它们）；
  - `FastTab` 与其他共用组件、`ai-interpret.css` 与面板组件；
  - 迁移。
- **与 FAMA-28 / FAMA-29 共同的只追加文件**：见 S48 D1027。后合并者 rebase 后只解决追加行冲突；有冲突解决的 rebase 不走 D1010 ③ 简化复审。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 聚合常数：测试内建报价夹具（固定时钟），至少覆盖两种币种（本位币与一种外币）、三种状态，且有一组内 AI 起草与非 AI 起草的报价混合（断言该组 0 < `aiFilledCount` < `quoteCount`）。`groups` 逐组、逐键等于测试写出的常数，排序符合设计；每组三种状态计数之和等于 `quoteCount`、三种状态金额之和等于 `gross`；各组 `quoteCount`、`lineCount`、`net`、`tax`、`gross` 分别等于同一时钟下把列表端点翻到最后一页后按币种统计的结果。同一测试文件内另加一例，使某组价税合计超过 2^53 分（9,007,199,254,740,992，可直接写库构造），断言 `gross` 与各状态金额的字符串逐位等于测试用 `BigInt` 算出的值 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-trade-quote-list.test.ts` |
| 2 | 状态与营业日：固定时钟营业日 D 下，夹具含有效期至 D（`open`）、D − 1（`expired`）、D + 1（`open`）各一张未转换报价，以及有效期至 D − 1 但已转换的一张（`converted`）；聚合按状态的张数与金额等于测试常数，且等于同一时钟下列表端点翻页得到的逐张 `status` 的统计；`businessDay` 等于 D。把时钟拨到 D + 1 再解读一次，有效期至 D 的那张移入 `expired`，其余不变 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 时钟：注入计数时钟，解读一次后时钟调用次数恰为 1 | HTTP 测试 | Linux CI | 同 1 |
| 4 | 查询（两层计数，口径见设计“读取次数”）：① 仓储调用逐类精确——公司 1、`tradeQuoteListSummary` 1、币种点查 = 外币数 k；② 连接层语句计数——`tradeQuoteListSummary` 一次调用恰执行 1 条 SQL，且整次解读的语句总数在同一 k 下与报价张数、行数无关。用例至少含：只有本位币（k = 0）；一种外币（k = 1）；10 种外币且无本位币（k = 10）；同一币种组合下 1 张 1 行与 50 张 20 行的两层次数都相同；`EXPLAIN QUERY PLAN` 中 `trade_quotes` 按主键限定公司（`SEARCH … USING PRIMARY KEY (company_id=?)`），`trade_quote_conversions` 与 `trade_quote_lines` 按主键查找，两者都不出现 `SCAN`；列表语句与改动前常量逐字相等，列表端点的既有测试不改、全部通过 | HTTP 测试 + 单元测试 + 既有测试 | Linux CI | 同 1 |
| 5 | 隐私：① 严格键：适配器载荷顶层键集合**等于** `mode`、`prompt`、`instruction`、`context`；`context` 顶层键集合**等于**协议键与业务白名单之并，`scope` 为 `"tradeQuoteList"`；每个 `groups` 元素的键集合**等于**设计白名单（深度比较）。② 禁发值：夹具给客户代码与长名称、产品代码用独特标记；`quoteId`、转换后的 `orderId`、`commandHash`、`recordedAt` 先从列表或详情端点取回原值，报价日期与有效期至各取一个独特日期（不等于营业日）。断言适配器收到的完整载荷文本不含其中任何一个。③ 单张组：某币种只有一张报价时，该组 `gross` 及其所在状态的金额**等于**这张报价的价税合计（正向断言），载荷仍不含其任何标识 | HTTP 测试 | Linux CI | 同 1 |
| 6 | 错误：带 `cursor`、`limit`、`party`、`status` 或其他多余字段，均为 400；币种上限：恰 10 种币种通过，测两例（本位币 + 9 种外币；10 种外币、无本位币，币种点查 10 次）；11 种走既有行数上限路径，且币种点查次数为 0 | HTTP 测试 | Linux CI | 同 1 |
| 7 | 演示回答：样例写出张数、各币种价税合计与三种状态的张数与金额，并写出营业日；多币种逐币种说明、不出现跨币种的总和；`quoteCount` 0 时写“目前没有报价”。中英各一；教学模式关闭时无“会计原理”。D990 长度表含 `tradeQuoteList` 的样例、空结果与最坏上下文（10 种币种 10 组、金额取上限、三种状态全非零）× 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 8 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 1 |
| 9 | 界面：✦ 按钮在报价列表 FastTab 内容区首行、表格之上，不在 FastTab 标题按钮内（断言按钮不是另一个按钮的后代）；请求体恰为 `{ kind: "tradeQuoteList" }`（加上协议字段），点“加载更多”前后请求相同；列表为空时按钮可用；只用键盘可打开与关闭面板，关闭后焦点回到按钮；中英、红绿；缺键测试；“本次发送给 AI 的数据”一行对白名单每个类别各有一处断言（中英；见“可读性”），且含“按全部报价统计，不只是已加载的页；不含报价号、订单号与客户；组内只有一张时，合计就是该张报价的金额”一句 | 组件测试 | Linux CI | 新增 `web/test/trade-quote-list-interpret.test.tsx` |
| 10 | E2E：新真实 Chrome 慢测。测试内建至少一张有效、一张已转订单的报价，只用键盘在报价列表 ✦ 解读；面板引用页面上可核对的张数与价税合计（D1010 ④），并满足 PANEL-01 统一判据；390 px 下列表与面板无横溢；用例 ≤ 90 s；文件 ≤ 250 行 | 慢测 | Linux CI | 新增 `trade-quote-list-interpret-gui.slow.test.ts` |
| 11 | 性能（门槛先定，见“性能考虑”）：10,000 张报价，上下文构造 Bench p95 ≤ 1,000 ms；Bench 输出查询计划并按验收 4 的口径断言三表按主键访问 | Bench | Linux CI | Bench |
| 12 | 打包：**每个**合并候选 head（含每次 rebase 后）都跑 bundle-measure，同时核两项：① 本项单项按该 head 的实际 base → head 满足 D454 四条（首屏）与下表；② 该 head 的首屏绝对值 ≤ S48 当时的上限（#770 任务书合并前为 D1027 的 153,954 B；#770 任务书合并起为 D1031 的 154,114 B，不等本项实现 PR 合并）。任一不满足即停下报 TL，不合并 | bundle-measure | Linux CI | PR |
| 13 | 独立 QA（D989、D1010 ②）：在合并候选 head 上复跑验收 9、10 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- **应用层**：读取次数固定（见设计“读取次数”），与报价张数、行数无关；不逐张调用，不读行明细。
- **底层 SQL**：一条语句，内层与列表同源（同一 FROM 与主键访问），外层 `GROUP BY currency` 至多 10 组。聚合要扫描公司的全部报价及其行，所以 Bench 用全部报价定门槛。
- **Bench 门槛**（本文先定，验收 11）：
  - 新 `infra/bench/ai-interpret-trade-quote-list.ts`，经生产 worker 分派（`aiContext.interpret`），4 次预热、24 次采样，p95 ≤ 1,000 ms，不调用模型。
  - 夹具 `infra/bench/trade-quote-list-fixture.ts`，写法同 `trade-order-list-fixture.ts`：迁移、初始化 2026 年后，在关闭外键的种子连接上直接写 `trade_quotes`、`trade_quote_lines`、`trade_quote_conversions` 三表（列表读路径不需要客户、产品与税码，也不需要订单行）。规则（报价序号 n = 1..10,000，报价号 `QT-` 加 6 位补零的 n，与 n 同序）：
    - 客户 `P{1 + n % 50}`（两位补零）；币种全为本位币 CNY；含税标志 0，舍入 `line`；
    - 行数 `1 + (n × 7919) % 20`，每行净额 10,000、税额 1,300、价税合计 11,300（分）；
    - 状态类 `n % 3`：
      - = 0：已转换，写一条转换记录，订单号 `SO-` 加 6 位补零的 n；报价日期 2026-01-01 + ((n − 1) % 334) 天，有效期至 2099-12-31；
      - = 1：有效，报价日期同上，有效期至 2099-12-31；
      - = 2：已过期，报价日期 2025-12-01，有效期至 2025-12-31；
    - AI 起草：`labelHalf(db, "tradeQuote")`（按报价号排序标偶数位，报价号定宽、与 n 同序，所以恰好标全部偶数 n）。
  - **状态与运行日期无关**：生产 worker 读系统时钟（不能注入）。按上面的规则，营业日在 2026-01-01..2099-12-31 内时每张报价的状态都不随日期变化。Bench 在每次采样时断言上下文的 `businessDay` 落在这一区间内，并断言结果等于下列常数；区间外即失败，不另算常数。
  - 计时前先断言结果等于 Bench 内按上述规则独立算出的常数（金额为元）：

    | 组 | 张数 | AI 起草 | 行数 | 净额 / 税额 / 价税合计 | 有效 张数 / 价税合计 | 已过期 | 已转订单 |
    | --- | --- | --- | --- | --- | --- | --- | --- |
    | CNY | 10,000 | 5,000 | 105,000 | 10,500,000.00 / 1,365,000.00 / 11,865,000.00 | 3,334 / 3,955,791.00 | 3,333 / 3,954,209.00 | 3,333 / 3,955,000.00 |

    （核对：三种状态张数之和 10,000，价税合计之和 3,955,791.00 + 3,954,209.00 + 3,955,000.00 = 11,865,000.00；行数分别为 35,007、34,993、35,000。）
  - 计时前另断言**覆盖**：三种状态的张数都 > 0；`aiFilledCount` 为 5,000（AI 起草标记的查找按一半报价计时）。同一组内 AI 起草与非 AI 起草混合、多币种与边界日期由验收 1、2 的 HTTP 夹具覆盖，不在 Bench 内验证。
  - 门槛取 1,000 ms，与 AI-18、AI-19 列表解读相同。不另设语句条数硬预算，语句条数由验收 4 约束。
  - 若实测超过门槛，或需要新索引才能达到，停下报 PO 与 TL，不加迁移、不放宽。
- **上下文大小**：至多 10 组 × 13 个键，与报价张数无关。

## 预期 bundle 增长

本项首屏只能满足 D454（视同 ±0），不另分额度。S48 首屏绝对上限：#770（本任务书与 FAMA-29 任务书）合并前为 153,954 B（D1027），自 #770 合并起为 154,114 B（D1031 = 153,954 + 本项 D454 余量 10 + FAMA-29 的 150），不等本项或 FAMA-29 的实现 PR 合并。本项与 FAMA-28、FAMA-29 按任意顺序合并都不超过上限。

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项须满足 D454 四条（视同 ±0；第 ④ 条允许屏蔽哈希后 gzip-9 差 ≤ ±10 B）；每个合并候选 head 的首屏绝对值 ≤ 验收 12 所列上限 |
| 报价路由（`src/trade-quotes/quote-list.tsx` 所在 chunk） | ≤ +512 B（按钮懒加载，只加入口） |
| 新按钮块 `src/trade-quotes/quote-list-interpret-button.tsx` | 单列；route ≤ +1,000 B、chunk ≤ +400 B（同 AI-19 新按钮块的口径） |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板：本 PR 单项（实际 base → head）≤ +400 B，只追加文案，不是累计额度；`_interpret-button.js` ±0 |
| 其余路由 | ±0；若因共享块出现非零（如 D1015、D1023 那样的静态共享 chunk），按 D1000 先例停下报 TL，不自行放宽 |

## 可读性

- 状态推导、聚合语句、分组排序与格式化、上下文读取各为具名函数，每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；`quote-list.tsx` 与 `trade-quotes.ts` 改后各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。
- 面板说明用学员能懂的词，覆盖白名单每个类别：“本次发送给 AI 的数据：营业日；按币种分组的张数、由 AI 起草的张数、行数、净额 / 税额 / 价税合计，以及有效、已过期、已转订单的张数与价税合计。按全部报价统计，不只是已加载的页；不含报价号、订单号与客户；组内只有一张时，合计就是该张报价的金额。”英文同构。
- 演示回答先结论后细节：“截至营业日 2026-…，共 12 张报价，价税合计 …；其中有效 5 张 …，已过期 …，已转订单 …”。

## R3 与迁移

**R3**：需要（界面）。证据：
- 中、英各一张解读面板；
- 红绿主题各一张；
- 390 px 一张；
- 教学模式关闭一张；
- 空列表时的按钮与回答一张；
- FastTab 内容区首行按钮位置一张。

**迁移**：不加。

## 不在范围

- 报价列表的筛选（按客户、状态、日期）：列表目前没有筛选，另议；加筛选后本范围再按 AI-19 的写法扩展。
- 即将过期（如 7 天内）的计数、剩余天数分布、按客户排名、列出单张报价。
- 转换率等派生比率作为上下文字段（演示文字可由张数说明）。
- 改 FastTab 让标题区可放操作按钮（会动首屏与全部 FastTab，另议）。
- 给 AI 写回任何数据，或代为转订单。

## 设计自查

- 只读，零写入；上下文键严格等于白名单，“不发送”清单逐项以独特标记可测；面板披露覆盖每个类别，并说明按全部报价统计。
- 状态规则与列表同一（SQL 内 `?` > `valid_until` 与 `quoteStatus` 同一比较），逐张可与列表翻页结果核对；营业日只读一次，同一值既用于判定也写进上下文。
- 一条聚合语句，读取次数固定；上下文大小有上限，与数据量无关；Bench 门槛先定，夹具状态与运行日期无关（营业日在 2026–2099 内）。
- 冲突域不碰 FAMA-28 / FAMA-29 的教材与导航文件、其他单据的 ✦ 文件；共用文件只追加。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1032 | AI-20 报价列表 ✦ 解读设计：范围 `{ kind: "tradeQuoteList" }` 不带任何筛选或分页键（列表本身无筛选），按钮放报价列表 FastTab 内容区首行、懒加载；上下文业务白名单严格为 `businessDay`、`quoteCount`、`groups`（按币种，本位币在前，每组 13 键：张数、AI 起草张数、行数、净额 / 税额 / 价税合计、有效 / 已过期 / 已转订单的张数与价税合计），不发报价号、订单号、客户、报价日期与有效期至；状态在一条聚合 SQL 内按营业日参数推导，与 `quoteStatus` 同一字符串比较，范围恰读一次时钟，同一营业日写进上下文；内层与列表同源且列表语句逐字不变；币种上限 10 含本位币、不保留名额；读取次数分仓储调用与连接层语句两层计数；单张组如实发送并在面板披露；聚合覆盖全部报价而非已加载的页；Bench 10,000 张报价 p95 ≤ 1,000 ms，夹具状态与运行日期无关；首屏按 D454 视同 ±0；需要独立 QA | 设计 | 本文；S48 D1024、D1027；AI-19 D1026、AI-18 D1021、AI-17 D1012 先例 |
