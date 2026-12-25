# UI-23：站点图标与菜单图标

- 来源：用户直接要求（TL 转达，原话）：“design a icon for the site and each menu item. meaningful and clear”。预览已经 TL 发给用户确认；TL 按 PO 建议裁定三项：菜单项 20 px、分组与小标题 16 px、窄屏标签条显示图标。本任务书的设计决定为 **D1292（PO 提议；TL 已裁定上述三项，其余内容随 #1142 评审合并）**。
- 基线：main `f0d222d`（`f0d222dacf2b47347314cb302f69eb95f2df8244`，#1140 合并后）。本文分支 `docs-ui23-icons` 不改 `packages/` 与 `scripts/`。凡描述现有代码的句子都附 `f0d222d` 上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核**，不符时停下报 PO。
- 开工前 PR 正文第一行写“任务书：`design/tasks/UI-23-site-and-nav-icons.md` @ `<main 上的提交>`”（规则 22）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1230、D1231 与 D1253 ①（适用项见“真实 Chrome 自查”）。
- 本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 只加图标：不加迁移，不改契约、路由、菜单顺序、文案键、搜索匹配、收藏 / 最近与折叠状态的逻辑。不引入新依赖。独立 QA：**需要**（理由见“验收”）。
- **分两片，各一个 PR**：UI-23a 菜单图标 → UI-23b 站点图标（a 合并后开工；两片共用新模块）。排期与人员由 TL 定。

## 背景

- **现状没有任何图标**：`packages/web/src` 下没有 `<svg>`，`package.json` 不含图标库。菜单只有文字：链接是 `<NavLink>{t(labelOf(item))}</NavLink>`（`app/Sidebar.tsx:53–57`），分组标题是折叠按钮（`:87–97`，▾ / ▸ 来自 `theme/shell.css:315–320` 的 `::before`），小标题是 `<span id>`（`Sidebar.tsx:63–70`），收藏与最近使用两个列表借用分组的写法（`:36–41`）。
- **站点标识**：顶栏左侧 `<span className="brand-mark" aria-hidden="true">` 内放三个 `<span />` 画成三道横线（`app/AppBar.tsx:43–47`，样式 `theme/shell.css:43–62`）；favicon 是 `packages/web/public/favicon.svg`（16 × 16 深灰圆角方块加三道白线），由 `packages/web/index.html:6` 引用，`packages/infra/test/http/favicon.test.ts:14–39` 守护引用与 gzip ≤ 1,024 B。两者都没有体现 “AI native”。
- **菜单规模**（`app/navigation.ts:25` 起）：88 个菜单项（含 #1140 新增的 `/management/stock-valuation`，`:154`）、7 个分组、8 个小标题；另有“收藏”“最近使用”两个列表标题。共 **105 个菜单图标 + 1 个站点图标**。
- 主题只有专业红与清新绿两套（`theme/tokens.css:85–106`），没有深色主题；“深浅色都清楚”指浅底侧栏与深色顶栏（`--color-appbar` `#6e1323` / `#153f2d`，`:92`、`:104`）两种底色。

## 方案比较

| 方案 | 结论 | 理由 |
| --- | --- | --- |
| (a) 新模块内联 SVG 路径 + 一个小组件 | **采用** | 不加依赖；每个图标一条 `<path>`，`currentColor` 随主题与状态变色；首屏约 +5.3 KB gzip，在 154,700 B 硬上限内余量充足（见“首屏与 bundle”） |
| (b) 引入图标库（如 lucide-react） | 不采用 | 新依赖需用户批准；财务专用含义（核销、计提、摊销、科目映射等）库里没有，仍要自画，风格会混杂 |
| (c) `public/` 下 SVG sprite，`<use href>` 引用 | 不采用 | 多一次请求，首次绘制时图标晚到造成闪烁；离线 / 文件协议下引用路径易出错；收益只是首屏少约 5 KB |
| (d) 图标懒加载 | 不采用 | 菜单是首屏常驻内容，懒加载必然先无图标再出现，造成版面跳动 |
| (e) 只给分组加图标 | 不采用 | 用户要求“each menu item” |

## 设计

### 图形规范（全部图标共同遵守）

1. **24 × 24 网格**，`viewBox="0 0 24 24"`；图形落在 2–22 之间（留 2 px 安全边，个别箭头可到 1.5 / 22.5）。
2. **线性**：每个菜单图标**恰好一条** `<path>`，`fill="none"`、`stroke="currentColor"`、`stroke-linecap="round"`、`stroke-linejoin="round"`。实心点用零长度线段（`h.01`）画，不用填充。
3. **描边粗细**：20 px 显示时 `stroke-width="1.75"`（实际约 1.46 px）；16 px 显示时 `2`（实际约 1.33 px），两档视觉粗细一致。
4. **✦ 只属于 AI**：菜单图标中不出现 ✦ 或四角星形；五角星只用于“收藏”（与顶栏 ☆ 收藏按钮同义，NAV-01d）。站点图标右上角的四角星表示“AI native”，不在任何菜单图标中复用。
5. **含义优先**：每个图标画的是财务人员熟悉的实物或单据（凭证、发票、印章、天平、日历、试算表、T 型账等），同组内互相区分；同一概念跨页同形（如“发票”底形用于采购 / 销售发票，“日历”底形用于期末类）。

### 站点图标

- 圆角方块（`rect x=1 y=1 width=22 height=22 rx=5`）内三道横线 `M6.5 8.5h5M6.5 12.5h11M6.5 16.5h8`（`stroke-width=2`，圆头），代表“账页 / 分录行”，沿用现有三道线的识别度；右上角一个实心四角星 `M16.5 4.5Q16.5 8 20 8Q16.5 8 16.5 11.5Q16.5 8 13 8Q16.5 8 16.5 4.5Z`，代表 AI。
- **favicon**：方块 `#1d232b`（与 `--color-text` 同值，`tokens.css:61`），线与星为白色；文件内容见 [`UI-23-evidence/favicon.svg`](UI-23-evidence/favicon.svg)（321 B）。白对 `#1d232b` 对比度 15.82 : 1。
- **顶栏标识**：同一图形以内联 SVG 渲染为 28 px，方块用 `var(--color-on-appbar)`（白），线与星用 `var(--color-appbar)`，与现有 `.brand-mark` 配色一致（`shell.css:43–62`），红绿主题自动跟随；对比度 11.79 : 1（两主题相同）。

### 菜单图标：逐项映射

权威数据（路径 `d` 与含义）在 [`UI-23-evidence/nav-icons.json`](UI-23-evidence/nav-icons.json)：`icons` 的键即下表“键”，顺序即侧栏顺序（收藏、最近使用在前，与 `Sidebar.tsx:120` 的 `[...lists, ...navigation]` 一致）。实现时**逐字复制** `d`，不得改画；用户若要换某个图标，由 TL 转来，PO 更新本表与 json 后再改代码。键的取法：菜单项用路由 `to`；分组、小标题与列表标题用其标题键（`navigation.ts:17` 的 `heading`）。

| # | 层级 | 键（`to` 或标题键） | 中文 | English | 图形 = 含义 | px |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 列表标题 | `shell.nav.favorites` | 收藏 | Favourites | 五角星 = 收藏（与页头 ☆ 收藏按钮同义） | 16 |
| 2 | 列表标题 | `shell.nav.recent` | 最近使用 | Recent | 时钟 = 最近使用 | 16 |
| 3 | 菜单项 | `/` | 运行状态 | Runtime status | 仪表盘 = 系统运行状态一览 | 20 |
| 4 | 分组 | `shell.nav.daily` | 日常记账 | Daily bookkeeping | 铅笔 = 每天动笔记账 | 16 |
| 5 | 菜单项 | `/journals` | 凭证 | Journals | 单据里画 T 字账 = 记账凭证（借 &#124; 贷） | 20 |
| 6 | 菜单项 | `/events` | 业务事件 | Business events | 闪电 = 业务一发生就自动生成凭证 | 20 |
| 7 | 菜单项 | `/bank-statements` | 银行对账单 | Bank statements | 银行大楼 = 银行对账单 | 20 |
| 8 | 菜单项 | `/bank-reconciliation` | 银行存款余额调节表 | Bank reconciliation | 逐行打勾 = 银行与账面逐笔勾对（D1296 保留现行图） | 20 |
| 9 | 分组 | `shell.nav.purchasing` | 采购与销售 | Purchasing and sales | 购物车 = 采购与销售 | 16 |
| 10 | 菜单项 | `/trade-quotes` | 销售报价单 | Sales quotes | 价签 = 报价 | 20 |
| 11 | 菜单项 | `/trade-orders` | 采购 / 销售订单 | Purchase and sales orders | 订单夹板 = 采购 / 销售订单 | 20 |
| 12 | 菜单项 | `/trade-invoices` | 采购与销售发票 | Purchase and sales invoices | 锯齿底边的票据 = 发票 | 20 |
| 13 | 菜单项 | `/trade-settlements` | 付款与收款 | Payments and receipts | 一去一回两支箭头 = 付款与收款 | 20 |
| 14 | 菜单项 | `/trade-adjustments` | 预付、贷项与专用纠错 | Advances, credits and corrections | 回转箭头 = 预付、贷项与冲销纠错 | 20 |
| 15 | 菜单项 | `/inventory` | 库存 | Inventory | 货箱 = 库存 | 20 |
| 16 | 分组 | `shell.nav.periodEnd` | 期末处理 | Period-end | 日历 = 按期间（月末、年末）处理 | 16 |
| 17 | 菜单项 | `/fx-revaluations` | 汇率重估 | FX revaluation | 硬币外加循环箭头 = 外币余额按期末汇率重估 | 20 |
| 18 | 菜单项 | `/tax-settlements` | 税结算 | Tax settlement | 百分号 = 税额计算与结转 | 20 |
| 19 | 菜单项 | `/costing-postings` | 成本结转过账 | Cost postings | 箭头落入托盘 = 成本结转入账 | 20 |
| 20 | 菜单项 | `/deferral-schedules` | 摊销计划 | Deferral schedules | 沙漏 = 按期摊销 | 20 |
| 21 | 菜单项 | `/period-close` | 期末结账 | Period close | 锁 = 期末结账，锁定期间 | 20 |
| 22 | 分组 | `shell.nav.reports` | 报表与查询 | Reports and inquiries | 坐标轴与柱 = 报表与查询 | 16 |
| 23 | 菜单项 | `/reports/trial` | 试算平衡表 | Trial balance | 天平 = 借贷试算平衡 | 20 |
| 24 | 菜单项 | `/ledger-reports` | 总账报表 | Ledger reports | 表格 = 总账报表（科目余额表等） | 20 |
| 25 | 菜单项 | `/ledger` | 总账明细 | General ledger | 摊开的账簿 = 总账明细 | 20 |
| 26 | 菜单项 | `/trade-reports` | 往来未结项与账龄 | Trade open items and ageing | 清单加时钟 = 未结项与账龄 | 20 |
| 27 | 菜单项 | `/cash-forecast` | 现金预测 | Cash forecast | 钞票加向前箭头 = 预测未来现金 | 20 |
| 28 | 分组 | `shell.nav.topics` | 财务会计专题 | Financial accounting topics | 学士帽 = 财务会计教学专题 | 16 |
| 29 | 小标题 | `shell.nav.assets` | 资产 | Assets | 保险柜 = 资产 | 16 |
| 30 | 菜单项 | `/fixed-asset-depreciation` | 固定资产折旧方法 | Depreciation methods | 下行折线 = 资产价值随折旧下降 | 20 |
| 31 | 菜单项 | `/intangible-assets` | 无形资产与研发支出 | Intangible assets | 灯泡 = 研发与知识产权 | 20 |
| 32 | 菜单项 | `/investment-property` | 投资性房地产 | Investment property | 房子里的上升箭头 = 用于增值或出租的房地产 | 20 |
| 33 | 菜单项 | `/asset-group-impairment` | 资产组减值 | Asset group impairment | 一组资产加向下箭头 = 资产组减值 | 20 |
| 34 | 菜单项 | `/inventory-costing` | 存货计价方法对照 | Inventory costing methods | 分层货物加出库顺序 = 先进先出、加权平均等计价 | 20 |
| 35 | 菜单项 | `/inventory-write-down` | 存货跌价准备 | Inventory write-down (lower of cost and NRV) | 货箱加向下箭头 = 存货跌价 | 20 |
| 36 | 菜单项 | `/borrowing-costs` | 借款费用 | Borrowing costs | 硬币里的百分号 = 借款利息 | 20 |
| 37 | 菜单项 | `/government-grants` | 政府补助 | Government grants | 礼盒 = 政府无偿给予的补助 | 20 |
| 38 | 菜单项 | `/nonmonetary-exchange` | 非货币性资产交换 | Non-monetary asset exchange | 两件资产互换 = 非货币性资产交换 | 20 |
| 39 | 菜单项 | `/held-for-sale` | 持有待售资产 | Assets held for sale | 挂牌 = 持有待售（D1296 保留现行图） | 20 |
| 40 | 小标题 | `shell.nav.instruments` | 金融工具与长期投资 | Financial instruments and investments | K 线 = 金融工具与投资 | 16 |
| 41 | 菜单项 | `/debt-investment` | 债权投资（摊余成本） | Debt investment (amortised cost) | 带印章的债券 = 债权投资 | 20 |
| 42 | 菜单项 | `/fvoci-debt` | 其他债权投资（FVOCI） | Debt investment at FVOCI | 债券里的波浪 = 按公允价值计量的债权（D1296 保留现行图） | 20 |
| 43 | 菜单项 | `/fair-value-investment` | 交易性金融资产与 FVOCI 权益 | Equity investments: FVTPL vs FVOCI | 行情走势 = 按公允价值计量的股票投资（D1296 保留现行图） | 20 |
| 44 | 菜单项 | `/expected-credit-loss` | 债权投资减值（三阶段） | Debt investment impairment: three stages | 三灯信号 = 预期信用损失三阶段 | 20 |
| 45 | 菜单项 | `/bond-payable` | 可转换公司债券（发行方） | Convertible bonds: issuer | 债券加转换箭头 = 可转换债券 | 20 |
| 46 | 菜单项 | `/equity-method` | 长期股权投资（权益法） | Equity method investment | 两圆相交 = 对联营企业有重大影响（权益法） | 20 |
| 47 | 菜单项 | `/consolidation-elimination` | 合并抵销（工作底稿） | Consolidation eliminations | 母子公司结构 = 合并报表抵销 | 20 |
| 48 | 菜单项 | `/fx-statement-translation` | 外币报表折算 | Foreign-currency statement translation | 地球 = 境外子公司报表折算 | 20 |
| 49 | 小标题 | `shell.nav.liabilities` | 负债与权益 | Liabilities and equity | 左右两栏 = 资产负债表右方：负债与权益（D1296 保留现行图） | 16 |
| 50 | 菜单项 | `/lease-liability` | 租赁负债（承租人） | Lease liability (lessee) | 钥匙 = 租入资产（承租人） | 20 |
| 51 | 菜单项 | `/provisions` | 预计负债 | Provisions | 雨伞 = 为可能的损失预先计提 | 20 |
| 52 | 菜单项 | `/profit-appropriation` | 利润分配与留存收益 | Profit appropriation and retained earnings | 切开的饼 = 利润分配 | 20 |
| 53 | 菜单项 | `/earnings-per-share` | 每股收益 | Earnings per share | 人加硬币 = 每股收益 | 20 |
| 54 | 菜单项 | `/share-based-payment` | 股份支付 | Share-based payment | 奖章 = 以股份奖励员工 | 20 |
| 55 | 菜单项 | `/debt-restructuring` | 债务重组 | Debt restructuring | 断开的链条 = 债务条款重组 | 20 |
| 56 | 菜单项 | `/subsequent-events` | 资产负债表日后事项 | Events after the reporting period | 日历加向后箭头 = 资产负债表日后事项 | 20 |
| 57 | 菜单项 | `/error-correction` | 前期差错更正 | Prior-period error correction | 橡皮擦 = 更正前期差错 | 20 |
| 58 | 菜单项 | `/accounting-policy-change` | 会计政策变更 | Accounting policy change | 调节滑杆 = 会计政策变更 | 20 |
| 59 | 小标题 | `shell.nav.revenueTax` | 收入、所得税与坏账 | Revenue, income tax and bad debts | 一摞硬币 = 收入、所得税与坏账 | 16 |
| 60 | 菜单项 | `/revenue-recognition` | 收入确认五步法 | Revenue recognition | 五级台阶 = 收入确认五步法 | 20 |
| 61 | 菜单项 | `/deferred-tax` | 所得税费用与递延所得税 | Income tax expense and deferred tax | 日历里的百分号 = 递延到以后期间的所得税 | 20 |
| 62 | 菜单项 | `/bad-debt-allowance` | 坏账准备（账龄分析法） | Bad debt allowance (aging method) | 打叉的信用卡 = 收不回的应收款（D1296 保留现行图） | 20 |
| 63 | 分组 | `shell.nav.management` | 管理会计 | Management accounting | 公文包 = 管理会计（为经营决策服务） | 16 |
| 64 | 小标题 | `shell.nav.costing` | 成本计算 | Costing | 工厂 = 成本计算 | 16 |
| 65 | 菜单项 | `/management/activity-costing` | 作业成本法 | Activity-based costing | 脉冲线 = 按作业动因分配成本 | 20 |
| 66 | 菜单项 | `/management/process-costing` | 分步法（约当产量） | Process costing (equivalent units) | 串联的工序 = 分步法 | 20 |
| 67 | 菜单项 | `/management/job-costing` | 分批法 | Job order costing | 扳手 = 按工单（批次）归集成本 | 20 |
| 68 | 菜单项 | `/management/support-allocation` | 辅助生产费用分配 | Support cost allocation | 一分为三 = 辅助生产费用分配到各部门 | 20 |
| 69 | 菜单项 | `/management/joint-products` | 联产品成本分配 | Joint product costing | 一只料槽两口各出一种不同产品 = 联产品（23b 换图，见“修订”） | 20 |
| 70 | 菜单项 | `/management/variable-costing` | 变动成本法与完全成本法 | Variable vs absorption costing | 两根柱，一根多一层固定费用 = 变动成本法 vs 完全成本法 | 20 |
| 71 | 菜单项 | `/management/variance` | 标准成本差异 | Standard cost variances | ± = 实际与标准的差异 | 20 |
| 72 | 菜单项 | `/management/high-low` | 高低点法 | High-low method | 散点里连最高、最低点 = 高低点法 | 20 |
| 73 | 小标题 | `shell.nav.budgeting` | 预算与规划 | Budgeting and planning | 计算器 = 预算与规划 | 16 |
| 74 | 菜单项 | `/management/budget` | 预算与实际 | Budget vs actual | 成对的柱 = 预算与实际对比 | 20 |
| 75 | 菜单项 | `/management/flexible-budget` | 弹性预算 | Flexible budget | 柱加双向箭头 = 随业务量伸缩的弹性预算 | 20 |
| 76 | 菜单项 | `/management/cash-budget` | 现金预算 | Cash budget | 钱包 = 现金预算 | 20 |
| 77 | 菜单项 | `/management/capital-budgeting` | 资本预算 | Capital budgeting | 幼苗 = 长期投资项目，期待未来回报 | 20 |
| 78 | 菜单项 | `/management/cost-of-capital` | 加权平均资本成本 | Weighted average cost of capital | 砝码 = 加权平均资本成本 | 20 |
| 79 | 菜单项 | `/management/economic-order-quantity` | 经济订货量 | Economic order quantity | 货车 = 每次订多少货 | 20 |
| 80 | 菜单项 | `/management/credit-policy` | 信用政策决策 | Credit policy decision | 信用卡 = 赊销信用政策 | 20 |
| 81 | 菜单项 | `/management/optimal-cash-balance` | 最佳现金持有量 | Optimal cash balance | 钞票 = 持有多少现金最合适 | 20 |
| 82 | 菜单项 | `/management/financial-leverage` | 财务杠杆与无差别点 | Leverage and EPS indifference | 杠杆与支点 = 财务杠杆 | 20 |
| 83 | 菜单项 | `/management/dividend-policy` | 股利政策 | Dividend policy | 托着硬币的手 = 向股东派发股利 | 20 |
| 84 | 菜单项 | `/management/funding-need-forecast` | 资金需要量预测 | Funding need forecast | 带加号的硬币与上升箭头 = 业务增长还需要追加多少资金 | 20 |
| 85 | 菜单项 | `/management/bond-valuation` | 债券价值评估 | Bond valuation | 债券加放大镜 = 估算债券价值 | 20 |
| 86 | 菜单项 | `/management/stock-valuation` | 股票价值评估 | Stock valuation | 行情线加放大镜 = 估算股票价值 | 20 |
| 87 | 小标题 | `shell.nav.decisions` | 决策分析 | Decision analysis | 路标 = 决策分析 | 16 |
| 88 | 菜单项 | `/management/cvp` | 本量利分析 | Cost-volume-profit | 收入线与成本线相交 = 本量利保本点 | 20 |
| 89 | 菜单项 | `/management/sales-mix` | 多产品本量利 | Sales mix break-even | 分段堆叠柱 = 多产品销售组合 | 20 |
| 90 | 菜单项 | `/management/special-order` | 特殊订单决策 | Special order decision | 订单夹板加号 = 追加的特殊订单 | 20 |
| 91 | 菜单项 | `/management/make-or-buy` | 自制或外购决策 | Make or buy decision | 分岔箭头 = 自制还是外购 | 20 |
| 92 | 菜单项 | `/management/keep-or-drop` | 亏损产品是否停产 | Keep or drop a product line | 垃圾桶 = 亏损产品线是否停掉 | 20 |
| 93 | 菜单项 | `/management/product-mix` | 限制资源下的产品组合 | Product mix under a constrained resource | 漏斗 = 受限资源下的产品组合 | 20 |
| 94 | 小标题 | `shell.nav.performance` | 业绩评价 | Performance evaluation | 靶心 = 业绩评价 | 16 |
| 95 | 菜单项 | `/management/segments` | 分摊与部门损益 | Allocation & departmental P&L | 四格 = 分部门核算损益 | 20 |
| 96 | 菜单项 | `/management/investment-center` | 投资中心业绩评价：投资报酬率与剩余收益 | Investment centre performance: ROI and residual income | 圆内上扬箭头 = 投资报酬率 | 20 |
| 97 | 菜单项 | `/management/transfer-pricing` | 转移定价：利润中心之间的内部价格 | Transfer pricing between profit centres | 两个单位间的箭头 = 内部转移价格 | 20 |
| 98 | 菜单项 | `/management/economic-value-added` | 经济增加值 | Economic value added | 钻石 = 创造的经济价值 | 20 |
| 99 | 分组 | `shell.nav.setup` | 设置与迁移 | Setup and migration | 齿轮 = 设置与迁移 | 16 |
| 100 | 菜单项 | `/companies` | 公司 | Companies | 办公楼 = 公司（账套） | 20 |
| 101 | 菜单项 | `/accounts` | 科目表 | Chart of accounts | 缩进的树形清单 = 科目表 | 20 |
| 102 | 菜单项 | `/dimensions` | 财务维度 | Financial dimensions | 三条坐标轴 = 财务维度（部门、项目等） | 20 |
| 103 | 菜单项 | `/trade` | 贸易主数据 | Trade master data | 名片 = 客户、供应商等贸易伙伴 | 20 |
| 104 | 菜单项 | `/fx-rates` | 汇率 | Exchange rates | 两枚叠放的硬币 = 币种与汇率（D1296 保留现行图） | 20 |
| 105 | 菜单项 | `/migration` | 迁移核对 | Migration reconciliation | 数据库 = 旧账迁移与核对 | 20 |
| 106 | 菜单项 | `/management/enterprise-valuation` | 企业价值评估 | Enterprise valuation | 楼房与放大镜：评估整个企业的价值（FAMA-73 追加） | 20 |
| 107 | 菜单项 | `/management/product-pricing` | 产品定价 | Product pricing | 价签加加号 = 在成本上加成定价（FAMA-76 追加） | 20 |
| 108 | 菜单项 | `/lessor-lease` | 出租人租赁 | Lessor lease | 钥匙加向外箭头 = 出租人把资产租出去（FAMA-75 追加） | 20 |
| 109 | 菜单项 | `/management/lease-or-buy` | 租赁或购买决策 | Lease or buy | 钥匙对购物车 = 租赁还是购买（FAMA-77 追加） | 20 |
| 110 | 菜单项 | `/management/option-valuation` | 期权价值评估 | Option valuation | 单期二叉树 = 一期后股价上行或下行（FAMA-78 追加） | 20 |
| 111 | 菜单项 | `/management/sustainable-growth` | 可持续增长率 | Sustainable growth rate | 稳步上升的折线 = 不增发新股时能维持的增长（FAMA-80 追加） | 20 |
| 112 | 菜单项 | `/business-combination` | 企业合并 | Business combination | 两家并入一家 = 企业合并取得控制（FAMA-79 追加） | 20 |
| 113 | 菜单项 | `/management/short-term-financing` | 短期筹资决策 | Short-term financing | 付款时间轴上两个付款日，箭头指向折扣期末 = 提前付款享受折扣还是到期再付（FAMA-81 追加） | 20 |
| 114 | 菜单项 | `/fair-value-measurement` | 公允价值计量 | Fair value measurement | 两个货摊，一个打勾 = 在主要市场或最有利市场计量公允价值（FAMA-82 追加） | 20 |
| 115 | 菜单项 | `/management/portfolio-risk` | 投资组合的风险与报酬 | Portfolio risk and return | 两条相位相反的波浪叠成一条平线 = 投资组合分散风险（FAMA-83 追加） | 20 |
| 116 | 菜单项 | `/management/convertible-bond` | 可转换债券筹资 | Convertible bond financing | 债券凭证经箭头变为上涨股价线 = 可转换债券在股价上涨后转为股票（FAMA-85 追加） | 20 |
| 117 | 菜单项 | `/defined-benefit-plan` | 设定受益计划 | Defined benefit plan | 盾牌里一个人 = 为职工离职后提供的设定受益保障（FAMA-84 追加） | 20 |
| 118 | 菜单项 | `/equity-method-transition` | 成本法转权益法 | Cost to equity method | 切开的圆与向外箭头 = 处置部分股权、剩余改按权益法（FAMA-86 追加） | 20 |
| 119 | 菜单项 | `/management/project-sensitivity` | 投资项目敏感分析 | Project sensitivity analysis | 龙卷风图 = 各变量按敏感程度排序的投资项目敏感分析（FAMA-87 追加） | 20 |
| 120 | 菜单项 | `/management/managerial-statement-analysis` | 管理用财务报表分析 | Managerial statement analysis | 杜邦树 = 把权益净利率拆成三个因素的管理用财务报表分析（FAMA-89 追加） | 20 |
| 121 | 菜单项 | `/sale-leaseback` | 售后租回 | Sale and leaseback | 房屋与回转箭头 = 卖出资产后再租回使用（FAMA-88 追加） | 20 |
| 122 | 菜单项 | `/variable-consideration` | 可变对价 | Variable consideration | 三柱与封顶线 = 可能结果与限制上限的可变对价（FAMA-90 追加） | 20 |
| 123 | 菜单项 | `/management/working-capital-financing` | 营运资本筹资策略 | Working capital financing | 分层资金 = 长期资金托住长期资产与稳定性流动资产，波动部分在上起伏（FAMA-91 追加） | 20 |
| 124 | 菜单项 | `/management/safety-stock` | 保险储备 | Safety stock | 锯齿与储备带 = 库存起落之下始终留一层保险储备（FAMA-93 追加） | 20 |
| 125 | 菜单项 | `/customer-loyalty-points` | 奖励积分 | Loyalty points | 带撕线的兑换券 = 可兑换的奖励积分（FAMA-92 追加） | 20 |
| 126 | 菜单项 | `/sales-with-right-of-return` | 附退货条款的销售 | Sales with right of return | 带回程箭头的货箱 = 可退回的商品（FAMA-94 追加） | 20 |
| 127 | 菜单项 | `/management/gradual-supply` | 陆续供应与自制外购 | Gradual supply and make-or-buy | 斜升的锯齿 = 边送货边耗用，库存逐步升起再耗尽（FAMA-95 追加） | 20 |
| 128 | 菜单项 | `/contract-costs` | 合同成本 | Contract costs | 带回形针的合同页与向下台阶 = 合同成本逐期摊销（FAMA-96 追加） | 20 |
| 129 | 菜单项 | `/management/unequal-life-projects` | 寿命期不同的互斥项目 | Unequal-life projects | 长短不同的两条横条与共同终点竖线 = 寿命期不同的两个互斥项目放到共同年限上比较（FAMA-97 追加） | 20 |
| 130 | 菜单项 | `/management/capital-structure` | 资本结构决策 | Capital structure decision | 上下叠放的两段竖条与顶端峰值点 = 债务与股权叠成企业价值，取价值最高的资本结构（FAMA-99 追加） | 20 |
| 131 | 菜单项 | `/significant-financing` | 重大融资成分 | Significant financing | 钱币与向右的时间箭头 = 收款与交付相隔、按时间计息（FAMA-98 追加） | 20 |

计数：列表标题 2、菜单项 114、分组 7、小标题 8，共 131 项，路径两两不同（第 106 行为 FAMA-73 #1156 追加；原为菜单项 88、共 105 项，#1156 评审 N3；第 107 行为 FAMA-76 追加；第 108 行为 FAMA-75 追加；第 109 行为 FAMA-77 追加；第 110 行为 FAMA-78 追加；第 111 行为 FAMA-80 追加；第 112 行为 FAMA-79 追加；第 113 行为 FAMA-81 追加；第 114 行为 FAMA-82 追加；第 115 行为 FAMA-83 追加；第 116 行为 FAMA-85 追加；第 117 行为 FAMA-84 追加；第 118 行为 FAMA-86 追加；第 119 行为 FAMA-87 追加；第 120 行为 FAMA-89 追加；第 121 行为 FAMA-88 追加；第 122 行为 FAMA-90 追加；第 123 行为 FAMA-91 追加；第 124 行为 FAMA-93 追加；第 125 行为 FAMA-92 追加；第 126 行为 FAMA-94 追加；第 127 行为 FAMA-95 追加；第 128 行为 FAMA-96 追加；第 129 行为 FAMA-97 追加；第 130 行为 FAMA-99 追加；第 131 行为 FAMA-98 追加）。

### 显示规则

1. **尺寸**：菜单项（含收藏 / 最近使用 / 搜索结果中的链接）**20 px**；分组按钮、小标题、收藏 / 最近使用标题 **16 px**（D1292 ①，TL 裁定）。
2. **位置与间距**：图标在文字之前，`flex: none`，与文字间距 `var(--space-2)`（8 px，`tokens.css:29`），与文字首行垂直居中；分组按钮内顺序为 ▾ / ▸、图标、文字、折叠计数（`.nav-count`，`shell.css:324`）。文字换行时图标对齐首行，不压缩。
3. **颜色**（全部经 `currentColor`，不写死色值）：
   - 链接默认：图标 `var(--color-text-muted)`（`#545e6b`，对白底 6.58 : 1、对 `--color-surface-alt` 悬停底 6.25 : 1），文字仍为 `--color-text`，让文字是主角；
   - 悬停：图标随文字变为 `--color-text`；
   - 当前页（`aria-current="page"`，`shell.css:366–380`）：图标随文字变为 `--color-primary`（红 `#a51d35` 对 `#fbeff1` 6.62 : 1；绿 `#216346` 对 `#ebf5ef` 6.41 : 1）；
   - 分组与小标题：跟随标题的 `--color-text-muted`。
   - 全部组合高于 WCAG 1.4.11 非文字 3 : 1。
4. **窄屏（≤ 760 px）**：横向标签条（`shell.css:409` 起；链接 44 px 高 `:452–455`，分组为胶囊按钮 `:443–451`）中链接显示 20 px 图标、分组胶囊显示 16 px 图标，高度保持 44 px，`white-space: nowrap` 不变（D1292 ②，TL 裁定）。小标题在窄屏本来隐藏（`:438–441`），不变。
5. **搜索结果**：`NavSearchResults` 使用同一个 `link()`（`Sidebar.tsx:108–114`），结果链接自然带图标；`nav-search` 懒加载 chunk 不改。
6. **无障碍**：每个 `<svg>` 带 `aria-hidden="true"` 与 `focusable="false"`，不含 `<title>`；可访问名完全来自原文字。链接、分组按钮、小标题的 `textContent` 与可访问名不变；折叠时的 `aria-label`（`Sidebar.tsx:92`）不变；不新增 Tab 停靠点。顶栏标识保持 `aria-hidden`（`AppBar.tsx:43`），站点名仍由 `<h1>` 给出。
7. **不改**：菜单顺序、路由、文案、折叠 / 收藏 / 最近的状态与存储键、侧栏宽度 `--nav-w`（248 px，`tokens.css:50`）、当前页左侧色条、焦点框。

### 代码结构（可读性要求）

新建**唯一**图标模块 `packages/web/src/app/icons.tsx`，所有图标集中于此，其他文件不得出现 SVG 路径：

```tsx
// 示意，不是最终代码
/** UI-23 (D1292): one stroked path per menu entry on a 24 px grid; keys are route `to` or heading key. */
export const navIcons: Readonly<Record<string, string>> = {
  "shell.nav.favorites": "M12 3.5L14.23 9.43…", // 五角星 = 收藏
  "/": "M4.5 17a7.5 7.5 0 1 1 15 0…",           // 仪表盘 = 运行状态
  // … 按侧栏顺序，每行一个键，行尾注释写上表“图形 = 含义”的前半句
};
export function NavIcon({ name, size }: { name: string; size: 16 | 20 }) { … } // 无此键时返回 null
export const siteMark = { lines: "M6.5 8.5h5…", star: "M16.5 4.5Q…" };
export function SiteMark({ size }: { size: number }) { … }                   // 23b
```

- `navIcons` 按侧栏顺序排列，每个键一行并带中文注释；**不**用生成脚本在构建时产出，json 只是设计证据。
- `NavIcon` 只负责属性（尺寸、描边粗细 20 → 1.75、16 → 2、`aria-hidden`、`focusable`、`currentColor`、圆头）；不读主题、不加类名以外的样式。
- `Sidebar.tsx` 只改三处：`link()` 在文字前加 `<NavIcon name={item.to} size={20} />`；分组按钮与小标题在文字前加 `<NavIcon name={heading} size={16} />`；文字包进 `<span>`（若 CSS 需要）。不改 `navigation.ts` 的数据形状。
- CSS 只改 `theme/shell.css` 的导航段（`:288–380`）与窄屏段（`:409–465`），23b 替换 `.brand-mark` 规则（`:43–62`，删除 `> span` 两条）。

## 范围

**UI-23a 菜单图标**
1. 新建 `app/icons.tsx`（`navIcons`、`NavIcon`）。
2. `app/Sidebar.tsx`：链接、分组按钮、小标题、收藏 / 最近使用标题加图标（上节三处）。
3. `theme/shell.css`：图标间距与颜色状态；小标题改为与按钮相同的 flex 对齐；窄屏胶囊内图标。
4. 测试（见“测试” t1–t5）。

**UI-23b 站点图标**
1. `app/icons.tsx` 增加 `siteMark` 与 `SiteMark`。
2. `app/AppBar.tsx:43–47`：三个 `<span />` 换成 `<SiteMark size={28} />`，外层仍 `aria-hidden`。
3. `theme/shell.css:43–62`：`.brand-mark` 只保留 `flex: none` 与尺寸，删除 `> span` 规则；颜色经 SVG 的 `fill="var(--color-on-appbar)"` / `stroke="var(--color-appbar)"`（或等效 CSS）给出。
4. `packages/web/public/favicon.svg` 替换为 `UI-23-evidence/favicon.svg` 的内容。
5. 测试 t6–t7。
6. **换图（修订 ①）**：`navIcons["/management/joint-products"]` 改为 json 中的新路径，行尾注释同步改为“料槽两口各出一种不同产品 = 联产品”。
7. **间距（修订 ②）**：图标与文字之间的 8 px 只用一个 `var(--space-2)` 表达，不再由 `gap: var(--space-1)` 与 `.nav svg { margin-right: var(--space-1) }`（`shell.css:297`、`:305–308`、`:364`，main `ae493cf`）相加得出。▾ / ▸ 与图标、文字与折叠计数之间的间距不变（仍 4 px），窄屏胶囊之间的 `gap`（`:443`、`:450`）不动；写法由开发定，`shell.css:304` 的注释同步改。

## 不在范围

- 页面标题、按钮、表格内的图标；Demo 文档与捕获脚本；教材页图标。
- 深色主题（不存在）；图标动画；新增菜单项或调整分组。
- PWA 图标 / apple-touch-icon / manifest（无此需求；有需要另开 Backlog）。

## 冲突域

- 23a：`app/icons.tsx`（新）、`app/Sidebar.tsx`、`theme/shell.css`（导航段与窄屏段）、`packages/web/test/app-route-table.test.tsx`、`packages/web/test/App.test.tsx`、`packages/web/test/nav-search.test.tsx`。
- 23b：`app/icons.tsx`、`app/AppBar.tsx`、`theme/shell.css`（`.brand-mark` 段，及修订 ② 涉及的导航段 `:294–308`、`:357–370`）、`packages/web/public/favicon.svg`、`packages/infra/test/http/favicon.test.ts`、`packages/web/test/App.test.tsx`。
- 任何同时改侧栏或菜单数据（新增菜单项）的任务与本项冲突：**新增菜单项的任务自 23a 合并起须同时在 `navIcons` 加图标**（t1 会失败）；其图标由该任务书向 PO 申请，PO 按本书规范画出并补进上表与 json。

## 测试

只扩展现有测试文件，不新增测试文件（若确需新增，须同时在 `scripts/test-shard-weights.json` 加键）。Web 测试 `isolate: false`，不得 `vi.mock` web 模块。新用例须在 base 上失败、head 上通过。

| # | 文件 | 内容 |
| --- | --- | --- |
| t1 | `app-route-table.test.tsx`（“sidebar data”节，`:149` 起） | **覆盖且不多余**：`Object.keys(navIcons)` 的集合 = `navigation` 中所有 `to` ∪ 所有分组与小标题键 ∪ {`shell.nav.favorites`, `shell.nav.recent`}；缺一个或多一个都失败 |
| t2 | 同上 | 路径两两不同；每条只含 `M L H V C S Q T A Z h v l c s q t a z` 与数字（即单条 path 数据，无 `<`、`"`） |
| t3 | 同上 | `navIcons` 中没有任何路径包含 `siteMark.star`（23a 时以本书站点星路径常量比较，23b 改为引用 `siteMark.star`），即 ✦ 不进菜单 |
| t4 | `App.test.tsx`（“names each group …”，`:589` 起，中英两遍） | 展开全部分组后：每个链接的第一个元素子节点是 `svg[aria-hidden="true"][focusable="false"]`，`width="20"`；每个分组按钮与小标题各有一个 `width="16"` 的此类 svg；原有对 `textContent` 与组可访问名的断言**不改且通过**（证明可访问名未变） |
| t5 | `nav-search.test.tsx`（“results and keys”，`:150` 起） | 搜索结果中的链接带 20 px 图标，Enter 打开第一项等原断言不变 |
| t6 | `favicon.test.ts`（`:14–39`） | 原断言不变（gzip ≤ 1,024 B）；另断言 favicon 含 `siteMark.lines` 与 `siteMark.star` 两条路径（站点图标与顶栏同形） |
| t7 | `App.test.tsx` | 顶栏 `.brand-mark` 内有 `svg[aria-hidden="true"]`，不含 `<span>`；`h1` 文本不变 |

## 真实 Chrome 自查（D1253 ①）

适用条件见 `S71.md:124`。

- **往返：不适用**。不改公司切换、输入校验与 ✦ 阻断；菜单链接的 href 与保留查询串不变（t1 之外的现有 `app-route-table` 用例守护）。
- **窄屏与多尺寸：适用**。真实 Windows Chrome，教学说明开：
  1. **1280 × 800**，中文红、中文绿、英文红、英文绿：展开全部分组截图（侧栏可分两屏）；检查每个图标与文字首行居中、无截断、无重叠；当前页图标为主题色；悬停变深。
  2. **1024 × 768**：最长英文标签（如 “Revenue, income tax and bad debts”“Financial instruments and investments”）换行时图标对齐首行。
  3. **760 × 900 与 390 × 844**，中英各一次：标签条胶囊高 44 px、带图标，当前页自动滚入视野（`Sidebar.tsx:43–51`），页面不横向溢出。
  4. **键盘**：Tab 顺序与改前相同（图标不是停靠点）；焦点框完整包住图标与文字。
  5. **23b**：浏览器标签页 favicon 在浅色与深色 Windows 标签栏下各截一张；顶栏标识红绿各一张。
  6. **屏幕阅读器抽查**（Windows 讲述人）：读一个链接、一个折叠分组，朗读内容与改前一致。
- 数值与截图写进 PR 正文；不适用项写理由。这是开发自查，不替代独立 QA。

## 验收

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 107 个菜单条目（本书写成时为 105；FAMA-73 #1156、FAMA-76 各追加 1 项）各有一个图标，与上表逐项一致（`d` 逐字等于 json），无多余键 | t1、t2；PR 正文附 `navIcons` 与 json 的逐键比对输出 |
| 2 | 尺寸：菜单项 20 px，分组 / 小标题 / 列表标题 16 px；描边 1.75 / 2；`currentColor`、圆头圆角 | t4；自查第 1 项 |
| 3 | 颜色状态：默认 muted、悬停 text、当前页 primary，红绿两主题；对比度 ≥ 3 : 1 | 自查第 1 项截图；本书“显示规则”3 的计算 |
| 4 | 可访问名、文字、折叠 `aria-label`、Tab 顺序不变；svg 均 `aria-hidden` + `focusable="false"` | t4、t5、t7；现有 `App.test.tsx` 与 `app-route-table.test.tsx` 断言不改且通过；自查第 4、6 项 |
| 5 | 窄屏标签条显示图标，胶囊 44 px，无横向页面溢出 | 自查第 3 项 |
| 6 | ✦ 不出现在任何菜单图标中；站点图标带 AI 星 | t3；自查第 5 项 |
| 7 | 23b：favicon 与顶栏同形，gzip ≤ 1,024 B；favicon 含 `<title>ai-native-erp</title>`（Biome `lint/a11y/noSvgWithoutTitle` 要求），内容与 `UI-23-evidence/favicon.svg` 逐字一致；`.brand-mark` 的 span 规则删除 | t6、t7；diff |
| 8 | 图标只存在于 `app/icons.tsx`：`git grep -nE "<(svg\|path)[ /]\|d=\"M" packages/web/src` 只命中该文件（此式在 `f0d222d` 上为 0 命中；`<path` 单独匹配会命中 `revaluation-problem.tsx:43`、`fx-parts.tsx:78` 两处注释） | PR 正文贴输出 |
| 9 | bundle 按下节 `budgets` 运行 `Bundle measure` 工作流，作业成功 | run 链接与工件 |
| 10 | 请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或写明仍在跑的项（D1223 ④）；DoD 逐条勾选，自查结果写进 PR 正文（D1230） | run 链接；PR 正文 |
| 11 | **独立 QA**（每片一次）：Demo 窗口外、真实 Windows Chrome，独立重做自查第 1 项的中文绿、英文红与第 3、4 项；23b 另做第 5 项，另实测修订 ② 的图标到文字 8 px、▾ 到图标与文字到计数仍 4 px，并单独请 QA 只看图标认联产品（修订 ①）；并按上表随机抽 10 个图标请 QA 只看图标说出含义，≥ 8 个说对或接近即通过，说错的列给 PO | QA 回执 |

**为什么需要独立 QA**：图标“含义清楚”只能由人判断；对齐、换行与窄屏胶囊依赖真实字体与布局，jsdom 不做布局。

## 首屏与 bundle

侧栏与顶栏都在入口 chunk（D1066），图标模块因此计入首屏。

- **基线**：#1140 head 的 `Bundle measure` run [50233910397](https://github.com/lingshf/ai-native-erp/actions/runs/50233910397) 首屏 **126,395 B**；距 154,700 B 硬上限 28,305 B（D1076 ④ 要求余量 ≥ 1,024 B）。开工时在实际 base 上重测。
- **估算**：105 条路径作为 TS 字面量，gzip-9 约 **5,299 B**（设计源生成的同构模块实测）；组件与 Sidebar 改动约 +150 B。

| 片 | 项 | 预算 | 推导 |
| --- | --- | --- | --- |
| 23a | 首屏 | **+5,600** | 5,299 + 组件约 150 + 余量约 150 |
| 23a | `assets/index.css` | **+200** | 约 6 条新规则（基线 3,358 B gzip，同一 run） |
| 23b | 首屏 | **+400**（D1293，原 +300） | 两条站点路径约 120 B + 组件约 80 B；修订 ① 新路径比旧路径短 62 字符，只减不增。实测双色站标的 JSX 与路径压不进 +300：head `f5764ea` 实测 **+373**（run [50662760063](https://github.com/lingshf/ai-native-erp/actions/runs/50662760063)） |
| 23b | `assets/index.css` | **+0** | 只删 `.brand-mark > span` 两条；修订 ② 合并两处间距，只减不增 |
| 两片 | 其余路由与 chunk | ±0 | 未列出即须 ±0（`scripts/measure/README.md:87`）；若仅因入口导出重命名使某路由 chunk 变化，允许 ±50 B（同 D1204 先例），须逐键写进 `budgets` 并在 PR 正文说明 |

`budgets`（整串原样填入；语法见 `scripts/measure/README.md:76–87`）：

```text
23a: --first-screen +5600 --chunk assets/index.css=+200
23b: --first-screen +400 --chunk assets/index.css=+0
```

- 键 `assets/index.css` 已在 run 50233910397 报告中核对（`| chunk | assets/index.css | … | 3358 | 3358 |`）。
- 用满后首屏约 132,395 B，距硬上限 22,305 B（D1293 后）。超出任一预算：停下报 PO 与 TL，不自行放宽；不得为压体积而简化图形或删图标。

## AI 能力在界面上的体现

1. **站点图标的 AI 星**：favicon 与顶栏标识右上角的四角星把“AI native”放进第一眼看到的位置，与全站 ✦ 按钮同形同义。
2. **✦ 专用**：菜单图标一律不用 ✦ 或四角星（t3），用户看到 ✦ 就知道是 AI；菜单搜索无结果时的“✦ 问 AI”（NAV-01c）不变，与普通菜单图标一眼可分。
3. **不新增 ✦、不改阻断写法与 claim 文字**。

## 可读性

1. **不截断**：图标 `flex: none`，文字换行不省略；`--nav-w` 不变，链接可用文字宽度减少 28 px（20 + 8），最长中英标签在 1024 px 下换行但完整（自查第 2 项）。
2. **识别**：图形取财务实物，同组互相区分，同概念同底形；验收 #11 由 QA 盲认抽查。
3. **中英、红绿**：图标与语言无关；颜色只经令牌，红绿两主题自查各一遍。
4. **键盘与读屏**：见“显示规则”6 与自查第 4、6 项。

## 与 Demo 的隔离

- 本项不改 `docs/demo/**`、不碰 Demo 端口与数据目录。
- **交版本管理的提醒**：本项改变**每一张截图**的侧栏与顶栏（23b 另改浏览器标签 favicon）。下一版 Demo 捕获须整体重拍；仓库没有像素基线测试（`git grep -l "toHaveScreenshot\|pixelmatch"` 为空），不会因此失败。本项 PR 不改捕获脚本。

## 证据

- [`UI-23-evidence/nav-icons.json`](UI-23-evidence/nav-icons.json)：`grid`、各尺寸描边、站点图标两条路径、105 个菜单图标的 `d` 与含义，键序即侧栏顺序。由 PO 的设计源生成，并在生成时断言：键集合等于 `navigation.ts`（`f0d222d`）的全部 `to`、分组、小标题加收藏 / 最近使用；路径两两不同。
- [`UI-23-evidence/favicon.svg`](UI-23-evidence/favicon.svg)：23b 的 favicon 内容（D1293 ② 起含 `<title>`，348 B；gzip 上限 1,024 B 由 t6 守护）。
- 预览（浅底侧栏、深色顶栏、窄屏标签条、站点图标 16 / 32 / 64 / 128 px 放大）已由 TL 发给用户确认；预览文件 320 KB，不入库。

## 修订（23a 合并后，main `ae493cf`）

依据 D1292 ③“换图须经 PO 改表后再改代码”，本节先改表与 json，代码随 23b 改。

| # | 修订 | 来源 | 处理 |
| --- | --- | --- | --- |
| ① | **联产品换图**。旧图为一个圆分出两个相同的圆，独立 QA 盲认时被看成层级树（10 个中唯一认错的）。新图为“一只料槽（同一原料、同一工艺）两口各出一种**形状不同**的产品（圆与方）”：去掉“相同节点 + 分叉线”，也与邻近的分叉类图标“自制或外购”（向上 Y 形箭头）和“辅助生产分配”（向下分三支箭头）区分开。新路径 `M4.5 3.5H19.5L15 9.5H9ZM10.5 9.5L8.5 12M13.5 9.5L15.5 12M4.5 17.5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0ZM14 14.5H20V20.5H14Z`，在 24 px 网格 3.5–20.5 内，描边规则不变 | #1143 独立 QA 回执（[评论](https://github.com/lingshf/ai-native-erp/pull/1143#issuecomment-7891781076)，盲认 9/10） | 映射表第 69 行与 json 已改；代码见 23b 范围 6；23b 的 QA 单独复认此图 |
| ② | **图标间距用一个令牌**：8 px 现由 4 px `gap` 加 4 px `margin-right` 拼成，改为单一 `var(--space-2)` | #1143 评审 N2（非阻塞，TL 转达） | 23b 范围 7；不改观感，QA 实测 |

预览（旧图、新图与邻近图标在浅深两色 20 / 16 px 下的对照）已交 TL；不入库。

## UI-23c：七个图标重绘（D1294，main `1acd3f0`；D1296 已关闭，不实施）

> **D1296**：#1148 未过组内盲认（新图 0/4，旧图 3/6），已关闭；7 个现行图标保留。映射表与 json 已恢复为现行代码的路径与含义，下面两张表只作设计记录，**不再与 json 一致，也不进代码**。

- 来源：#1145（23b）独立 QA 盲认（[评论](https://github.com/lingshf/ai-native-erp/pull/1145#issuecomment-7892323496)）严格计分第二组 3/10、两组合计 12–15/20，未达验收 #11 的 ≥ 8/10。TL 裁定 D1294：重画认错的 4 个与只说到“接近”的 3 个，并新增“未看过映射表的人盲认”验收。
- 依据 D1292 ③，先改映射表与 json（本 PR），代码随 23c 改。其余 98 个图标不动。

| # | 键 | 旧图 | QA 盲认 | 新图 = 含义（D1294 当时写入 json，D1296 已恢复） | 为什么这样画 |
| --- | --- | --- | --- | --- | --- |
| 1 | `/bad-debt-allowance`（表第 62 行） | 打叉的信用卡 | 被认成“作废 / 冲销单据” | 应收发票加向下箭头 = 应收款减值（坏账准备） | 应收账款就是发票，减值用全书“X 加向下箭头 = 减值”同一句式（存货跌价、资产组减值）；底形是发票不是卡片，与“信用政策”（卡片）分开 |
| 2 | `/fx-rates`（表第 104 行） | 两枚叠放的硬币 | 被认成“合并 / 内部往来” | ¥ 与 $ 之间一对兑换箭头 = 币种与汇率 | 直接画两种币符 ¥ 与 $ 和一对兑换箭头；与“外币重估”（硬币 + 循环箭头）、“报表折算”（地球）分开 |
| 3 | `/fvoci-debt`（表第 42 行） | 债券里的波浪 | 被认成“运行监控” | 债券加上下箭头 = 按公允价值计量的债权 | 债券 + 上下箭头：“↕ = 按公允价值上下重估”，与“债权投资”（债券 + 印章）、“可转换债券”（债券 + 转换箭头）、“估算债券价值”（债券 + 放大镜）同底形不同标记 |
| 4 | `/held-for-sale`（表第 39 行） | 挂牌 | 被认成“目标旗帜” | 资产挂上价签 = 持有待售（准备出售的资产） | 资产挂上价签；价签与“报价”同形但缩小并挂在资产上 |
| 5 | `/bank-reconciliation`（表第 8 行） | 逐行打勾 | 接近，但被说成“期末检查清单” | 银行大楼加对勾 = 银行与账面核对相符 | 银行大楼 + 对勾：与“银行对账单”（银行大楼）同底形，打勾表示核对相符 |
| 6 | `shell.nav.liabilities`（表第 49 行） | 左右两栏 | 接近，但被说成“试算平衡表” | 签了名的借据 = 负债与权益（企业欠人的与股东投入的） | 签了名的借据：企业对外的义务；与“试算平衡”（天平）、“发票”（锯齿票据）分开 |
| 7 | `/fair-value-investment`（表第 43 行） | 行情走势 | 接近，但被说成“财务分析” | 一根 K 线（股票）加上下箭头 = 按公允价值计量的股票投资 | 一根 K 线（股票）+ 上下箭头，与 fvoci-debt 同用“↕ = 公允价值”；与分组“金融工具”（两根 K 线）、“估算股票价值”（行情线 + 放大镜）分开 |

新路径（D1294 当时与 json 逐字一致，D1296 后只作记录；均在 24 px 网格 2.5–21.5 内，单条 path，与其余 104 条两两不同，不含 ✦ 与四角星）：

| 键 | `d` |
| --- | --- |
| `/bad-debt-allowance` | `M4 3H13V20L11.5 18.9L10 20L8.5 18.9L7 20L5.5 18.9L4 20ZM6.5 7.5H10.5M6.5 11H10.5M18 5V19M15.5 16.5L18 19L20.5 16.5` |
| `/fx-rates` | `M3.5 3.5L6.5 7.5L9.5 3.5M6.5 7.5V11.5M4.5 8.5H8.5M20 14c-.5-.7-1.3-1-2.3-1-1.3 0-2.2.6-2.2 1.6s.9 1.4 2.2 1.7 2.3.7 2.3 1.7-1 1.7-2.3 1.7c-1 0-1.9-.4-2.4-1.1M17.7 11.8V21.2M13 4.5H16.5A2.5 2.5 0 0 1 19 7V10M17.5 8.5L19 10L20.5 8.5M11 19.5H7.5A2.5 2.5 0 0 1 5 17V14M3.5 15.5L5 14L6.5 15.5` |
| `/fvoci-debt` | `M4.5 5H13.5A1.5 1.5 0 0 1 15 6.5V17.5A1.5 1.5 0 0 1 13.5 19H4.5A1.5 1.5 0 0 1 3 17.5V6.5A1.5 1.5 0 0 1 4.5 5ZM6 9H12M6 12.5H10M6 16H11M19 4V20M17 6L19 4L21 6M17 18L19 20L21 18` |
| `/held-for-sale` | `M4.5 11.5H11A1.5 1.5 0 0 1 12.5 13V19.5A1.5 1.5 0 0 1 11 21H4.5A1.5 1.5 0 0 1 3 19.5V13A1.5 1.5 0 0 1 4.5 11.5ZM21 7.9V3.5A.9.9 0 0 0 20.1 2.6H15.8L11.2 7.2L16.4 12.4ZM18.4 5.2h.01` |
| `/bank-reconciliation` | `M3 8L8.5 4.5L14 8ZM5 10.5V14M8.5 10.5V14M12 10.5V14M3 16.5H14M14.5 18L17 20.5L21.5 15` |
| `shell.nav.liabilities` | `M6 3H14L19 8V21H6ZM14 3V8H19M9 10.5H13M9 17c1-1.6 1.9-1.6 2.4 0s1.5 1.6 2.4 0 1.5-1.2 2.7.3` |
| `/fair-value-investment` | `M8 7H12A1 1 0 0 1 13 8V16A1 1 0 0 1 12 17H8A1 1 0 0 1 7 16V8A1 1 0 0 1 8 7ZM10 3V7M10 17V21M19 4V20M17 6L19 4L21 6M17 18L19 20L21 18` |

**设计规则补充**：同一概念用同一标记，跨图一致——“X + 向下箭头 = 减值”（存货跌价、资产组减值、坏账准备），“X + 上下箭头 = 按公允价值计量”（FVOCI 债权、公允价值计量的股票）。预览（旧、新与易混邻居在 96 / 20 / 16 px 下对照，及浅深两色完整菜单）已交 TL；不入库。

### 范围（UI-23c）

1. `app/icons.tsx`：上表 7 个键的路径换成新路径；每行的行尾注释照抄 json 的 `meaning`（逐字）。
2. 不改组件、尺寸、CSS、Sidebar 与站点图标；不改其余 98 条路径。

冲突域：`app/icons.tsx`。

### 测试（UI-23c）

不新增用例：t1（键集合）、t2（两两不同、只含 path 命令）、t3（不含站点星）照旧守护；PR 正文附 `navIcons` 与 json 的逐键比对输出（107 键全等；本书写成时为 105，FAMA-73 #1156、FAMA-76 各追加 1 键）。

### 首屏与 bundle（UI-23c）

- 7 条路径共多 418 字符；以 105 条路径的同构对象字面量测 gzip-9：5,226 → 5,467 B（**+241 B**）。
- 预算：首屏 **+350**（241 + 余量），`assets/index.css` **+0**，其余 ±0。`budgets` 整串：

```text
23c: --first-screen +350 --chunk assets/index.css=+0
```

- 超出预算：停下报 PO 与 TL，不自行放宽；不得为压体积简化图形。

### 验收（UI-23c）

| # | 标准 | 证据 |
| --- | --- | --- |
| c1 | 7 个键的 `d` 与 json 逐字一致，其余 98 个不变；注释照抄 `meaning` | t1–t3；PR 正文逐键比对输出 |
| c2 | 20 px 与 16 px 下浅色、深色各截一张展开后的完整侧栏，7 个新图标无截断、与文字首行居中 | 开发自查截图（真实 Windows Chrome，中文绿、英文红各一遍） |
| c3 | 按“首屏与 bundle（UI-23c）”的 `budgets` 运行 `Bundle measure`，作业成功 | run 链接 |
| c4 | 请求评审前最终 head 的 CI 与手动 Full 全绿，或写明仍在跑的项（D1223 ④） | run 链接；PR 正文 |
| c5 | **组内盲认（D1295，覆盖 D1294 ② 的判定方法）**：<br>**测试者**：未看过本书映射表、json、预览与此前盲认回执的测试者（不是本项的开发、PO，也不是做过 #1143 / #1145 / #1148 盲认的同一测试者）。<br>**抽样**：seed 取开始时刻（ISO 时间串，写进回执），按 sha256(seed + 键) 升序；先从本节 7 个新图中取前 4 个，再从其余已渲染的键中取前 6 个（“收藏”为空时不渲染，不参加）；10 个的出示顺序按 sha256("o" + seed + 键) 升序。<br>**材料**：每个图标给两张截图——侧栏原尺寸（菜单项 20 px、分组 / 小标题 16 px）与 3 倍放大，均不含文字；另给该图标的候选名单，顺序打乱（范围按 #1149 评审 N1 写明，D1296 ②）：**菜单项**的候选为它所在**顶层分组**的全部菜单项名，加该分组内全部小标题名；**分组**图标的候选为全部 7 个分组名；**小标题**图标的候选为全部 8 个小标题名；“收藏”“最近使用”两个列表标题互为候选。不给 105 个全名单。<br>**判定**：测试者为每个图标从其候选名单中选一个名字；选中该图标自己的名字记 1 分，其余（含“接近”）记 0 分。**≥ 8/10 通过**，10 个中至少 4 个是新图（抽样已保证）。<br>**回执**：逐条写抽到的键、候选名单与**候选数 n**、测试者的选择与判定；答错的列给 PO。回执另写**随机猜测的期望得分** Σ 1/n（10 个图标各自 1/n 之和），与实得分并列（#1149 评审 N2，D1296 ②）。<br>**参考值（不计通过与否）**：D1294 的自由盲认（只看图标、从 105 个全名单中选）照旧做并写进回执，作为可识别度的参考；#1148 的结果为 1/10（[QA 回执](https://github.com/lingshf/ai-native-erp/pull/1148#issuecomment-7892703982)，AI 子代理，2 倍像素比下的 20 / 16 px 截图） | QA 回执 |

不过 c5：PO 按回执再改图（回到本节流程），不改阈值。

**为什么改成组内盲认（D1295）**：真实使用中图标总是紧挨着文字，用户在一个已展开的分组里扫读；图标的作用是在组内帮人更快地分辨、记住位置，而不是脱离文字独自说出抽象的会计概念。从 105 个全名单里认抽象会计图标与真实使用不符——#1148 中 6 个旧图标也全错，其中钱包、银行卡、货车 3 个物体认对了，却连到别的菜单。组内盲认检验的正是图标在真实场景里该做到的事；自由盲认结果保留为参考值，抽象财务图标本身的可识别度改进记为 S75 Backlog 28。

**结果（D1296）**：#1148 按组内盲认复测，新图 0/4，低于旧图在同一轮的 3/6，#1148 关闭不合并；UI-23c 的 7 个旧图标保留，本节的新路径不进代码。进一步改进归 S75 Backlog 28，改为用真实用户测试（[S76](S76.md) 仍列 P3）。

## 决定

| 编号 | 决定 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1296 | UI-23c 结论（TL 裁定，PO 记录）：<br>① #1148 关闭：组内盲认中新图 0/4，低于旧图的 3/6；现有图标保留，UI-23c 的新路径不进代码；映射表与 `nav-icons.json` 中这 7 项恢复为现行代码（`packages/web/src/app/icons.tsx`）的路径与含义，注明“D1296 保留现行图”，105 个键与代码逐字一致；UI-23c 节的新图只作记录；<br>② 记入 #1149 评审 N1、N2：c5 候选名单的范围逐类写明（菜单项 = 所在顶层分组的全部菜单项名 + 该分组的小标题名；分组 = 全部分组名；小标题 = 全部小标题名），回执逐条写候选数 n 与随机猜测的期望得分 Σ 1/n；<br>③ 进一步改进归 S75 Backlog 28（P3），用真实用户测试，不再以 AI 子代理盲认作为改图依据 | 界面 | TL 裁定（TL 转达）；#1148（关闭）；#1149 [评审](https://github.com/lingshf/ai-native-erp/pull/1149#pullrequestreview-6431961769) N1、N2；[S76](S76.md) |
| D1295 | UI-23c 盲认改为组内判定（TL 裁定，PO 记录）：<br>① 验收 c5 改为组内盲认：测试者只拿到该图标所在分组的菜单名与同层分组 / 小标题名，以及 20 / 16 px 原尺寸和 3 倍放大的图标截图，为每个图标选一个名字；≥ 8/10 通过，10 个中至少 4 个新图，“接近”记 0 分；覆盖 D1294 ② 的判定方法，阈值不变；<br>② D1294 的自由盲认（105 个全名单）保留为参考值，不作为通过条件；#1148 的结果为 1/10；<br>③ 抽象财务图标的可识别度改进登记为 S75 Backlog 28（P3） | 界面 | TL 裁定（TL 转达）；#1148 [QA 回执](https://github.com/lingshf/ai-native-erp/pull/1148#issuecomment-7892703982)；本文验收 c5；`S75.md` Backlog 28 |
| D1294 | UI-23c 七个图标重绘与盲认验收（TL 裁定，PO 记录）：<br>① 重画 `/bad-debt-allowance`、`/fx-rates`、`/fvoci-debt`、`/held-for-sale`（盲认说错）与 `/bank-reconciliation`、`shell.nav.liabilities`、`/fair-value-investment`（只说到接近），新图见本书 UI-23c 节与 json；<br>② 新增验收：未看过映射表的测试者随机盲认 10 个（至少含 4 个新图），≥ 8 个说对才通过，“接近”不算；<br>③ 23c 只换路径与注释，首屏 ≤ +350 B，CSS +0，其余 ±0；<br>④ 跨图同义标记：向下箭头 = 减值，上下箭头 = 按公允价值计量 | 界面 | TL 裁定（TL 转达）；#1145 QA [盲认回执](https://github.com/lingshf/ai-native-erp/pull/1145#issuecomment-7892323496)；本文 UI-23c 节 |
| D1293 | UI-23b 预算与 favicon（TL 代定，PO 记录）：<br>① 23b 首屏预算由 +300 改为 **+400**：双色站标的 JSX 与路径已无法再压，head `f5764ea` 实测 +373（run 50662760063）；`assets/index.css` 仍 +0，其余仍 ±0；覆盖 D1292 ⑦ 中 23b 首屏一项；<br>② favicon 按 Biome a11y（`noSvgWithoutTitle`）加 `<title>ai-native-erp</title>`；证据文件同步加入，验收 #7 要求逐字一致；<br>③ favicon 在 Chrome 深色标签栏上底板不可分（见 S75 Backlog 27），不阻塞 23b | 界面 | TL 裁定（TL 转达）；run 50662760063；本文“首屏与 bundle”、验收 #7；`S75.md` Backlog 27 |
| D1292 | UI-23 站点图标与菜单图标（PO 提议；① ② 及“窄屏显示图标”TL 已裁定，其余随 #1142 评审合并；实现 #1143、#1145）：<br>① 尺寸：菜单项（含收藏、最近、搜索结果链接）20 px，分组、小标题、列表标题 16 px；24 px 网格，每图一条线性 path，描边 1.75（20 px）/ 2（16 px），圆头圆角，`currentColor`；<br>② 窄屏（≤ 760 px）标签条显示图标，胶囊高 44 px 不变；<br>③ 105 个菜单图标逐项按本书映射表与 `UI-23-evidence/nav-icons.json`，换图须经 PO 改表后再改代码；新增菜单项的任务须同时加图标；<br>④ 站点图标：圆角方块 + 三道账页线 + 右上四角星（AI）；favicon 深底白线，顶栏 28 px 白底主题色线；✦ / 四角星不进任何菜单图标；<br>⑤ 代码：全部图标集中在唯一模块 `app/icons.tsx`（`navIcons`、`NavIcon`、`siteMark`、`SiteMark`），Sidebar 只加调用；<br>⑥ 无障碍：svg `aria-hidden` + `focusable="false"`，文字与可访问名不变；颜色默认 muted、悬停 text、当前页 primary，均 ≥ 3 : 1；<br>⑦ 分两片：23a 菜单（首屏 ≤ +5,600 B，`assets/index.css` ≤ +200 B）→ 23b 站点（首屏 ≤ +300 B，CSS ≤ +0）；其余 ±0，仅导出重命名可 ±50 B；<br>⑧ 不引入图标库；需要独立 QA（含 10 个图标盲认 ≥ 8） | 界面 | 用户需求原话（本文头部）；本文；`UI-23-evidence/`；D1066；D1076 ④；D1199；D1204；D1253；run 50233910397 |
