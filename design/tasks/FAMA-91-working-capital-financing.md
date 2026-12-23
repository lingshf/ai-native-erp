# FAMA-91 营运资本筹资策略：易变现率与配合型、保守型、激进型（MA-42）

- 来源：[S84](S84.md) 有序 Backlog ②（`design/tasks/S84.md:37`；选题检索 `:50`）；设计决定 **D1341**（TL 分配编号；题目由 PO 在 S84 定下，设计由 PO 决定，随本书 PR 评审）。样例号 MA-42；任务书号 FAMA-91。题目：CPA《财务成本管理》“营运资本管理”章的**营运资本筹资策略**：把经营性流动资产分为稳定性与波动性两部分，按长期资金来源（股东权益 + 长期债务 + 经营性流动负债）能否覆盖长期资产与稳定性流动资产，用营业低谷的易变现率判断配合型、保守型或激进型，并给出营业高峰时须靠临时性负债支持的金额。
- **排期**：一个开发位（[S84](S84.md) 位 C），与 S84 ①（FAMA-90，FA-44 可变对价，位 B，范围 `variableConsideration`，D1340）**并行**，与 ③（Backlog 43 → 44，位 A）并行；两项可同时开发，后合并者 rebase 并按实际值改写计数（见“冲突域”）。**MA 走查用例这一步等 ③ 的 Backlog 43 合并后再做**（`design/tasks/S84.md:58`），见“端到端场景”。
- 基线：main `fb1ceef`（S83 ①–⑥ 全部合并）；S84 计划随 #1223 合并（`fec9747`）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）；`design/tasks/S84.md` 不在 `fb1ceef` 上，按本书所在分支的行号引用。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏按 D1324 判定（gzip Δ ≤ +200 B 且原始 Δ ≤ +600 B，见“性能·预算”）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：design/tasks/FAMA-91-working-capital-financing.md @ <sha>”（规则 22；`<sha>` 填 main 上含本书的提交）。**PR 首次推送时正文就带“## AC / DoD”一节**，逐条列出本书验收 #1–#18，每条写证据或“待窗口”（S82 行动项）。
- 样例按钮统一措辞：“载入教学样例 MA-42” / “Load teaching sample MA-42”。
- **结构照 [FAMA-89](FAMA-89-managerial-statement-analysis.md)**：（MA-41 管理用财务报表分析，`packages/web/src/managerial-statement-analysis/`）它有不带符号的两位小数字段、按顺序判定的整组规则（200 + `invalid`）、至多 3 列的结果表、两个精确论断与始终显示的舍入脚注，本页全都有。**凡本文没写的做法，一律照 FAMA-89 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason`（`:20`）与 `useSampleDeepLink`（`:35`）（D1298；MA-41 的写法见 `packages/web/src/managerial-statement-analysis/ManagerialStatementAnalysis.tsx:15`、`:73`–`:76` 与 `use-managerial-statement-analysis.ts:2`、`:16`）。`thisMonth` 与 `closedPanel` **只导入，不复制**（`ManagerialStatementAnalysis.tsx:7`、`:30`）；**不改** `packages/web/src/ui/this-month.ts` 与 `calculator-page.ts`。
- **登记顺序**：`managerialStatementAnalysis` 是 `fb1ceef` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:469`，前一项 `saleLeaseback` `:464`，数组结尾 `:472`）。S84 ① 的 `variableConsideration` 排在它之后，本项 `workingCapitalFinancing` 排在 ① 之后：`managerialStatementAnalysis` → ①（`variableConsideration`）→ `workingCapitalFinancing`（`design/tasks/S84.md:56`）。① 未合并时本项直接追加在 `managerialStatementAnalysis` 之后，① rebase 时插到两者之间；① 已合并时追加在 ① 之后。
- **与 MA-37、MA-25、MA-26、MA-20 的主要不同**：
  - **6 个字段**，都是金额（元）：3 个资产、3 个资金来源；都是不带符号的两位小数。
  - **结果有两张表**：长期资金来源（2 列，4 行）与营业低谷 / 高峰对照（3 列，7 行）。
  - **2 条整组规则**，依次判定（见“计算”）；命中即 200 + `invalid`，模型调用 0 次。
  - **两个论断**：`strategy`（低谷易变现率 `matching` / `conservative` / `aggressive`）与 `peakBorrowing`（高峰临时性负债 `some` / `none`）；6 个组合中 5 个可达，各有固定见证；都按**精确值**判定。
  - **舍入的固定脚注**：易变现率由精确值只舍入一次，显示 1.00 时仍按精确值判断类型（见证 z′、z″）。
  - MA-37 给短期信用定价，MA-25、MA-26、MA-20 管单项营运资本的数量；本页把资金来源与资产的期限配对，见“与已有页面的区别”。
  - MA-42 加入 MA 节已有的“营运资本管理”组（MA-20、MA-25、MA-26、MA-37 之后），**MA 组数不变，仍为 21**。

## PO 已定

以下 4 条由 PO 在本书中定下（D1341），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **经营性流动负债计入长期资金来源**：照 CPA 教材，应付账款等自发性负债随经营持续存在，与股东权益、长期债务一起构成长期资金来源 S；临时性负债只指短期金融负债（短期借款等）。英文用 “spontaneous current liabilities”。
2. **类型只按营业低谷的易变现率判定**（教材口径）：精确值 = 1 为配合型，> 1 为保守型，< 1 为激进型；高峰易变现率只列出、不参与判型。本页只判断类型，不推荐策略。
3. **整组规则是为口径与表格宽度设的边界**：S < 长期资产时易变现率为负，教材不讨论，阻断（规则 1）；低谷易变现率 > 100 阻断（规则 2），由此金额至多 16 字符、易变现率至多 6 字符（见“宽度”）。若评审认为过严，须重算宽度与 D990 上界。
4. **英文术语**：易变现率译作 “long-term funding ratio”（直译 “ease-of-liquidation ratio” 不通用，英文教材没有同名指标；本译名直接说出它是长期资金对经营性流动资产的覆盖比）。稳定性 / 波动性流动资产译作 “permanent / temporary current assets”。

## 来由

- **难点**：CPA《财务成本管理》“营运资本管理”章“营运资本筹资策略”。学生常错在五处：
  1. 把全部流动资产都当作短期需求：稳定性流动资产即使在营业低谷也要占用，属于长期资金需求（样例 2,000,000）；
  2. 把经营性流动负债当作临时性负债：它是自发性的长期资金来源，计入 S（样例 S = 4,000,000 + 2,500,000 + 1,000,000 = 7,500,000）；
  3. 易变现率的分子是“长期资金来源 − 长期资产”，分母是**经营性流动资产**，低谷只含稳定性部分，高峰再加波动性部分（样例 1.25 与 0.50）；
  4. 用高峰的易变现率判型：类型看低谷；保守型在高峰也可能要借临时性负债（样例高峰 2,500,000.00），激进型在高峰一定要借；
  5. 显示 1.00 就当配合型：易变现率舍入后显示 1.00 时，精确值可能略高或略低于 1（见证 z′、z″）。
- **现状缺口**：（`fb1ceef` 上实跑）
  - P1：`git grep -n -I -e "working-capital-financing" -e "workingCapitalFinancing" -e "WorkingCapitalFinancing" -e '"wcf\.' -e "wcf-" fb1ceef -- packages scripts docs/user` 为 **0 行**；路由、✦ 范围名、文案键前缀 `wcf.` 与 id `wcf-` 都未被占用。`git grep -n -I -w -e "MA-42" -e "FAMA-91" -e "D1341" fb1ceef -- packages scripts docs/user` 为 0 行。
  - P1′：`git grep -n -I -e "易变现率" -e "营运资本筹资" -e "配合型" -e "激进型" -e "保守型" -e "稳定性流动资产" -e "波动性流动资产" fb1ceef -- packages/core/src packages/web/src design/tasks/*.md` 为 **0 行**（S84 与本书不在 `fb1ceef` 上；`design/tasks/S84.md:50`）。
  - P2：✦ 范围 108 个（`git --no-pager grep -c "kind: z.literal(" fb1ceef -- packages/core/src/contracts/ai-interpret.ts`）、导航 104 个入口（`git --no-pager grep -c "{ to: " fb1ceef -- packages/web/src/app/navigation.ts`）、样例 84 个（`packages/infra/test/http/demo-textbook.test.ts:201`）；迁移末号 039。
- **与已有页面的区别**：（都不改）
  - **MA-37 短期筹资决策**：（`/management/short-term-financing`，任务书 `design/tasks/FAMA-81-short-term-financing.md:1` 标题“放弃现金折扣的成本与短期借款实际利率”，难点 `:21`；用户文档 `docs/user/management-accounting.md:233`）比较短期信用的**成本**，不涉及资产结构。本页不算任何利率或成本，只比较资金来源与资产的**期限**。
  - **MA-25 信用政策**、**MA-26 最佳现金持有量**（`packages/core/src/textbook/ma25-credit-policy.ts:60`、`ma26-optimal-cash-balance.ts:42` 都引“营运资本管理”章）与 MA-20 经济订货量各管一项营运资本的数量；本页把经营性流动资产当作已知总额。
  - 四页都不做资金来源与资产期限的匹配（`design/tasks/S84.md:50`）。本页与 MA-37 的结果在同一组，但没有共同的输入或计算。

## 设计

### 口径（页面固定说明）

- 本页由长期资产、稳定性流动资产、波动性流动资产（高峰）与三项长期资金来源，计算营业低谷与营业高峰两个时点的资产合计、临时性负债、闲置资金与易变现率，并判断营运资本筹资策略的类型。
- **教学简化**：（固定说明逐条写出）
  1. 只取一个营业低谷与一个营业高峰：低谷的经营性流动资产 = 稳定性流动资产，高峰 = 稳定性 + 波动性流动资产；不做按月的资产序列；
  2. 经营性流动负债（应付账款等自发性负债）按教材计入长期资金来源；
  3. 临时性负债指短期金融负债（短期借款等），= 资产合计超出长期资金来源的部分；长期资金来源超出资产合计的部分为闲置资金；
  4. 筹资策略类型只按营业低谷的易变现率判定：等于 1 为配合型，大于 1 为保守型，小于 1 为激进型；
  5. 本页只判断类型，不推荐采用哪种策略，也不计算筹资成本；
  6. 易变现率由精确值舍入一次；显示为 1.00 时仍按精确值判断类型。
- 只计算，不读账，不生成凭证。

### 输入（6 个字段，都必填，单位：元）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| LA | `longTermAssets` | 长期资产 | Long-term assets | 0.00–999,999,999.99 |
| SCA | `stableCurrentAssets` | 稳定性流动资产 | Permanent current assets | 0.01–999,999,999.99 |
| VCA | `volatileCurrentAssets` | 波动性流动资产（高峰） | Temporary current assets (peak) | 0.00–999,999,999.99 |
| EQ | `equity` | 股东权益 | Equity | 0.00–999,999,999.99 |
| LD | `longTermDebt` | 长期债务 | Long-term debt | 0.00–999,999,999.99 |
| OCL | `operatingCurrentLiabilities` | 经营性流动负债 | Spontaneous current liabilities | 0.00–999,999,999.99 |

- 两个字段组“资产” / “Assets”（LA、SCA、VCA）与“资金来源” / “Funding sources”（EQ、LD、OCL），组内顺序同上。线上 6 个值都是字符串。
- 都是 `decimal`，至多 2 位小数，不带符号。先 trim 再查长度（20 字符规则）、正则、`required` → `invalid` → `out_of_range` 的判定顺序，**都照 MA-40** `packages/core/src/contracts/project-sensitivity-fields.ts`（错误码 `:43`，`MAX_TEXT` `:50`，trim `:52`，正则 `:59`，判定函数 `:67`–`:78`）；本页没有整数字段，不要 `whole`。上限 999,999,999.99 与 MA-41 相同（`packages/core/src/contracts/managerial-statement-analysis-fields.ts:10`）。`-0`、`25%`、`1e3` 为 `invalid`；` 0100.5 ` 合法，规范值 100.50。
- 下限：稳定性流动资产 0.01（作低谷易变现率的分母）；其余可为 0（无长期资产、无波动性需求或某项资金来源为 0，见证 d、o）。高峰分母 SCA + VCA ≥ 0.01，不必另设规则。
- **字段错误用例**：（复算“字段错误”段）

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 长期资产清空 | `required`（✦ 点名“长期资产”） |
| n2 | 股东权益填三个空格 | `required`（trim 后为空） |
| n3 | 长期债务 = `-1` | `invalid`（不带符号） |
| n4 | 波动性流动资产（高峰）= `1.234` | `invalid`（✦ 点名“波动性流动资产（高峰）”） |
| n5 | 经营性流动负债 = `1e3` | `invalid` |
| n6 | 股东权益 = 21 个 `1` | `invalid`（超过 20 字符） |
| n7 | 稳定性流动资产 = `0` | `out_of_range`（下限 0.01） |
| n8 | 长期资产 = `1000000000` | `out_of_range`（上限 999,999,999.99） |

- 合法边界（复算同段）：长期资产 `0`、波动性流动资产 `0.00`、稳定性流动资产 `0.01`、股东权益 `999999999.99`、长期债务 ` 0100.5 ` 都合法。

### 计算

金额以分表示；精确计算（bigint 与分数），**易变现率舍入一律半分远离零**（`roundedUnits`，`packages/core/src/contracts/exact-decimal.ts:5`），只舍入一次；两位小数文本用 `fixed`（`:14`）。金额都是分的整数和差，不舍入。

| 符号 | 项目 | 公式（精确） | 显示 |
| --- | --- | --- | --- |
| S | 长期资金来源 | EQ + LD + OCL | 金额 2 位 |
| C₀ / C₁ | 经营性流动资产（低谷 / 高峰） | SCA / SCA + VCA | 金额 2 位 |
| T₀ / T₁ | 资产合计 | LA + C | 金额 2 位 |
| B₀ / B₁ | 临时性负债 | max(0, T − S) | 金额 2 位 |
| I₀ / I₁ | 闲置资金 | max(0, S − T) | 金额 2 位 |
| r₀ / r₁ | 易变现率 | (S − LA) ÷ C | 2 位，舍入一次 |

- **差额恒等**：B − I = T − S（精确），B 与 I 至少一个为 0。表中“减：长期资金来源”一行之后，临时性负债与闲置资金分别是“资产合计 − 长期资金来源”的正部与负部的绝对值，所以两行中至多一行非零（见证 a、d 两行都为 0）。
- 易变现率的分子 S − LA 在两个时点相同；C₁ ≥ C₀，所以 r₁ ≤ r₀。
- **约分**：比较用交叉相乘（r₀ 与 1 比较即 S − LA 与 SCA 比较），显示用 `roundedUnits((S − LA) × 100, C)`；不新增本地 `gcd`。
- **整组规则**：（6 个字段都有效后依次判定，第一条命中即阻断，不再计算后面的值）
  1. `long_term_assets_not_covered`：S < LA（长期资金来源小于长期资产，易变现率为负，超出本页口径）；
  2. `ratio_over_hundred`：S − LA > 100 × SCA（低谷易变现率高于 100）。
  - 都不命中时：0 ≤ r₁ ≤ r₀ ≤ 100；S ≤ 2,999,999,999.97；表格宽度有界（见“宽度”）。
- **论断**：（唯一判定在 `core/src/contracts/working-capital-financing-claims.ts`，都用精确值）
  - `strategy`：精确 r₀ 与 1 比较，即 S − LA 与 SCA 比较：相等为 `matching`，大于为 `conservative`，小于为 `aggressive`。
  - `peakBorrowing`：B₁ > 0 为 `some`，B₁ = 0 为 `none`。
  - `aggressive` × `none` 不可达：r₀ < 1 ⇒ S < LA + SCA ≤ LA + SCA + VCA = T₁ ⇒ B₁ > 0。其余 5 个组合都有见证。

### 样例 MA-42

某商贸公司长期资产 5,000,000 元；全年至少占用的稳定性流动资产 2,000,000 元，旺季另需波动性流动资产 3,000,000 元。资金来源：股东权益 4,000,000，长期债务 2,500,000，经营性流动负债 1,000,000。输入：LA 5000000；SCA 2000000；VCA 3000000；EQ 4000000；LD 2500000；OCL 1000000。

**长期资金来源**

| 项目 | 金额 |
| --- | --- |
| 股东权益 | 4,000,000.00 |
| 长期债务 | 2,500,000.00 |
| 经营性流动负债 | 1,000,000.00 |
| **长期资金来源合计** | **7,500,000.00** |

**营业低谷与高峰**

| 项目 | 低谷 | 高峰 |
| --- | --- | --- |
| 长期资产 | 5,000,000.00 | 5,000,000.00 |
| 经营性流动资产 | 2,000,000.00 | 5,000,000.00 |
| 资产合计 | 7,000,000.00 | 10,000,000.00 |
| 减：长期资金来源 | 7,500,000.00 | 7,500,000.00 |
| 临时性负债 | 0.00 | 2,500,000.00 |
| 闲置资金 | 500,000.00 | 0.00 |
| 易变现率 | 1.25 | 0.50 |

精确值都等于显示值（样例无舍入）：r₀ = 2,500,000 ÷ 2,000,000 = 1.25，r₁ = 2,500,000 ÷ 5,000,000 = 0.5。论断：`strategy = conservative`（2,500,000 > 2,000,000）；`peakBorrowing = some`（B₁ = 2,500,000.00）。

- 两张表的**行名与本节逐字一致**（S81 回顾：结果表行名与样例表逐字相同；扣减行带“减：”/“Less:”，照 `packages/web/src/managerial-statement-analysis/managerial-statement-analysis-labels.ts:56` 的“减：净负债”与英文 `managerial-statement-analysis-labels-en.ts:53` 的 “Less: net debt”）。英文行名：
  - 来源表：Equity；Long-term debt；Spontaneous current liabilities；Total long-term sources。列头 Item / Amount。
  - 对照表：Long-term assets；Operating current assets；Total assets；Less: long-term sources；Temporary debt；Idle funds；Long-term funding ratio。列头 Item / Trough / Peak。
- 合计行加粗（照样例表）；“减：长期资金来源”两格都显示 S。

### 对照用例

除注明外同样例，**只改所列字段**。数字全部来自复算输出。

| # | 改动 | 结果（S；低谷 T₀ / B₀ / I₀ / r₀；高峰 T₁ / B₁ / I₁ / r₁） | 论断 |
| --- | --- | --- | --- |
| a | EQ 3,500,000 | 7,000,000.00；7,000,000.00 / 0.00 / 0.00 / 1.00；10,000,000.00 / 3,000,000.00 / 0.00 / 0.40 | `matching` / `some` |
| b | EQ 3,000,000 | 6,500,000.00；7,000,000.00 / 500,000.00 / 0.00 / 0.75；10,000,000.00 / 3,500,000.00 / 0.00 / 0.30 | `aggressive` / `some` |
| c | VCA 500,000 | 7,500,000.00；7,000,000.00 / 0.00 / 500,000.00 / 1.25；7,500,000.00 / 0.00 / 0.00 / 1.00 | `conservative` / `none` |
| d | EQ 3,500,000，VCA 0 | 7,000,000.00；7,000,000.00 / 0.00 / 0.00 / 1.00；7,000,000.00 / 0.00 / 0.00 / 1.00 | `matching` / `none` |
| e | VCA 500,000.01 | 7,500,000.00；低谷同样例；7,500,000.01 / **0.01** / 0.00 / 1.00（精确略低于 1） | `conservative` / `some` |
| z′ | EQ 3,500,000.01 | 7,000,000.01；7,000,000.00 / 0.00 / 0.01 / **1.00**（精确高于 1）；10,000,000.00 / 2,999,999.99 / 0.00 / 0.40 | `conservative` / `some` |
| z″ | EQ 3,499,999.99 | 6,999,999.99；7,000,000.00 / 0.01 / 0.00 / **1.00**（精确低于 1）；10,000,000.00 / 3,000,000.01 / 0.00 / 0.40 | `aggressive` / `some` |
| r | VCA 1,500,000 | 7,500,000.00；低谷同样例；8,500,000.00 / 1,000,000.00 / 0.00 / **0.71**（2.5 ÷ 3.5 = 5/7，有舍入） | `conservative` / `some` |
| g′ | LA 7,500,000 | 7,500,000.00；9,500,000.00 / 2,000,000.00 / 0.00 / 0.00；12,500,000.00 / 5,000,000.00 / 0.00 / 0.00（S 恰等于 LA） | `aggressive` / `some` |
| o | LA、EQ、LD、OCL 都为 0（下限） | 0.00；2,000,000.00 / 2,000,000.00 / 0.00 / 0.00；5,000,000.00 / 5,000,000.00 / 0.00 / 0.00 | `aggressive` / `some` |
| x1 | LA 7,500,000.01（比 S 多 0.01） | 阻断 `long_term_assets_not_covered` | — |
| x2 | SCA 24,999.99 | 低谷易变现率略高于 100，阻断 `ratio_over_hundred` | — |
| x2′ | SCA 25,000 | 允许：7,500,000.00；5,025,000.00 / 0.00 / 2,475,000.00 / **100.00**；8,025,000.00 / 525,000.00 / 0.00 / 0.83 | `conservative` / `some` |
| x1+x2 | LA 7,500,000.01，SCA 0.01 | 只报第一条 `long_term_assets_not_covered` | — |
| w | LA 0，其余 5 项都为 999,999,999.99 | 2,999,999,999.97；999,999,999.99 / 0.00 / 1,999,999,999.98 / 3.00；1,999,999,999.98 / 0.00 / 999,999,999.99 / 1.50 | `conservative` / `none` |
| w2 | LA、SCA、VCA、EQ 都为 999,999,999.99，LD、OCL 为 0 | 999,999,999.99；1,999,999,999.98 / 999,999,999.99 / 0.00 / 0.00；2,999,999,999.97 / 1,999,999,999.98 / 0.00 / 0.00 | `aggressive` / `some` |

- **5 个组合见证**：样例（`conservative` / `some`）、a（`matching` / `some`）、b（`aggressive` / `some`）、c（`conservative` / `none`）、d（`matching` / `none`）；`aggressive` × `none` 不可达（见“计算”）。
- **改变论断**：由样例只改一个字段即可翻转：EQ 改为 3,500,000（a，`strategy` 变 `matching`）；EQ 改为 3,000,000（b，变 `aggressive`）；VCA 改为 500,000（c，`peakBorrowing` 变 `none`）。
- **边界**：a / z′ / z″（r₀ 精确为 1 与显示 1.00 但高于、低于 1）、c / e（B₁ 恰为 0 与 0.01）、g′ / o（易变现率 0 与长期资金 0 的下限）、x1、x2 / x2′（两条规则的边界）、r（舍入）各有固定用例。

### 宽度

- 合法上界（复算“宽度”段，由字段上限与规则 2 推出）：金额 16 字符（S 与 T₁ 至多 `2,999,999,999.97`）；易变现率 6 字符（至多 `100.00`）。
- **宽度见证 w、w2**：金额都恰为 16 字符（w 的 S、w2 的 T₁）；x2′ 的易变现率恰为 6 字符。样例与 5 个组合见证的金额最宽 13 字符。复算随机段 4,000 组（种子 91）：宽于上界 0 组。
- 金额按语言分组千位（页面用 `decimalText`，`packages/web/src/management/page-text.ts:24`）；易变现率不带单位。本页没有负数。
- **390 px 横向滚动**：按 D1344 修订。对照表 3 列，来源表 2 列；英文列头只用短词 “Item / Trough / Peak”“Item / Amount”。最长英文行名 “Spontaneous current liabilities”、“Less: long-term sources”。样例中英文：两张表都不横向滚动（`scrollWidth ≤ clientWidth`）；极值输入 w、w2 中英文：表格只允许在其 `.scroll-hint` 容器内横向滚动；四种情形都要求 `document.documentElement.scrollWidth ≤ 390`（页面不溢出）。金额上限与项目列 8rem 不变，不自行截断文字、缩短行名或改范围（S82 行动项）。原文要求 w、w2 也不横向滚动、否则停下报 PO；Full 51405345542 中 w 中文对照表为 377 > 356 px，TL 代 PO 改为上述规则，与 D1343 一致。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/working-capital-financing-claims.ts`） |
| --- | --- | --- |
| `strategy` | `matching` / `conservative` / `aggressive` | 精确 r₀ = 1 / > 1 / < 1（即 S − LA 与 SCA 比较） |
| `peakBorrowing` | `some` / `none` | 精确 B₁ > 0 / = 0 |

随机段计数（4,000 组，种子 91）：`matching` × `some` 1039、× `none` 165；`conservative` × `some` 608、× `none` 759；`aggressive` × `some` 1118、× `none` 0；整组规则 `long_term_assets_not_covered` 147、`ratio_over_hundred` 164；宽度越界 0。随机段只证明可达取值与界值；`matching` 与边界由固定见证覆盖。

### 三端措辞

- **说**：本页实际填入的 6 个值（事实句）；长期资金来源与两个时点的易变现率（方法句）；`strategy` 与 `peakBorrowing` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**：（演示回答、AI 指令都禁止；本页 `NEVER` 清单）分录；“一定”“保证”；“应当”“建议”“最优”“最佳”（本页不推荐策略）；放弃现金折扣、实际利率（MA-37 的内容）。复算脚本对 5 个组合 × 中英全文（教学开）检查清单词 0 处：`分录`、`一定`、`保证`、`应当`、`建议`、`最优`、`最佳`、`放弃现金折扣`、`实际利率`、`journal`、`guarantee`、`should`、`recommend`、`optimal`、`best`、`effective rate`。

### Claim 渲染清单

句子在 `core/src/contracts/working-capital-financing-claim-text.ts`（照 `managerial-statement-analysis-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama91.py` 的 `STRATEGY`、`PEAK`），实现须逐字一致：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| strategy = matching | 低谷易变现率等于 1：长期资金恰好支持长期资产与稳定性流动资产，属于配合型筹资策略。 | The trough ratio is 1: long-term sources exactly fund long-term assets and permanent current assets, a matching strategy. |
| strategy = conservative | 低谷易变现率 {r0} 大于 1：长期资金还支持了部分波动性流动资产，低谷时闲置资金 {I0}，属于保守型筹资策略。 | The trough ratio {r0} is above 1: long-term sources also fund part of the temporary current assets, leaving {I0} idle at the trough, a conservative strategy. |
| strategy = aggressive | 低谷易变现率 {r0} 小于 1：部分稳定性流动资产靠临时性负债支持，低谷时临时性负债 {B0}，属于激进型筹资策略。 | The trough ratio {r0} is below 1: temporary debt funds part of the permanent current assets, with {B0} of it at the trough, an aggressive strategy. |
| peakBorrowing = some | 高峰时经营性资产超出长期资金的 {B1} 靠临时性负债支持。 | At the peak, temporary debt funds the {B1} of operating assets beyond long-term sources. |
| peakBorrowing = none | 高峰时长期资金仍足以支持全部经营性资产，不需要临时性负债。 | Even at the peak, long-term sources fund all operating assets, so no temporary debt is needed. |

- **事实句 FACTS**：（回答开头句之后）中文“长期资产 {LA}，稳定性流动资产 {SCA}，波动性流动资产（高峰）{VCA}；股东权益 {EQ}，长期债务 {LD}，经营性流动负债 {OCL}。”；英文“Long-term assets {LA}, permanent current assets {SCA}, temporary current assets at the peak {VCA}; equity {EQ}, long-term debt {LD}, spontaneous current liabilities {OCL}.”
- **方法句 METHOD**：（回答中在事实句之后；页面不重复，因为表中已有这些值）中文“长期资金来源 {S}；低谷易变现率 {r0}，高峰易变现率 {r1}。”；英文“Long-term sources {S}; the long-term funding ratio is {r0} at the trough and {r1} at the peak.”
- 页面顺序：对照表下依次为 `strategy` 句 → `peakBorrowing` 句 → 舍入脚注 → 固定说明（口径 6 条与“只计算”一句）。
- **舍入脚注**：（键 `wcf.rounding`，始终显示）“易变现率由精确值舍入；显示为 1.00 时仍按精确值判断类型。” / “The ratio is rounded from its exact value; a shown 1.00 is still classified by the exact value.”（照 `managerial-statement-analysis-labels.ts:74` 的 `msa.rounding` 写法。）
- 占位：金额 2 位小数、分组千位；{r0}、{r1} 2 位小数。`matching` 句不带 {r0}（精确为 1）。z′ 的 `conservative` 句会写“低谷易变现率 1.00 大于 1”，z″ 的 `aggressive` 句会写“1.00 小于 1”：精确值如此，读者凭口径第 6 条与舍入脚注理解。

### 中英教学段

教学开关开时追加，3 句，逐句同义（`recompute-fama91.py` 的 `TEACH`）：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 流动资产按需求是否随季节变化分为稳定性流动资产与波动性流动资产，资金来源分为长期资金与临时性负债。 | Current assets split into permanent and seasonal (temporary) parts; funding splits into long-term sources and temporary debt. |
| 2 | 易变现率 =（股东权益 + 长期债务 + 经营性流动负债 − 长期资产）÷ 经营性流动资产。 | Long-term funding ratio = (equity + long-term debt + spontaneous current liabilities − long-term assets) ÷ operating current assets. |
| 3 | 低谷时易变现率等于 1 为配合型，大于 1 为保守型，小于 1 为激进型。 | At the trough, a ratio of 1 means a matching strategy, above 1 conservative and below 1 aggressive. |

### 结果 JSON 与 ✦ `workingCapitalFinancing`

- **新范围** `workingCapitalFinancing`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `managerialStatementAnalysis`（`:469`，数组结尾 `:472`）之后；① 已合并时在 ① 的 `variableConsideration` 之后。注释照 `:467` 写为 `// FAMA-91 (D1341): MA-42's six working capital financing inputs; the server swaps in its schema.`。本项合并后 `kind: z.literal(` 比合并时 base 多 1（只有本项时 **109**，①② 都合并后 **110**）。回答上限 1200 字符（`:482`）。
- **线上 `input`**：`core/src/contracts/working-capital-financing-schema.ts`，恰好 6 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次。**整组规则命中 → 200 与 `invalid`（带规则码），模型调用 0 次**，照 MA-41（`packages/infra/test/http/ai-interpret-ma-s83-managerial-statement-analysis.test.ts`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 4 键：`longTermSources`（两位小数字符串）；`trough`、`peak`（各恰好 5 键 `operatingCurrentAssets`、`totalAssets`、`temporaryDebt`、`idleFunds`、`ratio`，都是两位小数字符串）；`claims`（恰好 2 键 `strategy`、`peakBorrowing`，都是字符串）。6 个输入只在 `input` 中。
- **contracts 子路径**照 MA-41 只加 2 个：`./contracts/working-capital-financing` 与 `-schema`（`packages/core/package.json:231`–`:232`、`packages/core/test/package-exports.test.ts:234`–`:235`、`scripts/check-boundaries-data.mjs:275`–`:276` 与 `:491`–`:492` 之后各追加 2 行，① 已合并时在 ① 之后）。
- **演示回答**：（`infra/src/demo-ai-working-capital-financing.ts`，照 `packages/infra/src/demo-ai-managerial-statement-analysis.ts`）开头句与 MA-41 逐字相同（`:15`–`:18`）；正文 = 事实句 + 方法句 + `strategy` Claim + `peakBorrowing` Claim；教学开关开时追加 `"\n\n" + 原理段`。中文句间不加空格，英文句间一个空格（`:27`）。
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”（照 `demo-ai-managerial-statement-analysis.ts:30`–`:33`）。
  - 长度（教学开）：样例中文 **449**、英文 **1,077**；a（427 / 1,035）；b（450 / 1,067）；c（438 / 1,073）。全文见复算输出末尾。样例中文回答（教学开）：“演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。长期资产 5,000,000.00，稳定性流动资产 2,000,000.00，波动性流动资产（高峰）3,000,000.00；股东权益 4,000,000.00，长期债务 2,500,000.00，经营性流动负债 1,000,000.00。长期资金来源 7,500,000.00；低谷易变现率 1.25，高峰易变现率 0.50。低谷易变现率 1.25 大于 1：长期资金还支持了部分波动性流动资产，低谷时闲置资金 500,000.00，属于保守型筹资策略。高峰时经营性资产超出长期资金的 2,500,000.00 靠临时性负债支持。

    管理会计原理：流动资产按需求是否随季节变化分为稳定性流动资产与波动性流动资产，资金来源分为长期资金与临时性负债。易变现率 =（股东权益 + 长期债务 + 经营性流动负债 − 长期资产）÷ 经营性流动资产。低谷时易变现率等于 1 为配合型，大于 1 为保守型，小于 1 为激进型。本页只计算，不记账。”
- **D990**：
  - 登记照 MA-41（同一批文件，按“登记顺序”追加）；新文件 `infra/test/support/demo-answer-cases-working-capital-financing.ts`（照 `demo-answer-cases-managerial-statement-analysis.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–e、z′、z″、r、g′、o、x2′、w、w2；断言覆盖 5 个组合。
  - **搜索清单**：`fb1ceef` 上 `splitSearchScopes`（`packages/infra/test/support/demo-answer-search-scopes.ts:757`）有 `slowest`（`:759`）、`slower`（`:761`–`:773`）与 `slow1`…`slow4`（`:779`、`:790`、`:802`、`:813` 起）。按 D1342（修订 D1339，`design/tasks/S84.md:57`），本项把 `"workingCapitalFinancing"` **追加在 `slow2` 末尾**：`"managerialStatementAnalysis"`（`:799`）之后、`],`（`:800`）之前。由 `packages/infra/test/demo-ai-answer-search-slow-2.test.ts` 搜索；① 放 `slow3`，与本项不共用文件。
    - 依据：`:775`–`:776` 的注释“A new scope joins the file that takes the least time; a file past 12 s is reported before anything else joins it”，与最新的 D1179 有效 CI 样本：`slow-1` 9.35 / 11.29 s，`slow-2` 5.19 / 5.11 s，`slow-3` 5.22 / 4.93 s（CI 51394958533 与 51387357654）（`design/tasks/S84.md:22`）。有效样本的排序在各次 run 之间会变，以后都按加入当时最新的有效样本判定（D1342）。分片权重均值不作依据（TL 裁定）。
    - **加入前检查**：只用 D1179 有效的 CI 计时（`ci.yml` 的 test shards，不用 Full，不用本地）。若 `slow-2` 加入前已超过 12 s，**停下报 TL/PO**，不加入，由 TL/PO 另定去处。
    - **PR 写出** `demo-ai-answer-search-slow-2.test.ts` 在加入前后的 CI 耗时（S82 行动项 4）。
    - 不放入 `slower`（`:761`–`:773`）或 `slowest`（`:759`）。
  - **结构上界**：5 个组合 × 中英 × 教学开关，每个占位取最宽：6 个输入 `999,999,999.99`（14 字符）、S 与 I₀、B₁ `2,999,999,999.97` / `1,999,999,999.98`（16）、B₀ `999,999,999.99`（14）、易变现率 `100.00`（6）：中文 330 / 中文 + 原理 481 / 英文 696 / **英文 + 原理 1,109**；四格最宽组合都是 `conservative` / `some`；上限 1200，**余量 91**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量 91：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不得截断回答、缩短措辞或放宽上限（S82 行动项）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/working-capital-financing/WorkingCapitalFinancing.tsx`（文件拆分照 `web/src/managerial-statement-analysis/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`-tables`、`use-`、`.css`）。页面标题“营运资本筹资策略” / “Working capital financing”。结果区标题用 `wcf.results`“计算结果” / “Results”，`id="wcf-results"`（D1313 ②，单词 id；照 `ManagerialStatementAnalysis.tsx:110`–`:112`）。结果区：
  1. 两列表“长期资金来源” / “Long-term sources”：项目 / 金额；4 行，行名见“样例 MA-42”。
  2. 三列表“营业低谷与高峰” / “Trough and peak”：项目 / 低谷 / 高峰；7 行。
  3. 表下 `strategy` 与 `peakBorrowing` 论断句、舍入脚注，再是固定说明（口径 6 条）。
  - 整组规则命中时不显示两张表，只显示 `wcf.rule.<code>` 的说明；字段有问题时照 MA-41 只报字段。
- **整组规则文案**：（新键，句式照 `msa.rule.*`，`managerial-statement-analysis-labels.ts:42`–`:45`，`-labels-en.ts:38`–`:43`）
  - `wcf.rule.long_term_assets_not_covered`：“长期资金来源小于长期资产，易变现率为负，超出本页范围，先修改输入” / “Long-term sources are below long-term assets, so the ratio is negative, outside this page; change the inputs”
  - `wcf.rule.ratio_over_hundred`：“低谷易变现率高于 100，超出本页范围，先修改输入” / “The trough long-term funding ratio is above 100, outside this page; change the inputs”
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读营运资本筹资策略” / “Interpret the working capital financing strategy”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因（`ManagerialStatementAnalysis.tsx:125`），**不手写 `disabled`**。原因顺序照 MA-41（`ManagerialStatementAnalysis.tsx:73`–`:76`）：

  ```text
  wcf.pending（解读中） → 有结果则无原因 → 整组规则命中则 wcf.outOfScope → firstFieldReason(state, t, "wcf")（wcf.fixField / wcf.missingField）
  ```

  `wcf.pending`、`wcf.outOfScope`、`wcf.fixField`、`wcf.missingField`、`wcf.stale`、`wcf.issue.required`、`wcf.issue.invalid`、`wcf.issue.range` 的中英文逐字照 MA-41 的 `msa.*` 同名键（`managerial-statement-analysis-labels.ts:34`–`:41`，`-labels-en.ts:30`–`:37`）。
- **换公司重置**：共享 `useResetOnCompanyChange`（`ManagerialStatementAnalysis.tsx:13`、`:102`）；自有延迟加载往返用例 `packages/web/test/working-capital-financing-loading.test.tsx`（照 `managerial-statement-analysis-loading.test.tsx`）。
- **让回答过时的入口**：6 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-42`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 6 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：LA 由 `5000000` 改为 `5000000.00` 或 `05000000` → 不过时；EQ 由 `4000000` 改为 `4,000,000` → 过时（`invalid`）；LD 由 `2500000` 改为 `-2500000` → 过时（`invalid`）。
  - **合法修改**：EQ 改为 3,000,000（b）→ `strategy` 变为 `aggressive`；VCA 改为 500,000（c）→ `peakBorrowing` 变为 `none`；LA 改为 7,500,000.01（x1）→ 整组规则，✦ 原因 `wcf.outOfScope`。
  - **第 i 行**：有回答且面板打开时清空 EQ：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“股东权益”。
- **Tab 顺序**：LA、SCA、VCA、EQ、LD、OCL、“载入教学样例 MA-42”、✦，由组件测试断言。
- **输入方式**：6 个都为 `inputMode="decimal"`（MA-41 写法 `packages/web/src/managerial-statement-analysis/managerial-statement-analysis-inputs.tsx:45`），由组件测试逐字段断言。
- **规则 28 布局**：照 MA-41；两张表按 w、w2 验证（见“宽度”的停下条件）。
- **红绿主题**：本页没有负数；不用颜色区分论断取值；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **导航**：`packages/web/src/app/navigation.ts` “预算与规划”子组（`shell.nav.budgeting`，`:146`）在 `"/management/short-term-financing"`（`:157`）之后、`"/management/financial-leverage"`（`:158`）之前加 `{ to: "/management/working-capital-financing" }`：紧跟同章的短期筹资决策（MA-37 也紧跟 MA-26 放置，`design/tasks/FAMA-81-short-term-financing.md:192`；同子组还有 MA-25 `:155`、MA-26 `:156`）。侧栏名 `shell.workingCapitalFinancing`：“营运资本筹资策略” / “Working capital financing”（`packages/web/src/ui/labels.ts` 中文 `:117`、英文 `:285` 的 `shell.shortTermFinancing` 之后）。S84 ① 的导航在 FA 侧，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/short-term-financing"`（`:158`，付款时间轴）之后、`"/management/financial-leverage"`（`:159`，杠杆与支点）之前加 `"/management/working-capital-financing"`，路径（“分层资金”：底下一条基线，其上两层方块代表长期资产与稳定性流动资产，顶上一条波浪代表随季节起伏的波动性流动资产）：

  ```text
  M3 20h18M5 20v-6h14v6M5 14v-3h14v3M5 11c2.5-3 4.5 2 7 0s4.5-3 7 0
  ```

  65 字符。已核对 `icons.tsx` 现有图标（`fb1ceef`）中没有这条路径的任何一段（`M5 20v-6h14v6`、`M5 11c2.5-3` 都 0 处）；相邻的短期筹资是时间轴，财务杠杆是斜杆与三角，形状不同。`design/tasks/UI-23-evidence/nav-icons.json` 在 short-term-financing 项（`:364`）之后、financial-leverage 项（`:368`）之前同步加该键（`meaning`：“分层资金 = 长期资金托住长期资产与稳定性流动资产，波动部分在上起伏”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:170`，序号 121）之后追加一行并注明“FAMA-91 追加”，计数行（`:172`）同步改写（与 ① 都合并时按实际行号与计数）。复算脚本不校验图标路径；PR 用 `node -e` 或 Python 实算长度写入正文。**若实现者或 QA 认为它在 16 px 下与其他方块类图标不易区分，停下报 PO 换图，不自行改。**

### D1253 自查（两项都适用）

- **往返**：照 FAMA-89“D1253 自查”的冷路径与已加载路径；清空的字段改为 EQ。
- **窄屏**：390 px，中、英各一次，用 w、w2（金额 16 字符）、样例与 n4（VCA = `1.234`）。量测项照 FAMA-89：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Spontaneous current liabilities”、“Temporary current assets (peak)”，最长行名 “Spontaneous current liabilities”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、**样例下两张表都不出现横向滚动，w、w2 下表格只在 `.scroll-hint` 容器内横向滚动**（D1344）、`document.documentElement.scrollWidth ≤ 390`；n4 量阻断原因“先修正“波动性流动资产（高峰）”。”在 ✦ `title` 与页面说明中一致；x1 量整组规则说明与 ✦ 原因“不在本页范围，先修改输入”一致；两句论断与舍入脚注不横向溢出。PR 附量测值。

### 端到端场景

- **教学样例 E2E**：（验收 #9）新慢测 `packages/infra/test/http/textbook-sample-ma42-gui.slow.test.ts`（照 `textbook-sample-ma41-gui.slow.test.ts`），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司后进公司页，样例目录 MA 节“营运资本管理”组的 MA-42 行（MA-37 之后）“打开”；落在 `#/management/working-capital-financing`，6 个字段已填好，地址里已没有 `sample`（断言写法照 MA-41）。
  2. 来源表 4 行与样例逐值相符（合计 7,500,000.00）；对照表 7 行 × 2 列逐值相符（含“减：长期资金来源”7,500,000.00 / 7,500,000.00、临时性负债 0.00 / 2,500,000.00、闲置资金 500,000.00 / 0.00、易变现率 1.25 / 0.50）；`conservative` 与 `some` 的本语言句子；舍入脚注可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **7,500,000.00、1.25、0.50、500,000.00、2,500,000.00**，含方法句与两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：EQ 改为 `3000000`（b）：低谷临时性负债 500,000.00、易变现率 0.75 / 0.30，论断变为 `aggressive` 的本语言句子；再开 ✦，回答引用 **0.75** 与 **3,500,000.00**。EQ 改回 `4000000` 后 VCA 改为 `500000`（c）：高峰临时性负债 0.00、易变现率 1.00，论断变为 `none`；再开 ✦，回答含 `none` 句原文。
  5. **整组规则阻断**：再载入样例后 LA 改为 `7500000.01`（x1）：两张表消失，显示“长期资金来源小于长期资产，易变现率为负，超出本页范围，先修改输入”；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **点名字段**：LA 改回 `5000000` 后清空 EQ：原因变为“还缺“股东权益”……”；EQ 补回后 VCA 改为 `1.234`（n4）：原因变为“先修正“波动性流动资产（高峰）”。”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts`）与 `expectNoOverflow`。
- **GUI 走查慢测**：新增 `infra/test/support/textbook-walkthrough-ma42.ts`（照 `textbook-walkthrough-ma41.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa41` 导出（`:77`）之后导出 `walkMa42`；按 D1134 新建用例 **`walkthrough-ma-13`**，标题 “MA-42”。步骤（只用键盘）：打开 MA-42 → 核对对照表的易变现率与临时性负债 → ✦ 回答 → EQ 3000000（b）→ 再载入样例并改 VCA 500000（c）→ 再载入样例并改 LA 7500000.01（x1）→ 再载入样例并清空 EQ。390 px 矩阵：w 中文 / 绿、w2 英文 / 红、样例与 n4 中英各一次；样例断言两张表不横向滚动，w、w2 只断言表格在 `.scroll-hint` 容器内可滚动且页面不溢出（D1344）。金额比较按 D1228 调用 `money()`。
  - **放在哪个文件**：（依赖 ③）`fb1ceef` 上 MA 走查 `packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts` 已 269 行，末个用例 `walkthrough-ma-12`（`:255`–`:257`），文件头 FAMA-85/87/89 说明在 `:23`–`:25`。S84 ③ 的 Backlog 43 把它按用例分组拆成两个文件（`design/tasks/S84.md:38`），**须先于本项加走查用例的提交合并**（`design/tasks/S84.md:58`）。本项开工后先写页面与计算；加走查用例这一步等 43 合并后 rebase 再做，**加到拆分后行数较少的那个文件**末尾，并在该文件头的说明末尾加一行 `// FAMA-91 (D1341): MA-42, …walkthrough-ma-13 …`。
  - **备选**：43 若阻塞，由 TL 决定本项是否先追加在原文件（`design/tasks/S84.md:58`）；未得 TL 决定前不往原文件加用例，PR 在“AC / DoD”中把验收 #12 标为“待 43”。
- **HTTP 端到端**：（`infra/test/http/ai-interpret-ma-s84-working-capital-financing.test.ts`，照 `ai-interpret-ma-s83-managerial-statement-analysis.test.ts`）样例、a–e、z′、z″、r、g′、o、x2′、w、w2 得到完整回答且只含对应取值的说法；x1、x2、x1+x2 → 200 与 `invalid`、规则码与“对照用例”一致，模型调用 0 次；n1–n8 → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma42-working-capital-financing.test.ts`，照 `ma41-managerial-statement-analysis.test.ts`：样例（两张表全部 18 个值：来源 4、对照 14）、a–e、z′、z″、r、g′、o、x2′ 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `fb1ceef` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0；head 上只出现本项文件与登记点追加行 |
| P1′ | 见“现状缺口”P1′ 的命令 | 没有已有的筹资策略文案 | 0；PR 在 head 上重跑，只出现本项文件 |
| P3 | `git grep -n -I -e "toHaveLength(84)" -e "样例共 84" -e "84 行" -e "目录 84" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P3′ | `git grep -n -I -e "toHaveLength(108)" <rev> -- packages/infra/test` | 范围数 +1 的硬编码断言 | 含 `ai-interpret-ma-s81-convertible-bond.test.ts:112`（见“冲突域”）；PR 逐条回应 |
| P4 | `git grep -n -I -e "short-term-financing" -e "financial-leverage" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-41" -e "MA-37" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "function gcd" <rev> -- packages/core/src/contracts/working-capital-financing* packages/web/src/working-capital-financing` | 本页不新增本地 `gcd` | head 上 0 行 |

- **计数**：（在实际 base 上重跑；只有本项合并时 +1，①② 都合并后以实际值为准；`design/tasks/S84.md:43`）

  | 计数 | `fb1ceef` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 84（MA 41） | 85（MA 42） | **86** | `demo-textbook.test.ts:201` |
  | MA 分组数 | 21 | **21**（加入已有组） | 21 | `demo-textbook.test.ts:281` `["MA", 41, 21]` → `["MA", 42, 21]` |
  | ✦ 范围 | 108 | 109 | **110** | P2 命令；另见 `ai-interpret-ma-s81-convertible-bond.test.ts:112` |
  | 导航 | 104 | 105 | **106** | P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-42"` 加在 `"MA-41"`（`:265`）之后、`"FA-37"`（`:266`）之前；① 的 `"FA-44"` 排在 MA-41 与 MA-42 之间（`design/tasks/S84.md:56`“… FA-43 MA-41 FA-44 MA-42 FA-37”）。契约顺序串（`demo-textbook.test.ts:75`）末尾为 “… FA-43 MA-41 FA-44 MA-42 FA-37”（① 未合并时为 “… FA-43 MA-41 MA-42 FA-37”）。
  - `references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] }`（与 MA-26、MA-37 相同，`packages/core/src/textbook/ma26-optimal-cash-balance.ts:42`、`ma37-short-term-financing.ts:64`）。按章名归组，所以 MA-42 **加入已有组“营运资本管理”**，排在 MA-37 之后：分组表 `demo-textbook.test.ts:259` 改为 `["MA", "营运资本管理", ["MA-20", "MA-25", "MA-26", "MA-37", "MA-42"]]`；分节计数改为 `["MA", 42, 21]`。组名与位置**以 `textbookSampleGroups` 实际输出为准，不符时停下报 PO**。
  - 路由表在 MA-41 行（`demo-textbook.test.ts:185`）之后加 `["MA-42", "/management/working-capital-financing"]`；来源表在 MA-41 行（`:513`）之后加 `["MA-42", "/management/working-capital-financing", "/management/working", "FAMA-91"]`（第三列照相邻行写法，如 MA-37 行 `:505`，以实际 base 为准）；① 的 FA-44 行按目录顺序排在两者之间。
  - 路由联合 `catalogue.ts` 在 `"/management/short-term-financing"`（`:103`–`:104`）之后、financial-leverage（`:105`–`:106`）之前加 `"/management/working-capital-financing"`，注释 `// FAMA-91 (D1341): MA-42 joins MA-37's group; after MA-37's page.`（照 `:103`）；`contracts/demo-textbook.ts` 在 short-term-financing（`:116`–`:117`）之后、financial-leverage（`:118`）之前同样追加（注释同上）。**`catalogue-ma.ts` 只本项改**（`design/tasks/S84.md:56`）：figures 导入在 ma41（`:36`）之后，样例导入在 ma41（`:88`）之后，条目在 MA-41 条目（`:293`–`:298`）之后、数组结尾（`:299`）之前；`textbook/index.ts`：在 MA-41 块（`:590`–`:608`）之后。
  - `routes.ts`（`:88` short-term-financing 之后、`:89` financial-leverage 之前）、`lazy-pages.ts`（MA-41 `:198`–`:200` 之后，写法照 MA-37 `:191`–`:193`）、`packages/web/test/App.test.tsx`（导航序列 `:551` shortTermFinancing 之后、`:552` financialLeverage 之前）、`packages/web/test/app-route-table-baseline.ts`（路由块在 short-term-financing 块 `:404`–`:411` 之后、`:412` 之前，注释 `// FAMA-91 (D1341): appended after short-term-financing.`；导航块在 shortTermFinancing 块 `:979`–`:985` 之后、`:986` 之前）；以实际 base 为准。
  - 菜单搜索别名 `packages/web/src/app/nav-aliases.ts` 不加。
- **登记点**：（MA-41 所在行，本项追加在其后；① 已合并时在 ① 之后）`packages/core/src/contracts/ai-interpret-request.ts:86`、`:239`、`:405`–`:406`；`packages/core/src/application/ai-interpret-scopes/registry.ts:137`、`:363`；`request-scope.ts:154`；`calculator-instructions.ts:69`、`:149`；`contexts.ts:119`；`ai-interpret-scopes/index.ts:119`、`:266`；`packages/core/src/application/index.ts:167`；`packages/infra/src/demo-ai-interpret.ts:98`、`:242`–`:243`；`packages/infra/test/support/demo-answer-cases.ts:76`、`:166`；`packages/web/src/ai-interpret/interpret-labels-calculators.ts:74`、`:158`、`:241`。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateWorkingCapitalFinancing(" -e "workingCapitalFinancingClaims(" <head> -- packages/web/src packages/core/src/contracts/working-capital-financing*` 及输出。预期：页面的结果所有者只调用一次计算函数；`workingCapitalFinancingClaims(` 在 `packages/web/src` 中为 0 处；两个时点的值只在计算函数中算一次，页面与演示回答只读结果。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “营运资本筹资策略”页（短期筹资决策之后、财务杠杆与无差别点之前），结果区标题“计算结果”旁一个 ✦“解读营运资本筹资策略”。6 个字段都有效且不触发整组规则时可按；按下后面板先念页面上实际填的 6 个值，再给方法句（样例“长期资金来源 7,500,000.00；低谷易变现率 1.25，高峰易变现率 0.50。”）与两个论断（“低谷易变现率 1.25 大于 1：……属于保守型筹资策略。高峰时经营性资产超出长期资金的 2,500,000.00 靠临时性负债支持。”）；教学开关开时追加 3 句原理。公司页样例目录的 MA-42 行可直达本页（`?sample=MA-42`）。
2. **阻断时可聚焦、可读原因**：整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示是哪条规则；字段为空或有误时点名**第一个出问题的字段**（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `working-capital-financing-claim-text.ts` 的同一组句子（规则 31），判定只在 `working-capital-financing-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与 2 条整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、两个字段组标题、6 个字段标签、两张表的列头与行标签、两句论断、舍入脚注、整组规则说明、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`）；两张表在样例中英文上**不出现横向滚动**，在 w、w2 中英文上只在 `.scroll-hint` 容器内横向滚动（D1344）。
2. **在视口内**：1440 × 900 下，面板标题、✦、对照表易变现率一行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 b、c 与 x1 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/working-capital-financing` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,109 ≤ 1200（余量 91）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 6 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **结果表行名逐字一致**（S81 回顾）：两张表的中英行名、列头与本书“样例 MA-42”“入口、状态与键盘”两节逐字一致，扣减行写“减：长期资金来源” / “Less: long-term sources”；组件测试逐行断言中英行名。
7. **文案出处**：PR 正文列出本页每个中英标签所在的 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`wcf.*` 与 `shell.workingCapitalFinancing`），评审逐条对照本书；写死的计数（样例数、目录行数、范围数）按 P3、P3′ 逐条回应，不留旧值。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma42.ts`）；计算、论断、句子、字段、schema 分文件。**测试文件也 ≤ 250 行**（S82 行动项），**超过 200 行即在 PR 中标出**。按 MA-41 的实测，以下文件预计接近或超过 200 行，开工即按职责拆分，不要写到 250 再拆：HTTP 测试（MA-41 的 `ai-interpret-ma-s83-managerial-statement-analysis.test.ts` 243 行）、计算契约测试（`managerial-statement-analysis.test.ts` 247 行）、页面主测试（`managerial-statement-analysis.test.tsx` 236 行）、字段组件测试（215 行）、竞态测试（210 行）、教学样例 E2E（`textbook-sample-ma41-gui.slow.test.ts` 191 行）。本页字段少 4 个、表少 1 张，预计都低于 MA-41，但以实测为准。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化复用 `roundedUnits` 与 `fixed`，百分之一解析导入 `hundredths`；✦ 原因与深链只用 `management/calculator-page.ts`；`thisMonth` 与 `closedPanel` 只导入；低谷与高峰走同一个函数，不写两遍；不新增 `gcd` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" -e "export function thisMonth(" -e "export const closedPanel" -e "function gcd" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" -e "function thisMonth" <head> -- packages/web/src/working-capital-financing` 为 0 行 |
| 共享常量 | 若须新增被多个路由导入的共享常量或小模块，加入 `copyPerImporter`（`packages/web/vite.config.ts:14`，CHUNK-01，D974），并先在 bundle 报告确认 | PR 附 bundle 报告 |
| 命名 | 函数与常量前缀 `workingCapitalFinancing`（如 `calculateWorkingCapitalFinancing`、`workingCapitalFinancingClaims`），类型前缀 `WorkingCapitalFinancing`，文件与目录 `working-capital-financing*`，✦ 范围 `workingCapitalFinancing`；页面文案键前缀 `wcf.`，导航键 `shell.workingCapitalFinancing`；字段键用上表英文业务名，不用 `LA`、`SCA` 缩写 | 组件测试断言 `wcf.*` 中英键集合相同；PR 附 P1 第一条命令在 head 上的输出 |
| 常量 | 常量只定义一次，calc 与 claims 共用时从一处导出（如字段顺序、规则 2 的倍数 100、时点顺序） | 评审在 `core/src/contracts/working-capital-financing*.ts` 中检索同名 `const`，不得在两个文件中都有定义 |
| 精确比较 | 论断与整组规则只用 bigint；不比较显示文本、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.pow|Number\(" <head> -- packages/core/src/contracts/working-capital-financing*` 为 0 行；a、z′、z″、e、x1、x2、x2′ 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/working-capital-financing/`；契约 `core/src/contracts/working-capital-financing*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/working-capital-financing.ts` 与 `ai-interpret-scopes/working-capital-financing.ts`；演示 `infra/src/demo-ai-working-capital-financing.ts`；标签 `web/src/ai-interpret/interpret-labels-working-capital-financing.ts`；样例 `core/src/textbook/ma42-working-capital-financing.ts`、`ma42-working-capital-financing-contrasts.ts`、`working-capital-financing-types.ts`、`figures-ma42.ts`；D990 用例文件 `infra/test/support/demo-answer-cases-working-capital-financing.ts`、E2E `textbook-sample-ma42-gui.slow.test.ts`、走查支持文件 `textbook-walkthrough-ma42.ts`、HTTP `ai-interpret-ma-s84-working-capital-financing.test.ts`、场景 `ma42-working-capital-financing.test.ts` 与页面测试 `packages/web/test/working-capital-financing*.test.tsx`。
- **教材共享面、共用文件**：（都只追加，S84 的共享列表，`design/tasks/S84.md:56`）见“目录位置与分组”“登记点”与“导航”“菜单图标”各条；`packages/web/src/ui/labels.ts`；`packages/web/src/app/icons.tsx`；`design/tasks/UI-23-evidence/nav-icons.json` 与 UI-23 计数行；contracts 子路径三处、`demo-answer-cases.ts`、`textbook-walkthrough-samples.ts` 与 MA 走查慢测、`scripts/test-shard-weights.json` 末尾（`fb1ceef` 上最后一键 `:1367` 之后、`:1368` 的 `}` 之前；D821：新键追加在末尾，不改已有键）。
  - **范围数硬编码**：`packages/infra/test/http/ai-interpret-ma-s81-convertible-bond.test.ts:112` 断言 `expect(kinds).toHaveLength(108)`。①② 各在 rebase 时把它改为实际值（只有本项合并时 109，①② 都合并后 110）；同一用例的标题 `:110`（“convertibleBond is the 104th interpret scope, right after definedBenefitPlan”）与下标 `:113`–`:114` 不受追加影响，不改。
  - **demo-answer 搜索清单**：① 只在 `slow3` 末尾追加，本项只在 `slow2` 末尾追加（D1342，`design/tasks/S84.md:57`），两块不相交。不改 `slower`、`slowest` 与各搜索测试文件。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-88 计数行（`:112`）之后加“FAMA-91 / MA-42 起样例共 N 个”，在 FA-43 目录行数说明（`:133`）之后加“MA-42 起公司页有 N 行样例目录”一行（MA-42 行在“营运资本管理”组 MA-37 之后；N 为合并时实际值），表格在 FA-43 行（`:223`）之后加 MA-42 行；`docs/user/ui-guide.md` 在 `:245` 之后加一行；`docs/user/ai.md` 在 `:122` 之后加一行；`docs/user/management-accounting.md` 在 `## 短期筹资决策` 节（`:233`–`:242`）之后、`## 财务杠杆与每股收益无差别点`（`:244`）之前加 `## 营运资本筹资策略 \`#/management/working-capital-financing\``，写入口、输入、2 条整组规则、教学样例与对照（a、b、c、z′、x1），并写一句与 MA-37（短期信用的成本）、MA-25、MA-26 的区别。**逐行检查句末不被截断**（S76+S77 回顾行动项）。
- **rebase 自查清单**：（S83 行动项 1，`design/tasks/S84.md:71`）本项会写序号或“right after”的测试标题与注释如下；后合并者 rebase 时逐条核对，PR 正文写“rebase 自查”一行并列出改了哪些：
  - 新测试 `packages/core/test/application/working-capital-financing-interpret.test.ts`（照 `managerial-statement-analysis-interpret.test.ts`）：文件头注释照 `:4` 写 “registry right after `managerialStatementAnalysis`”，用例标题照 `:191` 写 “…right after managerialStatementAnalysis”，断言照 `:196`–`:197` 写 `kinds.indexOf("workingCapitalFinancing")` = `kinds.indexOf("managerialStatementAnalysis") + 1`。**① 先合并时三处都改为 `variableConsideration`**；本项先合并时由 ① 改它自己的同类断言，本项不动。
  - `packages/infra/test/http/ai-interpret-ma-s81-convertible-bond.test.ts:112`：范围数改为实际值（见上）。
  - `packages/infra/test/http/demo-textbook.test.ts:201`（样例数）、`:75`（顺序串）、`:259`（分组）、`:281`（分节计数）、`:185`、`:513`（路由与来源表）：按实际值与目录顺序。
  - `catalogue.ts`、`demo-textbook.ts` 的 FAMA-91 注释写“after MA-37's page”，不写序号；MA 走查文件头说明与用例名 `walkthrough-ma-13` 以 43 拆分后的实际末号为准（若 43 改了编号，随之改）。
  - 新 HTTP 测试若断言 “the Nth interpret scope”，N 取合并时实际值；**建议不写序号**，只断言紧邻关系。
- 与 S84 ①（FAMA-90，FA-44，位 B）并行：允许（`design/tasks/S84.md:56`“① ∥ ②”）。两项导航不在同一子组，图标插入点不同，走查文件不同（① 改 FA 走查，本项改 MA 走查），`catalogue-fa.ts` 只 ① 改、`catalogue-ma.ts` 只本项改，都不加迁移。共用文件只有追加冲突（列表见上）。**后合并者 rebase**：保持“登记顺序”与目录顺序 “… FA-43 MA-41 FA-44 MA-42 FA-37”，并把样例、范围、导航与用户文档中的 N 改为实际值（①② 都合并后 86 / 110 / 106）。
- **与 S84 ③**：（位 A）Backlog 43 拆分 MA 走查慢测（**③ 独占该文件到 43 合并**，`design/tasks/S84.md:38`），本项的走查用例在其后加入（见“端到端场景”）；Backlog 44 只动 MA-41、FA-43 页面目录与 `job-costing-calc.ts`、`project-sensitivity-exact.ts`，与本项文件不相交；本项只导入 `managerial-statement-analysis` 的写法，不导入其模块。`scripts/test-shard-weights.json` 各自追加在末尾，后合并者 rebase。
- **不改**：MA-20、MA-25、MA-26、MA-37、MA-41 页面与契约；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；`ui/this-month.ts`、`ai-interpret/closed-panel.ts`；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例两张表 18 个值与 a–e、z′、z″、r、g′、o、x2′、w、w2 的结果与论断逐值相符；随机性质测试（固定种子）断言 B − I = T − S、B 与 I 至少一个为 0、r₁ ≤ r₀ 都精确成立，宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n8 照上表；先 trim 再查长度；`-1`、`1e3` 为 `invalid`；上下界合法、越界 `out_of_range`；LA、VCA、EQ、LD、OCL 可为 0，SCA 下限 0.01；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：2 条规则顺序 long_term_assets_not_covered → ratio_over_hundred（x1、x2、x2′、x1+x2）；唯一判定在 `working-capital-financing-claims.ts`，用精确值；5 个组合各有固定见证；a / z′ / z″、c / e 边界判定正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单、方法句、事实句、教学段与舍入脚注中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 109 项（①② 都合并后 110），`ai-interpret-ma-s81-convertible-bond.test.ts:112` 同步；严格 6 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 4 键（`longTermSources`，`trough`、`peak` 各 5 键，`claims` 2 键）；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 5 个组合；结构上界精确断言（中 330 / 中 + 原理 481 / 英 696 / 英 + 原理 1,109）；合法实测最大长度在 PR 分列；范围加入 `slow2`（D1342；加入前按有效 CI 计时未超 12 s），PR 写出 `demo-ai-answer-search-slow-2.test.ts` 加入前后的 CI 耗时 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；6 个 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 整组规则 → 点名第一个字段，无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 7,500,000.00、1.25、0.50、500,000.00、2,500,000.00，含方法句与两句 Claim 原文；步骤 4 改变输入后论断与回答随之变化（引用 0.75、3,500,000.00；c 的 `none` 句）；步骤 5 整组规则阻断、步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、MA-42 在 MA 节“营运资本管理”组 MA-37 之后、分节计数 `["MA", 42, 21]`、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P3–P6 逐条回应；rebase 自查清单逐条核对 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在短期筹资决策之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-13` 在 Backlog 43 拆分后较短的文件中，步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134）；43 阻塞时按 TL 决定 | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文，含两张表在样例中英文下无横向滚动、在 w、w2 中英文下只在 `.scroll-hint` 容器内滚动（D1344） | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；MA-37、MA-41 路由都 ±0 | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、e、z′、z″、r、x1、x2′、w、n4，确认“稳定性流动资产”“波动性流动资产”“易变现率”“临时性负债”与配合型、保守型、激进型的说法与教材一致，类型按低谷判定，经营性流动负债计入长期资金；z′ / z″“显示 1.00 仍按精确值判型”读者能从口径第 6 条与脚注理解；与 MA-37 不混淆；两张表的行名与本书样例表逐字一致；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条** | 慢测、组件测试、PR 截图与正文 |
| 17 | **代码可读性**：FAMA-71 表 + 本书五条补充；测试文件 ≤ 250 行，> 200 行的在 PR 标出 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”一节；“rebase 自查”一行 | PR 正文 |

## 性能·预算

- **性能**：纯计算；约 10 次 bigint 加减与 2 次除法；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：按 D1324，每个页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变；S84 同此（`design/tasks/S84.md:28`）。其余各项以 MA-41 实测为基础（#1221 PR 正文的 bundle 取证：首屏 +135 / 原始 +513；route `src/managerial-statement-analysis/ManagerialStatementAnalysis.tsx` +47,124、chunk +8,862、CSS +534、interpret-panel +276（D1338）、Companies +14）：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | D1324。导航一项 + 路由登记 + 标签键 + 图标路径（65 字符，MA-41 为 82 字符）；**预测约 +125** |
  | 首屏原始 | ≤ +600 B | D1324，`--first-screen-raw +600`；**预测约 +480** |
  | 新路由 `WorkingCapitalFinancing.tsx`（route） | ≤ +46,000 B | MA-41 +47,124；本页字段少 4 个、表少 1 张；预测 +40,000 至 +45,000 |
  | 新路由 chunk | ≤ +8,600 B | MA-41 +8,862；本页文案较少 |
  | 页面 CSS `assets/WorkingCapitalFinancing.css` | ≤ +540 B | 同 MA-41 预算 |
  | 公司页 `Companies.tsx`（route、chunk 各一） | ≤ +16 B | 目录一行；MA-41 实测 +14 |
  | 面板 `interpret-panel.tsx`（route、chunk 各一） | ≤ +300 B | 标签登记一行与本范围 ✦ 披露原文；先例 MA-41 实测 +276（D1338）。**超出即停下报 TL**，由 TL 裁定 |
  | MA-37、MA-41 路由 | **±0** | 本页不导入它们的模块 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的 route 与 chunk 一律 ±0（`scripts/measure/README.md:73`） |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/working-capital-financing/WorkingCapitalFinancing.tsx=+46000 --chunk src/working-capital-financing/WorkingCapitalFinancing.tsx=+8600 --chunk assets/WorkingCapitalFinancing.css=+540 --route src/companies/Companies.tsx=+16 --chunk src/companies/Companies.tsx=+16 --route src/ai-interpret/interpret-panel.tsx=+300 --chunk src/ai-interpret/interpret-panel.tsx=+300
  ```

  键以读键 run 报告为准；额度不变。先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。①② 并行时各自对自己的 base 取证，后合并者 rebase 后重跑。本 Sprint 首屏合计 ≤ +400 B（`design/tasks/S84.md:30`）。
- **风险与停下条件**：本页导入的 `exact-decimal.ts`（`:1`–`:2` 说明它单独成文件，就是为了不把 MA-6 其余代码拉进别的路由）与 `job-costing-field-rule.ts` 已被多个路由导入，预测不产生新的共享 chunk。**实测超过任一项、MA-37 / MA-41 路由非零、或出现任何未列出的新 chunk，即停下报 PO**（interpret-panel 一项报 TL），报告实测值，由 PO / TL 按实测改预算（同 D1324、D1334、D1338 的做法）；**不缩短用户可见文字、不压缩图标路径、不删图标**来凑预算（S82 行动项）。
- **基线命令**：（本地，开工与提交前；Demo 窗口内只跑非 Vitest 项）`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（金额为分的整数）独立复算，只用标准库：

- 脚本与输出：[`FAMA-91-evidence/recompute-fama91.py`](FAMA-91-evidence/recompute-fama91.py) 与 `recompute-fama91.out.txt`，**与本书同一 PR 入库**（`design/tasks/S84.md:72`）。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-91-evidence/` 下运行 `python recompute-fama91.py > recompute-fama91.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(91)`；末行 `ALL MATCH`。
- 输出覆盖：样例两张表；5 个组合见证 a–d 与样例的结果与论断，**逐值断言 S、T、B、I、r 与两个论断**（S83 行动项 2，`design/tasks/S84.md:86`）；`aggressive` × `none` 不可达的说明；边界 e、z′、z″、r、g′、o；整组规则 x1、x2、x2′、x1+x2；字段错误 n1–n8 与合法边界；宽度上界与见证 w、w2；随机段 4,000 组的 5 个组合与 2 条规则计数、宽度越界 0 组；D990 结构上界、`NEVER` 清单检查与样例、a、b、c 的回答长度及全文。显示值、计数、上界都由 `check()` 锁定，漂移即 `MISMATCH`。图标路径不在脚本内。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 按月或按季的资产序列与资金需求曲线；多个营业高峰；
- 推荐或比较哪种筹资策略更好（风险与收益的取舍）；
- 筹资成本、放弃现金折扣的成本与短期借款实际利率（MA-37 已有）；
- 现金预算、信用政策、最佳现金持有量与存货（MA-25、MA-26、MA-20 已有）；
- 易变现率为负（长期资金不足以支持长期资产）；
- MA-20、MA-25、MA-26、MA-37、MA-41 页面与契约（都不改）；
- 读账取数；生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1341 | FAMA-91 MA-42 营运资本筹资策略：易变现率与配合型、保守型、激进型（S84 ②）（TL 分配编号；题目由 PO 在 S84 定下，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：由长期资产、稳定性流动资产、波动性流动资产（高峰）与股东权益、长期债务、经营性流动负债，计算长期资金来源 S 与营业低谷、高峰两个时点的经营性流动资产、资产合计、临时性负债 = max(0, 资产合计 − S)、闲置资金 = max(0, S − 资产合计) 与易变现率 = (S − 长期资产) ÷ 经营性流动资产；经营性流动负债计入长期资金；路由 `/management/working-capital-financing`，文案键前缀 `wcf.`，导航在“预算与规划”子组短期筹资决策之后，侧栏名“营运资本筹资策略”，图标“分层资金”（65 字符，D1292 ③）；样例 MA-42（LA 5,000,000、SCA 2,000,000、VCA 3,000,000、EQ 4,000,000、LD 2,500,000、OCL 1,000,000；S 7,500,000.00，易变现率 1.25 / 0.50，`conservative` / `some`，每个显示值精确），加入 MA 节已有组“营运资本管理”（MA-37 之后），MA 组数仍为 21；只有本项合并时样例 85、范围 109、导航 105，与 S84 ① 都合并后 86 / 110 / 106；不加迁移；<br>② **字段**：6 个，均必填，都是不带符号的两位小数，0.00 / 0.01–999,999,999.99（只有稳定性流动资产下限 0.01）；<br>③ **计算**：金额以分的 bigint 计算，易变现率由精确值只舍入一次（半分远离零）；舍入脚注 `wcf.rounding` 始终显示；不新增 `gcd`；英文术语 “long-term funding ratio”；<br>④ **整组规则**：long_term_assets_not_covered（S < 长期资产）→ ratio_over_hundred（低谷易变现率 > 100），命中即 200 与 `invalid`，模型调用 0 次；✦ 原因 `wcf.outOfScope`；<br>⑤ **论断**：`strategy`（低谷精确易变现率 = 1 `matching`、> 1 `conservative`、< 1 `aggressive`）与 `peakBorrowing`（高峰临时性负债 > 0 `some`、= 0 `none`），5 个可达组合各有见证，`aggressive` × `none` 不可达；本页不推荐策略；<br>⑥ **登记顺序** `managerialStatementAnalysis` → S84 ①（`variableConsideration`）→ `workingCapitalFinancing`；目录顺序 “… FA-43 MA-41 FA-44 MA-42 FA-37”；`catalogue-ma.ts` 只本项改；后合并者 rebase、改写计数并按 rebase 自查清单核对；demo-answer 搜索清单追加在 `slow2` 末尾（D1342 修订，原为 `slow1`；① 进 `slow3`；不进 `slower`、`slowest`；`slow-2` 加入前按 D1179 有效 CI 计时超 12 s 即停下报 TL/PO），PR 写出该文件加入前后的 CI 耗时；MA 走查用例 `walkthrough-ma-13` 在 Backlog 43 拆分合并后加到较短的文件，43 阻塞时由 TL 决定；<br>⑦ **✦ 阻断顺序** pending → 有结果无原因 → 整组规则 → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；`thisMonth` 与 `closedPanel` 只导入；结果区标题用 `wcf.results`，`id="wcf-results"`（D1313 ②）；来源表 2 列、对照表 3 列，英文短列头，390 px 下样例中英都不横向滚动，w、w2 只允许表格在 scroll-hint 容器内横向滚动、页面不溢出（D1344 修订）；结果表行名与样例表逐字一致，扣减行“减：长期资金来源”/“Less: long-term sources”（S81 回顾）；<br>⑧ **D990**：结构上界 中 330 / 中 + 原理 481 / 英 696 / 英 + 原理 1,109，余量 91；开头句同 MA-41；超过即停下报 PO，不缩短措辞；<br>⑨ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +46,000 B、chunk ≤ +8,600 B、`assets/WorkingCapitalFinancing.css` ≤ +540 B、Companies ≤ +16 B、interpret-panel ≤ +300 B（MA-41 先例 +276，D1338；超出报 TL），MA-37、MA-41 路由 ±0，其余 ±0；超出或出现新 chunk 即停下报 PO；<br>⑩ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中文 / 红、英文 / 绿各一；权重新键按 D821 追加在末尾；测试文件 ≤ 250 行，> 200 行在 PR 标出；PR 首行“任务书：design/tasks/FAMA-91-working-capital-financing.md @ <sha>”（规则 22），首次推送即带“## AC / DoD”；不做月度序列、策略推荐、筹资成本与过账；不改 MA-20、MA-25、MA-26、MA-37、MA-41 | 场景 | S84；TL 分配；本书；`FAMA-91-evidence/`；D1339；D1324；D1338；FAMA-89（D1337，MA-41）；FAMA-81（D1319，MA-37）；D1280 ①②③；D1298；D1292 ③；D1313；D990；D1179；D1253；D1134；D821；D974 |
