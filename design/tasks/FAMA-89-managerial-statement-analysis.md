# FAMA-89 管理用财务报表分析：改进的杜邦分析体系与连环替代（MA-41）

- 来源：[S83](S83.md) 有序 Backlog ②（`design/tasks/S83.md:18`、`:41`）；设计决定 **D1337**（TL 分配编号；题目由 PO 在 S83 定下，设计由 PO 决定，随本书 PR 评审）。样例号 MA-41；任务书号 FAMA-89。题目：CPA《财务成本管理》“财务报表分析和财务预测”章的**管理用财务报表体系**与**改进的杜邦分析体系**：权益净利率 = 净经营资产净利率 + 杠杆贡献率，并用连环替代法把两年权益净利率的变动分解到净经营资产净利率、税后利息率与净财务杠杆三个因素。
- **排期**：一个开发位（[S83](S83.md) 位 C，`design/tasks/S83.md:72`），与 S83 ①（FAMA-88，FA-43 售后租回，位 B）**并行**；两项可同时开发，后合并者 rebase 并按实际值改写计数（见“冲突域”）。位 A 的 ③（Backlog 39 拆分 demo-answer 搜索文件，#1214）**已合并**，不再阻塞本项；按 PO/TL 决定，本项范围加入 `slow2`（见“结果 JSON 与 ✦”）；④（Backlog 42 深链接）可能改 `management/calculator-page.ts`（`:64`）。
- 基线：main `f5aafcd8`（`f5aafcd87d93d12c6a26f6535780ad1e6c5c8083`）。`1baf03ba..f5aafcd8` 只有 #1213（S82/S83 文档与决定）与 #1214（S83 ③：`packages/infra/test/support/demo-answer-search-scopes.ts`、`demo-ai-answer-search*.test.ts` 与 `scripts/test-shard-weights.json`），其余代码行号与 `1baf03ba` 相同；这三处的行号在 `f5aafcd8` 上重核。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏按 D1324 判定（gzip Δ ≤ +200 B 且原始 Δ ≤ +600 B，见“性能·预算”）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-89-managerial-statement-analysis.md` @ `<main 上的提交>`”（规则 22）。**PR 首次推送时正文就带“## AC / DoD”一节**，逐条列出本书验收 #1–#18，每条写证据或“待窗口”（S82 行动项）。
- 样例按钮统一措辞：“载入教学样例 MA-41” / “Load teaching sample MA-41”。
- **结构照 [FAMA-87](FAMA-87-project-sensitivity.md)**（MA-40 投资项目敏感分析，`packages/web/src/project-sensitivity/`）：它有不带符号的两位小数字段、整组规则（200 + `invalid`）、三张至多 3 列的结果表与两个精确论断，本页全都有。**凡本文没写的做法，一律照 FAMA-87 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason`（`:20`–`:29`）与 `useSampleDeepLink`（`:35`–`:48`）（D1298；MA-40 的写法见 `packages/web/src/project-sensitivity/ProjectSensitivity.tsx:15`、`:72` 与 `use-project-sensitivity.ts:2`、`:16`）。`thisMonth` 与 `closedPanel` **只导入，不复制**（`ProjectSensitivity.tsx:7`、`:27`、`:109`）；**不改** `packages/web/src/ui/this-month.ts` 与 `calculator-page.ts`（#1204 N3；S83 ④ 可能改后者，本页只导入）。
- **登记顺序**：`projectSensitivity` 是 `f5aafcd8` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:457`–`:461`，数组结尾 `:462`）。S83 ① 的 FA-43 范围排在它之后，本项 `managerialStatementAnalysis` 排在 ① 之后：`projectSensitivity` → ①（FA-43）→ `managerialStatementAnalysis`（`design/tasks/S83.md:63`）。① 未合并时本项直接追加在 `projectSensitivity` 之后，① rebase 时插到两者之间。
- **与 FAMA-87、FA-5、MA-36、MA-29、MA-32 的主要不同**：
  - **10 个字段，分上年、本年两组**，每组 5 个金额：营业收入、税后经营净利润、税后利息费用、净经营资产、净负债；都是不带符号的两位小数。
  - **结果有三张表**：管理用报表摘要（6 行 × 上年 / 本年）、改进的杜邦分析（8 个比率 × 上年 / 本年）、连环替代（4 步 + 合计）。
  - **3 条整组规则**，依次判定（见“计算”）；命中即 200 + `invalid`，模型调用 0 次。
  - **两个论断**：`spread`（本年经营差异率 `positive` / `negative` / `zero`）与 `mainDriver`（影响绝对值最大的因素 `operating` / `interestRate` / `leverage` / `tie`）；12 个组合中 11 个可达，各有固定见证；都按**精确值**判定。
  - **舍入差的固定脚注**：每个显示值由精确值只舍入一次，所以三项影响之和、RNOA + 杠杆贡献率等可能与显示的合计差 0.01（复算证明至多 0.01，见证 r）。
  - FA-5 是传统杜邦（总资产、净利润、平均余额），MA-36 用三个比率相乘；本页是改进的杜邦体系，区分经营与金融，见“与已有页面的区别”。
  - MA-41 加入 MA 节已有的“财务报表分析和财务预测”组（MA-29、MA-36 之后），**MA 组数不变，仍为 21**。

## PO 已定

以下 4 条由 PO 在本书中定下（D1337），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **净利润可以为负**（因而权益净利率可以为负）：恒等式 ROE = RNOA + (RNOA − i) × L 在 NI < 0 时仍精确成立（见证 f：净利润 −5,000.00，ROE −5.00%），连环替代也照常有意义；只有股东权益不为正时净财务杠杆失去意义，由整组规则 1 阻断。税后经营净利润不为负（下限 0），经营亏损不在本页范围。
2. **整组规则 2、3 是为表格宽度与可读性设的教学边界**：任一年税后经营净利率或税后利息率 > 100%，或净经营资产周转次数或净财务杠杆 > 100，即阻断。由此所有比率与影响有界（见“宽度”）。若评审认为过严，须重算宽度与 D990 上界。
3. **舍入差用固定脚注，不显示“差额”行**：合计行显示精确变动的舍入值，不是三项显示值之和；脚注始终显示（不只在有差时显示），因为随机段中约 28% 的组合有 0.01 的差（见“论断清单”）。
4. **样例数字**：PO 在 S83 讨论时给的示例数字（上年营业收入 5,000,000 等）改为下表数字：示例数字的本年税后经营净利率 7.6%、净财务杠杆 2/3 等多处不能整除，表中出现循环小数与舍入差；下表每个显示值都精确（无舍入），且杠杆效应 +2.10 个百分点是三项中最大的，适合作为讲解主线。

## 来由

- **难点**：CPA《财务成本管理》“财务报表分析和财务预测”章“管理用财务报表体系”与“管理用财务分析体系”。学生常错在五处：
  1. 把总资产、总负债直接用于杜邦分析：改进的体系用**净经营资产**与**净负债**（净经营资产 = 净负债 + 股东权益），利润分为税后经营净利润与税后利息费用；
  2. 净财务杠杆与权益乘数混淆：净财务杠杆 = 净负债 ÷ 股东权益（样例本年 1,200,000 ÷ 1,500,000 = 0.80），不是总资产 ÷ 股东权益；
  3. 不理解经营差异率：杠杆贡献率 = (净经营资产净利率 − 税后利息率) × 净财务杠杆，差异率为负时借款**降低**权益净利率（见证 d：本年 RNOA 5.00% < 税后利息率 7.00%）；
  4. 连环替代顺序与基数：按 RNOA → 税后利息率 → 净财务杠杆依次替换，每一步都在上一步的基础上替换，三项影响之和恰等于权益净利率的变动（样例 −1.50 − 0.50 + 2.10 = 0.10）；
  5. 只看结果不看分解：样例两年权益净利率几乎相同（19.50% → 19.60%），但经营盈利能力下降了 1.50 个百分点，是提高借款比重（杠杆 0.50 → 0.80）掩盖了经营的下滑。
- **现状缺口**（`f5aafcd8` 上实跑）：
  - P1：`git grep -n -I -e "managerial-statement-analysis" -e "managerialStatementAnalysis" -e "ManagerialStatementAnalysis" -e '"msa\.' -e "msa-" f5aafcd8 -- packages scripts docs/user` 为 **0 行**；路由、✦ 范围名、文案键前缀 `msa.` 与 id `msa-` 都未被占用。`git grep -n -I -w -e "MA-41" -e "ma41" -e "FAMA-89" -e "D1337" f5aafcd8 -- packages scripts docs/user` 为 0 行。
  - P1′：`git grep -n -I -e "管理用资产负债表" -e "管理用财务报表" -e "净财务杠杆" -e "经营差异率" -e "杠杆贡献率" -e "连环替代" -e "税后利息率" -e "净经营资产净利率" f5aafcd8 -- packages docs/user` 为 **0 行**。
  - P1″：`git grep -n -I -e "净经营资产" -e "税后经营净利润" f5aafcd8 -- packages docs/user` 为 **11 行**，都属 MA-29 资金需要量预测（“融资总需求等于净经营资产的增加”，如 `packages/core/src/contracts/funding-need-forecast-claim-text.ts:64`、`:66`，`packages/web/src/funding-need-forecast/funding-need-forecast-labels.ts:20`、`:55`），只作说明，不是输入，也不计算比率。
  - P1‴：`git grep -n -I -e "杜邦" -e "DuPont" f5aafcd8 -- packages/web/src packages/core/src docs/user` 的命中都是 FA-5 传统杜邦（`docs/user/ledger.md:52`、`packages/core/src/contracts/financial-ratios.ts:158`、`packages/web/src/ledger-reports/ratio-analysis-labels.ts:53`、`:97`）、MA-36 的说明（`docs/user/management-accounting.md:276`）与投资中心（`packages/web/src/management/investment-center-labels.ts:80`）。
  - P2：✦ 范围 106 个（`git --no-pager grep -c "kind: z.literal(" f5aafcd8 -- packages/core/src/contracts/ai-interpret.ts`）、导航 102 个入口（`git --no-pager grep -c "{ to: " f5aafcd8 -- packages/web/src/app/navigation.ts`）、样例 82 个（`packages/infra/test/http/demo-textbook.test.ts:199`）；迁移末号 039（`packages/infra/migrations/sqlite/039-accruals.sql`）。
- **与已有页面的区别**（都不改）：
  - **FA-5 财务报表分析**（`#/ledger-reports` 的“比率分析”视图，`docs/user/ledger.md:52`；样例目录 FA 节“财务报表分析”组，`demo-textbook.test.ts:221`；任务书 `design/tasks/FAMA-14-15-teaching-samples-3.md:43`）是**传统杜邦**：读账簿数据，净资产收益率 = 净利率 × 总资产周转率 × 权益乘数，用平均余额（`packages/web/src/ledger-reports/ratio-analysis-labels.ts:51`），不区分经营与金融，没有连环替代。本页不读账，输入已编好的管理用报表数字，用期末数，区分经营与金融，并做两年对比的因素分析。
  - **MA-36 可持续增长率**（`/management/sustainable-growth`，`docs/user/management-accounting.md:274`–`:283`）输入销售净利率、期末总资产周转次数、期末权益乘数三个比率（`packages/web/src/sustainable-growth/sustainable-growth-labels.ts:21`–`:23`），ROE = PM × AT × EM，再算增长率；它的说明也引用 FA-5（`design/tasks/FAMA-80-sustainable-growth.md:33`）。本页不算增长率，权益净利率按“净经营资产净利率 + 杠杆贡献率”拆分。两页都用期末数，所以本页“期末”的教学简化与 MA-36 一致。
  - **MA-29 资金需要量预测**（`/management/funding-need-forecast`，`docs/user/management-accounting.md:264`–`:272`）用经营资产、经营负债的销售百分比推算净经营资产的**增加**（`funding-need-forecast-labels.ts:55`），不计算任何比率。本页的“净经营资产”是同一概念，作为输入。
  - **MA-32 企业价值评估**（`/management/enterprise-valuation`，`docs/user/management-accounting.md:316`–`:325`）输入的是**净债务**（可为负，`:320`），从实体价值中扣除得股权价值，不输入净经营资产，也没有比率分析。本页的净负债必须为正（净金融资产不在范围）。
  - MA-40 投资项目敏感分析（`docs/user/management-accounting.md:37`）是本书的结构样板，题目无关。

## 设计

### 口径（页面固定说明）

- 本页由上年与本年两期的管理用财务报表数字——营业收入、税后经营净利润、税后利息费用、净经营资产、净负债——计算股东权益、净利润与改进的杜邦分析体系的 8 个比率；再用连环替代法，按净经营资产净利率、税后利息率、净财务杠杆的顺序，把权益净利率的变动分解为三个因素的影响。
- **教学简化**（固定说明逐条写出）：
  1. 管理用财务报表已经编好：本页不做把资产负债表、利润表项目重分类为经营项目与金融项目这一步，也不分摊所得税；
  2. 资产负债项目都用**期末数**（教材也有用平均数的写法），所以权益净利率 = 净利润 ÷ 期末股东权益；
  3. 股东权益 = 净经营资产 − 净负债，净利润 = 税后经营净利润 − 税后利息费用；净负债须为正（净金融资产不在本页范围），税后经营净利润不为负（经营亏损不在本页范围），净利润可以为负；
  4. 权益净利率 = 净经营资产净利率 + (净经营资产净利率 − 税后利息率) × 净财务杠杆，与净利润 ÷ 股东权益精确相等；
  5. 连环替代按净经营资产净利率 → 税后利息率 → 净财务杠杆的固定顺序，顺序不同，各因素的影响也不同；
  6. 每个值由精确值各自舍入一次，表中各项相加或相乘可能与显示的合计或结果相差 0.01；
  7. 论断按精确值判定：经营差异率显示 0.00 时仍可能为正或为负。
- 只计算，不读账，不生成凭证。

### 输入（10 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| S0 | `priorRevenue` | 上年营业收入 | Revenue (prior year) | 0.01–999,999,999.99 |
| P0 | `priorOperatingProfit` | 上年税后经营净利润 | After-tax operating profit (prior year) | 0.00–999,999,999.99 |
| I0 | `priorInterest` | 上年税后利息费用 | After-tax interest (prior year) | 0.00–999,999,999.99 |
| A0 | `priorNetOperatingAssets` | 上年净经营资产 | Net operating assets (prior year) | 0.01–999,999,999.99 |
| D0 | `priorNetDebt` | 上年净负债 | Net debt (prior year) | 0.01–999,999,999.99 |
| S1 | `currentRevenue` | 本年营业收入 | Revenue (this year) | 0.01–999,999,999.99 |
| P1 | `currentOperatingProfit` | 本年税后经营净利润 | After-tax operating profit (this year) | 0.00–999,999,999.99 |
| I1 | `currentInterest` | 本年税后利息费用 | After-tax interest (this year) | 0.00–999,999,999.99 |
| A1 | `currentNetOperatingAssets` | 本年净经营资产 | Net operating assets (this year) | 0.01–999,999,999.99 |
| D1 | `currentNetDebt` | 本年净负债 | Net debt (this year) | 0.01–999,999,999.99 |

- 两个字段组“上年” / “Prior year”与“本年” / “This year”，组内顺序同上。标签带年份，是为了 ✦ 原因与字段错误能唯一点名字段。
- 都是 `decimal`，至多 2 位小数，不带符号。先 trim 再查长度（20 字符规则）、正则、`required` → `invalid` → `out_of_range` 的判定顺序，**都照 MA-40** `packages/core/src/contracts/project-sensitivity-fields.ts`（错误码 `:43`，`MAX_TEXT` `:50`，trim `:52`，正则 `:59`，判定函数 `:67`–`:78`）；本页没有整数字段，不要 `whole`。`-0`、`25%`、`1e3` 为 `invalid`；`0100.5` 合法，规范值 100.50。
- 上限 999,999,999.99 与 MA-29 相同（`packages/core/src/contracts/funding-need-forecast-fields.ts:9`）。下限：营业收入、净经营资产 0.01（作分母）；净负债 0.01（作税后利息率的分母，净金融资产不在范围）；税后经营净利润、税后利息费用可为 0（无借款成本或经营恰好不盈利，复算见证 o）。
- **字段错误用例**：

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 上年营业收入清空 | `required`（✦ 点名“上年营业收入”） |
| n2 | 上年营业收入填三个空格 | `required`（trim 后为空） |
| n3 | 本年税后利息费用 = `-1` | `invalid`（不带符号） |
| n4 | 本年净负债 = `1.234` | `invalid`（✦ 点名“本年净负债”） |
| n5 | 上年税后经营净利润 = `1e3` | `invalid` |
| n6 | 本年营业收入 = 21 个 `1` | `invalid`（超过 20 字符） |
| n7 | 本年净负债 = `0` | `out_of_range`（下限 0.01） |
| n8 | 上年净经营资产 = `1000000000` | `out_of_range`（上限 999,999,999.99） |

### 计算

金额以分表示；精确计算（bigint 与分数），**舍入一律半分远离零**（`roundedUnits`，`packages/core/src/contracts/exact-decimal.ts:5`；负数按绝对值舍入后加负号），每个显示值只舍入一次；两位小数文本用 `fixed`（`:14`）。每一年 t ∈ {0 上年, 1 本年}：

| 符号 | 项目 | 公式（精确） | 显示 |
| --- | --- | --- | --- |
| E | 股东权益 | A − D | 金额 2 位 |
| N | 净利润 | P − I | 金额 2 位 |
| PM | 税后经营净利率（%） | P ÷ S × 100 | 2 位 |
| AT | 净经营资产周转次数 | S ÷ A | 2 位 |
| R | 净经营资产净利率（%） | P ÷ A × 100（= PM × AT） | 2 位 |
| i | 税后利息率（%） | I ÷ D × 100 | 2 位 |
| s | 经营差异率（%） | R − i | 2 位 |
| L | 净财务杠杆 | D ÷ E | 2 位 |
| c | 杠杆贡献率（%） | s × L | 2 位 |
| ROE | 权益净利率（%） | R + c（= N ÷ E） | 2 位 |

- 周转次数与净财务杠杆 2 位小数，照 MA-36（`packages/core/src/contracts/sustainable-growth-calc.ts:54` 用 `fixed(roundedUnits(…), 2)`；“期末总资产周转次数”“期末权益乘数”为倍数，`sustainable-growth-labels.ts:22`–`:23`）。
- **连环替代**（R、i、L 都是精确值）：
  - F0 = ROE₀ = R₀ + (R₀ − i₀) × L₀；
  - F1 = R₁ + (R₁ − i₀) × L₀（替换净经营资产净利率）；
  - F2 = R₁ + (R₁ − i₁) × L₀（替换税后利息率）；
  - F3 = R₁ + (R₁ − i₁) × L₁ = ROE₁（替换净财务杠杆）；
  - 影响 e1 = F1 − F0 = (R₁ − R₀)(1 + L₀)，e2 = F2 − F1 = −(i₁ − i₀) × L₀，e3 = F3 − F2 = (R₁ − i₁)(L₁ − L₀)，以百分点计；合计 Δ = ROE₁ − ROE₀ = e1 + e2 + e3（精确恒等）。
- **舍入差上界**（复算“舍入差上界”段）：三项影响与合计各舍入一次，显示的三项之和与显示的合计至多差 0.01：差为 ±0.02 须四个舍入误差都为 ±0.005 且方向一致，而半分远离零时误差的符号等于数值的符号，三项同号时合计也同号，矛盾。同理每年显示的 R + c 与显示的 ROE 至多差 0.01。**见证 r**：本年税后经营净利润 378,075.00（样例 +75.00）时，三项影响 −1.50 / −0.50 / 2.10 之和 0.10，合计显示 0.11；本年 14.00% + 5.60% = 19.60%，ROE 显示 19.61%。
- **约分**：本页不需要 `gcd`：比较用交叉相乘，显示用 `roundedUnits(分子, 分母)`。**不新增本地 `gcd`**（S83 ⑥ 正把 5 份收为一处，`design/tasks/S83.md:43`）。
- **整组规则**（10 个字段都有效后依次判定，第一条命中即阻断，不再计算后面的值）：
  1. `equity_not_positive`：任一年 A ≤ D（股东权益不为正，净财务杠杆没有意义）；
  2. `rate_over_hundred`：任一年 P > S 或 I > D（税后经营净利率或税后利息率高于 100%）；
  3. `times_over_hundred`：任一年 S > 100 × A 或 D > 100 × E（净经营资产周转次数或净财务杠杆高于 100）。
  - 都不命中时：PM、i ∈ [0, 100%]，AT ∈ (0, 100]，L ∈ (0, 100]，R ∈ [0, 10,000%]，s ∈ [−100%, 10,000%]，c ∈ [−10,000%, 1,000,000%]，ROE ∈ [−10,000%, 1,010,000%]；表格宽度有界（见“宽度”）。
- **论断**（唯一判定在 `core/src/contracts/managerial-statement-analysis-claims.ts`，都用精确值）：
  - `spread`：本年经营差异率 R₁ − i₁ 的符号：> 0 为 `positive`（借款提高权益净利率），< 0 为 `negative`，= 0 为 `zero`。
  - `mainDriver`：|e1|、|e2|、|e3| 中唯一最大者：`operating`（e1）/ `interestRate`（e2）/ `leverage`（e3）；有两项或三项并列最大（含三项都为 0）为 `tie`。
  - `zero` × `leverage` 不可达：s₁ = 0 时 e3 = s₁ × (L₁ − L₀) = 0，不可能唯一最大。其余 11 个组合都有见证。
- 最大整数：分母至多约 10^11 × 10^11 × 10^11 量级（R、i、L 的分母相乘），**超过 2^53**；计算与比较**必须用 bigint**。

### 样例 MA-41

某公司已编制管理用财务报表（单位：元）。上年：营业收入 6,000,000，税后经营净利润 360,000，税后利息费用 48,000，净经营资产 2,400,000，净负债 800,000。本年：营业收入 7,560,000，税后经营净利润 378,000，税后利息费用 84,000，净经营资产 2,700,000，净负债 1,200,000。输入：S0 6000000；P0 360000；I0 48000；A0 2400000；D0 800000；S1 7560000；P1 378000；I1 84000；A1 2700000；D1 1200000。

**管理用报表摘要**

| 项目 | 上年 | 本年 |
| --- | --- | --- |
| 净经营资产 | 2,400,000.00 | 2,700,000.00 |
| 减：净负债 | 800,000.00 | 1,200,000.00 |
| 股东权益 | 1,600,000.00 | 1,500,000.00 |
| 税后经营净利润 | 360,000.00 | 378,000.00 |
| 减：税后利息费用 | 48,000.00 | 84,000.00 |
| 净利润 | 312,000.00 | 294,000.00 |

**改进的杜邦分析**

| 项目 | 上年 | 本年 |
| --- | --- | --- |
| 税后经营净利率（%） | 6.00 | 5.00 |
| 净经营资产周转次数 | 2.50 | 2.80 |
| 净经营资产净利率（%） | 15.00 | 14.00 |
| 税后利息率（%） | 6.00 | 7.00 |
| 经营差异率（%） | 9.00 | 7.00 |
| 净财务杠杆 | 0.50 | 0.80 |
| 杠杆贡献率（%） | 4.50 | 5.60 |
| **权益净利率（%）** | **19.50** | **19.60** |

**连环替代**

| 步骤 | 权益净利率（%） | 影响（百分点） |
| --- | --- | --- |
| 上年权益净利率 | 19.50 | |
| 替换净经营资产净利率 | 18.00 | -1.50 |
| 替换税后利息率 | 17.50 | -0.50 |
| 替换净财务杠杆 | 19.60 | 2.10 |
| 合计：权益净利率变动 | | 0.10 |

精确值都等于显示值（样例无舍入差）；ROE 与 N ÷ E 精确相等（312,000 ÷ 1,600,000 = 19.5%，294,000 ÷ 1,500,000 = 19.6%）。论断：`spread = positive`（本年 14.00% − 7.00% = 7.00%）；`mainDriver = leverage`（|2.10| > |−1.50| > |−0.50|）。

- 三张表的**行名与本节逐字一致**（S81 回顾：结果表行名与样例表逐字相同；扣减行带“减：”/“Less:”，照 `packages/web/src/project-sensitivity/project-sensitivity-labels.ts` 的 `pjs.row.investment`“减：初始投资”）。英文行名：
  - 摘要表：Net operating assets；Less: net debt；Equity；After-tax operating profit；Less: after-tax interest；Net profit。
  - 杜邦表：After-tax operating margin (%)；NOA turnover；Return on NOA (%)；After-tax interest rate (%)；Operating spread (%)；Net financial leverage；Leverage contribution (%)；Return on equity (%)。
  - 替代表：Prior-year ROE；Swap in return on NOA；Swap in interest rate；Swap in leverage；Total: change in ROE。
- 替代表首行的“影响”格与合计行的“权益净利率（%）”格**留空**（不写“—”），由组件测试断言为空文本。

### 对照用例

除注明外同样例，**只改本年**。数字全部来自复算输出。

| # | 改动 | 结果（本年 ROE；影响 e1 / e2 / e3；合计） | 论断 |
| --- | --- | --- | --- |
| a | P1 270,000 | 12.40%；-7.50 / -0.50 / 0.90；-7.10 | `positive` / `operating` |
| b | P1 405,000，I1 144,000 | 17.40%；0.00 / -3.00 / 0.90；-2.10 | `positive` / `interestRate` |
| c | I1 108,000 | 18.00%；-1.50 / -1.50 / 1.50；-1.50（三项绝对值精确相等） | `positive` / `tie` |
| d | P1 135,000 | 3.40%（差异率 -2.00%）；-15.00 / -0.50 / -0.60；-16.10 | `negative` / `operating` |
| e | P1 405,000，I1 192,000 | 14.20%（差异率 -1.00%）；0.00 / -5.00 / -0.30；-5.30 | `negative` / `interestRate` |
| f | P1 315,000，I1 320,000，A1 2,100,000，D1 2,000,000 | 净利润 -5,000.00，杠杆 20.00，-5.00%；0.00 / -5.00 / -19.50；-24.50 | `negative` / `leverage` |
| g | P1 390,000，I1 352,000，A1 2,600,000，D1 2,200,000 | 杠杆 5.50，9.50%；0.00 / -5.00 / -5.00；-10.00 | `negative` / `tie` |
| h | P1 189,000 | 7.00%（差异率 0.00%，精确为 0）；-12.00 / -0.50 / 0.00；-12.50 | `zero` / `operating` |
| j | P1 405,000，I1 180,000 | 15.00%（R = i = 15%）；0.00 / -4.50 / 0.00；-4.50 | `zero` / `interestRate` |
| k | P1 526,500，I1 234,000 | 19.50%（R = i = 19.5%）；6.75 / -6.75 / 0.00；0.00 | `zero` / `tie` |
| z′ | P1 189,000.01 | 差异率**显示 0.00 但精确为正**；与 h 显示相同 | `positive` / `operating` |
| u | 本年与上年完全相同 | 19.50%；0.00 / 0.00 / 0.00；0.00 | `positive` / `tie`（三项都为 0） |
| o | P1 0，I1 0（下限） | 净利润 0.00，0.00%；-22.50 / 3.00 / 0.00；-19.50 | `zero` / `operating` |
| r | P1 378,075.00 | 19.61%；-1.50 / -0.50 / 2.10；**0.11**（三项之和 0.10）；14.00 + 5.60 ≠ 19.61 | `positive` / `leverage` |
| x1 | **上年** D0 2,400,000（= A0） | 阻断 `equity_not_positive` | — |
| x1′ | **上年** D0 2,399,999.99 | 股东权益 0.01，越过规则 1，阻断 `times_over_hundred`（杠杆 > 100） | — |
| x2 | I1 1,200,000.01（= D1 + 0.01） | 阻断 `rate_over_hundred` | — |
| x2′ | I1 1,200,000（i = 100%） | 允许：利息率 100.00%，影响 -1.50 / -47.00 / -25.80、合计 -74.30，本年权益净利率 -54.80%，`negative` / `interestRate`（TL 勘误，见 `S83.md`“进展”） | — |
| x2″ | P1 7,560,000.01（= S1 + 0.01） | 阻断 `rate_over_hundred` | — |
| x3 | D1 2,673,267.33 | 杠杆略高于 100，阻断 `times_over_hundred` | — |
| x3′ | D1 2,673,267.32 | 允许：杠杆**显示 100.00、精确低于 100**；ROE 1,099.78%；1.43 / … / 1,080.35 | `positive` / `leverage` |
| x3″ | S1 270,000,000.01 | 周转次数略高于 100，阻断 `times_over_hundred` | — |
| x1+x2 | 上年 D0 2,400,000，本年 I1 1,200,000.01 | 只报第一条 `equity_not_positive` | — |

- **11 个组合见证**：样例（`positive` / `leverage`）、a、b、c、d、e、f、g、h、j、k；`zero` × `leverage` 不可达（见“计算”）。
- **改变论断**：由样例只改一个字段即可翻转：I1 改为 108,000（c，`mainDriver` 变 `tie`）；P1 改为 189,000（h，两个论断都翻：`zero` / `operating`）；P1 改为 135,000（d，`negative` / `operating`）。
- **边界**：h / z′（差异率精确为 0 与显示为 0 但为正）、u（三项都为 0 归 `tie`）、o（两项为 0 的下限）、x1 / x1′、x2 / x2′、x3 / x3′（三条规则的边界）、r（舍入差）各有固定用例。

### 宽度

- 合法上界（复算“宽度”段，由规则 2、3 推出）：金额 15 字符（净利润 ≥ −税后利息费用 ≥ −净负债 > −999,999,999.98，如 `-999,999,999.98`）；比率表 12 字符（ROE ≤ 1,010,000.00%，`1,010,000.00`）；替代表 13 字符（|合计| ≤ 1,020,000 个百分点，`-1,020,000.00`）。
- **宽度见证 w**：上年 S0 101,000,000、P0 101,000,000、I0 0、A0 1,010,000、D0 1,000,000；本年 S1 0.01、P1 0、I1 990,099,009、A1 999,999,999.09、D1 990,099,009（恰在规则 2、3 的边界上，可计算，`negative` / `operating`）：ROE₀ 1,010,000.00%，ROE₁ -10,000.00%，净利润₁ -990,099,009.00，合计 -1,020,000.00，e1 -1,010,000.00；三张表最宽**恰为** 15 / 12 / 13 字符。样例与 11 个组合见证的表格值最宽 12 字符。复算随机段 4,000 组（种子 89）：宽于上界 0 组。
- 金额按语言分组千位（页面用 `decimalText`，`packages/web/src/management/page-text.ts:24`）；比率、周转次数、杠杆与影响也分组千位（w 上会出现 `1,010,000.00`），值列不带 `%`，单位写在行名或列头里。负号照 MA-40（ASCII `-`，D1334）。
- **390 px 不横向滚动**：每张表 3 列，英文列头只用短词——摘要表与杜邦表 “Item / Prior year / This year”；替代表 “Step / ROE (%) / Effect (points)”。最长英文行名 “After-tax operating margin (%)”、“Total: change in ROE”。在 w 与样例上中英各量一次：三张表 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`。**若按规则 28 布局在 w 上仍须横向滚动，停下报 PO**（备选：收窄金额上限，须重跑复算），不自行截断文字或改范围（S82 行动项：不为预算或宽度缩短用户可见文字）。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/managerial-statement-analysis-claims.ts`） |
| --- | --- | --- |
| `spread` | `positive` / `negative` / `zero` | 本年精确 R₁ − i₁ 的符号 |
| `mainDriver` | `operating` / `interestRate` / `leverage` / `tie` | 精确 |e1|、|e2|、|e3| 唯一最大者；并列最大（含全为 0）为 `tie` |

随机段计数（4,000 组，种子 89）：`positive` × `operating` 805 / `interestRate` 50 / `leverage` 283 / `tie` 62；`negative` × `operating` 575 / `interestRate` 186 / `leverage` 326 / `tie` 49；`zero` × `operating` 1，其余 `zero` 组合 0；整组规则 `equity_not_positive` 968、`rate_over_hundred` 554、`times_over_hundred` 141。显示差分布：替代表（三项之和 − 合计）−0.01 有 326 组、0 有 1,672 组、+0.01 有 339 组；比率表（R + c − ROE，每组两年）−0.01 有 561、0 有 3,505、+0.01 有 608；没有 ±0.02。随机段只证明可达取值与界值；`zero` 的组合由固定见证覆盖。

### 三端措辞

- **说**：本页实际填入的 10 个值；两年的净经营资产净利率、税后利息率、净财务杠杆与权益净利率及其变动（方法句）；连环替代的三项影响（替代句）；`spread` 与 `mainDriver` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：分录；“一定”“保证”；“应当”“建议”（不建议增减借款）；可持续增长、企业价值（别的页面）；平均余额、传统杜邦（本页用期末数与改进的体系）。复算脚本对 11 个组合 × 中英全文（教学开）检查清单词 0 处：`分录`、`一定`、`保证`、`应当`、`建议`、`可持续增长`、`企业价值`、`平均余额`、`传统杜邦`、`journal`、`guarantee`、`should`、`recommend`、`sustainable growth`、`valuation`、`average balance`。

### Claim 渲染清单

句子在 `core/src/contracts/managerial-statement-analysis-claim-text.ts`（照 `project-sensitivity-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama89.py` 的 `FACTOR`、`SPREAD`、`DRIVER`），实现须逐字一致：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| 替代句 FACTOR | 连环替代法依次替换净经营资产净利率、税后利息率、净财务杠杆，影响分别为 {e1}、{e2}、{e3} 个百分点。 | Chain substitution (RNOA, then the interest rate, then leverage) gives effects of {e1}, {e2} and {e3} points. |
| spread = positive | 本年经营差异率 {s1}% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。 | This year's operating spread ({s1}%) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE. |
| spread = negative | 本年经营差异率 {s1}% 为负：净经营资产净利率低于税后利息率，借款降低了权益净利率。 | This year's operating spread ({s1}%) is negative: RNOA is below the after-tax interest rate, so debt lowers ROE. |
| spread = zero | 本年经营差异率为 0：净经营资产净利率等于税后利息率，借款不改变权益净利率。 | This year's operating spread is 0: RNOA equals the after-tax interest rate, so debt leaves ROE unchanged. |
| mainDriver = operating | 三项影响中净经营资产净利率变动的影响（{e1} 个百分点）绝对值最大，权益净利率的变动主要来自经营。 | The RNOA change has the largest effect ({e1} points): ROE moved mainly with operations. |
| mainDriver = interestRate | 三项影响中税后利息率变动的影响（{e2} 个百分点）绝对值最大，权益净利率的变动主要来自借款成本。 | The interest-rate change has the largest effect ({e2} points): ROE moved mainly with the cost of debt. |
| mainDriver = leverage | 三项影响中净财务杠杆变动的影响（{e3} 个百分点）绝对值最大，权益净利率的变动主要来自借款比重。 | The leverage change has the largest effect ({e3} points): ROE moved mainly with the share of debt. |
| mainDriver = tie | 三项影响中有两项或三项的绝对值相同且最大，没有单一的主要因素。 | Two or three effects share the largest size, so no single factor leads. |

- **方法句 METHOD**（回答中在事实句之后；页面在杜邦表下不重复，因为表中已有这些值）：中文“上年净经营资产净利率 {R0}%、税后利息率 {i0}%、净财务杠杆 {L0}，权益净利率 {roe0}%；本年依次为 {R1}%、{i1}%、{L1}、{roe1}%；权益净利率变动 {d} 个百分点。”；英文“Prior year: RNOA {R0}%, after-tax interest rate {i0}%, leverage {L0}, ROE {roe0}%; this year: {R1}%, {i1}%, {L1}, {roe1}%; change {d} points.”
- 页面顺序：替代表下依次为替代句 → `spread` 句 → `mainDriver` 句 → 舍入脚注 → 固定说明（口径 7 条）。
- **舍入脚注**（键 `msa.rounding`，始终显示）：“各值由精确值分别舍入，表中各项相加或相乘可能与显示的合计或结果相差 0.01。” / “Each value is rounded from its exact value, so sums or products of shown values may differ from the shown total or result by 0.01.”
- 占位：{s1}、{R*}、{i*}、{L*}、{roe*}、{d}、{e*} 2 位小数、分组千位、ASCII 负号；{s1} 在 `zero` 句中不出现。z′ 的 `positive` 句会写“本年经营差异率 0.00% 为正”：精确值为正，读者凭口径第 7 条理解。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 管理用财务报表把资产、负债分为经营与金融两类，净经营资产 = 净负债 + 股东权益。 | Managerial statements split items into operating and financial ones: NOA = net debt + equity. |
| 2 | 权益净利率 = 净经营资产净利率 + 经营差异率 × 净财务杠杆，经营差异率为正时借款提高权益净利率。 | ROE = RNOA + operating spread × leverage; with a positive spread, debt raises ROE. |
| 3 | 连环替代法按固定顺序逐项替换，各项影响之和等于权益净利率的变动。 | Chain substitution swaps one factor at a time; the effects sum to the change in ROE. |

### 结果 JSON 与 ✦ `managerialStatementAnalysis`

- **新范围** `managerialStatementAnalysis`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `projectSensitivity`（`:457`–`:461`，数组结尾 `:462`）之后，注释照写为 `// FAMA-89 (D1337): MA-41's ten managerial statement inputs; the server swaps in its schema.`；① 已合并时在 ① 的范围之后。本项合并后 `kind: z.literal(` 比合并时 base 多 1（只有本项时 **107**，①② 都合并后 **108**）。回答上限 1200 字符（`:472`）。
- **线上 `input`**：`core/src/contracts/managerial-statement-analysis-schema.ts`，恰好 10 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次。**整组规则命中 → 200 与 `invalid`（带规则码），模型调用 0 次**，照 MA-40（`packages/infra/test/http/ai-interpret-ma-s82-project-sensitivity.test.ts`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 5 键：`prior`、`current`（各恰好 10 键 `equity`、`netProfit`、`operatingMargin`、`turnover`、`returnOnNetOperatingAssets`、`interestRate`、`spread`、`leverage`、`leverageContribution`、`returnOnEquity`，都是两位小数字符串）；`steps`（恰好 2 键 `afterOperating`、`afterInterestRate`，即 F1、F2）；`effects`（恰好 4 键 `operating`、`interestRate`、`leverage`、`total`）；`claims`（恰好 2 键 `spread`、`mainDriver`，都是字符串）。10 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-managerial-statement-analysis.ts`，照 `packages/infra/src/demo-ai-project-sensitivity.ts`）：开头句与 MA-40 逐字相同（`:14`–`:17`）；正文 = 事实句 + 方法句 + 替代句 + `spread` Claim + `mainDriver` Claim；教学开关开时追加 `"\n\n" + 原理段`。中文句间不加空格，英文句间一个空格（`:26`）。
  - 事实句：中文“上年 / 本年：营业收入 {S0} / {S1}，税后经营净利润 {P0} / {P1}，税后利息费用 {I0} / {I1}，净经营资产 {A0} / {A1}，净负债 {D0} / {D1}。”；英文“Prior / this year: revenue {S0} / {S1}, NOPAT {P0} / {P1}, after-tax interest {I0} / {I1}, NOA {A0} / {A1}, net debt {D0} / {D1}.”（金额分组千位、两位小数。）
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”（照 `demo-ai-project-sensitivity.ts:29`–`:32`）。
  - 样例（教学开）中文 **596** 字符；英文 + 原理 **1,062** 字符；c（580 / 1,037）；f（605 / 1,072）；k（573 / 1,030）。全文见复算输出末尾。样例中文回答（教学开）：“演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。上年 / 本年：营业收入 6,000,000.00 / 7,560,000.00，税后经营净利润 360,000.00 / 378,000.00，税后利息费用 48,000.00 / 84,000.00，净经营资产 2,400,000.00 / 2,700,000.00，净负债 800,000.00 / 1,200,000.00。上年净经营资产净利率 15.00%、税后利息率 6.00%、净财务杠杆 0.50，权益净利率 19.50%；本年依次为 14.00%、7.00%、0.80、19.60%；权益净利率变动 0.10 个百分点。连环替代法依次替换净经营资产净利率、税后利息率、净财务杠杆，影响分别为 -1.50、-0.50、2.10 个百分点。本年经营差异率 7.00% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。三项影响中净财务杠杆变动的影响（2.10 个百分点）绝对值最大，权益净利率的变动主要来自借款比重。”+ 原理段。
- **D990**：
  - 登记照 MA-40（同一批文件，按“登记顺序”追加）；新文件 `demo-answer-cases-managerial-statement-analysis.ts`（照 `demo-answer-cases-project-sensitivity.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–k、z′、u、o、r、w；断言覆盖 11 个组合。
  - **搜索清单**（S83 ③ 已合并，#1214）：`f5aafcd8` 上 `splitSearchScopes`（`packages/infra/test/support/demo-answer-search-scopes.ts:726`–`:789`）把原 `slow` 清单拆为 `slow1`…`slow4`（`:743`–`:788`；文件 `packages/infra/test/demo-ai-answer-search-slow-1.test.ts` … `-slow-4.test.ts`）。按 PO/TL 决定，本项把 `"managerialStatementAnalysis"` **追加在 `slow2` 末尾**（`:757`–`:766`，末项 `"convertibleBond"` `:765` 之后），由 `packages/infra/test/demo-ai-answer-search-slow-2.test.ts` 搜索（S83 ① 的 FA-43 进 `slow1`，两项不改同一数组）。
    - **加入前检查**：`:744`–`:745` 的注释写明“a file past 12 s is reported before anything else joins it”；该判定**只用有效的 CI 计时**（D1179），不用本地计时。若 `slow2` 按此口径已超过 12 s，**停下报 PO/TL**，不加入。
    - **PR 写出** `demo-ai-answer-search-slow-2.test.ts` 在加入前后的 CI 耗时（S82 行动项 4）。
    - **不放入 `slower`（`:730`–`:742`）或 `slowest`（`:728`）**：`slower` 目前 CI 18.3 s、Full 20.6 s（与负载有关，随 Backlog 32 跟踪）。
  - **结构上界**：11 个组合 × 中英 × 教学开关，每个占位取最宽：10 个金额 `999,999,999.99`（14 字符）、R 与 s `10,000.00`（9）、i 与 L `100.00`（6）、ROE `1,010,000.00`（12）、合计与 e1、e3 `-1,020,000.00` / `-1,010,000.00` / `-1,000,000.00`（13）、e2 `-10,000.00`（10）：中文 560 / 中文 + 原理 704 / 英文 855 / **英文 + 原理 1,171**；中文两格最宽组合为 `positive` / `operating`，英文两格为 `negative` / `interestRate`；上限 1200，**余量 29**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量 29：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不得截断回答、缩短措辞或放宽上限（S82 行动项）。
- **登记**：与 FAMA-87 同一批文件，按“登记顺序”追加在 `projectSensitivity` 之后：`core/src/contracts/ai-interpret-request.ts`（`:84`、`:235`、`:398` 之后）、`core/src/application/ai-interpret-scopes/registry.ts`（`:135`、`:359`）、`request-scope.ts`（`:152`）、`calculator-instructions.ts`（`:67`、`:145`）、`contexts.ts`（`:117`）、`ai-interpret-scopes/index.ts`（`:117`、`:262`；MA-40 在此有登记，本项照写）、`core/src/application/index.ts`（`:165`）、`infra/src/demo-ai-interpret.ts`（`:96`、`:238`）、`infra/test/support/demo-answer-cases.ts`（`:74`、`:162`）、`web/src/ai-interpret/interpret-labels-calculators.ts`（`:72`、`:154`、`:235`）。contracts 子路径三处同 FAMA-87（`packages/core/package.json:225`–`:227`、`packages/core/test/package-exports.test.ts:228`–`:230`、`scripts/check-boundaries-data.mjs:269`–`:271` 与 `:480`–`:482`），新子路径为 `managerial-statement-analysis`、`managerial-statement-analysis-claims`、`managerial-statement-analysis-schema`。`docs/user/ai.md` 在 MA-40 行（`:119`）之后加一行（写明 10 个 `input` 键、3 条整组规则返回 200 与 `invalid`、与 FA-5 传统杜邦的区别、范围总数）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/managerial-statement-analysis/ManagerialStatementAnalysis.tsx`（文件拆分照 `web/src/project-sensitivity/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`use-`、`.css`）。结果区标题用 `msa.results`“计算结果” / “Results”，`id="msa-results"`（D1313 ②，单词 id；照 `ProjectSensitivity.tsx:102`–`:104`）。结果区：
  1. 三列表“管理用报表摘要” / “Managerial statements”：项目 / 上年 / 本年；6 行，行名见“样例 MA-41”。
  2. 三列表“改进的杜邦分析” / “Improved DuPont analysis”：项目 / 上年 / 本年；8 行。
  3. 三列表“连环替代” / “Chain substitution”：步骤 / 权益净利率（%）/ 影响（百分点）；Step / ROE (%) / Effect (points)；5 行。
  4. 表下替代句、`spread` 与 `mainDriver` 论断句、舍入脚注，再是固定说明（口径 7 条）。
  - 整组规则命中时不显示三张表，只显示 `msa.rule.<code>` 的说明；字段有问题时照 MA-40 只报字段。
- **整组规则文案**（新键，句式照 `pjs.rule.*`，`packages/web/src/project-sensitivity/project-sensitivity-labels.ts:42`–`:44`，`-labels-en.ts:36`–`:39`）：
  - `msa.rule.equity_not_positive`：“有一年的净经营资产不大于净负债，股东权益不为正，先修改输入” / “In one year net operating assets do not exceed net debt, so equity is not positive; change the inputs”
  - `msa.rule.rate_over_hundred`：“有一年的税后经营净利率或税后利息率高于 100%，超出本页范围，先修改输入” / “In one year the after-tax operating margin or interest rate is above 100%, outside this page; change the inputs”
  - `msa.rule.times_over_hundred`：“有一年的净经营资产周转次数或净财务杠杆高于 100，超出本页范围，先修改输入” / “In one year NOA turnover or net financial leverage is above 100, outside this page; change the inputs”
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读管理用财务报表分析” / “Interpret the managerial statement analysis”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因（`ProjectSensitivity.tsx:117`），**不手写 `disabled`**。原因顺序照 MA-40（`ProjectSensitivity.tsx:69`–`:72`）：

  ```text
  msa.pending（解读中） → 有结果则无原因 → 整组规则命中则 msa.outOfScope → firstFieldReason(state, t, "msa")（msa.fixField / msa.missingField）
  ```

  `msa.pending`、`msa.outOfScope`、`msa.fixField`、`msa.missingField`、`msa.stale`、`msa.issue.required`、`msa.issue.invalid`、`msa.issue.range` 的中英文逐字照 MA-40 的 `pjs.*` 同名键（`project-sensitivity-labels.ts:33`–`:41`，`-labels-en.ts:27`–`:35`）；本页没有 `whole`。
- **换公司重置**：共享 `useResetOnCompanyChange`（`ProjectSensitivity.tsx:94`）；自有延迟加载往返用例 `packages/web/test/managerial-statement-analysis-loading.test.tsx`（照 `project-sensitivity-loading.test.tsx`）。
- **让回答过时的入口**：10 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-41`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 10 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：S1 由 `7560000` 改为 `7560000.00` 或 `07560000` → 不过时；I1 由 `84000` 改为 `84,000` → 过时（`invalid`）；D1 由 `1200000` 改为 `-1200000` → 过时（`invalid`）。
  - **合法修改**：I1 改为 108,000（c）→ `mainDriver` 变为 `tie`；P1 改为 189,000（h）→ `spread` 变为 `zero`、`mainDriver` 变为 `operating`；上年 D0 改为 2,400,000（x1）→ 整组规则，✦ 原因 `msa.outOfScope`。
  - **第 i 行**：有回答且面板打开时清空 I1：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“本年税后利息费用”。
- **Tab 顺序**：S0、P0、I0、A0、D0、S1、P1、I1、A1、D1、“载入教学样例 MA-41”、✦，由组件测试断言。
- **输入方式**：10 个都为 `inputMode="decimal"`（MA-40 写法 `packages/web/src/project-sensitivity/project-sensitivity-inputs.tsx:44`），由组件测试逐字段断言。
- **规则 28 布局**：照 MA-40；三张表按 w 验证（见“宽度”的停下条件）。
- **红绿主题**：负数（影响、差异率、杠杆贡献率、净利润、权益净利率）只用 `-` 号表示，不用颜色区分正负与论断取值；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **导航**：`packages/web/src/app/navigation.ts` “预算与规划”子组（`shell.nav.budgeting`，`:145`）在 `"/management/sustainable-growth"`（`:161`）之后、`"/management/portfolio-risk"`（`:162`）之前加 `{ to: "/management/managerial-statement-analysis" }`：紧跟同章的可持续增长率（MA-36 也在本子组，`docs/user/management-accounting.md:276`）。侧栏名 `shell.managerialStatementAnalysis`：“管理用财务报表分析” / “Managerial statement analysis”（`packages/web/src/ui/labels.ts` 中文 `:124`、英文 `:290` 的 `shell.sustainableGrowth` 之后）。S83 ① 的导航在 FA 侧，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/sustainable-growth"`（`:165`，稳步上升的折线）之后、`"/management/portfolio-risk"`（`:166`）之前加 `"/management/managerial-statement-analysis"`，路径（“杜邦树”：顶上一个节点向下分出三支，各连一个方框，底下一条基线，即改进的杜邦体系把权益净利率拆成三个因素）：

  ```text
  M12 3v4M6 7h12M6 7v4M12 7v4M18 7v4M4 11h4v4H4zM10 11h4v4h-4zM16 11h4v4h-4zM4 19h16
  ```

  82 字符（复算脚本核对）。已核对 `icons.tsx` 现有图标（`f5aafcd8`）中没有这条路径；相邻的可持续增长率是折线（`:165`），投资组合是两条波浪（`:166`），形状不同。`design/tasks/UI-23-evidence/nav-icons.json` 在 sustainable-growth 项（`:380`–`:383`）之后、portfolio-risk 项（`:384`）之前同步加该键（`meaning`：“杜邦树 = 把权益净利率拆成三个因素的管理用财务报表分析”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:168`，序号 119）之后追加一行并注明“FAMA-89 追加”，计数行同步改写（与 ① 都合并时按实际行号与计数）。**若实现者或 QA 认为它在 16 px 下与其他树形或表格类图标不易区分，停下报 PO 换图，不自行改。**

### D1253 自查（两项都适用）

- **往返**：照 FAMA-87“D1253 自查”的冷路径与已加载路径；清空的字段改为 I1。
- **窄屏**：390 px，中、英各一次，用 w（表格值 15 字符）、样例与 n4（D1 = `1.234`）。量测项照 FAMA-87：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “After-tax operating profit (prior year)”，最长行名 “After-tax operating margin (%)”，最长列头 “Effect (points)”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、**三张表都不出现横向滚动**、`document.documentElement.scrollWidth ≤ 390`；n4 量阻断原因“先修正“本年净负债”。”在 ✦ `title` 与页面说明中一致；x1 量整组规则说明与 ✦ 原因“不在本页范围，先修改输入”一致；替代句、`mainDriver` 句与舍入脚注不横向溢出。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma41-gui.slow.test.ts`（照 `textbook-sample-ma40-gui.slow.test.ts`），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司后进公司页，样例目录 MA 节“财务报表分析和财务预测”组的 MA-41 行（MA-36 之后）“打开”；落在 `#/management/managerial-statement-analysis`，10 个字段已填好，地址里已没有 `sample`（断言写法照 S83 ④ 合并后的约定）。
  2. 摘要表 6 行与样例逐值相符（含“减：净负债”800,000.00 / 1,200,000.00 与净利润 312,000.00 / 294,000.00）；杜邦表权益净利率 19.50 / 19.60、净财务杠杆 0.50 / 0.80；替代表影响 -1.50 / -0.50 / 2.10、合计 0.10；替代句与 `positive`、`leverage` 的本语言句子；舍入脚注可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **19.60、2.10、7.00、-1.50**，含方法句、替代句与两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：I1 改为 `108000`（c）：本年 ROE 18.00，影响 -1.50 / -1.50 / 1.50，论断变为 `tie` 的本语言句子；再开 ✦，回答引用 **18.00** 与 **1.50**。I1 改回 `84000` 后 P1 改为 `189000`（h）：差异率 0.00，论断变为 `zero` 与 `operating`；再开 ✦，回答引用 **-12.00** 与 **7.00**。
  5. **整组规则阻断**：再载入样例后上年 D0 改为 `2400000`（x1）：三张表消失，显示“有一年的净经营资产不大于净负债，股东权益不为正，先修改输入”；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **点名字段**：D0 改回 `800000` 后清空 I1：原因变为“还缺“本年税后利息费用”……”；I1 补回后 D1 改为 `1.234`（n4）：原因变为“先修正“本年净负债”。”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts`）与 `expectNoOverflow`。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma41.ts`（照 `textbook-walkthrough-ma40.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa40` 导出（`:75`）之后导出 `walkMa41`；按 D1134 新建用例 **`walkthrough-ma-12`**，标题 “MA-41”，放在 `walkthrough-ma-11`（`:250`）用例之后；文件头 FAMA-87 说明（`:24`）之后加一行 FAMA-89 说明。步骤（只用键盘）：打开 MA-41 → 核对三张表的权益净利率与三项影响 → ✦ 回答 → I1 108000（c）→ 再载入样例并改 P1 189000（h）→ 再载入样例并改 D0 2400000（x1）→ 再载入样例并清空 I1。390 px 矩阵：w 中文 / 绿、w 英文 / 红、样例与 n4 中英各一次。金额与百分数比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s83-managerial-statement-analysis.test.ts`，照 `ai-interpret-ma-s82-project-sensitivity.test.ts`）：样例、a–k、z′、u、o、r、x2′、x3′ 得到完整回答且只含对应取值的说法；x1、x1′、x2、x2″、x3、x3″、x1+x2 → 200 与 `invalid`、规则码与“对照用例”一致，模型调用 0 次；n1–n8 → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma41-managerial-statement-analysis.test.ts`，照 `ma40-project-sensitivity.test.ts`：样例（三张表全部 33 个值：摘要 12、杜邦 16、替代 5）、a–k、z′、u、o、r 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `f5aafcd8` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0；head 上只出现本项文件 |
| P1′ | 见“现状缺口”P1′ 的命令 | 没有已有的改进杜邦体系与连环替代文案 | 0；PR 在 head 上重跑，只出现本项文件 |
| P1″ | 见“现状缺口”P1″ 的命令 | “净经营资产”的已有用法 | 11（都属 MA-29）；PR 在 head 上重跑并逐条分类 |
| P3 | `git grep -n -I -e "toHaveLength(82)" -e "样例共 82" -e "82 行" -e "目录 82" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P3′ | `git grep -n -I -e "toHaveLength(106)" <rev> -- packages/infra/test` | 范围数 +1 的硬编码断言 | 含 `ai-interpret-ma-s81-convertible-bond.test.ts:112`（见“冲突域”）；PR 逐条回应 |
| P4 | `git grep -n -I -e "sustainable-growth" -e "portfolio-risk" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-40" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "function gcd" <rev> -- packages/core/src/contracts/managerial-statement-analysis* packages/web/src/managerial-statement-analysis` | 本页不新增本地 `gcd`（S83 ⑥） | head 上 0 行 |

- **计数**（在实际 base 上重跑；只有本项时 +1，①② 都合并后以实际值为准）：

  | 计数 | `f5aafcd8` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 82（MA 40） | 83（MA 41） | **84** | `demo-textbook.test.ts:199` |
  | MA 分组数 | 21 | **21**（加入已有组） | 21 | `demo-textbook.test.ts:278`–`:279` `["MA", 40, 21]` → `["MA", 41, 21]` |
  | ✦ 范围 | 106 | 107 | **108** | P2 命令；另见 `ai-interpret-ma-s81-convertible-bond.test.ts:112` |
  | 导航 | 102 | 103 | **104** | P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-41"` 加在 `"MA-40"`（`:259`）之后、`"FA-37"`（`:260`）之前；① 的 `"FA-43"` 排在 MA-40 与 MA-41 之间（`design/tasks/S83.md:63`“… MA-40 FA-43 MA-41 FA-37”）。契约顺序串（`demo-textbook.test.ts:75`）末尾为 “… FA-42 MA-40 FA-43 MA-41 FA-37”（① 未合并时为 “… FA-42 MA-40 MA-41 FA-37”）。
  - `references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["财务报表分析和财务预测"] }`（与 MA-29、MA-36 相同，`packages/core/src/textbook/ma29-funding-need-forecast.ts:75`、`ma36-sustainable-growth.ts:64`）。按章名归组，所以 MA-41 **加入已有组“财务报表分析和财务预测”**，排在 MA-36 之后：分组表 `demo-textbook.test.ts:262` 改为 `["MA", "财务报表分析和财务预测", ["MA-29", "MA-36", "MA-41"]]`；分节计数改为 `["MA", 41, 21]`。组名与位置**以 `textbookSampleGroups` 实际输出为准，不符时停下报 PO**。
  - 路由表在 MA-40 行（`demo-textbook.test.ts:183`）之后加 `["MA-41", "/management/managerial-statement-analysis"]`；来源表在 MA-40 行（`:509`）之后加 `["MA-41", "/management/managerial-statement-analysis", "/management/managerial", "FAMA-89"]`（第三列照相邻行写法，以实际 base 为准）；① 的 FA-43 行按目录顺序排在两者之间。
  - 路由联合 `catalogue.ts` 在 `"/management/sustainable-growth"`（`:111`–`:112`）之后加 `"/management/managerial-statement-analysis"`，注释 `// FAMA-89 (D1337): MA-41 joins MA-29's group; after MA-36's page.`；`contracts/demo-textbook.ts` 在 sustainable-growth（`:125`）之后同样追加（注释同上）。**`catalogue-ma.ts` 只本项改**（`design/tasks/S83.md:63`）：figures 导入在 ma40（`:35`）之后，样例导入在 ma40（`:86`）之后，条目在 MA-40 条目（`:285`–`:290`）之后、数组结尾（`:291`）之前；`textbook/index.ts`：在 MA-40 块（`:572`–`:588`）之后。
  - `routes.ts`（`:92` sustainable-growth 之后、`:93` portfolio-risk 之前）、`lazy-pages.ts`（MA-40 `:194`–`:196` 之后，默认导出写法照 `:188`）、`packages/web/test/App.test.tsx`（导航序列 `:555` sustainableGrowth 之后、`:556` portfolioRisk 之前）、`packages/web/test/app-route-table-baseline.ts`（路由块在 sustainable-growth 块 `:437`–`:443` 之后、`:444` 之前，注释 `// FAMA-89 (D1337): appended after sustainable-growth.`；导航行在 sustainable-growth 行 `:1000`–`:1001` 所在块之后）；以实际 base 为准。
  - 菜单搜索别名 `packages/web/src/app/nav-aliases.ts` 不加。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateManagerialStatementAnalysis(" -e "managerialStatementAnalysisClaims(" <head> -- packages/web/src packages/core/src/contracts/managerial-statement-analysis*` 及输出。预期：页面的结果所有者只调用一次计算函数；`managerialStatementAnalysisClaims(` 在 `packages/web/src` 中为 0 处；连环替代只在计算函数中做一次，页面与演示回答只读结果。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “管理用财务报表分析”页（可持续增长率之后、投资组合的风险与报酬之前），结果区标题“计算结果”旁一个 ✦“解读管理用财务报表分析”。10 个字段都有效且不触发整组规则时可按；按下后面板先念页面上实际填的 10 个值，再给方法句（样例“上年净经营资产净利率 15.00%、税后利息率 6.00%、净财务杠杆 0.50，权益净利率 19.50%；本年依次为 14.00%、7.00%、0.80、19.60%；……”）、替代句（“……影响分别为 -1.50、-0.50、2.10 个百分点。”）与两个论断（“本年经营差异率 7.00% 为正：……借款提高了权益净利率。三项影响中净财务杠杆变动的影响（2.10 个百分点）绝对值最大，权益净利率的变动主要来自借款比重。”）；教学开关开时追加 3 句原理。公司页样例目录的 MA-41 行可直达本页（`?sample=MA-41`）。
2. **阻断时可聚焦、可读原因**：整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示是哪条规则；字段为空或有误时点名**第一个出问题的字段**（D1280 ②），标签带年份，所以点名唯一。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `managerial-statement-analysis-claim-text.ts` 的同一组句子（规则 31），判定只在 `managerial-statement-analysis-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与 3 条整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、两个字段组标题、10 个字段标签、三张表的列头与行标签、替代句、论断句、舍入脚注、整组规则说明、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），三张表在 w 英文上**不出现横向滚动**。
2. **在视口内**：1440 × 900 下，面板标题、✦、杜邦表权益净利率一行用 `expectInView` 断言；样例与 c 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 c、h 与 x1 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/managerial-statement-analysis` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,171 ≤ 1200（余量 29）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 10 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **结果表行名逐字一致**（S81 回顾）：三张表的中英行名、列头与本书“样例 MA-41”“入口、状态与键盘”两节逐字一致，扣减行写“减：净负债”“减：税后利息费用” / “Less: net debt”“Less: after-tax interest”；组件测试逐行断言中英行名。
7. **文案出处**（回顾行动项）：PR 正文列出本页每个中英标签所在的 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`msa.*` 与 `shell.managerialStatementAnalysis`），评审逐条对照本书；写死的计数（样例数、目录行数、范围数）按 P3、P3′ 逐条回应，不留旧值。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma41.ts`）；计算、论断、句子、字段、schema 分文件。**测试文件也 ≤ 250 行**（S82 行动项）。按 MA-40 的实测，以下文件预计**超过 200 行**，开工即按职责拆分，不要写到 250 再拆：HTTP 测试（MA-40 的 `ai-interpret-ma-s82-project-sensitivity.test.ts` 243 行）、字段组件测试（MA-40 的 `project-sensitivity-fields.test.tsx` 225 行；本页字段多 2 个）、页面主测试（`project-sensitivity.test.tsx` 215 行）、竞态与论断句测试（210、209 行）、计算契约（`project-sensitivity-calc.ts` 208 行；本页两年 × 10 个比率加连环替代，预计须分出 `-ratios` 与 `-substitution`）。**MA 走查慢测 `textbook-walkthrough-ma-gui.slow.test.ts` 在 `f5aafcd8` 上已是 264 行**，本项只加 1 行文件头说明与一个 3 行用例。PO 定：S82 行动项 3 的 250 行上限针对**新**测试文件（`design/tasks/S82.md:181`、`:191`），本项照常追加，不在本项拆分；该文件的拆分另列 Backlog 43（P3，见 [S83](S83.md)“进展”）。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化复用 `roundedUnits` 与 `fixed`，百分之一解析导入 `hundredths`；✦ 原因与深链只用 `management/calculator-page.ts`；`thisMonth` 与 `closedPanel` 只从 `ui/this-month.ts`、`ai-interpret/closed-panel.ts` 导入；两年的比率走同一个函数，不写两遍；不新增 `gcd` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" -e "export function thisMonth(" -e "export const closedPanel" -e "function gcd" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" -e "function thisMonth" <head> -- packages/web/src/managerial-statement-analysis` 为 0 行 |
| 共享常量 | 若须新增被多个路由导入的共享常量或小模块，加入 `copyPerImporter`（`packages/web/vite.config.ts:14`–`:19`，CHUNK-01，D974），并先在 bundle 报告确认 | PR 附 bundle 报告 |
| 命名 | 函数与常量前缀 `managerialStatementAnalysis`（如 `calculateManagerialStatementAnalysis`、`managerialStatementAnalysisClaims`），类型前缀 `ManagerialStatementAnalysis`，文件与目录 `managerial-statement-analysis*`，✦ 范围 `managerialStatementAnalysis`；页面文案键前缀 `msa.`，导航键 `shell.managerialStatementAnalysis`；字段键用上表英文业务名，不用 `S0`、`P1` 缩写 | 组件测试断言 `msa.*` 中英键集合相同；PR 附 P1 第一条命令在 head 上的输出 |
| 常量 | 常量只定义一次，calc 与 claims 共用时从一处导出（如字段顺序、规则 2 的 100%、规则 3 的倍数 100、因素顺序） | 评审在 `core/src/contracts/managerial-statement-analysis*.ts` 中检索同名 `const`，不得在两个文件中都有定义 |
| 精确比较 | 论断与整组规则只用 bigint / 精确分数；不比较显示文本、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.pow|Number\(" <head> -- packages/core/src/contracts/managerial-statement-analysis*` 为 0 行；c、g、h、k、z′、u、x1′、x2′、x3′ 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/managerial-statement-analysis/`；契约 `core/src/contracts/managerial-statement-analysis*.ts`（主文件、`-fields`、`-calc` 及其拆分、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/managerial-statement-analysis.ts` 与 `ai-interpret-scopes/managerial-statement-analysis.ts`；演示 `infra/src/demo-ai-managerial-statement-analysis.ts`；标签 `web/src/ai-interpret/interpret-labels-managerial-statement-analysis.ts`；样例 `core/src/textbook/ma41-managerial-statement-analysis.ts`、`ma41-managerial-statement-analysis-contrasts.ts`、`managerial-statement-analysis-types.ts`、`figures-ma41.ts`；D990 用例文件 `infra/test/support/demo-answer-cases-managerial-statement-analysis.ts`、E2E `textbook-sample-ma41-gui.slow.test.ts`、走查支持文件 `textbook-walkthrough-ma41.ts`、HTTP `ai-interpret-ma-s83-managerial-statement-analysis.test.ts`、场景 `ma41-managerial-statement-analysis.test.ts` 与页面测试 `packages/web/test/managerial-statement-analysis*.test.tsx`。
- **教材共享面、共用文件**（都只追加，与 FAMA-87 同一批，`design/tasks/S83.md:63`）：见“目录位置与分组”“登记”与“导航”“菜单图标”各条；`packages/web/src/ui/labels.ts`；`packages/web/src/app/icons.tsx`；`design/tasks/UI-23-evidence/nav-icons.json` 与 UI-23 计数行；contracts 子路径三处、`demo-answer-cases.ts`、`textbook-walkthrough-samples.ts` 与 MA 走查慢测、`scripts/test-shard-weights.json` 末尾（`f5aafcd8` 上最后一键 `:1325` 之后、`:1326` 的 `}` 之前；D821：新键追加在末尾，不改已有键）。
  - **范围数硬编码**：`packages/infra/test/http/ai-interpret-ma-s81-convertible-bond.test.ts:112` 断言 `expect(kinds).toHaveLength(106)`。TL 决定（S83 评审 N2）：**①② 负责在 rebase 时把它改为实际值**（只有本项合并时 107，①② 都合并后 108）；S83 ⑤（Backlog 40）会改紧邻的用例标题（`:110`“convertibleBond is the 103rd interpret scope, right after portfolioRisk”），由 ⑤ 连同 `:114` 的 `expect(kinds[101]).toBe("portfolioRisk")` 一起核对；本项不改 `:110`、`:113`、`:114`。
  - **demo-answer 搜索清单**：S83 ③ 已合并；本项只在 `packages/infra/test/support/demo-answer-search-scopes.ts` 的 `slow2`（`:757`–`:766`）末尾追加一项，① 只改 `slow1`（`:747`–`:755`），两项不冲突；不改 `slower`、`slowest` 与各搜索测试文件（见“结果 JSON 与 ✦”）。
  - 用户文档：`docs/user/teaching-samples.md` 在 MA-40 / FA-42 计数行（`:109`–`:110`）之后加“FAMA-89 / MA-41 起样例共 N 个”，在 MA-40 目录行数说明（`:128`）之后加“MA-41 起公司页有 N 行样例目录”一行（MA-41 行在“财务报表分析和财务预测”组 MA-36 之后；N 为合并时实际值），表格在 MA-40 行（`:216`）之后加 MA-41 行；`docs/user/ui-guide.md` 在 `:241` 之后加一行；`docs/user/ai.md` 在 `:119` 之后加一行；`docs/user/management-accounting.md` 在 `## 可持续增长率` 节（`:274`–`:283`）之后、`## 投资组合的风险与报酬`（`:285`）之前加 `## 管理用财务报表分析 \`#/management/managerial-statement-analysis\``，写入口、输入、3 条整组规则、教学样例与对照（c、d、h、f、x1），并写一句与 FA-5（传统杜邦、平均余额、读账）、MA-36（三比率相乘算增长）、MA-29（净经营资产的增加）的区别。**逐行检查句末不被截断**（S76+S77 回顾行动项）。
- **与 S83 ①（FAMA-88，FA-43，位 B）并行**：允许（`design/tasks/S83.md:63`“① ∥ ②”）。两项导航不在同一子组，图标插入点不同，走查文件不同（① 改 FA 走查，本项改 MA 走查），`catalogue-fa.ts` 只 ① 改、`catalogue-ma.ts` 只本项改，都不加迁移。共用文件只有追加冲突：`ai-interpret.ts` 等登记处、目录 ID 顺序表与契约顺序串、`textbook/index.ts`、`contracts/demo-textbook.ts`、`demo-textbook.test.ts` 的计数、路由表与来源表、`routes.ts`、`lazy-pages.ts`、`navigation.ts`、`App.test.tsx`、`app-route-table-baseline.ts`、`labels.ts`、`icons.tsx`、`nav-icons.json` 与 UI-23 计数行、`ai-interpret-ma-s81-convertible-bond.test.ts:112`、用户文档计数行（`teaching-samples.md`、`ui-guide.md`、`ai.md`、`management-accounting.md`）、`scripts/test-shard-weights.json` 末尾。**后合并者 rebase**：保持“登记顺序”与目录顺序 “… MA-40 FA-43 MA-41 FA-37”，并把样例、范围、导航与用户文档中的 N 改为实际值（①② 都合并后 84 / 108 / 104）。
- **与位 A**：③（Backlog 39，#1214）已合并，见上；④（Backlog 42）若改 `management/calculator-page.ts` 的 `useSampleDeepLink`（`:35`–`:48`）或其测试，本页只导入、不复制；④ 合并后本项 rebase，并照 ④ 定下的写法写深链接断言（`design/tasks/S83.md:64`）；⑤ 见上“范围数硬编码”；⑥（`gcd` 收为一处，`design/tasks/S83.md:43`）与本项文件不相交，本项不新增 `gcd`。**不修改 `packages/web/src/ui/this-month.ts`**，只导入 `thisMonth`（#1204 N3）。
- **不改**：FA-5、MA-29、MA-32、MA-36、MA-40 页面与契约；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；`ui/this-month.ts`、`ai-interpret/closed-panel.ts`；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例三张表 33 个值与 a–k、z′、u、o、r、x2′、x3′、w 的结果与论断逐值相符；随机性质测试（固定种子）断言 ROE = N ÷ E、R = PM × AT、e1 + e2 + e3 = Δ 都精确成立，显示差至多 0.01，宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n8 照上表；先 trim 再查长度；`-1`、`1e3` 为 `invalid`；上下界合法、越界 `out_of_range`；税后经营净利润与税后利息费用可为 0；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：3 条规则顺序 equity_not_positive → rate_over_hundred → times_over_hundred（x1、x1′、x2、x2′、x2″、x3、x3′、x3″、x1+x2）；唯一判定在 `managerial-statement-analysis-claims.ts`，用精确值；11 个组合各有固定见证；c、g、k 精确并列，h / z′、u、o 边界判定正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单、方法句、替代句、事实句与舍入脚注中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 107 项（①② 都合并后 108），`ai-interpret-ma-s81-convertible-bond.test.ts:112` 同步；严格 10 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 5 键（`prior`、`current` 各 10 键，`steps` 2 键，`effects` 4 键，`claims` 2 键）；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 11 个组合；结构上界精确断言（中 560 / 中 + 原理 704 / 英 855 / 英 + 原理 1,171）；合法实测最大长度在 PR 分列；范围加入 `slow2`（加入前按有效 CI 计时未超 12 s），PR 写出 `demo-ai-answer-search-slow-2.test.ts` 加入前后的 CI 耗时 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；10 个 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 整组规则 → 点名第一个字段，无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 19.60、2.10、7.00、-1.50，含方法句、替代句与两句 Claim 原文；步骤 4 改变输入后论断与回答随之变化（引用 18.00、1.50、-12.00、7.00）；步骤 5 整组规则阻断、步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、MA-41 在 MA 节“财务报表分析和财务预测”组 MA-36 之后、分节计数 `["MA", 41, 21]`、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P3–P6 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在可持续增长率之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-12` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文，含三张表在 w 英文下无横向滚动 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；MA-29、MA-36、MA-40 路由都 ±0 | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 a、c、d、f、h、k、r、w、x1、x3′、n4，确认“净经营资产净利率”“税后利息率”“经营差异率”“净财务杠杆”“杠杆贡献率”说法与教材一致，连环替代顺序与三项影响正确，11 种论断组合与教材结论一致；z′“显示 0.00 仍判 positive”与 r 的 0.01 舍入差读者能从口径第 6、7 条与脚注理解；与 FA-5 传统杜邦、MA-36、MA-29 不混淆；三张表的行名与本书样例表逐字一致；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条** | 慢测、组件测试、PR 截图与正文 |
| 17 | **代码可读性**：FAMA-71 表 + 本书五条补充；测试文件 ≤ 250 行 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”一节 | PR 正文 |

## 性能·预算

- **性能**：纯计算；两年各约 10 次有理数运算，连环替代 3 步；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（D1324：每个页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变；原始一项由 `--first-screen-raw` 自动判定；S83 同此，`design/tasks/S83.md:30`）。其余各项以 MA-40 实测为基础（#1207 PR 正文的 bundle 取证：首屏 +112 / 原始 +402；route `src/project-sensitivity/ProjectSensitivity.tsx` +46,812、chunk +8,550、CSS +486、interpret-panel +245（D1334）、Companies +9）：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | D1324。导航一项 + 路由登记 + 标签键 + 图标路径（82 字符，MA-40 为 40 字符）；**预测约 +130** |
  | 首屏原始 | ≤ +600 B | D1324，`--first-screen-raw +600`；**预测约 +450** |
  | 新路由 `ManagerialStatementAnalysis.tsx`（route） | ≤ +50,000 B | MA-40 +46,812；本页字段多 2 个、同为三张表，比率较多但无年金与临界值计算；预测 +42,000 至 +48,000 |
  | 新路由 chunk | ≤ +9,400 B | MA-40 +8,550 × 约 1.1（MA-40 的 +8,800 预算只余 250 B，本页文案更多） |
  | 页面 CSS `assets/ManagerialStatementAnalysis.css` | ≤ +540 B | MA-40 +486 × 约 1.1 |
  | 公司页 `Companies.tsx`（route、chunk 各一） | ≤ +16 B | 目录一行；MA-40 实测 +9 |
  | 面板 `interpret-panel.tsx`（route、chunk 各一） | ≤ +276 B | 标签登记一行；原按 MA-40 实测定为 +245（D1334），#1221 实测 +276，多出的 31 B 来自 ✦ 披露原文（D1338） |
  | MA-29、MA-36、MA-40 路由 | **±0** | 本页不导入它们的模块 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的 route 与 chunk 一律 ±0（`scripts/measure/README.md:87`） |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/managerial-statement-analysis/ManagerialStatementAnalysis.tsx=+50000 --chunk src/managerial-statement-analysis/ManagerialStatementAnalysis.tsx=+9400 --chunk assets/ManagerialStatementAnalysis.css=+540 --route src/companies/Companies.tsx=+16 --chunk src/companies/Companies.tsx=+16 --route src/ai-interpret/interpret-panel.tsx=+276 --chunk src/ai-interpret/interpret-panel.tsx=+276
  ```

  键以读键 run 报告为准；额度不变。先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。①② 并行时各自对自己的 base 取证，后合并者 rebase 后重跑。
- **风险与停下条件**：本页导入的 `exact-decimal.ts`（`:1`–`:2` 说明它单独成文件，就是为了不把 MA-6 其余代码拉进别的路由）与 `job-costing-field-rule.ts` 已被多个路由导入，预测不产生新的共享 chunk。**实测超过任一项、MA-29 / MA-36 / MA-40 路由非零、或出现任何未列出的新 chunk，即停下报 PO**，报告实测值，由 PO 按实测改预算（同 D1324、D1328、D1334 的做法）；**不缩短用户可见文字、不压缩图标路径、不删图标**来凑预算（S82 行动项）。
- **基线命令**（本地，开工与提交前；Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（金额为分的整数）独立复算，只用标准库：

- 脚本与输出：[`FAMA-89-evidence/recompute-fama89.py`](FAMA-89-evidence/recompute-fama89.py) 与 `recompute-fama89.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-89-evidence/` 下运行 `python recompute-fama89.py > recompute-fama89.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(89)`；末行 `ALL MATCH`。
- 输出覆盖：样例三张表与恒等式（ROE = N ÷ E、R = PM × AT、e1 + e2 + e3 = Δ）；11 个组合见证 a–k 与 z′、u、o 的结果与论断；`zero` × `leverage` 不可达的说明；舍入差见证 r / r′（第一个使显示和不等于显示合计的分，即本年税后经营净利润 +75.00）与至多 0.01 的证明；整组规则 x1、x1′、x2、x2′、x2″、x3、x3′、x3″、x1+x2；字段错误 n1–n8 与合法边界；宽度上界与见证 w；随机段 4,000 组的 12 个组合与 3 条规则计数、显示差分布、宽度越界 0 组；D990 结构上界、`NEVER` 清单检查与样例、c、f、k 的回答长度及全文；图标路径与长度（82 字符）。显示值、计数、上界都由 `check()` 锁定，漂移即 `MISMATCH`。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 把普通资产负债表、利润表重分类为管理用报表（区分经营与金融资产、负债，分摊所得税）；管理用现金流量表；
- 平均余额口径；净金融资产（净负债 ≤ 0）；经营亏损（税后经营净利润 < 0）；
- 传统杜邦体系（FA-5 已有）；可持续增长率（MA-36 已有）；三年及以上的趋势分析；其他替代顺序与差额分析法的对比；
- FA-5、MA-29、MA-32、MA-36、MA-40 页面与契约（都不改）；
- 读账取数；生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1337 | FAMA-89 MA-41 管理用财务报表分析：改进的杜邦分析体系与连环替代（S83 ②）（TL 分配编号；题目由 PO 在 S83 定下，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：由上年、本年两期已编好的管理用报表数字计算股东权益、净利润与 8 个比率（税后经营净利率、净经营资产周转次数、净经营资产净利率、税后利息率、经营差异率、净财务杠杆、杠杆贡献率、权益净利率），权益净利率 = 净经营资产净利率 + 杠杆贡献率；按净经营资产净利率 → 税后利息率 → 净财务杠杆连环替代，三项影响之和精确等于权益净利率变动；用期末数；路由 `/management/managerial-statement-analysis`，文案键前缀 `msa.`，导航在“预算与规划”子组可持续增长率之后，侧栏名“管理用财务报表分析”，图标“杜邦树”（82 字符，D1292 ③）；样例 MA-41（上年 S 6,000,000、NOPAT 360,000、INT 48,000、NOA 2,400,000、ND 800,000；本年 7,560,000 / 378,000 / 84,000 / 2,700,000 / 1,200,000；ROE 19.50% → 19.60%，影响 -1.50 / -0.50 / 2.10，`positive` / `leverage`；数字由 PO 改定，每个显示值精确），加入 MA 节已有组“财务报表分析和财务预测”（MA-29、MA-36 之后），MA 组数仍为 21；只有本项合并时样例 83、范围 107、导航 103，与 S83 ① 都合并后 84 / 108 / 104；不加迁移；<br>② **字段**：10 个，均必填，都是不带符号的两位小数，0.00 / 0.01–999,999,999.99（营业收入、净经营资产、净负债下限 0.01，税后经营净利润、税后利息费用下限 0）；<br>③ **计算**：金额以分的 bigint / 精确分数计算，每个显示值只舍入一次（半分远离零）；合计显示精确变动的舍入，三项显示值之和可能差 0.01（至多 0.01，见证 r），用始终显示的固定脚注说明；不新增 `gcd`；净利润可以为负；<br>④ **整组规则**：equity_not_positive → rate_over_hundred（税后经营净利率或税后利息率 > 100%）→ times_over_hundred（周转次数或净财务杠杆 > 100），命中即 200 与 `invalid`，模型调用 0 次；✦ 原因 `msa.outOfScope`；<br>⑤ **论断**：`spread`（本年经营差异率 `positive` / `negative` / `zero`）与 `mainDriver`（`operating` / `interestRate` / `leverage` / `tie`，并列最大含全为 0 为 `tie`），按精确值判定，11 个可达组合各有见证，`zero` × `leverage` 不可达；<br>⑥ **登记顺序** `projectSensitivity` → S83 ①（FA-43）→ `managerialStatementAnalysis`；目录顺序 “… MA-40 FA-43 MA-41 FA-37”；`catalogue-ma.ts` 只本项改；后合并者 rebase 并改写计数，含 `ai-interpret-ma-s81-convertible-bond.test.ts:112` 的范围数；demo-answer 搜索清单加入 `slow2`（不进 `slower`、`slowest`；`slow2` 按有效 CI 计时已超 12 s 即停下报 PO/TL），PR 写出该文件加入前后的 CI 耗时；<br>⑦ **✦ 阻断顺序** pending → 有结果无原因 → 整组规则 → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；`thisMonth` 与 `closedPanel` 只导入，不改 `ui/this-month.ts`；结果区标题用 `msa.results`，`id="msa-results"`（D1313 ②）；三张表各 3 列、英文短列头，390 px 下不横向滚动；结果表行名与样例表逐字一致，扣减行带“减：”/“Less:”（S81 回顾）；<br>⑧ **D990**：结构上界 中 560 / 中 + 原理 704 / 英 855 / 英 + 原理 1,171，余量 29；开头句同 MA-40；超过即停下报 PO，不缩短措辞；<br>⑨ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +50,000 B、chunk ≤ +9,400 B、`assets/ManagerialStatementAnalysis.css` ≤ +540 B、Companies ≤ +16 B、interpret-panel ≤ +276 B（D1338；原为 +245 B，按 D1334），MA-29、MA-36、MA-40 路由 ±0，其余 ±0；超出或出现新 chunk 即停下报 PO；<br>⑩ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中文 / 红、英文 / 绿各一；走查新建 `walkthrough-ma-12`（D1134）；权重新键按 D821 追加在末尾；测试文件 ≤ 250 行，预计超 200 行的文件开工即拆；PR 首次推送即带“## AC / DoD”；不做报表重分类、平均余额口径与净金融资产；不改 FA-5、MA-29、MA-32、MA-36、MA-40 | 场景 | 本书；`FAMA-89-evidence/`；[S83](S83.md) ②、D1335；D1324；D1334；FAMA-87（D1332，MA-40）；FAMA-80（D1316，MA-36）；FAMA-14（D922、D926，FA-5）；D1280 ①②③；D1298；D1292 ③；D1313；D990；D1253；D1134；D821；D974 |
