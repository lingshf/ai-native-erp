# v0.41.0 Demo 脚本（基于 v0.40.0 的脚本）

**v0.41.0 相对 v0.40.0 的变化**：保留 65 个旧场景，新增 66–70（中英文、1440 px、红 / 绿主题）：66 MA-21 高低点法（`#/management/high-low`，由目录“打开 MA-21”进入；b 2.1000、a 6,300.00、预测 6,500 时成本 19,950.00；解读后把预测业务量改为 8,000，66b 截“输入已更改，请重新解读”）；67 MA-21 并列最高（先解读样例，再把第 1 期业务量改为 7,000 与第 4 期并列：页面提示并列、不出结果表，已打开的解读面板保留并提示“输入已更改，请重新解读”，演示 AI 徽标在面板内）；68 `/trade` 付款条件行 ✦（N10W，不允许部分折扣：答案须含“整笔一次结清才享折扣”与“贷项等其他单据不享”，不得出现部分核销也享折扣）；69 面板打开时另一行（N30）的 ✦ 被阻止，Esc 关闭后焦点回到 N10W 的 ✦；70 FA-8 答案长度不超过 1200 字（中英）并引用三个销货成本数。`seed-docs.mjs` 新增播种付款条件 N10W（`allowPartialDiscount:false`）；N30 由 v0.4.0 的 `seed-trade.mjs` 播种（允许部分折扣）。目录行数 45 → 46。

**未经真实浏览器验证**：66–70 的选择器与文案取自 `packages/web/src` 与 `packages/infra/src` 的演示答案；假浏览器只证明流程接线，门 1 全过不等于真实页面可用，只有门 2 真实 Chrome 预演能证明。场景 66 的到达走目录链接并记录实际 `location.hash`；场景 70 的长度上限与三个成本数在真实答案上尚未验证。

**门 1 替身演练（本版脚本，v0.41.0）**：`stub-rehearsal.ps1 -Port 5741`（临时 OutDir 在仓库外），exit 0，输出末行 `REHEARSAL PASSED`。本版新增断言（用例 A）：stub 日志记录每次 `tradeTerms` 写入的 `termsCode` 与 `allowPartialDiscount`；happy path 恰有一次 N30（`allowPartialDiscount` 为 true，来自 seed-trade）和一次 N10W（为 false，来自 seed-docs），均返回 200，且 N10W 在 N30 之后。这是门 1 的替身演练半部；门 2 真浏览器预演未跑。


以下为 v0.40.0 的历史说明（文件名与路径已随本版改名，其余未改）。

**v0.40.0 相对 v0.39.0 的变化**：保留全部 58 个旧场景，新增 59–65（均带 ✦ 演示 AI 徽标检查，中英文、1440 px、红 / 绿主题）：59 FA-23 每股收益（`#/earnings-per-share`；加权股数 11,500,000、基本 1.00、稀释 0.88；解读后把 `#eps-profit` 改为 12,200,000.00，须出现“输入已更改，请重新解读”，另拍 `59b-fa23-eps-stale-<tag>`）、60 MA-19 现金预算（Q2 借款 150,000.00、全年利息 3,400.00、年末现金 111,600.00）、61 FA-24 预计负债（期望值 105,000.00、账面 100,000.00、首年利息 5,000.00、补偿资产 30,000.00）、62 MA-20 经济订货量（Q 600、合计 2,520.00、再订货点 80、自定批量 400 合计 2,720.00 多 200.00）、63 FA-25 借款费用（资本化 8 个月、专门借款 76,250.00、一般借款 48,166.67、资本化合计 124,416.67、费用化 331,833.33）、64 FA-9 净额抵销抽查（甲 计提 10,000.00、乙 转回 10,000.00，合计无需调整但仍逐项作分录；答案须含“各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录。”，不得含旧措辞“本期无需调整 / nothing is adjusted”，页面不得出现“本期无需调整，没有分录。”）、65 MA-19 全年不借款抽查（Q2 资本性支出改为 0.00；页面与答案须说明全年无需借款，不得出现借入 / 还款句）。目录行数 45（`CATALOGUE_ROWS`，截图名 `01-catalogue-46-…`）。脚本重命名为 `capture-` / `run-` / `steps-v0.40.0`。假浏览器增环境开关 `ERP_FAKE_NOTABLEFIGURE`、`ERP_FAKE_OLDNOTHING`、`ERP_FAKE_JOURNALNONE`、`ERP_FAKE_BORROWANSWER`、`ERP_FAKE_ALLREPAID`、`ERP_FAKE_ALLREPAIDPAGE`；自测增 59–65 的负例（缺提示、缺数字、64 旧措辞、64 页面 journalNone、64 缺抵销句、65 出现借款句 / 已还清句、65 缺“全年无需借款”）。`stub-server.mjs` 无需改动。

**更晚的核实（未经真实浏览器验证）**：59–65 的选择器与文案取自 `packages/web/src`、对应 web 测试与 `packages/core` 的契约，假浏览器只证明流程接线；只有门 2 真实 Chrome 预演才能证明。已知不确定处：FA-24 / MA-20 / FA-25 的结果区高于 900 px 视口时的滚动、`.eps-table` / `.cash-table` 首个匹配是否为目标表、FA-9 的 `#write-down-<行>-<字段>` 编号与“加一项 / Add an item”按钮名称、`?sample=MA-19` 与 `company=` 同在哈希中是否生效、MA-20 再订货点正则依赖 innerText 的分隔、65 年末现金 415,000.00 取自 web 测试。**计划与源码差异**：计划 README 写“不再说不调整任何东西”，源码实际措辞是“本期无需调整 / so nothing is adjusted”（`demo-ai-inventory-write-down.ts` 的 `noItemAdjusted` 分支），场景 64 据此断言其缺席；合计区的“无需调整 / No adjustment”对净额抵销是正常显示。

**v0.39.0 相对 v0.38.0 的变化（历史）**：capture 新增场景 55 MA-17 辅助部门分配（P1 三种方法 55,277.78 / 53,111.11 / 53,877.55；上移 S2 后逐级分配变为 56,000.00 并出现“输入已更改”提示，另拍 `55b-ma17-reordered-stale-<tag>`）、56 AI-29 维度定义页 ✦（“解读 DEPT”；打开 DEPT 后 COST 的 ✦ 须被“先收起当前解读”拦住）、57 FA-22 无形资产（第 1 年总费用 590,000.00（含摊销）、减值 70,000.00、第 4 年摊销 110,344.83；资本化支出改为 0.00 并勾选减值测试须显示“没有形成无形资产，不能做减值测试。”，另拍 `57b-fa22-no-asset-impairment-<tag>`）、58 MA-18 联产品（甲产品 72,000.00 / 80,000.00 / 83,636.36，进一步加工增量 18,000.00），目录行数 40。`seed-docs.mjs` 经 HTTP 增建两个维度定义 DEPT、COST，`seed-ids.json` 增 `dimensions`。`stub-server.mjs` 增 POST `/api/v1/dimensions`（契约字段与类型严格校验，否则 400）。

**PROC-12（D1131，模板要求 29）**：`run-v0.39.0.ps1` 的 `finally` 先写外部收据，再调用 `scripts/demo/assert-cleanup.ps1`；只有 `$receiptOk -eq $true` 才传 `-Demo` 与 `-ReceiptFile`；助手的非 0 退出码作为 runner 退出码，优先级为 try 内异常 > 账套存在但收据未确认（1）> 清场失败（2–7）。旧的 `demo-account removed` 标记已删除。`cleanup ok` 不等于证据；**三项独立证据**由两处落盘：runner 在 `finally` 里输出 `cleanup evidence:` 行并写 `cleanup-evidence.txt`（与收据同目录）——① 外部收据路径、行数、SHA-256（缺失记 `receipt missing`）；② 精确账套路径 `exists=<True|False>`；③ 端口 `listening=<True|False>`；账套仍存在或端口仍被监听而助手却返回 0 时，runner 退出 8。窗口入口 `window-commands.ps1` 窗后按**阶段固定路径**独立复查：`dry\account-receipt.txt` 与 `slot\account-receipt.txt` 各须存在且完整（首行 `account=erp-demo-<GUID>`、每文件一行、末行 `files=N` 与行数一致），收据所指账套目录在 `%TEMP%` 下不存在，且同目录 runner 自己的 `cleanup-evidence.txt` 须含 `helper exit=0`、与该收据行数及 SHA-256 一致的 `receipt` 行和同一账套路径 `exists=False`（`runner evidence bound=True`）；端口无监听。只缺 slot（或只缺 dry）、只有首行的假收据、缺 runner 证据文件都 `failed=cleanup`。runner 单独运行时收据缺失也不得成功（退出 9）。结果写 `OutDir\cleanup-evidence.txt` 并记入 `evidence-index.txt`；任一项不符即 `failed=cleanup`、退出非零。`stub-rehearsal.ps1` 含三个负例：G 文件句柄（`FileAccess.Read` + `FileShare.Read`）使账套删不掉 → 助手 exit 3、runner 退出 3，证据②为 `exists=True`（退出码传递由 G 证明）；B 端口被另一进程持续占用（`STUB_HOLDER_STAYS=1`）→ 助手报 `cleanup FAILED: port <n> listening pids=…`；B 的 runner 非 0 来自 `Assert-Owner` 异常，不证明助手 exit 4 的传递；E 收据写不了 → runner exit 1、账套保留、助手未收到 `-Demo`、证据①为 `receipt missing`。

**未经真实浏览器验证**：55–58 的选择器与文案取自 `packages/web/src`，假浏览器只证明流程接线，需门 2 真实 Chrome 确认，已知不确定处：FA-22 结果区里 590,000.00 的位置（`.intangible-results-body`）、MA-18 决策表里“18,000.00”的格式（`table[aria-labelledby="joint-decisions"]`）、“上移 S2”按钮的可访问名称（`上移 {code}`）。

## 历史记录（v0.35.0–v0.38.0；不作本版操作依据，本版数字只看“本版实际计数”表）

**v0.38.0 相对 v0.37.0 的变化**：capture 的场景由 48 个增至 54 个（基础截图 55 × 2 = 110 张，因场景 50 另拍 `50b-fa20-units-stale-<tag>`；门 1 假浏览器共记录 112 张，含 28 的 2 张 `-scrolled`；门 2 实拍张数以预演为准），目录行数 37（`CATALOGUE_ROWS`，截图名 `01-catalogue-37-…`）。新增 49 MA-16 变动成本法（两张利润表，差额 24,000.00；答案含 56000.00 / 80000.00 / 24000.00）、50 FA-20 工作量法（本期折旧 9,600.00、单位额 0.9600 仅显示；解读后切回直线法须出现“结果已更新，请重新解读” / “Result changed; interpret again”，旧答案仍在）、51 FA-21 收入确认（分摊 66,666.67 / 8,333.33 / 25,000.00，差额 12,916.66；答案含 12916.66）、52 会计事件详情 ✦（AI-26，标题旁按钮与隐私行）、53 汇率版本表 ✦（AI-28，仅被点行可用，其余 `aria-disabled`）、54 科目表 ✦（AI-27，内置科目 1000“编辑”禁用而 ✦ 可用）。`seed-docs.mjs` 经真实 HTTP 另建服务 SVC-DEMO、两条收款过账规则、一笔 1000.00 收款事件（来源 AI26-DEMO）与 JPY 两个版本的即期汇率（5.00 被 5.10 更正，每 100）；`seed-ids.json` 增 `eventRef`、`fxCurrency`、`fxFrom`、`builtinAccount`（1000）、`otherAccount`（1200）。自测 `capture.selftest.mjs` 共 28 项（含 49–54 的负例：缺差额、切回后无提示、差额错误、缺隐私行、他行 ✦ 可用、内置科目“编辑”可用）。

**审查修正**：① 标签键拆分：`ratesTable` 曾重复定义（后者覆盖前者），现为 `activityRatesTable`（作业分配率 / Activity rates，MA-7）与 `fxRatesTable`（汇率 / Rates，场景 53）；假浏览器按页面地址校验表名（activity-costing 页只认作业分配率与单位成本表，fx-rates 页只认汇率表），自测新增负例：MA-7 等待汇率表标签（旧覆盖的行为）必须失败。② 场景 52 的禁出标识符除全局 `WITHHELD` 外加入本场景的 `seeded.eventRef`（AI26-DEMO），自测负例向假答案注入该引用须被拒。③ `stub-server.mjs` 新增有状态路由：POST `/api/v1/services`、`/api/v1/posting-rules`（契约字段缺失/科目非 4 位 → 400 `api.error.business.shape`）、`/api/v1/events/preview` 与 `/confirm`（服务未建 → 404；规则缺 cash/offset → 400 `api.error.business.missing`；确认指纹与预览不符 → 409（指纹按公司 + 整个事件 + 命中的规则与服务重算，改金额/备忘/日期/公司后沿用旧指纹一律 409 `api.error.business.stale`，与真实 API 的 `compute` 重算一致，且不入账）；确认词不是 POST → 400）、`/api/v1/companies/<公司>/currencies` 与 `/fx-rates`（201；币种未登记 → 400 `api.error.fx.currencyUnknown`；字段非法 → 400 `api.error.fx.format`；同日同币再录入版本号递增）；其余写路由仍 404。`stub-rehearsal.ps1` 的 C 增加这些正例与 13 个负例。

**未经真实浏览器验证**：49–54 的选择器与文案全部取自源码（`VariableCosting.tsx`、固定资产 / 收入页、`business-events`、`fx`、`accounts` 与各 HTTP GUI 测试），需门 2 真实 Chrome 逐项确认：`section[aria-labelledby=variable-costing-results]`、`table#variable-costing-variable/-absorption`；`input[name=depreciation-method]`、`#depreciation-totalUnits/-priorUnits/-periodUnits`、`.depreciation-head` 内的提示；`table.revenue-table` 第 4 列与 `section.revenue-gap`；事件详情 `section.jv-detail` 的标题与 `small.event-interpret-privacy`；汇率表（名称“汇率 / Rates”）行按钮 `✦ 解读 <生效日> v<n>` 与 `small.fx-interpret-privacy`；科目表（“科目表 / Chart of accounts”）行按钮 `解读科目 <代码>` 与 `编辑 <代码>`。风险：右侧 ✦ 面板（约 420 px，fixed）可能盖住汇率表 / 科目表最右的 ✦ 列，因此 53/54 对 ✦ 状态按属性断言、几何只断言行与代码单元格，门 2 可能需要滚动。FA-21 的提示措辞（“输入已更改，请重新解读”）与 FA-20 不同，场景不断言它。


**v0.37.0 相对 v0.36.0 的变化**：capture 的场景由 36 个增至 48 个（48 × 2 = 96 张基础截图；门 1 假浏览器共记录 98 张，含 28 双语各 1 张 `-scrolled` 补拍，门 2 真实预演实拍 98 张），目录行数 35（`CATALOGUE_ROWS`，FA-15..FA-20 并入）。**36 现在有真实的 ✦**（AI-22：运行详情「解读这次结转 / Explain this posting」，答案须含“已冲销 / has been reversed”且不含批次号与科目代码），`noBadge` 豁免已删除，所有 shot 都必须带演示 AI 徽标。新增 37 FA-15 债权投资、38 FA-16 FVOCI 债权、39 FA-17 公允价值投资、40 FA-18 预期信用损失、41 FA-19 可转换债券、42 FA-20 折旧、43 加权平均/先进先出成本结转过账预览（“GL 核对”表，GL-COST-02/04）、44 作业成本过账（来源模块 ABCCOST，GL-COST-03）、45 分批法预览的两张 GL 核对表（GL-COST-05）、46/47/48 核销、调整、科目明细的 ✦（AI-23/24/25；48 的摘录只含前 3 行）。`seed-docs.mjs` 另过账 AR-ADJ37、AR-LEDGER37A/B（PARTY2，10×100），`seed-ids.json` 增 `settlementParty`、`settlementInvoice`、`adjustmentSource`、`ledgerAccount`。43/44 经 UI 写入临时账套，三个成本池/科目都用 prepare.mjs 已建的 5300。自测：`capture.selftest.mjs` 19 项（98 张含 2 张补拍，含 43–48 的负例）。**选择器来自源码，已在门 2 真实 Chrome 预演中逐项确认（四处与真实页面不符已修，见 #846）。** 下文凡写 36 个场景、72 张、29 行、`noBadge` 处，均为 v0.36.0 的历史记录，以本段为准。

**v0.36.0 相对 v0.35.0 的变化（S49）**：capture 的场景由 31 个增至 36 个（72 张，外加 A4 补拍），目录行数 29（`CATALOGUE_ROWS`）；新增 32 FA-12 权益法、33 FA-13 合并抵销、34 FA-14 租赁负债、35 GL-COST-01 成本结转预览 ✦、36 过账并冲销；28 英文宽表按回顾 A4 在 `.grid-wrap` 内滚到最右后补拍 `28-ma14-transfer-pricing-<tag>-scrolled.png`（中文不溢出则不补拍；只滚表格容器，视口与断言不变，末列表头须完整在容器内）。`prepare.mjs` 额外建 6 个可过账科目（1510 / 1520 / 1530 / 5200 / 2400 / 5300，非控制科目），35–36 用它们；场景 36 经 UI 写入临时账套（批次号 `JOBCOST-<ZH-RED|EN-GREEN>`），不碰其他账套。35 的答案不得含这六个科目代码。下文各节若仍写 31 个场景、62 张、27 行，均指 v0.35.0 的历史记录，以本段为准。选择器来自源码，门 2 真实浏览器预演逐项确认。自测 `capture.selftest.mjs` 现为 13 项（含 A4 补拍的末列裁切负例、“不溢出则不补拍”、33 的六组分录负例、36 的批次号负例与凭证页缺来源模块的负例）。假浏览器的答案按各场景真实的中英文句型给出：27 为 `2000.00 is under-applied and closes to cost of goods sold`，35（路由在 costing-postings 时）为 `the under-applied 2000.00 is debited`，互不借用；36 核对过账记录列表行（来源类型“分批法/Job order costing”与批次号）、运行详情的批次号（详情不渲染模块）、过账凭证页的“来源模块: JOBCOST”（Source module: JOBCOST）与含批次号的摘要。

**门 2 真实浏览器预演发现的不符（Demo 修正 PR 已修）**：33 的合并分录（六组）高于 900 px 视口，该场景像目录一样把视口调到实测高度；32/33 的分录预览与合并净利润区先滚入屏内再断言；35 的解读按钮真实文案是「解读 / Explain」（不是「AI 解读」），并滚到分录表可见；36 冲销后状态只在运行详情区内核对。36 的运行详情页没有 AI 界面（✦ 解读只在预览页），这一张 shot 以 `noBadge` 跳过“演示 AI 徽标在视口内”检查，其余检查（宽度、语言、主题、教学开关、无加载态）不变。

（以上为历史记录。）

## 本版验证与用法

这些脚本是发布文档，不是产品或 CI 代码。本 PR 的验证：语法检查；`shoot-guard.selftest.mjs`、`screen.selftest.mjs`（含顶层声明顺序守卫）；**capture 自测 `capture.selftest.mjs`（D1036 ① 门 1，70 个场景全量，152 张，59 项，另有负例，含场景 70 结果表离开视口的负例）**；**窗口入口桩测 `window-commands.selftest.mjs`（20 项，无浏览器；含清场三证据的负例：收据缺失、账套仍在、端口被占；含首读撞上独占写表头的重试，只重试 Win32 32/33，其余读错误归因快照并停窗）**；以及替身演练 `stub-rehearsal.ps1`（本版已跑，结果见文首“门 1 替身演练”）。自测的假 page 只按定位链的形状作答，证明场景流程、助手调用与断言接线（行数、引用数字、不得出现的标识符），**不证明选择器能匹配真实页面**；那是窗口前真实浏览器预演（门 2，D480）的事。`-SkipCapture` 与替身也都不启动浏览器。正式运行只能在 D442 时段内，且只通过单一入口 `window-commands.ps1`。

**59–65 的到达方式**：59–63、65 由目录“打开 <编号>”链接进入（`generate` + `openSample`），日志 `<tag> <编号> arrival` 记录到达操作和实际 `location.hash` 并断言路由；64（FA-9）直接 `page.goto` 目标 URL，日志标为“深链接”，**不能作为用户导航路径的证据**，只证明到达后的页面与答案。假浏览器的 hash 是替身值，真实 hash 由门 2 确认。

## 本版实际计数

按脚本实际计算（不从上一版复制）；下文的历史段落未改。

| 项目 | v0.41.0 实际 | 出处 |
| --- | --- | --- |
| 场景数 | 70 | `capture-v0.41.0.mjs` 的 `scenes` 数组（`capture.selftest.mjs` 断言 70，前缀表 66–70） |
| 基础截图 | 150（75 × 2；75 = 70 个场景 + 第二张 50b、55b、57b、59b、66b） | `capture.selftest.mjs` 的前缀表 |
| `-scrolled` 补拍 | 2（场景 28 中英各 1；门 1 假浏览器值，真实值以门 2 为准） | `capture.selftest.mjs`（152 − 150） |
| 实拍总数 | 门 1 假浏览器 152；门 2 真实 Chrome 张数以预演日志为准 | `node --test docs/demo/v0.41.0/scripts/capture.selftest.mjs`（59 项全过，152 张） |
| 目录行数 | 46 | `capture-v0.41.0.mjs` 的 `CATALOGUE_ROWS` |
以上计数以此表为准；更早版本的数字只在上方“历史记录”一节。

## 文件

- `run-v0.41.0.ps1`：新建临时账套（`%TEMP%\erp-demo-*`），启动演示 AI 应用，依次播种（`seed-trade.mjs`、`seed-docs.mjs`），每步前 `Assert-Owner`，启动 capture，清理。端口必须是时段批准的值，拒绝 4173。`-StubServer <路径>` 只替换真实树步骤（web dist、迁移、prepare 和应用本身），供替身演练用。
- `run-lib.ps1`：`Assert-Owner`（不符时报 `port owner mismatch <步骤> listeners=<PID 列表或 none>`，能区分被他人接管与无人监听）、`Write-AccountReceipt`（SHA-256 用 .NET；枚举、哈希、写入任一出错即抛异常，并回读核对行数）。`prepare.mjs`：沿用 v0.23.0，额外建存货控制科目 1310（库存商品必需）。
- `seed-docs.mjs`：经真实 HTTP API 保存场景要解读的单据，并写出 `seed-ids.json`：库存商品 STOCK（五个必填科目：收入 4000、存货 1310、销货成本 5000、盘亏 5000、盘盈 4000）与服务商品 SERVICE、采购发票 AP-STOCK34（过账凭证 = AI-14 的凭证）、销售发票 AR-STOCK34、订单 PO-DEMO35、报价 QT-DEMO35（有效期 = 当天 + 30 天）。
- `snapshot-loop.ps1`：包装 `scripts/slot/gate-snapshot.ps1`，工具退出后写 `<OutFile>.exit` 回执（退出码、行数、TSV 的 SHA-256、起止时间）。
- `stub-server.mjs`、`stub-rehearsal.ps1`：替身与演练（见下）。
- `screen.mjs`、`screen.selftest.mjs`：「元素是否整个在视口内（且在其滚动容器内）」的纯几何判定，`mustBeOnScreen` 用它；自测含 v0.36.0 首次干跑失败的真实数值（订单行表 y=995、视口高 900）的拒绝分支。`node --test docs/demo/v0.41.0/scripts/screen.selftest.mjs`。
- `capture-v0.41.0.mjs`：70 个场景 × 中文红 / 英文绿，1440 px；基础截图 150 张，另 2 张 `-scrolled`（计数见下表）。01 目录 46 行（行数是脚本顶部的常量 `CATALOGUE_ROWS`）；本版新增 66–70（见文首；场景 70 的截图绑定 FA-8 结果表单元格，与场景 14 同一锚点）。场景函数在 `scenes` 数组里按序注册（函数声明，无 TDZ 风险）。环境变量 `ERP_CAPTURE_FAKE_BROWSER` / `ERP_CAPTURE_SCENES` 只供自测使用，正式运行不设。
- `window-commands.ps1`（D1036 ②）：窗口的**唯一入口**，以其 SHA-256 申请批准。参数 `-AppRoot -ToolRoot -OutDir -Port`（拒绝 4173、两树相同、OutDir 在工作树内或非空）。顺序：app 树 `npm run build` → 后台 `snapshot-loop.ps1`（端口与 4173）→ 浏览器干跑（复验，失败即停）→ `slot-run.ps1`（`steps-v0.41.0.ps1`）→ 停止快照循环。每步在同一进程内即时把退出值追加到**该步自己的原始日志**（`build.log`、`browser-dry.log`、`slot-run.log`、`snapshot.tsv.log`）和 `window.log`，另写 `<步骤>.exit`（`exit=<n> at=<带时区偏移的时间>`）；快照循环须在浏览器阶段前有存活进程和**首个实际样本**（TSV 表头不算：snapshot 1 的数据行须覆盖应用端口与 4173 两个端口且无 error 行），干跑后进入正式 slot 前再查一次仍存活；提前退出、无首个样本、非零退出、180 s 超时、回执缺失或无效都算窗口失败（`failed=snapshot`，退出非零）；再复查清场三证据并写 `cleanup-evidence.txt`（见文首 PROC-12 段），不符即 `failed=cleanup`；最后写 `evidence-index.txt`（含 `cleanup-evidence.txt`）：每个 `.exit` 的 mtime（含时区偏移）、UTC mtime、字节数和**原始字节**的 SHA-256。任一步非零即停，不重试。
- `capture.selftest.mjs`、`fake-browser.mjs`（门 1）：`node --test docs/demo/v0.41.0/scripts/capture.selftest.mjs`，走全部 70 个场景（152 张），含负例（答案含不得出现的标识符、场景专属的缺项或错数、未知场景名，均须失败）。假 page 只证明流程与断言接线，不证明选择器。窗口入口另有 `window-commands.selftest.mjs`（`node --test`，桩树放 %TEMP%，不起浏览器，20 项；其中窗口入口桩测会在端口 4999 起一个 HTTP 监听（代码省略 host，绑定的是通配地址而非仅 loopback，会对本机所有网卡可见），只能在窗口之外、且 4999 空闲的隔离环境运行，窗口内不得运行），覆盖成功路径的退出证据、快照失败，以及清场三证据（只缺 slot 或只缺 dry 收据、收据只有首行、runner 证据文件缺失、账套仍在、端口被占均 `failed=cleanup`）。

## D1019：两个正式记录步骤

1. **清理前的账套清单**：runner 在 `finally` 里、删除账套前，把账套下每个文件的相对路径、字节数、SHA-256 写入 `<Shots 的上一级>\account-receipt.txt`（失败时也写；`-ReceiptFile` 可改位置）。**回执写不完整就不删账套**：保留账套、输出 `account kept at <路径>` 并以非零退出，由人处置。
2. **快照循环的退出码与回执**：开窗时用 `snapshot-loop.ps1` 起每分钟快照，不要直接起 `gate-snapshot.ps1`。窗口后 `run-through` 列出 `.exit` 回执的路径、SHA-256、行数。

## D1022

- ① 替身演练 `stub-rehearsal.ps1 -Port <非 4173> -OutDir <目录>`：A 通过；A 另核对回执里 demo.sqlite、隐藏文件 `hidden.txt` 与隐藏目录内 `.hidden-dir\inner.txt` 的字节数与 SHA-256 值及 `files=4`；B 端口在 12 次 seed 写入后被 holder 进程取走（holder 确认已监听才放行响应），`Assert-Owner "before documents seed"` 必须拒绝，并在同一条消息里断言 `listeners=<holder 的 PID>`、拒绝后 0 次写入、holder 0 次请求（原始请求日志 `stub-requests.jsonl`）、回执仍写出；F 无人监听（替身退出）必须同样拒绝且报 `listeners=none`；E 回执无法写入时退出非零、账套保留；C 替身是有状态的（模板 11）：必填字段、伙伴/商品/税码须已建、商品类型与必填科目（`trade-master-product.ts`）、单据方向与商品角色（`trade-inventory-lines.ts:18`）、报价有效期、发票须先预览再确认，不符返回 400，seed 未用到的写路由返回 404；C 同时有正例与 8 个负例（事件确认另有 4 个指纹绑定负例：改金额/备忘/日期/公司沿用旧指纹须 409，请求日志中 `/events/confirm` 无 200）；D 快照包装保留退出码与回执。窗口内的干跑不能代替它。`-OutDir` 必须是空目录或新目录，否则演练拒绝运行（旧证据不得混入）；请求日志缺失即失败。**本版（v0.40.0）尚未重跑替身演练，本修订不附其原始产物**；上一版（v0.39.0）的原始产物只是历史证据，不能当作本版结果，是否重跑由门 2 前决定（本版未改 `stub-rehearsal.ps1`）。
- ② 开窗前核对回执并把样本附在窗口申请里；窗口后 `run-through.md` 列实际产物（路径、SHA-256、行数），缺件按偏差报 TL。
- ④ 本版改变的全库计数是样例目录 46 行（见“本版实际计数”）。硬编码位置：`capture-v0.41.0.mjs` 的常量 `CATALOGUE_ROWS`（断言 ×2 与截图名 `01-catalogue-46-…` 都用它）和本 README；用户文档 `docs/user/teaching-samples.md` 须在日期 PR 前按仓库现状核对（应与 45 行一致，不一致按偏差报 TL）。
- ⑤ 每个解读场景都在拍前、拍后断言被解读对象在视口内可见（订单行表按订单号命名、未开票列（第 7 列）表头与两条业务行（不含汇总行）的未开票格 10、4 在滚动容器内可见、凭证标题与分录表含 1310、存货对话框与流水行、报价区域与明细行、发票列表含四个发票号），并断言答案里的数字与该表一致（分录行数、收发笔数、报价行数与有效期、发票张数）；答案不得出现订单号、报价号或 PARTY。

**未经干跑核实的点**：凭证分录表的选择器 `.jv-detail .jv-rows`（由源码推断）；存货流水表 `aria-labelledby='inv-movements-title'`；发票列表容器 `.tinv-list-scroll` 内的行按钮；报价区域名含报价号；各场景 demo 答案的措辞（如“共 N 行分录”“共 N 笔收发”“有效期至”“共 N 张发票”）与行数一致；（seed-docs 已由真实树 `-SkipCapture` 验证被接受。）这些任何一项不符，窗口内干跑会失败，不要放宽断言去迁就。

## 场景 21–25 的视口排查（v0.34.0 首次干跑后，沿用）

v0.34.0 首次干跑（窗口 SHA c7e0dfd）在场景 21 失败：订单行表在 y=995，落在 900 高视口之外。修法是拍前用 `revealBottom` 把被解读对象滚到视口内（底边距视口底 `REVEAL_MARGIN`=120 px，让上方的标题与金额一起入镜；✦ 面板是 `position: fixed`，始终在屏），断言不变（D11），并按 D1022 ⑤ 新增“答案元素在视口内”的断言；`shoot` 对这些场景用 `keepScroll`，不再回滚到顶部。

| 场景 | 被解读对象与断言 | 首屏落在视口外的风险 | 处理 |
|---|---|---|---|
| 21 订单 | 订单行表（按订单号命名；断言第 7 列表头与两条业务行的未开票格 10 / 4 在容器内可见，汇总行不计行数；整段表头最窄 1040 px，抽屉打开后放不下，故不整表判定） | 已发生：订单页顶部是列表与筛选，行表在 y=995 | `revealBottom(行表)` |
| 22 凭证 | `.jv-detail` 标题 + `.jv-rows` | 有：凭证详情在列表与表单之下，位置未知 | `revealBottom(.jv-detail)`，标题与分录表仍各自断言 |
| 23 存货 | 对话框标题 + 流水行 | 有：流水表在商品信息之下，对话框内部可能要滚动 | `revealBottom(流水行)` |
| 24 报价 | 报价区域 + 明细行 | 有：区域在列表与表单之下，区域整体须入视口 | `revealBottom(区域)` |
| 25 发票列表 | 列表容器内四个发票号的单元格 | 较低：列表在页首筛选之下，仅四行；仍统一处理 | `revealBottom(列表)` |

边界：如果被滚动的元素加上其标题高于视口，`mustBeOnScreen` 会如实失败，不会放宽。这些位置判断来自源码与 21 的失败截图，不是浏览器运行；仍由窗口内的浏览器干跑首次验证（脚本没有场景子集开关，干跑跑全量）。

## v0.34.0 第二次窗口干跑（cdd25f4）：TDZ 缺陷

干跑在场景 21 失败：`ReferenceError: Cannot access 'answerText' before initialization`。原因是 #768 新增的顶层 `const answerText`、`WITHHELD`、`rowCount` 写在场景循环（顶层 `try {`）之后，而场景在文件顶部就开始执行；顶层 `const` 不提升。修法：三者移到 `PAYMENT_PROMPT` 之后、场景开始之前。防护：`screen.selftest.mjs` 的顺序守卫要求 `try {` 之后不得再出现顶层 `const`/`let`/`var`（旧脚本恰好报这三处）。Biome 的 `correctness/noInvalidUseBeforeDeclaration` 经试验**抓不到**（使用点在函数体内，规则不报），所以没有采用。
**仍无浏览器覆盖的路径**：Node 自测和替身都不启动浏览器，选择器、锚点、`revealBottom` 实际滚动、各场景函数体都尚无浏览器验证：本版须先经门 2 真实 Chrome 预演（窗口前）；此前的“窗口内全量干跑”只是历史做法（假 page 不覆盖选择器）；本守卫只覆盖声明顺序，不覆盖函数体内的其他运行时错误。

## 场景 26–31 未经真实浏览器核实的点（门 2 预演要逐项确认）

- 26：解读按钮名、结果表标题“当期所得税、递延所得税与所得税费用”，答案引用未格式化的 252500.00。
- 27：表名“分批成本单”，其中含合计 182,500.00（由样例推断，未核实），答案引用 2000.00。
- 28：`section.transfer-range` 内同屏含 38.00 与 50.00。
- 29/30：列表 aria-label“订单列表”/“报价列表”，按钮“AI 解读当前列表”，答案“共 N 张订单/报价”，行数与表一致。
- 31：从发票列表打开 AP-DEMO，对话框 aria-label 含发票号，按钮“AI 解读这张发票”，答案“共 N 行：”，不得含发票号；Esc 只关 ✦ 面板。
- 任何一项不符，预演会失败：按失败修脚本并重跑自测与预演，不放宽断言。

**真实浏览器预演发现的问题（均只改滚动与定位，视口断言未放宽；修后 `-Port 4391` 全量预演 exit 0、62 张）**：

- 26/27：结果表顶部被滚到视口上方（y=-23）。新增 `revealTop`，先把结果表顶部放到视口顶部下 `REVEAL_MARGIN` 处再断言。
- 28（英文）：对比表比 1440 视口宽，设计上在自己的 `.grid-wrap.scroll-hint` 内横向滚动。改为断言滚动容器完整在视口内，且容器内方法列表头、首个数值列表头和首个方法名完整可读（与场景 21 同法，不要求整张宽表进视口；自测含裁切负例）；范围区仍断言含 38.00 与 50.00。
- 31：对话框内另有 ✦ 面板的 h3，标题改取首个 h3；真实状态徽章文本为“符号 + 词”（如 `! 未结`），取最后一个词比较。
- 替身页同步为真实结构，断言未削弱。
## 门 2 真实 Chrome 预演记录（v0.40.0，工具树 5f459754 起，含本次修正）

**预演 1**（端口 5731，应用树 `f1b1593067b923442311cfaca4779d751fe15928`，工具树 `573b56c2e9cfcdfa49134278a16b513562377e15`）：场景 65（中文）失败，exit 1。原因是脚本缺陷：`repayment` 正则匹配到答案里恒有的“会计原理”段中的“季末先还最早的借款”。清场三证据齐：收据 10 行，sha256 `444759580f27b1c2366c484018466c03ed120f04ba3a86ea59de8b0cedce6222`，账套 exists=False，端口 5731 未监听。

**预演 2**（端口 5731，同上）：修为“检查前先去掉会计原理段”后，中文组合通过，英文组合（en-green-1440）的 MA-20 失败，exit 1：`reorder point is 80(?![\d.,])` 把句末的“80.”当成小数而拒绝。脚本缺陷，非产品缺陷。清场三证据齐（账套 exists=False，端口未监听）。

**预演 3**（端口 5731，应用树 `f1b1593067b923442311cfaca4779d751fe15928`，脚本为本 PR 修正后）：exit 0，`capture done shots=140`，`capture exit 0`；收据 10 行，sha256 `85ab03648e863c0b61d9cfe25422cfe0ce4b0d4e528192257f7a716124808b59`，账套 `erp-demo-bd405e40-44c2-43ee-80f5-dec34b0b42d6` exists=False，端口 5731 listening=False。

修正：`ma19NoBorrowing` 只对去掉“会计原理/Accounting principles”段的答案检查借款和还款；肯定句与年末现金仍对全文断言。`reorder point is 80` 的后断言改为 `(?!\d|[.,]\d)`。假浏览器的无借款答案补上同样的原理段，借款句与“全部还清”句注入首段（负例仍有效）。capture 自测 53/53。

注：预演 1、2 用的脚本是各自当时的工作区版本（预演 2 为未提交的中间修正），预演 3 的脚本即本 PR 的头提交内容。替身演练尚待在合并后的工具树上执行，结果另贴。

## 门 2 真实 Chrome 预演记录（v0.41.0）

**预演 1**（随机端口 5683，应用树 `2c00d53d2d3d528a68aac2d7ed21fa996d796c4f`，工具树 `9c3101f4e517302f6300f5dc23f73b48b7d4cac3`，两树取包后 `git status --porcelain` 均为空；`gate-snapshot -Once` exit 0，5683 与 4173 各一行 `pid=none`）：`window-commands.ps1` 在场景 67（中文）失败，capture exit 1，`window-commands` exit 1。场景 66、66b（中文）已通过。此前 build exit 0。SHA-256：capture `c361c779d29720e7362065c1dc9f63cc026076a36070d389736fb2b89077aae8`，run `637c47856241c42a7f313dd62521cf9da471696f8d28e841820e594b40846522`，window-commands `09a47b5ac95e40dccd63c07634930bcbf7b765ce7ded11f50e73b30f489a8b07`。清场三证据齐：收据 10 行，sha256 `35c60a4cedc6d8ff2fd82fc1c2d6e3070d2990953ba1ffcf7a2add842f80c393`，账套 exists=False，端口 5683 listening=False。

原因（脚本缺陷，非产品缺陷）：并列页没有解读面板，“演示 AI”徽标只在页头；场景 67 为让并列说明可见先 `revealTop`，页头滚出视口，`shoot` 的徽标护栏报 `demo-AI badge not inside the viewport`。

修正：场景 67 在第一次检查前滚回页顶（检查回调之外，回调在截图后还会再跑，不能移动视口），截图不再保留滚动位置；并列说明与徽标须同屏，由原断言保证。预演需在合并后的工具树上重跑。

**预演 2**（端口 5979，应用树 `2c00d53d2d3d528a68aac2d7ed21fa996d796c4f`，工具树 `d55bf679408a79b19ff644e6429739f07559f885`，取包 exit 0、`git status --porcelain` 为空，`gate-snapshot -Once` exit 0）：capture 在场景 55b（中文）截图超时（`TimeoutError`），`window-commands` exit 1。运行期间系统时钟从 00:40 跳到 14:05（日志起止相差约 13 小时），内置快照循环因此 exit 9（到 `-MaxMinutes`）；判为环境事件，不是脚本缺陷，场景 55b 不是本版新增场景，未改动。SHA-256：capture `7b5050de784e596da606cb379aedf7c0488e380942a58d98ff4013113de619d6`（预演 3 相同），run `637c47856241c42a7f313dd62521cf9da471696f8d28e841820e594b40846522`，window-commands `09a47b5ac95e40dccd63c07634930bcbf7b765ce7ded11f50e73b30f489a8b07`。清场三证据齐：收据 10 行，sha256 `0f379ecd68ae61fe2da21da295786a0908603eb0be38d1efea9df9772d0c9adb`，账套 exists=False，端口 5979 listening=False。

**预演 3**（端口 5979，同上两树，`gate-snapshot -Once` exit 0）：场景 67（中文）失败：`MA-21 tie note is not inside the viewport`，并列说明位于页顶向下约 1278 px，900 px 视口放不下页头徽标与说明。脚本缺陷，非产品缺陷。清场三证据齐：收据 10 行，sha256 `8adbffedf9ff76f053a32376e6e441fe49ae975ab6663c7dec8912f71a670802`，账套 exists=False，端口 5979 listening=False。

修正：场景 67 与目录场景同做法（各场景独立浏览器上下文），把视口高度设为并列说明底边加 60 px，再回到页顶检查与截图。capture 自测 59/59。预演需在合并后的工具树上再跑。

**预演 4**（端口 6011，应用树 `2c00d53d2d3d528a68aac2d7ed21fa996d796c4f`，工具树 `c344e6b7ec7b482eeaf4fa4aa427734c2cf5e6f0`，取包 exit 0、`git status --porcelain` 为空，`gate-snapshot -Once` exit 0）：场景 67（中文）失败，capture exit 1，`window-commands` exit 1：`demo-AI badge not inside the viewport`。预演 3 的并列说明越界已修好（说明在屏）；失败截图显示并列页没有解读面板，页面上没有“演示 AI”徽标（徽标只属于解读面板与命令栏弹层）。脚本缺陷，非产品缺陷。SHA-256：capture `24f92053857c1f103cc86bce6c23f679a8dd6ce33c64f7a91147b0fb7273e733`，run `637c47856241c42a7f313dd62521cf9da471696f8d28e841820e594b40846522`，window-commands `09a47b5ac95e40dccd63c07634930bcbf7b765ce7ded11f50e73b30f489a8b07`。清场三证据齐：收据 10 行，sha256 `d744bd9bca2024f6639a159f4d955ff8c136a92406ca3cf32d0aafc75047d45e`，账套 exists=False，端口 6011 listening=False。

修正（TL 裁定：AI 必须全程可见，不得给场景 67 开徽标豁免，已撤销曾提议的 `shoot` 的 `badge: false` 选项）：场景 67 先打开并发送样例的 ✦ 解读，再把第 1 期业务量改为 7,000；并列页上已打开的面板保留（并列只阻止未打开的 ✦），徽标在面板内。守护：并列说明在屏并点名第 1、4 期，没有结果表，✦、输入已更改提示与旧答案都在屏，徽标护栏不变。视口高度取并列说明与答案底边较大者加 60 px。预演需在合并后的工具树上再跑。

**预演 5 与正式窗口**（#944 合并后）：预演 5（端口 5641，应用树 `2c00d53d2d3d528a68aac2d7ed21fa996d796c4f`，工具树 `4cd89511ceb7e9b9c219b877255936edb530b95a`）exit 0、152 张、`failed=none`。正式窗口（端口 5347）同两树通过，QA 视觉 PASS，协调者裁定 Demo 通过。已知缺口：场景 66b 回调未断言高低点表在屏（模板 27(c)），见 `../run-through.md`。#944 squash 标题“no demo-AI badge by design”已过时，实际场景 67 保留徽标。
