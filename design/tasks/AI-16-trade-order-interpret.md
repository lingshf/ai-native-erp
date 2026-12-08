# AI-16 解读扩展：采购 / 销售订单（S46）

- Sprint：[S46](S46.md) 第 2 项（D1005、D1006）。设计见 D1008。
- 基线：main `948a4c1`。打包基线同 [FAMA-26](FAMA-26-teaching-sample-9.md)：首屏 153,549 B（假定，PR 第一次 bundle-measure 须在 base `948a4c1` 上实测确认，不等即停下报 TL）。
- 依赖：AI-04（已合并）；[CHECK-BOUND-01](S46.md#check-bound-01-拆分-check-boundariesmjsd1009) 先合并（若需追加边界映射，只在其数据模块追加）。不加迁移；发现需要迁移或索引，停下报 PO 与 TL（D685）。

## 来由

S45 评审的已知缺口：报价、订单、发票列表仍无 ✦（S45 D987 列为下个 Sprint 候选）。订单是学员做 FA-2（商品流通企业购销）时从“下单”走到“开票”的第一张单据，最常见的疑问是“这张单开了多少票、还剩多少没开、为什么订单本身不记账”。单张订单的数据量有上限（≤ 100 行），上下文可以完全由服务端读取，是 [AI 史诗 §1](AI-NATIVE-epic.md#1-差距分析用户本应通过-ai-工作但现在做不到的地方) “单据详情”一类缺口中最小、最独立的一块。报价与发票列表留作后续候选。

## 现状（main `948a4c1`）

- 订单详情：`web/src/trade-orders/order-view.tsx`（52 行）。依次渲染 `OrderKpis`、`OrderFacts`（`order-view-facts.tsx`）、`OrderLinesTable`（`order-view-lines.tsx`）、开票状态与 `OrderInvoiceActions`。同一组件用于“查找订单”结果（`order-lookup-result.tsx`）与保存后的工作区（`order-workspace.tsx`），因此一处入口覆盖两处。
- 每行未开票数量由 `web/src/trade-orders/use-order-invoicing.ts` 在浏览器计算：`remaining = quantity − invoicedQuantity`（micros 整数）；`fullyInvoiced` 为所有行 `remaining ≤ 0`。
- 契约（`core/src/contracts/trade-documents.ts`）：`tradeOrderSchema`（`orderId`、`side`、`party`、`currency`、`orderDate`、`priceIncludesTax`、`rounding`、`commandHash`、`recordedAt`、`aiFilled`、`lines`，行含 `lineNo`、`net`、`tax`、`gross` 等，≤ 100 行）与 `tradeOrderInvoicingSchema`（`order` 与每行 `lineId`、`invoicedQuantity`、`creditedQuantity`）；开票状态枚举 `tradeOrderInvoicingStatusSchema`（`none` / `partial` / `full`）。
- 读端点：`GET /api/v1/trade/orders/:orderId` 与 `/:orderId/invoicing`（`infra/src/http/trade-document-orders.ts`），由 `core/src/application/trade-documents.ts` 的订单读取实现；开票状态规则（TINV-03）：所有行已开票为 0 → `none`；每行已开票 ≥ 订购 → `full`；否则 `partial`（`infra/src/storage/trade-document-order-invoicing.ts` 的 `tradeOrderInvoicingStatus`）。
- 同类先例：AI-06 `tradeItem`（单据详情，服务端按 id 读取，未知 id 404）、AI-15 `inventoryItem`（D995，白名单、截断与 `omitted*` 计数、懒加载按钮）。

## 设计（D1008）

- **范围**：`{ kind: "tradeOrder", orderId }`，`orderId` 用 `companyCodeSchema`。服务端按公司读取；未知订单或他公司的订单 404（与读端点一致）；其他不合规输入 400。
- **入口**：订单详情顶部、`OrderKpis` 之前的一行操作区，✦ 按钮右对齐（沿用共用解读按钮与面板，按钮懒加载，新文件 `web/src/trade-orders/order-interpret-button.tsx`，同 AI-15）；名称“✦ AI 解读这张订单” / “✦ Interpret this order”。面板“本次发送给 AI 的数据”一行逐项列出下面白名单的全部类别（文案见“可读性”）。
- **上下文**（服务端读取；应用层两次主体仓储读取：订单、该订单的开票数量，另有条件元数据点查见“性能考虑”）：上下文对象的键集合**严格等于**下表，`totals` 的键集合严格为 `net`、`tax`、`gross`，`lines` 每个元素的键集合严格等于所列行键，不多不少；有条件的元数据点查按 D1014 另计，不改变本上下文：

  | 键 | 内容 |
  | --- | --- |
  | `side` | `"purchase"`（AP）或 `"sales"`（AR） |
  | `currency` | 订单币种 |
  | `orderDate` | 订单日期 |
  | `priceIncludesTax` | 单价是否含税 |
  | `rounding` | 舍入方式（契约既有值） |
  | `aiFilled` | 订单是否由 AI 填写起草（AI-10） |
  | `totals` | `{ net, tax, gross }`：各行合计（订单币种的金额字符串） |
  | `invoicing` | `none` / `partial` / `full`，与订单列表“开票状态”列同一规则（TINV-03） |
  | `lineCount` | 订单行总数 |
  | `lines` | 按 `lineNo` 升序至多 10 行：`{ lineNo, quantity, unitPrice, discountPercent, net, tax, gross, invoicedQuantity, creditedQuantity, remaining }`；`invoicedQuantity` 为扣除贷项后的已开票数量（TINV-09，与订单页同一读数），`creditedQuantity` 为被扣除的贷项数量 |
  | `omittedLines` | 超出 10 行而未列出的行数 |

  - `remaining` = `quantity − invoicedQuantity`，与订单页同一公式。**实现须把该公式提为 core 中一个共享纯函数**（如 `core/src/contracts/trade-documents.ts` 旁的子路径或既有 domain 工具），页面与范围共用；`use-order-invoicing.ts` 改为调用它，行为不变。若因边界规则无法共用，PR 写明理由并由评审确认，不另写第二份公式。
  - `invoicing` 由同一 TINV-03 规则得出（复用既有函数或已存状态），不另写规则。
- **不发送**：`orderId`、往来单位 `party`（代码与名称）、产品代码与名称、`taxCode`、`lineId`、`commandHash`、`recordedAt`、发票号、发票 id、发票外部单号、贷项单号与贷项 id。验收以独特标记逐项断言适配器所收完整载荷不含这些值，并严格核对上下文键（验收 4）。
- **演示回答**（`infra/src/demo-ai-trade-order.ts`）：说明这是采购还是销售订单、含税合计、开票状态，按行指出尚未开票的数量；`creditedQuantity > 0` 时说明已开票后又开了贷项；`omittedLines > 0` 时说明另有 N 行见页面表格。教学模式开启时说明“订单本身不过账，开票时才确认应收 / 应付与收入 / 存货”“部分开票”与“含税价与不含税价”。中英各一。
- **史诗**：实现 PR 在 [AI 史诗](AI-NATIVE-epic.md) §1 加订单详情行，§2.1 加 `tradeOrder` 白名单行，§4、§5 加 AI-16。

## 冲突域

- core：新 `application/ai-interpret-scopes/trade-order.ts`；`remaining` 共享函数（一处）；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `tradeOrder`）、OpenAPI（只追加）；必要时 CHECK-BOUND-01 拆出的边界数据模块只追加。
- infra：新演示模板 `demo-ai-trade-order.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；新 `infra/test/http/ai-interpret-trade-order.test.ts`；新真实 Chrome 慢测 `infra/test/http/trade-order-interpret-gui.slow.test.ts`；Bench 追加一项 `infra/bench/ai-interpret-trade-order.ts`。
- web：`trade-orders/order-view.tsx`（加操作区一行）；新 `trade-orders/order-interpret-button.tsx`（懒加载）；`use-order-invoicing.ts`（只改为调用共享函数）；解读文案（只追加）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- 不碰：订单录入、保存、开票与贷项流程；订单列表；报价与发票页面；`ai-interpret.css` 与面板组件；教材契约与走查慢测（FAMA-26 的冲突域）；迁移。与 FAMA-26 共同的只追加文件见 FAMA-26 冲突域。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 销售订单部分开票：测试内建两行销售订单（第 1 行 10、第 2 行 5），对第 1 行开票 4；上下文 `side` `sales`、`invoicing` `partial`、`lineCount` 2、`omittedLines` 0；`lines` 两行的 `invoicedQuantity` 4 / 0、`remaining` 6 / 5；`totals` 等于订单读端点各行 `net`、`tax`、`gross` 之和；每行金额与读端点逐值相等（测试写出常数） | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-trade-order.test.ts` |
| 2 | 采购订单与状态：同一夹具的采购订单 `side` `purchase`；未开票 `none`、全部开票 `full`；对已开票行开贷项后 `creditedQuantity` > 0，`remaining` 与订单页对同一订单显示的未开票数量逐行相等，`invoicing` 与订单列表该订单的开票状态列相等 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 截断：12 行订单列出 `lineNo` 1–10、`omittedLines` 2、`lineCount` 12，`totals` 仍为 12 行合计 | HTTP 测试 | Linux CI | 同 1 |
| 4 | 隐私：① 严格键：适配器所收上下文的顶层键集合、`totals` 的键集合（只允许 `net`、`tax`、`gross`）与 `lines` 每个元素的键集合分别**等于**设计白名单（深度比较，不是“包含”）；② 禁发值：夹具给每个可设定的禁发值用独特标记（订单号、往来单位代码与长名称、产品代码与名称、非默认税码、发票号、发票外部单号、贷项单号），不可设定的值（`lineId`、发票 id、贷项 id、`commandHash`、`recordedAt`）测试先从读端点或存储取回原值；断言适配器实际收到的完整载荷文本不含其中任何一个 | HTTP 测试 | Linux CI | 同 1 |
| 5 | 错误：未知订单与他公司订单 404；`orderId` 不合规、多余字段 400 | HTTP 测试 | Linux CI | 同 1 |
| 6 | 共享公式：`remaining` 只有一处实现，页面与范围都调用它；既有订单页测试不改断言、全部通过 | 单元测试 + 既有组件测试 | Linux CI | PR 列出调用点 |
| 7 | 演示回答说明销售 / 采购、开票状态并引用未开票数量（中英各一）；有贷项时提到贷项；教学模式关闭时无“会计原理”；D990 长度表含 `tradeOrder` 的样例与最坏上下文（10 行且 `omittedLines` 90、数量与金额取契约上限、有贷项、含税）× 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 8 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 1 |
| 9 | 界面：✦ 按钮在订单详情顶部操作区、`OrderKpis` 之前；查找结果与保存后的工作区两处都出现；只用键盘可打开与关闭面板，关闭后焦点回到按钮；中英、红绿；缺键测试；“本次发送给 AI 的数据”一行对白名单每个类别各有一处断言（中英；见“可读性”），且含“不含订单号、往来单位、产品、税码与发票号”一句 | 组件测试 | Linux CI | 新增 `web/test/trade-order-interpret.test.tsx` |
| 10 | E2E：新真实 Chrome 慢测，测试内建部分开票的销售订单，只用键盘在订单页查找并打开该订单与 ✦ 解读，面板引用未开票数量并满足 PANEL-01 统一判据；390 px 下订单详情与面板无横溢；用例 ≤ 90 s；文件 ≤ 250 行 | 慢测 | Linux CI | 新增 `trade-order-interpret-gui.slow.test.ts` |
| 11 | 性能：100 行、每行 3 张发票与 1 张贷项的订单，上下文构造 Bench p95 ≤ 1,000 ms | Bench | Linux CI | Bench |
| 12 | 打包：base `948a4c1` 首屏实测等于 153,549 B（否则停下报 TL）；按下表，单项按本 PR 实际 base → head；待合并结果首屏 ≤ 153,699 B | bundle-measure | Linux CI | PR |
| 13 | 独立 QA（D989）：在合并候选 head 上复跑验收 9、10 与 R3，回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- **应用层**：两次主体仓储读取：按公司与订单号读订单（既有订单读取），再以该订单的行 id 调既有 `tradeOrderInvoiced`；不新增仓储方法，不逐行调用。另按 D1014（对 D1008 查询口径的窄例外）允许 2–3 次元数据点查，条件：次数固定、与订单行数无关（无 N+1），测试断言查询次数为常数，PR 正文写明原因；其余验收不变。
- **底层 SQL**（main `948a4c1` 现状，不是新预算）：订单读取沿用既有语句；`tradeOrderInvoiced` 先以一条语句按公司、订单号与行 id 汇总已开票数量（`trade_document_lines_order`），再由 `subtractCredits` 以一条语句按订单批量取贷项（`INDEXED BY trade_credit_lines_source`）。语句条数与订单行数、发票数无关；每条都按公司与订单限域、走既有索引；不做全公司范围扫描、不逐行查询。
- **门槛**：上下文构造 Bench p95 ≤ 1,000 ms（100 行、每行 3 张发票与 1 张贷项，验收 11）；不另设语句条数硬预算。上下文大小有上限（≤ 10 行 + 合计），与订单行数和发票数无关。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏（153,549 B） | 须满足 D454 四条（视同 ±0） |
| 交易订单路由 `src/TradeOrders.tsx` | ≤ +512 B（按钮懒加载，只加入口与共享函数调用） |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板 ≤ +400 B；`_interpret-button.js` ±0；新按钮块单列 |
| 其余路由 | ±0；若因共享块出现非零，按 D1000 先例停下报 TL，不自行放宽 |

## 可读性

- 上下文读取、行摘要（含截断）、合计各为具名函数，每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。
- 面板说明用学员能懂的词，覆盖白名单每个类别：“本次发送给 AI 的数据：订单类型（采购 / 销售）、币种、订单日期、单价是否含税、舍入方式、是否由 AI 起草、不含税 / 税额 / 含税合计、开票状态、总行数；前 10 行的数量、单价、折扣、金额，以及已开票（扣除贷项后）、已贷项、未开票数量；未列出的行数。不含订单号、往来单位、产品、税码与发票号。”英文同构。
- 演示回答先结论后细节：“这是一张销售订单，含税合计 …，已部分开票；第 1 行还有 6 件未开票，第 2 行 5 件未开票。”

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张解读面板（销售部分开票、采购未开票各一）；红绿主题各一张；390 px 一张。

**迁移**：不加。

## 不在范围

- 报价、发票列表与订单列表的 ✦ 入口：后续候选。
- 给 AI 写回任何数据、起草发票或修改订单。
- 发送发票明细、往来单位信用与账龄。

## 设计自查

- 只读，零写入；上下文键严格等于白名单，“不发送”清单逐项以独特标记可测；面板披露覆盖每个类别；未知与他公司 404。
- 上下文大小有上限，与数据量无关；Bench 有明确门槛。
- 未开票数量与开票状态各只有一处规则，页面与 AI 看到的一致。
