# FAMA-99 资本结构决策：资本成本比较法与企业价值比较法（MA-46）

- 来源：S88 槽位 ②，题目由 **D1363** 定（[S88](S88.md)，与本书同一 PR 入库）。设计决定 **D1365**（TL 分配编号；设计由 PO 决定，随本书 PR 评审）。样例号 MA-46；任务书号 FAMA-99。题目：CPA《财务成本管理》“资本结构”章的**最优资本结构**：在息税前利润永续不变、税后利润全部分配的条件下比较几个债务方案；**企业价值比较法**选企业价值（债务市场价值 + 股权价值）最高的方案，**资本成本比较法**选加权平均资本成本最低的方案，两法结论相同。
- **排期**：S88 槽位 ②，与 ①（FAMA-98，FA-48 合同中存在的重大融资成分，D1364）、③（Backlog 49，`design/tasks/BL-49-s87-nit-sweep.md`）**并行**。
- 基线：main `a4c10d45`（#1248 合并后，含 S87 的 FA-47、MA-45 与 Backlog 48）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核全部行号**；不符时停下报 PO。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest，别的会话持有本地窗口时不起任何 node 进程（规则 16）。
- PR 正文第一行写“任务书：`design/tasks/FAMA-99-capital-structure.md` @ `<main 上的提交>`”（规则 22）。**PR 首次推送时正文就带“## AC / DoD”与“rebase 自查”两节**，逐条列出验收 #1–#18，每条写证据或“待窗口”。
- 样例按钮统一措辞：“载入教学样例 MA-46” / “Load teaching sample MA-46”。
- **结构照 MA-45**（[FAMA-97](FAMA-97-unequal-life-projects.md)，#1248，合并于 `a4c10d45`；实现在 `packages/web/src/unequal-life-projects/`、`packages/core/src/contracts/unequal-life-projects-*.ts` 与 `packages/infra/src/demo-ai-unequal-life-projects.ts`）：不带符号的两位小数字段、整组规则（200 + `invalid`）、结果表、两个精确论断、舍入脚注。**凡本文没写的做法，一律照 FAMA-97 的对应小节与 MA-45 的实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与 MA 走查写法。
- **先例只说明做法，不代替批准**（S85 回顾行动项 2，`design/tasks/S85.md:103`）：FA-45 的 D1350、FA-46 的 D1359 都是 TL 对个案的批准；本项照做任何放宽（内边距、预算、措辞、上限）前都须先报 TL/PO，未经批准的放宽评审判阻塞。
- **页面骨架只用共享骨架**（Backlog 45，D1349）：`packages/web/src/management/calculator-results.tsx` 的 `CalculatorResults`（组件 `:91` 起）、`calculatorBlockedReason`（`:41` 起）与 `answeredKey`（`:57` 起）；✦ 为骨架内的 `InterpretButton`（`:115` 起）。用法照 MA-45 的 `packages/web/src/unequal-life-projects/UnequalLifeProjects.tsx`。样例深链用 `packages/web/src/management/calculator-page.ts:35` 的 `useSampleDeepLink`。本页目录中不得出现自写的 `blockedReason`、`answeredKey`；**不改** `calculator-results.tsx` 与 `calculator-page.ts`，接口不够用时停下报 PO。若实现中有名为 `XxxWorkspace` 的薄包装组件，PR 须说明它**只渲染 `CalculatorResults`**，不含状态与判断（Backlog 49-3，`design/tasks/S88.md:65`；#1248 评审 N1）。
- **股权资本成本在本页契约里保持精确，不导入 MA-23 的 `capmCost`**（`packages/core/src/contracts/cost-of-capital-calc.ts:45`–`:47`，它把 Rs 先舍入到 0.01%）：本页的 Ks 是股权价值的除数，先舍入会让企业价值偏离精确值。照 D1328 的先例（`design/tasks/FAMA-87-project-sensitivity.md:18`），本页在 `-calc.ts` 自带一行 Ks 公式，MA-23 的契约与页面都不改。
- **登记顺序**：`unequalLifeProjects`（S87 ②）是 `a4c10d45` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:507`–`:511`）。① 的 `significantFinancing` 追加在它之后，**本项 `capitalStructure` 排在 ① 之后**。本项先合并时，直接追加在 `unequalLifeProjects` 之后；① 后合并时由 ① rebase 插到 `unequalLifeProjects` 与本项之间。
- MA-46 加入 MA 节已有的“资本结构”组（MA-27 之后；`packages/infra/test/http/demo-textbook.test.ts:270`），**MA 组数不变，仍为 21**。

## PO 已定

以下 13 条由 PO 在本书中定下（D1365），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **永续、无增长**（教材企业价值比较法的设定）：息税前利润 EBIT 永续不变；税后利润全部分配；债务永续，市场价值等于账面价值；除 β 与税前债务资本成本已反映的部分外，不另计破产成本。
2. **输入**：息税前利润（金额）、所得税税率 T（%）、无风险报酬率 Rf（%）、市场平均报酬率 Rm（%）；**恰好 3 个**债务方案，各有债务市场价值 D（金额，可为 0）、税前债务资本成本 Kd（%）与股票 β（两位小数，> 0）。百分比与 β 的写法照 MA-23（`packages/core/src/contracts/cost-of-capital.ts:37`–`:39`）。
3. **每个方案**：Ks = Rf + β × (Rm − Rf)；股权价值 S = (EBIT − D × Kd) × (1 − T) ÷ Ks；企业价值 V = D + S；加权平均资本成本 WACC = Kd × (1 − T) × D ÷ V + Ks × S ÷ V。全部精确分数，显示时只舍入一次。本设定下 **WACC = EBIT × (1 − T) ÷ V 恒成立**，所以企业价值最高 ⇔ 加权平均资本成本最低（复算脚本对每个用例断言）。
4. **决策**：最优方案 = 企业价值精确值最高的方案；两个或三个方案并列最高时为 `tie`，点名并列的方案。论断 1 `best`（`plan1` / `plan2` / `plan3` / `tie`）；论断 2 `leverage`（见“论断清单”）。
5. **整组规则**（200 + `invalid`，模型调用 0 次），按序检查、报第一个：① `market_not_above_risk_free`：Rm ≤ Rf；② `interest_not_below_ebit`：任一方案 D × Kd ≥ EBIT（股权价值 ≤ 0）。不另加规则：β ≥ 0.01 且 Rm > Rf 已保证 Ks > 0、S > 0、V > 0。
6. **结果**：每个方案一张表（方案一 / 二 / 三），行为债务市场价值、股权资本成本、股权价值、企业价值、加权平均资本成本；表上方一行税后息税前利润。不显示列合计，所以舍入脚注**不用** `packages/web/src/sales-with-right-of-return/sales-with-right-of-return-labels.ts:56` 的“同一列相加…”句，改用本书“Claim 渲染清单”的脚注。百分数两位小数加 “%”（照 MA-23）。
7. **划清界线**（写入“不在范围”）：MA-27 每股收益无差别点（`design/tasks/FAMA-65-financial-leverage.md:598` 把“最优资本结构、企业价值比较法、资本成本比较法”列为不在范围，本项补上这一块）；MA-23 加权平均资本成本（`design/tasks/FAMA-56-cost-of-capital.md`）；MA-32 现金流量折现企业价值评估（`design/tasks/FAMA-73-enterprise-valuation.md`）；MM 理论与权衡理论、增长、破产成本建模、账面价值权重都不在本页。只计算，不过账，不加迁移。
8. **样例 MA-46** 由 PO 定下（下文“样例 MA-46”）：最优方案是中间的方案二（内部最优），`plan2` / `adds`；对照用例覆盖 best = 方案一、方案三、并列，两条整组规则，舍入见证与最宽用例。
9. **✦**：界面上的体现照 S88 “✦ AI 在界面上的体现”（`design/tasks/S88.md:26`–`:38`）；`result` 白名单只含固定键；D990 结构上界（中 / 中 + 原理 / 英 / 英 + 原理）与样例长度由复算脚本算出，英 + 原理 ≤ 1200。
10. **搜索文件**：照 FAMA-97 的规则，但**不加“已有某项”之类的附加条件**（#1248 评审 N6）；12 s 是报告线（D1356），不是硬门槛。
11. **P6** 用 `design/tasks/FAMA-97-unequal-life-projects.md:262` 的放宽正则；薄包装 `XxxWorkspace` 须在 PR 中说明只渲染 `CalculatorResults`（Backlog 49-3；#1248 N1）。
12. **可读性**：截图（中文 / 红、英文 / 绿）在最终 head 上拍；可读性是评审项；先例不代替批准（`design/tasks/S85.md:103`）。
13. **预算**：`--first-screen +200 --first-screen-raw +600`（D1324）。

## 来由

- **难点**：学生常错在三处：
  1. 以为债务越多越好（利息抵税）：样例方案三债务最多，企业价值 37,045,454.55 却低于方案二的 38,125,000.00，因为 β 升到 1.80，股权资本成本升到 13.20%；
  2. 两种方法各算各的，不知道结论必然相同：每个方案的加权平均资本成本都等于税后息税前利润 3,750,000.00 除以企业价值（方案二 9.84% = 3,750,000 ÷ 38,125,000）；
  3. 债务增加而 β 不变：对照 k 中方案一借 5,000,000 而 β 仍为 1.20，企业价值升到 37,986,111.11；论断只照所填数字判定，β 应随财务风险调高。
- **选题检索**（S81 行动项 5），`a4c10d45` 上实跑：
  - T1：`git grep -n -I -e 企业价值比较法 -e 资本成本比较法 -e 最优资本结构 -e "optimal capital structure" -e "capital structure decision" a4c10d45 -- packages/core/src packages/web/src design/tasks` 命中 **8 行**：任务书 5 行（`design/tasks/FAMA-56-cost-of-capital.md:125`、`design/tasks/FAMA-57-economic-value-added.md:192`、`design/tasks/FAMA-65-financial-leverage.md:268`、`:598`、`:607`，都把本题列为不在范围或后续题目）；代码 3 行（`packages/core/src/application/ai-interpret-scopes/cost-of-capital.ts:74`、`economic-value-added.ts:73`、`financial-leverage.ts:83`），都是其他范围 AI 指令里不谈最优资本结构的禁止句，本项不改。没有已有实现。开工时在实际 base 上重跑，结果写进 PR。
  - T2：`git grep -n -I -e '"csd\.' -e "csd-" -e "capital-structure" -e "capitalStructure" -e "CapitalStructure" a4c10d45 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-46" -e "ma46" -e "FAMA-99" -e "D1365" a4c10d45 -- packages scripts docs/user` 为 0 行。路由、✦ 范围名、文案键前缀 `csd.`（capital structure decision）与 id `csd-` 都未被占用。
- **与已有页面的区别**：都不改。
  - **MA-27 财务杠杆与每股收益无差别点**（`#/management/financial-leverage`，`design/tasks/FAMA-65-financial-leverage.md`）：按每股收益比较两种筹资方式；本页按企业价值与加权平均资本成本比较三个债务方案，答案不出现“每股收益”“无差别”。
  - **MA-23 加权平均资本成本**（`#/management/cost-of-capital`，FAMA-56）：给定一个资本结构算加权平均资本成本，Rs 先舍入（`cost-of-capital-calc.ts:45`–`:47`）；本页由息税前利润推出股权价值，权重是算出来的，Ks 不先舍入。
  - **MA-32 企业价值评估：现金流量折现**（FAMA-73）：按预测期现金流量折现估值；本页只用永续不变的息税前利润比较资本结构。

## 设计

### 口径（页面固定说明）

- 本页比较三个债务方案：用资本资产定价模型算股权资本成本，按永续不变的息税前利润算股权价值与企业价值，再算加权平均资本成本；企业价值最高、加权平均资本成本最低的方案最佳，两种方法结论相同。
- **教学简化**：固定说明逐条写出。
  1. 息税前利润每年相同、永续不变，税后利润全部作为股利分配；
  2. 债务永续，按市场价值计，市场价值等于账面价值，利息 = 债务 × 税前债务资本成本；
  3. 股权资本成本按资本资产定价模型：无风险报酬率 + β ×（市场平均报酬率 − 无风险报酬率）；各方案的 β 与税前债务资本成本由你填写，应已反映该方案的财务风险；
  4. 股权价值 =（息税前利润 − 利息）×（1 − 所得税税率）÷ 股权资本成本；企业价值 = 债务价值 + 股权价值；
  5. 加权平均资本成本按市场价值加权；
  6. 本页不生成凭证；
  7. 每个值由精确值各自舍入一次；论断按精确值判定。

### 输入（13 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| EBIT | `ebit` | 息税前利润 EBIT | EBIT | 0.01–999,999,999.99 |
| T | `taxRate` | 所得税税率 T（%） | Income tax rate T (%) | 0.00–50.00 |
| Rf | `riskFree` | 无风险报酬率 Rf（%） | Risk-free rate Rf (%) | 0.00–20.00 |
| Rm | `marketReturn` | 市场平均报酬率 Rm（%） | Market return Rm (%) | 0.00–40.00 |
| D1 | `debt1` | 方案一债务市场价值 | Plan 1 debt at market value | 0.00–999,999,999.99 |
| Kd1 | `debtRate1` | 方案一税前债务资本成本（%） | Plan 1 pre-tax cost of debt (%) | 0.00–30.00 |
| β1 | `beta1` | 方案一贝塔系数 β | Plan 1 beta β | 0.01–5.00 |
| D2、Kd2、β2 | `debt2`、`debtRate2`、`beta2` | 方案二…（同上） | Plan 2 …（同上） | 同上 |
| D3、Kd3、β3 | `debt3`、`debtRate3`、`beta3` | 方案三…（同上） | Plan 3 …（同上） | 同上 |

- 页面顺序同上，分四组：“公司与市场” / “Company and market”（EBIT、T、Rf、Rm）、“方案一” / “Plan 1”、“方案二” / “Plan 2”、“方案三” / “Plan 3”（各为 D、Kd、β）。字段标签带方案名，✦ 点名字段时不会混淆。Rf、Rm、β 的标签照 MA-23（`packages/web/src/cost-of-capital/cost-of-capital-labels.ts:28`–`:30`；英文 `-labels-en.ts:27`–`:29`）。
- **范围的取法**：Rf、Rm、β 上限照 MA-23（`packages/core/src/contracts/cost-of-capital.ts:37`–`:39`），Kd 与 T 上限照同文件 `:43`–`:44`（30.00、50.00）。β 下限改为 0.01（MA-23 为 0）：β = 0 且 Rf = 0 时 Ks = 0，股权价值无定义。金额上限 999,999,999.99（14 字符），覆盖“亿元”级的教材题；EBIT 下限 0.01，债务下限 0（无负债方案）。
- 13 个字段都至多 2 位小数、不带符号。先 trim 再查长度（20 字符）、`required` → `invalid` → `out_of_range` 的顺序，**都照 MA-45** `packages/core/src/contracts/unequal-life-projects-fields.ts`（`MAX_TEXT` `:53`，trim `:55`，正则 `:62`–`:63`，判定 `:70`–`:81`）。`-100`、`25%`、`1.205` 为 `invalid`；`" 01000000.5 "` 合法，规范值 1,000,000.50。MA-23 的 `DECIMAL` 允许负号（`cost-of-capital.ts:52`），本页不允许。
- `inputMode` 照 `packages/web/src/unequal-life-projects/unequal-life-projects-inputs.tsx:45`：13 个字段都为 `decimal`。
- **字段错误用例**：

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 息税前利润清空 | `required`（✦ 点名“息税前利润 EBIT”） |
| n2 | 方案二贝塔系数填三个空格 | `required` |
| n3 | 所得税税率 = `25%` | `invalid` |
| n4 | 方案三债务市场价值 = `-100` | `invalid` |
| n5 | 方案一贝塔系数 = `1.205` | `invalid`（3 位小数） |
| n6 | 方案二债务市场价值 = 21 个 `1` | `invalid`（超过 20 字符） |
| n7 | 息税前利润 = `0` | `out_of_range`（下限 0.01） |
| n8 | 方案三贝塔系数 = `0` | `out_of_range`（下限 0.01） |
| n9 | 无风险报酬率 = `20.01` | `out_of_range` |
| n10 | 方案一税前债务资本成本 = `30.01` | `out_of_range` |
| n11 | 所得税税率 = `50.01` | `out_of_range` |
| n12 | 市场平均报酬率 = `40.01` | `out_of_range` |

- 合法边界：EBIT 0.01 与 999,999,999.99、债务 0、税率 0 与 50、Rf 0、Rm 40、β 0.01 与 5、Kd 30 都合法；EBIT 1,000,000,000 与 β 5.01 为 `out_of_range`（复算脚本逐条断言）。

### 计算

金额以分的 bigint 计算，百分比以 0.01% 的 bigint 计，β 以 0.01 的 bigint 计；中间值保持精确分数；每个显示值只在显示时舍入一次（半分远离零，复用 `packages/core/src/contracts/exact-decimal.ts:5` 的 `roundedUnits` 与 `:14` 的 `fixed`；金额到 0.01，百分数到 0.01%）。

1. 比率 t = T ÷ 10,000，rf = Rf ÷ 10,000，rm = Rm ÷ 10,000，kd = Kd ÷ 10,000（精确分数）。
2. 每个方案：Ks = rf + β × (rm − rf)；S = (EBIT − D × kd) × (1 − t) ÷ Ks；V = D + S；WACC = kd × (1 − t) × D ÷ V + Ks × S ÷ V。
3. 税后息税前利润 N = EBIT × (1 − t)。
4. 最优：V 的精确最大值；并列集合 = V 等于最大值的方案。
5. 举债增值 gain = 最大 V − 债务最少的方案中 V 的最大值（≥ 0）。

- **恒等式**（复算脚本与契约单测逐例断言）：WACC × V = N；因此 V 最大的方案恰是 WACC 最低的方案，两种方法结论恒相同。
- **显示一致**：D 以分计为整数，所以 V 的显示值恰等于 D 与 S 显示值之和（复算脚本逐例断言），表中“债务 + 股权 = 企业价值”逐行看得出。
- **整组规则**：命中即 200 + `invalid` 带规则码，模型调用 0 次；按序 `market_not_above_risk_free`（Rm ≤ Rf。MA-23 的 `below_risk_free` 只拦 Rm < Rf，`cost-of-capital.ts:66`–`:72`；本页把相等也算在内，因 Rm = Rf 时 β 不起作用）→ `interest_not_below_ebit`（任一方案 D × Kd ≥ EBIT）。两条都命中时报第一条（x5）。
- **负数**：规则排除后各值都 ≥ 0，不出现负数。

### 样例 MA-46

题面（`core/src/textbook/ma46-capital-structure.ts` 的 `story`）：甲公司息税前利润每年 5,000,000 元，预计永续不变，税后利润全部分配，所得税税率 25%。无风险报酬率 6%，市场平均报酬率 10%。公司考虑三个资本结构方案：方案一不举债，β 为 1.20；方案二举债 10,000,000 元，税前债务资本成本 8%，β 升为 1.30；方案三举债 20,000,000 元，税前债务资本成本 10%，β 升为 1.80。债务按市场价值计，市场价值等于账面价值。（自编，仿教材例题风格。）

输入：EBIT 5,000,000；T 25；Rf 6；Rm 10；D1 0，Kd1 0，β1 1.20；D2 10,000,000，Kd2 8，β2 1.30；D3 20,000,000，Kd3 10，β3 1.80。

**结果**（结果区标题 `csd.results`“计算结果”；其下一行 `csd.afterTaxEbit`“税后息税前利润：3,750,000.00” / “After-tax EBIT: 3,750,000.00”；再下为三张两列表，表标题“方案一” / “Plan 1”等，列头 项目 / 方案一；英文 Item / Plan 1）：

| 项目 | 方案一 | 方案二 | 方案三 |
| --- | --- | --- | --- |
| 债务市场价值 | 0.00 | 10,000,000.00 | 20,000,000.00 |
| 股权资本成本 | 10.80% | 11.20% | 13.20% |
| 股权价值 | 34,722,222.22 | 28,125,000.00 | 17,045,454.55 |
| **企业价值** | **34,722,222.22** | **38,125,000.00** | **37,045,454.55** |
| **加权平均资本成本** | **10.80%** | **9.84%** | **10.12%** |

- 上表为本书排版，页面上是三张各自两列的表（见“宽度”）。英文行名依次为 Debt at market value；Cost of equity；Equity value；Enterprise value；Weighted average cost of capital。第 4、5 行加粗。
- 论断：`best = plan2`（38,125,000.00 最高，9.84% 最低）；`leverage = adds`（比债务最少的方案一高出 3,402,777.78）。方案二的股权价值与企业价值精确为整数（复算断言）。

### 对照用例

只改所列字段，其余同样例；**每个用例由复算脚本逐值断言所列显示值与两个论断，并断言恒等式 WACC × V = N、“V 最大 ⇔ WACC 最低”与“V 显示值 = D + S 显示值”**。全部显示值见复算输出。

| # | 改动 | 股权资本成本 1 / 2 / 3 | 企业价值 1 / 2 / 3 | 加权平均资本成本 1 / 2 / 3 | 高出 | 论断 |
| --- | --- | --- | --- | --- | --- | --- |
| 样例 | — | 10.80% / 11.20% / 13.20% | 34,722,222.22 / 38,125,000.00 / 37,045,454.55 | 10.80% / 9.84% / 10.12% | 3,402,777.78 | `plan2` / `adds` |
| a | β2 2.00，β3 2.50 | 10.80% / 14.00% / 16.00% | 34,722,222.22 / 32,500,000.00 / 34,062,500.00 | 10.80% / 11.54% / 11.01% | 0.00 | `plan1` / `none` |
| b | β3 1.50 | 10.80% / 11.20% / 12.00% | 34,722,222.22 / 38,125,000.00 / 38,750,000.00 | 10.80% / 9.84% / 9.68% | 4,027,777.78 | `plan3` / `adds` |
| c | D3 10,000,000，Kd3 9.50，β3 1.20 | 10.80% / 11.20% / 10.80% | 34,722,222.22 / 38,125,000.00 / 38,125,000.00 | 10.80% / 9.84% / 9.84% | 3,402,777.78 | `tie` / `adds` |
| d | D2 0，Kd2 0，β2 1.20；β3 2.50 | 10.80% / 10.80% / 16.00% | 34,722,222.22 / 34,722,222.22 / 34,062,500.00 | 10.80% / 10.80% / 11.01% | 0.00 | `tie` / `none` |
| e | 样例方案一、二互换 | 11.20% / 10.80% / 13.20% | 38,125,000.00 / 34,722,222.22 / 37,045,454.55 | 9.84% / 10.80% / 10.12% | 3,402,777.78 | `plan1` / `adds` |
| f | a 的方案一、二互换 | 14.00% / 10.80% / 16.00% | 32,500,000.00 / 34,722,222.22 / 34,062,500.00 | 11.54% / 10.80% / 11.01% | 0.00 | `plan2` / `none` |
| g | 依次取 a 的方案二、三、一 | 14.00% / 16.00% / 10.80% | 32,500,000.00 / 34,062,500.00 / 34,722,222.22 | 11.54% / 11.01% / 10.80% | 0.00 | `plan3` / `none` |
| h | 依次取样例的方案三、一、二 | 13.20% / 10.80% / 11.20% | 37,045,454.55 / 34,722,222.22 / 38,125,000.00 | 10.12% / 10.80% / 9.84% | 3,402,777.78 | `plan3` / `adds` |
| r | D3 10,426,136.37，Kd3 8，β3 1.32 | 10.80% / 11.20% / 11.28% | 34,722,222.22 / 38,125,000.00 / 38,125,000.00 | 10.80% / 9.84% / 9.84% | 3,402,777.78 | `plan3` / `adds` |
| k | D1 5,000,000，Kd1 5（β1 仍 1.20） | 10.80% / 11.20% / 13.20% | 37,986,111.11 / 38,125,000.00 / 37,045,454.55 | 9.87% / 9.84% / 10.12% | 138,888.89 | `plan2` / `adds` |
| w | EBIT 999,999,999.99，T 0，Rf 0，Rm 0.01；D1 999,999,999.99，Kd1 0，β1 0.01；D2 0，Kd2 30，β2 0.01；D3 999,999,999.99，Kd3 30，β3 5 | 0.00% / 0.00% / 0.05% | 1,000,000,999,989,999.99 / 999,999,999,990,000.00 / 1,400,999,999,985.99 | 0.00% / 0.00% / 0.07% | 999,999,999.99 | `plan1` / `adds` |
| w′ | EBIT 0.01，T 50，Rf 20，Rm 40；D1 0，Kd1 30，β1 5；D2 0，Kd2 0，β2 0.01；D3 0.01，Kd3 30，β3 5 | 120.00% / 20.20% / 120.00% | 0.00 / 0.02 / 0.01 | 120.00% / 20.20% / 38.71% | 0.00 | `plan2` / `none` |

- **样例与 a–g** 是 8 个论断组合的见证（样例 `plan2` / `adds`；a `plan1` / `none`；b `plan3` / `adds`；c `tie` / `adds`；d `tie` / `none`；e `plan1` / `adds`；f `plan2` / `none`；g `plan3` / `none`）。**a**：β 随债务升得快，财务风险的代价超过利息抵税，不举债最好。**c**：方案二、三债务相同而 Kd、β 不同，企业价值精确相等（都是 38,125,000.00）。**d**：方案一、二都不举债且 β 相同，并列最高，没有方案超过债务最少的方案。**h**：方案顺序不影响判定。
- **边界见证**：**r**：方案三的企业价值比方案二精确高出约 0.2979 分，两者都显示 38,125,000.00，加权平均资本成本都显示 9.84%，论断选方案三而不是 `tie`（舍入脚注说明）。**k**：β 不随债务调高时企业价值随债务上升；论断只照所填数字判定，口径第 3 条写明 β 由你填写。**w**：方案一、二的 Ks 精确为 0.0001%，显示 0.00%，股权价值 999,999,999,990,000.00。**w′**：方案一企业价值精确约 0.416667 分，显示 0.00。
- **整组规则**：

| # | 改动 | 结果 |
| --- | --- | --- |
| x1 | Rm 6（= Rf） | `market_not_above_risk_free` |
| x2 | Rm 5 | `market_not_above_risk_free` |
| x3 | Kd3 25（利息 5,000,000 = EBIT） | `interest_not_below_ebit` |
| x4 | D2 70,000,000（利息 5,600,000） | `interest_not_below_ebit` |
| x5 | Rm 6 且 Kd3 25 | `market_not_above_risk_free`（按序报第一条） |
| x3′ | Kd3 24.99（利息 4,998,000） | 不触发；方案三股权价值 11,363.64、企业价值 20,011,363.64、加权平均资本成本 18.74% |

### 宽度（390 px 通用规则，D1343 / D1344）

- **通用规则**（`design/tasks/S84.md:113`–`:114`）：390 px 下，**样例在中文与英文下，结果表都不得横向滚动**；**只有极值输入 w 允许表格在 `scroll-hint` 容器内横向滚动，页面本身不得溢出**；列头可在词间换行，值单元格 `nowrap`；项目列 8rem；不缩短行名、列头或文案，不改字号。写法照 MA-45 的 `packages/web/src/unequal-life-projects/unequal-life-projects.css`（`nowrap` `:62`，项目列 8rem `:65`）。
- **三张两列表**：若做成“项目 + 3 个方案”的四列表，样例三个 13 字符的值加 8rem 项目列在 390 px 下必然横向滚动；所以每个方案一张两列表，各在自己的 `.card.grid-wrap.scroll-hint` 中（一页多表、各自滚动的写法照 MA-42 的 `packages/web/src/working-capital-financing/working-capital-financing.css`），宽屏下用自动填充网格并排，390 px 下纵向排列。
- 样例最宽值 13 字符（`34,722,222.22`）；复算脚本枚举 EBIT、T、Rf、Rm（取 Rf + 0.01 与 40.00）、D、Kd、β 的两端，最宽金额 24 字符，出现在 w（`1,000,000,999,989,999.99`）；最宽百分数 `200.00%`（Rf 0，Rm 40，β 5）。最长英文行名 “Weighted average cost of capital”。
- **首次推送前在 TL 授予的窗口内按 CI 字体量测**（S85 回顾行动项 3，`design/tasks/S85.md:104`）：临时把 `"Noto Sans SC"` 加到 `packages/web/src/theme/tokens.css:8` 的 `--font-sans` 最前，并以 `ERP_E2E_BROWSER_CHANNEL=chrome` 跑；量完即还原，**不提交**。PR 写出量测的提交号、本地量得的表宽（样例中英、w 中英）与 CI 结果。
- **样例在任一字体下有表格横向滚动，即停下报 TL/PO**。不得预先压缩内边距（D1350、D1359 都是个案批准，见头部“先例只说明做法”）。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/capital-structure-claims.ts`） |
| --- | --- | --- |
| `best` | `plan1` / `plan2` / `plan3` / `tie` | 企业价值精确最大值只属一个方案时为该方案；两个或三个方案相等时为 `tie`，并列集合随计算结果给出，只用于 Claim 句的点名，不进白名单 |
| `leverage` | `adds` / `none` | 设 base = 债务最少的方案（可能不止一个）中企业价值的最大值；最大企业价值 > base 为 `adds`，否则 `none`；高出额 `leverageGain` = 最大企业价值 − base |

`leverage` 回答“这组数字下，举债是否提高了企业价值”，对应利息抵税与财务风险的此消彼长；它只是本组数字的比较，回答不出现 MM 理论或权衡理论。

随机段计数（4,000 组，种子 99）：`plan1` × `adds` 735 / `none` 153；`plan2` × 669 / 166；`plan3` × 732 / 158；`tie` × `none` 1；整组规则 `interest_not_below_ebit` 1,198、`market_not_above_risk_free` 188；“企业价值显示相同但论断为单一方案” 0 组；宽度越界 0 组。随机段只证明可达取值与界值；`tie` × `adds` 只由 c 见证。

### 三端措辞

- **说**：本页实际填入的公司与市场 4 个值与三个方案的债务（事实句）；三个企业价值与三个加权平均资本成本（方法句）；`best` 与 `leverage` 的 Claim 原文；收尾句（税后息税前利润与两法一致的理由）；教学开关开时的 3 句原理。
- **不说**：本页 `NEVER` 清单（23 项）。“分录”；“一定”“保证”；“应当”“建议”；“每股收益”“无差别”（MA-27）；“MM 理论”“权衡理论”“破产”（本页不建模）；“增长”（永续不变）；“账面”（只用市场价值）。英文：`journal`、`guarantee`、`should`、`recommend`、`earnings per share`、`indifference`、`modigliani`、`trade-off`、`bankruptcy`、`growth`、`book value`（不分大小写；不查裸 `mm`，它会命中 `common`、`recommend`）。
- **禁词检查覆盖回答全文**（S84 回顾行动项 3）：“回答全文”指 ✦ 回答的完整文字——开头句、事实句、方法句、两句论断、收尾句与教学开关开时的原理段，**不是页面全文**。页面上的禁词检查只覆盖两句论断，**两者分开断言**。复算脚本对 8 个组合 × 中英 × 回答全文（教学开），在最宽占位与样例上检查 23 项清单为 0 处。

### Claim 渲染清单

句子在 `core/src/contracts/capital-structure-claim-text.ts`（照 `unequal-life-projects-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama99.py` 的 `BEST_TEXT`、`TIE_TEXT`、`LEVERAGE_TEXT`），实现须逐字一致：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| best = planK | 方案{K}的企业价值最高、加权平均资本成本最低：两种方法都选方案{K}。 | Plan {K} has the highest enterprise value and the lowest weighted average cost of capital: both methods choose plan {K}. |
| best = tie | {names}的企业价值相等、加权平均资本成本也相等：两种方法都无法区分。 | {names} tie on enterprise value and on weighted average cost of capital: neither method can tell them apart. |
| leverage = adds | 最高的企业价值比债务最少的方案高出 {gain}：这组数字下，举债提高了企业价值。 | The highest value exceeds the least-debt plan's by {gain}: here, borrowing adds value. |
| leverage = none | 没有方案的企业价值高于债务最少的方案：这组数字下，增加债务没有提高企业价值。 | No plan's value exceeds the least-debt plan's: here, more debt adds no value. |

- `{K}` 中文为“一 / 二 / 三”，英文为 1 / 2 / 3。`{names}` 按方案序：中文“方案一与方案二”“方案一与方案三”“方案二与方案三”“方案一、方案二与方案三”；英文 “Plans 1 and 2”“Plans 1 and 3”“Plans 2 and 3”“Plans 1, 2 and 3”（复算输出列出中英各 7 句）。
- `best` 句不重复数值：三个企业价值与加权平均资本成本已在方法句与表中。
- **事实句**：中文“息税前利润 {ebit}，所得税税率 {t}%，无风险报酬率 {rf}%，市场平均报酬率 {rm}%；三个方案的债务分别为 {d1}、{d2} 与 {d3}。”；英文“EBIT {ebit}, tax rate {t}%, risk-free rate {rf}%, market return {rm}%; debt {d1}, {d2} and {d3} in plans 1 to 3.”（各方案的 Kd 与 β 只在 `input` 中，不念出，以守 1200 上限。）
- **方法句**：中文“企业价值分别为 {v1}、{v2} 与 {v3}，加权平均资本成本分别为 {w1}%、{w2}% 与 {w3}%。”；英文“Enterprise values are {v1}, {v2} and {v3}; weighted average costs of capital are {w1}%, {w2}% and {w3}%.”
- **收尾句**：中文“每个方案的加权平均资本成本都等于税后息税前利润 {nopat} 除以企业价值，所以两种方法结论相同。”；英文“Each weighted average cost of capital is the after-tax EBIT, {nopat}, over enterprise value, so the methods agree.”
- 页面顺序：三张表下依次为 `best` 句 → `leverage` 句 → 舍入脚注 → 固定说明（口径 7 条）。收尾句只在 ✦ 回答中，页面用表上方的 `csd.afterTaxEbit` 行给出同一数。
- **舍入脚注**：键 `csd.rounding`，始终显示：“各值由精确值分别舍入一次，计算不用舍入后的资本成本；论断按精确值判定：企业价值显示相同时仍可能有高低。” / “Each value is rounded once from its exact value, and no calculation uses a rounded cost of capital; judgments use exact values, so enterprise values that look equal may still differ.”（见证 r、w、w′）。本页不显示列合计，所以不用 `packages/web/src/sales-with-right-of-return/sales-with-right-of-return-labels.ts:56`（英文 `-labels-en.ts:51`–`:52`）的“同一列相加”句；若评审要求加合计行，须改用该句逐字。

### 中英教学段

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 企业价值比较法：息税前利润永续不变、利润全部分配时，股权价值等于净利润除以股权资本成本，加上债务得企业价值，最高者最佳。 | Enterprise value method: with EBIT constant and all earnings paid out, equity is net income over the cost of equity; plus debt, that is enterprise value, and the highest is best. |
| 2 | 资本成本比较法：加权平均资本成本最低者最佳；按市场价值加权时两法结论相同。 | Cost of capital method: the lowest weighted average cost is best; at market weights both agree. |
| 3 | 多借债可多得利息抵税，但会推高股权与债务的资本成本。 | Debt adds a tax shield but raises the costs of equity and debt. |

### 结果 JSON 与 ✦ `capitalStructure`

- **新范围** `capitalStructure`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `significantFinancing`（S88 ①）之后；① 未合并时追加在 `unequalLifeProjects`（注释 `:507`，块 `:508`–`:511`）之后、`]);`（`:512`）之前。注释 `// FAMA-99 (D1365): MA-46's thirteen capital-structure inputs; the server swaps in its schema.`（照 `:507`）。回答上限 1200 字符（`:522`）。
- **线上 `input`**：`core/src/contracts/capital-structure-schema.ts`，恰好 13 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误（n1–n12）→ 400，模型调用 0 次；整组规则 → 200 与 `invalid`（带规则码），模型调用 0 次（照 MA-45 `packages/infra/test/http/ai-interpret-ma-s87-unequal-life-projects-rules.test.ts`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 6 键：`plan1`、`plan2`、`plan3`（各恰好 4 键 `costOfEquity`、`equityValue`、`enterpriseValue`、`weightedAverageCost`；百分数为两位小数字符串、不带 “%”，金额为两位小数字符串）；`afterTaxEbit`；`leverageGain`；`claims`（恰好 2 键 `best`、`leverage`）。13 个输入只在 `input` 中；`tie` 的并列集合由服务端按输入重算，不进白名单。
- **contracts 子路径**照 MA-45 只加 2 个：`./contracts/capital-structure` 与 `-schema`（`packages/core/package.json:251`–`:252`、`packages/core/test/package-exports.test.ts:254`–`:255`、`scripts/check-boundaries-data.mjs:295`–`:296` 与 `:531`–`:532` 之后各追加 2 行，① 已合并时在 ① 之后）。
- **演示回答**：`infra/src/demo-ai-capital-structure.ts`，照 `packages/infra/src/demo-ai-unequal-life-projects.ts`：开头句与 MA-45 逐字相同（`:15`–`:19`）；中文句间不加分隔、英文一个空格（`:20`）；正文 = 开头句 + 事实句 + 方法句 + `best` Claim + `leverage` Claim + 收尾句；教学开关开时追加 `"\n\n" + 原理段`（“管理会计原理：” + 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”，照 `:23`–`:26`）。
  - 长度（中文 + 原理 / 英文 + 原理）：样例 **500** / **1,079**；a 492 / 1,065；c 504 / 1,076；d 488 / 1,054。全文见复算输出。
- **D990 结构上界**：8 个组合 × 中英 × 教学开关，每个占位取最宽：输入金额 `999,999,999.99`（14 字符）、算得金额 24 字符、税后息税前利润 14 字符、百分数 `200.00`（6），`tie` 取三方并列的点名：**中文 433 / 中文 + 原理 575 / 英文 753 / 英文 + 原理 1,146**；四格最宽组合都是 `tie` / `adds`；上限 1200，**余量 54**。四个上界写成精确断言；**合法实测最大长度在最终 head 上产出**（S85 回顾行动项 4），在 PR 中与结构上界分列。措辞、开头句或原理段任何加长都须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不截断、不缩短措辞、不放宽上限。
- **D990 登记**：照 MA-45；新文件 `infra/test/support/demo-answer-cases-capital-structure.ts`（照 `demo-answer-cases-unequal-life-projects.ts`，含本页 `NEVER` 清单，断言回答全文）。搜索起点：样例、a–h、r、k、w、w′；断言覆盖 8 个组合。
- **搜索文件**（`demo-answer-search-scopes.ts` 的 `splitSearchScopes`）：**本书不指定文件**。按 S85 回顾行动项 5（`design/tasks/S85.md:106`）：加入时取**最近两个** D1179 有效样本（`ci.yml` test shards，每个 shard Duration ≤ 360 s），选两次都耗时最少的文件；两样本结论不一致时取两次耗时之和最少者。不另设附加条件（#1248 评审 N6）。① 也加入时，后加入者在先加入者合并后重看样本。按 D1356，12 s 是**报告线**：所进文件加入前已超 12 s，或加入后超 12 s，都写进 PR 并报 TL，由 TL 决定，不自行搬测试。PR 写出所进文件加入前后的有效 CI 耗时（run 链接）；不放入 `slower` 或 `slowest`。
- **登记**（只追加，在 `significantFinancing` 之后；① 未合并时在 `unequalLifeProjects` 之后）：`core/src/contracts/ai-interpret-request.ts`（`:92`、`:255`、`:452`–`:455` 各处）、`core/src/application/ai-interpret-scopes/registry.ts`（`:145`、`:379`）、`request-scope.ts`（`:162`）、`calculator-instructions.ts`（`:77`、`:165`）、`contexts.ts`（`:127`）、`ai-interpret-scopes/index.ts`（`:127`、`:282`）、`core/src/application/index.ts`（`:175`）、`infra/src/demo-ai-interpret.ts`（`:106`、`:259`）、`infra/test/support/demo-answer-cases.ts`（`:84`、`:182`）、`web/src/ai-interpret/interpret-labels-calculators.ts`（`:82`、`:174`、`:265`）、`infra/test/support/demo-answer-search-scopes.ts`（导入 `:200`–`:202` 之后；论断函数 `:496`–`:500` 之后；用例列表 `:870`–`:878` 之后、`];`（`:879`）之前）。以上行号都是 `a4c10d45` 上 `unequalLifeProjects` 的位置。`docs/user/ai.md` 在 MA-45 行（`:130`）之后（① 已合并时在 FA-48 行之后）加一行（13 个 `input` 键、两条整组规则返回 200 与 `invalid`、与 MA-23、MA-27 的区别、范围总数）。
- 新范围的 AI 指令（`ai-interpret-scopes/capital-structure.ts`）不谈每股收益无差别点；`ai-interpret-scopes/cost-of-capital.ts:74`、`economic-value-added.ts:73`、`financial-leverage.ts:83` 中不谈最优资本结构的句子**不改**（那些范围仍不谈本题）。

### 入口、状态与键盘

- **页面** `web/src/capital-structure/CapitalStructure.tsx`（拆分照 `web/src/unequal-life-projects/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`-tables`、`use-`、`.css`）。页面标题“资本结构决策” / “Capital structure decision”。结果区标题 `csd.results`“计算结果” / “Results”，`id="csd-results"`（照 `ulp.results`，`unequal-life-projects-labels.ts:42`、`-labels-en.ts:39`）。整组规则命中时不显示表与 `csd.afterTaxEbit`，只显示规则说明（句式照 `unequal-life-projects-labels.ts:41`、`-labels-en.ts:37`–`:38`）：
  - `csd.rule.market_not_above_risk_free`：“市场平均报酬率不高于无风险报酬率，超出本页范围，先修改输入” / “The market return is not above the risk-free rate; outside this page, change the inputs”；
  - `csd.rule.interest_not_below_ebit`：“有方案的利息不低于息税前利润，股权价值不为正，超出本页范围，先修改输入” / “A plan's interest is not below EBIT, so its equity value is not positive; outside this page, change the inputs”。
- **✦ 入口**：共享骨架的 `InterpretButton`，在结果区标题旁；`aria-label` “解读资本结构决策” / “Interpret the capital structure decision”；阻断原因顺序 `csd.pending` → 有结果无原因 → 整组规则 `csd.outOfScope` → 点名第一个字段（`csd.fixField` / `csd.missingField`），由共享 `calculatorBlockedReason` 给出，**不手写 `disabled`**。`csd.pending`、`outOfScope`、`fixField`、`missingField`、`stale`、`issue.required`、`issue.invalid`、`issue.range` 中英逐字照 `ulp.*`（`unequal-life-projects-labels.ts:32`–`:38`、`:40`，`-labels-en.ts:28`–`:34`、`:36`）；本页没有整数字段，不加 `issue.whole`。
- **让回答过时的入口**：13 个字段任一规范值或有效性变化；切换公司；载入样例或 `?sample=MA-46`；切换语言或教学开关（S59 共用表）。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 13 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：EBIT `5000000` 改为 `5000000.00` 或 `05000000` → 不过时；β1 `1.2` 改为 `1.20` → 不过时；T 改为 `25%` → 过时（`invalid`）。
  - **合法修改**：β3 改为 1.50（b）→ `best` 变 `plan3`；β2 改为 2、β3 改为 2.5（a）→ `best` 变 `plan1`、`leverage` 变 `none`；Rm 改为 6（x1）→ 整组规则，✦ 原因 `csd.outOfScope`。
  - **第 i 行**：有回答且面板打开时清空 EBIT：✦ 仍可关闭（点击与 Esc 各一测试），焦点回 ✦，原因点名“息税前利润 EBIT”。
- **Tab 顺序**：EBIT、T、Rf、Rm、D1、Kd1、β1、D2、Kd2、β2、D3、Kd3、β3、“载入教学样例 MA-46”、✦，由组件测试断言。
- **输入方式**：13 个字段都为 `inputMode="decimal"`，组件测试逐字段断言。
- **规则 28 布局**：照 MA-45；四个字段组在 390 px 下纵向排列，标签不截断。
- **红绿主题**：论断只用文字；颜色只取主题变量；CSS 无字面色值。
- **菜单搜索别名**：不加（nav-search ±0）。
- **导航**：`packages/web/src/app/navigation.ts` “预算与规划”子组（`shell.nav.budgeting`，`:150`）中，`{ to: "/management/financial-leverage" }`（`:166`）之后、`"/management/convertible-bond"`（`:167`）之前加 `{ to: "/management/capital-structure" }`：紧跟同属“资本结构”章的财务杠杆页。侧栏名 `shell.capitalStructure`：“资本结构决策” / “Capital structure decision”（`packages/web/src/ui/labels.ts` 中文 `:126`、英文 `:302` 的 `shell.financialLeverage` 之后）。S88 ① 的导航在 FA 侧，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/financial-leverage"`（`:170`，杠杆与支点）之后、`"/management/convertible-bond"`（`:171`–`:172`）之前加 `"/management/capital-structure"`；含义“上下叠放的两段竖条（债务与股权）与顶端一个峰值点 = 资本结构与价值最高点”。路径由实现者设计，**PR 中核对 `icons.tsx` 与 `design/tasks/UI-23-evidence/nav-icons.json` 无相同路径、无相同含义**，且与杠杆图（`:170`）形状可辨。`nav-icons.json` 在 financial-leverage 项（`:400`–`:403`）之后、convertible-bond（`:404`）之前同步加键；UI-23 映射表在末行（`design/tasks/UI-23-site-and-nav-icons.md:178`，序号 129）之后追加一行并注明“FAMA-99 追加”，计数行 `:180` 同步改写（只有本项时菜单项 113、共 130 项；与 ① 都合并时菜单项 114、共 131 项，按实际行号）。16 px 下难辨即停下报 PO。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-97“D1253 自查”的冷路径与已加载路径；清空的字段改为 EBIT。
- **窄屏**：390 px，中、英各一次，用样例、w 与 n3。量测：项目列 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Plan 1 pre-tax cost of debt (%)”，最长行名 “Weighted average cost of capital”）、值单元格 1 个矩形、**样例中英三张表都无横向滚动；w 只在 `scroll-hint` 容器内横向滚动**、`document.documentElement.scrollWidth ≤ 390`；n3 的阻断原因在 ✦ `title` 与页面说明一致；x1 的规则说明与 ✦ 原因一致；两句论断与舍入脚注不横向溢出。先在窗口内本地按 Noto Sans SC 量一次，再以 CI 为准；PR 附量测值与提交号。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma46-gui.slow.test.ts`（照 `textbook-sample-ma45-gui.slow.test.ts`），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司，公司页样例目录 MA 节“资本结构”组的 MA-46 行（MA-27 之后）“打开”；落在 `#/management/capital-structure`，13 个字段已填，地址里没有 `sample`。
  2. `csd.afterTaxEbit` 为“税后息税前利润：3,750,000.00”；三张表各 5 行 × 2 列与样例逐值相符；`plan2`、`adds` 的本语言句子；舍入脚注可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开：面板依次有隐私摘要、“演示 AI”徽标与回答；回答以本语言引用 **34,722,222.22、38,125,000.00、37,045,454.55、9.84%、3,402,777.78、3,750,000.00**，含方法句、两句 Claim 原文与收尾句；教学开时有原理段，关时没有；Esc 关闭，焦点回 ✦。
  4. **改变论断**：β3 改为 `1.5`（b）→ `best` 变 `plan3`；再开 ✦，回答引用 **38,750,000.00** 与 **4,027,777.78**。再载入样例后 β2 改为 `2`、β3 改为 `2.5`（a）→ `best` 变 `plan1`、`leverage` 变 `none`；再开 ✦，回答引用 **32,500,000.00** 与“增加债务没有提高企业价值” / “more debt adds no value”。
  5. **整组规则阻断**：再载入样例后 Rm 改为 `6`（x1）：三张表与税后息税前利润行消失，显示规则说明；✦ 在 Tab 序列中，`aria-disabled="true"`，`title` 为“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret`。
  6. **点名字段**：Rm 改回后清空 EBIT → 原因点名“息税前利润 EBIT”；补回后 T 改为 `25%`（n3）→ 原因“先修正“所得税税率 T（%）”。”。
  7. 每步 `expectInView` 与 `expectNoOverflow`。
- **MA 走查 GUI 用例**：`packages/infra/test/http/textbook-walkthrough-ma-gui-2.slow.test.ts`（`a4c10d45` 上 69 行；末个用例 `walkthrough-ma-16` 在 `:67`–`:69`）。**S88 ③ Backlog 49 先合并**，它把文件头 `:4`–`:13` 折行至每行 ≤ 100 列；本项 rebase 到 ③ 之后，在折行后文件头的末行（`a4c10d45` 上为 FAMA-97 说明 `:16`–`:17`）之后加说明 `// FAMA-99 (D1365): MA-46, the capital structure decision, by keyboard in its own case walkthrough-ma-17 (D1134); 390 px w zh green, w en red, the sample and n3 in both.`（折行至每行 ≤ 100 列）。新增 `infra/test/support/textbook-walkthrough-ma46.ts`（照 `textbook-walkthrough-ma45.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa45` 导出（`:85`）之后导出 `walkMa46`；在文件末尾新建用例 **`walkthrough-ma-17`**，标题 “MA-46”（D1134；开工时核对末个用例仍是 `walkthrough-ma-16`，否则取实际的下一个编号）。步骤（只用键盘）：打开 MA-46 → 核对三张表 → ✦ 回答 → β3 改 1.50（b）→ 再载入并改 Rm 6（x1）→ 再载入并清空 EBIT。390 px 矩阵：w 中文 / 绿、w 英文 / 红、样例与 n3 中英各一次。金额比较按 D1228 调用 `money()`。**每个用例远低于 60 s，文件 ≤ 250 行**（以 ③ 折行后的实际行数为准，PR 写出）；任一项不满足即停下报 TL。
- **HTTP 端到端**：`ai-interpret-ma-s88-capital-structure.test.ts` 与 `-rules.test.ts`（照 MA-45 的两个文件，开工即拆）：样例、a–h、r、k、w、w′ 得到完整回答且只含对应取值的说法；x1–x5 → 200 与 `invalid`、各自的规则码，模型调用 0 次；n1–n12 → 400，模型调用 0 次；隐私断言。
- **场景测试**：`infra/test/scenarios/textbook/ma46-capital-structure.test.ts`（照 `ma45-unequal-life-projects.test.ts`）：样例 16 个值与全部对照用例。

### 检索表与计数（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `a4c10d45` |
| --- | --- | --- | --- |
| T1 / T2 | 见“选题检索” | 没有已有实现 | 8 / 0 / 0；head 上只多出本项文件与文档新行 |
| P3 | `git grep -n -I -e "toHaveLength(92)" -e "样例共 92" -e "92 行" <rev> -- packages docs/user scripts` | 样例数 +1 | PR 逐条回应 |
| P3′ | `git grep -n -I -e "toHaveLength(116)" <rev> -- packages/infra/test` | 范围数 +1 | **19 行**（见 rebase 自查） |
| P4 | `git grep -n -I -e "financial-leverage" -e "convertible-bond" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录、导航、图标位置 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-45" -e "MA-27" -e "FA-37" <rev> -- packages/infra/test` | 顺序串、路由表、分组表、来源表、MA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -E -e "function \w*([Bb]lockedReason\|[Aa]nsweredKey\|Workspace)\b" -e "cost-of-capital-calc" -e "capmCost" <rev> -- packages/core/src/contracts/capital-structure* packages/web/src/capital-structure` | 不新增骨架函数；不导入 MA-23 的 `capmCost`（Ks 不先舍入） | head 上 0 行，或只命中已在 PR 中逐个说明的 `XxxWorkspace`（只渲染 `CalculatorResults`） |

| 计数 | `a4c10d45` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
| --- | --- | --- | --- | --- |
| 样例 | 92（MA 45） | 93（MA 46） | **94** | `packages/infra/test/http/demo-textbook.test.ts:209` |
| MA 分组数 | 21 | **21** | 21 | `demo-textbook.test.ts:289` `["MA", 45, 21]` → `["MA", 46, 21]` |
| ✦ 范围 | 116 | 117 | **118** | `git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` |
| 导航 | 112 | 113 | **114** | `git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts` |
| 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-46"` 加在 `"FA-48"`（① 未合并时在 `"MA-45"`，`:289`）之后、`"FA-37"`（`:290`）之前。顺序串 `demo-textbook.test.ts:75` 由 “… MA-45 FA-37” 改为 “… MA-45 MA-46 FA-37”（①② 都合并后 “… MA-45 FA-48 MA-46 FA-37”）。
  - `references` 写 `[{ book: "cpa-caiwu-chengben", chapters: ["资本结构"] }]`（同 MA-27，`packages/core/src/textbook/ma27-financial-leverage.ts:101`），加入已有组“资本结构”，排在 MA-27 之后：分组表 `demo-textbook.test.ts:270` 改为 `["MA", "资本结构", ["MA-27", "MA-46"]]`；组名与位置以 `textbookSampleGroups` 实际输出为准，不符停下报 PO。
  - 路由表（末行 `demo-textbook.test.ts:193`，`];` `:194`）末行之后加 `["MA-46", "/management/capital-structure"]`；来源表（末行 `:529`）之后加 `["MA-46", "/management/capital-structure", "/management/capital", "FAMA-99"]`（第三列照 MA-45 行的写法）。
  - 路由的位置照 MA-45 的先例，放在同组相关页面之后：路由联合 `catalogue.ts` 在 `"/management/financial-leverage"`（注释 `:113`，路由 `:114`）之后、dividend-policy（`:115`–`:116`）之前加 `"/management/capital-structure"`，注释 `// FAMA-99 (D1365): MA-46 joins MA-27's group; after MA-27's page.`（照 `:21`）；`contracts/demo-textbook.ts` 在 `"/management/financial-leverage"`（`:126`–`:127`）之后、`:128` 之前同样追加，注释照 `:28`。**`catalogue-ma.ts` 只本项改**：样例导入在 ma45（`:96`）之后，figures 导入在 ma45Figures（`:40`）之后，条目在 MA-45 条目（`:325`–`:330`）之后、数组结尾 `];`（`:331`）之前（目录顺序由 ID 顺序表决定）；`textbook/index.ts` 在 MA-45 块（`:662`–`:678`）之后、`:679` 之前。
  - `packages/web/src/app/routes.ts`：在 financial-leverage 行（`:97`）之后加一行。`lazy-pages.ts`：在 FinancialLeverage（`:165`）之后加一行。`packages/web/test/App.test.tsx`：在导航序列 `shell.financialLeverage`（`:564`）之后加一项。`packages/web/test/app-route-table-baseline.ts`：路由块加在 financial-leverage 块（`:476`–`:483`）之后，注释 `// FAMA-99 (D1365): appended after financial-leverage.`（照 `:53`）；其后 convertible-bond 块（`:484`–`:491`）的注释 “appended after financial-leverage” 记的是它加入时的位置，不改；导航块加在 `shell.financialLeverage` 块（`:1100`–`:1106`）之后。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateCapitalStructure(" -e "capitalStructureClaims(" <head> -- packages/web/src packages/core/src/contracts/capital-structure*` 及输出：页面结果所有者只调用一次计算函数；`capitalStructureClaims(` 在 `packages/web/src` 中 0 处。

## AI 能力在界面上的体现

逐项为验收标准（S88 “✦ AI 在界面上的体现”，`design/tasks/S88.md:26`–`:38`）：

1. **入口**：侧栏“管理会计” → “预算与规划” → “资本结构决策”（“财务杠杆与无差别点”之后），结果区标题“计算结果”旁的“✦ 解读资本结构决策”。公司页样例目录 MA-46 行可直达（`?sample=MA-46`）。（验收 #9）
2. **阻断时可聚焦、可读原因**：13 个字段有效且不触发整组规则时可按。整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示规则说明；字段问题点名第一个出问题的字段（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面说明（E2E 步骤 5、6；验收 #7）。
3. **隐私摘要**：面板顶部“发送给 AI：… / 不发送：…”，与 ✦ 披露的 `summary` 中英逐字同步（D1358 的写法，`design/tasks/S86.md:94`；MA-45 的写法见 `packages/web/src/ai-interpret/interpret-labels-unequal-life-projects.ts:2`–`:10`）。本页 `summary` 为“发送给 AI：发送息税前利润、所得税税率、无风险报酬率、市场平均报酬率，三个方案的债务、税前债务资本成本与 β，以及本页计算结果” / “Sent to AI: EBIT, the tax rate, the risk-free rate and market return, each plan's debt, pre-tax cost of debt and beta, and this page's results”；“不发送”照 MA-45（公司名称、科目余额、凭证、台账数据与样例编号）。（验收 #5、#9）
4. **演示 AI 标记与回答**：“演示 AI”徽标；回答先念公司与市场 4 个值和三个方案的债务，再给方法句、最优方案句、举债增值句与收尾句（样例全文见复算输出）；教学开关开时追加 3 句原理，关时不显示。
5. **服务端**：按输入重算，只回白名单（6 个顶层键，三个方案各 4 键）；整组规则 200 + `invalid`，模型调用 0 次；字段错误 400，模型调用 0 次；回答中的数值与页面逐项一致，禁词检查覆盖回答全文。（验收 #4、#5、#6）
6. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `capital-structure-claim-text.ts` 的同一组句子（规则 31），判定只在 `-claims.ts`。

## 可读性

**可读性是评审项**（D1343 / D1346 的写法）：评审者逐字对照本书检查字段标签与组名、三张表的标题、行名与列头、税后息税前利润行、论断句、舍入脚注、规则说明与口径 7 条（中英各一遍），并**查看最终 head 上的截图（中文 / 红、英文 / 绿）**；不一致即为评审意见，不是 nit。先例不代替批准（`design/tasks/S85.md:103`）。

### 界面可读性（验收 #16）

1. **不截断**：页面标题、四个字段组标题、13 个字段标签、三张表的标题、列头与行名、税后息税前利润行、论断句、脚注、规则说明、阻断说明、样例按钮、✦ 都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面不溢出；**样例中英三张表无横向滚动，只有 w 在 `scroll-hint` 容器内滚动**。
2. **在视口内**：1440 × 900 下，面板标题、✦、方案二表的“企业价值”行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张截图（样例，面板打开），另附 a、c、x1 各一张；**全部在最终 head 上拍**；PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/capital-structure` 为 0 行。
4. **答案长度**：结构上界英文 + 原理 1,146 ≤ 1200（余量 54）；合法实测最大值在最终 head 上产出。
5. **键盘**：Tab 依次到达 13 个字段、样例按钮、✦；Esc 后焦点回 ✦。
6. **行名逐字一致**：三张表中英行名与列头与“样例 MA-46”逐字一致；组件测试逐行断言。
7. **文案出处**：PR 列出每个中英标签所在 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`csd.*` 与 `shell.capitalStructure`）。

### 代码可读性（验收 #17）

照 FAMA-97“代码可读性”：函数 ≤ 80 行、嵌套 ≤ 3 层；新文件 ≤ 250 行（figures 另立 `figures-ma46.ts`）；计算、论断、句子、字段、schema 分文件；**测试文件 ≤ 250 行**，按 MA-45 实测预计超 200 行的（HTTP 主文件、字段组件测试、页面主测试、`-races`、`-state`）开工即拆；注释行 ≤ 100 列。共享骨架只导入（P6 为 0 行，或只命中已在 PR 中逐个说明的 `XxxWorkspace`）；舍入与格式化复用 `roundedUnits`、`fixed`、`hundredths`（`packages/core/src/contracts/job-costing-field-rule.ts:6`）与 `packages/web/src/management/page-text.ts:24` 的 `decimalText`；Ks 只在本页 `-calc.ts` 定义一次（不导入 `capmCost`）；命名前缀 `capitalStructure` / `CapitalStructure`，文件 `capital-structure*`，键 `csd.`，id `csd-`；论断与规则只用 bigint / 精确分数（PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.pow|Number\(" <head> -- packages/core/src/contracts/capital-structure*` 为 0 行）。热点文件只追加。

## 冲突域

- **专属文件**：页面 `web/src/capital-structure/`；契约 `core/src/contracts/capital-structure*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/capital-structure.ts` 与 `ai-interpret-scopes/capital-structure.ts`；演示 `infra/src/demo-ai-capital-structure.ts`；标签 `web/src/ai-interpret/interpret-labels-capital-structure.ts`；样例 `core/src/textbook/ma46-capital-structure.ts`、`-contrasts.ts`、`figures-ma46.ts`；各测试与支持文件（`*capital-structure*`、`*ma46*`）。
- **共用文件**（只追加，与 ① 同一批）：上文“登记”“目录位置与分组”“导航”“菜单图标”各条；`scripts/test-shard-weights.json` 末尾（`a4c10d45` 上最后一键 `packages/web/test/unequal-life-projects-inputs.test.tsx`，`:1521`；D821）。用户文档：`docs/user/management-accounting.md` 在“财务杠杆与每股收益无差别点”节（`:288`–`:297`）之后、`## 股利政策`（`:298`）之前加 `## 资本结构决策 \`#/management/capital-structure\``，写入口、输入、整组规则、教学样例与对照（a、b、c、k、x1、x3），并写与 MA-23、MA-27、MA-32 的区别；`docs/user/teaching-samples.md` 计数行（`:120` 之后加 MA-46 行）、目录行数说明（`:149` 之后）、表格 MA-45 行（`:247`）之后；`docs/user/ui-guide.md:253` 之后；`docs/user/ai.md:130` 之后。逐行检查句末不被截断。
- **与 S88 ① 并行**：两项导航不在同一子组、图标插入点不同、走查文件不同；`catalogue-ma.ts` 只本项改、`catalogue-fa.ts` 只 ① 改；都不加迁移。共用文件只有追加冲突，**后合并者 rebase**：保持登记顺序 `unequalLifeProjects` → `significantFinancing` → `capitalStructure`，目录顺序 “… MA-45 FA-48 MA-46 FA-37”。
- **与 S88 ③ 并行**：Backlog 49 改 `textbook-walkthrough-ma-gui-2.slow.test.ts` 的文件头 `:4`–`:13`；③ 先合并，本项 rebase 后只在文件头末尾加一行说明、在文件末尾加用例（见“MA 走查 GUI 用例”）。其余与本项目录不相交；`test-shard-weights.json` 各自追加，后合并者 rebase。
- **rebase 自查清单**（S84 回顾行动项 1、6，`design/tasks/S84.md:180`）：PR 正文“rebase 自查”一节逐条写结果。
  1. **接缝逐文件对比**：解决冲突后，对每个共用文件跑 `git diff <新 base> -- <文件>`，检查本项与对方追加块相接处没有丢行（`}`、`],`、`];`、`},`、注释行）、没有重复行。高危接缝：`demo-answer-search-scopes.ts` 的导入、论断函数、用例列表与 `splitSearchScopes`，`ai-interpret.ts` 与 `ai-interpret-request.ts` 的 schema 块，`check-boundaries-data.mjs` 两处，`test-shard-weights.json` 末尾的逗号，`catalogue.ts` 的 ID 顺序表，`textbook-walkthrough-ma-gui-2.slow.test.ts` 的文件头。
  2. **计数不信 git 的静默合并**：①② 都会把 116 改为 117，git 会静默合并成 117。**后合并者**在 rebase 后跑 `git grep -n -e "toHaveLength(" -e "th interpret scope" -e "样例共" -e "行样例目录" -e "菜单项" <head> -- packages docs/user design/tasks/UI-23-site-and-nav-icons.md`，逐条按实际值改写（①② 都合并后范围 118、样例 94、导航 114）。
  3. **`toHaveLength(116)` 19 处**：`git grep -n -I -e "toHaveLength(116)" a4c10d45 -- packages/infra/test/http` 为 19 行；改为实际值（只有本项 117，①② 都合并 118）。
  4. **带序号或 “right after” 的已有标题与注释**：开工时 `git grep -n -e "th interpret scope" -e "right after unequalLifeProjects" -e "right after MA-27" <rev> -- packages` 逐条核对仍成立，不改（`a4c10d45` 上前两个模式共 18 行）。
  5. **本项新写**：① 已合并时 HTTP 标题 “capitalStructure is the 118th interpret scope, right after significantFinancing”，断言 `kinds[117]`、`kinds[116]`；本项先合并时写 “the 117th interpret scope, right after unequalLifeProjects”（照 `packages/infra/test/http/ai-interpret-ma-s87-unequal-life-projects.test.ts:49`），断言 `kinds[116]`、`kinds[115]`，① 后合并时由 ① rebase 把本项标题与断言改为 118th / right after significantFinancing。E2E 文件头写 “in MA's group 资本结构 right after MA-27”。
  6. **计数行**：`demo-textbook.test.ts:209`、`:270`、`:289`；`teaching-samples.md` 新计数行；UI-23 计数行 `:180`。
- **不改**：MA-23、MA-27、MA-32 页面与契约（含 `cost-of-capital-calc.ts`）；三个已有范围 AI 指令中的禁止句；`web/src/ai-interpret/` 共用代码（除追加登记）；`management/calculator-results.tsx` 与 `calculator-page.ts`；`theme/tokens.css`（量测改动不提交）；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例 16 个值（三方案各 4 个、税后息税前利润、高出额）与全部对照用例逐值相符；随机性质测试（固定种子）断言 WACC × V = N、V 最大 ⇔ WACC 最低、V 显示值 = D + S 显示值，宽度在界内（≤ 24 字符） | 契约单测 |
| 2 | **字段**：n1–n12 与合法、越界边界；先 trim 再查长度；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：x1–x5 与 x3′；规则顺序；唯一判定在 `-claims.ts`，精确值；8 个组合各有见证；r（显示相同、精确不同）、k（β 不随债务变）、d（债务最少的方案不止一个）边界正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”；**禁词检查覆盖回答全文，页面论断检查只覆盖论断句，两者分开断言**；Claim 清单（含 4 种并列点名）、方法句、事实句、收尾句与脚注中英逐字同复算脚本 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后 117 项（①② 都合并后 118），P3′ 19 行同步；严格 13 键；字段错误 → 400、整组规则 → 200 与 `invalid`，模型调用 0 次；`result` 白名单（6 个顶层键，三个方案各 4 键）；隐私断言；隐私摘要与 `summary` 逐字同步 | HTTP 测试、组件测试 |
| 6 | **D990**：8 个组合；四个上界精确断言（433 / 575 / 753 / 1,146）；合法实测最大长度在最终 head 上产出并分列；搜索文件按最近两个 D1179 有效样本选，PR 写出加入前后 CI 耗时，超 12 s 报 TL | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；13 个 `decimal`；✦ 阻断顺序由共享骨架给出，无手写 `disabled`；P6 为 0 行，或只命中已在 PR 中逐个说明的 `XxxWorkspace`（49-3） | 组件测试、PR 正文 |
| 8 | **换公司重置**：共享骨架内的 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ 入口与 AI 解读**（“AI 能力在界面上的体现”1–6）：可见 ✦（Tab 可达、Enter 打开）；隐私摘要、演示 AI 徽标、回答、教学原理段随开关出现与消失；样例回答引用 34,722,222.22、38,125,000.00、37,045,454.55、9.84%、3,402,777.78、3,750,000.00；步骤 4 改输入后论断与回答随之变化；步骤 5、6 阻断可见；中文 / 红、英文 / 绿两个教学样例 E2E 用例全部通过 | CI 链接 |
| 10 | **教材共享面**：样例、分组、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；T1/T2、P3–P6 逐条回应；rebase 自查清单 6 条逐条核对 | 契约测试、PR 正文 |
| 11 | **导航、图标**：子组新增一项；图标在 `icons.tsx` 与 `nav-icons.json` 一致且不重复（UI-23 t1），与杠杆图可辨；nav-search ±0 | App 测试、UI-23 测试 |
| 12 | **MA 走查 GUI 用例**：在 ③ 之后 rebase；文件头说明每行 ≤ 100 列；`walkthrough-ma-17` 步骤与 390 px 矩阵在 CI 通过；单个用例 < 60 s；文件 ≤ 250 行 | CI 链接 |
| 13 | **390 px 通用规则**（D1343 / D1344）与 D1253 自查：样例中英三张表无横向滚动，w 只在 `scroll-hint` 内滚动、页面不溢出；首次推送前在窗口内按 Noto Sans SC 量测，附量测提交号与 CI 量测值；未经 TL 批准不改内边距 | PR 正文、CI 链接 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；MA-23、MA-27 路由 ±0 | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、e、f、g、h、r、k、w、w′、x1、x3、n3；“企业价值比较法”“资本成本比较法”“股权资本成本”“加权平均资本成本”说法与教材一致；与 MA-23、MA-27、MA-32 不混淆；r、w 能从舍入脚注理解；侧栏新图标浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条**；评审者逐字对照本书并查看最终 head 上的中文 / 红、英文 / 绿截图（评审项） | 慢测、组件测试、PR 截图、评审 |
| 17 | **代码可读性**；测试文件 ≤ 250 行；注释行 ≤ 100 列 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”与“rebase 自查” | PR 正文 |

## 性能·预算

- **性能**：纯计算；每个方案常数次精确分数运算；解读请求服务端 < 50 ms（不含 AI），契约单测以 w 计时并写入 PR。
- **预算**（D1324）：首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变。其余额度参照 MA-45 的额度；共享骨架按 `copyPerImporter` 复制进本页 route，已含在 route 额度内。

  | 项 | 预算 |
  | --- | --- |
  | 首屏 gzip / 原始 | ≤ +200 B / ≤ +600 B |
  | route `CapitalStructure.tsx` | ≤ +49,152 B |
  | chunk | ≤ +10,240 B |
  | `assets/CapitalStructure.css` | ≤ +700 B |
  | `Companies.tsx`（route、chunk） | ≤ +32 B |
  | `interpret-panel.tsx`（route、chunk） | ≤ +450 B（超出报 TL） |
  | MA-23、MA-27 路由、nav-search、其余 | ±0 |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/capital-structure/CapitalStructure.tsx=+49152 --chunk src/capital-structure/CapitalStructure.tsx=+10240 --chunk assets/CapitalStructure.css=+700 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键，再带预算跑；两次 run 链接贴进 PR。后合并者 rebase 后重跑。**实测超过任一项、已有路由非零或出现未列出的新 chunk，即停下报 PO**（interpret-panel 报 TL）；不缩短文字、不压缩图标来凑预算。
- **基线命令**（开工与提交前；须在 TL 授予的窗口内，Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

- 脚本与输出：[`FAMA-99-evidence/recompute-fama99.py`](FAMA-99-evidence/recompute-fama99.py) 与 `recompute-fama99.out.txt`，与本书同一 PR 入库。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，运行 `python recompute-fama99.py > recompute-fama99.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；种子 `random.Random(99)`；末行 `ALL MATCH`。只用标准库与 `fractions`。
- 输出覆盖：样例 16 个值；见证 a–h、r、k、w、w′ 的论断与所列值，每个用例断言恒等式 WACC × V = N、V 最大 ⇔ WACC 最低、V 显示值 = D + S 显示值；8 个组合各有见证；c、r、k、w′ 的说明；整组规则 x1–x5 与 x3′；字段错误 n1–n12 与边界；宽度（各字段两端，最宽金额 24 字符、百分数 6 字符）；随机段 4,000 组的组合与规则计数、显示并列 0、宽度越界 0；D990 四格上界与余量、`NEVER` 对回答全文的检查、中英各 7 句 `best` Claim、样例与 a、c、d 的回答长度与全文。显示值、计数、上界都由 `check()` 锁定。
- 开发者的单测须独立实现，不复制脚本；措辞若改，同步改脚本并重跑。

## 不在范围

- 每股收益无差别点（MA-27）；给定资本结构的加权平均资本成本（MA-23）；现金流量折现企业价值评估（MA-32）；
- MM 理论与权衡理论；息税前利润增长；破产成本与代理成本的建模；账面价值权重；优先股；
- 两个或四个及以上方案；由债务比例推算 β（如哈马达方程）——β 由用户按方案填写；
- 生成凭证、过账；
- MA-23、MA-27、MA-32 页面与契约；共享骨架（只导入）；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1365 | FAMA-99 MA-46 资本结构决策：资本成本比较法与企业价值比较法（S88 ②）（TL 分配编号；题目由 D1363 定，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：息税前利润永续不变、税后利润全部分配；三个债务方案各有债务市场价值、税前债务资本成本与 β；页面按资本资产定价模型算股权资本成本，算股权价值、企业价值与加权平均资本成本；只计算，不过账；不谈每股收益无差别点、MM 理论、权衡理论、破产成本、增长与账面价值；与 MA-23、MA-27、MA-32 划清界线；路由 `/management/capital-structure`，✦ 范围 `capitalStructure`，键前缀 `csd.`，id 前缀 `csd-`，导航在“预算与规划”子组财务杠杆之后，侧栏名“资本结构决策” / “Capital structure decision”，图标“上下叠放的两段竖条与顶端峰值点”（D1292 ③，路径由实现者设计并核对不重复）；样例 MA-46（EBIT 5,000,000，T 25%，Rf 6%，Rm 10%；债务 0 / 10,000,000 / 20,000,000，Kd 0 / 8% / 10%，β 1.20 / 1.30 / 1.80；企业价值 34,722,222.22 / 38,125,000.00 / 37,045,454.55，加权平均资本成本 10.80% / 9.84% / 10.12%，`plan2` / `adds`，高出 3,402,777.78），加入 MA 节已有组“资本结构”（MA-27 之后），MA 组数仍为 21；只有本项合并时样例 93、范围 117、导航 113，与 S88 ① 都合并后 94 / 118 / 114；不加迁移；<br>② **字段**：13 个，均必填，不带符号的两位小数；EBIT 0.01–999,999,999.99、债务 0–999,999,999.99、T 0–50、Rf 0–20、Rm 0–40、Kd 0–30、β 0.01–5.00；写法照 MA-45；<br>③ **计算**：Ks 精确，不导入 MA-23 的 `capmCost`（D1328 先例）；S = (EBIT − D·Kd)(1 − T) ÷ Ks，V = D + S，WACC 按市场价值加权；恒等式 WACC × V = EBIT(1 − T)；bigint / 精确分数，每个显示值只舍入一次（半分远离零；金额与百分数各 2 位）；<br>④ **整组规则**：按序 `market_not_above_risk_free`（Rm ≤ Rf）、`interest_not_below_ebit`（任一方案 D·Kd ≥ EBIT），200 与 `invalid`，模型调用 0 次；<br>⑤ **论断**：`best`（企业价值精确最高的方案 `plan1` / `plan2` / `plan3`，并列为 `tie` 并点名）与 `leverage`（最高企业价值是否超过债务最少的方案：`adds` / `none`，高出额 `leverageGain`），8 个组合各有见证；<br>⑥ **登记顺序** `unequalLifeProjects` → `significantFinancing`（S88 ①）→ `capitalStructure`；目录顺序 “… MA-45 FA-48 MA-46 FA-37”；`catalogue-ma.ts` 只本项改；后合并者 rebase 后逐文件对比接缝、`git grep` 全部计数（含 19 处 `toHaveLength(116)`）按实际值改写；搜索文件按 S85 行动项 5 取最近两个 D1179 有效样本选，不加附加条件（#1248 N6），12 s 为报告线（D1356），PR 写出加入前后耗时；<br>⑦ **页面**：只用共享骨架（D1349），薄包装 `XxxWorkspace` 须说明只渲染 `CalculatorResults`（Backlog 49-3）；三张两列表（每方案一张，各 5 行），表上方税后息税前利润一行；本页不显示列合计，舍入脚注用本书句；390 px 通用规则（D1343 / D1344），首次推送前在窗口内按 Noto Sans SC 量测；样例滚动即停下报 TL/PO，先例（D1350、D1359）只说明做法，不代替批准；<br>⑧ **D990**：结构上界 中 433 / 中 + 原理 575 / 英 753 / 英 + 原理 1,146，余量 54；禁词 23 项覆盖回答全文，页面论断检查只覆盖论断句；合法实测最大值在最终 head 上产出；超过即停下报 PO；<br>⑨ **✦ 在界面上的体现**逐项写入验收（入口、可聚焦的阻断原因、隐私摘要与 `summary` 同步、演示 AI 徽标、教学原理段、服务端白名单与 `invalid`）；<br>⑩ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +49,152 B、chunk ≤ +10,240 B、CSS ≤ +700 B、Companies ≤ +32 B、interpret-panel ≤ +450 B（超出报 TL），其余 ±0；<br>⑪ 独立 QA 需要；D1253 ①② 都适用；可读性为评审项（逐字对照本书，最终 head 上的截图中文 / 红、英文 / 绿）；教学样例 E2E 中文 / 红、英文 / 绿各一；MA 走查在 ③ Backlog 49 之后于 `textbook-walkthrough-ma-gui-2.slow.test.ts` 新建 `walkthrough-ma-17`（D1134）；权重新键按 D821 追加；测试文件 ≤ 250 行，注释行 ≤ 100 列；PR 首次推送即带“## AC / DoD”与“rebase 自查” | 场景 | 本书；`FAMA-99-evidence/`；D1363（S88）；TL 分配；D1349（BL-45）；FAMA-97（D1362，MA-45）；FAMA-65（D1258，MA-27）；FAMA-56（MA-23）；D1328；D1343；D1344；D1356；D1358；D1179；D1324；D1292 ③；D990；D1253；D1134；D821；D685 |
