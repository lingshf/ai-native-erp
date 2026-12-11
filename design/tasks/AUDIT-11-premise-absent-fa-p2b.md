# AUDIT-11：P2-乙“前提不存在”修正（FA-12、FA-13、FA-16、FA-17、FA-18、FA-23）

- 来源：[AUDIT-04 清单](AUDIT-04-inventory.md)（#901）第六节拆分建议 P2-乙，共 7 行：FA12-3、FA13-2、FA13-7、FA16-2、FA17-1、FA18-4、FA23-2。设计决定 D1160（PO 提议，TL 批准申领）。Backlog 位置见 [S62 · S63 候选 Backlog](S62.md#s63-候选-backlogaudit-04-拆分d1151)（D1151）。
- 基线：main `eaf5b4d`（AUDIT-05 #905、AUDIT-06 #907 已合并；AUDIT-10 任务书 #910 已合并）。前缀 `web/`、`core/`、`infra/` 分别指 `packages/web/src/`、`packages/core/src/`、`packages/infra/src/`。开工时若行号已变，以新 main 上的位置为准，并在 PR 正文写明（规则 18）。
- 规则：S60 规则 23（论断只在一处判定）、规则 27；S61 规则 29–31（D1147）。分类口径沿用 D1150：P2 指一句话在每个状态下都为真，但至少一个状态下没有讲出该状态的教学区别（清单 `AUDIT-04-inventory.md:30`）。
- **开工顺序（D1151 ②）**：FA-13 在 AUDIT-05 之后、FA-17/FA-18 在 AUDIT-06 之后，均已满足。**FA-23 在 AUDIT-07 实现合并之后**：AUDIT-07 的 FA23-1（D1157）改同一批 EPS 文件（claims 增 `noEffect`、钩子与演示的反稀释句、页面结论键）。截至基线，AUDIT-07 实现 PR 尚未开。TL 已定为**分两个 PR**，同属本任务书与 D1160：
  - **PR1**：FA12-3、FA13-2（只记证据）、FA13-7、FA16-2、FA17-1、FA18-4 六行。开发名额空出即可开工。不得改动第四节 EPS 四个文件和 `EarningsPerShare` 路由。
  - **PR2**：只做 FA23-2。须等 **PR1 与 AUDIT-07 实现都合并进 main**，并从合并后的 main 拉分支后才能开工；行号以那时的 main 为准。不得改动 PR1 的文件。
  - 验收标准按行适用：每个 PR 只对其包含的行和路由举证（AC 中的 S1–S5 同理，只计本 PR 涉及的条目）。PR2 的基线取 PR1 与 AUDIT-07 都合并后的 main。
- 与 AUDIT-08（D1158）、AUDIT-09（D1155）、AUDIT-10（D1159）没有共用的业务文件。AUDIT-05（D1152）、AUDIT-06（D1154）已在 FA-13、FA-17、FA-18 的同一批文件中改过句子，本任务在其结果上增改，不回退任何既有分支。

## 来由

这 7 行的句子本身都不假，但在“对象不存在”或“恰好相等”的状态下，学生读到的仍是一般情形的说法，看不出本期发生了什么：

- **FA12-3**：本期没有现金股利份额时，演示仍说“现金股利份额 0.00 元冲减账面价值，而不是确认收益”，像是有一笔冲减。
- **FA13-2**：清单所列“确认投资收益 0.00 元，冲回股利 0.00 元”已由 AUDIT-05（D1152，FA13-6）的 `costToEquity` 四分支消除，见第 2 节，本任务只记录闭合证据。
- **FA13-7**：持股 100 % 时没有少数股东，出站仍要求“拆分出 `nciIncome`”“少数股东的数由总额减母公司份额得到”，并在分录中点名 `nciEnding`、`nciIncome`。演示已按全资处理（`infra/demo-ai-consolidation-elimination.ts:167`），但用 `Number` 判定。
- **FA16-2**：处置时累计其他综合收益为 0（如持有至到期或按摊余成本出售），出站仍说 “`ociReclassified` moved to investment income … a negative amount reverses the entry”，没有说明本例无转出分录。演示已有该分支（`infra/demo-ai-fvoci-debt.ts:39–42`）。
- **FA17-1**：交易费用为 0 时，演示仍说“交易费用 0.00 元：交易性金融资产冲减投资收益”，出站也只给一般说法；学生看不出本例两列初始金额相同的原因。
- **FA18-4**：演示的 `kept = expectedLoss === opening`（`infra/demo-ai-expected-credit-loss.ts:64`）是字符串比较；`opening` 取自输入（`:73`），可写作 `"300000"`，与结果的 `"300000.00"` 字符串不等，于是“预期信用损失不变也有转回”一句漏说。
- **FA23-2**：没有任何期权或可转换债券时，钩子与演示仍说 “No item is dilutive”，像是试加过而都不稀释。页面已用自己的判定显示 `eps.noPotential`（`web/src/earnings/earnings-per-share-result.tsx:97`），按规则 23 应改读 claims。

**页面**：FA-12、FA-13、FA-16、FA-17、FA-18 页面上分录与各步金额均可见，被点名的句子不在页面上，本任务不改这些页面的文案。FA-23 页面只把已有判定移到 claims，**可见文案不变**。

## 设计

### 1. 位置与做法

- 只在被点名的状态下**加一个分支**，一般情形的原句保留。FA13-7（出站句移入钩子）、FA16-2 与 FA17-1（出站固定句改为条件句）的出站文本对样例也会变，见第 3 节。
- 新判定按分或整数精确比较，不用 `Number`，也不比较字符串拼写。判定位置与名称固定，见下表与检索表 S5。
- 不新增 contracts 子路径，不改子路径登记的三处，不新增 ✦ 钩子；FA-12、FA-13、FA-23 扩展已有钩子。结果 schema 与出站上下文字段不变。
- 演示只改下表点名的句子，其他 ✦ 措辞不动。

| 范围 | 判定（名称固定） | 出站 | 演示 | 页面 |
| --- | --- | --- | --- | --- |
| FA-12 `equityMethod` | `EquityMethodClaims` 新增 `hasDividendShare`（`core/contracts/equity-method.ts:132–140`，`Pick` 增加 `"dividendShare"`；页面已读该接口） | 钩子 `core/application/ai-interpret-scopes/equity-method.ts:80–85`；固定句 `:70–71` 不改 | `infra/demo-ai-equity-method.ts:37–43`（`carryingSentence`） | 不改文案（只因接口多一个字段而 bundle 增长，见 AC9） |
| FA-13 `consolidationElimination` | 新增导出函数 `consolidationWhollyOwned(inputs)`（`core/contracts/consolidation-elimination.ts`，与 `consolidationEliminationAnswerClaims` 相邻；`hundredths(ownershipPercent) === 10_000n`）。FA13-2 不新增 | 固定句 `core/application/ai-interpret-scopes/consolidation-elimination.ts:71–75` 移出净利润拆分与少数股东句；钩子 `:124–138`（含 `:107`、`:129`）按全资分支；`claims` `:147–152` 读 `context.inputs` | `infra/demo-ai-consolidation-elimination.ts:167` 改读 `consolidationWhollyOwned`，全资分支的句子不变 | 不改 |
| FA-16 `fvociDebt` | 不新增（出站无钩子；演示已有分支） | 固定句 `core/application/ai-interpret-scopes/fvoci-debt.ts:68–71` 改为条件句 | 不改 | 不改 |
| FA-17 `fairValueInvestment` | `FairValueInvestmentAnswerClaims` 新增 `transactionCostsIncurred`（`core/contracts/fair-value-investment.ts:132–148`，`Pick` 增加 `"transactionCostExpense"`；只供 ✦ 读） | 固定句 `core/application/ai-interpret-scopes/fair-value-investment.ts:62–64` 改为条件句 | `infra/demo-ai-fair-value-investment.ts:15–20`（`costSentence`） | 不改 |
| FA-18 `expectedCreditLoss` | 新增导出函数 `expectedLossUnchanged(opening, expectedLoss)`（`core/contracts/expected-credit-loss.ts`，与 `expectedCreditLossAnswerClaims` 相邻；两者 `hundredths` 相等） | 不改 | `infra/demo-ai-expected-credit-loss.ts:64` 改读该函数 | 不改 |
| FA-23 `earningsPerShare` | `EarningsPerShareClaims` 新增 `noPotentialOrdinaryShares` = `steps.length === 0`（`core/contracts/earnings-per-share.ts:222–266`） | 钩子 `core/application/ai-interpret-scopes/earnings-per-share.ts:106` | `infra/demo-ai-earnings-per-share.ts:62–68`（`noneDilutive` 分支） | `web/src/earnings/earnings-per-share-result.tsx:97` 改读 claims；键 `eps.noPotential` 与文案不变；`:93–94` 注释同步（不再是“页面自己的判定”） |

行号以 AUDIT-07 合并前的 `eaf5b4d` 为准；FA-23 开工时以合并后的位置为准。

### 2. 各行的判定与说法（规则 31：列出全部取值，每个取值一条反例）

| 行 | 判定字段与全部取值 | 每个取值的说法（中英同义） | 反例输入（每个取值一条） |
| --- | --- | --- | --- |
| FA12-3 | `hasDividendShare` = `hundredths(dividendShare) !== 0n`。判定对象是**投资方的份额**，不是被投资单位是否宣告：宣告了极小股利时份额可舍入为 0.00，此时同样没有股利冲减分录（`core/contracts/equity-method-figures.ts:61–71` 过滤零金额步骤）。<br>取值：true；false | **演示，false**：“本期没有现金股利份额，账面价值不因股利冲减；” / “There is no dividend share this period, so no dividend reduces the carrying amount; ”（替换原分号句，句子其余部分不变）。不说“被投资单位未宣告股利”。<br>**钩子，false**（追加在亏损句之后）：“The `dividendShare` is 0.00: say no dividend reduces the carrying amount this period and name no dividend entry.”<br>**true**：演示原句不变；钩子不追加；固定句 “`dividendShare` (a dividend reduces the carrying amount, it is not income)” 作为一般规则保留 | false：`noDividend`（自拟：样例 `investeeDividends` 改为 `"0.00"`）；`tinyDividend`（自拟：样例 `investeeDividends` 改为 `"0.01"`，持股 30.00 %，份额 0.003 舍入为 0.00；开发须核对结果 `dividendShare` 确为 `"0.00"`，若不是，换一个舍入为 0 的金额并在 PR 写明。断言新句不含“未宣告”/“declared”）。<br>true：样例 `fa12EquityMethod`（股利 800000.00） |
| FA13-2 | **已闭合，不改代码**。`costToEquity`（`core/contracts/consolidation-elimination.ts:219–235`）在子公司净利润与股利都为 0 时为 `none`，演示说“成本法与权益法下投资相同，底稿无需调整分录”（`infra/demo-ai-consolidation-elimination.ts:71–74`），钩子说 “say the worksheet needs no adjusting entry”（`core/application/ai-interpret-scopes/consolidation-elimination.ts:85`）；净利润非零而股利为 0 时为 `incomeOnly`，说“本年未宣告股利，无需冲回”（`:63–66`）。<br>取值：`both`、`incomeOnly`、`dividendOnly`、`none`（均为 D1152 既有） | 不改。清单所列“确认投资收益 0.00 元，冲回股利 0.00 元”在任何输入下都不再出现 | 既有测试：`packages/infra/test/demo-ai-consolidation-elimination.test.ts:141–153`（输入 `nothing` `:115`，`none`）、`:121–127`（`incomeOnly`）、`:129–139`（`dividendOnly`）；`packages/core/test/application/consolidation-elimination.test.ts:180`。<br>PR 正文贴这些测试名与通过记录，并用 S1 证明 “冲回股利 0.00” 不可达（`both` 分支只在 `dividendAdjustment` 存在时出现，而该分录在份额为 0 时被过滤） |
| FA13-7 | `consolidationWhollyOwned` = `hundredths(inputs.ownershipPercent) === 10_000n`（schema 范围 `5_001n`–`10_000n`，`core/contracts/consolidation-elimination.ts:60`；`"100"`、`"100.0"`、`"100.00"` 都为 true）。不以 `nciEnding`/`nciIncome` 为 0 判定：持股不足 100 % 时少数股东的数也可能舍入为 0.00。<br>钩子签名改为 `consolidationEliminationClaimsInstruction(claims, wholly)`；`claims` 入口读 `consolidationWhollyOwned(context.inputs)`。<br>取值：true；false | **固定句（全量改写）**：删去 “Quote `consolidatedNetIncome` and its split into `attributableToParent` and `nciIncome`.” 与 “少数股东的数由总额减母公司份额得到 (each non-controlling figure is the total less the parent's share)”，保留 “Each parent share is rounded to the cent on the accumulated balance, so never multiply or subtract shown values.”<br>**钩子，false**（追加在 walk 之后、“Say nothing of any other entry.” 之前）：原两句移入，原文不变：“Quote `consolidatedNetIncome` and its split into `attributableToParent` and `nciIncome`; 少数股东的数由总额减母公司份额得到 (each non-controlling figure is the total less the parent's share).”；投资抵销对 `subsidiaryEndingEquity`、`nciEnding` 的括注与 `:107` 对 `nciIncome` 的括注不变。<br>**钩子，true**：“The subsidiary is wholly owned: there is no non-controlling interest. Quote `consolidatedNetIncome` as all attributable to the parent and name no non-controlling figure.”；投资抵销的括注只留 `subsidiaryEndingEquity`；`:107` 不带 `nciIncome` 括注。<br>**演示**：判定改读 `consolidationWhollyOwned`，两个分支的句子逐字不变 | true：`fa13Contrasts.whollyOwned`（`core/textbook/fa13-consolidation-elimination-contrasts.ts:26`），并以 `"100"`、`"100.0"` 两种拼写各断言一次（同 `packages/infra/test/demo-ai-consolidation-elimination.test.ts:49–60`）。断言钩子不含 `nciEnding`、`nciIncome`、“non-controlling figure is”。<br>false：样例 `fa13ConsolidationElimination`（80.00 %）；边界 `"99.99"`（自拟，单测即可） |
| FA16-2 | 出站无钩子，无判定；固定句改为条件句。<br>取值（由模型按 `ociReclassified` 读）：0.00；非零 | **固定句（全量改写）**：“From `disposal`, quote `carryingAmount` as the price, `ociReclassified` moved to investment income and `totalGain` as price minus `amortisedCost`, independent of earlier fair values; a negative amount reverses the entry.” 改为 “From `disposal`, quote `carryingAmount` as the price and `totalGain` as price minus `amortisedCost`, independent of earlier fair values. When `ociReclassified` is 0.00, say: At disposal, the accumulated OCI balance is zero, so there is no reclassification entry; otherwise `ociReclassified` moves to investment income, and a negative amount reverses that entry.”<br>不得说此前从未累计 OCI：`heldToMaturity` 第 4 期末累计 OCI 为 49949.35，第 5 期被 −49949.35 抵平，处置时才为 0。<br>演示不改（已有 `Number(totalGain) === 0` 分支，清单判该端“不可能”；其 `Number` 用法不在本任务） | 0.00：`fa16Contrasts.heldToMaturity`（`core/textbook/fa16-fvoci-debt-contrasts.ts:83`）、`atAmortisedCost`（`:110`）。<br>非零：样例；负值：`soldAfterOne` 只把 `disposalPrice` 改为 `1040000.00`（自拟），`ociReclassified` 为 −953.19（`negativeMidway` 处置时为 +14451.09，不作负值反例）。<br>出站只断言改写后的固定句原文（S2） |
| FA17-1 | `transactionCostsIncurred` = `cents(fvtpl.transactionCostExpense) !== 0n`。<br>取值：true；false | **演示，false**：“本例没有交易费用，交易性金融资产不确认费用，两列初始金额相同，都是 X 元。” / “There are no transaction costs, so FVTPL expenses nothing and both columns start at X. ”（X 取 `fvoci.initialAmount`；开发核对 FVTPL 初始金额与之相等，否则停下报 PO）。<br>**演示，true**：原句不变。<br>**固定句（全量改写）**：“transaction costs (`transactionCostExpense`) reduce investment income, each fair-value change …” 改为 “transaction costs (`transactionCostExpense`) reduce investment income (when it is 0.00 say there are none and both columns start at the same amount), each fair-value change …”，其余不变 | false：`noCostsNoDividends`（`core/textbook/fa17-fair-value-investment-contrasts.ts:134`）；`soldAtOnce` 叠加 `transactionCosts: "0.00"`（自拟，与 `:27` 既有“没有交易费用，两列成本相同”句同段出现，断言两句不矛盾）。<br>true：样例（2000.00） |
| FA18-4 | `expectedLossUnchanged(opening, expectedLoss)` = `hundredths(opening) === hundredths(expectedLoss)`。演示的 `kept` 改读它。<br>取值：true；false；`allowanceUnwinding` 为 0 时整句不出（`:74`，不改） | **true**：原句“预期信用损失不变也有转回 X 元，它抵消计入准备的差额。”不变，只是对任何拼写都出现。<br>**false**：不出该句（不变） | true：清单 `:959` 所列 E 不变的输入（`twoStageThree`，`core/textbook/fa18-expected-credit-loss-contrasts.ts:137`，开发核对其被解释行的 E 不变），以及同一输入只把**第一期** `assessments[0].expectedLoss` 写作 `"300000"`（第 2 期保持 `300000.00`；自拟）。该反例解释第 2 期，比较的是第 1 期输入与第 2 期结果；改第二期不能复现旧代码漏句。验收以中英回答出现“不变也有转回 29985.95”为准，不只看两个数值相等。<br>false：样例。<br>整句不出：利率为 0 的输入（自拟，清单 `:943`） |
| FA23-2 | `noPotentialOrdinaryShares` = `steps.length === 0`（没有任何期权或可转换债券；价外期权也在 `steps` 中，`ranked` 为 false）。<br>取值：true；false 且 `noneDilutive`；false 且有稀释项 | **钩子，true**：“There are no options or convertible bonds, so diluted EPS equals basic EPS.”，替代 “No item is dilutive …”。<br>**演示，true**：“没有期权或可转换债券，稀释每股收益等于基本每股收益 X 元。” / “There are no options or convertible bonds, so diluted EPS equals basic EPS, X.”（亏损时 `lossAntidilutive` 为 false，前缀为空）。<br>**页面，true**：仍显示 `eps.noPotential`，只是改读 claims。<br>**false 且 `noneDilutive`**：三端原句不变（含 AUDIT-07 新增的 `noEffect` 句）。<br>**有稀释项**：不变 | true：`fa23Contrasts.noPotentialShares`（`core/textbook/fa23-earnings-per-share-contrasts.ts:113`）；亏损无潜在股（自拟：`noPotentialShares` 的利润取负）。<br>false 且 `noneDilutive`：`optionAtPrice`（`:86`，只有价外/平价期权）、`equalIsNotDecrease`（`:118`）。<br>有稀释项：样例 |

### 3. 行为不变

- 计算出的显示金额、分录、合计与各页其他判定都不变；结果 schema 与出站上下文字段不变。
- **样例上逐字不变**：6 个样例的 ✦ 演示回答（样例有股利、80 % 持股、有交易费用、预期信用损失按样例拼写、有潜在股）；FA-12、FA-18、FA-23 的出站文本；全部页面。
- **样例上会变**（仅出站）：FA-13 两句从固定句移入钩子（样例走 false 分支，文字不变，位置后移）；FA-16、FA-17 固定句改为条件句。PR 中对 FA-13、FA-16、FA-17 样例各贴一次出站改前 / 改后 diff。
- 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查原样通过。需要改预期的测试，在 PR 正文逐条列出“哪一句、哪个输入、改前、改后”。
- 若某个反例下出现清单未列的错句，记在 PR 正文，不在本任务修，除非它与上表是同一句。

### 4. 测试

- 判定单测，每个取值至少一条：`hasDividendShare` 两值（含 `tinyDividend`）；`consolidationWhollyOwned` 两值加三种 100 拼写与 `"99.99"`；`transactionCostsIncurred` 两值；`expectedLossUnchanged` 相等（不同拼写）与不等；`noPotentialOrdinaryShares` 两值。
- 规则 31，每个取值一条反例：
  - ✦ 演示回答：中英各一次，**只断言被改的那一句**含或不含（FA-12、FA-17、FA-18、FA-23）；FA-13 演示断言判定改读后全资与非全资输出与改前逐字相同；
  - 出站：FA-12、FA-13、FA-23 断言钩子在每个取值下的内容；FA-16、FA-17 断言改写后的固定句原文，以检索表 S2 为证；
  - 页面：FA-23 在已有组件测试中断言 `noPotentialShares` 下显示 `eps.noPotential`（中英），样例与 `optionAtPrice` 下不显示。
- 优先加进已有测试文件：`packages/infra/test/demo-ai-{equity-method,consolidation-elimination,fair-value-investment,expected-credit-loss,earnings-per-share}.test.ts`、`packages/core/test/` 下同名测试、已有页面组件测试。
- 不改教材文件；自拟反例写在测试内。新测试文件各在 `scripts/test-shard-weights.json` 加一个键（`node scripts/ci.ts weights-check`）。

### 5. 检索表（规则 29）

PR 正文按编号逐行回应：原样贴出带 revision 与 pathspec 的完整命令，以及原始计数（改前取 `eaf5b4d`，改后取最终 head）。检索未命中不能作为“不存在”的证据。

| # | 检索 | 命令（替换 `<rev>`） | 原因 |
| --- | --- | --- | --- |
| S1 | 被改的演示句与判定 | `git grep -n -e "现金股利份额" -e "交易性金融资产冲减投资收益" -e "预期信用损失不变" -e "没有稀释性项目" -e "No item is dilutive" -e "Number(inputs.ownershipPercent)" -e "expectedLoss === opening" <rev> -- packages/infra/src` | `eaf5b4d` 为 7 条。改后：`Number(inputs.ownershipPercent)` 与 `expectedLoss === opening` 必须为 0；其余每条命中须说明属于第 2 节的哪个分支（新句或保留的原句），不得出现第 2 节之外的新增命中。另以 `git grep -n -e "冲回股利 0.00" <rev> -- packages/infra` 证明 FA13-2 无字面写死（改前改后均为 0） |
| S2 | 被改的出站句 | `` git grep -n -F -e "a dividend reduces the" -e "its split into" -e "less the parent's share" -e "nciEnding" -e "(`nciIncome`)" -e "moved to investment income" -e "reduce investment income" -e "No item is dilutive" <rev> -- packages/core/src/application ``（PowerShell 中反引号写作两个） | `eaf5b4d` 为 8 条。改后：“moved to investment income” 为 0（已改为 “moves …” 条件句）；“its split into”“less the parent's share”“nciEnding”“(`nciIncome`)” 括注 只出现在 `consolidation-elimination.ts` 钩子的非全资分支；其余逐条贴原文 |
| S3 | 有 `claims` 钩子的范围文件 | `git grep -l -E "^\s+claims[(:]" <rev> -- packages/core/src/application/ai-interpret-scopes` | `eaf5b4d` 为 14 个文件，改后不变（本任务不新增钩子） |
| S4 | FA-23 页面判定 | `git grep -n -e "steps.length === 0" -e "noPotentialOrdinaryShares" <rev> -- packages/web/src` | `eaf5b4d` 为 1 条（`earnings-per-share-result.tsx:97`）。改后 `steps.length === 0` 为 0，`noPotentialOrdinaryShares` 恰为 1 处读取 |
| S5 | 新判定的名称与位置 | `git grep -n -e "hasDividendShare" -e "consolidationWhollyOwned" -e "transactionCostsIncurred" -e "expectedLossUnchanged" -e "noPotentialOrdinaryShares" <rev> -- packages/core/src packages/web/src packages/infra/src` | `eaf5b4d` 为 0。名称按第 1 节固定，不得改名。改后：各判定只在第 1 节所列文件中定义，其他命中只能是读取，不得以别名（`as`）再导出，也不得在其他文件重新判定。`transactionCostsIncurred`、`expectedLossUnchanged` 在 `packages/web/src` 中为 0。确需改名时，先报 PO 改本表，再按新名检索 |

## 冲突域

- **专属**：
  - `core/contracts/{equity-method,consolidation-elimination,fair-value-investment,expected-credit-loss,earnings-per-share}.ts`（各一个判定与 `Pick`）；
  - `core/application/ai-interpret-scopes/{equity-method,consolidation-elimination,fvoci-debt,fair-value-investment,earnings-per-share}.ts`；
  - `infra/demo-ai-{equity-method,consolidation-elimination,fair-value-investment,expected-credit-loss,earnings-per-share}.ts`；
  - `web/src/earnings/earnings-per-share-result.tsx`（只改 `DilutionNote` 的判定来源与注释）；对应测试。
- **顺序依赖**：EPS 四个文件与 AUDIT-07 专属域重叠，FA23-2 单独成 PR2，只能在 PR1 与 AUDIT-07 实现都合并后开工（见文首）。
- **共用**：`scripts/test-shard-weights.json`（只追加）。
- **不改**：
  - FA-12、FA-13、FA-16、FA-17、FA-18 的页面；FA-23 页面的标签文件与可见文案；各页“会计原理”面板与 `principles` 段；
  - `infra/demo-ai-fvoci-debt.ts`；结果 schema、显示金额与分录计算；
  - 教材文件与教材共享面（目录、路由枚举、导航、走查、样例数、对照用例）；
  - `web/src/ai-interpret/`、`ai-interpret-scopes/registry.ts`、`calculator-instructions.ts`；contracts 子路径登记三处。
- 若在“不改”的文件上冲突，说明越界，停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 第 1 节的判定都在所列文件中，按分或整数精确判定，不用 `Number`，不比较字符串拼写。没有新增子路径、钩子、schema 字段或出站上下文字段 | diff + S5 |
| 2 | 7 行全部按第 2 节处理：6 行改句，每个取值的说法与表一致，中英同义；FA13-2 只附闭合证据 | diff + 演示测试 + PR 正文 |
| 3 | 出站：FA-12、FA-13、FA-23 的说法由已有钩子按判定生成；FA-13、FA-16、FA-17 的固定句按第 2 节改写；FA-18 出站不改 | diff + 说明生成测试 |
| 4 | 规则 31：第 2 节每个取值一条反例，✦ 中英与出站各断言一次，只断言被改的句子。FA-23 页面有组件测试 | 测试 + PR 正文 |
| 5 | 行为不变：被改句分三类：<br>**全量改写**（对所有输入都换新句，样例也变）：FA-13、FA-16、FA-17 的出站固定句（FA-13 为原句移入钩子非全资分支）。<br>**分支改写，样例走保留原句的分支**（样例上逐字不变）：FA12-3 演示与钩子；FA13-7 钩子与演示；FA17-1 演示；FA18-4 演示；FA23-2 钩子、演示与页面。<br>**分支改写，样例走改后的分支**：无。<br>除此之外，6 个样例的 ✦ 回答、出站文本与页面逐字不变，PR 贴改前 / 改后 diff | PR 正文 + 测试 |
| 6 | 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查都通过，需要更新的预期逐条列出 | Full |
| 7 | 检索表 S1–S5 逐行回应，命令原样，附原始计数（规则 29） | PR 正文 |
| 8 | 每个新判定的每个取值至少一条单测；新测试文件有分片权重 | 单测 + `weights-check` |
| 9 | 首屏 **±0**。以下路由及其入口 chunk 允许增长（PO 估计值，只因页面已读的 claims 接口多一个字段；变小同样允许）：权益法（`EquityMethod`）各 **≤ +64 B**；每股收益（`EarningsPerShare`）各 **≤ +64 B**（相对 AUDIT-07 合并后的 main 测量）。在 bundle-measure 中对每个路由同时传 `--route <key>=+N` 与 `--chunk <key>=+N`，`<key>` 取 bundle-measure 输出的 manifest 键。其余路由（含 `ConsolidationElimination`、`FvociDebt`、`FairValueInvestment`、`ExpectedCreditLoss`）、chunk 与面板 **±0**；改动落进共享 chunk 时，停下报 PO。超出预算时停下，按规则 17 报 TL，不自行放宽；不得为凑预算缩短可见文案。分两个 PR 时，各 PR 只适用其涉及的路由 | bundle-measure，最终 head 的 Linux 原始数据（规则 8） |
| 10 | 合并前在最终 head 手动触发 Full，且全绿 | Full run 链接 |
| 11 | **独立 QA**（✦ 回答对用户可见）：在 Demo 窗口外、真实 Windows Chrome、演示账套中进行。<br>用每个改后分支的反例点 ✦ 取演示回答，中英各一次，核对改后的句子：FA-12 `noDividend` 与 `tinyDividend`；FA-17 `noCostsNoDividends`；FA-18 `twoStageThree` 第一期写作 `"300000"` 的拼写（须出现“不变也有转回 29985.95 元”及其英文）；FA-23 `noPotentialShares` 与亏损无潜在股。<br>页面：FA-23 在 `noPotentialShares` 下仍显示“没有期权或可转换债券。”，中英各一次。<br>另用各页样例核对：分支改写的句子在样例上仍是原句；FA-13 用 `whollyOwned` 核对演示回答与改前相同、不含少数股东。<br>FA-13、FA-16、FA-17 出站与 FA-12、FA-23 钩子只改出站文本，以说明生成测试为证，不要求 QA 取出站文本。证据为回答原文与截图 | QA 回执 |
| 12 | [S62 DoD](S62.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选。规则 13、14、20、21、24、26、30 不适用（不新增 ✦ 入口、页面、虚拟列表或状态改变操作，不改实时结果页），在 PR 中写明 | PR 正文 |

## 性能、可读性、R3

- 计算量：每页多一两次分或整数比较，可以忽略。
- 可读性：新判定的开头注释写明对应关系（判定字段 → 哪一端的哪一句）与“按分精确判定”。具名函数 ≤ 80 行、嵌套 ≤ 3（D940）。
- R3：需要（改变 5 个范围的 ✦ 回答分支、5 个范围的出站文本，FA-23 页面判定来源）。迁移：无。

## 不在范围

- 清单中的其他 P2 行：P2-甲归 AUDIT-10，P2-丙归 AUDIT-12。
- 清单判 N 的行；FA23-1（归 AUDIT-07）。
- `infra/demo-ai-fvoci-debt.ts:39` 的 `Number(totalGain) === 0`（清单未列，该端判“不可能”）：若开工时发现它在某个拼写下漏说，记在 PR 正文，不在本任务修。
- 各页静态文案（归 AUDIT-01 盘点）；“会计原理”面板与 ✦ 回答 `principles` 段中的一般原理；判定口径之外的措辞润色。
- 发现清单事实与 main 不符时，停下报 PO（规则 18）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1160 | AUDIT-11（P2-乙，7 行）的修正口径：<br>① 只在被点名的状态下加分支，原句保留；新判定 `hasDividendShare`、`consolidationWhollyOwned`、`transactionCostsIncurred`、`expectedLossUnchanged`、`noPotentialOrdinaryShares` 按分或整数精确判定，位置与名称固定，不新增子路径、钩子或 schema 字段；<br>② FA12-3 以投资方的股利**份额**判定，不说被投资单位未宣告；FA13-7 以持股比例判定全资，不以少数股东金额为 0 判定，非全资的两句原文移入钩子；FA16-2、FA17-1 出站固定句改为条件句；FA18-4 的“不变”按分比较，不比较拼写；FA23-2 以“没有任何潜在普通股”替代“无稀释项”，页面改读 claims、文案不变；<br>③ FA13-2 已由 D1152 闭合，只记录证据，不改代码；<br>④ 分两个 PR：PR1 为 FA-12/13/16/17/18 六行，立即可开工；PR2 只做 FA23-2，在 PR1 与 AUDIT-07 实现都合并后开工（TL 定）；<br>⑤ 只有 `EquityMethod`、`EarningsPerShare` 两个路由各 ≤ +64 B，其余 ±0 | 设计 | [AUDIT-04 清单](AUDIT-04-inventory.md) P2-乙；D1150、D1151、D1152、D1154、D1157；S60 规则 23；S61 规则 29–31 |
