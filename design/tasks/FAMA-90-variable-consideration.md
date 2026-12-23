# FAMA-90 可变对价：期望值法、最可能发生金额法与限制（FA-44）

- 来源：[S84](S84.md) 有序 Backlog ①（`design/tasks/S84.md:36`）；设计决定 **D1340**（TL 分配编号；题目由 PO 在 S84 定下，设计由 PO 决定，随本书 PR 评审）。样例号 FA-44；任务书号 FAMA-90。题目：CPA《会计》“收入”章的**可变对价**：合同含奖励、折扣、罚款等使对价不确定时，按期望值或最可能发生金额估计可变对价，再以“极可能不会发生重大转回”的金额为限，确定计入交易价格的金额。
- **排期**：一个开发位（[S84](S84.md) 位 B，`design/tasks/S84.md:65`），与 S84 ②（FAMA-91，MA-42 营运资本筹资策略，D1341，位 C）**并行**；两项可同时开发，后合并者 rebase 并按实际值改写计数（见“冲突域”）。③（Backlog 43 → 44，位 A）与本项文件不相交（`design/tasks/S84.md:59`）。
- 基线：main `fb1ceef`（#1220 合并后）；S84 计划随 #1223 合并（`fec9747`）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏按 D1324 判定（gzip Δ ≤ +200 B 且原始 Δ ≤ +600 B，见“性能·预算”）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-90-variable-consideration.md` @ `<main 上的提交>`”（规则 22）。**PR 首次推送时正文就带“## AC / DoD”一节**，逐条列出本书验收 #1–#18，每条写证据或“待窗口”（S82 行动项）。
- 样例按钮统一措辞：“载入教学样例 FA-44” / “Load teaching sample FA-44”。
- 结构照 [FAMA-88](FAMA-88-sale-leaseback.md)（FA-43 售后租回，`packages/web/src/sale-leaseback/`）与 [FAMA-87](FAMA-87-project-sensitivity.md)（MA-40）：不带符号的两位小数字段、整组规则（200 + `invalid`）、至多 4 列的结果表与两个精确论断，本页全都有。**凡本文没写的做法，一律照 FAMA-88 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与 FA 走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason`（`:20`–`:29`）与 `useSampleDeepLink`（`:35`–`:48`）（D1298；FA-43 的写法见 `packages/web/src/sale-leaseback/SaleLeaseback.tsx:12`、`:59` 与 `use-sale-leaseback.ts:5`、`:19`）。`thisMonth` 与 `closedPanel` **只导入，不复制**（`SaleLeaseback.tsx:4`、`:18`、`:81`、`:96`）；**不改** `packages/web/src/ui/this-month.ts` 与 `calculator-page.ts`。
- **登记顺序**：`managerialStatementAnalysis` 是 `fb1ceef` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:467`–`:471`，kind 行 `:469`，数组结尾 `:472`）。本项 `variableConsideration` 追加在它之后，② 的范围再排在本项之后（`design/tasks/S84.md:56`）。② 先合并时，本项 rebase 插到 `managerialStatementAnalysis` 与 ② 之间。
- **与 FA-21、FA-24、FA-43 的主要不同**：
  - **9 个字段**：固定对价、三个可能结果的金额与概率、方法（下拉二选一）、限制上限；金额与概率都是不带符号的两位小数。
  - **结果有两张表**：结果表（3 行 + 合计行，4 列）与摘要表（8 行，2 列）。
  - **2 条整组规则**，依次判定（见“计算”）；命中即 200 + `invalid`，模型调用 0 次。
  - **两个论断**：`constraint`（`binding` / `notBinding`）与 `methodGap`（`expectedHigher` / `mostLikelyHigher` / `equal`）；6 个组合全部可达，各有固定见证；都按**精确值**判定。
  - **舍入差的固定脚注**：结果表三行各自舍入，相加可能与显示的期望值差 0.01（见证 r）。
  - FA-21 只在交易价格已确定时分摊与确认收入，明确不估计可变对价；FA-24 预计负债的“最佳估计数”是负债计量，本页是收入的交易价格，见“与已有页面的区别”。
  - FA-44 加入 FA 节已有的“收入”组（FA-21 之后），**FA 组数不变，仍为 29**。

## PO 已定

以下 4 条由 PO 在本书中定下（D1340），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **页面总是同时显示两种估计**：不论所选方法，摘要表都列出期望值与最可能发生金额，`methodGap` 论断比较两者；“所选估计”一行标明方法。因此整组规则 2 `most_likely_tie` 在两种方法下都判定（x2′）：最大概率由**金额不同**的结果共享时，最可能发生金额不唯一，页面无法显示。金额相同的并列不阻断（l）。
2. **“极可能不会发生重大转回”由用户判断**：本页不评估转回的可能性，用户把判断结果作为“限制上限”输入；计入金额 = min(所选估计, 限制上限)。限制上限恰等于估计额时不受限制（h，`notBinding`）。
3. **舍入差用固定脚注，不显示“差额”行**：合计行显示精确期望值的舍入值，不是三行显示值之和；脚注始终显示，因为随机段中约 32% 的有效组合（1,095 / 3,464）有 0.01 的差（见“论断清单”）。
4. **样例数字**：下表数字由 PO 定下，每个显示值都精确（无舍入）；`binding` 与 `mostLikelyHigher` 同时出现，适合作为讲解主线（期望值低于最可能金额，限制上限又低于期望值）。

## 来由

- **难点**：CPA《会计》“收入”章“确定交易价格”中的可变对价。学生常错在四处：
  1. 两种方法混用：期望值是各可能结果按概率加权的合计（样例 0 × 20% + 100,000 × 30% + 200,000 × 50% = 130,000），最可能发生金额是概率最大的单一结果（200,000）；
  2. 方法的选择：类似合同较多时期望值更能反映对价，可能结果只有两种时用最可能发生金额；本页由用户选择，页面同时给出两者以便对比；
  3. 忽略限制：估计额不能全部计入交易价格，只计入极可能不会发生重大转回的部分（样例 130,000 中只计入 100,000，30,000 暂不计入）；
  4. 把限制理解为另一种估计方法：限制是在估计之后的上限，不改变估计本身（摘要表“所选估计”与“计入交易价格的可变对价”分两行）。
- **现状缺口**：`fb1ceef` 上实跑。
  - P1：`git grep -n -I -e "variable-consideration" -e "variableConsideration" -e "VariableConsideration" -e '"vc\.' -e "vc-" fb1ceef -- packages scripts docs/user` 为 **0 行**；路由、✦ 范围名、文案键前缀 `vc.` 与 id `vc-` 都未被占用。`git grep -n -I -w -e "FA-44" -e "fa44" -e "FAMA-90" -e "D1340" fb1ceef -- packages scripts docs/user` 为 0 行。
  - P1′：`git grep -n -I -e "可变对价" fb1ceef -- packages/core/src/textbook packages/core/src/contracts design/tasks/FAMA-*.md` 只命中 FA-21 任务书 3 行，都是把它列为**不做**的内容：`design/tasks/FAMA-41-revenue-recognition.md:23`“本页不估计可变对价，也不处理其限制”、`:156` 不在范围、`:162` D1103 行；在 `packages scripts docs/user` 中只命中 `packages/web/src/revenue/revenue-recognition-labels.ts:19`（FA-21 页面口径“……本页不估计可变对价；……”）。`期望值法`、`最可能发生金额` 在 `packages scripts docs design` 中 **0 行**。
  - P1″：`期望值` 在 `packages/core/src` 中只命中 `packages/core/src/contracts/option-valuation-claim-text.ts`（期权估值）；设计文档中另见 `design/tasks/FAMA-48-provisions.md:13`（预计负债最佳估计数的口径）。都不是收入的交易价格。
  - P2：✦ 范围 108 个（`git --no-pager grep -c "kind: z.literal(" fb1ceef -- packages/core/src/contracts/ai-interpret.ts`）、导航 104 个入口（`git --no-pager grep -c "{ to: " fb1ceef -- packages/web/src/app/navigation.ts`）、样例 84 个（`packages/infra/test/http/demo-textbook.test.ts:201`）；迁移末号 039。
- **与已有页面的区别**：都不改。
  - **FA-21 收入确认五步法**（`#/revenue-recognition`，`docs/user/ledger.md:188`；任务书 `design/tasks/FAMA-41-revenue-recognition.md`）在交易价格**已确定**后分摊到履约义务并确认收入，页面口径写明交易价格由用户在页外确定、不估计可变对价（`packages/web/src/revenue/revenue-recognition-labels.ts:19`）。本页正是这一步之前的“确定交易价格”：只算交易价格，不分摊、不确认。两页同在“收入”组，本页可作 FA-21 的前置练习。
  - **FA-24 预计负债**（`#/provisions`，`design/tasks/FAMA-48-provisions.md:13`）的最佳估计数也有“大量同类事项按期望值、单一事项按最可能结果”的口径，且最可能结果不唯一时阻断（`packages/core/src/contracts/provisions-calc.ts:61`–`:71`；`docs/user/ai.md:72`）。不同处：那是或有事项的**负债**计量，期望值在计算中即舍入到分（`provisions-calc.ts:66`–`:67`），并列一律阻断，没有限制上限；本页是收入的**交易价格**，期望值保持精确，只在显示时舍入，金额相同的并列不阻断，并有“极可能不会重大转回”的限制。
  - **期权估值**（`packages/core/src/contracts/option-valuation-claim-text.ts`）的“期望值”是二叉树的风险中性期望，题目无关。
  - FA-43 售后租回（`docs/user/ledger.md:398`）是本书的结构样板，题目无关。

## 设计

### 口径（页面固定说明）

- 本页由固定对价、至多三个可能结果的可变对价金额与概率，按所选方法（期望值法或最可能发生金额法）估计可变对价，再以用户输入的限制上限为限，确定计入交易价格的可变对价与交易价格。
- **教学简化**：固定说明逐条写出。
  1. 可能结果至多三个；结果少于三个时，多余的一行填金额 0、概率 0；
  2. 各结果的概率由用户输入，三个概率之和须为 100%；
  3. “极可能不会发生重大转回”的判断由用户作出，以“限制上限”输入，本页不评估转回的可能性；
  4. 金额都不为负：奖励记为较高的结果，折扣、罚款记为较低的结果（如“不获奖励”记为 0），不输入负数；
  5. 本页只确定交易价格，不分摊到履约义务、不确认收入（见收入确认五步法页），也不生成凭证；
  6. 每个值由精确值各自舍入一次，结果表各行相加可能与显示的期望值相差 0.01；论断按精确值判定：估计额精确值略高于限制上限时，“受限制未计入的金额”可能显示 0.00 而仍判为受限制。
- 只计算，不读账，不生成凭证。

### 输入（9 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| F | `fixedConsideration` | 固定对价 | Fixed consideration | 0.00–999,999,999.99 |
| v1 | `amount1` | 可能结果 1 的可变对价金额 | Outcome 1 amount | 0.00–999,999,999.99 |
| p1 | `probability1` | 概率（%） | Probability (%) | 0.00–100.00 |
| v2 | `amount2` | 可能结果 2 的可变对价金额 | Outcome 2 amount | 0.00–999,999,999.99 |
| p2 | `probability2` | 概率（%） | Probability (%) | 0.00–100.00 |
| v3 | `amount3` | 可能结果 3 的可变对价金额 | Outcome 3 amount | 0.00–999,999,999.99 |
| p3 | `probability3` | 概率（%） | Probability (%) | 0.00–100.00 |
| m | `method` | 估计方法 | Method | `expectedValue` 期望值法 / Expected value；`mostLikely` 最可能发生金额法 / Most likely amount |
| C | `constraintAmount` | 限制上限（极可能不会发生重大转回的金额） | Constraint limit | 0.00–999,999,999.99 |

- 页面顺序同上；每个结果的金额与概率在同一行（字段组“可能结果 1/2/3” / “Outcome 1/2/3”）。三个概率字段可见标签相同，**✦ 原因与字段错误的点名**（D1280 ②）用带序号的名称“可能结果 n 的概率（%）” / “Outcome n probability (%)”，保证点名唯一；评审若认为应改可见标签，由 PO 定。
- 8 个数值字段都是 `decimal`，至多 2 位小数，不带符号。先 trim 再查长度（20 字符规则）、正则、`required` → `invalid` → `out_of_range` 的判定顺序，**都照 MA-40** `packages/core/src/contracts/project-sensitivity-fields.ts`（`hundredths` 导入 `:2`，定义在 `packages/core/src/contracts/job-costing-field-rule.ts:6`；错误码 `:43`，`MAX_TEXT` `:50`，trim `:52`，正则 `:59`，判定函数 `:67`–`:78`）；本页没有整数字段，不要 `whole`。`-0`、`25%`、`1e3` 为 `invalid`；`" 0100.5 "` 合法，规范值 100.50。
- `method` 是原生下拉框，照 FA-40（`packages/web/src/fair-value-measurement/fair-value-measurement-inputs.tsx:37`–`:60`，注释 `:38`–`:39`）：页面上始终持有两个选项之一，空表单默认 `expectedValue`，所以页面不会出现方法的字段错误。线上 schema 先 trim：空为 `required`，不是两个值之一为 `invalid`（n9、n10）；`" mostLikely "` 合法。
- **字段错误用例**：

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 固定对价清空 | `required`（✦ 点名“固定对价”） |
| n2 | 可能结果 1 的金额填三个空格 | `required`（trim 后为空） |
| n3 | 可能结果 2 的金额 = `-1` | `invalid`（不带符号） |
| n4 | 可能结果 1 的概率 = `12.345` | `invalid`（✦ 点名“可能结果 1 的概率（%）”） |
| n5 | 限制上限 = `1e3` | `invalid` |
| n6 | 可能结果 3 的金额 = 21 个 `1` | `invalid`（超过 20 字符） |
| n7 | 可能结果 2 的概率 = `100.01` | `out_of_range`（上限 100.00） |
| n8 | 固定对价 = `1000000000` | `out_of_range`（上限 999,999,999.99） |
| n9 | 方法 = `median`（线上） | `invalid` |
| n10 | 方法 = 空（线上） | `required` |

### 计算

金额以分的 bigint、概率以 0.01% 的 bigint 计算，期望值保持精确分数；每个显示值只在显示时舍入一次（半分远离零，复用 `packages/core/src/contracts/exact-decimal.ts:5` 的 `roundedUnits` 与 `:14` 的 `fixed`）。

1. 加权额 wₙ = vₙ × pₙ ÷ 100%（n = 1、2、3，精确）；期望值 E = w₁ + w₂ + w₃（精确）。
2. 最可能发生金额 M = 概率最大的结果的金额（整组规则 2 保证唯一）。
3. 所选估计 X = E（`expectedValue`）或 M（`mostLikely`）。
4. 计入交易价格的可变对价 included = min(X, C)；受限制未计入的金额 constrained = X − included；交易价格 T = F + included。
5. 两种方法的差 G = |E − M|（只在 `methodGap` 句中出现）。

- **整组规则**：依次判定，命中第一条即停；200 + `invalid` 带规则码，模型调用 0 次。
  1. `probability_sum`：p₁ + p₂ + p₃ ≠ 100.00%；
  2. `most_likely_tie`：概率最大的结果不止一个，且其中有金额不同的结果（不论所选方法，见“PO 已定”1）。
- 宽度：T 至多 1,999,999,999.98（16 字符，见证 w）；其余金额至多 14 字符；概率至多 6 字符（`100.00`）。

### 样例 FA-44

题面（`core/src/textbook/fa44-variable-consideration.ts` 的 `story`）：某公司与客户签订设备安装合同，固定对价 1,000,000 元；若提前完工可获奖励。企业估计：不获奖励（0）概率 20%，奖励 100,000 概率 30%，奖励 200,000 概率 50%。企业有大量类似合同，选用期望值法；企业判断极可能不会发生重大转回的金额为 100,000 元。

输入：F 1,000,000；v₁ 0、p₁ 20；v₂ 100,000、p₂ 30；v₃ 200,000、p₃ 50；方法 `expectedValue`；C 100,000。

**结果表**（列头 结果 / 金额 / 概率（%） / 金额 × 概率；英文 Outcome / Amount / Prob. (%) / Weighted）：

| 结果 | 金额 | 概率（%） | 金额 × 概率 |
| --- | --- | --- | --- |
| 可能结果 1 | 0.00 | 20.00 | 0.00 |
| 可能结果 2 | 100,000.00 | 30.00 | 30,000.00 |
| 可能结果 3 | 200,000.00 | 50.00 | 100,000.00 |
| 合计：期望值 |  |  | 130,000.00 |

- 行名“可能结果 n” / “Outcome n”；合计行“合计：期望值” / “Total: expected value”，“金额 × 概率”格显示精确 E 的舍入值（不是三行显示值之和），金额与概率两格留空。

**摘要表**（列头 项目 / 金额；英文 Item / Amount）：

| 项目 | 金额 |
| --- | --- |
| 期望值 | 130,000.00 |
| 最可能发生金额 | 200,000.00 |
| 所选估计（期望值法） | 130,000.00 |
| 限制上限 | 100,000.00 |
| 减：受限制未计入的金额 | 30,000.00 |
| 计入交易价格的可变对价 | 100,000.00 |
| 加：固定对价 | 1,000,000.00 |
| **交易价格** | **1,100,000.00** |

- 英文行名依次为 Expected value；Most likely amount；Chosen estimate ({method})；Constraint limit；Less: constrained amount；Variable consideration included；Add: fixed consideration；Transaction price。“所选估计”括号内为方法名（中文“期望值法”/“最可能发生金额法”，英文 “expected value” / “most likely amount”）。
- 扣减与加回行带“减：”/“加：”、“Less:”/“Add:”，与 FA-43、MA-41 的“减：”写法一致（S81 回顾）；“减：”一行从所选估计中扣除，“加：”一行加到计入额上得交易价格。
- 论断：`constraint = binding`（C 100,000 < X 130,000）；`methodGap = mostLikelyHigher`（M 200,000 > E 130,000，差 70,000.00）。样例每个显示值都等于精确值。

### 对照用例

只改所列字段，其余同样例；数值都由复算脚本逐值断言（结果表三行、E、M、X、计入、未计入、T、G 与两个论断）：

| # | 改动 | E / M / X | 计入 / 未计入 | 交易价格 | 论断 |
| --- | --- | --- | --- | --- | --- |
| a | C 150,000 | 130,000.00 / 200,000.00 / 130,000.00 | 130,000.00 / 0.00 | 1,130,000.00 | `notBinding` / `mostLikelyHigher` |
| b | 方法 `mostLikely`，C 300,000 | 130,000.00 / 200,000.00 / 200,000.00 | 200,000.00 / 0.00 | 1,200,000.00 | `notBinding` / `mostLikelyHigher` |
| c | 方法 `mostLikely` | 130,000.00 / 200,000.00 / 200,000.00 | 100,000.00 / 100,000.00 | 1,100,000.00 | `binding` / `mostLikelyHigher` |
| d | 概率 50 / 30 / 20 | 70,000.00 / 0.00 / 70,000.00 | 70,000.00 / 0.00 | 1,070,000.00 | `notBinding` / `expectedHigher`（差 70,000.00） |
| e | 概率 50 / 30 / 20，C 50,000 | 70,000.00 / 0.00 / 70,000.00 | 50,000.00 / 20,000.00 | 1,050,000.00 | `binding` / `expectedHigher` |
| f | 概率 0 / 0 / 100 | 200,000.00 / 200,000.00 / 200,000.00 | 100,000.00 / 100,000.00 | 1,100,000.00 | `binding` / `equal` |
| g | 概率 0 / 0 / 100，C 200,000 | 200,000.00 / 200,000.00 / 200,000.00 | 200,000.00 / 0.00 | 1,200,000.00 | `notBinding` / `equal` |
| h | C 130,000（恰等于估计额） | 130,000.00 / 200,000.00 / 130,000.00 | 130,000.00 / 0.00 | 1,130,000.00 | `notBinding` / `mostLikelyHigher` |
| k | C 0 | 130,000.00 / 200,000.00 / 130,000.00 | 0.00 / 130,000.00 | 1,000,000.00 | `binding` / `mostLikelyHigher` |
| z′ | v₂ 100,000.01，C 130,000 | 130,000.00 / 200,000.00 / 130,000.00 | 130,000.00 / 0.00 | 1,130,000.00 | `binding` / `mostLikelyHigher` |
| r | v₁ 0.01 p₁ 50，v₂ 0.01 p₂ 50，v₃ 0 p₃ 0，C 1,000 | 0.01 / 0.01 / 0.01 | 0.01 / 0.00 | 1,000,000.01 | `notBinding` / `equal` |
| l | v₂ 200,000，概率 20 / 40 / 40，方法 `mostLikely`，C 300,000 | 160,000.00 / 200,000.00 / 200,000.00 | 200,000.00 / 0.00 | 1,200,000.00 | `notBinding` / `mostLikelyHigher`（差 40,000.00） |
| o | 金额全为 0，F 0，C 0 | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 | 0.00 | `notBinding` / `equal` |
| x1′ | p₁ 19.99，p₃ 50.01 | 130,020.00 / 200,000.00 / 130,020.00 | 100,000.00 / 30,020.00 | 1,100,000.00 | `binding` / `mostLikelyHigher`（差 69,980.00） |
| x2″ | 概率 100 / 0 / 0，方法 `mostLikely` | 0.00 / 0.00 / 0.00 | 0.00 / 0.00 | 1,000,000.00 | `notBinding` / `equal` |
| w | F 999,999,999.99，v₁ 999,999,999.99 p₁ 100，p₂ p₃ 0，C 999,999,999.99 | 999,999,999.99 ×3 | 999,999,999.99 / 0.00 | 1,999,999,999.98 | `notBinding` / `equal` |

- **a–g** 是 6 个论断组合的见证（样例另为 `binding` × `mostLikelyHigher`）。
- **h**：C = X 的边界，判 `notBinding`（不受限制）。**k**：限制上限为 0，全部不计入。
- **z′**：v₂ 加 0.01 后 E 精确为 130,000.003，显示 130,000.00；“减：受限制未计入的金额”精确 0.003，显示 0.00，但精确 C < X，判 `binding`。`binding` 句因此写“0.00 暂不计入”，读者凭口径第 6 条理解。
- **r**：结果表三行 0.01 + 0.01 + 0.00 = 0.02（每行精确 0.005 舍入为 0.01），合计行显示 E 0.01，舍入脚注的见证。
- **l**：概率并列最大（40%）的两个结果金额相同（200,000），最可能发生金额唯一，不阻断。
- **整组规则**：

| # | 改动 | 结果 |
| --- | --- | --- |
| x1 | p₃ 49.99（合计 99.99%） | `probability_sum` |
| x1′ | p₁ 19.99、p₃ 50.01（合计 100%） | 不阻断（见上表） |
| x2 | 概率 20 / 40 / 40，方法 `mostLikely`（40% 并列，金额 100,000 与 200,000） | `most_likely_tie` |
| x2′ | 同 x2，方法 `expectedValue` | `most_likely_tie`（PO 已定 1） |
| x2″ | 概率 100 / 0 / 0，方法 `mostLikely` | 不阻断（见上表） |
| x1+x2 | 概率 30 / 40 / 40（合计 110% 且并列） | 只报 `probability_sum` |

### 宽度

- 金额列最宽 16 字符（T `1,999,999,999.98`，w），其余金额 14 字符，概率 6 字符（`100.00`）；样例与 a–z′ 中最宽金额 12 字符。
- 结果表 4 列、摘要表 2 列。**390 px 下，中英文的样例上两张表都不得横向滚动**；w 上摘要表不得横向滚动，4 列结果表的列头可在词间换行（值单元格仍不换行），仍放不下时只允许它在 `scroll-hint` 容器内横向滚动，页面本身不得溢出（D1343，修订原“w 上两张表都不得横向滚动，否则停下报 PO”）；不缩短行名、列头或文案，不改字号。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/variable-consideration-claims.ts`） |
| --- | --- | --- |
| `constraint` | `binding` / `notBinding` | 精确 C < X 为 `binding`；C ≥ X 为 `notBinding` |
| `methodGap` | `expectedHigher` / `mostLikelyHigher` / `equal` | 精确 E 与 M 比较 |

随机段计数（4,000 组，种子 90）：`binding` × `expectedHigher` 893 / `mostLikelyHigher` 649 / `equal` 1；`notBinding` × `expectedHigher` 1,201 / `mostLikelyHigher` 713 / `equal` 7；整组规则 `probability_sum` 410、`most_likely_tie` 126。结果表显示差分布（三行之和 − 显示的 E）：−0.01 有 500 组、0 有 2,369 组、+0.01 有 595 组；没有 ±0.02；宽度越界 0 组。随机段只证明可达取值与界值；`equal` 的组合由固定见证 f、g 覆盖。

### 三端措辞

- **说**：本页实际填入的 9 个值（事实句）；期望值、最可能发生金额与所选估计（方法句）；`constraint` 与 `methodGap` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**：演示回答、AI 指令都禁止；本页 `NEVER` 清单。分录；“一定”“保证”；“应当”“建议”（不替用户选方法、不评价“极可能”的判断）；单独售价、履约进度、收入确认时点（FA-21 的内容）。复算脚本对 2 种方法 × 6 个组合 × 中英全文（教学开）检查清单词 0 处：`分录`、`一定`、`保证`、`应当`、`建议`、`单独售价`、`履约进度`、`收入确认时点`、`journal`、`guarantee`、`should`、`recommend`、`stand-alone selling price`、`progress`。

### Claim 渲染清单

句子在 `core/src/contracts/variable-consideration-claim-text.ts`（照 `sale-leaseback-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama90.py` 的 `CONSTRAINT`、`GAP`），实现须逐字一致：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| constraint = binding | 估计额 {X} 高于限制上限 {C}：只把 {inc} 计入交易价格，{exc} 暂不计入，交易价格为 {T}。 | The estimate {X} exceeds the constraint limit {C}: only {inc} enters the transaction price, {exc} stays out, and the price is {T}. |
| constraint = notBinding | 估计额 {X} 不高于限制上限 {C}：全部计入交易价格，交易价格为 {T}。 | The estimate {X} is within the constraint limit {C}: all of it enters the transaction price, which is {T}. |
| methodGap = expectedHigher | 期望值高于最可能发生金额，两种方法的估计相差 {G}。 | The expected value exceeds the most likely amount by {G}. |
| methodGap = mostLikelyHigher | 最可能发生金额高于期望值，两种方法的估计相差 {G}。 | The most likely amount exceeds the expected value by {G}. |
| methodGap = equal | 期望值与最可能发生金额相等，两种方法的估计相同。 | The expected value equals the most likely amount, so both methods give the same estimate. |

- **方法句 METHOD**：回答中在事实句之后；页面在摘要表中已有这些值，不重复。中文“期望值 {E}，最可能发生金额 {M}，按所选方法估计的可变对价为 {X}。”；英文“Expected value {E}; most likely amount {M}; the chosen method estimates {X}.”
- **方法名 METHOD_NAME**：`expectedValue` 中文“期望值法”、英文 “expected value”；`mostLikely` 中文“最可能发生金额法”、英文 “most likely amount”。
- 页面顺序：摘要表下依次为 `constraint` 句 → `methodGap` 句 → 舍入脚注 → 固定说明（口径 6 条）。
- **舍入脚注**：键 `vc.rounding`，始终显示。“各值由精确值分别舍入，结果表各行相加可能与显示的期望值相差 0.01。” / “Each value is rounded from its exact value, so the shown rows may differ from the shown expected value by 0.01.”
- 占位：金额 2 位小数、分组千位；{G} = |E − M| 的舍入值，在 `equal` 句中不出现。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 合同中的奖励、折扣、罚款等使对价金额不确定时，企业按期望值或最可能发生金额估计可变对价。 | When bonuses, discounts or penalties make the amount uncertain, variable consideration is estimated by the expected value or the most likely amount. |
| 2 | 期望值是各可能结果按概率加权的合计，适用于类似合同较多的情形；最可能发生金额适用于可能结果只有两种的情形。 | The expected value weights each outcome by its probability and suits many similar contracts; the most likely amount suits a contract with only two possible outcomes. |
| 3 | 计入交易价格的可变对价，以极可能不会发生重大转回的金额为限，这一判断由企业作出。 | Variable consideration enters the transaction price only up to the amount that is highly probable not to reverse significantly; the entity makes that judgement. |

### 结果 JSON 与 ✦ `variableConsideration`

- **新范围** `variableConsideration`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `managerialStatementAnalysis`（`:467`–`:471`，数组结尾 `:472`）之后，注释照写为 `// FAMA-90 (D1340): FA-44's nine variable-consideration inputs; the server swaps in its schema.`。本项合并后 `kind: z.literal(` 比合并时 base 多 1（只有本项时 **109**，①② 都合并后 **110**）。回答上限 1200 字符（`:482`）。
- **线上 `input`**：`core/src/contracts/variable-consideration-schema.ts`，恰好 9 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误（n1–n10）→ 400，模型调用 0 次。**整组规则命中 → 200 与 `invalid`（带规则码），模型调用 0 次**，照 FA-43（`packages/infra/test/http/ai-interpret-fa-s83-sale-leaseback-rules.test.ts`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 8 键：`expectedValue`、`mostLikely`、`estimate`、`included`、`constrained`、`transactionPrice`（6 个两位小数字符串）；`weighted`（恰好 3 键 `outcome1`、`outcome2`、`outcome3`，两位小数字符串，即结果表三行）；`claims`（恰好 2 键 `constraint`、`methodGap`，都是字符串）。9 个输入只在 `input` 中。
- **演示回答**：`infra/src/demo-ai-variable-consideration.ts`，照 `packages/infra/src/demo-ai-sale-leaseback.ts`。开头句与 FA-43 逐字相同（`:17`–`:20`）；正文 = 开头句 + 事实句 + 方法句 + `constraint` Claim + `methodGap` Claim；教学开关开时追加 `"\n\n" + 原理段`。中文句间不加分隔，英文句间一个空格（`:53`，拼接见 `:81`–`:86`）。
  - 事实句：中文“固定对价 {F}；可能结果 {v1}（{p1}%）、{v2}（{p2}%）、{v3}（{p3}%）；方法：{m}；限制上限 {C}。”；英文“Fixed consideration {F}; outcomes {v1} ({p1}%), {v2} ({p2}%), {v3} ({p3}%); method: {m}; constraint limit {C}.”（金额分组千位、两位小数；概率两位小数；{m} 为方法名。）
  - 原理段：“会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句（以空格相接）+ “ Nothing is posted.”（照 `demo-ai-sale-leaseback.ts:56`–`:59`）。
  - 长度（中文 + 原理 / 英文 + 原理）：样例 **464** / **1,079**；c 469 / 1,084；d 429 / 1,037；g 428 / 1,071。全文见复算输出。样例中文回答（教学开）：“演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。固定对价 1,000,000.00；可能结果 0.00（20.00%）、100,000.00（30.00%）、200,000.00（50.00%）；方法：期望值法；限制上限 100,000.00。期望值 130,000.00，最可能发生金额 200,000.00，按所选方法估计的可变对价为 130,000.00。估计额 130,000.00 高于限制上限 100,000.00：只把 100,000.00 计入交易价格，30,000.00 暂不计入，交易价格为 1,100,000.00。最可能发生金额高于期望值，两种方法的估计相差 70,000.00。”+ `"\n\n"` +“会计原理：合同中的奖励、折扣、罚款等使对价金额不确定时，企业按期望值或最可能发生金额估计可变对价。期望值是各可能结果按概率加权的合计，适用于类似合同较多的情形；最可能发生金额适用于可能结果只有两种的情形。计入交易价格的可变对价，以极可能不会发生重大转回的金额为限，这一判断由企业作出。本页只计算，不记账。”
- **D990**：
  - 登记照 FA-43（同一批文件，按“登记顺序”追加）；新文件 `infra/test/support/demo-answer-cases-variable-consideration.ts`（照 `demo-answer-cases-sale-leaseback.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–k、z′、r、l、o、x1′、x2″、w；断言覆盖 6 个组合 × 2 种方法。
  - **搜索清单**：按 D1342（修订 D1339，`design/tasks/S84.md:57`），本项把 `"variableConsideration"` **追加在 `slow3` 末尾**（`packages/infra/test/support/demo-answer-search-scopes.ts:802`–`:811`，末项 `"fairValueMeasurement"` `:810` 之后、`],` `:811` 之前），由 `packages/infra/test/demo-ai-answer-search-slow-3.test.ts` 搜索；② 放 `slow2`，与本项不共用文件。
    - **依据**：`:775`–`:777` 的注释“A new scope joins the file that takes the least time; a file past 12 s is reported before anything else joins it”，且只用 `ci.yml` test shards 的有效计时（D1179）。最新的 D1179 有效 CI 样本：`slow-1` 9.35 / 11.29 s，`slow-2` 5.19 / 5.11 s，`slow-3` 5.22 / 4.93 s（CI 51394958533 与 51387357654）。有效样本的排序在各次 run 之间会变，以后都按加入当时最新的有效样本判定（D1342）。分片权重均值不作依据（TL 裁定）。
    - **加入前检查**：在实际 base 上取 `slow-3` 最近的有效 CI 计时；已超过 12 s 即**停下报 TL/PO**，不加入。
    - **PR 写出** `demo-ai-answer-search-slow-3.test.ts` 在加入前后的 CI 耗时（按 D1179 有效样本）。
    - **不放入 `slower`（`:761` 起）或 `slowest`（`:759`）**。
  - **结构上界**：2 种方法 × 6 个组合 × 中英 × 教学开关，每个占位取最宽：金额 `999,999,999.99`（14 字符）、交易价格 `1,999,999,999.98`（16）、概率 `100.00`（6），方法名取较长者：中文 379 / 中文 + 原理 533 / 英文 650 / **英文 + 原理 1,169**；中文最宽组合为 `mostLikely` / `binding` / `mostLikelyHigher`，英文为 `mostLikely` / `binding` / `equal`；上限 1200，**余量 31**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量 31：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不得截断回答、缩短措辞或放宽上限（S82 行动项）。
- **登记**：与 FAMA-89 同一批文件，按“登记顺序”追加在 `managerialStatementAnalysis` 之后：`core/src/contracts/ai-interpret-request.ts`（`:86`、`:239`、`:404`–`:407` 之后）、`core/src/application/ai-interpret-scopes/registry.ts`（`:137`、`:363`）、`request-scope.ts`（`:154`）、`calculator-instructions.ts`（`:69`、`:149`）、`contexts.ts`（`:119`）、`ai-interpret-scopes/index.ts`（`:119`、`:266`）、`core/src/application/index.ts`（`:167`）、`infra/src/demo-ai-interpret.ts`（`:98`、`:243`）、`infra/test/support/demo-answer-cases.ts`（`:76`、`:166`）、`web/src/ai-interpret/interpret-labels-calculators.ts`（`:74`、`:158`、`:241`）。contracts 子路径三处同 FAMA-89（`packages/core/package.json:231`–`:232`、`packages/core/test/package-exports.test.ts:234`–`:235`、`scripts/check-boundaries-data.mjs:275`–`:276` 与 `:491`–`:492` 的 MSA 项之后），新子路径为 `variable-consideration`、`variable-consideration-claims`、`variable-consideration-schema`。`docs/user/ai.md` 在售后租回行（`:122`）之后加一行（写明 9 个 `input` 键、2 条整组规则返回 200 与 `invalid`、与 FA-21 的区别、范围总数）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/variable-consideration/VariableConsideration.tsx`（文件拆分照 `web/src/sale-leaseback/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`use-`、`.css`；本页无分录表）。结果区标题用 `vc.results`“计算结果” / “Results”，`id="vc-results"`（D1313 ②，单词 id；照 `SaleLeaseback.tsx:89`–`:91`）。结果区：
  1. 四列表“可能结果” / “Outcomes”：结果 / 金额 / 概率（%） / 金额 × 概率；3 行 + 合计行，见“样例 FA-44”。
  2. 两列表“交易价格” / “Transaction price”：项目 / 金额；8 行，见“样例 FA-44”。
  3. 表下 `constraint` 句、`methodGap` 句、舍入脚注，再是固定说明（口径 6 条）。
  - 整组规则命中时不显示两张表，只显示 `vc.rule.<code>` 的说明；字段有问题时照 FA-43 只报字段。
- **整组规则文案**：新键，句式照 `slb.rule.*`，`packages/web/src/sale-leaseback/sale-leaseback-labels.ts:39`–`:44`，`-labels-en.ts:36`–`:41`。
  - `vc.rule.probability_sum`：“三个可能结果的概率之和不等于 100%，先修改输入” / “The three probabilities do not add up to 100%; change the inputs”
  - `vc.rule.most_likely_tie`：“概率最大的结果不止一个且金额不同，最可能发生金额不唯一，先修改输入” / “More than one outcome with different amounts has the largest probability, so the most likely amount is not unique; change the inputs”
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读可变对价” / “Interpret the variable consideration”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因（`SaleLeaseback.tsx:104`），**不手写 `disabled`**。原因顺序照 FA-43：

  ```text
  vc.pending（解读中） → 有结果则无原因 → 整组规则命中则 vc.outOfScope → firstFieldReason(state, t, "vc")（vc.fixField / vc.missingField）
  ```

  `vc.pending`、`vc.outOfScope`、`vc.fixField`、`vc.missingField`、`vc.stale`、`vc.issue.required`、`vc.issue.invalid`、`vc.issue.range` 的中英文逐字照 FA-43 的 `slb.*` 同名键（`sale-leaseback-labels.ts:31`–`:38`，`-labels-en.ts:28`–`:35`）。
- **换公司重置**：共享 `useResetOnCompanyChange`（`SaleLeaseback.tsx:81`）；自有延迟加载往返用例 `packages/web/test/variable-consideration-loading.test.tsx`（照 `sale-leaseback-loading.test.tsx`）。
- **让回答过时的入口**：8 个数值字段中任一值的规范值或有效性变化；切换方法；切换公司；载入样例或 `?sample=FA-44`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 方法 + 8 个数值字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：C 由 `100000` 改为 `100000.00` 或 `0100000` → 不过时；C 改为 `100,000` → 过时（`invalid`）；p₂ 改为 `-30` → 过时（`invalid`）。
  - **合法修改**：方法改为 `mostLikely`（c）→ 所选估计变为 200,000.00、未计入 100,000.00；C 改为 150,000（a）→ `constraint` 变为 `notBinding`；p₃ 改为 49.99（x1）→ 整组规则，✦ 原因 `vc.outOfScope`。
  - **第 i 行**：有回答且面板打开时清空 C：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“限制上限（极可能不会发生重大转回的金额）”。
- **Tab 顺序**：F、v₁、p₁、v₂、p₂、v₃、p₃、方法、C、“载入教学样例 FA-44”、✦，由组件测试断言。方法下拉框用方向键切换。
- **输入方式**：8 个数值字段都为 `inputMode="decimal"`，由组件测试逐字段断言。
- **规则 28 布局**：照 FA-43；两张表按 w 验证（见“宽度”的停下条件）。
- **红绿主题**：本页没有负数；不用颜色区分论断取值；颜色只取主题变量。
- **菜单搜索别名**：不加（不改 `packages/web/src/app/nav-aliases.ts`）；nav-search ±0。
- **导航**：`packages/web/src/app/navigation.ts` “财务会计专题”（`shell.nav.topics`，`:69`）的“收入、所得税与坏账”子组（`shell.nav.revenueTax`，`:120`）在 `{ to: "/revenue-recognition" }`（`:122`）之后、`"/deferred-tax"`（`:123`）之前加 `{ to: "/variable-consideration" }`：紧跟同章的收入确认五步法。侧栏名 `shell.variableConsideration`：“可变对价” / “Variable consideration”（`packages/web/src/ui/labels.ts` 中文 `:89`、英文 `:257` 的 `shell.revenueRecognition` 之后）。② 的导航在 MA 侧，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/revenue-recognition"`（`:118`，五级台阶）之后、`"/deferred-tax"`（`:119`）之前加 `"/variable-consideration"`，路径（“三柱与封顶线”：三根高低不同的柱子是三个可能结果，横线是限制上限，最高的柱子越过横线）：

  ```text
  M4 20h16M7 20v-5M12 20v-9M17 20v-14M3 9h18
  ```

  42 字符。已核对 `icons.tsx` 与 `design/tasks/UI-23-evidence/nav-icons.json`（`fb1ceef`）中没有这条路径，也没有 `M3 9h18`；以 `M4 20h16` 开头的只有可持续增长率（`icons.tsx:166`，折线，形状不同）。`nav-icons.json` 在 revenue-recognition 项（`:272`–`:275`）之后、deferred-tax 项（`:276`）之前同步加该键（`meaning`：“三柱与封顶线 = 可能结果与限制上限的可变对价”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`design/tasks/UI-23-site-and-nav-icons.md:170`，序号 121）之后追加一行并注明“FAMA-90 追加”，计数行（`:172`）同步改写为菜单项 105、共 122 项（与 ② 都合并时按实际行号与计数）。**若实现者或 QA 认为它在 16 px 下与其他柱状图标不易区分，停下报 PO 换图，不自行改。**

### D1253 自查（两项都适用）

- **往返**：照 FAMA-88“D1253 自查”的冷路径与已加载路径；清空的字段改为 C。
- **窄屏**：390 px，中、英各一次，用 w（交易价格 16 字符）、样例与 n4（p₁ = `12.345`）。量测项照 FAMA-88：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Constraint limit”，最长行名 “Variable consideration included”，最长列头 “Prob. (%)”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、**样例上两张表都不出现横向滚动，w 上只有结果表可在 `scroll-hint` 容器内横向滚动（D1343）**、`document.documentElement.scrollWidth ≤ 390`；n4 量阻断原因“先修正“可能结果 1 的概率（%）”。”在 ✦ `title` 与页面说明中一致；x1 量整组规则说明与 ✦ 原因“不在本页范围，先修改输入”一致；两句论断与舍入脚注不横向溢出。PR 附量测值。

### 端到端场景

- **教学样例 E2E**：验收 #9。新慢测 `packages/infra/test/http/textbook-sample-fa44-gui.slow.test.ts`（照 `textbook-sample-fa43-gui.slow.test.ts`），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司后进公司页，样例目录 FA 节“收入”组的 FA-44 行（FA-21 之后）“打开”；落在 `#/variable-consideration`，9 个字段已填好、方法为期望值法，地址里已没有 `sample`。
  2. 结果表三行 0.00 / 30,000.00 / 100,000.00、合计行 130,000.00；摘要表 8 行与样例逐值相符（含“减：受限制未计入的金额”30,000.00 与交易价格 1,100,000.00）；`binding`、`mostLikelyHigher` 的本语言句子；舍入脚注可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **130,000.00、200,000.00、100,000.00、1,100,000.00**，含方法句与两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：C 改为 `150000`（a）：交易价格 1,130,000.00，`constraint` 变为 `notBinding` 的本语言句子；再开 ✦，回答引用 **1,130,000.00**。再载入样例后概率改为 50 / 30 / 20（d）：期望值 70,000.00、最可能发生金额 0.00，论断变为 `notBinding` 与 `expectedHigher`；再开 ✦，回答引用 **70,000.00** 与 **1,070,000.00**。
  5. **整组规则阻断**：再载入样例后 p₃ 改为 `49.99`（x1）：两张表消失，显示“三个可能结果的概率之和不等于 100%，先修改输入”；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **点名字段**：p₃ 改回 `50` 后清空 C：原因变为“还缺“限制上限（极可能不会发生重大转回的金额）”……”；C 补回后 p₁ 改为 `12.345`（n4）：原因变为“先修正“可能结果 1 的概率（%）”。”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts`）与 `expectNoOverflow`。
- **GUI 走查慢测**：`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`，`fb1ceef` 上 178 行。新增 `infra/test/support/textbook-walkthrough-fa44.ts`（照 `textbook-walkthrough-fa43.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa43` 导出（`:53`）之后导出 `walkFa44`；按 D1134 新建用例 **`walkthrough-fa-9`**，标题 “FA-44, FA-2”，放在 `walkthrough-fa-8`（`:173`–`:178`）之后，并把 `fillFa2`（`:177`）移入新用例、`walkthrough-fa-8` 标题改为 “FA-43”（D1134“新 FA 样例放在最后一个用例的末尾、FA-2 之前”，照 FAMA-88 对 fa-8 的做法）；文件头 FAMA-88 说明（`:30`）之后加一行 FAMA-90 说明。步骤（只用键盘）：打开 FA-44 → 核对两张表的期望值、计入额与交易价格 → ✦ 回答 → 方法改为最可能发生金额法（c）→ 再载入样例并改 C 150000（a）→ 再载入样例并改 p₃ 49.99（x1）→ 再载入样例并清空 C。390 px 矩阵：w 中文 / 绿、w 英文 / 红、样例与 n4 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**：`infra/test/http/ai-interpret-fa-s84-variable-consideration.test.ts` 与 `-rules.test.ts`，照 `ai-interpret-fa-s83-sale-leaseback.test.ts` 与 `-rules.test.ts`。样例、a–k、z′、r、l、o、x1′、x2″、w 得到完整回答且只含对应取值的说法；x1、x2、x2′、x1+x2 → 200 与 `invalid`、规则码与“对照用例”一致，模型调用 0 次；n1–n10 → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa44-variable-consideration.test.ts`，照 `fa43-sale-leaseback.test.ts`：样例（两张表全部 12 个值：结果表 4、摘要表 8）、a–k、z′、r、l、o、x1′、x2″、w 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `fb1ceef` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0；head 上只出现本项文件 |
| P1′ | 见“现状缺口”P1′ 的命令 | 没有已有的可变对价估计 | 3（都在 FA-21 任务书）；head 上另只出现本项文件与 FA-21 口径一行 |
| P3 | `git grep -n -I -e "toHaveLength(84)" -e "样例共 84" -e "84 行" -e "目录 84" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P3′ | `git grep -n -I -e "toHaveLength(108)" <rev> -- packages/infra/test` | 范围数 +1 的硬编码断言 | 14 行（见“冲突域”rebase 自查）；PR 逐条回应 |
| P4 | `git grep -n -I -e "revenue-recognition" -e "deferred-tax" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-43" -e "FA-37" -e "FA-21" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 FA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "function gcd" <rev> -- packages/core/src/contracts/variable-consideration* packages/web/src/variable-consideration` | 本页不新增本地 `gcd` | head 上 0 行 |

- **计数**：在实际 base 上重跑；只有本项时 +1，①② 都合并后以实际值为准。

  | 计数 | `fb1ceef` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 84（FA 43） | 85（FA 44） | **86** | `demo-textbook.test.ts:201` |
  | FA 分组数 | 29 | **29**（加入已有组） | 29 | `demo-textbook.test.ts:280` `["FA", 43, 29]` → `["FA", 44, 29]` |
  | ✦ 范围 | 108 | 109 | **110** | P2 命令；P3′ 的 14 行 |
  | 导航 | 104 | 105 | **106** | P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"FA-44"` 加在 `"MA-41"`（`:265`）之后、`"FA-37"`（`:266`）之前；② 的 `"MA-42"` 排在 FA-44 之后（`design/tasks/S84.md:56`“… FA-43 MA-41 FA-44 MA-42 FA-37”）。契约顺序串（`demo-textbook.test.ts:75`）末尾为 “… FA-43 MA-41 FA-44 FA-37”（② 也合并后为 “… FA-43 MA-41 FA-44 MA-42 FA-37”）。
  - `references` 写 `{ book: "cpa-kuaiji", chapters: ["收入"] }`（与 FA-21 相同，`packages/core/src/textbook/fa21-revenue-recognition.ts:58`）。按章名归组，所以 FA-44 **加入已有组“收入”**，排在 FA-21 之后：分组表 `demo-textbook.test.ts:231` 改为 `["FA", "收入", ["FA-21", "FA-44"]]`；分节计数改为 `["FA", 44, 29]`（`:280`）。组名与位置**以 `textbookSampleGroups` 实际输出为准，不符时停下报 PO**。
  - 路由表在 MA-41 行（`demo-textbook.test.ts:185`）之后加 `["FA-44", "/variable-consideration"]`；来源表在 MA-41 行（`:513`）之后加 `["FA-44", "/variable-consideration", "/variable", "FAMA-90"]`（第三列照相邻行写法，以实际 base 为准）；② 的 MA-42 行排在本项之后。
  - 路由联合 `catalogue.ts` 在 `"/sale-leaseback"`（`:157`–`:158`，联合末项）之后加 `"/variable-consideration"`（分号移到新末项），注释 `// FAMA-90 (D1340): FA-44 joins FA-21's group 收入.`；`contracts/demo-textbook.ts` 在 sale-leaseback（`:158`–`:159`）之后同样追加（该列表其后还有 MA 路由 `:160`–`:163`，插入点以实际 base 为准）。**`catalogue-fa.ts` 只本项改**（`design/tasks/S84.md:56`）：样例导入在 fa43（`:46`）之后，figures 导入在 fa43（`:81`）之后，条目在 FA-43 条目（`:298`–`:303`）之后、FA-37 条目（`:304`）之前；`textbook/index.ts`：在 FA-43 块（`:790`–`:807`）之后、`:808` 之前。
  - `routes.ts`（`:64` revenue-recognition 之后、`:65` 之前）、`lazy-pages.ts`（MSA `:198`–`:200` 之后，写法照 `:134`）、`packages/web/test/App.test.tsx`（导航序列 `:518`–`:519` 中 `shell.revenueRecognition` 之后、`shell.deferredTax` 之前）、`packages/web/test/app-route-table-baseline.ts`（路由块在 revenue-recognition 块 `:219`–`:225` 之后、`:226` 之前，注释 `// FAMA-90 (D1340): appended after revenue-recognition.`；导航块在 revenueRecognition 块 `:869`–`:875` 之后、`:876` 之前）；以实际 base 为准。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateVariableConsideration(" -e "variableConsiderationClaims(" <head> -- packages/web/src packages/core/src/contracts/variable-consideration*` 及输出。预期：页面的结果所有者只调用一次计算函数；`variableConsiderationClaims(` 在 `packages/web/src` 中为 0 处；期望值与限制只在计算函数中算一次，页面与演示回答只读结果。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“财务会计专题” → “收入、所得税与坏账”子组 → “可变对价”页（收入确认五步法之后、递延所得税之前），结果区标题“计算结果”旁一个 ✦“解读可变对价”。9 个字段都有效且不触发整组规则时可按；按下后面板先念页面上实际填的 9 个值，再给方法句（样例“期望值 130,000.00，最可能发生金额 200,000.00，按所选方法估计的可变对价为 130,000.00。”）与两个论断（“估计额 130,000.00 高于限制上限 100,000.00：只把 100,000.00 计入交易价格，30,000.00 暂不计入，交易价格为 1,100,000.00。最可能发生金额高于期望值，两种方法的估计相差 70,000.00。”）；教学开关开时追加 3 句原理。公司页样例目录的 FA-44 行可直达本页（`?sample=FA-44`）。
2. **阻断时可聚焦、可读原因**：整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示是哪条规则；字段为空或有误时点名**第一个出问题的字段**（D1280 ②），三个概率字段的点名带序号，所以点名唯一。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `variable-consideration-claim-text.ts` 的同一组句子（规则 31），判定只在 `variable-consideration-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与 2 条整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、三个字段组标题、9 个字段标签、方法选项、两张表的列头与行标签、论断句、舍入脚注、整组规则说明、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），两张表在样例中英文上**不出现横向滚动**；w 中英文上摘要表不滚动，结果表只可在 `scroll-hint` 容器内横向滚动（D1343）。
2. **在视口内**：1440 × 900 下，面板标题、✦、摘要表交易价格一行用 `expectInView` 断言；样例与 c 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 c、d 与 x1 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/variable-consideration` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,169 ≤ 1200（余量 31）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 8 个数值字段与方法下拉框、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **结果表行名逐字一致**（S81 回顾）：两张表的中英行名、列头与本书“样例 FA-44”逐字一致，扣减与加回行写“减：受限制未计入的金额”“加：固定对价” / “Less: constrained amount”“Add: fixed consideration”；组件测试逐行断言中英行名。
7. **文案出处**（回顾行动项）：PR 正文列出本页每个中英标签所在的 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`vc.*` 与 `shell.variableConsideration`），评审逐条对照本书；写死的计数（样例数、目录行数、范围数）按 P3、P3′ 逐条回应，不留旧值。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-fa44.ts`）；计算、论断、句子、字段、schema 分文件。**测试文件也 ≤ 250 行**（S82 行动项）。按 FA-43 的实测，以下文件预计**超过 200 行**，开工即按职责拆分，不要写到 250 再拆：HTTP 测试（FA-43 已拆为主文件与 `-rules`）、字段组件测试（本页 9 个字段含下拉框）、页面主测试、竞态与状态路径测试（FA-43 拆为 `-state` 与 `-state-paths`）。FA 走查慢测本项只加 1 行文件头说明与一个约 6 行用例（178 行 → 约 185 行）。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化复用 `roundedUnits` 与 `fixed`，百分之一解析导入 `hundredths`；✦ 原因与深链只用 `management/calculator-page.ts`；`thisMonth` 与 `closedPanel` 只从 `ui/this-month.ts`、`ai-interpret/closed-panel.ts` 导入；三个结果走同一个加权函数；不新增 `gcd` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" -e "export function thisMonth(" -e "export const closedPanel" -e "function gcd" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" -e "function thisMonth" <head> -- packages/web/src/variable-consideration` 为 0 行 |
| 共享常量 | 若须新增被多个路由导入的共享常量或小模块，加入 `copyPerImporter`（CHUNK-01，D974），并先在 bundle 报告确认 | PR 附 bundle 报告 |
| 命名 | 函数与常量前缀 `variableConsideration`（如 `calculateVariableConsideration`、`variableConsiderationClaims`），类型前缀 `VariableConsideration`，文件与目录 `variable-consideration*`，✦ 范围 `variableConsideration`；页面文案键前缀 `vc.`，导航键 `shell.variableConsideration`；字段键用上表英文名，不用 `F`、`C` 缩写 | 组件测试断言 `vc.*` 中英键集合相同；PR 附 P1 第一条命令在 head 上的输出 |
| 常量 | 常量只定义一次，calc 与 claims 共用时从一处导出（如字段顺序、方法列表、100% 的单位数） | 评审在 `core/src/contracts/variable-consideration*.ts` 中检索同名 `const`，不得在两个文件中都有定义 |
| 精确比较 | 论断与整组规则只用 bigint / 精确分数；不比较显示文本、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.pow|Number\(" <head> -- packages/core/src/contracts/variable-consideration*` 为 0 行；h、z′、r、l、x1′、x2′ 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/variable-consideration/`；契约 `core/src/contracts/variable-consideration*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/variable-consideration.ts` 与 `ai-interpret-scopes/variable-consideration.ts`；演示 `infra/src/demo-ai-variable-consideration.ts`；标签 `web/src/ai-interpret/interpret-labels-variable-consideration.ts`；样例 `core/src/textbook/fa44-variable-consideration.ts`、`fa44-variable-consideration-contrasts.ts`、`variable-consideration-types.ts`、`figures-fa44.ts`；D990 用例文件 `infra/test/support/demo-answer-cases-variable-consideration.ts`、E2E `textbook-sample-fa44-gui.slow.test.ts`、走查支持文件 `textbook-walkthrough-fa44.ts`、HTTP `ai-interpret-fa-s84-variable-consideration*.test.ts`、场景 `fa44-variable-consideration.test.ts`、core 测试 `packages/core/test/application/variable-consideration*.test.ts` 与页面测试 `packages/web/test/variable-consideration*.test.tsx`。
- **教材共享面、共用文件**：都只追加，与 ② 同一批（`design/tasks/S84.md:56`）。见“目录位置与分组”“登记”与“导航”“菜单图标”各条；`packages/web/src/ui/labels.ts`；`packages/web/src/app/icons.tsx`；`design/tasks/UI-23-evidence/nav-icons.json` 与 UI-23 计数行；contracts 子路径三处、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts` 的 `slow3`、`textbook-walkthrough-samples.ts` 与 FA 走查慢测、`scripts/test-shard-weights.json` 末尾（`fb1ceef` 上最后一键 `:1367` 之后、`:1368` 的 `}` 之前；D821：新键追加在末尾，不改已有键）。
  - 用户文档：`docs/user/teaching-samples.md` 在 FA-43 计数行（`:112`）之后加“FAMA-90 / FA-44 起样例共 N 个”，在 FA-43 目录行数说明（`:133`）之后加“FA-44 起公司页有 N 行样例目录”一行（FA-44 行在“收入”组 FA-21 之后；N 为合并时实际值），表格在 FA-43 行（`:223`）之后加 FA-44 行；`docs/user/ui-guide.md` 在 `:245` 之后加一行；`docs/user/ai.md` 在 `:122` 之后加一行；`docs/user/ledger.md` 在 `## 售后租回（FA-43，S83）` 节（`:398`–`:407`）之后加 `## 可变对价（FA-44，S84）`，写入口、输入、2 条整组规则、教学样例与对照（a、c、d、f、h、x1、x2′），并写一句与 FA-21（交易价格已定后的分摊与确认，`:188`）、FA-24（预计负债最佳估计数）的区别。**逐行检查句末不被截断**（S76+S77 回顾行动项）。
- **与 S84 ② 并行**：② 即 FAMA-91 / MA-42（位 C），允许并行（`design/tasks/S84.md:56`“① ∥ ②”）。两项导航不在同一子组，图标插入点不同，走查文件不同（本项改 FA 走查，② 改 MA 走查），`catalogue-fa.ts` 只本项改、`catalogue-ma.ts` 只 ② 改，都不加迁移。共用文件只有追加冲突：`ai-interpret.ts` 等登记处、目录 ID 顺序表与契约顺序串、`textbook/index.ts`、`contracts/demo-textbook.ts`、`demo-textbook.test.ts` 的计数、路由表与来源表、`routes.ts`、`lazy-pages.ts`、`navigation.ts`、`App.test.tsx`、`app-route-table-baseline.ts`、`labels.ts`、`icons.tsx`、`nav-icons.json` 与 UI-23 计数行、`demo-answer-search-scopes.ts`（本项改 `slow3`、② 改 `slow2`，不同块，git 一般不冲突）、P3′ 的 14 行、用户文档计数行（`teaching-samples.md`、`ui-guide.md`、`ai.md`）、`scripts/test-shard-weights.json` 末尾。**后合并者 rebase**：保持“登记顺序”与目录顺序 “… FA-43 MA-41 FA-44 MA-42 FA-37”，并把样例、范围、导航与用户文档中的 N 改为实际值（①② 都合并后 86 / 110 / 106）。各自所进文件加入前按有效 CI 计时已超 12 s，即停下报 TL/PO（D1342，`design/tasks/S84.md:57`）。
- **与 ③ 的关系**：③ 即 Backlog 43 → 44（位 A）。43 只拆 MA 走查文件；44 只动 MA-41、FA-43 页面目录与两个合约文件（`design/tasks/S84.md:59`），与本项新目录不相交。44 若把 FA-43 口径第 3 条拆成分条，本项照拆分后的写法，口径仍按本书逐条写出。
- **rebase 自查清单**：依据 S83 行动项 1（`design/tasks/S84.md:71`、`:85`），rebase 后逐条核对下列标题、注释与断言里的序号、“right after”与计数，PR 正文写“rebase 自查”一行并列出改了哪些：
  - 范围数 `expect(kinds).toHaveLength(108)` 共 14 处，都在 `packages/infra/test/http/`：`ai-interpret-fa-s77-lessor-lease.test.ts:114`、`ai-interpret-fa-s79-business-combination.test.ts:118`、`ai-interpret-fa-s80-fair-value-measurement.test.ts:123`、`ai-interpret-fa-s81-defined-benefit-plan.test.ts:128`、`ai-interpret-fa-s82-equity-method-transition.test.ts:115`、`ai-interpret-fa-s83-sale-leaseback.test.ts:44`、`ai-interpret-ma-s78-lease-or-buy.test.ts:106`、`ai-interpret-ma-s78-option-valuation.test.ts:116`、`ai-interpret-ma-s79-short-term-financing.test.ts:108`、`ai-interpret-ma-s79-sustainable-growth.test.ts:101`、`ai-interpret-ma-s80-portfolio-risk.test.ts:100`、`ai-interpret-ma-s81-convertible-bond.test.ts:112`、`ai-interpret-ma-s82-project-sensitivity.test.ts:128`、`ai-interpret-ma-s83-managerial-statement-analysis.test.ts:123`；改为实际值（只有本项时 109，①② 都合并后 110）。
  - 已有序号标题不改：`ai-interpret-ma-s83-managerial-statement-analysis.test.ts:121`（“managerialStatementAnalysis is the 108th interpret scope, right after saleLeaseback”，`:124`–`:125` 的 `kinds[107]`、`kinds[106]`）与 `ai-interpret-fa-s83-sale-leaseback.test.ts:42`（107th，`:45`–`:46`）仍成立。
  - 本项新写：HTTP 测试标题 “variableConsideration is the 109th interpret scope, right after managerialStatementAnalysis”，断言 `kinds[108]`、`kinds[107]`；core 测试 `packages/core/test/application/variable-consideration-interpret.test.ts` 标题与注释 “right after managerialStatementAnalysis”（照 `managerial-statement-analysis-interpret.test.ts:4`、`:191`、`:197`）。② 先合并时序号不变（② 排在本项之后），② 的测试改写 “right after variableConsideration”。
  - E2E 与走查：`textbook-sample-fa44-gui.slow.test.ts` 文件头写 “in FA's group 收入 right after FA-21”（照 `textbook-sample-fa43-gui.slow.test.ts:3`）；FA 走查的 fa-8 标题与文件头一行（`textbook-walkthrough-fa-gui.slow.test.ts:30`、`:173`）按“GUI 走查慢测”同步。
  - 计数：`demo-textbook.test.ts:201`、`:231`、`:280`；`docs/user/teaching-samples.md:112`、`:133` 之后的新行；UI-23 计数行 `:172`。
- **不改**：FA-21、FA-24、FA-43 页面与契约；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；`ui/this-month.ts`、`ai-interpret/closed-panel.ts`；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例两张表 12 个值与 a–k、z′、r、l、o、x1′、x2″、w 的结果与论断逐值相符；随机性质测试（固定种子）断言 included + constrained = X、T = F + included、included ≤ C 都精确成立，结果表显示差至多 0.01，宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n10 照上表；先 trim 再查长度；`-1`、`1e3` 为 `invalid`；上下界合法、越界 `out_of_range`；金额、概率与限制上限可为 0；页面与 schema 互相接受；方法下拉框始终有值 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：2 条规则顺序 probability_sum → most_likely_tie（x1、x1′、x2、x2′、x2″、x1+x2）；同金额并列不阻断（l）；唯一判定在 `variable-consideration-claims.ts`，用精确值；6 个组合各有固定见证；h（C = X）、z′（显示 0.00 仍 `binding`）、r 边界判定正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单、方法句、事实句、方法名与舍入脚注中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 109 项（①② 都合并后 110），P3′ 的 14 行同步；严格 9 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 8 键（6 个金额、`weighted` 3 键、`claims` 2 键）；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 2 种方法 × 6 个组合；结构上界精确断言（中 379 / 中 + 原理 533 / 英 650 / 英 + 原理 1,169）；合法实测最大长度在 PR 分列；范围加入 `slow3`（D1342；加入前按有效 CI 计时未超 12 s），PR 写出 `demo-ai-answer-search-slow-3.test.ts` 加入前后的 CI 耗时 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；8 个 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 整组规则 → 点名第一个字段，无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 130,000.00、200,000.00、100,000.00、1,100,000.00，含方法句与两句 Claim 原文；步骤 4 改变输入后论断与回答随之变化（引用 1,130,000.00、70,000.00、1,070,000.00）；步骤 5 整组规则阻断、步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、FA-44 在 FA 节“收入”组 FA-21 之后、分节计数 `["FA", 44, 29]`、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P3–P6 逐条回应；rebase 自查清单逐条核对 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“收入、所得税与坏账”子组在收入确认五步法之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-fa-9` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文，含两张表在样例中英文下无横向滚动、w 中英文下结果表只在 `scroll-hint` 容器内滚动（D1343） | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；FA-21、FA-43 路由都 ±0 | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 a、c、d、f、h、k、z′、r、l、w、x1、x2′、n4，确认“期望值”“最可能发生金额”“极可能不会发生重大转回”“交易价格”说法与教材一致，两种方法与限制的计算正确，6 种论断组合与教材结论一致；z′“显示 0.00 仍判受限制”与 r 的 0.01 舍入差读者能从口径第 6 条与脚注理解；与 FA-21、FA-24 不混淆；两张表的行名与本书样例表逐字一致；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条** | 慢测、组件测试、PR 截图与正文 |
| 17 | **代码可读性**：FAMA-71 表 + 本书五条补充；测试文件 ≤ 250 行 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”一节，并带“rebase 自查”一行 | PR 正文 |

## 性能·预算

- **性能**：纯计算；三个结果的加权与一次取小，常数次有理数运算；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：按 D1324，每个页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变；原始一项由 `--first-screen-raw` 自动判定；S84 同此（`design/tasks/S84.md:28`）。其余各项以 FA-43 实测为基础（#1220 PR 正文的 bundle 取证，rebase 后：首屏 +110 / 原始 +335；route `src/sale-leaseback/SaleLeaseback.tsx` +47,709、chunk +9,447、CSS +548、interpret-panel +314、Companies +7）：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | D1324。导航一项 + 路由登记 + 标签键 + 图标路径（42 字符）；**预测约 +110** |
  | 首屏原始 | ≤ +600 B | D1324，`--first-screen-raw +600`；**预测约 +330** |
  | 新路由 `VariableConsideration.tsx`（route） | ≤ +49,152 B | 同 FA-43 预算；FA-43 实测 +47,709；本页两张表、无分录表，多一个下拉框；预测 +42,000 至 +47,000 |
  | 新路由 chunk | ≤ +10,240 B | 同 FA-43 预算（实测 +9,447） |
  | 页面 CSS `assets/VariableConsideration.css` | ≤ +700 B | 同 FA-43 预算（实测 +548） |
  | 公司页 `Companies.tsx`（route、chunk 各一） | ≤ +32 B | 目录一行；FA-43 实测 +7 |
  | 面板 `interpret-panel.tsx`（route、chunk 各一） | ≤ +450 B | 标签登记一行；FA-43 预算 +450、实测 +314，MA-41 实测 +276；**超出即报 TL** |
  | FA-21、FA-24、FA-43 路由 | **±0** | 本页不导入它们的模块 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的 route 与 chunk 一律 ±0 |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/variable-consideration/VariableConsideration.tsx=+49152 --chunk src/variable-consideration/VariableConsideration.tsx=+10240 --chunk assets/VariableConsideration.css=+700 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  键以读键 run 报告为准；额度不变。先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。①② 并行时各自对自己的 base 取证，后合并者 rebase 后重跑。
- **风险与停下条件**：本页导入的 `exact-decimal.ts`（`:1`–`:2` 说明它单独成文件，就是为了不把 MA-6 其余代码拉进别的路由）与 `job-costing-field-rule.ts` 已被多个路由导入，预测不产生新的共享 chunk。**实测超过任一项、FA-21 / FA-24 / FA-43 路由非零、或出现任何未列出的新 chunk，即停下报 PO**（interpret-panel 报 TL），报告实测值，由 PO 按实测改预算（同 D1324、D1328、D1334 的做法）；**不缩短用户可见文字、不压缩图标路径、不删图标**来凑预算（S82 行动项）。
- **基线命令**：本地，开工与提交前；Demo 窗口内只跑非 Vitest 项。`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（金额为分的整数，概率为 0.01% 的整数）独立复算，只用标准库：

- 脚本与输出：[`FAMA-90-evidence/recompute-fama90.py`](FAMA-90-evidence/recompute-fama90.py) 与 `recompute-fama90.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-90-evidence/` 下运行 `python recompute-fama90.py > recompute-fama90.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(90)`；末行 `ALL MATCH`。
- 输出覆盖：样例两张表；6 个组合见证 a–g 与 h、k、z′、r、l、o 的结果与论断，**每个对照用例逐值断言**结果表三行、E、M、X、计入、未计入、T 与两个论断（S83 行动项 2）；舍入差见证 r 与至多 0.01 的证明；整组规则 x1、x1′、x2、x2′、x2″、x1+x2；字段错误 n1–n10；宽度上界与见证 w；随机段 4,000 组的 6 个组合与 2 条规则计数、显示差分布、宽度越界 0 组；D990 结构上界、`NEVER` 清单检查与样例、c、d、g 的回答长度及全文。显示值、计数、上界都由 `check()` 锁定，漂移即 `MISMATCH`。图标路径长度（42 字符）不在脚本内，由 UI-23 t1 与评审核对。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 交易价格分摊到履约义务、收入确认时点与履约进度（FA-21 已有）；
- 生成凭证、过账；可变对价的后续重估与交易价格变动的会计处理；合同变更；
- 重大融资成分、非现金对价、应付客户对价；
- 超过三个可能结果；负金额的结果；
- 评估“极可能不会发生重大转回”（由用户输入限制上限）；替用户选择估计方法；
- FA-21、FA-24、FA-43 页面与契约（都不改）；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1340 | FAMA-90 FA-44 可变对价：期望值法、最可能发生金额法与限制（S84 ①）（TL 分配编号；题目由 PO 在 S84 定下，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：由固定对价与至多三个可能结果的金额与概率，计算期望值与最可能发生金额，按所选方法得估计额，以用户输入的限制上限为限得计入额，交易价格 = 固定对价 + 计入额；只算交易价格，不分摊、不确认、不过账；路由 `/variable-consideration`，文案键前缀 `vc.`，导航在“财务会计专题”的“收入、所得税与坏账”子组收入确认五步法之后，侧栏名“可变对价”，图标“三柱与封顶线”（42 字符，D1292 ③）；样例 FA-44（F 1,000,000；0 / 20%、100,000 / 30%、200,000 / 50%；期望值法；C 100,000；E 130,000.00、M 200,000.00、计入 100,000.00、未计入 30,000.00、交易价格 1,100,000.00，`binding` / `mostLikelyHigher`，每个显示值精确），加入 FA 节已有组“收入”（FA-21 之后），FA 组数仍为 29；只有本项合并时样例 85、范围 109、导航 105，与 S84 ② 都合并后 86 / 110 / 106；不加迁移；<br>② **字段**：9 个，均必填；8 个不带符号的两位小数（金额 0.00–999,999,999.99，概率 0.00–100.00），方法为下拉二选一 `expectedValue` / `mostLikely`（页面始终有值；线上空为 `required`、未知为 `invalid`）；三个概率字段点名带序号；<br>③ **计算**：金额以分、概率以 0.01% 的 bigint / 精确分数计算，期望值保持精确，每个显示值只舍入一次（半分远离零）；结果表三行之和可能与显示的期望值差 0.01（见证 r），用始终显示的固定脚注说明；不新增 `gcd`；<br>④ **整组规则**：probability_sum（概率和 ≠ 100%）→ most_likely_tie（最大概率由金额不同的结果共享，两种方法下都判定；同金额并列不阻断），命中即 200 与 `invalid`，模型调用 0 次；✦ 原因 `vc.outOfScope`；<br>⑤ **论断**：`constraint`（`binding` 精确 C < X / `notBinding` C ≥ X）与 `methodGap`（`expectedHigher` / `mostLikelyHigher` / `equal`，精确 E 与 M 比较），6 个组合都可达，各有见证；<br>⑥ **登记顺序** `managerialStatementAnalysis` → `variableConsideration` → S84 ②；目录顺序 “… FA-43 MA-41 FA-44 MA-42 FA-37”；`catalogue-fa.ts` 只本项改；后合并者 rebase 并改写计数与 14 处 `toHaveLength(108)`，按 rebase 自查清单核对序号与 “right after”；demo-answer 搜索清单加入 `slow3` 末尾（D1342 修订，原为 `slow1`；② 进 `slow2`；不进 `slower`、`slowest`；`slow3` 按有效 CI 计时已超 12 s 即停下报 TL/PO），PR 写出该文件加入前后的 CI 耗时；<br>⑦ **✦ 阻断顺序** pending → 有结果无原因 → 整组规则 → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；`thisMonth` 与 `closedPanel` 只导入；结果区标题用 `vc.results`，`id="vc-results"`（D1313 ②）；结果表 4 列（含“合计：期望值”行）、摘要表 8 行，扣减与加回行带“减：”/“加：”、“Less:”/“Add:”，390 px 下样例不横向滚动，w 上结果表列头可在词间换行、只允许结果表在 `scroll-hint` 容器内横向滚动（D1343 修订）；<br>⑧ **D990**：结构上界 中 379 / 中 + 原理 533 / 英 650 / 英 + 原理 1,169，余量 31；开头句与原理段写法同 FA-43；超过即停下报 PO，不缩短措辞；<br>⑨ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +49,152 B、chunk ≤ +10,240 B、`assets/VariableConsideration.css` ≤ +700 B、Companies ≤ +32 B、interpret-panel ≤ +450 B（超出报 TL），FA-21、FA-24、FA-43 路由 ±0，其余 ±0；超出或出现新 chunk 即停下报 PO；<br>⑩ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中文 / 红、英文 / 绿各一；走查新建 `walkthrough-fa-9`（D1134），FA-2 移入其中；权重新键按 D821 追加在末尾；测试文件 ≤ 250 行，预计超 200 行的文件开工即拆；PR 首次推送即带“## AC / DoD”与“rebase 自查”；不做分摊、确认时点、过账、合同变更、重大融资成分、多于三个结果与“极可能”的判断；不改 FA-21、FA-24、FA-43 | 场景 | 本书；`FAMA-90-evidence/`；S84；TL 分配；[S84](S84.md) ①、D1339；D1324；D1179；FAMA-88（D1336，FA-43）；FAMA-41（D1103，FA-21）；FAMA-48（FA-24）；D1298；D1292 ③；D1313；D990；D1253；D1134；D821；D685 |
