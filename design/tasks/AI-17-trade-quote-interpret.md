# AI-17 解读扩展：销售报价（S47 候选，可提前派发）

- Sprint：[S47](S47.md) 第 ⓪ 项（D1011）。设计见 D1012，与 S46 在途项并行的规则见 D1013。
- 基线：main `490547c`（S46 的 #744、#745 已合并；FAMA-26、AI-16 实现中）。首屏基线**不在本文假定**：PR 第一次 bundle-measure 在本 PR 实际 base 上实测，记入 PR（D1013）。
- 依赖：AI-04（已合并）、CHECK-BOUND-01（已合并，`490547c`；若需追加边界映射，只在其数据模块追加）。不依赖 AI-16、FAMA-26。不加迁移；发现需要迁移或索引，停下报 PO 与 TL（D685）。

## 来由

S45 评审的已知缺口：报价、订单、发票列表仍无 ✦（D987）；S46 由 AI-16 补订单，报价与发票列表列为 S47 候选（D1005）。报价是 FA-2 商品流通企业销售链的第一张单据，学员最常问的是“这张报价还有效吗、转成订单了没有、为什么报价不记账”。单张报价 ≤ 100 行，上下文可完全由服务端按 id 读取；报价页与 AI-16 的订单页、FAMA-26 的教材文件不相交，可以马上与 S46 在途两项并行。

## 现状（main `490547c`）

- 报价详情：`web/src/trade-quotes/quote-view.tsx`（167 行）。顶部 `tquo-view-head` 一行依次是状态徽标、“由 AI 起草”徽标（AI-10）与关闭按钮；下面是 `OrderKpis`、`QuoteFacts`、`QuoteLines`、`QuoteConvert`。只在 `quote-workspace.tsx` 一处使用（保存后与从列表打开都走这里）。
- 契约 `core/src/contracts/trade-quotes.ts`：`tradeQuoteSchema`（`quoteId`、`party`、`currency`、`quoteDate`、`validUntil`、`priceIncludesTax`、`rounding`、`recordedAt`、`orderId`、`status`、`commandHash`、`lines`、`aiFilled`）；行沿用 `tradeOrderSchema.shape.lines`（≤ 100 行，含 `lineNo`、`net`、`tax`、`gross`）。报价只有销售方向（AR），没有 `side` 字段。
- 状态规则（`core/src/domain/trade-quotes.ts` 的 `quoteStatus`）：已转订单 → `converted`；否则营业日（服务器时钟的 UTC 日期，`businessDay`，D659）晚于 `validUntil` → `expired`；否则 `open`。读端点 `GET /api/v1/trade/quotes/:quoteId`（`infra/src/http/trade-document-quotes.ts`）由 `TradeQuoteService` 读取并加上状态；营业日另有 `GET /api/v1/trade/business-day`，报价表单的默认日期用它。
- 同类先例：AI-06 `tradeItem`、AI-15 `inventoryItem`（D995，白名单、截断与 `omitted*` 计数、懒加载按钮 `inventory-interpret-button.tsx`）、AI-16 `tradeOrder`（D1008，在途）。

## 设计（D1012）

- **范围**：`{ kind: "tradeQuote", quoteId }`，`quoteId` 用 `companyCodeSchema`。服务端按公司读取；未知报价或他公司的报价 404（与读端点一致）；其他不合规输入 400。
- **入口**：报价详情顶部 `tquo-view-head` 一行，放在关闭按钮之前（沿用共用解读按钮与面板，按钮懒加载，新文件 `web/src/trade-quotes/quote-interpret-button.tsx`，同 AI-15）；名称“✦ AI 解读这张报价” / “✦ Interpret this quote”。面板“本次发送给 AI 的数据”一行逐项列出下面白名单的全部类别（文案见“可读性”）。
- **载荷层级**（与既有范围相同，见 `ai-interpret.ts` 的 `AiInterpretService.interpret` 与 `ai-interpret-scopes/inventory-item.ts`）：适配器收到的载荷顶层键严格为 `mode`、`prompt`、`instruction`、`context`；`context` 的顶层键严格为**协议键** `scope`（恒为 `"tradeQuote"`）、`teaching`、`language` 加上下表的**业务白名单**，不多不少。协议键来自请求，不是报价数据；面板只披露业务白名单。
- **上下文**（服务端读取；应用层两次仓储读取，见“性能考虑”）：`context` 中业务白名单部分的键集合**严格等于**下表，`totals` 的键集合严格为 `net`、`tax`、`gross`，`lines` 每个元素的键集合严格等于所列行键，不多不少：

  | 键 | 内容 |
  | --- | --- |
  | `currency` | 报价币种 |
  | `quoteDate` | 报价日期 |
  | `validUntil` | 有效期至 |
  | `businessDay` | 判断状态所用的营业日（同一次解读内只取一次时钟，`status`/`daysToExpiry` 共用；与独立读端点仅在固定时钟下等价） |
  | `status` | `open` / `expired` / `converted`，由既有 `quoteStatus` 得出，与报价页状态徽标同一规则 |
  | `daysToExpiry` | `status` 为 `open` 时为 `validUntil − businessDay` 的天数（≥ 0；当天到期为 0）；其他状态为 `null` |
  | `priceIncludesTax` | 单价是否含税 |
  | `rounding` | 舍入方式（契约既有值） |
  | `aiFilled` | 报价是否由 AI 起草（AI-10） |
  | `totals` | `{ net, tax, gross }`：各行合计（报价币种的金额字符串），与页面 `OrderKpis` 同一读数 |
  | `lineCount` | 报价行总数 |
  | `lines` | 按 `lineNo` 升序至多 10 行：`{ lineNo, quantity, unitPrice, discountPercent, net, tax, gross }` |
  | `omittedLines` | 超出 10 行而未列出的行数 |

  - `status` 只调用既有 `quoteStatus`，营业日只调用既有 `businessDay(now)`，不另写规则；`daysToExpiry` 是本项唯一的新计算，写成一个具名纯函数，有单元测试（含跨月、跨年、闰日）。
- **读取路径**：既有解读由 `AiContextService.interpret` 在 `store.read` 内把当次 `repo` 交给范围（`readInterpretContext` → `ScopeEntry.read(repo, input)`），范围不能再调用自行 `store.read` 的 `TradeQuoteService.quote`。做法：把 `TradeQuoteService.quote` 的读取体提为 `application/trade-quotes.ts` 中一个导出的只读函数（如 `readLabelledQuote(repo, company, quoteId, day)`：`repo.tradeQuote` → 无则 `NOT_FOUND` → `quoteStatus(quote, day)` → 既有 `withAiOrigin` 读 `repo.aiOrigin` 得到真实 `aiFilled`）；`TradeQuoteService.quote` 改为以 `this.businessDay()` 调用它，行为不变；范围以同一函数和当次营业日调用。不另写第二份读取或状态规则。
- **时钟**：`AiContextService` 构造参数追加可选时钟 `{ now(): string }`（默认真实时钟；`infra/src/workers/services.ts` 传 `journalTools`，与 `TradeQuoteService` 同源）；`interpret` 把它作为第三个参数传给 `readInterpretContext` 与 `ScopeEntry.read`（可选参数，既有范围忽略，签名以外不改）。`tradeQuote` 范围**在一次解读请求内只调用一次** `now()`，由它得出 `businessDay`，`status` 与 `daysToExpiry` 都用这个值；与读端点同一规则（`businessDay(now)` + `quoteStatus`），但不要求与另一次独立请求取到同一天。`aiHttpFixture` 追加可选时钟参数，同时用于其 `AiContextService` 与 `TradeQuoteService`，供验收 1、2 固定或计数。
- **不发送**：`quoteId`、客户 `party`（代码与名称）、产品代码与名称、`taxCode`、`lineId`、`commandHash`、`recordedAt`、转成的订单号 `orderId`。验收以独特标记逐项断言适配器所收完整载荷不含这些值，并严格核对上下文键（验收 4）。
- **演示回答**（`infra/src/demo-ai-trade-quote.ts`）：说明含税合计与状态——`open` 写“有效期至 X，还有 N 天”（N = 0 写“今天到期”），`expired` 写“已于 X 过期，不能再转订单，可另开新报价”，`converted` 写“已转成销售订单”；按行给出前几行金额；`omittedLines > 0` 时说明另有 N 行见页面表格。教学模式开启时说明“报价不过账、不占库存，转成订单也不过账，开票时才确认应收与收入”“含税价与不含税价”。中英各一。
- **史诗**：实现 PR 在 [AI 史诗](AI-NATIVE-epic.md) §1 加报价详情行，§2.1 加 `tradeQuote` 白名单行，§4、§5 加 AI-17。

## 冲突域

- core：新 `application/ai-interpret-scopes/trade-quote.ts`；`daysToExpiry` 纯函数（放在 `domain/trade-quotes.ts` 的 `quoteStatus` 旁）；`application/trade-quotes.ts` 提出导出的只读函数、`quote` 改为调用它；**共用文件的非追加改动**（见下）；解读登记、范围枚举、`ai-interpret-instructions.ts`、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `tradeQuote`）、OpenAPI（只追加）；必要时 CHECK-BOUND-01 的边界数据模块只追加。
- infra：新演示模板 `demo-ai-trade-quote.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；新 `infra/test/http/ai-interpret-trade-quote.test.ts`；新真实 Chrome 慢测 `infra/test/http/trade-quote-interpret-gui.slow.test.ts`；Bench 追加一项 `infra/bench/ai-interpret-trade-quote.ts`。
- web：`trade-quotes/quote-view.tsx`（顶部一行加按钮）；新 `trade-quotes/quote-interpret-button.tsx`（懒加载）；解读文案（新 `ai-interpret/interpret-labels-trade-quote.ts` 或在中英文案文件只追加）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- **共用文件的非追加改动**（本项唯一修改者，改动限于所列位置）：`application/ai-assistant.ts`（`AiContextService` 构造参数加可选时钟、`interpret` 传参）；`ai-interpret-scopes/registry.ts` 的 `ScopeEntry.read` 加可选第三参数；`ai-interpret-scopes/index.ts` 的 `readInterpretContext` 传参；`infra/src/workers/services.ts` 的 `new AiContextService(store)` 一行；`infra/test/support/ai-http.ts` 的 `aiHttpFixture` 加可选时钟参数。AI-16、FAMA-26 的任务书不改这些位置；若 rebase 时这些位置出现冲突，不适用 D1010 ③ 简化复审。
- 不碰：`web/src/trade-orders/`（AI-16）、`core` 的 `tradeOrder` 范围与订单读取、`contracts/trade-documents.ts`（含 AI-16 的 `remaining` 共享函数）；报价录入、保存、转订单流程与报价列表；`ai-interpret.css` 与面板组件；`investmentCenter`、教材契约、`web/src/app/` 数据模块、走查慢测（FAMA-26）；迁移。
- **不相交仅指专属文件**（报价页、新范围、新演示模板、新测试与 Bench）。与 AI-16、FAMA-26 共同的只追加文件：范围枚举、解读登记、`ai-interpret-instructions.ts`、两份 AI 契约、OpenAPI、演示分派、长度表、解读文案、`test-shard-weights.json`、边界数据模块。三者中后合并者 rebase 后只解决追加行冲突（D1013）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 有效报价（固定时钟 `2026-03-10T12:00:00.000Z`，fixture 两个服务同一时钟）：测试内建两行报价（`validUntil` `2026-04-09`）；上下文 `status` `open`、`businessDay` `2026-03-10` 且等于同一时钟下 `/api/v1/trade/business-day` 的值、`status` 等于同一时钟下报价读端点的 `status`、`daysToExpiry` 30、`lineCount` 2、`omittedLines` 0；`totals` 等于报价读端点各行 `net`、`tax`、`gross` 之和；每行金额与读端点逐值相等（测试写出常数） | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-trade-quote.test.ts` |
| 2 | 状态（固定时钟同 1）：`validUntil` 早于营业日的报价 `expired`、`daysToExpiry` `null`；有效报价转订单后 `converted`、`daysToExpiry` `null`；`validUntil` 等于营业日时 `open`、`daysToExpiry` 0；每种情形的 `status` 与同一时钟下报价读端点相等。**单次取值（计数时钟）**：报价 `validUntil` 为 D；`AiContextService` 的时钟第一次返回 `D T23:59:59.999Z`、之后每次返回 D+1 的时刻并计数；解读一次后断言该时钟恰被调用 1 次，上下文为 `open`、`businessDay` D、`daysToExpiry` 0 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 截断：12 行报价列出 `lineNo` 1–10、`omittedLines` 2、`lineCount` 12，`totals` 仍为 12 行合计 | HTTP 测试 | Linux CI | 同 1 |
| 4 | 隐私：① 严格键：适配器所收载荷顶层键集合**等于** `mode`、`prompt`、`instruction`、`context`；`context` 顶层键集合**等于**协议键 `scope`、`teaching`、`language` 与业务白名单之并，且 `scope` 为 `"tradeQuote"`；`totals` 的键集合（只允许 `net`、`tax`、`gross`）与 `lines` 每个元素的键集合分别**等于**设计白名单（深度比较，不是“包含”）；② 禁发值：夹具给每个可设定的禁发值用独特标记（报价号、客户代码与长名称、产品代码与名称、非默认税码、转成的订单号），生成的值（`lineId`、`commandHash`、`recordedAt`）测试先从报价读端点的 DTO 或存储取回原值；断言适配器实际收到的完整载荷文本不含其中任何一个（转订单后的报价也测一次） | HTTP 测试 | Linux CI | 同 1 |
| 5 | 错误：未知报价与他公司报价 404；`quoteId` 不合规、多余字段 400 | HTTP 测试 | Linux CI | 同 1 |
| 6 | `daysToExpiry` 纯函数：同日 0、跨月、跨年、闰日（`2028-02-28` → `2028-03-01` 为 2）；`status` 只来自既有 `quoteStatus`、报价读取只有 `readLabelledQuote` 一处（PR 列出调用点）；既有报价与解读测试不改断言、全部通过 | 单元测试 + 既有测试 | Linux CI | 新增 |
| 7 | 演示回答按三种状态各说出状态与对应句子（`open` 引用 `validUntil` 与天数，`expired` 说明不能再转订单，`converted` 说明已转订单），中英各一；教学模式关闭时无“会计原理”；D990 长度表含 `tradeQuote` 的样例与最坏上下文（10 行且 `omittedLines` 90、数量与金额取契约上限、含税、`aiFilled` 真）× 三种状态 × 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 8 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 1 |
| 9 | 界面：✦ 按钮在报价详情顶部一行、关闭按钮之前；保存后打开与从列表打开两种途径都出现；只用键盘可打开与关闭面板，关闭后焦点回到按钮；中英、红绿；缺键测试；“本次发送给 AI 的数据”一行对白名单每个类别各有一处断言（中英；见“可读性”），且含“不含报价号、客户、产品、税码与订单号”一句 | 组件测试 | Linux CI | 新增 `web/test/trade-quote-interpret.test.tsx` |
| 10 | E2E：新真实 Chrome 慢测，测试内建一张有效报价，只用键盘在报价页从列表打开该报价并 ✦ 解读，面板引用页面显示的“有效期至”日期与含税合计（D1010 ④）并满足 PANEL-01 统一判据；390 px 下报价详情与面板无横溢；用例 ≤ 90 s；文件 ≤ 250 行 | 慢测 | Linux CI | 新增 `trade-quote-interpret-gui.slow.test.ts` |
| 11 | 性能：100 行报价，上下文构造 Bench p95 ≤ 1,000 ms | Bench | Linux CI | Bench |
| 12 | 打包：**每个**合并候选 head（含每次 rebase 后）都跑 bundle-measure，同时核两项：① 本项单项按该 head 的实际 base → head 满足 D454 四条（首屏）与下表；② 该 head 的首屏绝对值 ≤ 153,699 B（S46 上限，D1013）。任一不满足即停下报 TL，不合并 | bundle-measure | Linux CI | PR |
| 13 | 独立 QA（D989、D1010 ②）：在合并候选 head 上复跑验收 9、10 与 R3，回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- **应用层**：两次仓储读取：按公司与报价号读报价（既有 `tradeQuote`，含行与转成的订单号），再读既有 `aiOrigin`；状态与营业日在内存计算；不新增仓储方法，不逐行调用，不读订单。
- **底层 SQL**（main `490547c` 现状，不是新预算）：沿用既有读报价语句，按公司与报价号限域、走既有主键；语句条数与行数无关；不做全公司范围扫描。
- **门槛**：上下文构造 Bench p95 ≤ 1,000 ms（100 行，验收 11）；不另设语句条数硬预算。上下文大小有上限（≤ 10 行 + 合计），与报价行数无关。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项须满足 D454 四条（视同 ±0；其第 ④ 条允许屏蔽哈希后 gzip-9 差 ≤ ±10 B，所以不是物理 ±0）；每个合并候选 head 的首屏绝对值 ≤ 153,699 B（D1013） |
| 报价路由 `src/TradeQuotes.tsx` | ≤ +512 B（按钮懒加载，只加入口） |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板：本 PR 单项（实际 base → head）≤ +400 B，只追加文案；不是 S46 三项的累计额度，AI-16、FAMA-26 各自按其任务书计单项；`_interpret-button.js` ±0；新按钮块单列 |
| 其余路由 | ±0；若因共享块出现非零，按 D1000 先例停下报 TL，不自行放宽 |

## 可读性

- 上下文读取、行摘要（含截断）、合计、`daysToExpiry` 各为具名函数，每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；`quote-view.tsx` 改后 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。
- 面板说明用学员能懂的词，覆盖白名单每个类别：“本次发送给 AI 的数据：币种、报价日期、有效期至、今天的营业日、报价状态（有效 / 已过期 / 已转订单）与剩余天数、单价是否含税、舍入方式、是否由 AI 起草、不含税 / 税额 / 含税合计、总行数；前 10 行的数量、单价、折扣与金额；未列出的行数。不含报价号、客户、产品、税码与订单号。”英文同构。
- 演示回答先结论后细节：“这张报价含税合计 …，有效期至 2026-08-31，还有 30 天；第 1 行 …”。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张解读面板（有效、已过期各一）；红绿主题各一张；390 px 一张；教学模式关闭一张。

**迁移**：不加。

## 不在范围

- 发票列表与订单列表的 ✦ 入口：后续候选（[S47](S47.md)）。
- 给 AI 写回任何数据、续期报价或代为转订单。
- 发送客户信息、库存可用量、转成订单的开票情况。

## 设计自查

- 只读，零写入；上下文键严格等于白名单，“不发送”清单逐项以独特标记可测；面板披露覆盖每个类别；未知与他公司 404。
- 状态与报价读取各只有一处，页面与 AI 看到的一致；唯一新计算 `daysToExpiry` 有边界单测；一次解读只取一次时钟，由计数时钟验收。
- 上下文大小有上限，与数据量无关；Bench 有明确门槛。
- 冲突域不含 AI-16 的订单文件与 FAMA-26 的教材文件；共用文件只追加。
