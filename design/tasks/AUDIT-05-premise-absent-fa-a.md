# AUDIT-05：P1-甲“前提不存在”修正（FA-7、FA-8、FA-9、FA-10、FA-11、FA-13）

- 来源：[AUDIT-04 清单](AUDIT-04-inventory.md)（#901，main `142b9df`）第六节拆分建议 P1-甲，10 行：FA7-1、FA8-2、FA9-1、FA10-2、FA10-4、FA11-1、FA11-2、FA13-3、FA13-5、FA13-6。设计决定 D1152（PO 提议，TL 批准申领）；Backlog 位置见 [S62 · S63 候选 Backlog](S62.md#s63-候选-backlogaudit-04-拆分d1151)（D1151）。
- 基线：main `142b9df`。前缀 `web/`、`core/`、`infra/` 分别指 `packages/web/src/`、`packages/core/src/`、`packages/infra/src/`。开工时若行号已变，以新 main 上的位置为准，PR 正文写明（规则 18）。
- 规则：S60 规则 23（论断只在一处判定）、27，S61 规则 29–31（D1147）。分类口径沿用 D1150：P1 = 某端说出一个不存在的关系、事件、对象、原因或差额，且没有“当……时”之类的出口。

## 来由

这 10 行都是同一类问题：✦ 演示回答或 Copilot 出站固定句假定某个关系或分录一定存在，没有按结果判断。在清单给出的反例输入下，回答说的话是错的。页面结果区在这 10 行上都没有同义论断（清单逐行核对过；页面静态“会计原理”面板只讲一般原理，见检索表 S4），所以本任务只改出站和演示两端，页面不改。

## 设计

### 1. 位置与做法

- 判定放进各页**现有**的 contracts 模块。下表的 6 个子路径都已经登记，本任务**不新增子路径**，也不改登记的三处。
- **新增的判定函数单独导出，不并入页面已在用的判定函数**。原因：页面不说这些句子，不需要读它们；单独导出时，页面的打包结果按 tree-shaking 保持 ±0（见验收 9）。同一论断仍只在一处判定（规则 23）。
- 判定只用整数分（BigInt）、结果中已有的枚举字段或 `entries` 的 `step`，不用显示文本或 `Number`。
- 出站：表中标“钩子”的，把固定句里有前提的部分删去，改由范围的 `claims?(context)` 钩子（`registry.ts:108–111`）按判定生成，写法照 `profitAppropriationClaimsInstruction`。结果为 `invalid` 时钩子返回空串。只讲概念、不作判断的句子保留。
- 演示：只改下表点名的句子，其他 ✦ 措辞不动。

| 范围 | 判定函数（名可由开发调整） | 模块 | 出站 | 演示 |
| --- | --- | --- | --- | --- |
| FA-7 `badDebtAllowance` | `badDebtAllowanceAnswerClaims` | `core/contracts/bad-debt-allowance.ts` | `core/application/ai-interpret-instructions.ts:187–188` 删去固定句，新增钩子（范围对象在 `ai-interpret-scopes/bad-debt-allowance.ts`） | `infra/demo-ai-bad-debt-allowance.ts:27–28` |
| FA-8 `inventoryCosting` | 不新增；用已有 `inventoryCostingClaims(...).pageRanks` | `core/contracts/inventory-costing.ts` | 不改 | `infra/demo-ai-inventory-costing.ts:35–38`、`:47–49` |
| FA-9 `inventoryWriteDown` | `inventoryWriteDownAnswerClaims` | `core/contracts/inventory-write-down.ts` | 不改 | `infra/demo-ai-inventory-write-down.ts:12–13` |
| FA-10 `profitAppropriation` | `profitAppropriationAnswerClaims` | `core/contracts/profit-appropriation.ts` | `ai-interpret-scopes/profit-appropriation.ts:70–71` 删去“drawn first, then …”，由已有钩子（`:81–89`、`:98`）一并生成 | `infra/demo-ai-profit-appropriation.ts:19`、`:24`、`:50–51` |
| FA-11 `deferredTax` | 不新增；用结果已有的 `deferredEffect` | `core/contracts/deferred-tax-figures.ts:61` | `ai-interpret-scopes/deferred-tax.ts:73–74` 删去“explain why the expense differs …”，新增钩子 | `infra/demo-ai-deferred-tax.ts:29–30` |
| FA-13 `consolidationElimination` | `consolidationEliminationAnswerClaims` | `core/contracts/consolidation-elimination.ts`（读 `entries`） | `ai-interpret-scopes/consolidation-elimination.ts:66–72` 删去两段固定句，新增钩子 | `infra/demo-ai-consolidation-elimination.ts:25–26`、`:32–33` |

### 2. 各行的判定与说法（规则 31：全部取值，每个取值一条反例）

| 行 | 判定字段与全部取值 | 每个取值的说法（中 / 英同义） | 反例输入（每个取值一条） |
| --- | --- | --- | --- |
| FA7-1 | `requiredVsAdjustment`：`differ`（调整前余额 ≠ 0）/ `equal`（调整前余额精确为 0，含无应收时 0 = 0）。按 `existingAllowance` 的整数分判定 | `differ`：原句（“与本期计提不是同一个数” / “that is not this period's charge”），出站要求说明两者不同。<br>`equal`：“调整前余额为 0，应有余额即本期调整额” / “with nothing before adjustment, the required balance is this period's adjustment”；无应收时两者都为 0.00，照此句说。出站同义 | `differ`：FA-7 样例。<br>`equal`：清单 FA7-1 明细的调整前余额 0 输入（应有 10205.78 = 计提 10205.78）；`fa7Contrasts.noReceivables`（`core/textbook/fa7-bad-debt-allowance.ts:102`） |
| FA8-2 | 读已有 `pageRanks`：`ordered`（至少一法被标）/ `allEqual`（三法都不标：三项相等，含本月无发出） | `fifoPosition` 为 `uniqueLowest` / `uniqueHighest`，或为 `neither` 且 `ordered`：原句不变，附“这个顺序只由本组结果得出……”。<br>`allEqual`：改说“三种方法的发出成本相等，本组结果没有高低顺序” / “all three methods give the same cost of goods sold, so this result shows no order”，**不附**顺序说明 | `ordered`：FA-8 样例；AUDIT-03 的部分并列用例。<br>`allEqual`：清单 FA8-2 明细的 `noIssue`（无发出）与单价不变输入 |
| FA9-1 | `aggregateVsItemised`：`less` / `equal` / `greater`，比较 `aggregateShortfall` S 与 `totals.requiredAllowance` R 的整数分 | `less`：原句（“按总额比较差额只有 S 元” / “a shortfall of only S”）。<br>`equal`：“按总额比较差额 S 元，与逐项比较的应有准备相同” / “the totals show the same shortfall, S, as the items”，不说“只有”。<br>`greater`：“按总额比较差额 S 元，大于逐项应有准备 R 元” / “the totals show S, more than the R the items require”，不说“只有” | `less`：FA-9 样例。<br>`equal`：单项输入；多项都跌价输入；无跌价（S = R = 0）。<br>`greater`：清单 FA9-1 明细的可变现净值为负输入（5200.00 > 5000.00） |
| FA10-2 | `reservesDrawn`：`both` / `statutoryOnly` / `discretionaryOnly` / `none`，按两项公积的整数分是否为 0 | `both`：原句（“先提取法定……再提取任意……” / “drawn first, then …”）。<br>`statutoryOnly`：只说提取法定盈余公积，“未提取任意盈余公积”。<br>`discretionaryOnly`：“未提取法定盈余公积”，再说任意盈余公积。<br>`none`：“本年未提取盈余公积” / “no surplus reserve is drawn this year”。出站钩子同义，`none` 时要求不说提取顺序 | `both`：FA-10 样例。<br>`statutoryOnly`：任意比率 0。<br>`discretionaryOnly`：法定公积已达上限（`statutoryRoom` 0）且任意比率 > 0。<br>`none`：`fa10Contrasts.lossYear`（`core/textbook/fa10-profit-appropriation-contrasts.ts:103`）；两比率都为 0 |
| FA10-4 | `dividendsDeclared`：`declared`（股利 ≠ 0）/ `none`（精确为 0） | `declared`：原句。<br>`none`：“本年未宣告现金股利，期末未分配利润等于可供投资者分配的利润 X 元” / “no cash dividend is declared, so ending retained earnings equal the profit available, X”。`unrecoveredLoss` 分支（`:45–48`）不变 | `declared`：FA-10 样例。<br>`none`：股利 0 的对照用例（清单 FA10-4 明细） |
| FA11-1 | 读 `deferredEffect`：`expense` / `benefit` / `zero` | 钩子：`expense` / `benefit` 时要求用 `deferredTaxAsset`、`deferredTaxLiability` 的变动说明费用为何高于 / 低于应交；`zero` 时要求说费用等于当期所得税，**不要求**解释差额。演示 `zero` 分支（`:23–26`）不改 | `expense`：FA-11 样例。<br>`benefit`：`dtlReversalOnly`（见下行）。<br>`zero`：`fa11Contrasts.noDifferences`（`core/textbook/fa11-deferred-tax-contrasts.ts:47`）；清单的 `offsetZero`（两类差异各 +20000，税率 25%） |
| FA11-2 | 同上，`benefit` 分支 | 删去原因从句“本期可抵扣差异增加多于应纳税差异增加” / “as deductible differences grew more than taxable ones”，改为与 `expense` 分支（`:32–33`）对称的中性说法：“递延所得税资产增加或负债转回使费用小于应交” / “as an asset that grows or a liability that reverses reduces the expense”。两项变动的数仍照引 | `benefit` 且资产增加：可抵扣差异增加的输入。<br>`benefit` 且只有负债转回：清单 FA11-2 明细的 `dtlReversalOnly`（固定资产期初账面 120000.00 / 计税基础 100000.00，期末 100000.00 / 100000.00，税率 25%） |
| FA13-3 | `incomeEliminated`：`entries` 中有 / 无 `incomeElimination` | 有：原句。无：不说“投资收益与子公司利润分配互相抵销” | 有：FA-13 样例。无：子公司净利润 0 且股利 0 |
| FA13-5 | `intraSalesEliminated`（有 / 无 `intraSales`）、`unrealizedProfitEliminated`（有 / 无 `unrealizedProfit`），连同上行 `incomeEliminated` | 钩子按存在的 `step` 逐项列出要讲的分录，不存在的不讲；三者都无时只讲投资与子公司权益的抵销 | 都有：FA-13 样例。无内部销售：`noIntraGroup`（`core/textbook/fa13-consolidation-elimination-contrasts.ts:118`）。有内部销售、无未实现利润：未售比例 0 % 或毛利 0。无 `incomeElimination`：见 FA13-3 |
| FA13-6 | `equityAdjusted`：`entries` 中有 `equityAdjustment` 或 `dividendAdjustment` / 两者都无 | 有：原句（出站“Explain why … first adjusted to the equity method”，演示“底稿先调为权益法”）。无：“成本法与权益法下投资相同，底稿无需调整分录” / “the investment is the same under both methods, so the worksheet needs no adjusting entry”。原则段（`:56`）是一般原理，不改 | 有：FA-13 样例；股利 = 净利润（两笔调整分录都在，仍属“有”）。无：子公司净利润 0 且股利 0 |

- FA-13 的三个字段都只看 `entries` 里有没有该 `step`（`consolidation-elimination-figures.ts:144–151` 已把全零分录省略）。存在 / 不存在就是全部取值，布尔即可；其余各行用枚举。
- 表中“清单……明细”的输入以清单对应行的“状态证明”为准；没有现成对照用例的，开发在测试中构造并注明关键数，不新增教材对照用例（不改教材共享面）。

### 3. 行为不变

- 各页样例的 ✦ 回答与出站文本，除上表的句子外逐字不变；在 PR 中对 6 个样例各贴一次改前 / 改后的回答 diff（中英）。
- 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试与教材走查原样通过；需要改预期的测试在 PR 正文逐条列出“哪一句、哪个输入、改前、改后”。
- 若某个反例下又出现清单未列的错句，记在 PR 正文，不在本任务修（P2 或另行立项），除非它与上表同一句。

### 4. 测试

- 每个新判定函数：每个取值至少一条单测，用上表的反例输入。
- 规则 31 的三端：每个取值一条反例，断言
  - ✦ 演示回答中英各一次，**只断言被改的那一句**含或不含（不断言全文不含某词；例如 FA-10 `none` 时断言不含“先提取法定盈余公积”，不断言全文不含“提取”）；
  - 出站：标“钩子”的范围，断言生成的说明在每个取值下的内容；FA-8、FA-9 出站不改，以检索表 S3 为证据；
  - 页面：这 10 行页面无同义论断，以检索表 S4 为证据，不新增组件测试。
- 新测试文件各在 `scripts/test-shard-weights.json` 加一个键（`node scripts/ci.ts weights-check`）；优先加进已有测试文件。

### 5. 检索表（规则 29）

PR 正文按编号逐行回应：原样贴出带 revision 与 pathspec 的完整命令和原始计数（改前取 `142b9df`，改后取最终 head）。未命中不作为“不存在”的证据。

| # | 检索 | 命令（`<rev>` 替换） | 原因 |
| --- | --- | --- | --- |
| S1 | 被改的演示句 | `git grep -n -e "不是同一个数" -e "not this period's charge" -e "只由本组结果得出" -e "差额只有" -e "shortfall of only" -e "先提取法定盈余公积" -e "drawn first" -e "宣告现金股利" -e "差异增加多于" -e "grew more than" -e "互相抵销" -e "先调为权益法" <rev> -- "packages/infra/src/demo-ai-bad-debt-allowance.ts" "packages/infra/src/demo-ai-inventory-costing.ts" "packages/infra/src/demo-ai-inventory-write-down.ts" "packages/infra/src/demo-ai-profit-appropriation.ts" "packages/infra/src/demo-ai-deferred-tax.ts" "packages/infra/src/demo-ai-consolidation-elimination.ts"` | 改后每处命中都在对应判定分支内，逐条说明 |
| S2 | 被删的出站固定句 | `git grep -n -e "different figures" -e "drawn first" -e "explain why the expense differs" -e "first adjusted to the equity method" -e "walk through the" <rev> -- packages/core/src/application` | 改后固定文本中不再出现，只在钩子生成的条件文本中出现 |
| S3 | 有 `claims` 钩子的范围文件 | `git grep -l -E "^\s+claims[(:]" <rev> -- packages/core/src/application/ai-interpret-scopes` | 改前 11 个（清单 A4）；改后 + `bad-debt-allowance`、`deferred-tax`、`consolidation-elimination` |
| S4 | 页面是否有同义论断 | `git grep -n -e "不是同一个数" -e "差额只有" -e "先提取" -e "差异增加" -e "互相抵销" -e "调为权益法" <rev> -- packages/web/src/receivables packages/web/src/inventory packages/web/src/equity packages/web/src/income-tax packages/web/src/consolidation` | 页面不改的依据。`142b9df` 上 3 处命中，都在页面静态“会计原理”面板（`bad-debt-allowance-labels.ts:118`、`profit-appropriation-labels.ts:100`、`consolidation-labels.ts:113` 的 `principles*` 键），讲一般原理、不针对本次结果，不在本任务内；改后计数应不变。出现其他命中时逐条说明，或停下报 PO |
| S5 | 页面是否引入新判定函数 | `git grep -n "AnswerClaims" <rev> -- packages/web/src` | 必须为 0：新判定函数只在服务端读 |

## 冲突域

- **专属**：上表 6 个 `infra/demo-ai-*.ts`；`ai-interpret-scopes/bad-debt-allowance.ts`、`deferred-tax.ts`、`consolidation-elimination.ts`、`profit-appropriation.ts`；`core/contracts/bad-debt-allowance.ts`、`inventory-write-down.ts`、`profit-appropriation.ts`、`consolidation-elimination.ts` 中新增的导出；对应测试。
- **共用**：`core/application/ai-interpret-instructions.ts`（只改 `badDebtAllowance` 条目 `:184–194`）；`scripts/test-shard-weights.json`（只追加）。
- **不改**：页面组件与 labels；已有判定函数的签名与返回值；教材共享面（目录、路由枚举、导航、走查、样例数、对照用例文件）；`web/src/ai-interpret/`；`ai-interpret-scopes/registry.ts`；`calculator-instructions.ts`；contracts 子路径登记三处；任何计算函数的输出。
- 与 S62 在建的 FAMA-50 只在 `scripts/test-shard-weights.json` 上共用（只追加）。若在“不改”文件上冲突，说明越界，停下报 PO 与 TL。
- 与 AUDIT-10（P2-甲）同在 FA-7…FA-11 的演示与出站文件，**AUDIT-10 在本任务合并后开工**（D1151）。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 新判定函数在各自现有的 contracts 模块中单独导出；没有新增子路径；已有判定函数签名与返回值不变 | diff |
| 2 | 10 行全部按第 2 节改：每个取值的说法与表一致，中英同义 | diff + 演示测试 |
| 3 | 出站：FA-7、FA-10、FA-11、FA-13 的有前提固定句已删去，由钩子按判定生成；`invalid` 结果下钩子返回空串 | diff + 说明生成测试 |
| 4 | 规则 31：第 2 节每个取值一条反例，✦ 中英与出站各断言一次，只断言被改的句子；页面以 S4 为证据 | 测试 + PR 正文 |
| 5 | 行为不变：6 个样例的 ✦ 回答与出站文本除被改句外逐字不变，PR 贴改前 / 改后 diff | PR 正文 + 测试 |
| 6 | 已有论断测试、✦ 回答测试、隐私测试、D990 长度测试与教材走查通过（预期更新逐条列出） | Full |
| 7 | 检索表 S1–S5 逐行回应，命令原样、附原始计数（规则 29）；S5 为 0 | PR 正文 |
| 8 | 新判定函数每个取值至少一条单测；新测试文件有分片权重 | 单测 + `weights-check` |
| 9 | 首屏、所有路由、chunk 与面板 **±0**（新判定函数不被页面引入；不放宽任何预算）。若测得 FA-7…FA-13 某路由增长，说明 tree-shaking 未生效，停下按规则 17 报 TL，不自行放宽 | bundle-measure，最终 head 的 Linux 原始数据（规则 8） |
| 10 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 11 | **独立 QA**（✦ 回答对用户可见）：Demo 窗口外、真实 Windows Chrome、演示账套。每页取一个“前提不存在”的反例（FA-7 调整前余额 0、FA-8 无发出、FA-9 可变现净值为负、FA-10 `lossYear` 且股利 0、FA-11 `dtlReversalOnly`、FA-13 净利润 0 且股利 0 且无内部销售），点 ✦ 取演示回答，中英各一次，核对改后的句子；另用各页样例核对原句不变。证据为回答原文与截图 | QA 回执 |
| 12 | [S62 DoD](S62.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选。规则 13、14、20、21、24、26、30 不适用（不新增 ✦ 入口、页面、虚拟列表、状态改变操作，不改实时结果页），PR 中写明 | PR 正文 |

## 性能、可读性、R3

- 计算量不变：每个新判定函数只做常数次整数比较或一次 `entries` 扫描（≤ 6 项）。
- 可读性：每个新判定函数开头注释列出“字段 → 取值 → ✦ 句 → 出站句”的对应。具名函数 ≤ 80 行、嵌套 ≤ 3（D940）。
- R3：需要（改变 6 个范围的 ✦ 回答与出站文本）。迁移：无。

## 不在范围

- 清单中的 P2 行（AUDIT-10…12），包括同页的 FA7-2、FA7-4、FA8-1、FA9-2、FA10-3、FA11-3。
- 其他 P1 项（AUDIT-06…09）。
- 页面文案；页面“会计原理”面板与 ✦ 回答的 `principles` 段（讲一般原理，不针对本次结果）；判定口径之外的措辞润色；教材对照用例文件。
- 发现清单事实与 main 不符时，停下报 PO（规则 18）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1152 | AUDIT-05（AUDIT-04 P1-甲）设计：<br>① 修 FA7-1、FA8-2、FA9-1、FA10-2、FA10-4、FA11-1、FA11-2、FA13-3、FA13-5、FA13-6 共 10 行，只改 ✦ 演示与 Copilot 出站两端，页面不改（清单核对页面无同义论断，以检索表 S4 为证）；<br>② 新判定放在 6 个现有 contracts 模块，单独导出、不并入页面在用的判定函数，不新增子路径；FA-8 复用 `pageRanks`、FA-11 复用 `deferredEffect`；<br>③ 取值：FA-7 `requiredVsAdjustment` differ / equal；FA-8 ordered / allEqual；FA-9 `aggregateVsItemised` less / equal / greater；FA-10 `reservesDrawn` both / statutoryOnly / discretionaryOnly / none 与 `dividendsDeclared` declared / none；FA-11 expense / benefit / zero；FA-13 按 `entries` 的 `step` 存在与否；<br>④ FA-7、FA-11、FA-13 新增 `claims` 钩子，FA-10 扩展已有钩子；有前提的固定句删去，由钩子生成；<br>⑤ FA11-2 删去原因从句，改为与 expense 分支对称的中性说法；<br>⑥ 测试只断言被改的句子；规则 31 每个取值一条反例，三端各断言（页面以检索为证）；<br>⑦ bundle 全部 ±0，增长即停下报 TL；需独立 QA；AUDIT-10 排在本任务之后 | 设计（PO 提议） | AUDIT-04 清单（#901）第六节；D1150；D1151；S60 规则 23、27；S61 规则 29–31（D1147） |
