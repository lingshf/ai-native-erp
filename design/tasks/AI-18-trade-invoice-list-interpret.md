# AI-18 解读扩展：发票列表（S47 第 ③ 项）

- Sprint：[S47](S47.md) 第 ③ 项（D1011）。设计、查询与打包预算见 D1021。
- 基线：main `14d7d38`（AI-17 #754 已合并：`AiContextService` 可选时钟、`ScopeEntry.read` 第三参数、`aiHttpFixture` 可选时钟都已在 main；#756 FAMA-27 任务书已合并，只改文档）。首屏基线**不在本文假定**：PR 第一次 bundle-measure 在本 PR 的实际 base 上实测，记入 PR。
- 依赖：AI-17（已合并，复用其时钟接线与白名单写法）。不依赖 FAMA-27、SPLIT-INV-01。不加迁移；如发现需要迁移或新索引，停下报 PO 与 TL（D685）。

## 来由

S45 评审的已知缺口：报价、订单、发票列表仍没有 ✦（D987）。S46 由 AI-16 补了订单，S47 由 AI-17 补了报价，发票列表是单据类 ✦ 的最后一块（D1011）。

学员在发票列表上最常问的是：“这些发票一共多少、还欠多少、有多少已经逾期、逾期多久”。这几个问题只靠聚合就能回答，不需要逐张发票的单据号或往来单位。所以本项只向 AI 发送当前筛选下的聚合数，聚合在一条 SQL 语句内完成。

## 现状（main `3b586b5`）

- **发票列表**：`web/src/trade-invoices/invoice-list.tsx`（95 行）。
  - 卡片头 `<header><h3>{t("tinv.list")}</h3></header>`，下面依次是筛选栏 `invoice-list-filter.tsx`、表格 `invoice-list-table.tsx` 和“加载更多”。
  - 已应用的筛选写在地址栏（TINV-07）：`party`、`side`、`from`、`to`，由 `invoice-link.ts` 的 `linkFilter` 读出。输入框里尚未应用的值不算已应用的筛选。
- **列表读端点**：`GET /api/v1/trade/invoices`，查询契约是 `contracts/trade-documents.ts` 的 `tradeInvoiceListQuerySchema`（`company`、`limit`、`cursor`、`party`、`side`、`from`、`to`，且 `from ≤ to`）。
  - 语句 `infra/src/storage/trade-document-invoices.ts` 的 `tradeDocumentPageStatement`：`trade_documents` 按公司过滤，有 `party` 时用 `INDEXED BY trade_documents_party`，否则用 `trade_documents_company`；条件 `party_id`、`side`、`accounting_date` 区间；按 `sequence DESC` 分页。
  - 列表行含 `gross`、`currency`、`dueDate`、`aiFilled`（`invoiceAiFilled` 片段）。
- **未结项**：`open_items` 与 `trade_documents` 按 `(company_id, item_id = document_id)` 一一对应（主键）。
  - 状态 `open` / `settled` / `cancelled`（迁移 012）。
  - 未结余额 `remaining_gross_minor`；到期日 `due_date`。
- **逾期分段**：既有口径在 `infra/src/storage/trade-reporting-projection.ts`：`days = CAST(julianday(营业日) − julianday(due_date) AS INTEGER)`；`days ≤ 0` 为 `notDue`，≤ 30 为 `overdue1_30`，≤ 60 为 `overdue31_60`，≤ 90 为 `overdue61_90`，其余为 `overdue91Plus`。AI-06 `ageing` 范围用的也是这五段（D864）。
- **同类先例**：
  - AI-06 `ageing`：按币种分组、不跨币种相加，超过行数上限走既有 `invalid` 路径。
  - AI-17 `tradeQuote`（D1012）：严格白名单、协议键与业务键分层、一次请求只取一次时钟、懒加载按钮。
- **Bench 先例**：
  - `infra/bench/trade-invoice-list.ts`（TINV-05 / PG-05）：10,000 张发票，p95 ≤ 1,000 ms。它的夹具 `test/support/trade-invoice-list-fixture.ts` 只写 `trade_documents`，不写 `open_items`。
  - `infra/bench/ai-interpret-trade-quote.ts`：经生产 worker 分派，4 次预热、24 次采样。

## 设计（D1021）

- **范围**：`{ kind: "tradeInvoiceList", party?, side?, from?, to? }`。
  - 字段规则与列表查询相同：`party` 用 `companyCodeSchema`，`side` 为 `AP` / `AR`，日期用同一 `day` 规则，`from ≤ to`。
  - 不接受 `cursor`、`limit` 与其他多余键，违者 400。
  - 未知往来单位不报错：聚合为空，与列表返回空页一致。
- **入口**：
  - 发票列表卡片头一行，放在标题之后，沿用共用解读按钮与面板。按钮懒加载，新文件 `web/src/trade-invoices/invoice-list-interpret-button.tsx`，同 AI-15、AI-17。
  - 名称“✦ AI 解读当前列表” / “✦ Interpret this list”。
  - 请求只带**已应用**的筛选（地址栏里的值），不带输入框中未应用的草稿。
  - 应用或清除筛选后，下一次解读用新的筛选；已打开的面板不自动重发。
- **载荷层级**（同 AI-17）：
  - 适配器载荷的顶层键严格为 `mode`、`prompt`、`instruction`、`context`。
  - `context` 的顶层键严格为协议键 `scope`（恒为 `"tradeInvoiceList"`）、`teaching`、`language`，加下表的业务白名单。
- **上下文**：业务白名单部分的键集合**严格等于**下表；`filter` 与 `groups` 每个元素的键集合也严格等于所列。

  | 键 | 内容 |
  | --- | --- |
  | `businessDay` | 判断逾期所用的营业日：一次请求内只调用一次时钟，`businessDay(now)` |
  | `filter` | `{ side, from, to, partyFiltered }`：`side` 为 `AP` / `AR` / `null`；`from`、`to` 为日期或 `null`；`partyFiltered` 为布尔，只说明有没有按往来单位筛选，**不发代码** |
  | `invoiceCount` | 当前筛选下的发票总张数（所有分组之和） |
  | `groups` | 按方向 × 币种分组，排序：`AP` 先于 `AR`；同一方向内，记账本位币在前，其余按币种代码升序。币种上限见“币种上限”，因此至多 20 组。每组键见下 |

  每组 `groups[i]` 的键：

  | 键 | 内容 |
  | --- | --- |
  | `side`、`currency` | 方向与币种 |
  | `invoiceCount` | 张数（与列表在同一筛选下的行数一致） |
  | `aiFilledCount` | 其中由 AI 起草的张数（与列表的 `aiFilled` 同一规则） |
  | `gross` | 含税金额合计：本组全部发票（含已冲销），即列表“含税金额”一列之和 |
  | `openCount`、`settledCount`、`cancelledCount` | 按未结项状态的张数，三者之和等于 `invoiceCount` |
  | `cancelledGross` | 已冲销发票的含税金额合计 |
  | `remaining` | 未结余额合计：`open` 状态的 `remaining_gross_minor` 之和，是**当前值**，不是按截止日回溯的账龄表 |
  | `notDue`、`overdue1_30`、`overdue31_60`、`overdue61_90`、`overdue91Plus` | `remaining` 按到期日相对 `businessDay` 的五段分布，五段之和精确等于 `remaining` |

  - 金额是该币种位数的十进制字符串，按币种分组，**不跨币种相加**。张数为整数。
  - 分段边界直接复用既有片段：从 `trade-reporting-projection.ts` 导出既有的 `days` 与分段 `CASE`，不另写边界。
- **单张组与单张桶（允许，如实披露）**：
  - 聚合值**不做抑制、不取整、不拒绝**。某组只有一张发票时，该组的 `gross`、`remaining` 就是这张发票的金额；某个状态或逾期段只落入一张时，`cancelledGross` 或该段金额同理。
  - 理由：这些金额学员在同一页面的列表上本来就能看到，AI 收到的只是不带任何标识的数值；隐私边界是**标识**（单据号、往来单位）与**逐张明细**（逐张金额列表、日期），不是“金额永远不会等于某一张”。抑制或取整会让“张数 × 合计可与列表核对”失效，教学上也无法解释。
  - 因此面板披露写明“组内只有一张时，合计就是该张发票的金额”（见“可读性”），验收 5 对单张组正向断言精确金额，并断言没有任何标识。
- **聚合语句**（`infra/src/storage/` 新函数 `tradeInvoiceListSummaryStatement`，与 `tradeDocumentPageStatement` 同文件或相邻新文件）：
  - **一条** `SELECT … FROM trade_documents d JOIN open_items o ON o.company_id = d.company_id AND o.item_id = d.document_id WHERE d.company_id = ? [AND d.party_id = ?] [AND d.side = ?] [AND d.accounting_date >= ?] [AND d.accounting_date <= ?] GROUP BY d.side, d.currency`。
  - WHERE 条件与列表语句**同源**：抽出一个共用的条件构造函数，列表与聚合都调用它，只是聚合不加 `sequence < cursor`；索引选择与列表相同（`trade_documents_party` / `trade_documents_company`）。
  - 状态计数、余额与五段分布都在同一语句内用 `sum(CASE …)` 得出；`aiFilledCount` 用同一 `invoiceAiFilled` 片段。
  - 仓储方法 `tradeInvoiceListSummary(company, filter, day)` 只执行这一条语句。
- **币种上限**（同 `ageing` 的 10 种）：
  - 结果中**不同币种**（AP、AR 合并去重，**含本位币**）至多 10 种，因此分组至多 20 组。本位币**不保留名额**：结果里可以没有本位币，10 种全是外币，所以外币点查至多 10 次。
  - `rows` 为去重后的币种数，`maxRows` 为 10，走登记处既有的行数上限路径，页面显示既有提示，不截断、不另写。
  - 超限判断在聚合语句之后、**任何币种点查之前**：范围读到超过 10 种币种时，不再查币种，直接返回只够登记处判定超限的结果。
- **读取次数**（scope 内，固定，与发票张数无关）：
  - 公司点查恰 1 次，用于本位币与位数；
  - 聚合语句恰 1 次；
  - 币种点查恰为**去重后的外币种数** k 次（沿用 `currencyScale`，本位币不查；同一外币同时出现在 AP 与 AR 只查 1 次），0 ≤ k ≤ 10；超限时 0 次。
  - 计数分两层：
    - **仓储调用**（同 AI-17 `ai-interpret-trade-quote-reads.test.ts` 的读取序列写法）：只计范围读取函数内对当次 `repo` 的调用；`readInterpretContext` 外层的 AI 来源等读取不在此列，也不改变。
    - **SQL 语句**：一次仓储调用不等于一次 SQL，所以另在 SQLite 连接层计数（测试连接上的语句跟踪，或包装 `prepare` 的执行），断言 `tradeInvoiceListSummary` 一次调用恰好执行 **1 条** SQL 语句，且整次解读在连接上执行的语句总数只随 k 变，不随发票张数变。
  - 复用的 `invoiceAiFilled` 片段是语句内对每行的索引探测，属于同一条 SQL，不是额外的应用层往返。
- **读取路径**：范围在 `readInterpretContext` 交给它的当次 `repo` 上读取，不调用自行 `store.read` 的服务方法；时钟用 AI-17 已注入的 `InterpretClock`，一次请求只调用一次 `now()`。
- **不发送**：
  - 单据号 `externalNo`、`documentId`、`journalId`、`orderId`、`cursor`；
  - 往来单位代码与名称，包括请求里的 `party` 值；
  - 产品、税码、行明细；
  - 逐张的金额列表与日期（单张组、单张桶的聚合值按上面的规则如实发送）。
- **演示回答**（`infra/src/demo-ai-trade-invoice-list.ts`）：
  - 先说张数与各组含税合计，再说未结余额与逾期分布：最大的逾期段，以及 91 天以上是否非零。
  - `cancelledCount > 0` 时说明其中有几张已冲销。
  - 有多个币种时逐币种说明，不相加。
  - `invoiceCount` 为 0 时写“当前筛选下没有发票”。
  - `partyFiltered` 为真时写“已按往来单位筛选”，不说出单位。
  - 教学模式开启时说明：“未结余额 = 发票金额减已收付与核销”“逾期天数按营业日与到期日计算”“账龄表按截止日回溯，本解读用当前未结余额”。
  - 中英各一。
- **史诗**：实现 PR 在 [AI 史诗](AI-NATIVE-epic.md) §1 加发票列表行，§2.1 加 `tradeInvoiceList` 白名单行，§4、§5 加 AI-18。

## 冲突域

- **core**：
  - 新 `application/ai-interpret-scopes/trade-invoice-list.ts`；
  - `MasterDataRepository` 追加 `tradeInvoiceListSummary`（只追加）；
  - 解读登记、范围枚举、`ai-interpret-instructions.ts`、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `tradeInvoiceList`）、OpenAPI（只追加）。
  - 必要时在 CHECK-BOUND-01 的边界数据模块只追加。
- **infra**：
  - `storage/trade-document-invoices.ts`：抽出列表与聚合共用的条件构造函数，列表行为与语句文本不变；新增聚合语句；
  - `storage/trade-reporting-projection.ts`：只把既有 `days` 与分段片段改为导出，文本不变；
  - 仓储实现只追加；
  - 新演示模板 `demo-ai-trade-invoice-list.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；
  - 新 `infra/test/http/ai-interpret-trade-invoice-list.test.ts`；
  - 新真实 Chrome 慢测 `infra/test/http/trade-invoice-list-interpret-gui.slow.test.ts`；
  - 新 Bench `infra/bench/ai-interpret-trade-invoice-list.ts`，以及新夹具 `infra/test/support/trade-invoice-open-items-fixture.ts`。既有 `trade-invoice-list-fixture.ts` 与 TINV-05 Bench 不改。
- **web**：
  - `trade-invoices/invoice-list.tsx`：卡片头加按钮；
  - 新 `trade-invoices/invoice-list-interpret-button.tsx`（懒加载）；
  - 解读文案只追加。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- **不碰**：
  - SPLIT-INV-01：`invoice-entry-commands.ts` 及其拆出的文件；`trade-invoices/` 中除上面两个文件外的其他文件；
  - FAMA-27：教材契约、`web/src/app/` 数据模块、走查慢测、`transferPricing` 范围；
  - `web/src/trade-orders/`、`tradeOrder` 与 `tradeQuote` 范围；
  - `ai-interpret.css` 与面板组件；
  - AI-17 已落地的时钟接线（只使用，不改）；
  - 迁移。
- **与 FAMA-27 共同的只追加文件**：范围枚举、解读登记、`ai-interpret-instructions.ts`、两份 AI 契约、OpenAPI、演示分派、D990 长度表、解读文案、`test-shard-weights.json`、边界数据模块。后合并者 rebase 后只解决追加行冲突；按 D1010 ③，有冲突解决的 rebase 不走简化复审。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 聚合常数（固定时钟 `2026-03-10T12:00:00.000Z`）：测试内建发票夹具，至少覆盖两个方向、两种币种（本位币与一种外币）、`open` / `settled` / `cancelled` 三种状态、部分核销的发票，以及五个逾期段各至少一张。无筛选时，`groups` 逐组、逐键等于测试写出的常数，排序符合设计；每组五段之和等于 `remaining`、三种状态计数之和等于 `invoiceCount`；各组 `invoiceCount` 与 `gross` 分别等于在同一筛选下把列表端点翻到最后一页后，按方向与币种统计的行数与 `gross` 之和 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-trade-invoice-list.test.ts` |
| 2 | 筛选：`party`、`side`、`from`、`to` 单独与组合（`side` + 日期区间 + `party`）各一例。每例的分组等于测试常数，且张数与同一筛选下列表端点翻页的结果相等；`filter` 原样反映 `side` / `from` / `to`，`partyFiltered` 为真且载荷不含该代码；未知往来单位得到空 `groups`、`invoiceCount` 0、200 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 逾期边界（固定营业日 D）：到期日 D 为 `notDue`；D−1 为 `overdue1_30`；D−30 / D−31、D−60 / D−61、D−90 / D−91 分别落在相邻两段；与 `ageing` 范围在同一营业日对同一张发票的分段相同。**单次取值（计数时钟）**：时钟第一次返回 `D T23:59:59.999Z`，之后每次返回 D+1 的时刻并计数；解读一次后断言时钟恰被调用 1 次，`businessDay` 为 D，到期日 D 的发票在 `notDue` | HTTP 测试 | Linux CI | 同 1 |
| 4 | 查询（两层计数，口径见设计“读取次数”）：① 仓储调用逐类精确——公司 1、`tradeInvoiceListSummary` 1、币种点查 = 去重后外币数 k；② 连接层语句计数——`tradeInvoiceListSummary` 一次调用恰执行 1 条 SQL，且整次解读的语句总数在同一 k 下与发票张数无关。用例至少含：只有本位币（k = 0）；同一外币同时出现在 AP 与 AR（k = 1，不是 2）；两种外币（k = 2）；10 种外币且无本位币（k = 10）；同一币种组合下 1 张与 50 张发票的两层次数都相同；`EXPLAIN QUERY PLAN` 对 `trade_documents` 使用 `trade_documents_party`（有 `party` 时）或 `trade_documents_company`，对 `open_items` 走主键；列表端点的既有测试不改断言、全部通过（共用条件构造函数后语句文本不变） | HTTP 测试 + 既有测试 | Linux CI | 同 1 |
| 5 | 隐私：① 严格键：适配器载荷顶层键集合**等于** `mode`、`prompt`、`instruction`、`context`；`context` 顶层键集合**等于**协议键与业务白名单之并，`scope` 为 `"tradeInvoiceList"`；`filter` 与每个 `groups` 元素的键集合分别**等于**设计白名单（深度比较，不是“包含”）。② 禁发值：夹具给往来单位代码与长名称、`externalNo` 用独特标记；`documentId`、`journalId`、`orderId` 先从列表端点取回原值。断言适配器收到的完整载荷文本不含其中任何一个，按 `party` 筛选时也测一次。③ 单张组：筛选到某组只剩一张时，该组 `gross` / `remaining` 及其所在逾期段**等于**这张发票的金额（正向断言），载荷仍不含其任何标识 | HTTP 测试 | Linux CI | 同 1 |
| 6 | 错误：`from > to`、`party` 不合规、`side` 不合规、带 `cursor` 或 `limit`、多余字段，均为 400；币种上限：恰 10 种币种通过，测两例（本位币 + 9 种外币；10 种外币、无本位币，币种点查 10 次），均只在 AR 一侧；11 种（本位币 + 10 种外币，只在 AR 一侧）走既有行数上限路径，且币种点查次数为 0（超限判断先于点查） | HTTP 测试 | Linux CI | 同 1 |
| 7 | 演示回答：样例写出张数、各币种含税合计、未结余额与最大逾期段；有冲销时说明张数；多币种逐币种说明、不出现跨币种的总和；`invoiceCount` 0 时写“当前筛选下没有发票”；`partyFiltered` 为真时写“已按往来单位筛选”。中英各一；教学模式关闭时无“会计原理”。D990 长度表含 `tradeInvoiceList` 的样例、空结果与最坏上下文（10 种币种 × 两个方向共 20 组、金额取上限、五段全非零）× 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 8 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 1 |
| 9 | 界面：✦ 按钮在发票列表卡片头、标题之后；请求体等于地址栏中已应用的筛选：输入框改了但未应用时请求不变，应用后请求随之改变，清除后请求不带筛选；只用键盘可打开与关闭面板，关闭后焦点回到按钮；中英、红绿；缺键测试；“本次发送给 AI 的数据”一行对白名单每个类别各有一处断言（中英；见“可读性”），且含“不含单据号与往来单位；组内只有一张时，合计就是该张发票的金额”一句 | 组件测试 | Linux CI | 新增 `web/test/trade-invoice-list-interpret.test.tsx` |
| 10 | E2E：新真实 Chrome 慢测。测试内建至少一张逾期的未结发票，只用键盘在发票列表应用一个 `side` 筛选后 ✦ 解读；面板引用页面上可核对的张数与含税合计（D1010 ④），并满足 PANEL-01 统一判据；390 px 下列表与面板无横溢；用例 ≤ 90 s；文件 ≤ 250 行 | 慢测 | Linux CI | 新增 `trade-invoice-list-interpret-gui.slow.test.ts` |
| 11 | 性能（门槛先定，见“性能考虑”）：10,000 张发票，四个场景的上下文构造 Bench p95 均 ≤ 1,000 ms；Bench 输出各场景的查询计划并断言使用设计所列索引 | Bench | Linux CI | Bench |
| 12 | 打包：**每个**合并候选 head（含每次 rebase 后）都跑 bundle-measure，同时核两项：① 本项单项按该 head 的实际 base → head 满足 D454 四条（首屏）与下表；② 该 head 的首屏绝对值 ≤ 153,832 B（S47 上限，D1017）。任一不满足即停下报 TL，不合并 | bundle-measure | Linux CI | PR |
| 13 | 独立 QA（D989、D1010 ②）：在合并候选 head 上复跑验收 9、10 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- **应用层**：读取次数固定（见设计“读取次数”），与发票张数无关；不逐张调用，不读行明细。
- **底层 SQL**：一条聚合语句，WHERE 条件与索引选择和列表语句同源。`open_items` 按主键逐张联接，没有全表扫描；`GROUP BY side, currency` 至多 20 组。
- **Bench 门槛**（本文先定，验收 11）：
  - 新 `infra/bench/ai-interpret-trade-invoice-list.ts`，经生产 worker 分派（`aiContext.interpret`），4 次预热、24 次采样，p95 ≤ 1,000 ms，不调用模型。
  - 夹具：沿用 `seedInvoiceList` 与 TINV-05 的行生成规则写 10,000 张发票（n = 1..10,000；奇数 AP、偶数 AR；`P01` 为 n % 100 = 0，因此只在 AR；记账日期 n ≤ 50 为 2025-12-15，其余为 2026-01-01 + ((n − 51) % 334) 天，即 2026-01-01..2026-11-30；全为本位币）。再由新夹具为每张发票写一条 `open_items`：
    - 状态序号 s = (⌊n / 2⌋ + ⌊n / 100⌋) mod 4，使 AP、AR 两侧以及 `P01` 都覆盖四种情形（不与奇偶方向绑定）：s = 0 `settled`，余额 0；s = 1 `open`，全额未结；s = 2 `open`，余额 ⌊gross / 2⌋，即部分核销；s = 3 `cancelled`，余额 0。
    - 到期日 = 记账日期 + 30 天，即 2026-01-14（2025-12 的发票）与 2026-01-31..2026-12-30。
    - Bench 固定营业日 **`2026-12-15`**：到期日 ≥ 12-15（记账日期 ≥ 2026-11-15）为未到期，11-15..12-14 为逾期 1–30，依此类推直到 91 天以上，所以无筛选时五段都有未结发票。
    - 写完后用 `PRAGMA foreign_key_check` 校验，并对 `open_items` 计数断言。
  - 四个场景：无筛选、`party=P01`、`side=AR`、记账日期 2025-12 区间（同 TINV-05 的 a–d）。
    - 每个场景先断言结果等于 Bench 内按上述规则独立算出的常数，再计时。
    - 计时前另断言**覆盖**：无筛选时 AP、AR 两组的 `openCount`、`settledCount`、`cancelledCount` 都 > 0，且两组五段金额都 > 0。
    - 窄场景只断言等于常数，不要求五段全非零（例如 2025-12 区间的到期日都是 2026-01-14，只落在 91 天以上）。
  - 门槛取 1,000 ms，与 TINV-05 列表和 AI-17 报价解读的 p95 门槛相同，因为一次解读不应慢于翻一页列表。不另设语句条数硬预算，语句条数由验收 4 约束。
  - 若实测超过门槛，或需要新索引才能达到，停下报 PO 与 TL，不加迁移、不放宽。
- **上下文大小**：至多 20 组 × 15 个键，与发票张数无关。

## 预期 bundle 增长

S47 首屏余量：S47 上限 153,832 B（D1017，= 153,672 + D454 余量 10 + FAMA-27 的 150）。AI-17 合并后的 main `3b586b5` 首屏实测仍为 153,672 B（#754 PR 正文），所以余下的 160 B 恰为 FAMA-27 的 +150 B 加一个 D454 余量 10 B。本项首屏只能满足 D454（视同 ±0），不另分额度；这样与 FAMA-27 按任意顺序合并都不超过上限。若第一次实测的 base 首屏与上述推算不符，且不能由已合并项的 D454 余量解释，停下报 TL（同 D1017）。

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项须满足 D454 四条（视同 ±0；第 ④ 条允许屏蔽哈希后 gzip-9 差 ≤ ±10 B，所以不是物理 ±0）；每个合并候选 head 的首屏绝对值 ≤ 153,832 B |
| 发票路由 `src/TradeInvoices.tsx` | ≤ +512 B（按钮懒加载，只加入口） |
| 新按钮块 `src/trade-invoices/invoice-list-interpret-button.tsx` | 单列；route ≤ +1,000 B、chunk ≤ +400 B（同 AI-17 新按钮块的口径） |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板：本 PR 单项（实际 base → head）≤ +400 B，只追加文案，不是 S47 各项的累计额度；`_interpret-button.js` ±0 |
| 其余路由 | ±0；若因共享块出现非零，按 D1000 先例停下报 TL，不自行放宽 |

## 可读性

- 条件构造、聚合语句、分组排序与格式化、上下文读取各为具名函数，每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；`invoice-list.tsx` 与 `trade-document-invoices.ts` 改后各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。
- 面板说明用学员能懂的词，覆盖白名单每个类别：“本次发送给 AI 的数据：今天的营业日；当前筛选（方向、记账日期区间、是否按往来单位筛选）；按方向和币种分组的张数、由 AI 起草的张数、含税合计、未结 / 已结清 / 已冲销张数与冲销金额、未结余额及未到期与逾期 1–30、31–60、61–90、91 天以上的分布。不含单据号与往来单位；组内只有一张时，合计就是该张发票的金额。”英文同构。
- 演示回答先结论后细节：“当前筛选下共 12 张应收发票，含税合计 …；未结 …，其中逾期 31–60 天最多 …”。

## R3 与迁移

**R3**：需要（界面）。证据：
- 中、英各一张解读面板（无筛选、按 `side` 筛选各一）；
- 红绿主题各一张；
- 390 px 一张；
- 教学模式关闭一张。

**迁移**：不加。

## 不在范围

- 订单列表、报价列表的 ✦：S48 候选。
- 账龄表式的按截止日回溯；按往来单位排名或列出单张逾期发票。
- 给 AI 写回任何数据，或代为催收、核销。

## 设计自查

- 只读，零写入；上下文键严格等于白名单，“不发送”清单逐项以独特标记可测；面板披露覆盖每个类别。
- 筛选条件与列表同源（共用构造函数），张数与金额可与列表翻页结果核对；逾期分段复用既有片段，与 `ageing` 同一边界。
- 一条聚合语句，读取次数固定；上下文大小有上限，与数据量无关；Bench 门槛先定。
- 冲突域不碰 SPLIT-INV-01 的录入文件、FAMA-27 的教材与导航文件；共用文件只追加。
