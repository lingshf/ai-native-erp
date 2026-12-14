# NAV-01 左侧主菜单信息架构

- 来源：用户需求（TL 转述原话）：“左边的主菜单 现在太多了，你设计一个更好的布局，方便使用，用户可以很好理解，然后找到想要的功能”。设计决定 D1199（PO 提议，TL 授权决定号）。
- 用户既定偏好（TL 确认）：在现有界面上小步改，不重做；美观、简洁；✦ AI 在各模块保持可见。
- 基线：main `dbc9630`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；每片开工与 rebase 时重核，不符时停下报 PO。
- 类型：界面与导航（无迁移、无 API、无新路由；不改任何页面内容）。分 4 片实现（§切片），另有 1 个候选片。独立 QA：**需要**（导航影响所有页面的到达路径）。R3：不涉及（不写账、不打开对话框）。
- 规则 1–37 适用；DoD 沿用当期 Sprint 任务书的“DoD”节。每片 PR 正文第一行写“任务书：`design/tasks/NAV-01-main-menu-ia.md` @ `<main 上的提交>`”（规则 22）。
- 示意图：[nav-ia-mockup.svg](../diagrams/nav-ia-mockup.svg)（现状 / 新布局默认 / 展开专题 / 搜索 / 窄屏五栏）；本文 §图 有新旧分组对应的 mermaid 总览。

## 来由

侧栏现在一次列出 **71 个链接、7 组**（`packages/web/src/app/navigation.ts:16–121`），全部展开、不能折叠（`packages/web/src/app/Sidebar.tsx:41–53`）。链接最小高 36 px（`packages/web/src/theme/shell.css:267–271`），仅链接就 ≥ 71 × 36 = 2,556 px，1440 × 900 的屏幕要滚动约三屏才能看全。

问题不只是数量，还有分法：

1. “总账与结账”一组 28 项（`navigation.ts:57–88`），日常要用的总账明细、期末结账、银行对账单与 20 个教材计算页（折旧方法、租赁负债、每股收益……）混在一起；
2. 分组按技术模块而不是按用户要做的事，例如银行对账单在“总账与结账”里、往来账龄在“贸易往来”里、试算平衡表单独一组；
3. 管理会计 23 项平铺（`navigation.ts:94–119`）；
4. 一年只用几次的“迁移核对”与“运行状态”并排放在最上面（`navigation.ts:18–22`）；
5. 没有搜索。Ctrl+K 打开的是 ✦ AI 命令栏，只生成草稿，不能跳页（`packages/web/src/ai-command/ask-ai-button.tsx:4–22`）。

## 现状（main `dbc9630`）

| # | 事实 | 来源 |
| --- | --- | --- |
| 1 | 菜单数据：`NavGroup { heading: {id,label} \| null; links: NavItem[] }`；`NavItem { to, label, end?, reportSearch? }`；一行一个链接，按显示顺序 | `packages/web/src/app/navigation.ts:3–16` |
| 2 | 7 组：无标题组（运行状态 `/`、迁移核对）`:18`；基础配置 5 `:25`；凭证与业务事件 2 `:35`；贸易往来 10 `:42`；总账与结账 28 `:57`；只读报表 1 `:90`；管理会计 23 `:94` | `navigation.ts` |
| 3 | 侧栏渲染：`<nav aria-label="工作区导航">`；有标题的组是 `role="group" aria-labelledby` 加 `<span id>` 标题；链接是保留 `?company=` 的 `NavLink`；报表链接带快照报表查询串 | `Sidebar.tsx:28–53` |
| 4 | 窄屏把当前链接滚入视野 | `Sidebar.tsx:17–26` |
| 5 | 宽屏侧栏 sticky、纵向滚动；组标题 xs、灰、半粗；当前页底色加 3 px 主色竖条 | `shell.css:242–294`；宽 248 px 见 `docs/user/ui-guide.md:13` |
| 6 | 窄屏（≤ 760 px）：横向滚动条、组标题隐藏、链接最小高 44 px | `shell.css:322–365` |
| 7 | 页面路由：70 条，含通配子路由 `/reports/*`、`/costing-postings/*`、`/bank-statements/*`；`/ledger` 与 `/ledger-reports` 共用一页 | `packages/web/src/app/routes.ts:10–79` |
| 8 | `/reports` 重定向到 `/reports/trial`；`/`（运行状态，含 ✦ 洞察卡）与 `*`（路由不存在提示）在 WorkspaceBody | `packages/web/src/Reports.tsx:119–121`；`packages/web/src/app/WorkspaceBody.tsx:59–76`；`packages/web/src/app/Overview.tsx:75–83` |
| 9 | `main#workspace-main` 可编程聚焦（跳到主内容的目标） | `WorkspaceBody.tsx:46`；`packages/web/src/app/AppBar.tsx:29` |
| 10 | ✦ 入口：顶栏常驻“✦ 问 AI”，Ctrl+K / ⌘K 打开懒加载命令栏 | `ask-ai-button.tsx:4–49` |
| 11 | 偏好存在 `localStorage` 键 `erp.workspace.preferences.v1`，解码严格、失败给可见提示 | `packages/web/src/ui/preferences.ts:14–55` |
| 12 | 组标题文字：`shell.nav.posting`、`shell.nav.trade`、`shell.nav.ledger`、`shell.nav.management` | `packages/web/src/ui/labels.ts:36–39,155–158` |
| 13 | FG32-A 将新增 `/deferral-schedules`“摊销计划 / Deferral schedules”，放在“总账与结账”组 `/costing-postings` 之后 | `design/tasks/FG32-A-deferral-schedules.md:193` |

### 固定导航的测试（实现片须相应修改）

| 测试 | 固定了什么 | 影响片 |
| --- | --- | --- |
| `packages/web/test/App.test.tsx:367`（UI-14） | 中英两种语言下的组名与全部链接顺序 | a |
| `packages/web/test/app-route-table.test.tsx:136–190`；基线 `app-route-table-baseline.ts:422` | 每个链接的组、标签、href、保留公司、报表查询串、`aria-current` | a |
| `packages/web/test/trade-master.test.tsx:183,188,292,370` | 点击侧栏“科目表”（新布局在默认折叠的“设置与迁移”） | b |
| `packages/infra/test/support/trade-gui/scenario/context.ts:162–181`；调用 `part-one.ts:51` `navigate("trade")` | 键盘激活 `nav a[href]`；“贸易主数据”新布局在折叠组 | b |
| `packages/infra/test/http/bank-statements-gui.slow.test.ts:108`（含 390 px，`:47`） | 在 `navigation` 里点“银行对账单”（新布局在默认展开的“日常记账”） | b 须保持通过 |
| `costing-posting-gui.slow.test.ts:91`、`costing-posting-process-gui.slow.test.ts:102`、`support/costing-posting-gui.ts:26` | 点“成本结转过账”（新布局在默认展开的“期末处理”） | b 须保持通过 |
| `trade-quotes.test.tsx:42`、`trade-orders.test.tsx:50,179,933`、`reports.test.tsx:141,308,355` 等 | 按名称点侧栏链接（均在新布局默认展开的组或顶部） | 须保持通过 |

上表为基线 grep 所得（`getByRole("navigation"` 与 `getByRole("link", { name: label(…, <侧栏键>) })`）；实现片以完整测试运行为准，新发现的固定点在 PR 正文补列。教材走查按 URL 打开页面，不经侧栏。

## 设计（产品负责人，D1199）

### §1 分组原则

按“用户这会儿要做什么”分组，组名用业务语言；常用的组默认展开，专题与设置默认折叠。链接文字、路由、`?company=` 保留规则和报表查询串一概不变，只改所属组、组内顺序和组的显示方式。

| 顺序 | 组（中 / 英） | 默认 | 项数 | 内容 |
| --- | --- | --- | --- | --- |
| 0 | （无标题） | 常显 | 1 | 运行状态 `/`：首页，含 ✦ 洞察卡，留在最上面 |
| 1 | 日常记账 / Daily bookkeeping | 展开 | 4 | 凭证、业务事件、银行对账单、银行存款余额调节表 |
| 2 | 采购与销售 / Purchasing and sales | 展开 | 6 | 报价 → 订单 → 发票 → 付款与收款 → 预付贷项纠错 → 库存 |
| 3 | 期末处理 / Period-end | 展开 | 4（+1） | 汇率重估、税结算、成本结转过账、（FG32-A 摊销计划）、期末结账（最后一步放最后） |
| 4 | 报表与查询 / Reports and inquiries | 展开 | 5 | 试算平衡表、总账报表、总账明细、往来未结项与账龄、现金预测 |
| 5 | 财务会计专题 / Financial accounting topics | 折叠 | 22 | 教材专题页，分 4 个二级小标题 |
| 6 | 管理会计 / Management accounting | 折叠 | 23 | 分 4 个二级小标题 |
| 7 | 设置与迁移 / Setup and migration | 折叠 | 6 | 公司、科目表、财务维度、贸易主数据、汇率、迁移核对 |

- 合计 1 + 4 + 6 + 4 + 5 + 22 + 23 + 6 = **71**，与现状一一对应（§2）；FG32-A 合并后为 72。
- 默认可见 20 个链接（FG32-A 后 21）加 7 个组标题，原来是 71 个链接。
- 组名“期末处理”有意不同于链接“期末结账”，避免组名和链接同名。
- “运行状态”不下沉：它是应用的首页（`/`），也是 ✦ 洞察卡所在页（现状 #8）。下沉的是“迁移核对”。
- 教学模式开或关，菜单都不变。专题页本身就是教学内容，用户关闭教学说明后仍可能要用，所以只折叠、不隐藏。

### §2 全量清单与新位置

“现组”按 `navigation.ts` 基线；“二级”只用于组 5、6。默认可见 = 所在组默认展开。

| # | 路由 | 链接（中 / 英，不变） | 现组 | 新组 | 二级 | 默认可见 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `/` | 运行状态 / Runtime status | 无标题 | 0 无标题 | | 是 |
| 2 | `/migration` | 迁移核对 / Migration reconciliation | 无标题 | 7 设置与迁移 | | 否 |
| 3 | `/companies` | 公司 / Companies | 基础配置 | 7 设置与迁移 | | 否 |
| 4 | `/accounts` | 科目表 / Chart of accounts | 基础配置 | 7 设置与迁移 | | 否 |
| 5 | `/dimensions` | 财务维度 / Financial dimensions | 基础配置 | 7 设置与迁移 | | 否 |
| 6 | `/trade` | 贸易主数据 / Trade master data | 基础配置 | 7 设置与迁移 | | 否 |
| 7 | `/fx-rates` | 汇率 / Exchange rates | 基础配置 | 7 设置与迁移 | | 否 |
| 8 | `/journals` | 凭证 / Journals | 凭证与业务事件 | 1 日常记账 | | 是 |
| 9 | `/events` | 业务事件 / Business events | 凭证与业务事件 | 1 日常记账 | | 是 |
| 10 | `/trade-quotes` | 销售报价单 / Sales quotes | 贸易往来 | 2 采购与销售 | | 是 |
| 11 | `/trade-orders` | 采购 / 销售订单 / Purchase and sales orders | 贸易往来 | 2 采购与销售 | | 是 |
| 12 | `/trade-invoices` | 采购与销售发票 / Purchase and sales invoices | 贸易往来 | 2 采购与销售 | | 是 |
| 13 | `/trade-settlements` | 付款与收款 / Payments and receipts | 贸易往来 | 2 采购与销售 | | 是 |
| 14 | `/trade-adjustments` | 预付、贷项与专用纠错 / Advances, credits and corrections | 贸易往来 | 2 采购与销售 | | 是 |
| 15 | `/inventory` | 库存 / Inventory | 贸易往来 | 2 采购与销售 | | 是 |
| 16 | `/inventory-costing` | 存货计价方法对照 / Inventory costing methods | 贸易往来 | 5 财务会计专题 | 资产 | 否 |
| 17 | `/inventory-write-down` | 存货跌价准备 / Inventory write-down (lower of cost and NRV) | 贸易往来 | 5 财务会计专题 | 资产 | 否 |
| 18 | `/trade-reports` | 往来未结项与账龄 / Trade open items and ageing | 贸易往来 | 4 报表与查询 | | 是 |
| 19 | `/cash-forecast` | 现金预测 / Cash forecast | 贸易往来 | 4 报表与查询 | | 是 |
| 20 | `/ledger-reports` | 总账报表 / Ledger reports | 总账与结账 | 4 报表与查询 | | 是 |
| 21 | `/ledger` | 总账明细 / General ledger | 总账与结账 | 4 报表与查询 | | 是 |
| 22 | `/tax-settlements` | 税结算 / Tax settlement | 总账与结账 | 3 期末处理 | | 是 |
| 23 | `/fx-revaluations` | 汇率重估 / FX revaluation | 总账与结账 | 3 期末处理 | | 是 |
| 24 | `/period-close` | 期末结账 / Period close | 总账与结账 | 3 期末处理（组末） | | 是 |
| 25 | `/bank-reconciliation` | 银行存款余额调节表 / Bank reconciliation | 总账与结账 | 1 日常记账 | | 是 |
| 26 | `/bank-statements` | 银行对账单 / Bank statements | 总账与结账 | 1 日常记账 | | 是 |
| 27 | `/bad-debt-allowance` | 坏账准备（账龄分析法） | 总账与结账 | 5 财务会计专题 | 收入、所得税与坏账 | 否 |
| 28 | `/profit-appropriation` | 利润分配与留存收益 | 总账与结账 | 5 财务会计专题 | 负债与权益 | 否 |
| 29 | `/deferred-tax` | 所得税费用与递延所得税 | 总账与结账 | 5 财务会计专题 | 收入、所得税与坏账 | 否 |
| 30 | `/equity-method` | 长期股权投资（权益法） | 总账与结账 | 5 财务会计专题 | 金融工具与长期投资 | 否 |
| 31 | `/consolidation-elimination` | 合并抵销（工作底稿） | 总账与结账 | 5 财务会计专题 | 金融工具与长期投资 | 否 |
| 32 | `/lease-liability` | 租赁负债（承租人） | 总账与结账 | 5 财务会计专题 | 负债与权益 | 否 |
| 33 | `/debt-investment` | 债权投资（摊余成本） | 总账与结账 | 5 财务会计专题 | 金融工具与长期投资 | 否 |
| 34 | `/fvoci-debt` | 其他债权投资（FVOCI） | 总账与结账 | 5 财务会计专题 | 金融工具与长期投资 | 否 |
| 35 | `/fair-value-investment` | 交易性金融资产与 FVOCI 权益 | 总账与结账 | 5 财务会计专题 | 金融工具与长期投资 | 否 |
| 36 | `/expected-credit-loss` | 债权投资减值（三阶段） | 总账与结账 | 5 财务会计专题 | 金融工具与长期投资 | 否 |
| 37 | `/bond-payable` | 可转换公司债券（发行方） | 总账与结账 | 5 财务会计专题 | 金融工具与长期投资 | 否 |
| 38 | `/fixed-asset-depreciation` | 固定资产折旧方法 | 总账与结账 | 5 财务会计专题 | 资产 | 否 |
| 39 | `/revenue-recognition` | 收入确认五步法 | 总账与结账 | 5 财务会计专题 | 收入、所得税与坏账 | 否 |
| 40 | `/intangible-assets` | 无形资产与研发支出 | 总账与结账 | 5 财务会计专题 | 资产 | 否 |
| 41 | `/earnings-per-share` | 每股收益 | 总账与结账 | 5 财务会计专题 | 负债与权益 | 否 |
| 42 | `/provisions` | 预计负债 | 总账与结账 | 5 财务会计专题 | 负债与权益 | 否 |
| 43 | `/borrowing-costs` | 借款费用 | 总账与结账 | 5 财务会计专题 | 资产 | 否 |
| 44 | `/government-grants` | 政府补助 | 总账与结账 | 5 财务会计专题 | 资产 | 否 |
| 45 | `/investment-property` | 投资性房地产 | 总账与结账 | 5 财务会计专题 | 资产 | 否 |
| 46 | `/asset-group-impairment` | 资产组减值 | 总账与结账 | 5 财务会计专题 | 资产 | 否 |
| 47 | `/costing-postings` | 成本结转过账 / Cost postings | 总账与结账 | 3 期末处理 | | 是 |
| 48 | `/reports/trial` | 试算平衡表 / Trial balance | 只读报表 | 4 报表与查询（组首） | | 是 |
| 49–71 | `/management/*` 共 23 项 | 不变 | 管理会计 | 6 管理会计 | 见下 | 否 |
| FG32 | `/deferral-schedules` | 摊销计划 / Deferral schedules | （FG32-A：总账与结账） | 3 期末处理，成本结转过账之后、期末结账之前 | | 是 |

英文标签见 `labels.ts`，表中 #27–46 只列中文以省篇幅，英文同样不变。

**组内顺序**（实现与测试以此为准）：

- 1 日常记账：凭证、业务事件、银行对账单、银行存款余额调节表。
- 2 采购与销售：#10、11、12、13、14、15。
- 3 期末处理：汇率重估、税结算、成本结转过账、（摊销计划）、期末结账。
- 4 报表与查询：试算平衡表、总账报表、总账明细、往来未结项与账龄、现金预测。
- 5 财务会计专题，四个二级小标题：
  - 资产 / Assets（8）：固定资产折旧方法、无形资产与研发支出、投资性房地产、资产组减值、存货计价方法对照、存货跌价准备、借款费用、政府补助；
  - 金融工具与长期投资 / Financial instruments and investments（7）：债权投资（摊余成本）、其他债权投资（FVOCI）、交易性金融资产与 FVOCI 权益、债权投资减值（三阶段）、可转换公司债券（发行方）、长期股权投资（权益法）、合并抵销（工作底稿）；
  - 负债与权益 / Liabilities and equity（4）：租赁负债（承租人）、预计负债、利润分配与留存收益、每股收益；
  - 收入、所得税与坏账 / Revenue, income tax and bad debts（3）：收入确认五步法、所得税费用与递延所得税、坏账准备（账龄分析法）。
- 6 管理会计，四个二级小标题：
  - 成本计算 / Costing（8）：作业成本法、分步法（约当产量）、分批法、辅助生产费用分配、联产品成本分配、变动成本法与完全成本法、标准成本差异、高低点法；
  - 预算与规划 / Budgeting and planning（6）：预算与实际、弹性预算、现金预算、资本预算、加权平均资本成本、经济订货量；
  - 决策分析 / Decision analysis（6）：本量利分析、多产品本量利、特殊订单决策、自制或外购决策、亏损产品是否停产、限制资源下的产品组合；
  - 业绩评价 / Performance evaluation（3）：分摊与部门损益、投资中心业绩评价：投资报酬率与剩余收益、转移定价：利润中心之间的内部价格。
- 7 设置与迁移：公司、科目表、财务维度、贸易主数据、汇率、迁移核对。

**不在菜单、靠上级到达的路由**（可达性测试的“文档化父项”）：

| 路由 | 从哪里到达 |
| --- | --- |
| `/reports` | 重定向到 `/reports/trial`（现状 #8） |
| `/reports/ledger/:code` | 试算平衡表行链接（`packages/web/src/reports/trial-table.tsx:60`） |
| `/costing-postings/new`、`/costing-postings/:runId` | 成本结转过账列表（`packages/web/src/costing-posting/run-list.tsx:37,74`） |
| `/bank-statements/import`、`/bank-statements/:id` | 银行对账单列表（`packages/web/src/bank-statement/statement-list.tsx:56`；`bank-shared.tsx:141`） |
| `*` | 路由不存在提示 |

### §3 折叠、记忆与当前组

- 组 1–7 的标题改为折叠按钮：`<button type="button" aria-expanded aria-controls>`，文字前有 ▾ / ▸（装饰性，`aria-hidden`）。折叠时在右侧显示项数（如“22”），并与组名一起朗读，如“财务会计专题，22 项”。组容器仍是 `role="group"`，由该按钮的文字命名。
- 折叠的组不渲染其链接，链接不在 Tab 顺序里。
- 二级小标题是不可折叠的普通标题（嵌套的 `role="group"` 加 `aria-labelledby`），外观同现在的组标题。
- **当前组**：路由变化时，若当前页所属组是折叠的，就在内存中展开它，不写入存储。用户之后仍可手动收起。
  - 当前页所属组由 `navOwner(pathname)` 判定，见 §9。
  - `aria-current` 的规则不变（`NavLink`）。
- **记忆**：每次用户切换折叠都写入 `localStorage` 键 `erp.workspace.nav.v1`。值为 `{"v":1,"expanded":[组 id…],"favorites":[路由…],"recent":[路由…]}`，后两项见 §6。
  - 解码严格：未知的组 id 或路由丢弃；解析失败或形状不符时整体回到默认。
  - 读写失败都静默回到默认，不显示提示。这些只是导航便利，与偏好不同（现状 #11）。
- **默认**（没有存储，或存储无效）：组 1–4 展开，组 5–7 折叠。
- 无标题组（运行状态）不可折叠。

### §4 窄屏（≤ 760 px）

- 仍是现有的横向滚动条（现状 #6）。组标题按钮显示为“芯片”（圆角、浅底），折叠的组只显示芯片，展开的组在芯片后跟它的链接。二级小标题在窄屏隐藏，同现状组标题。
- 芯片与链接最小高都是 44 px。当前链接自动滚入视野的行为保留（现状 #4）。
- 折叠状态与宽屏共用同一份存储。
- 搜索框（§5）在窄屏位于横向条上方，占满一行。

### §5 菜单搜索

- 侧栏顶部有一个 `<input type="search">`，可见占位“搜索菜单…”/“Search menu…”，`aria-label` 相同，`aria-keyshortcuts="/"`，右侧有“/”键帽提示（装饰性）。
- **“/” 快捷键**：同时满足以下条件时，按“/”聚焦搜索框并阻止输入“/”：
  - 焦点不在 `input`、`textarea`、`select` 或 `[contenteditable]` 中；
  - 没有打开的模态对话框（`[aria-modal="true"]` 或 `dialog[open]`）；
  - 没有按修饰键。
- **匹配**：查询去掉首尾空格后，若为空，显示正常菜单。否则把查询和候选都做 NFKC、转小写、去空白，按子串匹配。
  - 候选包括：每个链接的中文标签、英文标签（两种语言都参与，与界面语言无关）、所在组名，以及别名表。
  - 别名表放在懒加载 chunk，每个路由 ≤ 4 个、合计 ≤ 160 个。PR 正文附全表，由 PO 复核。别名表必须含下列例子，它们也是 AC3 的用例：
    - 记账、分录 → 凭证；
    - 应收、应付、AR、AP → 采购与销售发票；
    - 核销 → 付款与收款；
    - 汇兑损益 → 汇率重估；
    - 关账、月结 → 期末结账；
    - TB → 试算平衡表；
    - 流水 → 银行对账单；
    - 账龄 → 往来未结项与账龄；
    - 折旧 → 固定资产折旧方法；
    - WACC → 加权平均资本成本。
- **结果**：有查询时，结果替换组列表，显示为平铺链接，每项右侧是所在组名（次要色）。另有一个 `role="status"` 区域朗读“搜索结果（n）”。
  - 排序：标签以查询开头 > 标签包含查询 > 只命中组名或别名。同一档内按菜单顺序。
  - 结果链接与普通菜单链接相同：保留 `?company=`，报表链接带报表查询串。
- **键盘**：
  - Enter：打开第一项，清空查询，焦点移到 `#workspace-main`（现状 #9）；
  - ↓：焦点移到第一项结果，之后按 Tab 移动；
  - Esc：清空查询，焦点留在搜索框。
- **无结果**：显示“没有匹配的页面。”，下面是按钮“✦ 问 AI：<查询>”，按下后打开现有命令栏并预填这句话。
  - 命令栏须保持单例、懒加载；关闭后焦点回到搜索框。
  - AI 未配置时，命令栏照现状显示设置指引，本项不改。
  - 实现方式由开发定，例如命令栏增加可选的初始文字参数，侧栏通过顶栏按钮提供的打开函数调用它。不得复制第二个命令栏。

### §6 收藏与最近使用

- **收藏**：顶栏在“✦ 问 AI”左侧加一个切换按钮。
  - 可访问名固定为“收藏此页”/“Add page to favourites”，状态用 `aria-pressed` 表达；外观 ☆ / ★ 加文字，窄屏只显示图标。
  - 只在当前页有 `navOwner` 时显示；`/` 也可以收藏。
  - 最多 20 项，按加入顺序排列；满 20 项后按钮禁用，`title` 说明上限。
  - 侧栏在搜索框下方显示“收藏 / Favourites”组：有收藏时才显示，默认展开，可折叠，状态记入 §3 的存储。
- **最近使用**：每次路由变化，把 `navOwner` 对应的菜单路由放到最前，去重，最多保留 5 个，不记录 `/`。
  - 侧栏“最近使用 / Recent”组在收藏组之后，有记录才显示，默认折叠，可折叠。
- 收藏组、最近组的链接与原菜单链接规则相同。同一路由可以同时出现在收藏、最近和原组里；这三处的链接都会带 `aria-current`，这是 `NavLink` 的现状行为，不额外处理。
- 不提供清空入口。清除浏览器站点数据即可清空；`docs/user/ui-guide.md` 写明这一点。

### §7 ✦ AI 可见性

- 顶栏“✦ 问 AI”与 Ctrl+K 不变（现状 #10），在所有宽度、所有页面都可见。
- 搜索无结果时给出 ✦ 入口（§5），把“找不到页面”转成“用自然语言描述要做的事”。
- 各页面上的 ✦ 解读按钮不受影响。

### §8 无障碍、双语与主题

- 全键盘可用：Tab 依次经过搜索框、收藏 / 最近组、组按钮和展开组内的链接。“/”快捷键见 §5。
- 读屏：`nav` 名称仍为“工作区导航”。组按钮朗读组名、展开状态和项数；搜索结果数通过 `role="status"` 朗读。
- 中英：所有新文字都有中英两版，放在侧栏所在的入口词典（D1066：侧栏键留在入口 chunk）。旧组名键 `shell.nav.posting`、`shell.nav.trade`、`shell.nav.ledger` 若不再被引用就删除；`shell.nav.management` 继续用于组 6；`reports.group` 仍是报表页标题（`packages/web/src/reports/report-period-header.tsx:26`、`snapshot-unconfigured.tsx:8`），保留；`master.group` 在基线上只被侧栏引用（`navigation.ts:25`），不再使用后删除。PR 附 `git grep -n` 证明。
- 红绿主题：只用现有色彩 token（`--color-surface-alt`、`--color-text-muted`、`--color-primary-soft` 等），不新增颜色。展开和折叠用 ▾ / ▸ 加 `aria-expanded` 区分，不靠颜色。
- 英文组名在 248 px 侧栏内不截断，长名允许折行。

### §9 不变量

- 每个 `routes.ts` 页面路由（去掉 `/*`）、`/` 和 `/reports`，要么是某个菜单链接的 `to`，要么在 §2“不在菜单”表中有文档化的父项。
- 菜单路由无重复。每个菜单链接打开后都不显示“路由不存在”。
- `navOwner(pathname)` 的判定：
  - `pathname` 等于某链接的 `to`，或以 `to + "/"` 开头时取该链接，多个匹配取最长的那个；
  - `/` 只做精确匹配；
  - `/reports` 与 `/reports/…` 归“试算平衡表”。
- `NavLink` 的 `end`、`keep`、`reportSearch` 逻辑不变（现状 #3）。

## 图

新旧分组对应（数字为链接数）：

```mermaid
flowchart LR
  subgraph 现状["现状：7 组 71 项，全部展开"]
    O0["无标题 2<br>运行状态、迁移核对"]
    O1["基础配置 5"]
    O2["凭证与业务事件 2"]
    O3["贸易往来 10"]
    O4["总账与结账 28"]
    O5["只读报表 1"]
    O6["管理会计 23"]
  end
  subgraph 新布局["新布局：搜索 + 收藏 + 最近 + 8 组"]
    N0["运行状态 1（首页）"]
    N1["日常记账 4 ▾"]
    N2["采购与销售 6 ▾"]
    N3["期末处理 4+FG32 ▾"]
    N4["报表与查询 5 ▾"]
    N5["财务会计专题 22 ▸<br>资产 8 · 金融工具 7 · 负债权益 4 · 收入税坏账 3"]
    N6["管理会计 23 ▸<br>成本 8 · 预算 6 · 决策 6 · 业绩 3"]
    N7["设置与迁移 6 ▸"]
  end
  O0 -- 运行状态 1 --> N0
  O0 -- 迁移核对 1 --> N7
  O1 -- 5 --> N7
  O2 -- 2 --> N1
  O3 -- 报价至库存 6 --> N2
  O3 -- 账龄、现金预测 2 --> N4
  O3 -- 存货计价、跌价 2 --> N5
  O4 -- 银行 2 --> N1
  O4 -- 税、汇率重估、成本结转、结账 4 --> N3
  O4 -- 总账报表、明细 2 --> N4
  O4 -- 教材专题 20 --> N5
  O5 -- 试算 1 --> N4
  O6 -- 23 --> N6
  F["FG32-A 摊销计划"] -.-> N3
```

（▾ 默认展开，▸ 默认折叠。）界面示意见 [nav-ia-mockup.svg](../diagrams/nav-ia-mockup.svg)：A 现状、B 新布局默认（1440 宽）、C 展开“财务会计专题”（当前页自动展开）、D 搜索与 ✦ 兜底、E 窄屏 390 宽。示意图只表达布局，颜色和尺寸以本文与现有 token 为准。

## 切片

顺序 a → b → c → d，每片一个 PR，前一片合并后再开下一片。每片都不改页面内容、路由或 API。

### NAV-01a 分组重排与可达性测试

范围：

- 按 §1、§2 改 `navigation.ts` 的数据，给组 5、6 增加二级小标题；
- 新增组名与小标题标签；
- `Sidebar.tsx` 渲染二级小标题；
- 本片**不加折叠**，所有组都展开；
- 更新 UI-14 与 APP-ROUTES-01 两处侧栏基线；
- 更新 `docs/user/ui-guide.md`：侧栏描述与历史条目。

| AC | 内容 | 证据 |
| --- | --- | --- |
| a1 | 中英两种语言下，组、二级小标题、链接的顺序与 §1、§2 完全一致；共 71 个链接（FG32-A 已合并时为 72，摊销计划位于成本结转过账与期末结账之间） | `App.test.tsx` UI-14 更新；`app-route-table-baseline.ts` 侧栏数组更新 |
| a2 | **可达性测试**（新，放进现有的 `app-route-table.test.tsx`）：§9 第一条，以及每个菜单链接 `href` 渲染的页面不是路由不存在提示；断言不得从 `src/app/*` 读取期望值，而是写在基线里（同该文件 `:2` 的约定） | 测试 `path:line`；反例：故意删一个菜单项时测试失败（PR 附本地失败输出） |
| a3 | 每个链接的 href、保留公司、报表查询串、`aria-current` 都与基线一致（只是换了组） | `app-route-table.test.tsx:148–190` 全部通过 |
| a4 | 组与二级小标题的读屏名称正确（`role="group"` 的名称为组名、小标题名） | 组件测试 |
| a5 | 现有慢测、教材走查不改即通过 | Full 绿 |

### NAV-01b 折叠、记忆、当前组与窄屏芯片

范围：§3、§4；按“固定导航的测试”表修改须先展开组的测试。

| AC | 内容 | 证据 |
| --- | --- | --- |
| b1 | 无存储时，组 1–4 展开，组 5–7 折叠；折叠组的链接不在 DOM 中；按钮的 `aria-expanded` 与 `aria-controls` 正确 | 组件测试 |
| b2 | 切换后写入 `erp.workspace.nav.v1`，刷新后保持；以下情况都回到默认且不报错：存储损坏、未知组 id、`getItem` 抛错、`setItem` 抛错 | 组件测试 4 个反例 |
| b3 | 直接打开折叠组内的页面（如 `/management/cvp`、`/accounts`）时，该组展开且当前链接有 `aria-current`；存储不因此改变 | 组件测试 |
| b4 | `/bank-statements/import`、`/costing-postings/new`、`/reports/ledger/1100` 归属正确（§9 `navOwner`） | 单元测试 |
| b5 | 只用键盘（Tab / Enter / Space）可以展开组并打开组内链接；Trade GUI 的 `navigate("trade")` 改为先用键盘展开“设置与迁移”，仍不用鼠标 | `context.ts` 修改与慢测通过 |
| b6 | 390 px：组为芯片，折叠组只有芯片，芯片与链接高 ≥ 44 px，页面无横向溢出；`bank-statements-gui.slow.test.ts` 的 390 px 流程不改即通过 | 慢测通过；中文红、英文绿各一张 390 px 截图 |
| b7 | 1440 px 中文红、英文绿各一张默认侧栏截图，与示意图 B 的结构一致 | PR 附图 |

### NAV-01c 菜单搜索与 ✦ 兜底

范围：§5；别名表与匹配函数放在懒加载 chunk，首次聚焦搜索框时加载。

| AC | 内容 | 证据 |
| --- | --- | --- |
| c1 | “/”在满足 §5 条件时聚焦搜索框；在输入框、文本域、下拉框、可编辑区域内，或模态对话框打开时，“/”按原样输入，不聚焦 | 组件测试，逐条反例 |
| c2 | 中文“汇率”得到“汇率”“汇率重估”两项，次序与组名正确；英文“ledger”命中“总账报表”“总账明细”；查询大小写、全角半角、空白不影响结果 | 单元测试 |
| c3 | §5 列出的每个别名例子都命中对应页面；别名表每路由 ≤ 4 个、合计 ≤ 160 个 | 单元测试遍历；PR 附全表 |
| c4 | Enter 打开第一项、清空查询，焦点在 `#workspace-main`；↓ 与 Esc 的行为符合 §5；结果数由 `role="status"` 朗读 | 组件测试 |
| c5 | 无结果时显示 ✦ 按钮，按下后打开现有命令栏并预填查询；AI 关闭时显示现有设置指引；关闭命令栏后焦点回到搜索框；页面上始终只有一个命令栏 | 组件测试；1440 px 截图中英各一 |
| c6 | 搜索结果链接保留公司与报表查询串 | 组件测试 |

### NAV-01d 收藏与最近使用

范围：§6。

| AC | 内容 | 证据 |
| --- | --- | --- |
| d1 | 顶栏切换按钮的可访问名固定，`aria-pressed` 随状态变化；无 `navOwner` 时不显示；第 21 项被拒，按钮禁用并有 `title` 说明 | 组件测试 |
| d2 | 收藏组只在有收藏时显示，按加入顺序排列，可折叠，状态写入存储；刷新后保持 | 组件测试 |
| d3 | 最近使用：去重、最多 5 项、不记 `/`、子路由记为它的菜单项（如 `/bank-statements/import` → 银行对账单） | 单元测试 |
| d4 | 390 px 下收藏按钮只显示图标且有可访问名；顶栏不横向溢出（中英、红绿） | 慢测或截图 |
| d5 | 同一路由出现在收藏、最近与原组时，三处的链接都可用，且都带 `aria-current` | 组件测试 |

### 候选（不随本任务派发）：NAV-01e 命令栏页面跳转

在 Ctrl+K 命令栏里列出“跳转到页面”的本地匹配，复用 NAV-01c 的匹配 chunk，并要求在 AI 未配置时也能用。命令栏现在在 AI 未配置时只显示设置指引（现状 #10），这需要另做设计，届时单独提议决定号。

### 每片共同要求

- 测试文件只在现有文件中增减；确需新文件时登记分片权重（`node scripts/ci.ts weights-check`），并按规则 37 设计在 10 s 以内。
- 教材走查（`textbook-walkthrough-*`）按 URL 打开页面，本任务不应触及；若有改动，须在 PR 中说明原因。
- 请求评审时附最终 head 的 Linux bundle 原始数据（规则 8）。

## 预期 bundle 增长

侧栏、顶栏和组名标签都在入口 chunk（D1066），所以本任务主要增加首屏。基线：FG26-C 实测 152,652 B（[D1196](FG26-bank-statement-reconciliation.md)）；FAMA-56 的 PR 正文报首屏 +100 B；FG32-A 预算 ≤ +130 B。每片开工前，先在实际 base 上跑一次 `bundle-measure`；若该片预算超过当时的剩余空间（绝对上限 154,700 B，[S65.md:17](S65.md)），停下报 TL。

| 片 | 首屏（gzip） | 懒加载 chunk | 其他路由 |
| --- | --- | --- | --- |
| a | ≤ +350 B：约 14 组 / 小标题 × 中英标签，加小标题渲染；减去删除的旧组名 | — | ±0 |
| b | ≤ +600 B：折叠状态、存储编解码、`navOwner`、芯片 CSS | — | ±0 |
| c | ≤ +350 B：搜索框、“/”监听、懒加载入口、无结果文案 | 新 `nav-search` chunk ≤ 2,560 B（匹配函数加别名表）；命令栏 chunk ≤ +200 B（预填参数） | ±0 |
| d | ≤ +450 B：收藏按钮、两个组、最近记录 | — | ±0 |
| 合计 | ≤ +1,750 B | | |

- 四片合计后，剩余空间会降到 S65 记录的 1,024 B 触发线以下（D1076 ④）。这一点在派发前提请 TL 决定：在 a 之前或 b 之后安排一次首屏瘦身，或者接受。PO 建议在 c 之前安排。
- 每片只允许列出的 chunk 变化。路由 chunk 可能因入口模块拆分而缩小，届时用 `--chunk <routeKey>=+0` 配合 `--route <routeKey>=+0` 表达（见 `scripts/measure/README.md`）。

## 性能考虑

- 搜索最多扫描 72 个链接加 ≤ 160 个别名，每次按键线性匹配，不做防抖。
- 存储每次切换写一次，值 < 2 KB。
- 不设新的耗时阈值；既有 Full 和 Bench 不应退化。

## 冲突域

- **专属文件**：`packages/web/src/app/navigation.ts`、`Sidebar.tsx`；新增的 `nav-state.ts` 与 `nav-search.ts`（名称由开发定）；`shell.css` 的侧栏段（`:242–294`、`:322–365`）。
- **共享文件**：
  - `labels.ts`：只追加；删除旧组名键须附 grep；
  - `AppBar.tsx`、`ask-ai-button.tsx`、`command-bar.tsx`：c、d 两片；
  - `App.test.tsx` UI-14、`app-route-table*.ts`；
  - `trade-gui/scenario/context.ts`；
  - `docs/user/ui-guide.md`。
- **FG32-A（开发中，2a3e6fdd）**：它在 `navigation.ts` 和侧栏基线里新增 `/deferral-schedules`。规则是**后合并的一方负责放置**：
  - FG32-A 先合并：NAV-01a 把摊销计划放进“期末处理”，位于成本结转过账与期末结账之间；
  - NAV-01a 先合并：FG32-A rebase 后放进同一位置。FG32-A 任务书 §11“导航‘总账与结账’组”的写法由 D1199 取代，其他内容不变。
  - 两方都在 PR 正文写明实际落位。TL 派发 NAV-01a 前须告知 FG32-A 开发。
- **其他新增页面的任务**：NAV-01a 合并后，新页面按 §1 的原则选组；拿不准时问 PO。
- **不碰**：任何页面组件、路由表的路径与懒加载映射（`routes.ts`、`lazy-pages.ts`）、API、迁移、✦ 解读范围、教材目录与走查。

## 不在范围

- 改链接文字或路由。
- 按角色或权限隐藏菜单（单用户、无登录）。
- 跟随教学开关显隐菜单。
- 拼音匹配。
- 拖动排序收藏。
- 跨设备同步菜单状态。
- 命令栏页面跳转（候选 NAV-01e）。

## 证据要求

- 每片 PR 正文：
  - 本片 AC 与测试 `path:line` 的对应表；
  - 1440 px 与 390 px 截图（中文红、英文绿）；
  - bundle 原始数据；
  - 被修改的既有测试清单，每项写明原因（只能是“须先展开组”或“组名或顺序变化”）。
- 独立 QA：用键盘从首页到达 §2 中每一组里的一个页面，从搜索到达一个折叠组的页面，并检查 390 px 布局。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1199 | NAV-01 左侧主菜单信息架构：<br>① 按任务分为 无标题（运行状态）/ 日常记账 / 采购与销售 / 期末处理 / 报表与查询 / 财务会计专题 / 管理会计 / 设置与迁移；前 4 组默认展开，后 3 组折叠，专题与管理会计各有 4 个二级小标题；71 项逐项落位见 §2，链接文字、路由、保留公司与报表查询串不变；运行状态留顶，迁移核对移入设置与迁移；教学开关不影响菜单；<br>② 组可折叠，状态存 `erp.workspace.nav.v1`（损坏或读写失败静默回默认）；当前页所属组只在内存中自动展开；窄屏组为 44 px 芯片；<br>③ 侧栏搜索：“/”聚焦，中英标签、组名与懒加载别名表子串匹配，Enter 打开第一项，无结果时给“✦ 问 AI”并预填命令栏；<br>④ 顶栏“收藏此页”（≤ 20 项）与最近使用（5 项，不记 `/`）；<br>⑤ 不变量：每条页面路由要么在菜单中，要么有文档化父项，由可达性测试守护；<br>⑥ 分 a–d 四片，首屏预算 +350 / +600 / +350 / +450 B，`nav-search` chunk ≤ 2,560 B，命令栏 chunk ≤ +200 B；合计会把剩余空间降到 1,024 B 触发线以下，派发前由 TL 决定是否先瘦身；<br>⑦ 与 FG32-A 后合并者放置：摊销计划进“期末处理”，位于成本结转过账与期末结账之间，取代 FG32-A §11 的组名；命令栏页面跳转为候选 NAV-01e | 设计（PO 提议） | 用户需求原话（本文头部）；D721；D982；D1066；D1076；D1196；D1197 |
