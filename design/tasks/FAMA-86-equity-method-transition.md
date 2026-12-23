# FAMA-86 长期股权投资：处置部分股权后成本法转为权益法（FA-42）

- 来源：[S82](S82.md) 有序 Backlog ①（开发位 B）；设计决定 **D1331**（TL 分配编号；题目与设计由 PO 决定，随本书 PR 评审）。样例号 FA-42；任务书号 FAMA-86（FAMA-87 为 S82 ② MA-40 项目敏感分析，D1332）。
- **排期**：一个开发位（位 B），与位 A（B38 本地日期，B36/B37 FA-41、MA-39 页面可读性）和位 C（② [FAMA-87](FAMA-87-project-sensitivity.md)，MA-40，范围 `projectSensitivity`）**并行**。三项可以同时开发，后合并者 rebase，并按实际值改写计数（见“冲突域”）。
- 基线：main `c287ae1e`（`c287ae1e442b19d0011577325320a2ad518d8b8f`）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏按 D1324 判定（gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B）。`--first-screen-raw` 已在工具中（`scripts/measure/README.md:81`），由工具直接判定（见“性能·预算”）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-86-equity-method-transition.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 FA-42” / “Load teaching sample FA-42”。
- **结构照 [FAMA-84](FAMA-84-defined-benefit-plan.md)**（FA-41 设定受益计划，`packages/web/src/defined-benefit-plan/`，已合并）。**凡本文没写的做法，一律照 FAMA-84 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。整组规则照 FA-41 的 `rules`（`packages/web/src/defined-benefit-plan/DefinedBenefitPlan.tsx:68`）。带符号字段照 FA-36（`packages/core/src/contracts/accounting-policy-change-fields.ts:43`–`:44`：`/^-?\d+(?:\.\d{1,2})?$/`，`-0` 读作 0）。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason`（`:20`）与 `useSampleDeepLink`（`:35`）（D1298）。`closedPanel` 与 `thisMonth` **从共享模块导入**（`packages/web/src/ai-interpret/closed-panel.ts:7`、`packages/web/src/ui/this-month.ts:5`；FA-41 的用法见 `DefinedBenefitPlan.tsx:4`、`:24`），不复制（S81 回顾）。
- **登记顺序**：`convertibleBond` 是 `c287ae1e` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:447`–`:451`，`]);` 在 `:452`）。本项 `equityMethodTransition` 排在它之后，② 的 `projectSensitivity` 排在本项之后，最终顺序固定为 `convertibleBond` → `equityMethodTransition` → `projectSensitivity`。② 先合并时，本项 rebase 后插到 `convertibleBond` 与 `projectSensitivity` 之间。
- **与 FA-12 权益法页、FAMA-84 的主要不同**：
  - **10 个字段**，按“原投资”“本次处置”“被投资单位自取得日起的变动”“留存收益”四组排列。其中 3 个是**带符号**金额（以前年度净利润、本年处置前净利润、其他综合收益累计变动），照 FA-36。
  - 结果区四张 2 列表：处置部分、初始投资成本的比较、追溯调整后的账面价值、留存收益与本年投资收益。
  - **3 条整组规则**，依次判定：剩余仍有控制、剩余低于重大影响、追溯调整后账面价值为负。
  - **两个论断**：`initialDifference`（`goodwill` / `bargain` / `none`）与 `disposal`（`gain` / `loss` / `none`），9 个组合都有固定见证。
  - **负商誉的去向与 FA-12 不同**：FA-12 当年取得投资，负商誉计入营业外收入（`docs/user/ledger.md:102`）；本页追溯到以前年度，差额计入**留存收益**。这是本页的教学重点之一，口径与教学段都写明。
  - **不开新组**：FA-42 加入 FA 节已有的“长期股权投资”组（与 FA-12 同组），FA 组数仍为 29。

## PO 已定

以下 4 条由 PO 在 S82 计划 PR 中按本书取法定下（D1331），开发中不改；评审若改，须同步改本书、复算脚本与 D1331。

1. **现金股利只取以前年度**：本年处置前宣告的现金股利不设字段（视为 0）。教材例题中，本年股利多与以前年度合并给出；需要时可改为“本年现金股利”第 11 个字段，从投资收益中扣减。
2. **按持股比例判断控制与重大影响**：剩余 > 50% 视为仍有控制，< 20% 视为不再有重大影响。这是教学简化，口径第 1 条写明“本页按持股比例判断，不判断实质”。
3. **调整留存收益为负时也按比例拆分**：例如以前年度亏损，盈余公积与未分配利润同为负（对照 i、r4′）。教材对负数是否冲减盈余公积说法不一，本页统一按比例拆分，口径第 6 条写明。
4. **`-0` 的处理**：带符号字段的 `-0` 读作 0（照 FA-36）；不带符号字段的 `-0` 为 `invalid`（照 FA-41）。两种处理并存，在字段说明中写明。

## 来由

- **难点**：CPA《会计》“长期股权投资”章“核算方法的转换”一节：母公司处置部分股权，**丧失控制但仍有重大影响或共同控制**时，个别报表中剩余股权由成本法改按权益法。学生常错在五处：
  1. 处置损益用处置价款减**全部**投资成本：应减去**处置部分**的账面价值（成本 × 处置比例 ÷ 原持股比例）；
  2. 以为剩余股权要按处置日公允价值重新计量：那是合并财务报表的做法；个别报表中剩余股权**按原投资成本中的剩余部分**继续计量，再追溯调整；
  3. 比较初始投资成本时用处置日的可辨认净资产：应用**原取得日**被投资单位可辨认净资产公允价值 × 剩余比例；成本小于份额时，差额调整投资成本并计入**留存收益**，而不是营业外收入（与 FA-12 当年取得的情形不同）；
  4. 把取得日以来的净损益份额全部计入当期投资收益：**以前年度**的部分计入留存收益（盈余公积与未分配利润），只有**本年初至处置日**的部分计入投资收益；
  5. 忘记以前年度的现金股利：成本法下已确认为投资收益，追溯为权益法时应冲减，故以前年度部分为“净利润减现金股利”的份额；其他综合收益的份额计入其他综合收益，不计入留存收益。
- **现状缺口**（`c287ae1e` 上实跑）：
  - FA-12 页明确不做本题：页面假设“不涉及增资、减资、处置与核算方法转换”（`packages/web/src/long-term-investment/equity-method-labels.ts:22`；英文 `equity-method-labels-en.ts:19`；用户文档 `docs/user/ledger.md:100`；任务书 `design/tasks/FAMA-30-equity-method.md:63`）。FA-12 持股限于 20.00–50.00（`packages/core/src/contracts/equity-method.ts:34`–`:42`），也不接受原持股超过 50% 的输入。
  - P1：`git grep -n -I -e "equity-method-transition" -e "equityMethodTransition" -e "EquityMethodTransition" -e '"emt\.' -e "emt-" c287ae1e -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "FA-42" -e "fa42" -e "FAMA-86" c287ae1e -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号都未被占用。
  - P1′：`git grep -n -I -e "成本法转" -e "转为权益法" -e "转换为权益法" -e "改按权益法" -e "丧失控制" -e "处置部分" -e "剩余股权" -e "loss of control" -e "retained interest" -e "partial disposal" -e "lose control" c287ae1e -- packages scripts docs/user` 为 **0 行**。没有计算核算方法转换的页面。
  - P1″：`git grep -n -I -E "按成本法|成本法核算|成本法下|成本法的|cost method|costMethod" c287ae1e -- packages docs/user` 为 **84 行**，逐条分类，**都不涉及方法转换**：
    - FA-12 的“成本法对照”（账面价值 = 成本、投资收益 = 现金股利份额），见 `packages/web/src/long-term-investment/equity-method-result.tsx:152`、`equity-method-labels.ts:69`–`:73`、`packages/core/src/contracts/equity-method-calc.ts:58`、`:130`，及其 figures、样例、演示与测试文件；
    - FA-13 合并工作底稿中把母公司成本法调整为权益法，见 `packages/core/src/contracts/consolidation-elimination-calc.ts:53`、`:100`、`packages/web/src/consolidation/consolidation-labels.ts:60`、`:65`、`:91`，及其样例与测试文件。那是控制仍在时的合并报表调整，不改个别报表；
    - MA-16 变动成本法与完全成本法（`docs/user/management-accounting.md:156`）、作业成本法（`docs/user/ai.md:41`），与长期股权投资无关。
  - P2：✦ 范围 104 个（`git --no-pager grep -c "kind: z.literal(" c287ae1e -- packages/core/src/contracts/ai-interpret.ts`），导航 100 个入口（`git --no-pager grep -c "{ to: " c287ae1e -- packages/web/src/app/navigation.ts`），样例 80 个（`packages/infra/test/http/demo-textbook.test.ts:197`）。
- **与已有页面的区别**：
  - FA-12（`/equity-method`）只算当年取得的联营企业投资，负商誉计入营业外收入；
  - FA-39（`/business-combination`）只算取得控制；
  - FA-13（`/consolidation-elimination`）只做控制仍在时的合并抵销。
  - 本页算的是“控制 → 重大影响”的个别报表转换。四者不共用计算代码，本项不改 FA-12、FA-13、FA-39。

## 设计

### 口径（页面固定说明）

1. 母公司原持有被投资单位 50% 以上股权、按成本法核算。本期处置部分股权后丧失控制，剩余股权对被投资单位仍有重大影响或共同控制（本页按剩余持股比例 20%–50% 判断，不判断实质），个别财务报表中剩余股权改按权益法核算。
2. **处置部分**：处置部分的账面价值 = 原投资成本 × 处置比例 ÷ 原持股比例，按分四舍五入；处置损益 = 处置价款 − 处置部分的账面价值，计入投资收益。
3. **初始投资成本的比较**：剩余投资成本 = 原投资成本 − 处置部分的账面价值。与“剩余比例 × 原取得日被投资单位可辨认净资产公允价值”比较：成本高于份额，差额为商誉，不调整；成本低于份额，差额调增投资成本，同时调整留存收益（以前年度取得，不计入当期营业外收入）。
4. **追溯调整**：取得日至处置日被投资单位的变动按剩余比例调整：
   - 以前年度的净损益扣除以前年度宣告的现金股利，调整留存收益；
   - 本年初至处置日的净损益，计入投资收益；
   - 其他综合收益的累计变动，计入其他综合收益。
5. 取得日被投资单位可辨认资产、负债的公允价值等于账面价值，不调整净利润；没有内部交易、减值和其他所有者权益变动；本年处置前未宣告现金股利。
6. 调整留存收益按盈余公积提取比例拆为盈余公积与未分配利润（负数同样按比例拆分）。各份额分别按分四舍五入（半分远离零）。
7. 不涉及合并财务报表（剩余股权按公允价值重新计量）、剩余股权低于重大影响（转为金融资产）、增资由权益法转为成本法、所得税影响和超额亏损。

- 只计算，不读账，不生成凭证。

### 输入（10 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| C0 | `originalCost` | 原投资成本 | Original investment cost | 0.01–999,999,999.99 |
| p0 | `originalPercent` | 原持股比例（%） | Original ownership (%) | 50.01–100.00 |
| FV0 | `acquisitionFairNetAssets` | 取得日可辨认净资产公允价值 | Identifiable net assets at fair value on acquisition | 0–999,999,999.99 |
| pd | `disposedPercent` | 处置的持股比例（%） | Ownership sold (%) | 0.01–99.99 |
| P | `disposalProceeds` | 处置价款 | Disposal proceeds | 0–999,999,999.99 |
| NPp | `priorProfit` | 以前年度净利润（亏损为负） | Prior years' profit (loss negative) | −999,999,999.99–999,999,999.99 |
| D | `priorDividends` | 以前年度宣告的现金股利 | Prior years' cash dividends declared | 0–999,999,999.99 |
| NPc | `currentProfit` | 本年处置前净利润（亏损为负） | This year's profit before the disposal (loss negative) | −999,999,999.99–999,999,999.99 |
| OCI | `ociChange` | 其他综合收益累计变动（减少为负） | Cumulative OCI change (decrease negative) | −999,999,999.99–999,999,999.99 |
| r | `reserveRate` | 盈余公积提取比例（%） | Surplus reserve rate (%) | 0.00–100.00 |

- 字段组共四组：
  - “原投资” / “Original investment”：C0、p0、FV0；
  - “本次处置” / “This disposal”：pd、P；
  - “被投资单位自取得日起的变动” / “Investee changes since acquisition”：NPp、D、NPc、OCI；
  - “留存收益” / “Retained earnings”：r。
- 都最多 2 位小数；百分比以百分数填写，内部存为万分之一（`60.00` → 6000）；先 trim 再查长度（20 字符规则）；字段规范化照 FAMA-84。
  - **带符号字段**（NPp、NPc、OCI）照 FA-36 的 `NUMBER`（`accounting-policy-change-fields.ts:44`）：可带前导 `-`，`-0` 读作 0；
  - **其余 7 个字段**不接受 `-`，`-0` 与 `-1` 都为 `invalid`（照 FA-41）。
- **字段错误用例**：

  | # | 输入 | 结论 |
  | --- | --- | --- |
  | n1 | p0 = `50.00` | `originalPercent` 超出范围（原持股须超过 50%） |
  | n2 | pd = `0` | `disposedPercent` 超出范围 |
  | n3 | NPp = `1,500,000` | `priorProfit` 格式错误（✦ 点名“以前年度净利润（亏损为负）”） |
  | n4 | r 清空 | `reserveRate` 的 `required`（✦ 点名“盈余公积提取比例（%）”） |
  | n5 | NPc = `-0` | 有效，按 0 计算 |
  | n6 | P = `-1` | `disposalProceeds` 格式错误 |

- **整组规则**（处理照 FAMA-84 的整组规则；**只在 10 个字段都有效时判定**，有字段问题时只报字段问题；按下列顺序取第一条）：

  | 顺序 | 规则 | 条件 | 中文文案 | 英文文案 |
  | --- | --- | --- | --- | --- |
  | 1 | `remaining_still_control` | p1 > 50.00 | 剩余持股比例超过 50% 时仍有控制，继续按成本法核算，不在本页范围，先修改输入 | Above 50% retained the investor still has control and keeps the cost method, which is outside this page; change the inputs |
  | 2 | `remaining_below_influence` | p1 < 20.00（含 pd ≥ p0） | 剩余持股比例低于 20%（含全部处置）时按金融工具核算，不在本页范围，先修改输入 | Below 20% retained (including a full disposal) the interest is a financial instrument, which is outside this page; change the inputs |
  | 3 | `excess_loss` | AC < 0 | 追溯调整后的账面价值为负，超额亏损的处理不在本页范围，先修改输入 | The adjusted carrying amount would be negative; excess losses are outside this page; change the inputs |

  - p1 = p0 − pd。违反时返回 `{ status: "invalid", issues: [{ path: [], code: <规则> }] }`，页面结果区只显示规则文案。
  - 边界不违反：p1 恰为 50.00（r2′）、恰为 20.00（r1′）、AC 恰为 0（r4′）。

### 计算

金额以分表示，百分比以万分之一表示。rnd = 由精确分数按分四舍五入（半分远离零）；**每个显示值只舍入一次**。

| 符号 | 项目 | 公式 |
| --- | --- | --- |
| p1 | 剩余持股比例 | p0 − pd |
| DC | 处置部分的账面价值 | rnd(C0 × pd ÷ p0) |
| G | 处置损益（损失为负） | P − DC |
| RC | 剩余投资成本 | C0 − DC |
| RS | 剩余比例享有的取得日可辨认净资产公允价值份额 | rnd(FV0 × p1) |
| RC − RS | 成本与份额的差额（商誉为正） | RC − RS |
| BA | 调整投资成本（计入留存收益） | max(RS − RC, 0) |
| SP | 以前年度净损益扣除现金股利的份额 | rnd((NPp − D) × p1) |
| SC | 本年处置前净损益的份额 | rnd(NPc × p1) |
| SO | 其他综合收益的份额 | rnd(OCI × p1) |
| AC | 追溯调整后的账面价值 | RC + BA + SP + SC + SO |
| RE | 调整留存收益合计 | BA + SP |
| SR | 其中：盈余公积 | rnd(RE × r) |
| UP | 其中：未分配利润 | RE − SR |
| IY | 本年投资收益合计 | G + SC |

- **表内成立的关系**（契约单测与性质测试断言）：DC + RC = C0；AC = RC + RE + SC + SO；RE = SR + UP；IY = G + SC；BA = max(−(RC − RS), 0)；合法结果中 AC ≥ 0，且 20.00 ≤ p1 ≤ 50.00。
- 只有 DC、RS、SP、SC、SO、SR 六处舍入；RC、G、BA、AC、RE、UP、IY 都是分的整数加减。

### 样例 FA-42

输入（自编，仿教材例题）：
- 原投资：原投资成本 6,000,000.00，原持股 60%，取得日被投资单位可辨认净资产公允价值 9,000,000.00；
- 本次处置：处置 20% 股权，价款 2,600,000.00；
- 被投资单位自取得日起：以前年度净利润 1,500,000.00，以前年度宣告现金股利 300,000.00；本年处置前净利润 500,000.00；其他综合收益累计增加 200,000.00；
- 盈余公积提取比例 10%。

剩余持股 40%，在 20%–50% 之间。结果区四张表如下（**行名即页面行标签，逐字一致**；扣除行带“减：”，加项带“加：”）：

| 处置部分 | 金额 |
| --- | --- |
| 处置价款 | 2,600,000.00 |
| 减：处置部分的账面价值 | 2,000,000.00 |
| 处置损益（损失为负） | **600,000.00** |

| 初始投资成本的比较 | 金额 |
| --- | --- |
| 原投资成本 | 6,000,000.00 |
| 减：处置部分的账面价值 | 2,000,000.00 |
| 剩余投资成本 | 4,000,000.00 |
| 剩余比例享有的取得日可辨认净资产公允价值份额 | 3,600,000.00 |
| 成本与份额的差额（商誉为正） | **400,000.00** |
| 调整投资成本（计入留存收益） | 0.00 |

| 追溯调整后的账面价值 | 金额 |
| --- | --- |
| 剩余投资成本 | 4,000,000.00 |
| 加：调整投资成本 | 0.00 |
| 加：以前年度净损益扣除现金股利的份额（计入留存收益） | 480,000.00 |
| 加：本年处置前净损益的份额（计入投资收益） | 200,000.00 |
| 加：其他综合收益的份额（计入其他综合收益） | 80,000.00 |
| 追溯调整后的账面价值 | **4,760,000.00** |

| 留存收益与本年投资收益 | 金额 |
| --- | --- |
| 调整留存收益合计 | 480,000.00 |
| 其中：盈余公积 | 48,000.00 |
| 其中：未分配利润 | 432,000.00 |
| 处置损益（损失为负） | 600,000.00 |
| 加：本年处置前净损益的份额 | 200,000.00 |
| 本年投资收益合计 | **800,000.00** |

- 推导：DC = 6,000,000 × 20 ÷ 60 = 2,000,000；RS = 9,000,000 × 40% = 3,600,000，成本高 400,000 为商誉，不调整；SP = (1,500,000 − 300,000) × 40% = 480,000；SC = 500,000 × 40% = 200,000；SO = 200,000 × 40% = 80,000。
- 论断 `initialDifference = goodwill`、`disposal = gain`。

英文行标签（与中文逐行对应；页面英文模式下逐字使用）：

| 表 | 英文行标签（自上而下） |
| --- | --- |
| Disposed portion | Disposal proceeds；Less: carrying amount of the portion sold；Gain on disposal (loss negative) |
| Initial cost compared | Original investment cost；Less: carrying amount of the portion sold；Remaining cost；Share of acquisition-date fair net assets at the retained percentage；Difference between cost and share (goodwill positive)；Cost adjustment (to retained earnings) |
| Adjusted carrying amount | Remaining cost；Add: cost adjustment；Add: share of prior years' profit less dividends (to retained earnings)；Add: share of this year's profit before the disposal (to investment income)；Add: share of OCI (to OCI)；Adjusted carrying amount |
| Retained earnings and investment income | Retained earnings adjustment；Of which: surplus reserve；Of which: undistributed profit；Gain on disposal (loss negative)；Add: share of this year's profit before the disposal；Investment income for the year |

### 对照用例

除注明外同样例。数字全部来自复算输出。

| # | 改动 | 结果 | 论断 / 规则 |
| --- | --- | --- | --- |
| a | FV0 10,000,000 | RS 4,000,000.00 = RC；BA 0.00；AC 4,760,000.00 | `none` / `gain` |
| b | FV0 11,000,000 | RS 4,400,000.00；差额 −400,000.00，BA 400,000.00；AC 5,160,000.00；RE 880,000.00（SR 88,000.00、UP 792,000.00） | `bargain` / `gain` |
| c | P 2,000,000 | G 0.00；IY 200,000.00 | `goodwill` / `none` |
| d | P 1,800,000 | G −200,000.00；IY 0.00 | `goodwill` / `loss` |
| e | FV0 10,000,000、P 2,000,000 | G 0.00；BA 0.00 | `none` / `none` |
| f | FV0 10,000,000、P 1,800,000 | G −200,000.00；IY 0.00 | `none` / `loss` |
| g | FV0 11,000,000、P 2,000,000 | BA 400,000.00；G 0.00；AC 5,160,000.00 | `bargain` / `none` |
| h | FV0 11,000,000、P 1,800,000 | BA 400,000.00；G −200,000.00；IY 0.00 | `bargain` / `loss` |
| i | NPp −500,000、NPc −800,000、OCI −100,000 | SP −320,000.00；SC −320,000.00；SO −40,000.00；AC 3,320,000.00；RE −320,000.00（SR −32,000.00、UP −288,000.00）；IY 280,000.00 | `goodwill` / `gain` |
| j | r 0 | SR 0.00；UP 480,000.00 | `goodwill` / `gain` |
| k | C0 6,000,000.01、p0 80、pd 40 | DC 3,000,000.01（3,000,000.005 进位）；RC 3,000,000.00；G −400,000.01；BA 600,000.00；AC 4,360,000.00；RE 1,080,000.00（SR 108,000.00、UP 972,000.00）；IY −200,000.01 | `bargain` / `loss` |
| k2 | pd 35、NPc −0.02 | p1 25.00；SC −0.01（−0.005 远离零）；AC 2,849,999.99；IY −900,000.01 | `goodwill` / `loss` |
| r1 | pd 40.01 | p1 19.99 | 整组规则 `remaining_below_influence` |
| r1′ | pd 40 | p1 20.00；DC 4,000,000.00；G −1,400,000.00；RC 2,000,000.00；RS 1,800,000.00；AC 2,380,000.00；IY −1,300,000.00 | `goodwill` / `loss` |
| r2 | p0 70.01 | p1 50.01 | 整组规则 `remaining_still_control` |
| r2′ | p0 70 | p1 50.00；DC 1,714,285.71；G 885,714.29；RC 4,285,714.29；RS 4,500,000.00；BA 214,285.71；AC 5,450,000.00；RE 814,285.71（SR 81,428.57、UP 732,857.14）；IY 1,135,714.29 | `bargain` / `gain` |
| r3 | pd 60 | 全部处置，p1 0.00 | 整组规则 `remaining_below_influence` |
| r4 | NPp −10,401,000 | AC 将为 −400.00 | 整组规则 `excess_loss` |
| r4′ | NPp −10,400,000 | SP −4,280,000.00；AC 0.00；RE −4,280,000.00（SR −428,000.00、UP −3,852,000.00） | `goodwill` / `gain` |
| w1 | C0 999,999,999.99、p0 50.01、FV0 0、pd 0.01、P 0、NPp = NPc = OCI = 999,999,999.99、D 0、r 0 | RC 999,800,039.98；SP = SC = SO 500,000,000.00；AC **2,499,800,039.98** | `goodwill` / `loss` |
| w2 | C0 999,999,999.99、p0 100、FV0 0、pd 50、P 999,999,999.99、NPp −999,999,999.99、NPc 999,999,999.99、其余 0 | SP −500,000,000.00；RE −500,000,000.00；IY **999,999,999.99** | `goodwill` / `gain` |
| w3 | C0 999,999,999.99、p0 100、FV0 0、pd 50、P 0、NPp 999,999,999.99、NPc −999,999,999.99、其余 0 | G −500,000,000.00；SC −500,000,000.00；IY **−1,000,000,000.00** | `goodwill` / `loss` |

- **9 个组合的见证**：

  | `initialDifference` \ `disposal` | `gain` | `none` | `loss` |
  | --- | --- | --- | --- |
  | `goodwill` | 样例 | c | d |
  | `none` | a | e | f |
  | `bargain` | b | g | h |

- **边界**：
  - a / b：成本与份额相等或低于份额；c / d：价款等于或低于账面价值；
  - r1 / r1′：剩余比例 19.99 与 20.00；r2 / r2′：50.01 与 50.00；r3：全部处置；
  - r4 / r4′：账面价值为负与恰为 0；
  - k：DC 半分进位；k2：负份额半分远离零；
  - i、r4′：调整留存收益为负；j：提取比例为 0。
  - 各有固定用例。

### 宽度

- 合法值最宽 **17 字符**（`-1,000,000,000.00`，w3 的本年投资收益）。其余字段：
  - 账面价值最宽 16 字符（`2,499,800,039.98`，w1）；
  - 输入最宽 15 字符（`-999,999,999.99`）。
- 复算网格（各字段取极值，1,300 组合法）给出各项的最宽值：DC、RC、RS、BA 14；G、差额、SP、SC、SO 15；AC、RE、SR、UP 16；IY 17。
- 复算随机段 20,000 组（种子 86）中，四条恒等式、AC ≥ 0 与 20 ≤ p1 ≤ 50 都没有反例；随机值最宽 14 字符。
- 规则 28 布局与窄屏量测按 17 字符验证；四张结果表都为 2 列（项目、金额），在 390 px 下按 17 字符验证。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `equity-method-transition-claims.ts`） |
| --- | --- | --- |
| `initialDifference` | `goodwill` | RC > RS |
| | `bargain` | RC < RS |
| | `none` | RC = RS |
| `disposal` | `gain` | G > 0 |
| | `loss` | G < 0 |
| | `none` | G = 0 |

随机段计数（20,000 组，种子 86；约 10% 的行强制 RS = RC、10% 强制 P = DC，以保证 `none` 可达）：

| `initialDifference` \ `disposal` | `gain` | `none` | `loss` |
| --- | --- | --- | --- |
| `goodwill` | 1,742 | 400 | 1,688 |
| `none` | 712 | 183 | 775 |
| `bargain` | 5,379 | 1,203 | 5,400 |

整组规则（不计算）：`remaining_still_control` 1,207、`remaining_below_influence` 1,115、`excess_loss` 196。

### 三端措辞

- **说**：
  - 本页实际填入的 10 个数；
  - 剩余持股比例、调整留存收益合计、本年处置前净损益的份额（计入投资收益）、其他综合收益的份额与追溯调整后的账面价值；
  - `initialDifference` 与 `disposal` 两个论断（Claim 原文）；
  - 教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：
  - 合并财务报表中剩余股权按公允价值重新计量及其损益；
  - 剩余股权转为金融资产，或增资由权益法转为成本法；
  - 会计分录（借记、贷记）与过账；
  - 所得税影响；
  - 是否“应当”处置、处置价格是否合理，以及任何建议或保证。
- `NEVER` 词表（复算脚本同名常量，大小写不敏感，9 个组合 × 中英 × 教学开的回答中命中 0 次）：合并财务报表、合并报表、重新计量、金融资产、分录、借记、贷记、所得税、增资、应当、建议、保证、consolidat、remeasur、financial asset、journal、debit、credit、income tax、should、recommend、guarantee。

### Claim 渲染清单

句子在 `equity-method-transition-claim-text.ts`（照 `packages/core/src/contracts/defined-benefit-plan-claim-text.ts`）。下表即复算脚本 D990 段计长度的原文（`recompute-fama86.py` 的 `INITIAL`、`DISPOSAL`），实现须逐字一致。

- 金额都用 `demoAmount` 同款格式。
- {X} = |RC − RS|，{G} = |G|，**取绝对值**，方向由措辞表达；
- {IY} 带符号，为负时用 U+2212。

`initialDifference`：

| 取值 | 中文 | 英文 |
| --- | --- | --- |
| goodwill | 剩余投资成本 {RC} 高于按剩余比例享有的取得日可辨认净资产公允价值份额 {RS}，差额 {X} 为商誉，不调整投资成本。 | Remaining cost {RC} is above its {RS} share of fair net assets: {X} goodwill, no adjustment. |
| bargain | 剩余投资成本 {RC} 低于按剩余比例享有的取得日可辨认净资产公允价值份额 {RS}，差额 {X} 调增投资成本并计入留存收益。 | Remaining cost {RC} is below its {RS} share of fair net assets: {X} added to cost and retained earnings. |
| none | 剩余投资成本 {RC} 等于按剩余比例享有的取得日可辨认净资产公允价值份额，不调整投资成本。 | Remaining cost {RC} equals its share of fair net assets: no adjustment. |

`disposal`：

| 取值 | 中文 | 英文 |
| --- | --- | --- |
| gain | 处置价款 {P} 高于处置部分的账面价值 {DC}，处置收益 {G}；本年投资收益合计 {IY}。 | Proceeds {P} exceed the {DC} carrying amount sold: a {G} gain; investment income {IY}. |
| loss | 处置价款 {P} 低于处置部分的账面价值 {DC}，处置损失 {G}；本年投资收益合计 {IY}。 | Proceeds {P} are below the {DC} carrying amount sold: a {G} loss; investment income {IY}. |
| none | 处置价款 {P} 等于处置部分的账面价值，没有处置损益；本年投资收益合计 {IY}。 | Proceeds {P} equal the carrying amount sold: no gain or loss; investment income {IY}. |

页面结果区在四张表下依次显示这两句（本语言），再显示口径 7 条。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 因处置部分股权丧失控制、但仍有重大影响或共同控制时，剩余股权由成本法改按权益法核算。 | Selling part of a subsidiary but keeping significant influence moves the rest to the equity method. |
| 2 | 剩余投资成本小于按剩余比例享有的取得日可辨认净资产公允价值份额的，差额调增投资成本并计入留存收益。 | A retained cost below its share of the acquisition-date fair value is topped up through retained earnings. |
| 3 | 取得日至处置日被投资单位的净损益、现金股利与其他综合收益按剩余比例追溯调整：以前年度的计入留存收益，本年的计入投资收益，其他综合收益计入其他综合收益。 | Profit, dividends and OCI since acquisition follow at the retained percentage: earlier years to retained earnings, this year to investment income. |

### 结果 JSON 与 ✦ `equityMethodTransition`

- **新范围** `equityMethodTransition`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `convertibleBond`（`:447`–`:451`，`]);` 在 `:452`）之后，注释 `// FAMA-86 (D1331): FA-42's ten cost-to-equity-method inputs; the server swaps in its schema.`。
  - 本项单独合并后 `kind: z.literal(` 为 **105** 项，①② 都合并后为 106。
  - 回答上限 1200 字符（同文件 `:462`）。
  - 与已有范围 `equityMethod`（`:134`–`:135`）不同名，二者互不影响。
- **线上 `input`**：`core/src/contracts/equity-method-transition-schema.ts`，恰好 10 键的严格对象，值都是字符串。
  - 多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；
  - 整组规则 → 200 与 `invalid`，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 16 键：
  - 15 个数值键：`remainingPercent`（两位小数的百分数字符串）、`disposedCarryingAmount`、`disposalGain`、`remainingCost`、`retainedFairShare`、`costLessShare`、`costAdjustment`、`priorShare`、`currentShare`、`ociShare`、`adjustedCarryingAmount`、`retainedEarningsAdjustment`、`surplusReserve`、`undistributedProfit`、`investmentIncome`。都为 `fixed(cents, 2)` 字符串，负数带 `-`（照 FA-41）。
  - `claims`：恰好 2 键 `initialDifference`、`disposal`。
  - 10 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-equity-method-transition.ts`，照 `packages/infra/src/demo-ai-defined-benefit-plan.ts`）：
  - 开头句同 FA-41（同文件 `:16`–`:19`）。
  - 正文 = 事实句 + 结果句 + `initialDifference` 的 Claim + `disposal` 的 Claim。中文直接相接、英文以空格相接（照同文件 `separator`，`:69`）。教学开关开时追加 `"\n\n" + 原理段`。
  - 金额用 `demoAmount`（`packages/infra/src/demo-ai-variance.ts:29`–`:34`）；带符号的值为负时用 U+2212。
  - 事实句：
    - 中文：“原投资成本 {C0}、持股 {P0}%，取得日可辨认净资产公允价值 {FV0}；处置 {PD}%，价款 {P}；以前年度净利润 {NPP}、现金股利 {D}，本年处置前净利润 {NPC}，其他综合收益变动 {OCI}；盈余公积提取比例 {R}%。”
    - 英文：“Cost {C0} for {P0}%, fair net assets {FV0}; sold {PD}% for {P}; prior profit {NPP}, dividends {D}, this year {NPC}, OCI {OCI}; reserve {R}%.”
    - 百分比都两位小数，如 `60.00`。
  - 结果句：
    - 中文：“剩余持股 {P1}%：调整留存收益 {RE}，本年处置前净损益份额 {SC} 计入投资收益，其他综合收益份额 {SO}；追溯调整后的账面价值 {AC}。”
    - 英文：“Retained {P1}%: retained earnings {RE}, this year's share {SC} to investment income, OCI {SO}; adjusted carrying amount {AC}.”
  - 原理段：“会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句（空格相接）+ “ Nothing is posted.”（照 FA-41，同文件 `:72`–`:75`）。
  - 回答长度：
    - 样例（教学开）：中文 + 原理 **656** 字符；英文 + 原理 **1,057** 字符；
    - b：中文 + 原理 659，英文 + 原理 1,070；
    - d：中文 + 原理 650，英文 + 原理 1,054。
    - 全文见复算输出 `== answers` 段。
- **D990**：
  - 登记照 FA-41；新文件 `demo-answer-cases-equity-method-transition.ts`（照 `packages/infra/test/support/demo-answer-cases-defined-benefit-plan.ts`，含本页 `NEVER` 清单）。
  - 搜索起点：样例、a–k、k2、r1′、r2′、r4′、w1、w2、w3；断言覆盖 9 个组合。
  - **结构上界**：范围为 9 个组合 × 中英 × 教学开关。占位取值：
    - 输入：金额取 `999,999,999.99`；带符号输入取 `−999,999,999.99`；百分比取 `100.00`；{P1} 取 `50.00`；
    - {RC}、{RS}、{X}、{P}、{DC}、{G} 取 14 字符（都不超过 999,999,999.99）；
    - {SC}、{SO} 取 15 字符（`−999,999,999.99`）；
    - {RE}、{AC} 取 16 字符（`3,999,999,999.96`）；
    - {IY} 取 17 字符（`−3,999,999,999.96`）。
    - 每个占位都不窄于复算网格中该项的最宽合法值。
  - 结果：中文 544 / 中文 + 原理 727 / 英文 744 / **英文 + 原理 1,141**。中文最宽组合为 `bargain`/`gain`，英文最宽为 `bargain`/`loss`。上限 1200，**余量 59**。四个上界写成精确断言；合法实测最大长度在 PR 中与结构上界分列。
  - 余量只有 59：措辞、开头句或原理段的任何加长都必须先重跑复算脚本。英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**（都在 `convertibleBond` 的对应行之后追加；开工时在实际 base 上重验）：

  | 文件 | `c287ae1e` 上 `convertibleBond` 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:82`、swap 注释 `:231`、联合 `:389` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:65`、`:141` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:133`、`:355` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:150`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:115` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:115`、`:258`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:163` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:94`、分派 `:234` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:70`、`:150`、`:229` |
  | `packages/infra/test/support/demo-answer-cases.ts` | 导入 `:72`、展开 `:158` |
  | `packages/infra/test/support/demo-answer-search-scopes.ts` | 导入 `:164`–`:166`；论断函数 `:388`–`:392` 之后；条目 `:674`–`:682` 之后（`];` 在 `:683`）；`slow` 清单（起于 `:694`，`"convertibleBond"` 在 `:740`）按规则 37 实测决定 |
  | `docs/user/ai.md` | 可转换债券筹资行 `:118` 之后加一行（写明 3 条整组规则的 200 与 `invalid`、10 个 `input` 键、与 `equityMethod`（FA-12，`:51`）的区别）；范围总数写合并时实测值 |

  contracts 子路径三处登记，各在 convertible-bond 之后：`packages/core/package.json`（`:219`–`:221`）、`scripts/check-boundaries-data.mjs`（`:263`–`:265` 与 `:468`–`:470`）、`packages/core/test/package-exports.test.ts`（`:222`–`:224`）。新子路径为 `equity-method-transition`、`equity-method-transition-claims`、`equity-method-transition-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/equity-method-transition/EquityMethodTransition.tsx`。文件拆分照 `packages/web/src/defined-benefit-plan/`：`-form`、`-inputs`、`-result`、`-labels`、`-labels-en`、`use-equity-method-transition`、`.css`。**不放进** FA-12 的 `web/src/long-term-investment/`，以保持专属冲突域。
- **结果区标题**用 `emt.results`“计算结果” / “Results”，`id="emt-results"`。D1313 ②：`emt` 是单个词、不含连字符，`packages/web/test/results-heading.test.ts:29` 的 `/^[a-z]+$/` 过滤后，守护测试才会检查其键与文字；写法照 `DefinedBenefitPlan.tsx:99`–`:101`。
- **结果区内容**：
  1. 四张表，表名与行标签**逐字**照“样例 FA-42”一节的中英文。扣除行带“减：”/“Less:”，加项带“加：”/“Add:”，组成行带“其中：”/“Of which:”（S81 回顾：结果表行名须与样例表逐字一致）。组件测试逐行断言中英行标签。
  2. 表下依次是 `initialDifference` 与 `disposal` 两句论断，再是固定说明（口径 7 条）。
  3. 违反整组规则时，结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁。
  - `aria-label` 为“解读成本法转为权益法” / “Interpret the change from cost to equity method”；`key = 公司`；`month: thisMonth()`（导入自 `packages/web/src/ui/this-month.ts:5`）。
  - 只用 D1106 `onPanel` 与 D1115 `onToggle`。面板初值用 `closedPanel`（导入自 `packages/web/src/ai-interpret/closed-panel.ts:7`）。
  - 阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序（照 `DefinedBenefitPlan.tsx:61`–`:70`）：

  ```text
  emt.pending（解读中） → 有结果则无原因 → 整组规则违反则 emt.outOfScope → firstFieldReason(state, t, "emt")（emt.fixField / emt.missingField）
  ```

  `emt.pending`、`emt.outOfScope`、`emt.fixField`、`emt.missingField`、`emt.stale`、`emt.issue.*` 的中英文逐字照 FA-41 的 `dbp.*` 同名键（`packages/web/src/defined-benefit-plan/defined-benefit-plan-labels.ts:34`–`:41`、`-labels-en.ts:29`–`:36`）；`emt.results` 照 `dbp.results`（同两文件 `:45`、`:41`）。页面标题 `emt.title`：“成本法转为权益法” / “From cost method to equity method”。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/equity-method-transition-loading.test.tsx`（照 `defined-benefit-plan-loading.test.tsx`）。
- **让回答过时的入口**：
  - 10 个字段中任一值的规范值或有效性变化；
  - 切换公司；
  - 载入样例或 `?sample=FA-42`；
  - 切换语言或教学开关，按 S59 共用表。
  - 除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 10 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：P 由 `2600000` 改为 `2600000.001` → 过时（`invalid`）；改为 `2600000.0` 或 `02600000` → 不过时。NPc 由 `0` 改为 `-0` → 不过时（规范值相同）。
  - **合法修改**：
    - FV0 改为 11,000,000（b）→ 第二、三、四张表随之变化，`initialDifference` 换成 `bargain` 的本语言句子；
    - P 改为 1,800,000（d）→ `disposal` 换成 `loss`。
  - **整组规则**：载入样例后 pd 改为 40.01（r1）→ 结果区只显示 `remaining_below_influence` 文案，✦ `blocked`，原因 `emt.outOfScope`；再改为 40（r1′）→ 恢复计算。面板打开时发生，则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 r：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“盈余公积提取比例（%）”。
- **Tab 顺序**：C0、p0、FV0、pd、P、NPp、D、NPc、OCI、r、“载入教学样例 FA-42”、✦，由组件测试断言。
- **输入方式**：10 个字段都为 `inputMode="decimal"`，由组件测试逐字段断言。三个带符号字段的输入说明写“亏损为负”“减少为负”（见标签）。
- **规则 28 布局**：照 FA-41；值列按 17 字符验证。
- **红绿主题**：负数照全站金额规则显示；商誉与负商誉、收益与损失不靠颜色区分，只用行标签与论断句文字；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **导航**：放在“财务会计专题”组（`shell.nav.topics`，`packages/web/src/ui/labels.ts:40`）的“金融工具与长期投资”子组（`heading: "shell.nav.instruments"`，`packages/web/src/app/navigation.ts:88`；标签 `labels.ts:42`）。位置在 `{ to: "/equity-method" }`（`:96`）之后、`{ to: "/business-combination" }`（`:97`）之前。
  - 理由：本页是 FA-12 权益法的延续（同一章“长期股权投资”、同一核算方法），紧挨 FA-12 便于对照；FA-39 企业合并讲取得控制，本页讲丧失控制，夹在两者之间，顺序自然。
  - 侧栏名 `shell.equityMethodTransition`：“成本法转权益法” / “Cost to equity method”（`labels.ts` 中文 `:75`、英文 `:239` 之后）。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/equity-method"`（`:88`，“两圆相交”）之后加 `"/equity-method-transition"`。
  - 路径（“被切开的圆与向外箭头”：一个圆被竖线切开，右侧箭头向外，表示处置部分股权、剩余部分改按权益法）：

  ```text
  M3 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0ZM9 6v12M15 12h6M18 9l3 3l-3 3
  ```

  - 共 66 字符（≤ 90）。`git grep -n -F -e "M9 6v12M15 12h6" c287ae1e -- packages/web/src/app/icons.tsx design/tasks/UI-23-evidence/nav-icons.json` 为 0 行，未与已有图标重复（复算脚本同样检查）。
  - `design/tasks/UI-23-evidence/nav-icons.json` 在 `"/equity-method"`（`:200`–`:203`）之后同步加该键（`meaning`：“切开的圆与向外箭头 = 处置部分股权、剩余改按权益法”），否则 UI-23 的 t1 失败。
  - [UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:166`）之后追加一行并注明“FAMA-86 追加”；计数行（`:168`）同步改写：菜单项 100 → 101，共 117 → 118（与 ② 都追加时，后合并者 rebase）。
  - 与 FA-12 的“两圆相交”共用左圆，有意表示同一投资；区别在竖线与箭头。若实现者或 QA 认为不易辨认，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-84“D1253 自查”的冷路径与已加载路径；清空的字段改为 r。
- **窄屏**：390 px，中、英各一次，用 w1、w3 与 n3（NPp = `1,500,000`）。量测项照 FAMA-84：
  - 四张表项目列每格 ≥ 8rem；
  - 英文每个单词恰 1 个矩形（最长行标签 “Add: share of this year's profit before the disposal (to investment income)”，最长字段标签 “Identifiable net assets at fair value on acquisition”）；
  - 最宽值单元格（17 字符）1 个矩形，且 `scrollWidth ≤ clientWidth`；
  - `document.documentElement.scrollWidth ≤ 390`；
  - n3 的阻断原因“先修正“以前年度净利润（亏损为负）”。”在 ✦ `title` 与页面说明中一致。
  - PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-fa42-gui.slow.test.ts`（照 `textbook-sample-fa41-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，在样例目录 FA 节“长期股权投资”组的 FA-42 行（在 FA-12 行之后）点“打开”；落在 `#/equity-method-transition`，10 个字段已填好，地址里已没有 `sample`。
  2. 四张表与样例逐值相符：处置损益 600,000.00、剩余投资成本 4,000,000.00、追溯调整后的账面价值 4,760,000.00、本年投资收益合计 800,000.00；两句论断为 `goodwill`、`gain` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **480,000.00、200,000.00、80,000.00、4,760,000.00、400,000.00、600,000.00、800,000.00**，含两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：
     - FV0 改为 11,000,000（b）：调整投资成本 400,000.00、账面价值 5,160,000.00，论断句换成 `bargain`；再开 ✦，回答引用 **880,000.00、5,160,000.00、4,400,000.00** 与“调增投资成本并计入留存收益”/“added to cost and retained earnings”。
     - P 改为 1,800,000（h）：处置损失 200,000.00、本年投资收益 0.00，论断句换成 `loss`。
  5. **可见的阻断**：
     - pd 改为 40.01（r1）：结果区只显示 `remaining_below_influence` 文案，✦ `aria-disabled="true"`，`title` 为本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
     - 再清空 r：原因变为“还缺“盈余公积提取比例（%）”……”。
  6. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`）：
  - 新增 `infra/test/support/textbook-walkthrough-fa42.ts`（照 `textbook-walkthrough-fa41.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa41` 导出（`:51`）之后导出 `walkFa42`。
  - 按文件头规则（`:5`–`:6`），在用例 `walkthrough-fa-7`（`:156`）中 `walkFa41` 调用（`:163`）之后、`fillFa2`（`:164`）之前调用；用例标题串（`:156`）改为 “FA-38, FA-39, FA-40, FA-41, FA-42, FA-2”；文件头 FAMA-84 说明（`:28`）之后加一行 FAMA-86 说明。
  - 该用例在 #1201 实测 16.2 s；**超过 60 s**（看最近一次 Full 的实测）时，按 D1134 拆出第八个用例并补一行拆分说明。
  - 步骤（只用键盘）：打开 FA-42 → 核对四张表 → ✦ 回答 → FV0 改为 11,000,000（b）→ P 改为 1,800,000（h）→ pd 改为 40.01（r1，整组规则）→ 清空 r。
  - 390 px 矩阵：w1 中文 / 绿、w3 英文 / 红、n3 中英各一次。金额比较按 D1228 调用 `money()`。
  - 位 A（B36/B37）可能同时改 `textbook-walkthrough-fa41.ts` 与本慢测文件，后合并者 rebase（见“冲突域”）。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s82-equity-method-transition.test.ts`，照 `ai-interpret-fa-s81-defined-benefit-plan.test.ts`）：
  - 样例、a–k、k2、r1′、r2′、r4′ 得到完整回答，且只含对应组合的说法；
  - r1、r2、r3、r4 → 200 与 `invalid`，模型调用 0 次；
  - n1–n4、n6 → 400，模型调用均 0 次；n5 正常回答；
  - 隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa42-equity-method-transition.test.ts`，照 `fa41-defined-benefit-plan.test.ts`：样例、b、d 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `c287ae1e` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | 相近说法（处置、丧失控制、剩余股权） | 0（PR 在 head 上重跑，逐条分类） |
| P1″ | 见“现状缺口”P1″ | 相近功能（FA-12 成本法对照、FA-13 工作底稿调整） | 84（PR 在 head 上重跑，新增行逐条分类） |
| P3 | `git grep -n -I -e "toHaveLength(80)" -e "样例共 80" -e "80 行" -e "目录 80" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "equity-method" -e "business-combination" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-12" -e "FA-41" -e "MA-39" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 FA 走查 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `c287ae1e` | 本项单独合并后 | ①② 都合并后 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 80（FA 41） | 81（FA 42） | **82** | `demo-textbook.test.ts:197`；契约上限 `.max(100)`（`packages/core/src/contracts/demo-textbook.ts:176`）不触及 |
  | FA 分组数 | 29 | **29** | 29 | `demo-textbook.test.ts:276` `["FA", 41, 29]` → `["FA", 42, 29]`（MA 行 `:277` 由 ② 改） |
  | ✦ 范围 | 104 | 105 | **106** | 见 P2 命令 |
  | 导航 | 100 | 101 | **102** | 见 P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - **ID 顺序表** `packages/core/src/textbook/catalogue.ts`：`"FA-42"` 加在 `"MA-39"`（`:253`）之后、`"FA-37"`（`:254`）之前；② 的 `"MA-40"` 在 `"FA-42"` 之后。这照 FAMA-84/85 的做法：新页面样例按合并批次追加在 FA-37 账簿样例之前。
    - 契约顺序串（`demo-textbook.test.ts:75`）末尾因此为 “… FA-41 MA-39 FA-42 MA-40 FA-37”（② 未合并时为 “… FA-41 MA-39 FA-42 FA-37”）。
    - 路由联合在 `| "/defined-benefit-plan";`（`:150`）之后追加（`;` 移到新行），注释 `// FAMA-86 (D1331): FA-42 joins the long-term equity investment group with FA-12.`。
  - **`catalogue-fa.ts`**：
    - 导入在 FA-41 导入（`:44`）之后、FA-37 导入（`:45`）之前；
    - figures 导入在 `fa41`（`:77`）之后；
    - 条目在 FA-41 条目（`:282`–`:287`）之后、FA-37 条目（`:288`–`:296`）之前。
  - **`references`**：写 `{ book: "cpa-kuaiji", chapters: ["长期股权投资"] }`（与 FA-12 相同，`packages/core/src/textbook/fa12-equity-method.ts:37`）。
    - FA 节分组取 CPA《会计》章名，故 FA-42 **加入已有组“长期股权投资”**，不开新组。组按目录中首次出现排序，位置不变；分组表 `demo-textbook.test.ts:224` 改为 `["FA", "长期股权投资", ["FA-12", "FA-42"]]`（组内按目录顺序）。
    - 组名与组内顺序以 `textbookSampleGroups` 实际输出为准；不符时停下报 PO。
  - **路由表与来源表**：
    - 路由表在 MA-39 行（`demo-textbook.test.ts:181`）之后、`];`（`:182`）之前加 `["FA-42", "/equity-method-transition"]`；
    - 来源表在 MA-39 行（`:505`）之后加 `["FA-42", "/equity-method-transition", "/equity", "FAMA-86"]`。第三列照相邻行的前缀写法（如 `:504` 的 `"/defined"`），以实际 base 为准。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateEquityMethodTransition(" -e "equityMethodTransitionClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`equityMethodTransitionClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：
   - 位置：侧栏“财务会计专题” → “金融工具与长期投资”子组 → “成本法转权益法”页（在长期股权投资（权益法）之后、企业合并之前），结果区标题“计算结果”旁一个 ✦“解读成本法转为权益法”。
   - 10 个字段都有效且不违反整组规则时可按。
   - 按下后，面板先念页面上实际填的 10 个数，再说剩余比例、调整留存收益、本年份额、其他综合收益份额与追溯调整后的账面价值，最后给两个论断。样例为：“剩余投资成本 4,000,000.00 高于……差额 400,000.00 为商誉，不调整投资成本。处置价款 2,600,000.00 高于处置部分的账面价值 2,000,000.00，处置收益 600,000.00；本年投资收益合计 800,000.00。”
   - 教学开关开时追加 3 句原理。
   - 公司页样例目录的 FA-42 行可直达本页（`?sample=FA-42`）。
2. **阻断时可聚焦、可读原因**：
   - 字段为空或有误时，点名**第一个出问题的字段**（D1280 ②）；违反整组规则时，说明“不在本页范围，先修改输入”。
   - 按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。
   - 由教学样例 E2E 步骤 5 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `equity-method-transition-claim-text.ts` 的同一组句子（规则 31），判定只在 `equity-method-transition-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与三条整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：以下文字都满足 `scrollWidth ≤ clientWidth + 1`：页面标题、四个字段组标题、10 个字段标签、四张结果表的列头与行标签、两句论断、规则文案、阻断说明、样例按钮、✦ 按钮文字。390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 与 w3 英文（17 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦ 与“处置部分”表首行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 r1（整组规则）一张。CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/equity-method-transition`，为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,141 ≤ 1200（余量 59）；合法实测最大值在 PR 中分列。
5. **键盘**：Tab 依次到达 10 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **标签出处**：
   - PR 列出本页每个中英标签在 `-labels.ts` / `-labels-en.ts` 中的 `path:line`，与上文“输入”“样例 FA-42”“入口”三节逐字核对（S79 回顾行动项）。
   - **结果表行名与样例表逐字一致**，扣除行带“减：”/“Less:”（S81 回顾行动项 1）。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：
- 每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；
- 每个新文件 ≤ 250 行（figures 另立 `figures-fa42.ts`）；
- 计算、论断、句子、字段、schema 分文件。

另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 格式化用 `fixed`；✦ 原因与深链只用 `management/calculator-page.ts`；`thisMonth` 与 `closedPanel` 只从共享模块导入（S81 ⑤，#1202）；四张表共用一个“项目 / 金额”行渲染函数；带符号字段的解析复用或照搬 FA-36 的正则，金额上限、百分比上限只定义一次 | PR 附 `git grep -c -e "export function firstFieldReason(" -e "export const closedPanel" -e "export function thisMonth" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" -e "function thisMonth" -e "closedPanel: PanelState" <head> -- packages/web/src/equity-method-transition` 为 0 行 |
| 共享常量 | 新增任何被两个以上路由导入的共享常量或模块，须先看 bundle 是否把它拆成新 chunk；若会拆，按 CHUNK-01（D974）加进 `packages/web/vite.config.ts` 的 `copyPerImporter`（`:14`–`:19`，现有 `closed-panel` `:17`、`this-month` `:18`） | PR 附读键 run 的 chunk 列表；无新共享 chunk |
| 命名 | 标识符前缀 `equityMethodTransition`（类型 `EquityMethodTransition*`），文件与目录 `equity-method-transition*`；页面文案键前缀 `emt.`，导航键 `shell.equityMethodTransition`；字段键用上表英文业务名，不用 `C0`、`NPp` 等缩写 | 组件测试断言 `emt.*` 中英键集合相同 |
| 精确计算 | 计算只在 calc 文件一处；金额为分、百分比为万分之一的 bigint 运算；六处舍入共用一个“分数按分半分远离零”函数 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round" <head> -- packages/core/src/contracts/equity-method-transition*`，为 0 行 |

热点文件只追加，并在 PR 中写明。

## 冲突域

- **专属文件**：
  - 页面 `web/src/equity-method-transition/`；
  - 契约 `core/src/contracts/equity-method-transition*.ts`（`equity-method-transition`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；
  - 应用层 `core/src/application/equity-method-transition.ts` 与 `ai-interpret-scopes/equity-method-transition.ts`；
  - 演示 `infra/src/demo-ai-equity-method-transition.ts`；
  - 标签 `web/src/ai-interpret/interpret-labels-equity-method-transition.ts`；
  - 样例 `core/src/textbook/fa42-equity-method-transition.ts`、`fa42-equity-method-transition-contrasts.ts`、`equity-method-transition-types.ts`、`figures-fa42.ts`；
  - D990 用例文件、E2E、走查支持文件、HTTP、场景与页面测试。
- **共享追加文件**（都只追加）：
  - **教材**：
    - `catalogue.ts`：路由联合 `:150` 之后，ID 顺序表 `:253` 之后；
    - `catalogue-fa.ts`：见“目录位置与分组”；
    - `textbook/index.ts`：FA-41 块（`:718`–`:734`）之后、fa37 导出（`:735`）之前；
    - `contracts/demo-textbook.ts`：路由表 `"/business-combination"`（`:55`，注释 `:54`）之后，注释 `// FAMA-86 (D1331): FA-42's page, in the long-term equity investment group with FA-12.`。
  - **路由与页面登记**：
    - `packages/web/src/app/routes.ts`：`["/equity-method", Page.EquityMethod]`（`:50`）之后；
    - `packages/web/src/app/lazy-pages.ts`：`EquityMethod`（`:113`）之后；
    - `packages/web/test/app-route-table-baseline.ts`：路由块在 equity-method 块（`:106`–`:113`）之后、business-combination 注释（`:114`）之前，注释 `// FAMA-86 (D1331): appended after equity-method.`；导航行在 equity-method 行（`:749`）之后、business-combination 块（`:750`–`:756`）之前。
  - **导航、标签与图标**：
    - `navigation.ts`：`:96` 之后；
    - `packages/web/src/ui/labels.ts`：中文 `:75`、英文 `:239` 之后；
    - `packages/web/test/App.test.tsx`：“金融工具与长期投资”子组断言（`:486`–`:498`）中，`shell.equityMethod`（`:494`）之后、`shell.businessCombination`（`:495`）之前；
    - `icons.tsx`、`nav-icons.json`、UI-23 映射表。
  - **测试与登记表**：
    - `demo-textbook.test.ts`：顺序串 `:75`、路由表 `:181` 之后、样例数 `:197`、分组表 `:224`、分节计数 `:276`、来源表 `:505` 之后；
    - “登记”表中各文件；contracts 子路径三处；`demo-answer-*` 两个支持文件；
    - 走查支持文件 `textbook-walkthrough-samples.ts` 与 FA 走查慢测；
    - `scripts/test-shard-weights.json` 末尾（末项 `:1287`、`}` `:1288`；D821）。
  - **用户文档**：
    - `docs/user/teaching-samples.md`：在 FAMA-84 样例数行（`:108`）之后加“FAMA-86 / FA-42 起样例共 N 个”；在 FA-41 目录行（`:125`）之后加“FA-42 起公司页有 N 行样例目录”；表格在 MA-39 行（`:211`）之后、FA-37 行（`:212`）之前加 FA-42 行（N 为合并时实际值）。
    - `docs/user/ui-guide.md`：在 FAMA-85 行（`:241`）之后加一行。
    - `docs/user/ledger.md`：在设定受益计划节（`:376`–`:385`）之后、`## 成本结转过账`（`:387`）之前加 `## 成本法转为权益法（FA-42，S82）`，写入口、输入、三条整组规则、教学样例与对照（b、d、r1），并写一句与 FA-12 的区别（负商誉计入留存收益而非营业外收入）。FA-12 节（`:96`–`:104`）不改。
    - `docs/user/ai.md`：见“登记”表。
    - **逐行检查句末不被截断**（S76/S77 MA-33 文档截断的教训）。
- **与位 A（B38 本地日期；B36/B37 FA-41、MA-39 页面可读性）**：
  - 并行。**位 B 与位 C 都不得修改 `packages/web/src/ui/this-month.ts`**：B38 会改它。本页只 `import { thisMonth }`，不改其签名与实现；B38 若改了导出名或签名，后合并者 rebase 时跟随。
  - B36/B37 可能改 FA-41 页面文件、`textbook-walkthrough-fa41.ts` 与 FA 走查慢测。本项只在走查慢测中追加一行调用与一行文件头说明，不改 FA-41 文件；同一文件冲突时，后合并者 rebase。
- **与位 C ② FAMA-87 MA-40（D1332，`projectSensitivity`）**：
  - 两项**并行**，同一批共享文件都是**追加**。
  - 登记处顺序固定为 `convertibleBond`、`equityMethodTransition`、`projectSensitivity`；目录顺序 FA-42 在 MA-40 之前（都在 FA-37 之前）。
  - 导航（本项在“金融工具与长期投资”，② 在管理会计组）、图标位置与走查文件（本项 FA 走查，② MA 走查）预计不相邻（以 FAMA-87 为准）。
  - 后合并者 rebase，把计数（样例、✦ 范围、导航、UI-23 计数行、用户文档 N、权重末尾）改为实际值。两项都不加迁移，迁移号无冲突。
- **权重**：本项新键按 D821 追加在 `scripts/test-shard-weights.json` 末尾；与位 A、位 C 同时追加时，后合并者 rebase。
- **不改**：
  - FA-12 页面与契约（`web/src/long-term-investment/`、`core/src/contracts/equity-method*`）及其用户文档节；FA-13、FA-39；
  - `web/src/ai-interpret/` 共用代码（除追加本页登记）、`interpret-button.tsx`、`closed-panel.ts`；
  - `packages/web/src/ui/this-month.ts`（位 A 专属）；
  - `management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；
  - 已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–k、k2、r1′、r2′、r4′、w1–w3 的结果与论断逐值相符。性质测试（固定种子）断言 DC + RC = C0、AC = RC + RE + SC + SO、RE = SR + UP、IY = G + SC、BA = max(RS − RC, 0)、合法结果 AC ≥ 0 与 20 ≤ p1 ≤ 50。舍入只有六处，都为半分远离零（k 断言 3,000,000.005 → 3,000,000.01；k2 断言 −0.005 → −0.01） | 契约单测 |
| 2 | **字段**：n1–n6 照上表；先 trim 再查长度；带符号字段 `-0` 读作 0，其余字段 `-0` 为 `invalid`；原持股 50.01–100.00、处置比例 0.01–99.99、提取比例 0.00–100.00；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：唯一判定在 `equity-method-transition-claims.ts`；9 个组合各有固定见证；r1 / r1′、r2 / r2′、r3、r4 / r4′ 各有用例；整组规则只在字段都有效时判定，按 `remaining_still_control`、`remaining_below_influence`、`excess_loss` 顺序 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单与 `NEVER` 词表任一项；Claim 渲染清单中英逐行对应，与复算脚本逐字一致；{X}、{G} 取绝对值 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 105 项（② 先合并则 106）；严格 10 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 16 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 9 个组合；结构上界精确断言（中 544 / 中 + 原理 727 / 英 744 / 英 + 原理 1,141）；合法实测最大长度在 PR 中分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、整组规则、第 i 行；Tab 顺序；10 个字段 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → outOfScope → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）。样例计算后打开面板得到 AI 解读，回答以本语言引用 480,000.00、200,000.00、80,000.00、4,760,000.00、400,000.00、600,000.00、800,000.00，含两句 Claim 原文。步骤 4 改 FV0 后回答引用 880,000.00、5,160,000.00、4,400,000.00，论断由 `goodwill` 变 `bargain`；改 P 后 `disposal` 变 `loss`。步骤 5 整组规则与点名字段的阻断可见。中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：以下各项按合并时实际值同步：目录条数、FA-42 位于“长期股权投资”组 FA-12 之后、FA 组数仍 29、分节计数、顺序串、来源表、路由表、导航数与用户文档。P1′、P1″、P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“金融工具与长期投资”子组在长期股权投资（权益法）之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-fa-7`（或按 D1134 拆出的新用例）步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串（含 `--first-screen-raw +600`）通过；附两次 run 链接（读键、带预算） | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 a–k、k2、r1–r4、r1′、r2′、r4′、w1–w3、n3。确认以下说法正确：“处置部分的账面价值”“剩余投资成本”“商誉”“调整留存收益”“追溯调整”“投资收益”“其他综合收益”。确认读者能看懂“负商誉计入留存收益而非营业外收入”与“以前年度份额计入留存收益、本年份额计入投资收益”的区别；口径第 3、4 条读者能理解；侧栏新图标在浅色与深色下可辨，且能与 FA-12 图标区分 | QA 回执 |
| 16 | **界面可读性 6 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书四条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次 bigint 运算（六次分数舍入）；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（D1324，每个页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变）。其余各项以 FA-41 实测为基础，约 ×1.05 向上取整。FA-41 实测（#1201，run [51235425177](https://github.com/lingshf/ai-native-erp/actions/runs/51235425177)）：首屏 gzip +148、原始 +405；route `src/defined-benefit-plan/DefinedBenefitPlan.tsx` +45,279、chunk +7,017、CSS +489；Companies +13；interpret-panel +297。

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | D1324。导航一项 + 路由登记 + 标签键 + 图标路径（66 字符；FA-41 为 89 字符） |
  | 首屏原始 | ≤ +600 B | D1324。由 `--first-screen-raw +600` 判定（`scripts/measure/README.md:81`，判定规则 `:87`–`:88`） |
  | 新路由 `EquityMethodTransition.tsx`（route） | ≤ +48,128 B | FA-41 +45,279 × 1.05 ≈ 47,543，向上取到 1 KiB 的整数倍 = 48,128（47 KiB）。本页 10 个字段、四张 2 列表，与 FA-41 的 8 个字段、三张 2 列表相当 |
  | 新路由 chunk | ≤ +10,240 B | FA-41 +7,017 × 1.05 ≈ 7,400，为两个论断与带符号字段预留到 10 KiB |
  | 页面 CSS chunk | ≤ +700 B | FA-41 +489 × 1.05 ≈ 514，为四张表预留 |
  | 公司页 `Companies.tsx`（route、chunk 各一） | ≤ +32 B | 目录一行（不开新组；FA-41 +13） |
  | 面板 `interpret-panel.tsx`（route、chunk 各一） | ≤ +450 B | 标签登记一行（FA-41 +297，MA-39 +216） |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的 route 与 chunk 一律 ±0（`scripts/measure/README.md:87`–`:88`）；实测有变的键须列入预算串并在 PR 中说明 |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/equity-method-transition/EquityMethodTransition.tsx=+48128 --chunk src/equity-method-transition/EquityMethodTransition.tsx=+10240 --chunk assets/EquityMethodTransition.css=+700 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  - 先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。
  - 实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。
  - ② 或位 A 先合并时，首屏基线随之变化，仍按 +200 / +600 计本项增量；后合并者 rebase 后重跑。
- **基线命令**（本地，开工与提交前；Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`。测试用 `npm run test:changed`。新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（金额为分、百分比为万分之一的整数）独立复算，只用标准库：

- **脚本与输出**：[`FAMA-86-evidence/recompute-fama86.py`](FAMA-86-evidence/recompute-fama86.py) 与 `recompute-fama86.out.txt`，**与本书同一 PR 入库**。
  - 复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-86-evidence/` 下运行 `python recompute-fama86.py > recompute-fama86.out.txt`。
  - `git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(86)`；末行 `ALL MATCH`。
- **输出覆盖**：
  - 样例与对照用例 a–k、k2、r1–r4、r1′、r2′、r4′ 的结果、论断与整组规则；9 个组合的见证；n1–n6 的字段结论；
  - 极值网格（1,300 组合法）的各项最宽值，及 w1–w3；
  - 随机段 20,000 组的 9 个组合与 3 条规则计数、恒等式检查、宽度；
  - D990 结构上界（并检查每个占位不窄于网格最宽值）、`NEVER` 词表检查，以及样例、b、d 的回答长度与全文；
  - 图标路径、长度与在 `c287ae1e` 上的唯一性；
  - 本书引用的上界、回答长度、随机计数、最宽值与图标长度逐项比对（`BOOK`）。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 合并财务报表中的处理（剩余股权按处置日公允价值重新计量、处置损益的合并口径）；
- 剩余持股低于 20%（转为金融资产）、仍有控制的部分处置、增资由权益法或金融资产转为成本法、金融资产转为权益法；
- 取得日公允价值与账面价值不同时的净利润调整、内部交易、减值、其他所有者权益变动（资本公积）、本年处置前宣告的现金股利；
- 超额亏损（整组规则停下）、所得税影响；
- 多次处置或多期连算；
- FA-12、FA-13、FA-39（不改）；读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1331 | FAMA-86 FA-42 成本法转为权益法（S82 ①，位 B）（TL 分配编号；题目与设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：因处置部分股权丧失控制、剩余仍有重大影响或共同控制时，个别报表中剩余股权由成本法转为权益法的处置损益、初始投资成本比较与追溯调整。路由 `/equity-method-transition`，文案键前缀 `emt.`，结果区 `id="emt-results"`（D1313 ②）。导航在“金融工具与长期投资”子组，长期股权投资（权益法）之后、企业合并之前，侧栏名“成本法转权益法”；图标“被切开的圆与向外箭头”（66 字符，D1292 ③）。样例 FA-42（成本 6,000,000、持股 60%、取得日净资产公允价值 9,000,000；处置 20% 得 2,600,000；以前年度净利润 1,500,000、股利 300,000，本年 500,000，其他综合收益 200,000，提取 10%；处置收益 600,000，商誉 400,000，调整留存收益 480,000，账面价值 4,760,000，本年投资收益 800,000）加入已有 FA 组“长期股权投资”（FA-12 之后；组名以 `textbookSampleGroups` 为准）。①② 都合并后样例 82、范围 106、导航 102、FA 组 29；不加迁移；<br>② **字段**：10 个，均必填。原持股 50.01–100.00，处置比例 0.01–99.99，提取比例 0.00–100.00，原投资成本 0.01 起；以前年度净利润、本年处置前净利润、其他综合收益累计变动带符号（照 FA-36，`-0` 读作 0），其余不带符号；<br>③ **整组规则**：依次为 `remaining_still_control`（剩余 > 50%）、`remaining_below_influence`（剩余 < 20%，含全部处置）、`excess_loss`（追溯调整后账面价值 < 0）；只在字段都有效时判定，返回 200 与 `invalid`；<br>④ **计算**：Fraction 精确运算，DC、RS、SP、SC、SO、SR 六处各按分半分远离零舍入一次；负商誉调增投资成本并计入留存收益（不是营业外收入）；以前年度净损益扣除股利的份额计入留存收益并按提取比例拆分，本年处置前份额计入投资收益，其他综合收益份额计入其他综合收益；<br>⑤ **论断**：`initialDifference`（`goodwill` / `bargain` / `none`）× `disposal`（`gain` / `loss` / `none`），9 个组合全部可达且各有固定见证；回答中差额与处置损益取绝对值；<br>⑥ **✦ 阻断顺序**：pending → 有结果无原因 → outOfScope → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298），`thisMonth` 与 `closedPanel` 从共享模块导入；结果表行名与样例表逐字一致，扣除行带“减：”（S81 回顾）；<br>⑦ **D990**：结构上界 中 544 / 中 + 原理 727 / 英 744 / 英 + 原理 1,141，余量 59；<br>⑧ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B（`--first-screen-raw +600`）；新路由 route ≤ +48,128 B、chunk ≤ +10,240 B、`assets/EquityMethodTransition.css` ≤ +700 B；Companies ≤ +32 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查进 `walkthrough-fa-7`，超 60 s 按 D1134 拆分；权重新键按 D821 追加在末尾。与位 A（B38、B36/B37）和位 C ② FAMA-87（D1332）并行，同批文件都追加；登记顺序 `convertibleBond`、`equityMethodTransition`、`projectSensitivity`，后合并者 rebase；位 B 不改 `packages/web/src/ui/this-month.ts`；<br>⑩ 不做合并报表重新计量、转为金融资产、增资转换、超额亏损与所得税；不改 FA-12、FA-13、FA-39；<br>⑪ 待 PO 定 4 条（股利只取以前年度、按比例判断控制与重大影响、负的留存收益按比例拆分、两种 `-0` 处理）按本书取法开工，评审若改须同步改本书、复算与本行 | 场景 | 本书；`FAMA-86-evidence/`；[S82](S82.md) ①；D1324；FA-12（FAMA-30，D1042）；FAMA-84（D1326）；FAMA-85（D1327）；FA-36；D1298；D1280 ②；D1292 ③；D1313；D990；D1253；D1134；D821；D974 |
