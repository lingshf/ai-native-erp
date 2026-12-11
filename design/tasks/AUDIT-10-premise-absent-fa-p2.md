# AUDIT-10：P2-甲“前提不存在”修正（FA-6、FA-7、FA-8、FA-9、FA-10、FA-11）

- 来源：[AUDIT-04 清单](AUDIT-04-inventory.md)（#901）第六节拆分建议 P2-甲，共 7 行：FA6-1、FA7-2、FA7-4、FA8-1、FA9-2、FA10-3、FA11-3。设计决定 D1159（PO 提议，TL 批准申领）。Backlog 位置见 [S62 · S63 候选 Backlog](S62.md#s63-候选-backlogaudit-04-拆分d1151)（D1151）。
- 基线：main `d405684`（AUDIT-05 #905 已合并，本任务不再受阻）。前缀 `web/`、`core/`、`infra/` 分别指 `packages/web/src/`、`packages/core/src/`、`packages/infra/src/`。开工时若行号已变，以新 main 上的位置为准，并在 PR 正文写明（规则 18）。
- 规则：S60 规则 23（论断只在一处判定）、规则 27；S61 规则 29–31（D1147）。分类口径沿用 D1150：P2 指一句话在每个状态下都为真，但至少一个状态下没有讲出该状态的教学区别（清单 `AUDIT-04-inventory.md:30`）。
- 与 AUDIT-07（D1157）、AUDIT-08（D1158）、AUDIT-09（D1155）没有共用的业务文件。AUDIT-05（D1152）已在同一批演示文件中改过句子，本任务在其结果上增改，不回退 D1152 的任何分支。

## 来由

这 7 行的句子本身都不假，但在“对象不存在”或“恰好相等”的状态下，学生读到的仍是一般情形的说法，看不出本期发生了什么：

- **FA6-1**：没有任何未达账项时，仍说“调节后都是 X 元，已平衡”，像是调节过才平衡；实际是两边余额本就一致，无需调节。
- **FA7-2**：没有应收款项时，与“有应收、准备已足”同句“应有余额与调整前余额相等”，没有说明 0 = 0 的原因。
- **FA7-4**：只有一个账龄档时，仍说“账龄越长，估计损失率通常越高”，出站也要求指出“比率不随账龄上升”，可本例没有可比较的比率。
- **FA8-1**：本月没有发出时，钩子说“三种发出成本相等”，没有说明是因为都为 0。
- **FA9-2**：没有任何跌价时，与“已有准备恰好足额”同句“应有准备与已有准备相等”。
- **FA10-3**：法定盈余公积本年提取后恰好补满上限时，`statutoryCapped` 为假，三端都不提上限；学生看不出只要余额仍达到上限，以后可不再提取。
- **FA11-3**：资产、负债合计都没有变动，与两者合计变动相等相互抵消，同句“递延所得税净额为零”。

**页面**：清单列出页面的行中，FA6-1“已平衡”（`web/src/bank/bank-reconciliation-statement.tsx:84`）、FA7-2、FA8-1（页面只读 `pageRanks`，三者相等时不标）、FA11-3“0.00（为零）”在每个状态下都为真，且四张未达账项表、各行金额已在页面上可见，本任务不改。只有 FA10-3 的页面需要新增提示：恰好补满时页面没有任何对象能显示这一事实。

## 设计

### 1. 位置与做法

- 只在被点名的状态下**加一个分支**，一般情形的原句保留。各页样例都走原句（见第 3 节），唯一例外是 FA7-4 的出站固定句（全量改写，条件句）。
- 优先读结果里已有的字段（FA6-1、FA7-2、FA7-4、FA11-3）。只有 FA8-1、FA9-2、FA10-3 新增判定；新判定按分或整数字符串的精确值比较，不用 `Number`。
- 判定位置固定，见下表；名称以检索表 S5 为准。
- 不新增 contracts 子路径，不改子路径登记的三处，不新增 ✦ 钩子；FA8-1、FA10-3 扩展已有钩子。结果 schema 不变。
- 演示只改下表点名的句子，其他 ✦ 措辞不动。

| 范围 | 判定（名称固定） | 出站 | 演示 | 页面 |
| --- | --- | --- | --- | --- |
| FA-6 `bankReconciliation` | 不新增；读结果 `book.add`、`book.less`、`bank.add`、`bank.less`（`core/contracts/bank-reconciliation.ts:142–144`） | 不改 | `infra/demo-ai-bank-reconciliation.ts:10–15`（balanced 分支） | 不改 |
| FA-7 `badDebtAllowance` | 不新增；读 `adjustment.direction`、`allowanceRatio.status`、`buckets.length` | 固定句 `core/application/ai-interpret-instructions.ts:194–195` | `infra/demo-ai-bad-debt-allowance.ts:10–13`（none 分支）、`:44`、`:49`（账龄句） | 不改 |
| FA-8 `inventoryCosting` | `InventoryCostingClaims` 新增 `noneIssued`（`core/contracts/inventory-costing.ts:208–235`） | 钩子 `core/application/ai-interpret-scopes/inventory-costing.ts:84–90` | `infra/demo-ai-inventory-costing.ts:36–39`（相等分支） | 不改 |
| FA-9 `inventoryWriteDown` | `InventoryWriteDownAnswerClaims` 新增 `noWriteDown`（`core/contracts/inventory-write-down.ts:175–191`，只供 ✦ 读） | 不改 | `infra/demo-ai-inventory-write-down.ts:48–51`（`noItemAdjusted` 分支） | 不改 |
| FA-10 `profitAppropriation` | `ProfitAppropriationClaims` 新增 `statutoryReachesCap`（`core/contracts/profit-appropriation.ts:138–150`，页面已读该接口） | 钩子 `core/application/ai-interpret-scopes/profit-appropriation.ts:84–92` | `infra/demo-ai-profit-appropriation.ts:54–66`（`limitSentences`） | `web/src/equity/profit-appropriation-result.tsx:35–40` 新增键 `appropriation.flag.reachesCap`（中 `profit-appropriation-labels.ts:73–76` 后，英 `-en.ts:69–72` 后） |
| FA-11 `deferredTax` | 不新增；读 `deferredTaxAsset.movement`、`deferredTaxLiability.movement`（`core/contracts/deferred-tax-figures.ts:96–106`，整分） | 不改 | `infra/demo-ai-deferred-tax.ts:25–28`（zero 分支），并更新 `:15–20` 的 D1025 注释 | 不改 |

### 2. 各行的判定与说法（规则 31：列出全部取值，每个取值一条反例）

| 行 | 判定字段与全部取值 | 每个取值的说法（中英同义） | 反例输入（每个取值一条） |
| --- | --- | --- | --- |
| FA6-1 | balanced 时，`noItems` = 四个合计 `book.add`、`book.less`、`bank.add`、`bank.less` 都是 `"0.00"`（未达账项金额必须为正，故合计为 0 即没有未达账项）。<br>只在演示中局部判定，不新增导出字段。<br>取值：balanced 且 `noItems`；balanced 且有项；unbalanced（不改） | **balanced 且无项**：“本期没有未达账项，企业日记账与银行对账单余额都是 X 元，本就一致，无需调节。” / “There are no reconciling items this period: the book and the bank both show X yuan, so they already agree and nothing needs adjusting. ”（X 取 `book.adjusted`）<br>**balanced 且有项**：原句不变。<br>**unbalanced**：原句不变（FA6-2 为 N） | 无项：`noItemsBalanced`（自拟：`{"bookBalance":"50000.00","bankBalance":"50000.00"}`，四表均为 `[]`）。<br>有项：样例 `fa6BankReconciliation`。<br>unbalanced：`fa6Unbalanced` |
| FA7-2 | `adjustment.direction` 为 none 时，再看 `allowanceRatio.status`：`notApplicable`（唯一原因 noReceivables，`core/contracts/bad-debt-allowance-shown.ts:86` 附近）或 value。<br>无应收且 none 时调整前余额必为 0.00（否则方向为转回或计提）。<br>取值：none 且无应收；none 且有应收；provision / reversal（不改） | **none 且无应收**：“没有应收款项，应有余额与调整前余额都是 0.00 元，本期无需调整。” / “There are no receivables, so the required balance and the balance before adjustment are both 0.00 and nothing is adjusted. ”<br>**none 且有应收**：原句不变 | 无应收：`fa7Contrasts.noReceivables`（`core/textbook/fa7-bad-debt-allowance.ts:102`）。<br>有应收：`fa7Contrasts.none`（`:101`）。<br>provision：样例 |
| FA7-4 | 演示：`result.status` 为 value 且 `buckets.length === 1`；否则（含 invalid）走原句。<br>出站：固定句，无判定 | **演示，单档**：“本例只有一个账龄档，没有不同账龄的比率可比较；一般而言，账龄越长，估计损失率通常越高。” / “This example has a single ageing bucket, so there are no rates to compare across ages; in general, older receivables usually carry a higher expected loss rate.”<br>**演示，两档及以上或 invalid**：原句不变。各档比率相等时仍用原句：“通常”是一般规律，不陈述本组比率（清单 `:205–206`）。<br>**出站（全量改写）**：“Rates that do not rise with age are valid but worth pointing out.” 改为 “When there are two or more ageing buckets, rates that do not rise with age are valid but worth pointing out.” | 单档：`singleBucket`（自拟：`[{"label":"全部应收账款","balance":"100000.00","rate":"5.00"}]`，调整前 3000.00）。<br>多档：样例。<br>invalid：任一校验失败的输入（只有一般说明句） |
| FA8-1 | `noneIssued` = `result.issuedQuantity === "0"`（整数字符串，`core/contracts/inventory-costing-shown.ts:119`、`:149`）。`inventoryCostingClaims` 的 `Pick` 增加 `"issuedQuantity"`。<br>取值：`noneIssued` true；false 且三者相等；false 且有高低（不改） | **钩子，true**（放在最前）：“No units are issued this month, so the three costs of goods sold are all 0.00; call none of them the lowest or the highest.”<br>**钩子，false 且相等**：原句 “The three costs of goods sold are equal; call none of them the lowest or the highest.”<br>**演示，true**：“本月没有发出，三种方法的发出成本都是 0.00 元，没有高低可比。” / “Nothing is issued this month, so all three methods give a cost of goods sold of 0.00 and there is no order to compare. ”<br>**演示，false 且相等**：原句不变。<br>有高低：钩子与演示原句不变 | true：`noIssue`（自拟：期初 200 件 @50.00，购入 300 件 @52.00，无发出）。<br>false 且相等：`constantPrice`（自拟：期初与各次购入单价相同，且有发出）。<br>有高低：样例 |
| FA9-2 | `noWriteDown` = 合计 `totals.requiredAllowance` 与 `totals.existingAllowance` 都是 0（按分比较）。<br>放进 `inventoryWriteDownAnswerClaims`（只供 ✦ 读，页面 bundle 不受影响），`Pick` 增加所需字段。演示只在已有的 `noItemAdjusted` 分支内读它（`netOffset` 分支在前，不变）。<br>取值：`noItemAdjusted` 且 `noWriteDown`；`noItemAdjusted` 且非 `noWriteDown`；其余（不改） | **无跌价**：“没有应计提的存货跌价准备，也没有已有准备，本期无需调整。” / “No inventory write-down allowance is required and none is held, so nothing is adjusted. ”<br>不推断可变现净值与成本的高低：准备以成本为上限，零成本行即使可变现净值为负，应有准备也是 0。D1152 的分支与说明不变<br>**已有准备恰好足额**：原句不变 | 无跌价：`noImpairment`（自拟：样例只留钢笔一项，可变现净值 57000.00 > 成本 48000.00，已有准备 0.00）。<br>无跌价但可变现净值为负：`zeroCostNegativeNrv`（自拟单行：`cost` 0.00、`sellingPrice` 1.00、`costToComplete` 0.00、`sellingCosts` 2.00、`existingAllowance` 0.00；NRV −1.00，应有 = 已有 = 0.00；断言新句不含“可变现净值”“不低于成本”及英文 “net realizable value”）。<br>恰好足额：`fa9Contrasts.noAdjustment`（`core/textbook/fa9-inventory-write-down.ts:214`，应有 = 已有 = 7836.45）。<br>其余：样例 |
| FA10-3 | `statutoryReachesCap` = `!result.statutoryCapped` 且法定公积按分 > 0 且 `statutoryReserve` 与 `statutoryRoom` 按分相等。`profitAppropriationClaims` 的 `Pick` 增加 `"statutoryCapped" \| "statutoryReserve" \| "statutoryRoom"`。<br>`statutoryCapped` 为 room < 按比率（`core/contracts/profit-appropriation-figures.ts:42–45`、`:93`），故恰好补满时为假。上限余额为 0 且提取为 0 时为 false。<br>取值：true；`statutoryCapped` true（不改）；两者皆假（不改） | **钩子，true**（追加）：“ The `statutoryReserve` exactly fills the `statutoryRoom`: the statutory reserve reaches its cap this year, and need not be drawn in later years while it remains at the cap.”<br>**演示，true**（`limitSentences` 中，放在 `capped` 位置）：“法定盈余公积本年提取后恰好达到累计上限；只要余额仍达到上限，以后年度可不再提取。” / “This year's statutory reserve exactly reaches its cap; while it remains at the cap, none need be drawn in later years. ”<br>**页面，true**：法定盈余公积一步显示 `appropriation.flag.reachesCap`：“本年提取后恰好达到累计上限；余额仍达上限时，以后可不再提取” / “This year's reserve exactly reaches the cap; while it stays there, no more need be drawn”<br>三端都只以“仍达到上限”为条件陈述以后年度：本期补满只说明当前没有剩余额度，不保证以后的注册资本或公积余额不变。<br>**false**：三端原样 | true：`capExact`（自拟：样例法定公积期初余额改为 187000.00，上限 200000.00；`statutoryRoom` 13000.00 = `statutoryReserve` 13000.00，`statutoryCapped` false）。<br>capped：`fa10Contrasts.capped`。<br>两者皆假：样例（room 20000.00 > 提取额）；另加 room 0 且提取 0 的边界一条（自拟：期初余额等于上限，单测即可） |
| FA11-3 | `deferredEffect` 为 zero 时，再看资产合计与负债合计的两项 `movement`：都为 `"0.00"`；或相等且非零。<br>（zero 即两项按分相等，故只有这两种。）<br>`movement` 是合计数：合计为零不代表每个项目都没有变动（同侧各项目可相互抵消），说法只陈述合计<br>取值：都为零；相等非零；expense / benefit（不改） | **都为零**：“递延所得税资产和负债的期初、期末合计分别相等，递延所得税为零，所得税费用等于当期所得税。” / “The deferred tax asset and liability totals are each the same at the start and the end of the period, so the deferred tax is zero and the income tax expense equals the current tax. ”<br>**相等非零**：“递延所得税资产与负债本期变动相等（都是 X 元），相互抵消，递延所得税净额为零，所得税费用等于当期所得税；两者仍分别确认。”（只说两侧合计分别确认，不引申为每个底层项目都有变动） / “The deferred tax asset and liability moved by the same amount (X each), so they offset, the net deferred tax is zero and the income tax expense equals the current tax; each is still recognised. ”（X 取资产 `movement`） | 都为零：`fa11Contrasts.noDifferences`（`core/textbook/fa11-deferred-tax-contrasts.ts:47`）；同侧抵消 `sameSideOffset`（自拟：税率 25%，利润 100000，永久差异 0；应收款账面值期初、期末均 10000，税基 30000→10000；存货账面值均 10000，税基 10000→30000。资产一项转回 5000、另一项增加 5000，资产与负债合计 `movement` 都是 0.00；断言新句不含“没有变动”/“moved”之类逐项无变动的说法）。<br>相等非零：`offsetZero`（自拟：可抵扣差异与应纳税差异各 +20000，税率 25%；两项变动都是 5000.00）。<br>其余：样例 |

FA-10 的 `discretionaryLimited` 恰好相等（FA10-5）清单判 N，不在本任务。

### 3. 行为不变

- 计算出的显示金额、分录、合计与各页其他判定都不变；结果 schema 不变。
- 各页样例的 ✦ 回答、出站文本与页面，除第 2 节的句子外逐字不变。6 个样例都走第 2 节的原句分支（样例有未达账项、有多个账龄档、有发出、有跌价、未补满上限、递延所得税非零），唯一例外是 FA7-4 的出站固定句（全量改写）。PR 中对 6 个样例各贴一次改前 / 改后的回答 diff（中英）与出站 diff；FA-10 另贴 `capExact` 下页面结果区改前 / 改后截图。
- 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查原样通过。需要改预期的测试，在 PR 正文逐条列出“哪一句、哪个输入、改前、改后”。
- 若某个反例下出现清单未列的错句，记在 PR 正文，不在本任务修，除非它与上表是同一句。

### 4. 测试

- 判定单测，每个取值至少一条：`noneIssued` 两值；`noWriteDown` 两值；`statutoryReachesCap` 三种情形（true、capped、两者皆假）加 room 0 边界。
- 规则 31，每个取值一条反例：
  - ✦ 演示回答：中英各一次，**只断言被改的那一句**含或不含；
  - 出站：FA-8、FA-10 断言钩子在每个取值下的内容；FA7-4 断言改写后的固定句原文，以检索表 S2 为证；
  - 页面：FA-10 在已有组件测试中断言新键（中英）在 `capExact` 下出现、在样例与 `fa10Contrasts.capped` 下不出现。
- 优先加进已有测试文件：`packages/infra/test/demo-ai-{bank-reconciliation,bad-debt-allowance,inventory-costing,inventory-write-down,profit-appropriation,deferred-tax}.test.ts`、`packages/core/test/` 下同名测试、已有页面组件测试。
- 不改教材文件；自拟反例写在测试内。新测试文件各在 `scripts/test-shard-weights.json` 加一个键（`node scripts/ci.ts weights-check`）。

### 5. 检索表（规则 29）

PR 正文按编号逐行回应：原样贴出带 revision 与 pathspec 的完整命令，以及原始计数（改前取 `d405684`，改后取最终 head）。检索未命中不能作为“不存在”的证据。

| # | 检索 | 命令（替换 `<rev>`） | 原因 |
| --- | --- | --- | --- |
| S1 | 被改的演示句 | `git grep -n -e "已平衡" -e "无需调整" -e "账龄越长" -e "没有高低顺序" -e "净额为零" -e "累计上限" <rev> -- packages/infra/src` | 改前改后各贴原文与原始计数（`d405684` 为 9 条）；每条改后命中须说明属于第 2 节的哪个分支（新句或保留的原句），不得出现第 2 节之外的新增命中。<br>**基线例外**（不属于第 2 节、本任务不得改，须逐字保留并照常计入计数）：`demo-ai-consolidation-elimination.ts:73`“成本法与权益法下投资相同，底稿无需调整分录。”、`demo-ai-equity-method.ts:24`“……恰好等于投资成本，初始账面价值为 X 元，无需调整。”。改后这两条须与 `d405684` 逐字相同（行号可变） |
| S2 | 被改的出站句 | `git grep -n -e "Rates that do" -e "rates that do not rise" -e "The three costs of goods sold" -e "No units are issued" -e "exactly fills" <rev> -- packages/core/src/application` | 改后：“Rates that do” 必须为 0（已并入条件句）；其余只能出现在第 2 节的条件句或钩子分支中，逐条贴原文 |
| S3 | 有 `claims` 钩子的范围文件 | `git grep -l -E "^\s+claims[(:]" <rev> -- packages/core/src/application/ai-interpret-scopes` | 改前改后数目不变（本任务不新增钩子） |
| S4 | 页面新键 | `git grep -n -e "appropriation.flag.reachesCap" <rev> -- packages/web/src` | 改后恰为 3 处：中文标签、英文标签、`profit-appropriation-result.tsx` 一处读取 |
| S5 | 新判定的名称与位置 | `git grep -n -e "noneIssued" -e "noWriteDown" -e "statutoryReachesCap" <rev> -- packages/core/src packages/web/src packages/infra/src` | 名称按第 1 节固定，不得改名。改后：`noWriteDown` 在 `packages/web/src` 中为 0；各判定只在第 1 节所列文件中定义，其他命中只能是读取，不得以别名（`as`）再导出，也不得在其他文件重新判定。确需改名时，先报 PO 改本表，再按新名检索 |

## 冲突域

- **专属**：
  - `core/contracts/{inventory-costing,inventory-write-down,profit-appropriation}.ts`（各一个 claims 字段与 `Pick`）；
  - `core/application/ai-interpret-scopes/{inventory-costing,profit-appropriation}.ts`（钩子）；`core/application/ai-interpret-instructions.ts` 中 `badDebtAllowance` 一段；
  - `infra/demo-ai-{bank-reconciliation,bad-debt-allowance,inventory-costing,inventory-write-down,profit-appropriation,deferred-tax}.ts`；
  - `web/src/equity/profit-appropriation-{result.tsx,labels.ts,labels-en.ts}`（只加 `appropriation.flag.reachesCap`）；对应测试。
- **共用**：`scripts/test-shard-weights.json`（只追加）。
- **不改**：
  - FA-6、FA-7、FA-8、FA-9、FA-11 的页面；各页“会计原理”面板与 `principles` 段；
  - 结果 schema、显示金额与分录计算；
  - 教材文件与教材共享面（目录、路由枚举、导航、走查、样例数、对照用例）；
  - `web/src/ai-interpret/`、`ai-interpret-scopes/registry.ts`、`calculator-instructions.ts`；contracts 子路径登记三处。
- 若在“不改”的文件上冲突，说明越界，停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 第 1 节的判定都在所列文件中，按分或整数字符串精确判定。没有新增子路径、钩子或 schema 字段 | diff |
| 2 | 7 行全部按第 2 节改：每个取值的说法与表一致，中英同义 | diff + 演示测试 |
| 3 | 出站：FA-8、FA-10 的说法由已有钩子按判定生成；FA7-4 的固定句按第 2 节改写；FA-6、FA-7（FA7-2）、FA-9、FA-11 出站不改 | diff + 说明生成测试 |
| 4 | 规则 31：第 2 节每个取值一条反例，✦ 中英与出站各断言一次，只断言被改的句子。FA-10 页面有组件测试 | 测试 + PR 正文 |
| 5 | 行为不变：6 个样例的 ✦ 回答、出站文本与页面，除被改句外逐字不变，PR 贴改前 / 改后 diff。被改句分三类：<br>**全量改写**（对所有输入都换新句，样例也变）：FA7-4 的出站固定句。<br>**分支改写，样例走保留原句的分支**（样例上逐字不变）：FA6-1、FA7-2、FA7-4 的演示；FA8-1 的钩子与演示；FA9-2 的演示；FA10-3 的钩子、演示与页面；FA11-3 的演示。<br>**分支改写，样例走改后的分支**：无。<br>出站上下文不新增字段 | PR 正文 + 测试 |
| 6 | 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查都通过，需要更新的预期逐条列出 | Full |
| 7 | 检索表 S1–S5 逐行回应，命令原样，附原始计数（规则 29）。S4 恰为 3 处 | PR 正文 |
| 8 | 每个新判定的每个取值至少一条单测；新测试文件有分片权重 | 单测 + `weights-check` |
| 9 | 首屏 **±0**。以下路由及其入口 chunk 允许增长（PO 估计值，只因判定代码与第 2 节的中英文案；变小同样允许）：利润分配（`ProfitAppropriation`）各 **≤ +192 B**；存货计价（`InventoryCosting`）各 **≤ +64 B**（claims 多一个字段）。在 bundle-measure 中对每个路由同时传 `--route <key>=+N` 与 `--chunk <key>=+N`，`<key>` 取 bundle-measure 输出的 manifest 键。其余路由（含 `InventoryWriteDown`）、chunk 与面板 **±0**；改动落进共享 chunk 时，停下报 PO。超出预算时停下，按规则 17 报 TL，不自行放宽；不得为凑预算缩短可见文案 | bundle-measure，最终 head 的 Linux 原始数据（规则 8） |
| 10 | 合并前在最终 head 手动触发 Full，且全绿 | Full run 链接 |
| 11 | **独立 QA**（✦ 回答与页面文案对用户可见）：在 Demo 窗口外、真实 Windows Chrome、演示账套中进行。<br>用每个改后分支的反例点 ✦ 取演示回答，中英各一次，核对改后的句子：FA-6 `noItemsBalanced`；FA-7 `fa7Contrasts.noReceivables` 与 `singleBucket`；FA-8 `noIssue`；FA-9 `noImpairment` 与 `zeroCostNegativeNrv`；FA-10 `capExact`；FA-11 `fa11Contrasts.noDifferences`、`sameSideOffset` 与 `offsetZero`。<br>页面：FA-10 在 `capExact` 下核对法定盈余公积一步的新提示，中英各一次。<br>另用各页样例核对：分支改写的句子在样例上仍是原句。<br>FA7-4 出站与 FA-8、FA-10 钩子只改出站文本，以说明生成测试为证，不要求 QA 取出站文本。证据为回答原文与截图 | QA 回执 |
| 12 | [S62 DoD](S62.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选。规则 13、14、20、21、24、26、30 不适用（不新增 ✦ 入口、页面、虚拟列表或状态改变操作，不改实时结果页），在 PR 中写明 | PR 正文 |

## 性能、可读性、R3

- 计算量：每页多一两次字符串或分的比较，可以忽略。
- 可读性：新判定的开头注释写明对应关系（判定字段 → 哪一端的哪一句）与“按分精确判定”。具名函数 ≤ 80 行、嵌套 ≤ 3（D940）。
- R3：需要（改变 6 个范围的 ✦ 回答、3 个范围的出站文本，以及 FA-10 页面的提示）。迁移：无。

## 不在范围

- 清单中的其他 P2 行：P2-乙归 AUDIT-11，P2-丙归 AUDIT-12。
- 清单判 N 的行（如 FA6-2、FA7-3、FA7-5、FA10-5、FA11-4）。
- FA-6、FA-7、FA-8、FA-9、FA-11 页面的静态文案（归 AUDIT-01 盘点）；页面“会计原理”面板，✦ 回答 `principles` 段中的一般原理，判定口径之外的措辞润色。
- 发现清单事实与 main 不符时，停下报 PO（规则 18）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1159 | AUDIT-10（AUDIT-04 P2-甲）设计：<br>① 修 FA6-1、FA7-2、FA7-4、FA8-1、FA9-2、FA10-3、FA11-3 共 7 行。做法是在“对象不存在”或“恰好相等”的状态下加一个分支讲出该状态，一般情形的原句保留；各页样例都走原句，唯一全量改写是 FA7-4 的出站固定句（改为“两个及以上账龄档时”的条件句）；<br>② 优先读已有字段：FA6-1 读四个未达账项合计，FA7-2 读 `allowanceRatio`，FA7-4 读档数，FA11-3 读资产、负债两项合计变动并区分“都为零”与“相等非零”，只陈述合计；FA9-2 只说没有应计或已有准备，不推断可变现净值与成本的高低；FA10-3 对以后年度只以“余额仍达到上限”为条件陈述；FA7-4 各档比率相等时不改（“通常”是一般规律）；<br>③ 新判定三个，按分或整数字符串精确判定：`InventoryCostingClaims.noneIssued`（钩子与演示）；`InventoryWriteDownAnswerClaims.noWriteDown`（只供 ✦）；`ProfitAppropriationClaims.statutoryReachesCap`（钩子、演示与页面，新键 `appropriation.flag.reachesCap`）。不新增子路径、钩子或 schema 字段；<br>④ 页面只改 FA-10：其余各页的句子在各状态下都为真，且相关明细已在页面可见；<br>⑤ 测试只断言被改的句子；规则 31 每个取值一条反例；<br>⑥ bundle：首屏 ±0，`ProfitAppropriation` ≤ +192 B、`InventoryCosting` ≤ +64 B（路由与入口 chunk 各自，PO 估计），其余 ±0，超出即停下报 TL；需独立 QA | 设计（PO 提议） | AUDIT-04 清单（#901）第六节；D1150；D1151；S60 规则 23、27；S61 规则 29–31（D1147） |
