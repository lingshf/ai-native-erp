# AI-21 解读扩展：发票详情（S48 第 ⑤ 项）

- Sprint：[S48](S48.md) 第 ⑤ 项（D1024）。设计、读取路径与打包预算见本文 D1038；并行与首屏规则见 S48 D1027 与本文“预期 bundle 增长”。
- 基线：main `6bb8443`（SPLIT-INVD-01 #781 已合并：发票详情按区块拆进 `web/src/trade-invoices/invoice-detail-*.tsx`；FAMA-28 #769 已合并）。首屏基线**不在本文假定**：PR 第一次 bundle-measure 在本 PR 实际 base 上实测，记入 PR。
- 依赖：SPLIT-INVD-01（已合并）、AI-17（已合并：解读时钟、`ScopeEntry.read` 第三参数、`aiHttpFixture` 可选时钟都已在 main）。不依赖 FAMA-29。不加迁移；发现需要迁移或新索引，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

S45 评审的已知缺口：报价、订单、发票页没有 ✦（D987）。S47–S48 已补报价详情（AI-17）、发票列表（AI-18）、订单列表（AI-19）与报价列表（AI-20），发票详情是 S48 的最后一块（D1024 ⑤）。学员打开一张发票最常问的是：“这张发票还欠多少、到期了没有、逾期几天、为什么余额和金额不一样（付过多少、核销与贷项冲掉多少）”。单张发票 ≤ 100 行，上下文可完全由服务端按 id 读取。SPLIT-INVD-01 已把详情拆小，入口只改 `TradeInvoiceDetail.tsx` 顶部一行。

## 现状（main `6bb8443`）

- 发票详情：`web/src/TradeInvoiceDetail.tsx`（84 行），模态 `<dialog class="tinv-detail">`。顶部 `tinv-detail-head` 一行依次是标题（含发票号）、“由 AI 起草”徽标（`aiFilled` 时懒加载）与关闭按钮；下面 `InvoiceDetailBody` 依次是教学提示、表头事实（`invoice-detail-facts.tsx`）、行（`invoice-detail-lines.tsx`）、合计与未结项（`invoice-detail-amounts.tsx`）、收付款与调整历史（`invoice-detail-history.tsx`）。只在 `trade-invoices/invoice-list.tsx` 一处使用（列表打开与深链 `?invoice=` 都走这里）。
- 读端点 `GET /api/v1/trade/invoices/:documentId?company=`，由 `TradeDocumentService.detail`（`core/src/application/trade-documents.ts`，该文件 1,288 行）在 `store.read` 内读取：`repo.tradeDocument` → 无则 `NOT_FOUND`；`repo.aiOrigin(company, "tradeInvoice", id)`；`repo.tradeItemActions`；`repo.openItem`；`repo.itemSettlements`；动作与收付款再经 `withRealizedEffect` 补外币已实现损益。HTTP 层与 `checkedJournalId` 同一小写 UUIDv4 规则。
- 契约 `core/src/contracts/trade-documents.ts` 的 `tradeInvoiceDetailSchema`：`aiFilled`、`actions`（每条 `receipt.kind` 为 `advance` / `credit` / `apply` / `cancel` / `reverse`，`receipt.gross`）、`settlements`（每条 `allocations[]` 含 `itemId`、`gross`、`cash`、`discount`）、`document`（`side`、`party`、`externalNo`、`currency`、`accountingDate`、`documentDate`、`taxDate`、`dueDate`、`discountDate`、`orderId`、`poMatch`、`exceptionReason`、`net`、`tax`、`gross`、`lines` ≤ 100 行等）、`openItem`（`status` 为 `open` / `settled` / `cancelled`，`remainingGross` / `remainingNet` / `remainingTax`，`discountPercent` 等）。页面“收付款”表只列分配给本发票未结项（`openItem.itemId`）的那一条分配。
- 调整动作的金额口径（`core/src/application/trade-action-*.ts`）：`repo.tradeItemActions` 按当前未结项找出关联动作，但返回**整张**动作回执。`apply` 与 `reverse` 可一次涉及多张未结项（如 `trade-action-settlement.ts` 的 `prepareReverse` 恢复原收付款的全部分配，回执 `gross` 为整笔），回执 `changes[]` 逐项给出各未结项的 `before` / `after`；`credit` 对原发票只把 `revision` 加 1、剩余不变，另生成一张独立的贷项未结项（`before: null`），核销后才冲减原发票余额；`cancel` 的回执 `gross` 为被取消单据本身的金额。页面“调整”表显示整张回执 `gross`，本项不改页面。
- 同类先例：AI-17 `tradeQuote`（D1012，白名单、前 10 行与 `omittedLines`、单次时钟、提取只读函数）；AI-06 `tradeItem`（D864，报表页单个未结项，按**所选月份月末**口径读 `tradeReportItem`，含账龄段与逾期天数）。本项按**当前状态**与营业日口径，与发票页一致，不改 `tradeItem`。
- 逾期口径：报表投影（`infra/src/storage/trade-reporting-projection.ts`）为 `days = julianday(营业日) − julianday(due_date)`，`days ≤ 0` 未到期；AI-18 沿用。

## 设计（D1038）

- **范围**：`{ kind: "tradeInvoice", documentId }`。请求契约 `documentId` 用与 HTTP 层相同的小写 UUIDv4 规则（`accepts` 调既有 `checkedJournalId`，同 `tradeItem`）；浏览器侧轻量契约 `contracts/ai-interpret.ts` 只追加 `z.strictObject({ kind: z.literal("tradeInvoice"), documentId: z.string().max(36) })`，严格规则在 `ai-interpret-request.ts`（同 `tradeItem` / `tradeQuote` 的写法）。服务端按公司读取；未知发票、他公司发票与期初导入项（无单据）404（与读端点一致）；其他不合规输入 400。
- **入口**：`TradeInvoiceDetail.tsx` 顶部 `tinv-detail-head` 一行，放在关闭按钮之前，**仅在详情读取成功后出现**（加载中、404、错误时不出现）；沿用共用解读按钮与面板，按钮懒加载，新文件 `web/src/trade-invoices/invoice-interpret-button.tsx`（同 AI-17 `quote-interpret-button.tsx`），`month` 取发票 `accountingDate` 的年月。名称“✦ AI 解读这张发票” / “✦ Interpret this invoice”。面板“本次发送给 AI 的数据”一行逐项列出下面白名单的全部类别（文案见“可读性”）。
- **载荷层级**（同 AI-17）：适配器收到的载荷顶层键严格为 `mode`、`prompt`、`instruction`、`context`；`context` 的顶层键严格为**协议键** `scope`（恒为 `"tradeInvoice"`）、`teaching`、`language` 加上下表的**业务白名单**，不多不少。面板只披露业务白名单。
- **上下文**（服务端读取，读取次数见“性能考虑”）：`context` 中业务白名单部分的键集合**严格等于**下表；嵌套对象与 `lines` 每个元素的键集合严格等于所列，不多不少。金额为发票币种的十进制字符串（既有 `formatMinor` + `currencyScale`）：

  | 键 | 内容 |
  | --- | --- |
  | `side` | `AP`（采购）/ `AR`（销售） |
  | `currency` | 发票币种 |
  | `accountingDate` | 记账日期 |
  | `documentDate` | 单据日期 |
  | `dueDate` | 到期日 |
  | `discountDate` | 现金折扣截止日；无现金折扣（空串或折扣率为 0）时 `null` |
  | `discountPercent` | 现金折扣率（未结项既有字段）；无现金折扣时 `null` |
  | `businessDay` | 计算逾期所用的营业日（一次解读内只取一次时钟，`businessDay(now)`） |
  | `status` | 未结项状态 `open` / `settled` / `cancelled`，即 `openItem.status`，与页面“未结项”徽标同一读数 |
  | `overdueDays` | `status` 为 `open` 时为 `max(0, businessDay − dueDate)` 的天数（当天到期为 0）；其他状态为 `null` |
  | `poMatch` | `notApplicable` / `matched` / `exception`（契约既有值，不发 `exceptionReason` 原文） |
  | `fromOrder` | 是否来自采购 / 销售订单（`orderId` 非空），不发订单号 |
  | `aiFilled` | 发票是否由 AI 起草（AI-10，读端点同一 `aiOrigin`） |
  | `totals` | `{ net, tax, gross }`：发票不含税、税额、价税合计，与页面“合计”同一读数 |
  | `remaining` | `{ net, tax, gross }`：未结项剩余，即 `openItem.remainingNet` / `remainingTax` / `remainingGross` |
  | `settlements` | `{ count, gross, cash, discount }`：分配给本发票未结项的收付款笔数与分配额合计（价税、实收付、现金折扣），与页面“收付款”表同一筛选 |
  | `actions` | 固定五键 `advance`、`credit`、`apply`、`cancel`、`reverse`，每键 `{ count, gross }`：读端点 `actions` 按类型计数（每个动作计一次）与金额合计（没有的类型为 `{ count: 0, gross: "0…" }`）。金额只计**本发票**：`apply`、`reverse` 取同一动作回执 `changes` 中 `after.itemId` 等于 `openItem.itemId` 那一项的 `abs(after.remainingGross − before.remainingGross)`，不取整笔回执 `gross`，不带入其他发票的份额；`credit`、`cancel`、`advance` 取回执 `gross`（单张单据自身的金额） |
  | `lineCount` | 发票行总数 |
  | `lines` | 按 `lineNo` 升序至多 10 行：`{ lineNo, quantity, unitPrice, discountPercent, ratePercent, net, tax, gross }` |
  | `omittedLines` | 超出 10 行而未列出的行数 |

  - `overdueDays` 是本项唯一的新计算，写成一个具名纯函数（放在 `domain/trade-reporting.ts` 的 `ageingBuckets` 旁），日差算法与 AI-17 `daysToExpiry` 相同（UTC 零点相减除以一天毫秒），有单元测试（同日 0、前一天 0、后一天 1、跨月、跨年、闰日），且与报表投影的 `days` 口径在同一组日期上一致。`status`、合计、剩余、收付款与动作都只取读端点同一份数据，不另写规则。
  - `actions` 的本发票金额规则写成一个具名纯函数（输入一条动作记录与 `itemId`），有单元测试覆盖五种类型与跨两张发票的 `apply` / `reverse`。
  - `settlements` 与 `actions` 的汇总、行摘要（含截断）各写一个具名纯函数；行摘要沿用 AI-17 `lineSummary` 的写法（可提为共用函数，或另写同构函数，二选一并在 PR 说明）。
- **读取路径**：范围在 `AiContextService.interpret` 的 `store.read` 内拿到当次 `repo`，不能再调用自行 `store.read` 的 `TradeDocumentService.detail`。做法同 AI-17：把 `detail` 的读取体提为新文件 `core/src/application/trade-invoice-detail.ts` 中导出的只读函数 `readInvoiceDetail(repo, company, documentId)`（返回既有 `TradeInvoiceDetail`，含 `NOT_FOUND`）；`TradeDocumentService.detail` 保留参数校验并在 `store.read` 内调用它，行为不变（`trade-documents.ts` 只减不增）；范围以同一函数读取。不另写第二份读取。
- **时钟**：沿用 AI-17 已有的解读时钟（`ScopeEntry.read` 第三参数）；`tradeInvoice` **在一次解读请求内只调用一次** `now()`，由它得出 `businessDay` 并只用于 `overdueDays`。`status` 来自存储的未结项，与时钟无关。
- **不发送**：`documentId`、发票号 `externalNo` / `externalNoNormalized`、往来单位 `party`（代码与名称）、订单号 `orderId`、`exceptionReason` 原文、产品代码与名称、科目（行科目与控制科目）、`taxCode` / `taxRateId`、维度、`lineId`、`journalId` / `journalIds`、`receiptKey`、`fingerprint` / `commandHash`、`postedAt`、收付款与动作的 `paymentId` / `actionId` / `sourceRef`、未结项 `itemId`、汇率与本位币金额。验收以独特标记逐项断言适配器所收完整载荷不含这些值，并严格核对上下文键（验收 4）。
- **演示回答**（新 `infra/src/demo-ai-trade-invoice.ts`）：先说价税合计与剩余；`open` 且 `overdueDays > 0` 写“已于 X 到期，逾期 N 天”，`overdueDays = 0` 写“到期日 X，尚未逾期”（当天到期写“今天到期”）；`settled` 写“已全部结清”；`cancelled` 写“已冲销 / 取消，不再有余额”；有收付款时说出笔数与实收付合计、现金折扣；有贷项或核销时说出类型与金额；按行给出前几行金额，`omittedLines > 0` 时说明另有 N 行见页面表格。教学模式开启时说明“发票过账确认应收 / 应付，收付款与核销只冲减未结项，不再确认收入或费用”“贷项生成独立的贷项未结项，核销后才冲减原发票余额”。中英各一。
- **史诗**：实现 PR 在 [AI 史诗](AI-NATIVE-epic.md) §1 加发票详情行，§2.1 加 `tradeInvoice` 白名单行，§4、§5 加 AI-21；`docs/user/ai.md` 新增一行并写合并时的范围总数（main `6bb8443` 为 36；FAMA-29 若先合并再加 1，按实际合并顺序计数，并附 `contracts/ai-interpret.ts` 的枚举 grep；旧行保留其版本口径，D1022 ④）。

## 冲突域

- core：新 `application/ai-interpret-scopes/trade-invoice.ts`；新 `application/trade-invoice-detail.ts`（提出的只读函数）；`application/trade-documents.ts` 的 `detail` 改为调用它（只删读取体、加一行调用）；`overdueDays` 纯函数（`domain/trade-reporting.ts` 追加）；解读登记、范围枚举、`ai-interpret-instructions.ts`、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `tradeInvoice`）、OpenAPI（只追加）；必要时 CHECK-BOUND-01 的边界数据模块只追加。
- infra：新演示模板 `demo-ai-trade-invoice.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；新 `infra/test/http/ai-interpret-trade-invoice.test.ts`；新真实 Chrome 慢测 `infra/test/http/trade-invoice-interpret-gui.slow.test.ts`；Bench 追加一项 `infra/bench/ai-interpret-trade-invoice.ts`。
- web：`TradeInvoiceDetail.tsx`（顶部一行加按钮）；新 `trade-invoices/invoice-interpret-button.tsx`（懒加载）；解读文案（新文件或在中英文案文件只追加）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- 不碰：`invoice-detail-*.tsx` 各区块与 `use-invoice-detail*.ts`；发票录入、过账、列表与列表 ✦（AI-18）；`tradeItem` 范围与报表页；`ai-interpret.css` 与面板组件；教材契约、`web/src/app/` 数据模块、管理会计走查慢测（FAMA-29）；迁移。
- **不相交仅指专属文件**（发票详情入口、新范围、新读取函数、新演示模板、新测试与 Bench）。与 FAMA-29（在途）共同的只追加文件：范围枚举、解读登记、`ai-interpret-instructions.ts`、两份 AI 契约、OpenAPI、演示分派、长度表、解读文案、`test-shard-weights.json`、`docs/user/ai.md`、AI 史诗、边界数据模块。后合并者 rebase 后只解决追加行冲突；若出现非追加冲突，不适用 D1010 ③ 简化复审。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 部分结清（固定时钟 `2026-03-10T12:00:00.000Z`）：测试内建一张两行 AR 发票（`dueDate` `2026-03-01`），过一笔部分收款（含现金折扣）与一张贷项；上下文 `status` `open`、`businessDay` `2026-03-10`、`overdueDays` 9、`lineCount` 2、`omittedLines` 0；`totals`、`remaining`、`poMatch`、`aiFilled` 与同一夹具下发票读端点逐值相等；`settlements` 等于读端点 `settlements` 中分配给 `openItem.itemId` 的分配额之和与笔数；`actions.credit` 的笔数与金额等于读端点 `actions` 中 `credit` 回执的笔数与 `gross` 合计，其余四键为 0；每行金额与读端点逐值相等（测试写出常数） | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-trade-invoice.test.ts` |
| 2 | 状态与逾期（固定时钟同 1）：未到期发票 `overdueDays` 0；`dueDate` 等于营业日为 0；全额结清后 `settled`、`overdueDays` `null`；冲销后 `cancelled`、`overdueDays` `null`；每种情形 `status` 等于读端点 `openItem.status`；AP 发票同测一张。**单次取值（计数时钟）**：`dueDate` 为 D；时钟第一次返回 `D T23:59:59.999Z`、之后每次返回 D+1 的时刻并计数；解读一次后断言该时钟恰被调用 1 次，上下文 `businessDay` D、`overdueDays` 0 | HTTP 测试 | Linux CI | 同 1 |
| 2a | 跨发票冲销：测试内建同一往来单位的发票 A、B，一笔收款分配 A 60、B 40，再冲销这笔收款；解读 A 时 `actions.reverse` 为 `{ count: 1, gross: "60…" }`（计一次、只含 A 的恢复额），`settlements` 与 `remaining` 与读端点一致；解读 B 时为 40；A 的完整载荷文本不含整笔金额 100 与 B 的份额 40 的格式化值（测试先确认这两个字符串不与 A 的其他金额重合）。同一函数的单元测试另覆盖跨两张发票的 `apply` | HTTP 测试 + 单元测试 | Linux CI | 同 1 |
| 3 | 截断：12 行发票列出 `lineNo` 1–10、`omittedLines` 2、`lineCount` 12，`totals` 仍为整张发票合计 | HTTP 测试 | Linux CI | 同 1 |
| 4 | 隐私：① 严格键：载荷顶层键集合**等于** `mode`、`prompt`、`instruction`、`context`；`context` 顶层键集合**等于**协议键 `scope`、`teaching`、`language` 与业务白名单之并，`scope` 为 `"tradeInvoice"`；`totals`、`remaining`、`settlements`、`actions`（及其五个子对象）与 `lines` 每个元素的键集合分别**等于**设计白名单（深度比较）；② 禁发值：夹具给每个可设定的禁发值用独特标记（发票号、往来单位代码与长名称、产品代码与名称、非默认税码与税率代码、来源订单号、`exceptionReason`、收付款与贷项的 `sourceRef`、维度值），生成的值（`documentId`、`itemId`、`lineId`、`journalId`、`paymentId`、`actionId`、`fingerprint`、`commandHash`、`postedAt`）测试先从读端点 DTO 取回原值；断言适配器实际收到的完整载荷文本不含其中任何一个（来自订单且 `exception` 的发票、有收款与贷项的发票各测一次） | HTTP 测试 | Linux CI | 同 1 |
| 5 | 错误：未知发票、他公司发票与期初导入项 404；`documentId` 不合规（大写、非 v4、超长）与多余字段 400 | HTTP 测试 | Linux CI | 同 1 |
| 6 | `overdueDays` 纯函数：同日 0、前一天 0、后一天 1、跨月、跨年、闰日（`2028-02-28` 到期、营业日 `2028-03-01` 为 2），非 `open` 为 `null`；同一组日期与报表投影 `days` 口径一致；发票详情读取只有 `readInvoiceDetail` 一处（PR 列出调用点）；既有发票详情、读端点与解读测试不改断言、全部通过 | 单元测试 + 既有测试 | Linux CI | 新增 |
| 7 | 演示回答对 `open` 未逾期、`open` 逾期、`settled`、`cancelled` 四种情形各说出状态与对应句子（逾期引用 `dueDate` 与天数），有收付款与贷项时说出其金额，中英各一；教学模式关闭时无“会计原理”；D990 长度表含 `tradeInvoice` 的样例与最坏上下文（10 行且 `omittedLines` 90、数量与金额取契约上限、五类动作均非零、`aiFilled` 真）× 四种情形 × 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 8 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 1 |
| 9 | 界面：✦ 按钮在发票详情顶部一行、关闭按钮之前，仅在详情读取成功后出现（加载中、404、错误三态均无按钮）；从列表打开与深链 `?invoice=` 两种途径都出现；只用键盘可打开与关闭面板，关闭后焦点回到按钮，且按 Esc 关闭面板不连带关闭发票对话框；中英、红绿；缺键测试；“本次发送给 AI 的数据”一行对白名单每个类别各有一处断言（中英；见“可读性”），且含“不含发票号、往来单位、产品、科目、税码与订单号”一句 | 组件测试 | Linux CI | 新增 `web/test/trade-invoice-interpret.test.tsx` |
| 10 | E2E：新真实 Chrome 慢测，测试内建一张已部分收款的发票，只用键盘在发票页从列表打开该发票并 ✦ 解读，面板引用页面显示的到期日与剩余金额（D1010 ④）并满足 PANEL-01 统一判据；390 px 下发票详情与面板无横溢；用例 ≤ 90 s；文件 ≤ 250 行 | 慢测 | Linux CI | 新增 `trade-invoice-interpret-gui.slow.test.ts` |
| 11 | 性能：100 行发票、50 笔收付款分配与 20 条调整动作，上下文构造 Bench p95 ≤ 1,000 ms | Bench | Linux CI | Bench |
| 12 | 打包：**每个**合并候选 head（含每次 rebase 后）都跑 bundle-measure，同时核两项：① 本项单项按该 head 的实际 base → head 满足 D454 四条（首屏）与下表；② 该 head 的首屏绝对值 ≤ S48 当时的上限（本任务书合并前为 D1031 的 154,114 B；本任务书合并起为 D1038 的 154,124 B，不等本项实现 PR 合并）。任一不满足即停下报 TL，不合并 | bundle-measure | Linux CI | PR |
| 13 | 独立 QA（D989、D1010 ②）：在合并候选 head 上复跑验收 9、10 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- **应用层**：与读端点同一组读取（`tradeDocument`、`aiOrigin`、`tradeItemActions`、`openItem`、`itemSettlements`，加 `withRealizedEffect` 的既有读取），再读公司与币种精度（`currencyScale`）；汇总与截断在内存完成；不新增仓储方法，不逐行调用。`withRealizedEffect` 的结果本项不发送，但为保持读取只有一处而沿用，不另写跳过它的分支。
- **底层 SQL**（main `6bb8443` 现状，不是新预算）：沿用读端点既有语句，按公司与单据 id 限域、走既有主键与索引；不做全公司范围扫描。
- **门槛**：上下文构造 Bench p95 ≤ 1,000 ms（验收 11）；不另设语句条数硬预算。上下文大小有上限（≤ 10 行 + 固定键汇总），与行数、收付款笔数和动作条数无关。

## 预期 bundle 增长

本项首屏只能满足 D454（视同 ±0），不另分额度。S48 首屏绝对上限：本任务书合并前为 154,114 B（D1031），自本任务书合并起为 **154,124 B**（D1038 = 154,114 + 本项 D454 余量 10），不等本项实现 PR 合并。本项与 FAMA-29 按任意顺序合并都不超过上限。

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项须满足 D454 四条（视同 ±0；第 ④ 条允许屏蔽哈希后 gzip-9 差 ≤ ±10 B）；每个合并候选 head 的首屏绝对值 ≤ 验收 12 所列上限 |
| 发票路由（CI 测量键 `src/TradeInvoices.tsx`；`invoice-list.tsx` 与 `TradeInvoiceDetail.tsx` 为其静态导入，不是独立测量键） | ≤ +512 B（按钮懒加载，只加入口） |
| 新按钮块 `src/trade-invoices/invoice-interpret-button.tsx` | 单列；route ≤ +1,000 B、chunk ≤ +400 B（同 AI-19、AI-20 新按钮块的口径） |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板：本 PR 单项（实际 base → head）≤ +400 B，只追加文案，不是累计额度；`_interpret-button.js` ±0 |
| 其余路由 | ±0。若某路由（如经静态共享发票 chunk 的 `src/trade-invoices/invoice-ai-fill.tsx`）出现非零，只在满足 D1036 ④ 时由 TL 按例外批准，最终候选 head 的报告分别核对：① 该路由自身源码不变（以源码 diff 为证）；② 该路由**自身 chunk 的 raw 与 gzip 均 ±0**（CI 原始数值）；③ 路由的 raw 与 gzip 增量只来自共享 chunk `src/TradeInvoices.tsx`，按 CI 原始数值记录；增量仍计入首屏上限；不满足即停下报 TL，不自行放宽 |

## 可读性

- 上下文读取、行摘要（含截断）、收付款与动作汇总、`overdueDays` 各为具名函数，每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；`TradeInvoiceDetail.tsx` 改后 ≤ 250 行；`trade-documents.ts` 行数不增加；PR 列出改动文件中最长的三个文件与三个函数（D940）。
- 面板说明用学员能懂的词，覆盖白名单每个类别：“本次发送给 AI 的数据：采购 / 销售方向、币种、记账日期、单据日期、到期日、现金折扣截止日与折扣率、今天的营业日、未结状态（未结 / 已结清 / 已冲销）与逾期天数、订单匹配状态与是否来自订单、是否由 AI 起草、不含税 / 税额 / 价税合计、剩余未结金额、收付款笔数与金额（含现金折扣）、各类调整（预付 / 预收、贷项、核销、取消、冲销）的笔数与金额、总行数；前 10 行的数量、单价、折扣、税率与金额；未列出的行数。不含发票号、往来单位、产品、科目、税码与订单号。”英文同构。
- 演示回答先结论后细节：“这张销售发票价税合计 …，还欠 …；已于 2026-03-01 到期，逾期 9 天；已收款 1 笔 …，贷项冲减 …；第 1 行 …”。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张解读面板（未结逾期、已结清各一）；红绿主题各一张；390 px 一张；教学模式关闭一张。

**迁移**：不加。

## 不在范围

- 报表页单个未结项的 `tradeItem` 范围（AI-06）：口径为所选月份月末，不改，也不与本项合并。
- 汇率、本位币金额与外币已实现损益：不发送；外币发票按发票币种金额解读。
- 给 AI 写回任何数据、代为收付款、核销、开贷项或冲销。
- 发送往来单位信息、信用额度或其他发票。

## 设计自查

- 只读，零写入；上下文键严格等于白名单，“不发送”清单逐项以独特标记可测；面板披露覆盖每个类别；未知、他公司与期初项 404。
- 发票详情读取只有一处，页面与 AI 看到同一份数据；唯一新计算 `overdueDays` 有边界单测并与报表口径一致；一次解读只取一次时钟，由计数时钟验收。
- 上下文大小有上限，与数据量无关；Bench 有明确门槛。
- 冲突域不含 FAMA-29 的教材文件；共用文件只追加；入口只改 SPLIT-INVD-01 后的 84 行壳组件。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1038 | AI-21 发票详情 ✦ 解读设计：范围 `{ kind: "tradeInvoice", documentId }`，`documentId` 与读端点同一小写 UUIDv4 规则，未知、他公司与期初项 404；入口为发票详情顶部一行关闭按钮之前的懒加载 ✦，仅在详情读取成功后出现；上下文业务白名单严格为方向、币种、记账 / 单据 / 到期日、现金折扣截止日与折扣率、营业日、未结状态、逾期天数、订单匹配状态与是否来自订单、`aiFilled`、合计、剩余、收付款汇总（笔数 / 价税 / 实收付 / 折扣）、五类调整动作的笔数与只计本发票的金额（`apply` / `reverse` 取回执 `changes` 中本未结项的余额变动，不取整笔回执）、行数、前 10 行与未列出行数，不发发票号、往来单位、订单号、例外原因原文、产品、科目、税码、维度与各类 id；读端点读取体提为唯一只读函数 `readInvoiceDetail`，页面与 AI 同源；唯一新计算 `overdueDays` 与报表投影同一日差口径，范围恰读一次时钟；Bench p95 ≤ 1,000 ms；首屏按 D454 视同 ±0，S48 首屏上限自本任务书合并起更新为 154,124 B（= 154,114 + 本项 D454 余量 10），发票路由测量键为 `src/TradeInvoices.tsx`；其余路由非零只按 D1036 ④ 由 TL 例外批准（源码不变、自身 chunk raw / gzip ±0、增量只来自共享 chunk，分别举证）；需要独立 QA | 设计 | 本文；S48 D1024、D1027、D1031；AI-17 D1012、AI-20 D1032 先例；S47 回顾 D1036 |
