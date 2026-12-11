# AUDIT-06：P1-乙“前提不存在”修正（FA-14、FA-15、FA-17、FA-18、FA-19、FA-20）

- 来源：[AUDIT-04 清单](AUDIT-04-inventory.md)（#901，main `142b9df`）第六节拆分建议 P1-乙，11 行：FA14-3、FA14-6、FA15-2、FA15-3、FA15-7、FA17-4、FA18-3、FA19-3、FA20-1、FA20-2、FA20-3。设计决定 D1154（PO 提议，TL 批准申领）；Backlog 位置见 [S62 · S63 候选 Backlog](S62.md#s63-候选-backlogaudit-04-拆分d1151)（D1151）。
- 基线：main `c506c71`。前缀 `web/`、`core/`、`infra/` 分别指 `packages/web/src/`、`packages/core/src/`、`packages/infra/src/`。开工时若行号已变，以新 main 上的位置为准，PR 正文写明（规则 18）。
- 规则：S60 规则 23（论断只在一处判定）、27，S61 规则 29–31（D1147）。分类口径沿用 D1150：P1 = 某端说出一个不存在的关系、事件、对象、原因或差额，且没有“当……时”之类的出口。
- 与 [AUDIT-05](AUDIT-05-premise-absent-fa-a.md)（D1152）、[AUDIT-09](AUDIT-09-premise-absent-ma-b.md)（D1155）没有共用的业务文件，可并行开发。

## 来由

这 11 行都是同一类问题：✦ 演示回答或 Copilot 出站固定句假定某个关系、对象或差额一定存在，没有按结果判断；在清单给出的反例输入下，回答说的话是错的。清单逐行核对过，这 6 页的页面结果区都**不共用**这些论断的判定（页面判定位置：FA-14 `AUDIT-04-inventory.md:570`、FA-15 `:649`、FA-17 `:834`、FA-18 `:936`、FA-19 `:977`（FA19-3 不适用）、FA-20 `:1018`），所以本任务只改出站和演示两端，页面不改。

## 设计

### 1. 位置与做法

- 能用一句对全部取值都成立的说法时，**优先改为中性说法**，不新增判定（FA14-6、FA15-2、FA15-7、FA20 三行，以及出站的 FA17-4、FA18-3）。只有说法必须随结果变化时才判定。
- 新判定放进各页**现有**的 contracts 模块，**单独导出**，不并入页面已在用的判定函数；本任务**不新增子路径**，不改登记的三处（6 个子路径都已登记，`scripts/check-boundaries-data.mjs:190–211`）。单独导出时页面打包结果按 tree-shaking 保持 ±0（验收 9）。
- 判定只用整数分（BigInt）、精确小数或结果中已有的字段与枚举，不用显示文本或 `Number`，不从已舍入的金额重算。
- 出站：FA-19 扩展已有钩子（`ai-interpret-scopes/bond-payable.ts:83–116`、`:125–126`）；其余各页改写固定句，条件写成“when `字段` …”的出口（照 MA-16 `variable-costing.ts:66–68` 的写法），不新增钩子。
- 演示：只改下表点名的句子，其他 ✦ 措辞不动。

| 范围 | 判定（名称固定，见检索表 S5） | 模块 | 出站 | 演示 |
| --- | --- | --- | --- | --- |
| FA-14 `leaseLiability` | `leaseLiabilityAnswerClaims` | `core/contracts/lease-liability.ts` | `ai-interpret-scopes/lease-liability.ts:62` 改写（FA14-6） | `infra/demo-ai-lease-liability.ts:38–43`（FA14-3） |
| FA-15 `debtInvestment` | `debtInvestmentAnswerClaims` | `core/contracts/debt-investment.ts` | `ai-interpret-scopes/debt-investment.ts:66` 改写（FA15-7） | `infra/demo-ai-debt-investment.ts:22–38`（FA15-2、FA15-3）、`:45–48`（FA15-3） |
| FA-17 `fairValueInvestment` | `fairValueInvestmentAnswerClaims` | `core/contracts/fair-value-investment.ts` | `ai-interpret-scopes/fair-value-investment.ts:67–68` 改写 | `infra/demo-ai-fair-value-investment.ts:39–43` |
| FA-18 `expectedCreditLoss` | `expectedCreditLossAnswerClaims` | `core/contracts/expected-credit-loss.ts` | `ai-interpret-scopes/expected-credit-loss.ts:69–70` 改写 | `infra/demo-ai-expected-credit-loss.ts:51–58` |
| FA-19 `bondPayable` | 不新增；用已有 `bondPayableClaims(...).interestAdjustment`（`core/contracts/bond-payable.ts:153–164`） | — | `ai-interpret-scopes/bond-payable.ts:71–72` 删去“and the difference amortises `interestAdjustment`”，由已有钩子的 `issueSide` 按取值生成 | `infra/demo-ai-bond-payable.ts:65–67` |
| FA-20 `fixedAssetDepreciation` | 不新增；读结果已有的 `switchYear`、`cappedYear`、`scheduleRows`、`equalYears` | — | `ai-interpret-scopes/fixed-asset-depreciation.ts:69–76` 改写 | `infra/demo-ai-fixed-asset-depreciation.ts:55–57`、`:65–68` |

### 2. 各行的判定与说法（规则 31：全部取值，每个取值一条反例）

| 行 | 判定字段与全部取值 | 每个取值的说法（中 / 英同义） | 反例输入（每个取值一条） |
| --- | --- | --- | --- |
| FA14-3 | `interestTrend`：`singleRow`（`scheduleRows` = 1）/ `falls`（≥ 2 行且摘录最后一行 `interest` 的整数分小于第 1 行）/ `notFalling`（≥ 2 行且不小于）。利率为 0 的分支（`:34–37`）先行，不变 | `falls`：原句不变。<br>`singleRow`：“只有 1 期，利息 X 元；合计利息 X 元。” / “There is one period, with interest X; total interest is X.”，不说“下降”。<br>`notFalling`：“第 1 期利息 X 元，最后一期 Y 元；合计利息 Z 元。” / 英文同义，不说“下降”或“随之” | `falls`：FA-14 样例。<br>`singleRow`：`onePeriodInArrears`（`core/textbook/fa14-lease-liability-contrasts.ts:107`，利息 4761.90）。<br>`notFalling`：清单 FA14-3 明细的输入（`payment "0.01"`、`periods "2"`、`ratePercent "1.00"`、期末付款、`initialDirectCosts "0.00"`，两行利息都为 0.00，`AUDIT-04-inventory.md:609–610`） |
| FA14-6 | 不判定：改为对 1 行也成立的说法 | 出站 “Otherwise walk through `scheduleExcerpt` (rows 1, 2 and the last of `scheduleRows`)” 改为 “Otherwise walk through `scheduleExcerpt`: it holds row 1, row 2 and the last row of `scheduleRows`, without repeats, so it has a single row when `scheduleRows` is 1”。其余固定句不变 | 1 行：`onePeriodInArrears`。<br>≥ 3 行：FA-14 样例。<br>0 行：已有出口（`:61`），不改 |
| FA15-2 | 不新增判定：主语从“购入（价）”改为“入账金额”，仍按 `interestAdjustment` 的符号分支（这正是入账金额与面值的关系）；**不再比较实际利率与票面利率**：实际利率由入账金额与舍入到分的各期现金流求得，票面利息舍入后两率的高低、相等都不能由入账金额与面值的关系推出（例如面值与价款均 0.03、票面 20.00 %、1 期：票息 0.006 舍入为 0.01，实际利率约 33.3333 %，`debt-investment-calc.ts:51–54`、`:93–102`） | 折价：“入账金额低于面值（折价）。实际利率 R % 由入账金额与各期现金流（票面利息舍入到分）求得，票面利率为 C %；各期利息收入与票面利息之差合计正好摊完利息调整。” / “The initial amount is below face value (a discount). The effective rate R % comes from the initial amount and the cash flows, each coupon rounded to the cent; the coupon rate is C %. The differences between interest income and the coupon together amortise the whole adjustment.”。<br>溢价：首句改“高于面值（溢价）” / “above face value (a premium)”，其余同折价。<br>等于面值：“入账金额等于面值，没有利息调整。实际利率 R % 由入账金额与各期现金流（票面利息舍入到分）求得，票面利率为 C %。” / “The initial amount equals face value: there is no adjustment. The effective rate R % comes from the initial amount and the cash flows, each coupon rounded to the cent; the coupon rate is C %.”。<br>三支都删去“高于 / 低于 / 等于票面利率”“每期利息收入高于 / 低于票面利息”“利息收入就是票面利息”；不得再出现“按面值购入”“溢价购入”“折价购入”“Bought at” | 折价：FA-15 样例。<br>溢价：价款高于面值的已有对照用例。<br>等于面值且价款 ≠ 面值：`atPar` 改 `price "99000.00"`、`transactionCosts "1000.00"`（`AUDIT-04-inventory.md:678–679`）。<br>等于面值且价款 = 面值：`atPar`（`core/textbook/fa15-debt-investment-contrasts.ts:67`）。<br>等于面值、票息非零但舍入（两率不等）：`atPar` 改 `faceValue "0.03"`、`price "0.03"`、`transactionCosts "0"`、`couponRatePercent "20.00"`、`periods "1"`（`coupon` 为 `paid`，实际利率约 33.3333 %），断言回答不说两率相等 |
| FA15-3 | `coupon`：`paid`（`couponCash` 整数分 > 0）/ `zeroRate`（`inputs.couponRatePercent` 精确为 0）/ `roundsToZero`（票面利率 > 0 但 `couponCash` 为 0.00） | `paid`：原句不变（无零息附句）。<br>`zeroRate`：原“零息债券……没有收取利息的分录”附句不变。<br>`roundsToZero`：附句改为“票面利率 C % 不为 0，但每期票面利息舍入到分为 0.00，所以没有收取利息的分录。” / “The coupon rate C % is not 0, but each coupon rounds to 0.00, so there is no cash-collection entry.”，不说“零息债券”（FA15-2 三支已不比较两率，无需另改） | `paid`：FA-15 样例。<br>`zeroRate`：`zeroCoupon`（`fa15-debt-investment-contrasts.ts:90`）。<br>`roundsToZero`：`smallLong`（`:189`；面值 0.01、票面 20.00 %、60 期） |
| FA15-7 | 不判定：同 FA14-6 | 出站 “Walk through `scheduleExcerpt` (rows 1, 2 and the last of `scheduleRows`)” 改为 “Walk through `scheduleExcerpt`: it holds row 1, row 2 and the last row of `scheduleRows`, without repeats, so it has a single row when `scheduleRows` is 1” | 1 期：FA-15 样例改 `periods "1"`（期数下限 1，`contracts/debt-investment.ts:42`）。<br>≥ 3 期：FA-15 样例 |
| FA14-6 / FA15-7 同句 | 不判定：FA-20 出站 `fixed-asset-depreciation.ts:73` 是同一句（“it holds rows 1, 2 and the last of `scheduleRows` for `method`”），1 年时同样不成立；清单未单列，按第 3 节“与上表同一句”一并改 | 改为 “it holds row 1, row 2 and the last row of `scheduleRows` for `method`, without repeats, so it has a single row when `scheduleRows` is 1” | 1 年：`oneYear`。≥ 3 年：FA-20 样例 |
| FA17-4 | `dividends`：`received`（`fvtpl.dividendIncome` 整数分 ≠ 0）/ `none` | 演示 `received`：原句不变。<br>演示 `none`：“本期没有现金股利。交易性金融资产处置收益 G 元计入投资收益，损益合计 P 元；FVOCI 权益没有计入损益的项目，损益合计 0.00 元；两列损益相差 D 元。” / “There are no cash dividends. … FVOCI equity has nothing in profit or loss (0.00); …”，不说“两列都计入投资收益”“只有股利 / dividends only”。<br>出站不判定，改为 “Any dividends (`dividendIncome`) are investment income in both columns; when it is 0.00 say there are none and that FVOCI's `profitOrLoss` has nothing in it” | `received`：FA-17 样例。<br>`none`：`noCostsNoDividends`（`core/textbook/fa17-fair-value-investment-contrasts.ts:134`）；`soldAtOnce`（`:88`，股利 0） |
| FA18-3 | 按行 `impairment`：`charge`（整数分 > 0）/ `reversal`（< 0）/ `none`（= 0） | 演示 `charge` / `reversal`：原句不变。<br>演示 `none`：“少确认的 U 元计入损失准备，正好补足预期信用损失的增加，本期不计提也不转回，准备 O + U = E 元。” / “The U not recognised goes to the allowance and exactly covers the increase, so this period neither charges nor reverses: O + U = E.”，不说“只计提 0.00 元”。<br>出站不判定，“a negative `impairment` is a reversal” 改为 “a positive `impairment` is a charge, a negative one a reversal, and 0.00 is neither” | `charge`：FA-18 样例的计提期。<br>`reversal`：已有转回对照用例（开发在 PR 写明名称与行号）。<br>`none`：清单 `impairmentExactlyZero`（阶段 3，E 300000.00 → 329985.95，未确认利息 29985.95，`AUDIT-04-inventory.md:957`） |
| FA19-3 | 读已有 `bondPayableClaims(...).interestAdjustment`：`debit` / `credit` / `none` | 出站钩子：`issueSide.debit` / `.credit` 各追加 “Each period's difference between the interest expense and the coupon amortises it.”；`.none` 追加 “There is nothing to amortise.”。固定句删去 “and the difference amortises `interestAdjustment`”。<br>演示 `debit` / `credit`：原句不变。<br>演示 `none`：“……第 1 期利息费用 X 元，票面利息 Y 元；没有利息调整，不需摊销。” / “… period 1 expense X, coupon Y; there is no interest adjustment to amortise.”，不说“差额 0.00 元摊销利息调整”。`:61–64` 费用与票面都为 0 的分支先行，不变 | `debit`：FA-19 样例。<br>`credit`：已有贷方对照用例（开发在 PR 写明名称与行号）。<br>`none`：`couponAtMarket`（`core/textbook/fa19-bond-payable-contrasts.ts:60`） |
| FA20-1 | 读 `switchYear`：`1`（年限 ≤ 2，没有加倍计提的年份）/ `> 1` | `> 1`：原句不变。<br>`1`：演示“选中双倍余额递减法：年限不超过 2 年，没有按期初账面净值 × 2 / 年限计提的年份，各年平均摊销原值减净残值。” / “Double declining is selected: with a life of 2 years or less no year is charged at 2 / life; the years share the cost less the residual value evenly.”，不再接“从第 1 年起……”句。<br>出站：在 “Double declining charges …” 前加 “When `switchYear` is 1 no year is charged at 2 / n and every year shares the cost less the residual value evenly; otherwise” | `> 1`：FA-20 样例（双倍余额）。<br>`1`：`oneYear`（`core/textbook/fa20-fixed-asset-depreciation-contrasts.ts:32`）；`twoYears`（`:44`） |
| FA20-2 | 读 `equalYears` 与 `scheduleRows`：`equalYears` 为真且 `scheduleRows` = 1 / 为真且 > 1 / 为假 | 为真且 > 1：原句不变。<br>为真且 = 1：演示“只有 1 年，折旧 X 元。” / “There is one year, at X.”，不说“每年相等 / All 1 years”。<br>为假：原逻辑不变。<br>出站 “Say the years are equal only when `equalYears` is true” 改为 “… only when `equalYears` is true and `scheduleRows` is above 1; with one year make no comparison” | 真且 = 1：`oneYear`。<br>真且 > 1：`twoYears`。<br>假：FA-20 样例 |
| FA20-3 | 读 `cappedYear`：`null` / 年份 | `null`：原句不变。<br>年份：演示保留“第 N 年取到上限……之后折旧为 0。”，删去其后的“从第 S 年起，剩余至多两年平均摊销……”。<br>出站 “from `switchYear` the remaining at most two years share …” 改为 “when `cappedYear` is null, from `switchYear` the remaining at most two years share …; when it is a year, nothing is left to share after it” | `null`：FA-20 样例。<br>年份：`capped`（`fa20-fixed-asset-depreciation-contrasts.ts:56`；原值 100000.00、残值 30000.00、5 年，第 3 年取到上限） |

- FA14-3 的 `notFalling` 只比较结果摘录中第 1 行与最后一行已有的 `interest`（同为带符号的结果字段，不重算）；判定函数开头注释写明这一点。
- FA15-3 的 `zeroRate` 与 `roundsToZero` 都要求 `couponCash` 为 0.00；判定读 `inputs.couponRatePercent` 的精确小数，不用 `Number`。判定函数签名可同时接收输入与结果（输入已在演示与上下文中）。
- 表中“已有对照用例（开发在 PR 写明）”与“清单……明细”的输入：没有现成对照用例的，开发在测试中构造并注明关键数，不新增教材对照用例（不改教材共享面）。

### 3. 行为不变

- 各页样例的 ✦ 回答与出站文本，除上表的句子外逐字不变；在 PR 中对 6 个样例各贴一次改前 / 改后的回答 diff（中英）。
- 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试与教材走查原样通过；需要改预期的测试在 PR 正文逐条列出“哪一句、哪个输入、改前、改后”。
- 若某个反例下又出现清单未列的错句，记在 PR 正文，不在本任务修（P2 或另行立项），除非它与上表同一句。

### 4. 测试

- 每个新判定函数：每个取值至少一条单测，用上表的反例输入。
- 规则 31 的三端：每个取值一条反例，断言
  - ✦ 演示回答中英各一次，**只断言被改的那一句**含或不含（例如 FA20-3 年份取值时断言不含“剩余至多两年平均摊销”，不断言全文不含“摊销”）；
  - 出站：FA-19 断言钩子在三个取值下的内容；其余各页断言改写后的固定句原文（`instructions` 文本），并以检索表 S2 为证；
  - 页面：这 11 行页面不共用判定，以检索表 S4 与清单逐页的页面判定位置为证，不新增组件测试。
- 优先加进已有测试文件：`packages/infra/test/demo-ai-{lease-liability,debt-investment,fair-value-investment,expected-credit-loss,bond-payable,fixed-asset-depreciation}.test.ts` 与 `packages/core/test/application/` 下同名测试。新测试文件各在 `scripts/test-shard-weights.json` 加一个键（`node scripts/ci.ts weights-check`）。

### 5. 检索表（规则 29）

PR 正文按编号逐行回应：原样贴出带 revision 与 pathspec 的完整命令和原始计数（改前取 `c506c71`，改后取最终 head）。未命中不作为“不存在”的证据。

| # | 检索 | 命令（`<rev>` 替换） | 原因 |
| --- | --- | --- | --- |
| S1 | 被改的演示句 | `git grep -n -e "利息随之总体下降" -e "interest broadly falls" -e "按面值购入" -e "溢价购入" -e "折价购入" -e "Bought at" -e "票面利率，利息收入" -e "高于票面利率" -e "低于票面利率" -e "is above the coupon rate" -e "is below the coupon rate" -e "equals the coupon rate" -e "零息债券" -e "只有股利" -e "dividends only" -e "两列都计入投资收益" -e "所以本期只" -e "摊销利息调整" -e "amortises the adjustment" -e "前几年按期初账面净值" -e "early years charge" -e "每年折旧相等" -e "years are equal" -e "剩余至多两年平均摊销" -e "remaining at most two years" <rev> -- "packages/infra/src/demo-ai-lease-liability.ts" "packages/infra/src/demo-ai-debt-investment.ts" "packages/infra/src/demo-ai-fair-value-investment.ts" "packages/infra/src/demo-ai-expected-credit-loss.ts" "packages/infra/src/demo-ai-bond-payable.ts" "packages/infra/src/demo-ai-fixed-asset-depreciation.ts"` | 改后每处命中都在对应判定分支内，逐条说明。例外：“按面值购入”“溢价购入”“折价购入”“Bought at”“票面利率，利息收入”“高于票面利率”“低于票面利率”“is above the coupon rate”“is below the coupon rate”“equals the coupon rate”改后在 `demo-ai-debt-investment.ts` 中必须为 0（FA15-2 全量改写，无分支）；其他文件中的命中逐条说明 |
| S2 | 被改的出站固定句 | `git grep -n -e "rows 1, 2 and the last" -e "Dividends are investment income in both columns" -e "a negative .impairment. is a reversal" -e "the difference amortises" -e "Say the years are equal only when" -e "from .switchYear. the remaining" <rev> -- packages/core/src/application` | 改后 “rows 1, 2 and the last”（含 FA-20 `:73` 同句）、“Dividends are investment income in both columns”、“the difference amortises” 必须为 0；其余三条在 FA-18、FA-20 改后的条件句中出现，逐条贴原文。FA-19 的摊销说法只在 `issueSide` 钩子文本中出现 |
| S3 | 有 `claims` 钩子的范围文件 | `git grep -l -E "^\s+claims[(:]" <rev> -- packages/core/src/application/ai-interpret-scopes` | 改前后数目不变（本任务不新增钩子，`bond-payable` 已在其中，只扩展） |
| S4 | 页面是否有同义论断 | `git grep -n -e "总体下降" -e "按面值购入" -e "零息债券" -e "只有股利" -e "只计提" -e "摊销利息调整" -e "前几年按" -e "每年折旧相等" -e "平均摊销" <rev> -- packages/web/src` | 页面不改的**辅助**依据；主依据是清单逐页的页面判定位置（见“来由”）。PR 正文在最终 head 上逐页复核这些位置仍如清单所述（行号漂移时贴新行号与原文）。任何命中逐条说明是否为页面静态“会计原理”面板（不针对本次结果，不在本任务内），改后计数应不变；出现针对结果的同义论断时停下报 PO |
| S5 | 页面是否引入新判定函数 | `git grep -n -e "leaseLiabilityAnswerClaims" -e "debtInvestmentAnswerClaims" -e "fairValueInvestmentAnswerClaims" -e "expectedCreditLossAnswerClaims" <rev> -- packages/web/src packages/core/src/contracts` | 函数名按第 1 节固定，不得改名。改后：`packages/web/src` 命中必须为 0；`packages/core/src/contracts` 中每个名字只在定义所在模块命中，不得以别名（`as`）或从其他 contracts 文件再导出（`export { … } from`、`export *` 指向的模块须逐个说明不含这四个名字）。若确需改名，先报 PO 改本表，再按新名检索 |

## 冲突域

- **专属**：上表 6 个 `infra/demo-ai-*.ts`；`ai-interpret-scopes/` 下 `lease-liability.ts`、`debt-investment.ts`、`fair-value-investment.ts`、`expected-credit-loss.ts`、`bond-payable.ts`、`fixed-asset-depreciation.ts`；`core/contracts/` 下 `lease-liability.ts`、`debt-investment.ts`、`fair-value-investment.ts`、`expected-credit-loss.ts` 中新增的导出；对应测试。
- **共用**：`scripts/test-shard-weights.json`（只追加）。
- **不改**：页面组件与 labels；已有判定函数（含 `bondPayableClaims`）的签名与返回值；教材共享面（目录、路由枚举、导航、走查、样例数、对照用例文件）；`web/src/ai-interpret/`；`ai-interpret-scopes/registry.ts`；`ai-interpret-instructions.ts`；`calculator-instructions.ts`；contracts 子路径登记三处；任何计算函数的输出。
- 与 AUDIT-05、AUDIT-09 只在 `scripts/test-shard-weights.json` 上共用（只追加）。若在“不改”文件上冲突，说明越界，停下报 PO 与 TL。
- AUDIT-11（P2-乙）含 FA-17、FA-18 行，**在本任务合并后开工**（D1151）。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 新判定函数（`leaseLiabilityAnswerClaims`、`debtInvestmentAnswerClaims`、`fairValueInvestmentAnswerClaims`、`expectedCreditLossAnswerClaims`）在各自现有的 contracts 模块中单独导出；没有新增子路径；已有判定函数签名与返回值不变 | diff |
| 2 | 11 行全部按第 2 节改：每个取值的说法与表一致，中英同义 | diff + 演示测试 |
| 3 | 出站：FA-19 的摊销说法由已有钩子按 `interestAdjustment` 生成，`invalid` 结果下钩子输出不变；FA-14、FA-15、FA-17、FA-18、FA-20 的固定句按第 2 节改写，不新增钩子 | diff + 说明生成测试 |
| 4 | 规则 31：第 2 节每个取值一条反例，✦ 中英与出站各断言一次，只断言被改的句子；页面以 S4 为证据 | 测试 + PR 正文 |
| 5 | 行为不变：6 个样例的 ✦ 回答与出站文本除被改句外逐字不变，PR 贴改前 / 改后 diff。被改句分两类：**全量改写**（对所有输入都换新句，样例也变）——FA15-2 演示（主语改为“入账金额”）、FA14-6、FA15-7（含 FA-20 `:73` 同句）、FA17-4、FA18-3、FA19-3、FA20-1、FA20-2、FA20-3 的出站固定句；**分支改写**（样例走保留原句的分支，样例上逐字不变）——FA14-3、FA15-3、FA17-4、FA18-3、FA19-3、FA20-1、FA20-2、FA20-3 的演示 | PR 正文 + 测试 |
| 6 | 已有论断测试、✦ 回答测试、隐私测试、D990 长度测试与教材走查通过（预期更新逐条列出） | Full |
| 7 | 检索表 S1–S5 逐行回应，命令原样、附原始计数（规则 29）；S5 的 `packages/web/src` 为 0 | PR 正文 |
| 8 | 新判定函数每个取值至少一条单测；新测试文件有分片权重 | 单测 + `weights-check` |
| 9 | 首屏、所有路由、chunk 与面板 **±0**（新判定函数不被页面引入；不放宽任何预算）。若测得 FA-14…FA-20 某路由变化，说明 tree-shaking 未生效，停下按规则 17 报 TL，不自行放宽 | bundle-measure，最终 head 的 Linux 原始数据（规则 8） |
| 10 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 11 | **独立 QA**（✦ 回答对用户可见）：Demo 窗口外、真实 Windows Chrome、演示账套。每个取值的反例（FA-14 `onePeriodInArrears` 与两行利息都为 0.00 的输入；FA-15 `atPar` 改价款与交易费用、`atPar` 改为面值与价款 0.03 / 票面 20.00 % / 1 期、`zeroCoupon`、`smallLong`；FA-17 `noCostsNoDividends`；FA-18 `impairmentExactlyZero`；FA-19 `couponAtMarket`；FA-20 `oneYear`、`twoYears`、`capped`）点 ✦ 取演示回答，中英各一次，核对改后的句子；另用各页样例核对：分支改写的句子在样例上原句不变，FA15-2 在样例上已是“入账金额……”新句。证据为回答原文与截图 | QA 回执 |
| 12 | [S62 DoD](S62.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选。规则 13、14、20、21、24、26、30 不适用（不新增 ✦ 入口、页面、虚拟列表、状态改变操作，不改实时结果页），PR 中写明 | PR 正文 |

## 性能、可读性、R3

- 计算量不变：每个新判定函数只做常数次整数或精确小数比较。
- 可读性：每个新判定函数开头注释列出“字段 → 取值 → ✦ 句 → 出站句”的对应。具名函数 ≤ 80 行、嵌套 ≤ 3（D940）。
- R3：需要（改变 6 个范围的 ✦ 回答与出站文本）。迁移：无。

## 不在范围

- 清单中的 P2 行（AUDIT-10…12），包括同页的 FA17-1、FA18-4（AUDIT-11）。
- 其他 P1 项（AUDIT-05、07、08、09）。
- 页面文案；页面“会计原理”面板；✦ 回答的 `principles` 段（讲一般原理，不针对本次结果）；判定口径之外的措辞润色；教材对照用例文件。
- 发现清单事实与 main 不符时，停下报 PO（规则 18）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1154 | AUDIT-06（AUDIT-04 P1-乙）设计：<br>① 修 FA14-3、FA14-6、FA15-2、FA15-3、FA15-7、FA17-4、FA18-3、FA19-3、FA20-1、FA20-2、FA20-3 共 11 行，只改 ✦ 演示与 Copilot 出站两端，页面不改（清单逐页核对页面不共用这些判定，以检索表 S4 为辅证）；<br>② 能用一句对全部取值都成立的说法时优先改中性说法：FA14-6、FA15-7 的摘录说明写明 1 行时只有一行（FA-20 出站 `:73` 同句一并改）；FA15-2 主语由“购入”改为“入账金额”（分支仍按 `interestAdjustment` 符号，即入账金额与面值的关系），三支都不再比较实际利率与票面利率（票面利息舍入后两率关系不能由此推出），实际利率说明为由入账金额与舍入到分的现金流求得；FA-17、FA-18、FA-20 出站改为带字段出口的固定句；<br>③ 新判定放在现有 contracts 模块、单独导出、不新增子路径：`leaseLiabilityAnswerClaims`（`interestTrend` singleRow / falls / notFalling，只比较摘录中已有的利息）、`debtInvestmentAnswerClaims`（`coupon` paid / zeroRate / roundsToZero，零息按票面利率精确为 0 判定，不按舍入后的票面利息）、`fairValueInvestmentAnswerClaims`（`dividends` received / none）、`expectedCreditLossAnswerClaims`（`impairment` charge / reversal / none，0 不再落入“计提”）；FA-19 复用 `bondPayableClaims` 的 `interestAdjustment`，扩展已有钩子；FA-20 读结果已有的 `switchYear`、`cappedYear`、`scheduleRows`、`equalYears`；函数名固定，S5 按实名与再导出检索；<br>④ 测试只断言被改的句子；规则 31 每个取值一条反例，三端各断言（页面以检索与清单页面判定位置为证）；<br>⑤ bundle 全部 ±0，变化即停下报 TL；需独立 QA；与 AUDIT-05、AUDIT-09 无共用业务文件，可并行；AUDIT-11 排在本任务之后 | 设计（PO 提议） | AUDIT-04 清单（#901）第六节；D1150；D1151；S60 规则 23、27；S61 规则 29–31（D1147） |
