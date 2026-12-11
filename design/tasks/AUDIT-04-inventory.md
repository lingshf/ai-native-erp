# AUDIT-04 清单：✦ 解读中“前提不存在”的论断

所核对 revision：main `294e22e`（FA-19-FIX #899 的合并提交，已含本任务书 #900 `dc98f5c`）。盘点 37 个计算器样例的 ✦ 范围；排除 28 个非计算器样例范围（A1 65 − A2 37，理由见[排除说明](#排除说明)）。FAMA-50 在该 revision 上尚未合并，其新增论断不在本清单内。

> 任务书：[AUDIT-04](AUDIT-04-premise-absent-claims.md)（D1150）；规则 29–31 见 [S62](S62.md)。本清单只交清单，不改 `packages/`、`scripts/` 与测试。

## 怎么读这份清单

- **三端**：
  - **出站**：发给 Copilot 的指令，由固定指令加上可选的 `claims` 钩子组成。
  - **演示**：✦ 演示回答，含教学模式的“会计原理”段。
  - **页面**：只记与前两端共用同一判定函数的页面条件句。
- **四种“前提不存在”状态**（规则 31）：未测试、从未产生、精确相等、不适用。每条论断逐一写“可能 / 不可能”及理由。
- **分类**：按任务书第 3 步的顺序取第一个成立的类，依次为 F（已修）→ P1 缺陷 → N（不可能）→ N（已区分）→ 教学含义检验（P2 隐患 / N（共享事实））。
- **复现与判据**：每节表格下列出。凡标为“可能”的状态，各写一条：所用输入及其处于该状态的证明（输入取值），以及“端”列每一端在该输入下的实际文本与真假。页面端需浏览器，写出同一判定取值对应的页面文案及 `path:line`，实际渲染转 QA。引文逐字取自临时脚本在 `294e22e` 上的实际输出，“…”表示截断；脚本内容、运行命令与原始输出见 PR 正文。
- **路径简写**：均相对仓库根，缩写如下：
  - `ai-interpret-scopes/` = `packages/core/src/application/ai-interpret-scopes/`
  - `contracts/`、`core/src/…` = `packages/core/src/contracts/`、`packages/core/src/…`
  - `infra/src/`、`demo-ai-*.ts` = `packages/infra/src/`
  - 只写 `:行号` 时，指同一行或同一节已出现的文件。

## 一、结论摘要

> **第 2 轮修订**：按评审 [6297523041](https://github.com/lingshf/ai-native-erp/pull/901#pullrequestreview-6297523041) 与独立 AC5 [6297523457](https://github.com/lingshf/ai-native-erp/pull/901#pullrequestreview-6297523457) 改正两点：（1）删去不符合 D1150 的“上下文带判定 / 模型可自行纠正”的 P2 豁免，按第三部分的 P1 口径复判全部 P2 行；（2）每个标为“可能”的状态都补上处于该状态的输入与各端实际文本（如 FA6-2 改用无未达账项而余额不等的输入，FA23-3 写明页面不适用）。第 1 轮 165 行，本轮新增 4 行（FA13-6、FA13-7、FA14-6、FA15-7），共 169 行。

| 分类 | 行数 | 含义 |
| --- | --- | --- |
| F（已修） | 4 | FA19-1、FA19-2、FA22-1、MA20-1：S61 已修三处与 FA-19 演示端。在 `294e22e` 上重新生成，确认现措辞在各状态下为真 |
| **P1 缺陷** | **48** | 某端在可能出现的前提不存在状态下说假话、无依据的话，或要求模型说明不存在的原因、因素、差额或对象而没有出路。共涉及 28 个范围 |
| P2 隐患 | 21 | 措辞在合并状态下都真，但至少一个状态的教材说明多出一个区分。共涉及 18 个范围 |
| N（不可能） | 2 | FA14-5、FA23-5：四种状态都被输入校验或判定条件排除 |
| N（已区分） | 64 | 判定已分开各状态，各端实际措辞都为真 |
| N（共享事实） | 30 | 各状态的正确说明与现措辞相同 |
| 合计 | 169 | 37 个范围，每个范围至少 1 行 |

**P1 一览**（详见各节；拆分见[第六部分](#六拆分建议s63)）：

| 行 | 端 | 前提不存在状态 → 实际说法 |
| --- | --- | --- |
| FA7-1 | 出站、演示 | 调整前余额为 0 或无应收时，应有余额与本期计提相等，仍说“不是同一个数 / different figures” |
| FA8-2 | 演示 | 三项发出成本相等或本月没有发出、不存在高低顺序时，仍说“这个顺序只由本组结果得出 / The order comes from this result” |
| FA9-1 | 演示 | 说按总额比较差额“只有 S / only S”：可变现净值为负时 S 反而大于逐项应有准备（5200.00 > 5000.00）；两者相等（如单项）时“只有”无依据 |
| FA10-2 | 出站、演示 | 本年亏损或两个比率都为 0、没有提取时，出站仍要求讲“`statutoryReserve` is drawn first, then …”，演示说“先提取法定盈余公积 0.00 元，再提取…” |
| FA10-4 | 演示 | 未宣告股利时，仍说“宣告现金股利 0.00 元后” |
| FA11-1 | 出站 | 递延所得税为 0 时，所得税费用等于应交所得税，仍要求“explain why the expense differs” |
| FA11-2 | 演示 | 收益只来自递延所得税负债转回时，仍说“可抵扣差异增加多于应纳税差异增加” |
| FA13-3 | 演示 | 子公司净利润与分配都为 0、抵销分录已被省略时，仍说“投资收益与子公司利润分配互相抵销” |
| FA13-5 | 出站 | 没有内部销售或未实现利润为 0 时，固定句仍要求讲“全额抵销的内部销售与存货中的 `unrealizedProfit`” |
| FA13-6 | 出站、演示 | 子公司净利润与股利都为 0、没有调整分录时，出站仍要求解释“why … first adjusted to the equity method”，演示说“底稿先调为权益法” |
| FA14-3 | 演示 | 只有一期或各期利息相等时，仍说“利息随之总体下降” |
| FA14-6 | 出站 | 明细只有 1 行时，仍要求讲“rows 1, 2 and the last” |
| FA15-2 | 演示 | 价款低于面值、只因加上交易费用才等于面值时，说“按面值购入”；价款等于面值时，说“溢价购入” |
| FA15-3 | 演示 | 票面利率 20 % 但票面利息舍入为 0.00 时，说“零息债券”和“实际利率 0.0000 % 等于票面利率” |
| FA15-7 | 出站 | `periods` 为 1、明细只有 1 行时，仍要求讲“rows 1, 2 and the last” |
| FA17-4 | 演示 | 没有股利时，说 FVOCI 权益的损益“只有股利 / dividends only” |
| FA18-3 | 演示 | 减值额恰为 0 时，说“本期只计提 0.00 元 / this period charges only 0.00”，把“既不计提也不转回”说成计提 |
| FA19-3 | 出站、演示 | 票面利率等于市场利率、利息调整从未产生时，说“差额 0.00 元摊销利息调整 / the difference amortises `interestAdjustment`” |
| FA20-1 | 出站、演示 | 双倍余额递减法、年限 ≤ 2 时第 1 年即转直线，仍说“前几年按期初账面净值 × 2 / 年限计提” |
| FA20-2 | 出站、演示 | 只有 1 年时，说“1 年中每年折旧相等 / All 1 years are equal” |
| FA20-3 | 出站、演示 | 已取到上限、剩余额为 0 时，先说“之后折旧为 0”，又说“剩余至多两年平均摊销期初账面净值减净残值” |
| FA23-1 | 出站、演示 | 加入某项后每股收益恰好不变，说“有反稀释性 / antidilutive”（IAS 33 要求每股收益增加） |
| FA24-2 | 出站 | 仅披露或无需处理的档次，固定句说 E 等“are 0 and not applicable”，但 `bestEstimate` 为 105000.00，同一指令也给出该数 |
| FA24-6 | 出站（钩子）、演示 | 区间上下限相等时，仍说“区间内各点可能性相同” |
| MA1-1 | 出站 | 恰好保本或亏损时四个敏感系数全为 null，v = 0 时价格与销量系数并列，仍要求说“which factor … moves profit most” |
| MA1-2 | 出站 | 恰好保本或亏损、经营杠杆为 null 时，仍要求“Explain … operating leverage” |
| MA2-1 | 出站、演示、页面 | 实际价格等于标准价格，舍入残差 −0.01，`varianceVerdict` 判为“有利” |
| MA2-2 | 出站 | 差异持平（实际 = 标准）时，仍要求说明“its likely causes” |
| MA5-1 | 出站、演示、页面 | 变动制造费用实际额恰等于 AH × SR，舍入残差 −0.01，仍判“有利” |
| MA7-2 | 出站 | 各产品持平或没有人工工时、不存在差额时，仍要求“Explain which activities drive the gap” |
| MA8-1 | 演示 | 无月初在产品时，仍说加权平均法“把月初在产品的成本也摊进了完工产品”，并称两者“口径不同” |
| MA8-2 | 演示 | 无月初在产品或单位成本相等时，仍说两种方法“分法不同” |
| MA8-3 | 演示（原理段） | 同一回答中两种单位成本相等，仍说“所以两种方法的单位成本不同” |
| MA9-3 | 演示 | 正常售价等于单位变动成本时，说“机会成本 0.00 元，是决定的关键” |
| MA10-2 | 出站、演示 | 分摊固定成本为 0 时，仍说完全单位成本“包含它，不能直接与外购单价比较” |
| MA11-2 | 演示 | 营业利润 ≥ 0 时，保留分支仍以“账面亏损不等于应停产”为理由 |
| MA11-3 | 演示 | 分摊的共同固定成本为 0 时，仍说“本例分摊的共同固定成本 0.00 元停产后仍发生，转由其余产品承担” |
| MA11-4 | 出站 | 分摊的共同固定成本为 0 时，仍说它“is still incurred … and moves to the other products”，并据此说负营业利润不等于应停产 |
| MA12-1 | 出站、演示 | 全部需求都能满足、资源并不受约束时，出站仍称“the constrained resource”，演示说按单位资源边际贡献排序决定产量 |
| MA13-2 | 演示、页面 | 项目剩余收益恰为 0、公司对是否接受无差别时，演示仍说“这就是目标不一致”，页面该段标题仍断言目标不一致（方向句已有出口） |
| MA14-5 | 出站、演示 | 没有闲置产能（整体收益为 0）或无议价区间时，仍说转移价“divides the company's gain / 在两个部门之间分配利润” |
| MA15-2 | 出站 | 多分配或少分配差额为 0.00 时，仍说“the whole difference closes to cost of goods sold” |
| MA15-3 | 出站 | 订单全部售出、在产品与产成品都为 0.00 时，仍要求说它们“stay on the balance sheet” |
| MA16-1 | 出站 | 两法利润相等时，仍要求“State which profit is higher”（演示与页面有相等专句，为真） |
| MA16-2 | 出站 | 本期产品全未售出时，固定制造费用全部留在期末存货，仍要求说“partly deferred” |
| MA18-4 | 出站、演示 | 联合成本为 0.00 时，仍说联合成本“已经发生 / was incurred” |
| MA19-2 | 出站（钩子与固定句）、演示 | 利率为 0 时，钩子说“Repays principal with its interest”，固定句说“principal and interest are repaid”，演示说“付息 0.00 元” |
| MA19-5 | 出站（钩子）、演示 | 利率为 0 而本金未还时，仍说“应计利息尚未支付 / accrued interest is not yet paid”，原理段称“应计利息是负债” |

## 排除说明

- **28 个非计算器样例范围**（A1 65 − A2 37）：statements、scenario、insight、budget、segment、ageing、reconciliation、tradeItem、close、taxStatement、fxRevaluation、journalEntry、inventoryItem、tradeOrder、tradeQuote、tradeInvoiceList、tradeOrderList、tradeQuoteList、tradeInvoice、costingPosting、costingRun、tradeSettlement、tradeAction、ledgerAccount、businessEvent、fxRate、chartAccount、dimensionConfig。它们不挂在计算器样例上，不属于本任务书范围。
- 其中 costingPosting、costingRun 两个虽汇集在 `calculatorBaseInstructions` 中（A3 的 31 行），但只用于 /costing-postings 页面（`packages/web/src/costing-posting/posting-form.tsx:108`、`run-detail.tsx:59`），不在任何样例路由上。所以 A3 的 31 行里只有 29 行是样例范围。
- 另 8 个样例范围不在 A3 中，其固定指令在 `packages/core/src/application/ai-interpret-instructions.ts`，照常盘点：cvp、variance、flexibleBudget、capitalBudget、activityCosting、bankReconciliation、processCosting、badDebtAllowance。
- 7 个账簿样例（FA-1 … FA-5、MA-3、MA-4）不是计算器，不在 A2 的 37 个之内，不列入对照表。

## 二、范围对照（第 1 步，37 行）

| 样例 | 名称 | 路由 | ✦ kind | 出站指令位置 | claims 钩子 | 判定函数位置 | 演示文件 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FA-6 | 银行存款余额调节表 | /bank-reconciliation | `bankReconciliation` | `packages/core/src/application/ai-interpret-instructions.ts:164–172` | 无 | 结果字段 `verdict`（`packages/core/src/contracts/bank-reconciliation.ts:199`） | `packages/infra/src/demo-ai-bank-reconciliation.ts` |
| FA-7 | 坏账准备 | /bad-debt-allowance | `badDebtAllowance` | `packages/core/src/application/ai-interpret-instructions.ts:184–194` | 无 | 结果字段 `adjustment.direction`、`allowanceRatio`（`packages/core/src/contracts/bad-debt-allowance-shown.ts:101–103,124`） | `packages/infra/src/demo-ai-bad-debt-allowance.ts` |
| FA-8 | 存货发出计价 | /inventory-costing | `inventoryCosting` | `packages/core/src/application/ai-interpret-scopes/inventory-costing.ts:68–78` | 有（`:103`，文本 `:84–89`） | `inventoryCostingClaims`（`packages/core/src/contracts/inventory-costing.ts:215–235`） | `packages/infra/src/demo-ai-inventory-costing.ts` |
| FA-9 | 存货跌价准备 | /inventory-write-down | `inventoryWriteDown` | `packages/core/src/application/ai-interpret-scopes/inventory-write-down.ts:64–74` | 无 | `inventoryWriteDownClaims`（`packages/core/src/contracts/inventory-write-down.ts:154–163`） | `packages/infra/src/demo-ai-inventory-write-down.ts` |
| FA-10 | 利润分配 | /profit-appropriation | `profitAppropriation` | `packages/core/src/application/ai-interpret-scopes/profit-appropriation.ts:68–78` | 有（`:98`，文本 `:81–89`） | `profitAppropriationClaims`（`packages/core/src/contracts/profit-appropriation.ts:143`）；标志 `statutoryCapped`/`discretionaryLimited`（`profit-appropriation-figures.ts:42,48,93,95`） | `packages/infra/src/demo-ai-profit-appropriation.ts` |
| FA-11 | 所得税费用与递延所得税 | /deferred-tax | `deferredTax` | `packages/core/src/application/ai-interpret-scopes/deferred-tax.ts:67–79` | 无 | 结果字段 `deferredEffect`（`packages/core/src/contracts/deferred-tax-figures.ts:167`） | `packages/infra/src/demo-ai-deferred-tax.ts` |
| FA-12 | 长期股权投资权益法 | /equity-method | `equityMethod` | `ai-interpret-scopes/equity-method.ts:65–77` | 有（`:94–97`，`equityMethodClaimsInstruction` `:80–85`） | `contracts/equity-method.ts:136–140`；页面 `equity-method-result.tsx:58`（另按 `goodwillEffect` 分支 `:37`） | `infra/src/demo-ai-equity-method.ts` |
| FA-13 | 合并报表抵销 | /consolidation-elimination | `consolidationElimination` | `ai-interpret-scopes/consolidation-elimination.ts:64–77` | 无 | 无（判断在演示文件内） | `infra/src/demo-ai-consolidation-elimination.ts` |
| FA-14 | 租赁负债 | /lease-liability | `leaseLiability` | `ai-interpret-scopes/lease-liability.ts:57–68` | 无 | 无（判断在演示文件内） | `infra/src/demo-ai-lease-liability.ts` |
| FA-15 | 债权投资（摊余成本） | /debt-investment | `debtInvestment` | `ai-interpret-scopes/debt-investment.ts:58–72` | 无 | 无（判断在演示文件内） | `infra/src/demo-ai-debt-investment.ts` |
| FA-16 | 其他债权投资 | /fvoci-debt | `fvociDebt` | `ai-interpret-scopes/fvoci-debt.ts:59–73` | 无 | 无（判断在演示文件内） | `infra/src/demo-ai-fvoci-debt.ts` |
| FA-17 | 交易性金融资产与其他权益工具投资 | /fair-value-investment | `fairValueInvestment` | `ai-interpret-scopes/fair-value-investment.ts:60–73` | 无 | 无（判断在演示文件内） | `infra/src/demo-ai-fair-value-investment.ts` |
| FA-18 | 预期信用损失（三阶段） | /expected-credit-loss | `expectedCreditLoss` | `ai-interpret-scopes/expected-credit-loss.ts:60–74` | 无 | 无（`effective-interest.ts:67,78` 拒绝原因） | `infra/src/demo-ai-expected-credit-loss.ts` |
| FA-19 | 可转换公司债券 | /bond-payable | `bondPayable` | `ai-interpret-scopes/bond-payable.ts:63–81` | 有（`:125`） | `contracts/bond-payable.ts:153–165` | `infra/src/demo-ai-bond-payable.ts` |
| FA-20 | 固定资产折旧 | /fixed-asset-depreciation | `fixedAssetDepreciation` | `ai-interpret-scopes/fixed-asset-depreciation.ts:63–86` | 无 | 无（`fixed-asset-depreciation-calc.ts:81–103`） | `infra/src/demo-ai-fixed-asset-depreciation.ts` |
| FA-21 | 收入确认（五步法） | /revenue-recognition | `revenueRecognition` | `ai-interpret-scopes/revenue-recognition.ts:67–84` | 有（`:105–107`） | `contracts/revenue-recognition.ts:136–141` | `infra/src/demo-ai-revenue-recognition.ts` |
| FA-22 | 研发支出与无形资产 | /intangible-assets | `intangibleAsset` | `ai-interpret-scopes/intangible-asset.ts:66–85` | 有（`:109–111`） | `contracts/intangible-asset.ts:148–156` | `infra/src/demo-ai-intangible-asset.ts` |
| FA-23 | 每股收益 | /earnings-per-share | `earningsPerShare` | `ai-interpret-scopes/earnings-per-share.ts:71–82` | 有（`:124–126`） | `contracts/earnings-per-share.ts:246–268` | `infra/src/demo-ai-earnings-per-share.ts` |
| FA-24 | 预计负债 | /provisions | `provisions` | `ai-interpret-scopes/provisions.ts:61–75` | 有（`:88–90`） | `contracts/provisions-claims.ts:37–58` | `infra/src/demo-ai-provisions.ts` |
| MA-1 | 本量利分析 | /management/cvp | `cvp` | `ai-interpret-instructions.ts:47–54` | 无 | `application/management-accounting/cvp.ts:97`、`:105`、`:128`、`:132` | `infra/src/demo-ai-cvp.ts` |
| MA-2 | 标准成本差异 | /management/variance | `variance` | `ai-interpret-instructions.ts:76–83` | 无 | `domain/standard-cost.ts:168`（`varianceVerdict`） | `infra/src/demo-ai-variance.ts` |
| MA-5 | 弹性预算与制造费用差异 | /management/flexible-budget | `flexibleBudget` | `ai-interpret-instructions.ts:133–143` | 无 | `contracts/flexible-budget-calc.ts:88` | `infra/src/demo-ai-flexible-budget.ts` |
| MA-6 | 资本预算 | /management/capital-budgeting | `capitalBudget` | `ai-interpret-instructions.ts:144–153` | 无 | `contracts/capital-budgeting-calc.ts:57`；`capital-budgeting-irr.ts:89`、`:92` | `infra/src/demo-ai-capital-budget.ts` |
| MA-7 | 作业成本法 | /management/activity-costing | `activityCosting` | `ai-interpret-instructions.ts:154–163` | 无 | `contracts/activity-costing-calc.ts:89`、`:99` | `infra/src/demo-ai-activity-costing.ts` |
| MA-8 | 分步法（约当产量） | /management/process-costing | `processCosting` | `ai-interpret-instructions.ts:173–183` | 无 | `contracts/process-costing-calc.ts:110`、`:119`；`process-costing-shown.ts:70` | `infra/src/demo-ai-process-costing.ts` |
| MA-9 | 特殊订单 | /management/special-order | `specialOrder` | `core/src/application/ai-interpret-scopes/special-order.ts:59–67`（拼接于 `calculator-instructions.ts:41`） | 有（`special-order.ts:83–86` → `specialOrderClaimsInstruction` `:70–74`） | `specialOrderClaims` `core/src/contracts/special-order.ts:137`；`decisionOf` `core/src/contracts/special-order-shown.ts:95` | `infra/src/demo-ai-special-order.ts`（`demo-ai-interpret.ts:111` 分派） |
| MA-10 | 自制或外购 | /management/make-or-buy | `makeOrBuy` | `make-or-buy.ts:54–63`（`calculator-instructions.ts:43`） | 无 | `decisionOf` `core/src/contracts/make-or-buy-shown.ts:93`；演示自带 `savingFromOpportunity` `demo-ai-make-or-buy.ts:11–13` | `infra/src/demo-ai-make-or-buy.ts`（`:113`） |
| MA-11 | 停产与否 | /management/keep-or-drop | `keepOrDrop` | `keep-or-drop.ts:54–63`（`:45`） | 无 | `decisionOf` `core/src/contracts/keep-or-drop.ts:134` | `infra/src/demo-ai-keep-or-drop.ts`（`:122`） |
| MA-12 | 产品组合 | /management/product-mix | `productMix` | `product-mix.ts:64–75`（`:46`） | 无 | `productMixClaims` `core/src/contracts/product-mix.ts:169`；`negativeMargin` `core/src/contracts/product-mix-plan.ts:143` | `infra/src/demo-ai-product-mix.ts`（`:123`） |
| MA-13 | 投资中心 | /management/investment-center | `investmentCenter` | `investment-center.ts:63–74`（`:48`） | 无 | `decide` `core/src/contracts/investment-center-figures.ts:99` | `infra/src/demo-ai-investment-center.ts`（`:125`） |
| MA-14 | 转移定价 | /management/transfer-pricing | `transferPricing` | `transfer-pricing.ts:54–66`（`:49`） | 无 | `transferPricingClaims` `core/src/contracts/transfer-pricing.ts:161`（`toneOf` `:150`）；`exists` `core/src/contracts/transfer-pricing-figures.ts:99` | `infra/src/demo-ai-transfer-pricing.ts`（`:126`） |
| MA-15 | 分批法 | /management/job-costing | `jobCosting` | `ai-interpret-scopes/job-costing.ts:55–66`；汇入 `calculator-instructions.ts:51` | 无（`job-costing.ts:69–74`；`registry.ts:227`） | `contracts/job-costing-calc.ts:107–110` | `infra/src/demo-ai-job-costing.ts`（`demo-ai-interpret.ts:129`） |
| MA-16 | 变动成本法与完全成本法 | /management/variable-costing | `variableCosting` | `variable-costing.ts:58–73`；`calculator-instructions.ts:63` | 无（`:76–82`；`registry.ts:241`） | `contracts/variable-costing-figures.ts:53–56` | `demo-ai-variable-costing.ts`（`demo-ai-interpret.ts:143`） |
| MA-17 | 辅助生产费用分配 | /management/support-allocation | `supportAllocation` | `support-allocation.ts:63–82`；`calculator-instructions.ts:65` | 无（`:85–91`；`registry.ts:243`） | `contracts/support-allocation-calc.ts:124–152` | `demo-ai-support-allocation.ts`（`demo-ai-interpret.ts:145`） |
| MA-18 | 联产品成本分配与加工决策 | /management/joint-products | `jointProducts` | `joint-products.ts:72–90`；`calculator-instructions.ts:67` | 无（`:93–99`；`registry.ts:245`） | `contracts/joint-products-calc.ts:110–137`（`choiceOf` `:81–82`） | `demo-ai-joint-products.ts`（`demo-ai-interpret.ts:147`） |
| MA-19 | 现金预算 | /management/cash-budget | `cashBudget` | `cash-budget.ts:69–84`；`calculator-instructions.ts:69` | 有 `cash-budget.ts:89–103`，`:112–115`（`registry.ts:247`） | `contracts/cash-budget.ts:199–212` | `demo-ai-cash-budget.ts`（`demo-ai-interpret.ts:149`） |
| MA-20 | 经济订货量与再订货点 | /management/economic-order-quantity | `economicOrderQuantity` | `economic-order-quantity.ts:59–76`；`calculator-instructions.ts:71` | 有 `economic-order-quantity.ts:79–97`，`:106–112`（`registry.ts:249`） | `contracts/economic-order-quantity-claims.ts:30–43` | `demo-ai-economic-order-quantity.ts`（`demo-ai-interpret.ts:151`） |

## 三、分类口径（跨范围统一）

- **P1 与 P2 的分界**：
  - 某端陈述一个关系、事件或对象（如“不同”“只有”“已经发生”“摊销利息调整”“有利”），而它在该输入下不成立或不存在，记 **P1**。出站固定句也按此处理：即使是以祈使句要求模型陈述（如 FA11-1 “explain why the expense differs”、FA13-5 “the intra-group sale eliminated in full”），只要指令没有给出“相等 / 不存在”的出路，同样记 P1。
  - 出站指令要求模型说明、解释或指出某个原因、因素、驱动项或差额（如“哪个因素影响最大”“解释原因”“哪些作业造成差额”），而它在某个可能状态下不存在、指令又没有为该状态给出出路，同样记 **P1**。即使上下文带有判定值，或模型可能自行纠正，也不豁免（评审 #901 第 1 轮；MA1-1、MA1-2、MA2-2、MA7-2 据此由 P2 改为 P1）。
  - 只问“是否”的指令（如 MA6-1 “Say whether the project earns more than …”），在每个状态下都有为真的回答，本身不记 P1，按教学含义检验在 P2 与 N 之间判定。
  - **0.00 金额的边界**：
    - 只引用 0.00 金额及其一般处理（“X 0.00 元冲减 / 计入 Y”），或只要求模型引用数字，按算术不算错，但范围自己的分录表在金额为 0 时省略该分录，记 **P2**（FA12-3、FA13-2、FA13-7、FA17-1）。
    - 以“本例 / 本期”断言某事件或对象发生、存在，或把它说成来源、关系，记 **P1**（FA10-4“宣告现金股利 0.00 元后”、MA11-3“本例…仍发生，转由其余产品承担”、FA17-4“只有股利”）。
    - 给 0 贴上方向（FA18-3 把 0 说成“计提”），或同一回答前后自相矛盾（FA19-3、FA20-3），记 **P1**。
- **判定的舍入**：判定对舍入后的金额取值，把精确相等判为有利或不利，记 P1（MA2-1、MA5-1）。页面共用同一判定，所以页面端也计入。
- **非论断**：只引用数字、不陈述关系的句子，以及不依赖本次数据的一般原理句（如“净现值大于 0 说明…”），不计为论断。

## 四、逐范围论断清单（第 2、3 步）

### 财务会计

#### FA-6 银行存款余额调节表 · `bankReconciliation`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:164–172`；claims 钩子：无
- 判定：结果字段 `verdict`（`packages/core/src/contracts/bank-reconciliation.ts:199`，`difference === 0n ? "balanced" : "unbalanced"`）；四张未达账项表允许为空（`bank-reconciliation.ts:116–129`，注释 `:118`）
- 演示：`packages/infra/src/demo-ai-bank-reconciliation.ts`（`:10–15` 结论句，`:31` 会计原理）
- 页面：`packages/web/src/bank/bank-reconciliation-statement.tsx:70–73,84–85` 读同一 `verdict`；文案 `packages/web/src/bank/bank-reconciliation-labels.ts:63–65`（en “Balanced” / “Still differs by {difference}: check for recording errors or a missed reconciling item”）、`:122–123`（zh “已平衡” / “仍有差额 {difference}，请检查记账错误或遗漏的未达账项”）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA6-1 | “调节后都是 X 元，已平衡”＋原理“未达账项是一方已入账、另一方尚未入账的款项；把两边各自没记的账补上后，调节后余额应相等” / “Both sides adjust to X: balanced” | 演示、页面 | `verdict` balanced/unbalanced | 不可能（两边余额为必填，模式校验） | 可能（四张未达账项表全空） | 即 balanced 本身 | 可能（无未达账项时调节无对象） | P2 |
| FA6-2 | “仍有差额 D，未平衡：请检查记账错误或遗漏的未达账项” / 出站 “suggest a recording error or a missed reconciling item” | 出站、演示、页面 | `verdict` unbalanced | 不可能 | 可能（无未达账项而余额不等） | 不可能（不等才进入此分支） | 不可能 | N（共享事实） |

**复现与判据**：
- FA6-1
  - 状态 从未产生／不适用（无未达账项，余额相等）· 输入 `noItemsBalanced`（自拟 JSON：`{"bookBalance":"50000.00","bankBalance":"50000.00",四表 []}`）— 状态证明：结果 `book.add/less` 与 `bank.add/less` 均 0.00，`verdict` balanced，`difference` 0.00 · 出站实际：“Say whether the statement is `balanced`; when unbalanced quote `difference` (bank side less book side) and suggest a recording error or a missed reconciling item.”（固定文本，与输入无关；钩子输出 (none)）· 演示中：“企业日记账与银行对账单调节后都是 50000.00 元，已平衡。未达账项是一方已入账、另一方尚未入账的款项；把两边各自没记的账补上后，调节后余额应相等……” · 演示英：“Both sides adjust to 50000.00 yuan: the statement is balanced. Reconciling items are recorded by one side but not yet by the other…” · 页面：显示 “已平衡” / “Balanced”（`bank-reconciliation-statement.tsx:84`，`bank-reconciliation-labels.ts:122` / `:63`），页面实际渲染转 QA（输入 `noItemsBalanced`）· 真（平衡为真；原理段是一般定义，不断言本期存在未达账项）
  - 判据：有未达账项时应讲“补记后相等”，无未达账项时应讲“本期没有未达账项，两边余额本就一致，无需调节”；两种情形句子相同，但没有一句陈述本期存在未达账项 → P2（维持）。
- FA6-2
  - 状态 从未产生（无未达账项而余额不等）· 输入 `noItemsUnequal`（自拟 JSON：`{"bookBalance":"50000.00","bankBalance":"49950.00",四表 []}`）— 状态证明：四表全空，`book.adjusted` 50000.00、`bank.adjusted` 49950.00，`verdict` unbalanced，`difference` -50.00 · 出站实际：“Say whether the statement is `balanced`; when unbalanced quote `difference` (bank side less book side) and suggest a recording error or a missed reconciling item.”（固定文本，与输入无关；钩子输出 (none)）· 演示中：“调节后企业一侧 50000.00 元、银行一侧 49950.00 元，仍有差额 -50.00 元，未平衡：请检查记账错误或遗漏的未达账项。” · 演示英：“The book side adjusts to 50000.00 yuan and the bank side to 49950.00; still differs by -50.00, so it is unbalanced: check for recording errors or a missed reconciling item.” · 页面：“仍有差额 -50.00，请检查记账错误或遗漏的未达账项” / “Still differs by -50.00: check for recording errors or a missed reconciling item”（`bank-reconciliation-statement.tsx:85`，`bank-reconciliation-labels.ts:123` / `:65`），页面实际渲染转 QA（输入 `noItemsUnequal`）· 真
  - 判据：未列任何未达账项时，余额不等的可能原因正是记账错误或**漏列**的未达账项，两项建议在此状态下都是存在的可能原因，不是不存在的对象；样例 `fa6Unbalanced`（`fa6-bank-reconciliation.ts:81`，第 1 轮）与本状态教学相同 → N（共享事实）。

---

#### FA-7 坏账准备 · `badDebtAllowance`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:184–194`；claims 钩子：无
- 判定：结果字段 `adjustment.direction` provision/reversal/none（`packages/core/src/contracts/bad-debt-allowance-shown.ts:101–103`）；`allowanceRatio` value/notApplicable noReceivables（`:124`）
- 演示：`packages/infra/src/demo-ai-bad-debt-allowance.ts`（`:12–19` 调整句，`:27–28` 首句，`:40` 账龄句）
- 页面：`packages/web/src/receivables/bad-debt-allowance-result.tsx:94` 方向与金额（`:57,64–65` 读 `direction`）、`:97–100` “应有余额 − 调整前余额”、`:108–110` 比率/noReceivables；文案 `bad-debt-allowance-labels.ts:44–46`（Provision/Reversal/No adjustment needed）、`:47`、`:56`（“No receivables; not applicable”）、`:103–105`（计提/转回/无需调整）、`:106`、`:115`（“应收余额为 0，不适用”）。页面没有“不是同一个数”句，也没有账龄趋势句

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA7-1 | “应有余额 X 元，与本期计提不是同一个数” / “that is not this period's charge”；出站 “the required balance and the adjustment are different figures” | 出站、演示 | 无判定；无条件输出 | 不可能（期初余额必填） | 可能（调整前余额 0：首次计提，计提额＝应有余额） | 可能（0 = 0，无应收） | — | **P1** |
| FA7-2 | “应有余额与调整前余额相等，本期无需调整” / “nothing is adjusted” | 演示、页面 | `direction` none | 不可能 | 可能（无应收，0 = 0） | 即 none 本身 | — | P2 |
| FA7-3 | “调整前余额 E 元，本期计提 A 元” / 转回句；出站 “a negative `existingAllowance` is a debit balance, so more is provided” | 出站、演示、页面 | `direction` provision/reversal | 不可能 | 可能（调整前 0） | 不可能（相等走 none） | — | N（共享事实） |
| FA7-4 | 演示 “账龄越长，估计损失率通常越高”；出站 “Rates that do not rise with age are valid but worth pointing out” | 出站、演示 | 无判定 | 不可能 | — | 可能（各档比率相等） | 可能（只有一个账龄档） | P2 |
| FA7-5 | 出站 “when `allowanceRatio.status` is notApplicable there are no receivables: give no ratio” | 出站、页面 | `allowanceRatio` notApplicable noReceivables | 不可能 | 即 notApplicable | — | — | N（已区分） |

**复现与判据**：
- FA7-1
  - 状态 从未产生（调整前余额 0）· 输入 `existingZero`（样例账龄档，`existingAllowance` 改 0.00）— 状态证明：`requiredAllowance` 10205.78，`existingAllowance` 0.00，`adjustment` provision 10205.78 · 出站实际：“…this period's `adjustment`: the required balance and the adjustment are different figures.”（固定文本，与输入无关；钩子输出 (none)）· 演示中：“坏账准备应有余额 10205.78 元，与本期计提不是同一个数：调整前余额 0.00 元，本期计提 10205.78 元。” · 演示英：“The allowance should stand at 10205.78; that is not this period's charge. With 0.00 before adjustment, 10205.78 is provided this period.” · 页面：不适用（页面无此句；显示 “计提 10205.78”“应有余额 10205.78 − 调整前余额 0.00”，为真）· **假**：两个数同为 10205.78
  - 状态 精确相等（应有余额 = 调整额 = 0）· 输入 `fa7Contrasts.noReceivables`（`fa7-bad-debt-allowance.ts:102`）— 状态证明：`requiredAllowance` 0.00，`existingAllowance` 0.00，`adjustment` none 0.00 · 出站实际：同上固定句（固定文本，与输入无关；钩子输出 (none)）· 演示中：“坏账准备应有余额 0.00 元，与本期计提不是同一个数：应有余额与调整前余额相等，本期无需调整。” · 演示英：“The allowance should stand at 0.00; that is not this period's charge. The required balance equals the balance before adjustment, so nothing is adjusted.” · 页面：不适用（同上）· **假**：两个数同为 0.00
  - 判据：出站指示模型陈述“两个数不同”，演示直接陈述，在这两个状态下所述区别不存在，且无出口 → P1（维持）。
- FA7-2
  - 状态 从未产生／精确相等（无应收，0 = 0）· 输入 `fa7Contrasts.noReceivables`（`:102`）— 状态证明：同上，`allowanceRatio` notApplicable noReceivables · 出站实际：固定指令无“无需调整”专句（固定文本，与输入无关；钩子输出 (none)）· 演示中：“应有余额与调整前余额相等，本期无需调整。应收款项账面价值 0.00 元。” · 演示英：“The required balance equals the balance before adjustment, so nothing is adjusted. Net receivables are 0.00.” · 页面：“无需调整 0.00”“应有余额 0.00 − 调整前余额 0.00”（`bad-debt-allowance-result.tsx:94,97–100`，`bad-debt-allowance-labels.ts:105,106` / `:46,47`），页面实际渲染转 QA（输入 `fa7Contrasts.noReceivables`）· 真
  - 判据：有应收而准备已足（`fa7Contrasts.none`，`:101`）与无应收两种情形同句；句子所述相等关系在两种情形下都存在，只是教学重点不同 → P2（维持）。
- FA7-3
  - 状态 从未产生（调整前 0）· 输入 `existingZero` — 状态证明：`existingAllowance` 0.00，`direction` provision · 出站实际：“a negative `existingAllowance` is a debit balance, so more is provided.”（固定文本，与输入无关；条件句，本状态不触发；钩子输出 (none)）· 演示中：“调整前余额 0.00 元，本期计提 10205.78 元。” · 演示英：“With 0.00 before adjustment, 10205.78 is provided this period.” · 页面：“计提 10205.78”“应有余额 10205.78 − 调整前余额 0.00”（`bad-debt-allowance-result.tsx:94,97–100`，`bad-debt-allowance-labels.ts:103,106` / `:44,47`），页面实际渲染转 QA（输入 `existingZero`）· 真
  - 判据：`direction` 不区分“调整前为 0”，计提句在首次计提与补提两种情形下意义相同且都为真（与该句冲突的“不是同一个数”属 FA7-1）→ N（已区分）改为 N（共享事实）。
- FA7-4
  - 状态 不适用（只有一个账龄档）· 输入 `singleBucket`（自拟：`[{"label":"全部应收账款","balance":"100000.00","rate":"5.00"}]`，调整前 3000.00）— 状态证明：结果 `buckets` 仅 1 项，`requiredAllowance` 5000.00 · 出站实际：“Rates that do not rise with age are valid but worth pointing out.”（固定文本，与输入无关；钩子输出 (none)）· 演示中：“应收款项账面价值 95000.00 元。账龄越长，估计损失率通常越高。” · 演示英：“Net receivables are 95000.00. Older receivables usually carry a higher expected loss rate.” · 页面：不适用（页面无账龄趋势句）· 真（一般陈述，非对本组数据的断言）
  - 状态 精确相等（各档比率相等）· 输入 `equalRates`（自拟：1年以内 60000.00 @5%、1至2年 40000.00 @5%，调整前 3000.00）— 状态证明：两档 `rate` 均 5.00，`requiredAllowance` 5000.00 · 出站实际：同上固定句（固定文本，与输入无关；钩子输出 (none)）· 演示中：“……本期计提 2000.00 元。应收款项账面价值 95000.00 元。账龄越长，估计损失率通常越高。” · 演示英：“…Older receivables usually carry a higher expected loss rate.” · 页面：不适用 · 真（“通常”）
  - 判据：演示句是带“通常”的一般规律，不陈述本组比率随账龄上升；出站句是条件指示（不随账龄上升时才指出），单档时无可指出 → 不构成陈述不存在的关系，P2（维持）。
- FA7-5
  - 状态 从未产生（无应收）· 输入 `fa7Contrasts.noReceivables` — 状态证明：`allowanceRatio` notApplicable noReceivables · 出站实际：“when `allowanceRatio.status` is notApplicable there are no receivables: give no ratio.”（固定文本，与输入无关；钩子输出 (none)）· 演示中：“应收款项账面价值 0.00 元。”（不给比率）· 演示英：“Net receivables are 0.00.” · 页面：“应收余额为 0，不适用” / “No receivables; not applicable”（`bad-debt-allowance-result.tsx:108–110`，`bad-debt-allowance-labels.ts:115` / `:56`），页面实际渲染转 QA（输入 `fa7Contrasts.noReceivables`）· 真
  - 判据：由 `allowanceRatio.status` 区分 → N（已区分）（维持）。

---

#### FA-8 存货发出计价 · `inventoryCosting`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/inventory-costing.ts:68–78`；claims 钩子：有（`:103`，`inventoryCostingClaimsInstruction` `:84–89`）
- 判定：`inventoryCostingClaims`（`packages/core/src/contracts/inventory-costing.ts:215–235`，`pageRanks` 全等时为空，`fifoPosition` uniqueLowest/uniqueHighest/neither）
- 演示：`packages/infra/src/demo-ai-inventory-costing.ts`（`:37–38` 顺序说明 caveat，`:48–49` neither 句）
- 页面：`packages/web/src/inventory/inventory-costing-result.tsx:17,48` 读 `pageRanks`；文案 `inventory-costing-labels.ts:57–58`（lowest/highest）、`:130–131`（最低/最高）。页面不用 `fifoPosition`，也没有顺序说明句

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA8-1 | claims “The three costs of goods sold are equal; call none of them the lowest or the highest.” | 出站、页面 | `pageRanks` 全相等 | 不可能 | 可能（本月无发出，三者都是 0.00） | 即该分支 | — | P2 |
| FA8-2 | “本组结果中先进先出的发出成本既不是唯一最低也不是唯一最高。这个顺序只由本组结果得出……” / “…neither the only lowest nor the only highest… The order comes from this result, not a price trend” | 演示 | `fifoPosition` neither | 不可能 | 可能（无发出） | 可能（三者相等） | — | **P1** |
| FA8-3 | claims “The lowest … is X; the highest is Y”（含并列） | 出站、页面 | `pageRanks` | 不可能 | 不可能（有发出才会不等） | 可能（两法并列） | — | N（已区分） |

**复现与判据**：
- FA8-1
  - 状态 从未产生（无发出）· 输入 `noIssue`（自拟：期初 200 @50，购入 300 @52，无发出）— 状态证明：`costOfGoodsSold` fifo/weightedAverage/movingAverage 均 0.00 · 出站实际：“Call a method's cost of goods sold the lowest or the highest only as listed at the end of this instruction.”（固定文本，与输入无关）＋钩子输出：“Claims allowed for this result: The three costs of goods sold are equal; call none of them the lowest or the highest.” · 演示中：“可供发出成本 25600.00 元；发出成本：先进先出 0.00 元，月末一次加权平均 0.00 元，移动加权平均 0.00 元。” · 演示英：“Cost available 25600.00; cost of goods sold: first in, first out 0.00, monthly weighted average 0.00, moving average 0.00.” · 页面：三法均无最低/最高标记（`inventory-costing-result.tsx:48`，`pageRanks` 为空），页面实际渲染转 QA（输入 `noIssue`）· 真
  - 判据：claims 句所述“相等”存在，并明确给出出口（不称任何一法最低/最高）；无发出与单价不变（`constantPrice`）的教学重点不同 → P2（维持）。
- FA8-2
  - 状态 从未产生（无发出）· 输入 `noIssue` — 状态证明：三者均 0.00，`fifoPosition` neither · 出站实际：同上固定句（固定文本，与输入无关）＋钩子输出：“…The three costs of goods sold are equal; call none of them the lowest or the highest.” · 演示中：“本组结果中先进先出的发出成本既不是唯一最低也不是唯一最高。这个顺序只由本组结果得出，不能据此判断采购单价在涨还是在跌：它还取决于期初存货的单价和每次发出的时点。” · 演示英：“Here first in, first out is neither the only lowest nor the only highest cost of goods sold. The order comes from this result, not a price trend: opening unit cost and issue timing also matter.” · 页面：不适用（页面不用 `fifoPosition`）· **假**：三者相等，没有“顺序”；本月无发出，也没有“每次发出的时点”
  - 状态 精确相等（单价不变）· 输入 `constantPrice`（自拟）— 状态证明：三者均 20000.00，`fifoPosition` neither · 出站实际：同上（固定文本，与输入无关；钩子输出同上）· 演示中：“本组结果中先进先出的发出成本既不是唯一最低也不是唯一最高。这个顺序只由本组结果得出，不能据此判断采购单价在涨还是在跌……” · 演示英：“Here first in, first out is neither the only lowest nor the only highest cost of goods sold. The order comes from this result, not a price trend…” · 页面：不适用 · **假**：三者相等，所称“这个顺序”不存在
  - 判据：caveat（`demo-ai-inventory-costing.ts:37–38`）无条件拼接在 neither 句后，陈述一个本状态下不存在的排序，无出口；第 1 轮以“同句覆盖多种情形”归 P2，按 P1 口径（第三部分）改为 P1。
- FA8-3
  - 状态 精确相等（两法并列最高）· 输入 `tieHighest`（自拟：期初 200 @50，3 月购入 300 @52，3/28 发出 400）— 状态证明：fifo 20400.00，weightedAverage 20480.00 = movingAverage 20480.00 · 出站实际：同上固定句（固定文本，与输入无关）＋钩子输出：“Claims allowed for this result: The lowest cost of goods sold is fifo; the highest is weightedAverage, movingAverage.” · 演示中：“本组结果中先进先出的发出成本最低，期末存货 5200.00 元与毛利 9600.00 元最高。” · 演示英：“Here first in, first out has the lowest cost of goods sold and the highest ending inventory (5200.00) and gross profit (9600.00).” · 页面：先进先出标“最低”，两种平均法均标“最高”（`inventory-costing-result.tsx:48`，`inventory-costing-labels.ts:130–131` / `:57–58`），页面实际渲染转 QA（输入 `tieHighest`）· 真；另见第 1 轮样例与 `fa8Contrasts.fallingPrices`（`fa8-inventory-costing.ts:128`）
  - 判据：并列由 `pageRanks` 列出多个方法 → N（已区分）（维持）。

---

#### FA-9 存货跌价准备 · `inventoryWriteDown`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/inventory-write-down.ts:64–74`；claims 钩子：无
- 判定：`inventoryWriteDownClaims`（`packages/core/src/contracts/inventory-write-down.ts:154–163`，`noItemAdjusted`、`netOffset`）；`aggregateShortfall` = max(0, Σ成本 − Σ可变现净值)（`inventory-write-down-shown.ts:119`）
- 演示：`packages/infra/src/demo-ai-inventory-write-down.ts`（`:12–13` 总额句，`:24–31` 调整句）
- 页面：`packages/web/src/inventory/inventory-write-down-result.tsx:145` 读 `noItemAdjusted`；文案 `inventory-write-down-labels.ts:56`（“Nothing changes, so there is no entry.”）、`:122`（“本期无需调整，没有分录。”）。页面不显示总额比较句与抵消句

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA9-1 | “按总额比较差额只有 S 元；逐项比较，应有准备 R 元” / “a shortfall of only S” | 演示 | 无判定；无条件输出 | 不可能 | 可能（S = R = 0） | 可能（多项均跌价，S = R） | 可能（单项无抵消可言；NRV<0 时 S>R） | **P1** |
| FA9-2 | “应有准备与已有准备相等，本期无需调整” / “nothing is adjusted” | 演示、页面 | `noItemAdjusted` | 不可能 | 可能（无跌价，0 = 0） | 即该分支 | — | P2 |
| FA9-3 | “各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录” | 演示 | `netOffset` | 不可能 | — | 即该分支 | — | N（已区分） |
| FA9-4 | 出站 “when it is 0.00 but the required allowance is not, say that the item-by-item comparison still needs the allowance” | 出站 | 条件句 | 不可能 | — | — | — | N（共享事实） |
| FA9-5 | 出站 “An item with `nrvBelowZero` is written down to zero, never below” | 出站 | 项目字段 `nrvBelowZero` | 不可能 | — | 可能（NRV = 0） | — | N（共享事实） |

**复现与判据**：
- FA9-1
  - 状态 从未产生（无跌价，S = R = 0）· 输入 `noImpairment`（自拟：样例仅钢笔一项）— 状态证明：项目 `nrv` 57000.00 > 成本 48000.00，`required` 0.00；`totals.requiredAllowance` 0.00 · 出站实际：“`aggregateShortfall` compares the totals only as a contrast: items may not be offset, so when it is 0.00 but the required allowance is not, say that the item-by-item comparison still needs the allowance.”（固定文本，与输入无关；钩子输出 (none)）· 演示中：“合计成本 48000.00 元，合计可变现净值 57000.00 元，按总额比较差额只有 0.00 元；逐项比较，应有准备 0.00 元。” · 演示英：“…so the totals show a shortfall of only 0.00; item by item, the allowance should be 0.00.” · 页面：不适用（页面无总额比较句）· **假**：“只有”预设总额差额小于逐项结果，两者同为 0.00
  - 状态 精确相等（多项均跌价，无增值项可抵）· 输入 `twoImpaired`（自拟：台历 + 台历B 成本 10000.00、可变现净值 9000.00）— 状态证明：两项 `required` 7836.45、1000.00，无项目 NRV 高于成本；合计 46000.00 / 37163.55 · 出站实际：同上固定句（固定文本，与输入无关；钩子输出 (none)）· 演示中：“合计成本 46000.00 元，合计可变现净值 37163.55 元，按总额比较差额只有 8836.45 元；逐项比较，应有准备 8836.45 元。” · 演示英：“…so the totals show a shortfall of only 8836.45; item by item, the allowance should be 8836.45.” · 页面：不适用 · **假**：两数相等，“只有”所预设的抵消不存在
  - 状态 不适用（单项）· 输入 `singleImpaired`（自拟：样例仅台历一项；同 `fa9Contrasts.noAdjustment`，`fa9-inventory-write-down.ts:214`，亦为单项）— 状态证明：`items` 仅 1 项，`required` 7836.45 · 出站实际：同上（固定文本，与输入无关；钩子输出 (none)）· 演示中：“合计成本 36000.00 元，合计可变现净值 28163.55 元，按总额比较差额只有 7836.45 元；逐项比较，应有准备 7836.45 元。” · 演示英：“…shortfall of only 7836.45; item by item, the allowance should be 7836.45.” · 页面：不适用 · **假**：单项无项目间抵消可言
  - 状态 不适用（NRV<0，S>R）· 输入 `damagedAlone`（第 1 轮脚本，自拟：成本 5000.00，NRV −200.00）· 演示中：“按总额比较差额只有 5200.00 元；逐项比较，应有准备 5000.00 元。” · **假**：总额差额大于应有准备
  - 判据：演示无条件陈述“只有”所含的大小关系，上述状态下该关系不存在，无出口 → P1（维持）。
- FA9-2
  - 状态 从未产生（无跌价，0 = 0）· 输入 `noImpairment` — 状态证明：所有项目 `adj` none 0.00，`noItemAdjusted` 为真 · 出站实际：固定指令无“无需调整”专句（固定文本，与输入无关；钩子输出 (none)）· 演示中：“应有准备与已有准备相等，本期无需调整。” · 演示英：“The required allowance equals the existing one, so nothing is adjusted.” · 页面：“本期无需调整，没有分录。” / “Nothing changes, so there is no entry.”（`inventory-write-down-result.tsx:145`，`inventory-write-down-labels.ts:122` / `:56`），页面实际渲染转 QA（输入 `noImpairment`）· 真
  - 判据：所述相等关系在已足额与无跌价两种情形下都存在，仅教学重点不同 → P2（维持）。
- FA9-3
  - 状态 精确相等（计提与转回相抵）· 输入 `fa9Contrasts.netOffset`（`:232`）— 状态证明：一项 provision 10000.00、一项 reversal 10000.00 · 出站实际：同上固定句（固定文本，与输入无关；钩子输出 (none)）· 演示中：“各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录。” · 演示英：“Item provisions and reversals offset, so the net total is 0, but each item still needs its entry.” · 页面：不适用（页面逐项列分录，无此句）· 真
  - 判据：`netOffset` 区分 → N（已区分）（维持）。
- FA9-4
  - 条件句，无“可能”状态（第 1 轮样例 `aggregateShortfall` 0.00、应有准备 7836.45，条件成立；不成立时不要求该句）→ N（共享事实）（维持）。
- FA9-5
  - 状态 精确相等（NRV = 0）· 输入 `nrvExactlyZero`（自拟：成本 5000.00，售价 1000.00，加工 600.00，销售费用 400.00）— 状态证明：`nrv` 0.00，`nrvBelowZero` false，`required` 5000.00 · 出站实际：“An item with `nrvBelowZero` is written down to zero, never below.”（固定文本，与输入无关；条件句，本状态不触发；钩子输出 (none)）· 演示中：“合计可变现净值 0.00 元……应有准备 5000.00 元。已有准备 0.00 元，本期净计提 5000.00 元。” · 演示英：“…item by item, the allowance should be 5000.00. With 0.00 already held, a net 5000.00 is provided this period.” · 页面：不适用 · 真
  - 判据：NRV 恰为 0 时也减记至零，教学相同 → N（共享事实）（维持）。

---

#### FA-10 利润分配 · `profitAppropriation`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/profit-appropriation.ts:68–78`；claims 钩子：有（`:98`，`profitAppropriationClaimsInstruction` `:81–89`）
- 判定：`profitAppropriationClaims`（`packages/core/src/contracts/profit-appropriation.ts:143`，`lossRecovered`、`unrecoveredLoss`）；`statutoryCapped`（`profit-appropriation-figures.ts:42` 余额空间 < 按比率，`:93`）、`discretionaryLimited`（`:48` 剩余 < 按比率，`:95`）
- 演示：`packages/infra/src/demo-ai-profit-appropriation.ts`（`:19`/`:24` 提取句，`:31`/`:36` 上限、限制句，`:50–51` 股利句）
- 页面：`packages/web/src/equity/profit-appropriation-result.tsx:33,37–38,41,43,53` 步骤表标注；文案 zh `profit-appropriation-labels.ts:73–76`、en `profit-appropriation-labels-en.ts:69–72`（lossRecovered “先弥补亏损”、capped “已达上限：本年只能再提取 {room}” / “Cap reached: only {room} could be drawn”、limited “受法定提取后余额限制”、unrecovered “尚有未弥补的亏损，不是超额提取”）。页面步骤表只列金额，无“先……再……”与“宣告……后”句

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA10-1 | claims “`lossRecovered` makes good a loss brought forward” / “No loss brought forward is made good this year” / “negative `availableToInvestors` is a loss not yet made good” | 出站、页面 | `lossRecovered`、`unrecoveredLoss` | 不可能 | 可能（期初非亏损） | — | — | N（已区分） |
| FA10-2 | “先提取法定盈余公积 0.00 元，再提取任意盈余公积 0.00 元” / 出站 “the `statutoryReserve` is drawn first, then the `discretionaryReserve`” | 出站、演示 | 无判定 | 不可能 | 可能（提取基数 0：本年亏损） | — | 可能（两比率 0） | **P1** |
| FA10-3 | 上限句“法定盈余公积已达累计上限，本年只能再提取 X 元”（`statutoryCapped` 为假时不说） | 出站、演示、页面 | `statutoryCapped`（受限才为真） | 不可能 | — | 可能（余额恰好补到上限） | — | P2 |
| FA10-4 | “宣告现金股利 0.00 元后，期末未分配利润为 X 元” / “after a cash dividend of 0.00” | 演示 | 无判定 | 不可能 | 可能（未宣告股利） | — | — | **P1** |
| FA10-5 | “任意盈余公积只能在法定提取后的余额内提取”（`discretionaryLimited` 为假时不说） | 出站、演示、页面 | `discretionaryLimited`（剩余 < 按比率才为真） | 不可能 | — | 可能（按比率恰等于剩余） | — | N（共享事实） |

**复现与判据**：
- FA10-1
  - 状态 从未产生（期初无亏损）· 输入 `fa10Contrasts.profitForward`（`fa10-profit-appropriation-contrasts.ts` 内）— 状态证明：`lossRecovered` 0.00，`appropriationBase` 150000.00 · 出站实际：“Follow the order: the `appropriationBase`; the `statutoryReserve` is drawn first, then the `discretionaryReserve`; quote both, the `availableToInvestors`, the `dividends` and the `endingRetained`.”（固定文本，与输入无关）＋钩子输出：“Claims allowed for this result: No loss brought forward is made good this year: do not say one is; start from the `appropriationBase`.” · 演示中：“提取基数为 150000.00 元；先提取法定盈余公积 15000.00 元，再提取任意盈余公积 7500.00 元。” · 演示英：“The appropriation base is 150000.00; the statutory surplus reserve of 15000.00 is drawn first, then the discretionary surplus reserve of 7500.00.” · 页面：无“先弥补亏损”标注（`profit-appropriation-result.tsx:33`，`claims.lossRecovered` 为假），页面实际渲染转 QA（输入 `fa10Contrasts.profitForward`）· 真
  - 判据：钩子按 `lossRecovered` 分支并给出出口 → N（已区分）（维持）。
- FA10-2
  - 状态 从未产生（本年亏损，提取基数 0）· 输入 `fa10Contrasts.lossYear`（`fa10-profit-appropriation-contrasts.ts:103`，源注释 `:102` “A loss year: … nothing is appropriated.”）— 状态证明：`appropriationBase` 0.00，`statutoryReserve` 0.00，`discretionaryReserve` 0.00 · 出站实际：“Follow the order: the `appropriationBase`; the `statutoryReserve` is drawn first, then the `discretionaryReserve`; …”（固定文本，与输入无关）＋钩子输出：“Claims allowed for this result: No loss brought forward is made good this year: do not say one is; start from the `appropriationBase`.”（无提取相关出口）· 演示中：“提取基数为 0.00 元；先提取法定盈余公积 0.00 元，再提取任意盈余公积 0.00 元。” · 演示英：“The appropriation base is 0.00; the statutory surplus reserve of 0.00 is drawn first, then the discretionary surplus reserve of 0.00.” · 页面：不适用（步骤表只列 0.00，无先后句）· **假**：本年未提取任何公积（教材口径“nothing is appropriated”），“先提取……再提取”所述的提取行为不存在
  - 状态 不适用（两比率均为 0）· 输入 `zeroRates`（自拟：样例两比率改 0）— 状态证明：`appropriationBase` 130000.00，`statutoryReserve` 0.00，`discretionaryReserve` 0.00 · 出站实际：同上固定句（固定文本，与输入无关）＋钩子输出：“Claims allowed for this result: First say that `lossRecovered` makes good a loss brought forward and the rest of the net profit is the `appropriationBase`.” · 演示中：“本年净利润先弥补以前年度亏损 20000.00 元，余下的提取基数为 130000.00 元；先提取法定盈余公积 0.00 元，再提取任意盈余公积 0.00 元。” · 演示英：“…leaving an appropriation base of 130000.00; the statutory surplus reserve of 0.00 is drawn first, then the discretionary surplus reserve of 0.00.” · 页面：不适用 · **假**：未提取，先后顺序无对象
  - 判据：出站指示、演示陈述一个本状态下不存在的提取顺序，无出口；第 1 轮以“金额为 0 故真”归 P2，按 P1 口径（第三部分）改为 P1。
- FA10-3
  - 状态 精确相等（余额恰好补到上限）· 输入 `capExact`（自拟：样例法定公积余额改 187000.00，上限 200000.00）— 状态证明：`statutoryRoom` 13000.00 = `statutoryReserve` 13000.00，`statutoryCapped` false · 出站实际：“If `statutoryCapped` is true, say the statutory reserve has reached its cap (`statutoryRoom`).”（固定文本，与输入无关；本状态不触发）＋钩子输出：“…First say that `lossRecovered` makes good a loss brought forward and the rest of the net profit is the `appropriationBase`.” · 演示中：“……先提取法定盈余公积 13000.00 元，再提取任意盈余公积 6500.00 元。可供投资者分配的利润为 110500.00 元，宣告现金股利 60000.00 元后，期末未分配利润为 50500.00 元。”（无上限句）· 演示英：“…the statutory surplus reserve of 13000.00 is drawn first, then the discretionary surplus reserve of 6500.00.”（无上限句）· 页面：法定盈余公积行无“已达上限”标注（`profit-appropriation-result.tsx:37–38`，`profit-appropriation-labels.ts:74` / `profit-appropriation-labels-en.ts:70`），页面实际渲染转 QA（输入 `capExact`）· 沉默为真（未受限）
  - 判据：没有陈述不存在的对象；漏讲“本年提取后正好达到注册资本 50%，以后可不再提取”这一下一步差异 → P2（维持）。
- FA10-4
  - 状态 从未产生（未宣告股利）· 输入 `noDividends`（自拟：样例 `dividends` 改 0.00）— 状态证明：`dividends` 0.00，`endingRetained` 110500.00 = `availableToInvestors` · 出站实际：“…quote both, the `availableToInvestors`, the `dividends` and the `endingRetained`.”（固定文本，与输入无关）＋钩子输出：“…First say that `lossRecovered` makes good a loss brought forward…” · 演示中：“可供投资者分配的利润为 110500.00 元，宣告现金股利 0.00 元后，期末未分配利润为 110500.00 元。” · 演示英：“The profit available to investors is 110500.00; after a cash dividend of 0.00, ending retained earnings are 110500.00.” · 页面：不适用（步骤表只列 0.00）· **假**：本年未宣告股利，“宣告……后”所述的宣告事项不存在；`lossYear` 同（“宣告现金股利 0.00 元后”）
  - 判据：演示陈述一个不存在的宣告事项，无出口；出站只要求引用 `dividends` 数额，不构成陈述 → 演示端 P1（第 1 轮 P2，按 P1 口径（第三部分）改）。
- FA10-5
  - 状态 精确相等（按比率恰等于法定提取后剩余）· 输入 `discretionaryExact`（自拟：任意比率 90%，`dividends` 0.00）— 状态证明：`discretionaryReserve` 117000.00 = 剩余 130000.00 − 13000.00，`discretionaryLimited` false · 出站实际：“If `discretionaryLimited` is true, say the discretionary reserve is limited to what the statutory reserve left of the base.”（固定文本，与输入无关；本状态不触发）＋钩子输出：“…First say that `lossRecovered` makes good a loss brought forward…” · 演示中：“……先提取法定盈余公积 13000.00 元，再提取任意盈余公积 117000.00 元。可供投资者分配的利润为 0.00 元……”（无限制句）· 演示英：“…then the discretionary surplus reserve of 117000.00.”（无限制句）· 页面：任意盈余公积行无“受法定提取后余额限制”标注（`profit-appropriation-result.tsx:41`，`profit-appropriation-labels.ts:75` / `profit-appropriation-labels-en.ts:71`），页面实际渲染转 QA（输入 `discretionaryExact`）· 沉默为真
  - 判据：`discretionaryLimited` 把恰好相等并入“未受限”，但恰好相等时额度未截断、沉默为真，且与普通情形没有下一步差异（不同于 FA10-3 的“以后不再提取”）→ N（已区分）改为 N（共享事实）。

---

#### FA-11 所得税费用与递延所得税 · `deferredTax`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/deferred-tax.ts:67–79`（“explain why the expense differs…”）；claims 钩子：无
- 判定：结果字段 `deferredEffect` expense/benefit/zero（`packages/core/src/contracts/deferred-tax-figures.ts:167`）
- 演示：`packages/infra/src/demo-ai-deferred-tax.ts`（`:25` zero，`:29–30` benefit，`:32` expense）
- 页面：`packages/web/src/income-tax/deferred-tax-result.tsx:97–99` 显示 “{amount}（{effect}）”；文案 zh `deferred-tax-labels.ts:97–100`（递延所得税费用 / 递延所得税收益 / 为零）、en `deferred-tax-labels-en.ts:99–102`。页面无原因句

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA11-1 | 出站 “explain why the expense differs from the tax payable by the movements of `deferredTaxAsset` and `deferredTaxLiability`” | 出站 | 无条件（未按 `deferredEffect` 分支） | 不可能 | 可能（无暂时性差异） | 可能（变动相抵，递延 0） | — | **P1** |
| FA11-2 | “本期可抵扣差异增加多于应纳税差异增加” / “as deductible differences grew more than taxable ones” | 演示、页面 | `deferredEffect` benefit | 不可能 | 可能（无可抵扣差异，只有应纳税差异转回） | — | 可能 | **P1** |
| FA11-3 | “递延所得税净额为零，所得税费用等于当期所得税” | 演示、页面 | `deferredEffect` zero | 不可能 | 可能（无差异） | 可能（资产、负债变动相等） | — | P2 |
| FA11-4 | 理论值句 / 出站 “quote `reconciliation.roundingDifference` … when it is not zero” | 出站、演示 | `roundingDifference` 是否为 0 | 不可能 | — | 即为 0 分支 | — | N（共享事实） |

**复现与判据**：
- FA11-1
  - 状态 从未产生（无暂时性差异）· 输入 `fa11Contrasts.noDifferences`（`fa11-deferred-tax-contrasts.ts:47`）— 状态证明：`currentTax` 252500.00 = `incomeTaxExpense` 252500.00，资产、负债变动均 0.00 · 出站实际：“…explain why the expense differs from the tax payable by the movements of `deferredTaxAsset` and `deferredTaxLiability`.”（固定文本，与输入无关；钩子输出 (none)）· 演示中（演示有分支，正确）：“递延所得税净额为零，所得税费用等于当期所得税。” · 演示英：“The net deferred tax is zero, so the income tax expense equals the current…” · 页面：不适用（页面无原因句）· **无依据**：两者相等，指令要求解释的差额不存在
  - 状态 精确相等（变动相抵）· 输入 `offsetZero`（自拟：可抵扣差异 +20000、应纳税差异 +20000，税率 25%）— 状态证明：资产变动 +5000.00、负债变动 +5000.00，`currentTax` 25000.00 = `incomeTaxExpense` 25000.00 · 出站实际：同上（固定文本，与输入无关；钩子输出 (none)）· 演示中：“递延所得税 0.00 元，所得税费用 25000.00 元……递延所得税净额为零，所得税费用等于当期所得税。” · 演示英：“…the deferred tax is 0.00, so the income tax expense is 25000.00…” · 页面：不适用 · **无依据**：同上
  - 判据：出站指示陈述一个不存在的差额及其原因，无出口 → P1（维持）。
- FA11-2
  - 状态 从未产生／不适用（只有应纳税差异转回）· 输入 `dtlReversalOnly`（自拟：一项固定资产，期初账面 120000.00/计税基础 100000.00，期末 100000.00/100000.00，税率 25%）— 状态证明：资产期初/期末 0.00、变动 0.00；负债 5000.00 → 0.00；`deferredTax` -5000.00，`deferredEffect` benefit · 出站实际：同 FA11-1 固定句（固定文本，与输入无关；钩子输出 (none)）· 演示中：“所得税费用小于应交所得税：递延所得税资产本期变动 0.00 元，大于递延所得税负债本期变动 -5000.00 元，本期可抵扣差异增加多于应纳税差异增加。” · 演示英：“The expense is less than the tax payable: the deferred tax asset moved by 0.00, more than the deferred tax liability's -5000.00, as deductible differences grew more than taxable ones.” · 页面：“-5000.00（递延所得税收益）”（`deferred-tax-result.tsx:97–99`，`deferred-tax-labels.ts:99` / `deferred-tax-labels-en.ts:101`），真；页面实际渲染转 QA（输入 `dtlReversalOnly`）· 演示**假**：可抵扣差异无增加，原因是应纳税差异转回
  - 判据：演示陈述一个不存在的原因，无出口 → P1（维持；页面仅显示方向，真）。
- FA11-3
  - 状态 从未产生（无差异）· 输入 `fa11Contrasts.noDifferences` — 状态证明：见 FA11-1，`deferredEffect` zero · 出站实际：同 FA11-1（固定文本，与输入无关；钩子输出 (none)）· 演示中：“递延所得税净额为零，所得税费用等于当期所得税。” · 演示英：“The net deferred tax is zero, so the income tax expense equals the cu[rrent tax]…” · 页面：“0.00（为零）”（`deferred-tax-result.tsx:97–99`，`deferred-tax-labels.ts:100` / `deferred-tax-labels-en.ts:102`），页面实际渲染转 QA（输入 `fa11Contrasts.noDifferences`）· 真
  - 状态 精确相等（变动相抵）· 输入 `offsetZero` — 状态证明：见 FA11-1，`deferredEffect` zero · 出站实际：同上 · 演示中：同上句 · 演示英：同上 · 页面：“0.00（为零）”，页面实际渲染转 QA（输入 `offsetZero`）· 真
  - 判据：所述“净额为零、费用等于当期”在两种情形下都存在；相抵时仍需分别入账的教学重点未区分 → P2（维持）。
- FA11-4
  - 状态 精确相等（舍入差为 0）· 输入 `fa11Contrasts.noDifferences`（本轮）与样例（第 1 轮）— 状态证明：理论值 252500.00 = 所得税费用 · 出站实际：“quote `reconciliation.roundingDifference` against `reconciliation.theoreticalExpense` when it is not zero.”（固定文本，与输入无关；条件句，本状态不触发；钩子输出 (none)）· 演示中：“按税率计算的理论值 252500.00 元等于所得税费用：暂时性差异只影响当期与递延的划分，不影响合计。” · 演示英：（同句英文，见 第 2 轮脚本输出）· 页面：不适用 · 真；对照 `fa11Contrasts.rounding`（第 1 轮）：“与按税率计算的理论值差 -0.0025 元（理论值 25.0025 元）”
  - 判据：两种情形已分支 → N（共享事实）（维持）。

---

#### FA-12 长期股权投资权益法 · `equityMethod`

- 出站：
  - 固定指令在 `packages/core/src/application/ai-interpret-scopes/equity-method.ts:65–77`。
  - 有 claims 钩子（`:94–97`），文案来自 `equityMethodClaimsInstruction`（`:80–85`）。
- 判定：`equityMethodClaims`（`packages/core/src/contracts/equity-method.ts:136–140`），返回布尔值 `lossUnrecognized`，即 `unrecognizedLoss ≠ 0`。
- 演示：`packages/infra/src/demo-ai-equity-method.ts`。
- 页面：与出站、演示共用判定。
  - `equityMethodClaims` 的调用在 `packages/web/src/long-term-investment/equity-method-result.tsx:58`（FA12-4）。
  - 页面也按同一个 `goodwillEffect` 值分支，调用在 `equity-method-result.tsx:37`（FA12-1）。该值由 `contracts/equity-method-calc.ts:78` 计算，枚举在 `:23`。
  - 其余行的页面文案不共用判定，由 AUDIT-01 盘点。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA12-1 | “恰好等于投资成本…无需调整” / 高于（负商誉）/ 低于（商誉） | 出站、演示、页面 | `goodwillEffect` 三值；演示 `demo-ai-equity-method.ts:24`；页面 `equity-method-result.tsx:37` | 不可能（各项必填，`equity-method.ts:35–41`） | 不可能（份额总能算出） | 可能 | 不可能 | N（已区分） |
| FA12-2 | 其他综合收益份额“不改变 / leaves it unchanged”，否则写调增或调减 | 演示 | `ociShare === "0.00"`（`demo-ai-equity-method.ts:32`）加正负号 | 不可能 | 可能（`investeeOci` 可以为 0，`equity-method.ts:40`） | 不可能 | 不可能 | N（已区分） |
| FA12-3 | “现金股利份额 0.00 元冲减账面价值，而不是确认收益” / “the dividend share of 0.00 reduces the carrying amount”；出站“a dividend reduces the carrying amount” | 出站、演示 | 无判定，句子固定（`demo-ai-equity-method.ts:41`；`equity-method.ts:70–71`） | 不可能 | 可能（`investeeDividends` 最小为 0，`equity-method.ts:41`） | 不可能 | 不可能 | P2 |
| FA12-4 | “No loss is left unrecognised; do not mention a memorandum amount.”；演示和页面不出现备查句 | 出站、演示、页面 | `lossUnrecognized` 为假（`equity-method.ts:139`）；页面 `equity-method-result.tsx:58` | 不可能 | 可能（盈利） | 可能（亏损恰好把账面价值冲到 0） | 不可能 | N（共享事实） |

**复现与判据**：

FA-12 每个输入下的出站固定句（固定文本，与输入无关）：

- “Quote `shareOfFairValue` against the cost and the `goodwillEffect`: a `bargainGain` goes to non-operating income and raises the investment cost; an `implicitGoodwill` stays inside the cost and is not adjusted.”
- “Explain the carrying amount from `initialCarrying` through `ociShare`, `dividendShare` (a dividend reduces the carrying amount, it is not income) and `recognizedIncome` to `endingCarrying`, and its three `components`.”
- “A loss is recognised only down to zero; speak of an unrecognised loss only as listed at the end of this instruction.”

下文 FA-12 所有输入的 claims 钩子输出都一样，都是：“Claims allowed for this result: No loss is left unrecognised; do not mention a memorandum amount.”

- **FA12-1**
  - 状态 精确相等 · 输入 `equal`（`fa12-equity-method-contrasts.ts:125`）
    - 状态证明：`shareOfFairValue` 3600000.00 = `cost` 3600000.00，`goodwillEffect` "none"。
    - 出站实际：固定句“Quote `shareOfFairValue` against the cost and the `goodwillEffect`: …”（见上）。它引用 `goodwillEffect` 的值，`bargainGain` / `implicitGoodwill` 两句是条件句，"none" 时都不触发。钩子输出见上。
    - 演示中：“应享有份额 3600000.00 元恰好等于投资成本，初始账面价值为 3600000.00 元，无需调整。”
    - 演示英：“…equals the cost, so the initial carrying amount is 3600000.00 with nothing to adjust.”
    - 页面：`equity-method-result.tsx:37` 按 `goodwillEffect` 取文案。
      - 中文 `equity-method-labels.ts:50`：“成本恰好等于份额：没有商誉，也没有负商誉”；
      - 英文 `equity-method-labels-en.ts:50`：“Cost equals the share: neither goodwill nor a bargain gain”。
      - 页面实际渲染转 QA（输入 `equal`）。
    - 真。依据：CAS 2 第十条（份额等于成本时不调整）。
  - 高于、低于两种取值不是前提缺失状态，只作对照：样例为负商誉，`implicit` 为商誉（“差额 400000.00 元是商誉，含在投资成本中”），都为真（第 1 轮脚本输出）。
- **FA12-2**
  - 状态 从未产生 · 输入：样例改 `investeeOci "0.00"`
    - 状态证明：`ociShare` 0.00。
    - 端只有演示。
    - 演示中：“其他综合收益份额 0.00 元不改变长期股权投资账面价值”。
    - 演示英：“The OCI share of 0.00 leaves it unchanged”。
    - 真，已单独分支。
- **FA12-3**
  - 状态 从未产生 · 输入：样例改 `investeeDividends "0.00"`
    - 状态证明：`dividendShare` 0.00。
    - 出站实际：固定句“Explain the carrying amount from `initialCarrying` through `ociShare`, `dividendShare` (a dividend reduces the carrying amount, it is not income) and `recognizedIncome` to `endingCarrying`, and its three `components`.”（固定文本，与输入无关）；钩子输出见上。
    - 演示中：“现金股利份额 0.00 元冲减账面价值，而不是确认收益”。
    - 演示英：“the dividend share of 0.00 reduces the carrying amount rather than being income”。
    - 按金额算为真，但股利分录在金额为 0 时被省略（`equity-method-figures.ts:61–71`，`dividends` 一步被过滤掉）。
  - 为什么不归 P1：
    - 出站括号里是一条处理规则，不要求解释原因或驱动；
    - 演示写出的是 0.00，算术上为真；
    - 规则 1 不适用。
  - 判据：
    - 有股利时，正确说法是“宣告的现金股利份额冲减长期股权投资（损益调整）”，见 CAS 2 第十一条、CPA《会计》长期股权投资章。
    - 从未产生时，正确说法是“本期被投资单位未分派现金股利，无冲减分录，账面价值不因股利变动”。
    - 两者处理不同（无分录），所以归 P2。
- **FA12-4**
  - 状态 从未产生 · 输入：样例（盈利，`fa12EquityMethod`）
    - 状态证明：`unrecognizedLoss` 0.00，`endingCarrying` 4110000.00。
    - 出站实际：钩子输出“Claims allowed for this result: No loss is left unrecognised; do not mention a memorandum amount.”；固定句“A loss is recognised only down to zero; speak of an unrecognised loss only as listed at the end of this instruction.”
    - 演示中/演示英：都没有备查句。英文为“…with 600000.00 of investment income it ends at 4110000.00.”
    - 页面：`equity-method-result.tsx:58` 调 `equityMethodClaims`。
      - 只有 `excess` 为真时才显示备查行（`:80`，文案 `:83`，`equity-method-labels.ts:61`“备查登记 {amount}”）和说明（`:97–99`，`equity-method-labels.ts:62` / `equity-method-labels-en.ts:61–62`）；
      - 为假时这两处都不渲染。
      - 页面实际渲染转 QA（输入 样例）。
    - 真。
  - 状态 精确相等 · 输入：样例改 `investeeNetIncome "-11700000.00"`（亏损恰好冲至 0）
    - 状态证明：`unrecognizedLoss` 0.00，`endingCarrying` 0.00。
    - 出站实际：钩子与固定句同上。
    - 演示中：“确认投资收益 -3510000.00 元后，期末账面价值为 0.00 元。”，没有备查句。
    - 演示英：“with -3510000.00 of investment income it ends at 0.00.”
    - 页面：同上，不渲染备查行和说明。页面实际渲染转 QA（输入 样例改 `investeeNetIncome "-11700000.00"`）。
    - 真。
  - 判据：
    - 盈利时，正确说法是“没有超额亏损”。
    - 恰好冲至 0 时，正确说法是“亏损恰好冲减至零，无未确认亏损”（CAS 2 第十二条；对照组 `excessLoss` 在 `:69`）。
    - 两者含义与现有措辞相同。

---

#### FA-13 合并报表抵销 · `consolidationElimination`

- 出站：
  - 固定指令在 `packages/core/src/application/ai-interpret-scopes/consolidation-elimination.ts:64–77`。
  - claims 钩子：无。
- 判定：没有 `xxxClaims` 函数，判断都写在演示文件里：
  - `wholly`：`demo-ai-consolidation-elimination.ts:71`；
  - `intraSales` 分录是否存在：`:38`、`:53`；
  - `unrealizedProfit !== "0.00"`：`:39`、`:54`；
  - `loss`：`:22`。
- 演示：`packages/infra/src/demo-ai-consolidation-elimination.ts`。
- 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA13-1 | 全资时省略少数股东，写“全部归属于母公司” / “all the parent's” | 演示 | `wholly`（`:71`） | 不可能 | 不可能 | 不可能 | 可能（持股 100 %，`consolidation-elimination.ts:58`） | N（已区分） |
| FA13-2 | “确认投资收益 0.00 元，冲回股利 0.00 元” / “0.00 investment income, less the 0.00 dividend” | 演示 | 只按 `loss` 分支，0 落在非亏损分支（`:22–25`） | 不可能 | 可能（子公司股利、净利润都可为 0，`consolidation-elimination.ts:61`） | 不可能 | 不可能 | P2 |
| FA13-3 | “投资收益与子公司利润分配互相抵销” / “investment income offsets the distributions” | 演示 | 句子固定（`:32`） | 不可能 | 可能（净利润 0 且股利 0，该分录被省略，`consolidation-elimination-figures.ts:144–151`） | 不可能 | 不可能 | P1 |
| FA13-4 | “内部销售整笔抵销…；未实现利润 X 元是顺流交易，全部由母公司承担”，以及原理句 | 演示 | 内部销售分录是否存在（`:38`）、`unrealizedProfit` 是否为 0（`:39`） | 不可能 | 可能（无内部销售；未售比例 0 %） | 可能（售价等于成本，毛利 0） | 不可能 | N（已区分） |
| FA13-5 | “walk through the `entries` in order: … the intra-group sale eliminated in full and the `unrealizedProfit` left in inventory, which the parent bears in full…”；同一处还列出“the investment income against the distributions” | 出站 | 固定句，假定这些分录存在（`consolidation-elimination.ts:69–72`） | 不可能 | 可能（无内部销售；未售比例 0 %；净利润、股利均为 0） | 可能（毛利 0） | 不可能 | P1 |
| FA13-6 | 出站“Explain why the parent's cost-method investment is first adjusted to the equity method on the worksheet…”；演示“底稿先调为权益法，投资才能与子公司权益对上” / “the worksheet first moves to the equity method” | 出站、演示 | 固定句，假定调整分录存在（`consolidation-elimination.ts:66–68`；演示 `:25–26`） | 不可能 | 可能（净利润 0 且股利 0，`equityAdjustment`、`dividendAdjustment` 都被省略，`consolidation-elimination-figures.ts:144–151`） | 可能（股利 = 净利润，调整后投资等于成本，但两笔调整分录都在） | 不可能 | P1 |
| FA13-7 | 出站“Quote `consolidatedNetIncome` and its split into `attributableToParent` and `nciIncome`”，“the investment against the subsidiary's equity (`subsidiaryEndingEquity`, `nciEnding`)”，“each non-controlling figure is the total less the parent's share” | 出站 | 固定句，无全资出口（`consolidation-elimination.ts:69–75`） | 不可能 | 不可能 | 不可能 | 可能（持股 100 %，没有少数股东） | P2 |

**复现与判据**：

FA-13 出站固定句（固定文本，与输入无关；本范围无 claims 钩子）。第 2 轮脚本输出 每个 FA-13 输入下都原样输出了这四句：

- (a) “Explain why the parent's cost-method investment is first adjusted to the equity method on the worksheet: `incomeShare` against `costMethodIncome` and `dividendShare`, giving `adjustedInvestment`.”
- (b) “Then walk through the `entries` in order: the investment against the subsidiary's equity (`subsidiaryEndingEquity`, `nciEnding`), the investment income against the distributions (`nciIncome`), the intra-group sale eliminated in full and the `unrealizedProfit` left in inventory, which the parent bears in full on a downstream sale.”
- (c) “Quote `consolidatedNetIncome` and its split into `attributableToParent` and `nciIncome`.”
- (d) “Each parent share is rounded to the cent on the accumulated balance; 少数股东的数由总额减母公司份额得到 (each non-controlling figure is the total less the parent's share), so never multiply or subtract shown values.”

- **FA13-1**
  - 状态 不适用 · 输入 `whollyOwned`（`fa13-consolidation-elimination-contrasts.ts:26`）
    - 状态证明：`ownershipPercent` 100.00，`nciIncome` 0.00，`nciEnding` 0.00。
    - 端只有演示。
    - 演示中：“再用投资 11500000.00 元抵销子公司期末权益 11000000.00 元；…合并净利润 4380000.00 元，全部归属于母公司。”，全文不出现少数股东。
    - 演示英：“Consolidated net income 4380000.00, all the parent's.”，全文不出现 NCI。
    - 真。
- **FA13-2**
  - 状态 从未产生 · 输入：样例改 `subsidiaryNetIncome "0.00"`、`subsidiaryDividends "0.00"`
    - 状态证明：`incomeShare` 0.00，`dividendShare` 0.00，`adjustedInvestment` 9000000.00 = `cost`；steps = [investmentElimination, intraSales, unrealizedProfit]。
    - 演示中：“确认投资收益 0.00 元，冲回股利 0.00 元，投资调整后为 9000000.00 元。”
    - 演示英：“0.00 investment income, less the 0.00 dividend, gives 9000000.00.”
    - 按金额算为真，但两笔调整分录都被省略。
  - 状态 从未产生（只有股利）· 输入 `loss`（`:74`，股利为 0）
    - 状态证明：`dividendShare` 0.00；steps 有 equityAdjustment，没有 dividendAdjustment。
    - 演示中：“…借投资收益、贷长期股权投资 800000.00 元，冲回股利 0.00 元，投资调整后为 8200000.00 元。”
    - 演示英：“…(Dr investment income 800000.00), less the 0.00 dividend, gives 8200000.00”。
  - 为什么不归 P1：两处都是带 0.00 的金额引用加处理规则，算术上为真，没有陈述原因或驱动。“为什么要调整”这一层的问题另列为 FA13-6。
  - 判据：
    - 有利润或股利时，正确说法是“按权益法确认投资收益、冲回成本法下的股利收入”（CPA《会计》合并财务报表章，调整分录）。
    - 两者都为 0 时，正确说法是“子公司本期无损益、无分配，无需权益法调整分录，投资仍为成本”。
    - 两者处理不同，所以归 P2。
- **FA13-3**
  - 状态 从未产生 · 输入：同 FA13-2 第一项（净利润 0、股利 0）
    - 状态证明：steps 中没有 incomeElimination。
    - 演示中：“少数股东损益 0.00 元；投资收益与子公司利润分配互相抵销。”
    - 演示英：“…NCI income 0.00; investment income offsets the distributions.”
    - 假（没有依据）：`incomeElimination` 分录的每一行都是 0，按 `consolidation-elimination-figures.ts:144–151` 被省略，这时并不存在“互相抵销”。
  - 亏损时（`loss`，steps 有 incomeElimination），同一句为真，因为利润分配含未分配利润。
- **FA13-4**
  - 状态 从未产生（无内部销售）· 输入 `noIntraGroup`（`:118`）
    - 状态证明：`unrealizedProfit` 0.00；steps 没有 intraSales、unrealizedProfit。
    - 演示中：“…投资收益与子公司利润分配互相抵销。合并净利润 4500000.00 元，其中归属于母公司 4200000.00 元。”，整句省略。
    - 演示英：“…investment income offsets the distributions. Consolidated net income 4500000.00, 4200000.00 attributable to the parent.”
    - 真。
  - 状态 从未产生（未售比例 0 %）· 输入：样例改 `unsoldPercent "0.00"`
    - 状态证明：`unrealizedProfit` 0.00；steps 有 intraSales，没有 unrealizedProfit。
    - 演示中：“内部销售整笔抵销，因为对集团只是商品换了地方。”，不提未实现利润。
    - 演示英：“The intra-group sale is eliminated in full.”
    - 真。
  - 状态 精确相等 · 输入：样例改 `intraCost "1000000.00"`（售价等于成本，毛利 0）
    - 状态证明：同上，`unrealizedProfit` 0.00，steps 有 intraSales，没有 unrealizedProfit。
    - 演示中/演示英：与上一项相同。
    - 真。
- **FA13-5**
  - 状态 从未产生（无内部销售）· 输入 `noIntraGroup`
    - 状态证明：steps 没有 intraSales、unrealizedProfit。
    - 出站实际：固定句 (b)，要求讲解“the intra-group sale eliminated in full and the `unrealizedProfit` left in inventory”。
    - 假（没有依据）：指令要求按顺序讲解一笔不存在的内部销售抵销。
  - 状态 从未产生（未售比例 0 %）· 输入：样例改 `unsoldPercent "0.00"`
    - 状态证明：steps 没有 unrealizedProfit。
    - 出站实际：固定句 (b)。
    - 假：要求讲解“留在存货中的未实现利润”，而本例没有该分录。
  - 状态 从未产生（无损益无分配）· 输入：净利润 0、股利 0
    - 状态证明：steps 没有 incomeElimination。
    - 出站实际：固定句 (b) 中的“the investment income against the distributions (`nciIncome`)”。
    - 假。
  - 状态 精确相等 · 输入：样例改 `intraCost "1000000.00"`（毛利 0）
    - 状态证明：steps 有 intraSales，没有 unrealizedProfit。
    - 出站实际：固定句 (b)。
    - 假：“the `unrealizedProfit` left in inventory”没有对应分录。
  - 各状态都没有“when … exists”这类出口。对照：租赁范围用“When `scheduleRows` is 0 … do not discuss interest”处理了同类情况；本范围的演示也在 `:38` 按分录是否存在作了区分。
- **FA13-6**（第二轮新增）
  - 状态 从未产生 · 输入：样例改 `subsidiaryNetIncome "0.00"`、`subsidiaryDividends "0.00"`
    - 状态证明：`incomeShare` 0.00，`dividendShare` 0.00，`adjustedInvestment` 9000000.00 = `cost` 9000000.00；steps = [investmentElimination, intraSales, unrealizedProfit]。没有 equityAdjustment，也没有 dividendAdjustment：全 0 分录在 `consolidation-elimination-figures.ts:144–151` 被省略。
    - 出站实际：固定句 (a)“Explain why the parent's cost-method investment is first adjusted to the equity method on the worksheet: …”。
    - 演示中：“母公司个别报表用成本法，只确认股利收入 0.00 元；底稿先调为权益法，投资才能与子公司权益对上：确认投资收益 0.00 元，冲回股利 0.00 元，投资调整后为 9000000.00 元。”
    - 演示英：“The parent's books use the cost method (0.00 dividend income); the worksheet first moves to the equity method: 0.00 investment income, less the 0.00 dividend, gives 9000000.00.”
    - 假：
      - 出站要求解释“为什么要先调整”，演示断言“底稿先调为权益法”。
      - 但本例没有任何调整分录，成本法下的投资已经等于权益法下的金额。
      - 两端都没有“无需调整”的出口。
  - 状态 精确相等 · 输入：样例改 `subsidiaryDividends "1500000.00"`（股利 = 净利润 1500000.00）
    - 状态证明：`incomeShare` 1200000.00 = `dividendShare` 1200000.00，`adjustedInvestment` 9000000.00 = `cost`；但 steps 含 equityAdjustment、dividendAdjustment。
    - 出站实际：固定句 (a)。
    - 演示中：“确认投资收益 1200000.00 元，冲回股利 1200000.00 元，投资调整后为 9000000.00 元”。
    - 演示英：“1200000.00 investment income, less the 1200000.00 dividend, gives 9000000.00.”
    - 真：两笔调整分录都存在，只是净额为 0。
  - 判据：
    - 正确说法（从未产生）是“子公司本期无损益、无分配，成本法与权益法下的投资相同，底稿无需调整分录”。
    - 分类：出站指令要求解释一个不存在的调整原因，演示也断言了这次调整，且两端都没有出口，符合规则 1，归 P1。
- **FA13-7**（第二轮新增）
  - 状态 不适用 · 输入 `whollyOwned`（`:26`）
    - 状态证明：`ownershipPercent` 100.00，`nciIncome` 0.00，`nciEnding` 0.00。
    - 出站实际：
      - 固定句 (b) 中的“the investment against the subsidiary's equity (`subsidiaryEndingEquity`, `nciEnding`)”；
      - 固定句 (c)“Quote `consolidatedNetIncome` and its split into `attributableToParent` and `nciIncome`.”；
      - 固定句 (d)“…(each non-controlling figure is the total less the parent's share)…”。
    - 演示中/演示英：见 FA13-1。演示判断 `wholly` 后不提少数股东。
    - 真（引用的数为 0.00）：指令只要求引用拆分与 `nciEnding` 的数额，没有要求陈述少数股东存在或解释其来源；按算术，0.00 的拆分为真。
  - 判据：
    - 部分持股时正确说法是“合并净利润按持股比例拆为归属于母公司与少数股东损益”（CAS 33，样例）。
    - 全资时正确说法是“全资子公司，没有少数股东，合并净利润全部归属于母公司”（CAS 33；演示 `:71` 正是这样处理的）。
    - 后者多出“没有少数股东”这一区分，出站只靠 0.00 数额碰巧为真。
    - 分类：只引用数额，不陈述本例发生或存在某事，按分类口径的“0.00 金额”条归 **P2**（第 2 轮复核时由组内初判 P1 改定）。

---

#### FA-14 租赁负债 · `leaseLiability`

- 出站：
  - 固定指令在 `packages/core/src/application/ai-interpret-scopes/lease-liability.ts:57–68`。
  - claims 钩子：无。
- 判定：没有 `xxxClaims` 函数，判断写在演示文件里：
  - `advance`：`demo-ai-lease-liability.ts:12`；
  - `ratePercent === 0`：`:34`；
  - `scheduleRows > 0`：`:75`。
- 演示：`packages/infra/src/demo-ai-lease-liability.ts`。
- 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA14-1 | 出站 “When `scheduleRows` is 0 no payment is left unpaid: say so and do not discuss interest.”；演示“没有租赁负债（0.00 元），也没有摊销表” | 出站、演示 | `scheduleRows > 0`（`:75`；`lease-liability.ts:61`） | 不可能 | 不可能 | 不可能 | 可能（只有一期且期初付款） | N（已区分） |
| FA14-2 | “利率为 0 时不折现，租赁负债就等于尚未支付的付款合计” | 演示 | `ratePercent === 0`（`:34`） | 不可能 | 可能（利率下限为 0，`contracts/lease-liability.ts:44`） | 不可能 | 不可能 | N（已区分） |
| FA14-3 | “负债余额变小，利息随之总体下降（舍入到分，个别期可差一分），最后一期为 X 元” / “interest broadly falls” | 演示 | 只要有摊销行、利率不为 0，就固定输出（`:42`） | 不可能 | 不可能 | 可能（各期利息相等，如都为 0.00） | 可能（只有一行，无所谓“下降”） | P1 |
| FA14-4 | “负债加上开始日已付 0.00 元和初始直接费用 0.00 元” | 出站、演示 | 无判定，公式句（`:27`；`lease-liability.ts:59–61`） | 不可能 | 可能（期末付款，或初始直接费用为 0） | 不可能 | 不可能 | N（共享事实） |
| FA14-5 | 期初付款时写“少折一期”，期末付款时写普通年金 | 演示 | `timing === "start"`（`:12`） | 不可能（`timing` 只能是 `end` 或 `start`，`contracts/lease-liability.ts:14`、`:25`） | 不可能 | 不可能 | 不可能 | N（不可能） |
| FA14-6 | “Otherwise walk through `scheduleExcerpt` (rows 1, 2 and the last of `scheduleRows`)” | 出站 | 固定句，出口只覆盖 0 行（`lease-liability.ts:61–62`） | 不可能 | 不可能（0 行由 `:61` 的出口处理） | 不可能 | 可能（只有 1 行，期数下限 1，`contracts/lease-liability.ts:43`） | P1 |

**复现与判据**：

FA-14 出站固定句（固定文本，与输入无关；无 claims 钩子）：

- (a) “Quote `leaseLiability` as the present value of the payments not yet paid at the period rate, and `rightOfUseAsset` as that liability plus `paidAtCommencement` and the initial direct costs.”
- (b) “When `scheduleRows` is 0 no payment is left unpaid: say so and do not discuss interest.”
- (c) “Otherwise walk through `scheduleExcerpt` (rows 1, 2 and the last of `scheduleRows`): each closing balance is the present value of the remaining payments rounded to the cent, and each interest is closing minus opening plus payment, so the last row needs no balancing figure.”

- **FA14-1**
  - 状态 不适用 · 输入 `onePeriodInAdvance`（`fa14-lease-liability-contrasts.ts:134`）
    - 状态证明：`scheduleRows` 0，`scheduleExcerpt` []，`paidAtCommencement` 100000.00。
    - 出站实际：固定句 (b)。
    - 演示中：“唯一一期付款已在开始日付清，没有尚未支付的付款，所以没有租赁负债（0.00 元），也没有摊销表；使用权资产为 110000.00 元。”
    - 演示英：“The only payment was made at commencement, so nothing is unpaid: there is no lease liability (0.00) and no schedule; the right-of-use asset is 110000.00.”
    - 真。
- **FA14-2**
  - 状态 从未产生 · 输入 `zeroRate`（`:78`）
    - 状态证明：`scheduleExcerpt` 各行 `interest` 0.00。
    - 端只有演示。
    - 演示中：“利率为 0 时不折现，租赁负债就等于尚未支付的付款合计。”
    - 演示英：“At a zero rate nothing is discounted, so the lease liability equals the sum of the unpaid payments.”
    - 真。
- **FA14-3**
  - 状态 不适用 · 输入 `onePeriodInArrears`（`:107`）
    - 状态证明：`scheduleRows` 1，摘录只有第 1 期（`interest` 4761.90）。
    - 演示中：“第 1 期利息 4761.90 元；付款先冲利息、余下的才减本金，负债余额变小，利息随之总体下降（舍入到分，个别期可差一分），最后一期为 4761.90 元；合计利息 4761.90 元。”
    - 演示英：“Period 1 carries 4761.90 of interest; payments settle interest, then principal; as the balance shrinks interest broadly falls (rounding may lift a period by 0.01), to 4761.90 in the last”。
    - 假：只有一期，“第 1 期”就是“最后一期”，不存在下降。`halfCent`（`:154`）同理。
  - 状态 精确相等 · 输入 `{payment "0.01", periods "2", ratePercent "1.00", timing "end", initialDirectCosts "0.00"}`
    - 状态证明：`scheduleRows` 2，两行 `interest` 都为 0.00。
    - 演示中：“第 1 期利息 0.00 元；…利息随之总体下降…，最后一期为 0.00 元”。
    - 演示英：“Period 1 carries 0.00 of interest; … interest broadly falls (rounding may lift a period by 0.01), to 0.00 in the last”。
    - 假：两期利息相等，没有“下降”。
- **FA14-4**
  - 状态 从未产生 · 输入：样例改 `initialDirectCosts "0.00"`（期末付款）
    - 状态证明：`paidAtCommencement` 0.00，初始直接费用 0.00。
    - 出站实际：固定句 (a)。
    - 演示中：“负债加上开始日已付 0.00 元和初始直接费用 0.00 元，为 432947.67 元”。
    - 演示英：“the liability plus 0.00 paid at commencement and 0.00 of direct costs, 432947.67.”
    - 真。
  - 判据：
    - 有已付款项时，正确说法是“使用权资产 = 租赁负债 + 开始日已付款项 + 初始直接费用 …”（CAS 21 使用权资产初始计量）。
    - 未付时，正确说法是同一条公式，该项为 0。
    - 两者含义相同。
- **FA14-5**：没有可能的状态，不需要复现。
- **FA14-6**（第二轮新增）
  - 状态 不适用 · 输入 `onePeriodInArrears`（`:107`）
    - 状态证明：`scheduleRows` 1，`scheduleExcerpt` 只有 `period` 1。
    - 出站实际：固定句 (c)“Otherwise walk through `scheduleExcerpt` (rows 1, 2 and the last of `scheduleRows`): …”。
    - 假：指令要求讲解第 2 行，但只有 1 行。出口 (b) 只覆盖 0 行。
  - 判据：
    - 正确说法是“只有一期，第 1 期即最后一期”。
    - 分类：指令要求指名一个不存在的对象（第 2 行），且没有出口，符合规则 1，归 P1。
    - 2 行时“1、2 与最后一行”重复，但每一行都存在，为真。

---

#### FA-15 债权投资（摊余成本） · `debtInvestment`

- 出站：
  - 固定指令在 `packages/core/src/application/ai-interpret-scopes/debt-investment.ts:58–72`。
  - claims 钩子：无。
- 判定：没有 `xxxClaims` 函数，判断写在演示文件里：
  - `atPar`：`demo-ai-debt-investment.ts:15`；
  - `sign(interestAdjustment)`：`:26`；
  - `noCoupon`：`:45`；
  - `reason`：`:57`。
- 演示：`packages/infra/src/demo-ai-debt-investment.ts`。
- 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA15-1 | “入账金额等于面值，没有利息调整” / “与面值之差 X 元记入利息调整（折价/溢价）” | 出站、演示 | `atPar`（`:15`）；出站写“negative is a discount, positive a premium”（`debt-investment.ts:64–65`） | 不可能 | 不可能 | 可能 | 不可能 | N（已区分） |
| FA15-2 | “按面值购入，实际利率 … 等于票面利率” / “溢价购入” / “折价购入” | 演示 | 按 `interestAdjustment`（即入账金额减面值）的正负号判断（`:26–36`），句子却描述“购入价” | 不可能 | 不可能 | 可能（价款 + 交易费用 = 面值，但价款 ≠ 面值） | 不可能 | P1 |
| FA15-3 | “零息债券每期没有票面利息…”，以及“按面值购入，实际利率 0.0000 % 等于票面利率” | 演示 | `Number(couponCash) === 0`（`:45`），叠加 `atPar` | 不可能 | 可能（票面利息舍入到分后为 0，但票面利率不为 0） | 可能（入账金额 = 面值） | 不可能 | P1 |
| FA15-4 | 拒绝原因：“实际利率为负…” / “实际利率超过每期 100%…”；出站 “When `status` is `invalid`, explain from `reason`…” | 出站、演示 | `reason` 两值（`:57`；`debt-investment.ts:60–63`） | 不可能 | 不可能 | 可能（入账金额 = 未折现合计时利率为 0，不拒绝） | 不可能 | N（已区分） |
| FA15-5 | “交易费用 0 元…——交易费用计入投资成本” | 演示 | 句子固定（`:17`） | 不可能 | 可能（交易费用下限为 0，`contracts/debt-investment.ts:44`） | 不可能 | 不可能 | N（共享事实） |
| FA15-6 | “when `couponCash` is 0.00 there is no coupon entry” | 出站 | 固定条件句（`debt-investment.ts:69–70`） | 不可能 | 可能 | 不可能 | 不可能 | N（共享事实） |
| FA15-7 | “Walk through `scheduleExcerpt` (rows 1, 2 and the last of `scheduleRows`)” | 出站 | 固定句，无单期出口（`debt-investment.ts:66`） | 不可能 | 不可能 | 不可能 | 可能（只有 1 期，期数下限 1，`contracts/debt-investment.ts:42`） | P1 |

**复现与判据**：

FA-15 出站固定句（固定文本，与输入无关；无 claims 钩子）：

- (a) “When `status` is `invalid`, explain from `reason`, `initialAmount` and `undiscountedCashFlows` why no effective rate exists (`rate_below_zero`: the initial amount is above the undiscounted cash flows; `rate_above_limit`: it is below their present value at 100 % a period) and quote no schedule figures.”
- (b) “Otherwise quote `initialAmount` as price plus transaction costs, `interestAdjustment` as that amount minus the face value (negative is a discount, positive a premium), and `effectiveRatePercent` as the exact rate shown to four places.”
- (c) “Walk through `scheduleExcerpt` (rows 1, 2 and the last of `scheduleRows`): each closing balance is the present value of the remaining cash flows rounded to the cent, interest income is closing minus opening plus coupon, so the last closing equals the face value with no balancing figure.”
- (d) “Quote `totalInterestIncome` and the `entries` in order; when `couponCash` is 0.00 there is no coupon entry.”

- **FA15-1**
  - 状态 精确相等 · 输入 `atPar`（`fa15-debt-investment-contrasts.ts:67`）
    - 状态证明：`initialAmount` 100000.00 = 面值，`interestAdjustment` 0.00。
    - 出站实际：固定句 (b)。“that amount minus the face value” 在 0 时引用 0.00，没有断言折价或溢价。
    - 演示中：“入账金额等于面值，没有利息调整。”
    - 演示英：“It equals face value: no interest adjustment.”
    - 真。
- **FA15-2**
  - 状态 精确相等 · 输入：`atPar` 改 `price "99000.00"`、`transactionCosts "1000.00"`
    - 状态证明：`initialAmount` 100000.00 = 面值，`interestAdjustment` 0.00，价款 99000.00 ≠ 面值。
    - 演示中：“初始入账金额是价款 99000.00 元加交易费用 1000.00 元，为 100000.00 元…入账金额等于面值，没有利息调整。按面值购入，实际利率 4.0000 % 等于票面利率”。
    - 演示英：“Initial amount: price 99000.00 plus costs 1000.00 = 100000.00; … Bought at par, the effective rate 4.0000 % equals the coupon rate.”
    - 假：价款 99000.00 低于面值 100000.00，并不是“按面值购入”。只是入账金额（含交易费用）恰好等于面值。
  - 反向情况（第 1 轮脚本输出）：`price "100000.00"`、`transactionCosts "1000.00"` 时，演示写“溢价购入，实际利率 3.7768 % 低于票面利率 4.00 %”，而实际是按面值买入，利息调整来自交易费用。
  - 判据：正确说法是“价款低于面值，加上交易费用后入账金额恰好等于面值，故无利息调整、实际利率等于票面利率”（CAS 22 初始计量：交易费用计入初始确认金额）。
- **FA15-3**
  - 状态 从未产生 + 精确相等（同一输入同时处在两个状态）· 输入 `smallLong`（`:189`）
    - 状态证明：面值 0.01、票面利率 20.00 %、60 期；`couponCash` 0.00（从未产生）；`initialAmount` 0.01 = 面值、`interestAdjustment` 0.00（精确相等）；steps = [initialRecognition]。
    - 演示中：“按面值购入，实际利率 0.0000 % 等于票面利率…零息债券每期没有票面利息，利息收入全部计入摊余成本，所以没有收取利息的分录。”
    - 演示英：“Bought at par, the effective rate 0.0000 % equals the coupon rate. … With no coupon, income adds to amortised cost: there is no cash-collection entry.”
    - 假：
      - 票面利率是 20.00 %，不是零息债券；
      - 实际利率 0.0000 % 不等于票面利率 20 %；
      - 实际原因是每期票面利息 0.002 元舍入到分为 0.00。
  - 真正的零息债券 `zeroCoupon`（`:90`，`couponRatePercent` 0.00）下，演示“零息债券每期没有票面利息…”为真。
- **FA15-4**
  - 拒绝的两个取值不是前提缺失状态，只作对照（第 1 轮脚本输出）：
    - `belowZero`（`fa15-debt-investment-limits.ts:23`），演示中：“初始入账金额 120000.01 元高于未折现的现金流合计 120000.00 元：收回的钱比付出的少，实际利率为负，本页不计算。”
    - `aboveLimit`（`:34`），演示中：“…实际利率超过每期 100%，本页不计算。”
  - 状态 精确相等 · 输入 `zeroRate`（`fa15-debt-investment-contrasts.ts:124`）
    - 状态证明：`status` "ok"，`initialAmount` 120000.00 = 未折现合计，`effectiveRatePercent` 0.0000。
    - 出站实际：固定句 (a)。`status` 不是 `invalid`，该条件句不触发，按 (b)(c) 正常讲解。
    - 演示中：“溢价购入，实际利率 0.0000 % 低于票面利率 4.00 %：每期利息收入低于票面利息，差额逐期冲减利息调整。第 1 期利息收入 0.00 元…合计利息收入 0.00 元。”
    - 演示英：“Bought at a premium, the effective rate 0.0000 % is below the coupon rate 4.00 % … total 0.00.”
    - 真：不拒绝，利率为 0 是边界内的合法结果。
- **FA15-5**
  - 状态 从未产生 · 输入 `atPar`
    - 状态证明：`transactionCosts` "0"。
    - 端只有演示。
    - 演示中：“初始入账金额是价款 100000.00 元加交易费用 0 元，为 100000.00 元——交易费用计入投资成本。”
    - 演示英：“Initial amount: price 100000.00 plus costs 0 = 100000.00; transaction costs are part of the investment's cost.”
    - 真。
  - 判据：
    - 有交易费用时，正确说法是“交易费用计入初始确认金额”。
    - 没有交易费用时，正确说法相同，入账金额就是价款。初始分录只有一笔，金额已经包含交易费用，处理方式不变（CAS 22 初始计量）。
- **FA15-6**
  - 状态 从未产生 · 输入 `zeroCoupon`（`:90`）
    - 状态证明：`couponCash` 0.00，steps = [initialRecognition, firstInterest]，没有 firstCoupon。
    - 出站实际：固定句 (d)“…when `couponCash` is 0.00 there is no coupon entry.”
    - 真。
  - 状态 从未产生 · 输入 `smallLong`
    - 状态证明：`couponCash` 0.00，steps = [initialRecognition]。
    - 出站实际：固定句 (d)。
    - 真。
  - 判据：
    - 真零息时，正确说法是“没有收取票面利息的分录”。
    - 舍入为 0 时，正确说法相同（这时分录表里也没有收息分录）。
    - 两者含义相同。
- **FA15-7**（第二轮新增）
  - 状态 不适用 · 输入：样例改 `periods "1"`
    - 状态证明：`scheduleRows` 1，`scheduleExcerpt` 只有 `period` 1。
    - 出站实际：固定句 (c)“Walk through `scheduleExcerpt` (rows 1, 2 and the last of `scheduleRows`): …”。
    - 假：指令要求讲解第 2 行，但只有 1 行，也没有单期出口。
    - 演示不在端列，仅作参考：演示中“第 1 期利息收入 309000.00 元，第 1 期 309000.00 元”，只是重复引用，没有断言不存在的行。
  - 判据：
    - 正确说法是“只有一期，第 1 期即到期期”。
    - 分类：与 FA14-6 相同，在不适用状态下指令指名一个不存在的对象，归 P1。
  - FA-16 的出站没有“rows 1, 2”这类行号假定（`fvoci-debt.ts:65`），所以不另列。

---

#### FA-16 其他债权投资 · `fvociDebt`

- 出站：
  - 固定指令在 `packages/core/src/application/ai-interpret-scopes/fvoci-debt.ts:59–73`。
  - claims 钩子：无。
- 判定：没有 `xxxClaims` 函数，判断写在演示文件里：
  - `dippedMidway`：`demo-ai-fvoci-debt.ts:22`；
  - `Number(totalGain) === 0`：`:39`；
  - `reversed`：`:43`；
  - 拒绝时复用 `demoDebtInvestment`：`:66`。
- 演示：`packages/infra/src/demo-ai-fvoci-debt.ts`。
- 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA16-1 | “出售价款等于摊余成本 X 元（如持有至到期按面值收回），累计其他综合收益为 0，总收益为 0，没有转出分录” / 转出句（负数时“方向相反”） | 演示 | `totalGain === 0`（`:39`）；`reversed`（`:43`） | 不可能 | 可能（持有至到期） | 可能（提前出售，价款恰好等于摊余成本） | 不可能 | N（已区分） |
| FA16-2 | “`ociReclassified` moved to investment income … a negative amount reverses the entry” | 出站 | 固定句（`fvoci-debt.ts:69–71`） | 不可能 | 可能 | 可能 | 不可能 | P2 |
| FA16-3 | “中途累计为负不影响总收益…” | 演示 | `dippedMidway`（`:22`），只在为真时追加一句 | 不可能 | 可能（中途从未为负） | 不可能 | 可能（处置期为第 1 期，没有中途） | N（已区分） |
| FA16-4 | “处置日先按价款 X 元重估，变动 0.00 元” / 出站 “revalued to the sale price” | 出站、演示 | 句子固定（`:30`；`fvoci-debt.ts:67–68`） | 不可能 | 可能（处置期变动为 0） | 不可能 | 不可能 | N（共享事实） |

**复现与判据**：

FA-16 出站固定句（固定文本，与输入无关；无 claims 钩子）：

- (a) “The last row is the disposal period, revalued to the sale price before derecognition.”
- (b) “From `disposal`, quote `carryingAmount` as the price, `ociReclassified` moved to investment income and `totalGain` as price minus `amortisedCost`, independent of earlier fair values; a negative amount reverses the entry.”

- **FA16-1**
  - 状态 从未产生 · 输入 `heldToMaturity`（`fa16-fvoci-debt-contrasts.ts:83`）
    - 状态证明：`disposal.period` 5，`price` = `amortisedCost` 1250000.00，`ociReclassified` 0.00，`totalGain` 0.00；steps 没有 ociReclassification。
    - 演示中：“出售价款等于摊余成本 1250000.00 元（如持有至到期按面值收回），累计其他综合收益为 0，总收益为 0，没有转出分录。”
    - 演示英：“The price equals amortised cost 1250000.00 (as when held to maturity): nothing accumulated in OCI, a total gain of 0 and no reclassification entry.”
    - 真。
  - 状态 精确相等 · 输入 `atAmortisedCost`（`:110`）
    - 状态证明：`disposal.period` 3，`price` = `amortisedCost` 1135548.91，`ociReclassified` 0.00，`totalGain` 0.00；steps 没有 ociReclassification。
    - 演示中：“出售价款等于摊余成本 1135548.91 元（如持有至到期按面值收回），累计其他综合收益为 0，总收益为 0，没有转出分录。”（括号是举例，不是断言。）
    - 演示英：“The price equals amortised cost 1135548.91 (as when held to maturity): … no reclassification entry.”
    - 真，与 `fvoci-debt-figures.ts:157–160` 一致（金额为 0 时省略转出分录）。
  - 负数分支 `zeroFairValue` 不是前提缺失状态，只作对照：演示写“（累计为负，方向相反：借投资收益、贷其他综合收益）”，为真（第 1 轮脚本输出）。
- **FA16-2**
  - 状态 从未产生 · 输入 `heldToMaturity`
    - 状态证明：`ociReclassified` 0.00，steps 没有 ociReclassification。
    - 出站实际：固定句 (b)。
    - 按金额算为真，但不存在转出分录。
  - 状态 精确相等 · 输入 `atAmortisedCost`
    - 状态证明：同上，`ociReclassified` 0.00，steps 没有 ociReclassification。
    - 出站实际：固定句 (b)。
    - 按金额算为真，但不存在转出分录。
  - 为什么不归 P1：
    - 指令要求引用 `ociReclassified` 的金额（0.00），算术上为真；
    - 不要求解释原因、驱动或方向（“a negative amount reverses the entry”是条件句，0 时不触发）；
    - 规则 1 不适用。
  - 判据：
    - 累计额不为 0 时，正确说法是“将累计其他综合收益转入投资收益”（CAS 22；CPA《会计》金融资产章）。
    - 累计额为 0 时，正确说法是“累计其他综合收益为 0，无转出分录”，即演示 `:41` 已采用的说法。
    - 处理方式不同（无分录），所以归 P2。
- **FA16-3**
  - 状态 从未产生 · 输入：样例（`fa16FvociDebt`）
    - 状态证明：摘录中 `accumulatedOci` 为 9046.81、14000.23、14451.09，中途从未为负。
    - 演示中/演示英：都不追加该句，原文为“处置日先按价款 1150000.00 元重估，变动 450.86 元，累计 14451.09 元。再把累计的 14451.09 元从其他综合收益转入投资收益…”。
    - 真。
  - 状态 不适用 · 输入 `soldAfterOne`（`:61`）
    - 状态证明：`scheduleRows` 1，`disposal.period` 1，没有中途期。
    - 演示中：“…处置日先按价款 1045000.00 元重估，变动 4046.81 元，累计 4046.81 元。再把累计的 4046.81 元从其他综合收益转入投资收益…”，不追加该句。
    - 演示英：“…at disposal the bond is first revalued to the price 1045000.00, a change of 4046.81, accumulated 4046.81. Then the accumulated 4046.81 moves from OCI to investment income…”
    - 真。
  - 对照：`negativeMidway`（`:43`）追加“中途累计为负不影响总收益：总收益只取决于出售价款与摊余成本。”，为真（第 1 轮脚本输出）。
  - 说明：`dippedMidway` 只看摘录中的行（1、2、最后一行），中间某行为负时不提。这属于沉默，不是错误论断。
- **FA16-4**
  - 状态 从未产生 · 输入 `atAmortisedCost`
    - 状态证明：处置期 `fairValueChange` 0.00；steps 没有 disposalFairValueChange（0 金额分录被省略）。
    - 出站实际：固定句 (a)“The last row is the disposal period, revalued to the sale price before derecognition.”
    - 演示中：“处置日先按价款 1135548.91 元重估，变动 0.00 元，累计 0.00 元。”
    - 演示英：“at disposal the bond is first revalued to the price 1135548.91, a change of 0.00, accumulated 0.00.”
    - 真。
  - 判据：
    - 有变动时，正确说法是“出售前按价款重估”。
    - 变动为 0 时，正确说法是“按价款重估，公允价值已等于价款，变动为 0”。
    - 两者含义相同：重估是计量步骤（公允价值取价款），不是对分录的断言；两端都没有说有一笔重估分录。

---

#### FA-17 交易性金融资产与其他权益工具投资 · `fairValueInvestment`

- 出站：
  - 固定指令在 `packages/core/src/application/ai-interpret-scopes/fair-value-investment.ts:60–73`。
  - claims 钩子：无。
- 判定：没有 `xxxClaims` 函数，判断写在演示文件里：
  - `fairValueRows === 0` 以及两列差额是否相等：`demo-ai-fair-value-investment.ts:24`、`:28`；
  - `fell`：`:32`；
  - `isZero(difference)`：`:50`；
  - `isZero(price)`：`:61`。
- 演示：`packages/infra/src/demo-ai-fair-value-investment.ts`。
- 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA17-1 | “交易费用 0.00 元：交易性金融资产冲减投资收益” / “FVTPL expenses them in investment income”；出站 “transaction costs (`transactionCostExpense`) reduce investment income” | 出站、演示 | 句子固定（`:17`；`fair-value-investment.ts:62–64`） | 不可能 | 可能（交易费用下限为 0，`contracts/fair-value-investment.ts:61`） | 不可能 | 不可能 | P2 |
| FA17-2 | “买入当期即卖出，没有期末公允价值；没有交易费用，两列…处置差额也相同” / “…两列处置差额不同，因为成本不同” | 演示 | `fairValueRows === 0` 以及差额是否相等（`:24`、`:28`） | 不可能 | 不可能 | 可能（交易费用为 0） | 可能（没有期末公允价值） | N（已区分） |
| FA17-3 | “公允价值下跌…减少” / “变动…计入” | 演示 | `fell`，按负号判断（`:32`） | 不可能 | 不可能 | 可能（累计变动恰好为 0） | 不可能 | N（共享事实） |
| FA17-4 | “现金股利 0.00 元两列都计入投资收益…FVOCI 权益损益合计 0.00 元，只有股利” / “Dividends of 0.00 are investment income in both columns … dividends only”；出站 “Dividends are investment income in both columns” | 出站、演示 | 句子固定（`:41–42`；`fair-value-investment.ts:67–68`） | 不可能 | 可能（股利下限为 0，`contracts/fair-value-investment.ts:19–20`） | 不可能 | 不可能 | P1 |
| FA17-5 | “出售价款等于账面价值，处置差额为 0.00 元…全部来自其他综合收益转入” | 演示 | `isZero(difference)`（`:50`） | 不可能 | 不可能 | 可能 | 不可能 | N（已区分） |
| FA17-6 | “出售价款为 0.00 元，两列处置分录都没有银行存款行” | 演示 | `isZero(price)`（`:61`） | 不可能 | 可能（价款下限为 0，`contracts/fair-value-investment.ts:21–22`） | 不可能 | 不可能 | N（已区分） |

**复现与判据**：

FA-17 出站固定句（固定文本，与输入无关；无 claims 钩子）：

- (a) “`fvtpl` is at fair value through profit or loss: transaction costs (`transactionCostExpense`) reduce investment income, each fair-value change is booked in profit or loss and `disposalGain` is investment income.”
- (b) “Dividends are investment income in both columns.”
- (c) “Quote each column's `profitOrLoss` and `profitOrLossDifference`, which equals `fvoci.retainedEarnings`; say that amount is `disposalDifference` plus `ociTransferred` and call only `ociTransferred` the OCI transferred.”

- **FA17-1**
  - 状态 从未产生 · 输入 `noCostsNoDividends`（`fa17-fair-value-investment-contrasts.ts:134`）
    - 状态证明：`fvtpl.transactionCostExpense` 0.00，`fvoci.initialAmount` 500000.00 = `fvtpl.initialAmount`。
    - 出站实际：固定句 (a)。
    - 演示中：“交易费用 0.00 元：交易性金融资产冲减投资收益，FVOCI 权益计入成本，初始金额 500000.00 元。”
    - 演示英：“Transaction costs of 0.00: FVTPL expenses them in investment income; FVOCI equity adds them to cost, 500000.00.”
    - 按金额算为真，但费用行金额为 0（`fair-value-investment-figures.ts:94`）。
  - 状态 从未产生 · 输入：`soldAtOnce` 改 `transactionCosts "0.00"`
    - 状态证明：`transactionCostExpense` 0.00。
    - 出站实际：固定句 (a)。
    - 演示中/演示英：与上一项开头句相同（“交易费用 0.00 元：交易性金融资产冲减投资收益…” / “Transaction costs of 0.00: FVTPL expenses them in investment income…”）。
  - 为什么不归 P1：
    - 出站 (a) 是处理规则，带字段引用，不要求解释原因；
    - 演示写出 0.00，算术上为真；
    - 规则 1 不适用。
  - 判据：
    - 有交易费用时，正确说法是“FVTPL 的交易费用借记投资收益”（CAS 22 初始计量；CPA《会计》金融资产章）。
    - 没有交易费用时，正确说法是“本例无交易费用，FVTPL 不确认费用，两列初始金额相同”。对照组 `noCostsNoDividends` 的注释正是“both columns' changes are equal”。
    - 两者处理不同，所以归 P2。
- **FA17-2**
  - 状态 不适用 · 输入 `soldAtOnce`（`:88`）
    - 状态证明：`fairValueRows` 0，`fvtpl.disposalGain` 10000.00 ≠ `fvoci.disposalDifference` 8000.00。
    - 演示中：“买入当期即卖出，没有期末公允价值；两列处置差额不同，因为成本不同：交易性金融资产 10000.00 元按买价算，FVOCI 权益 8000.00 元按含交易费用的成本算。”
    - 演示英：“Sold in the period of purchase, so no fair value is measured; the disposal differences differ because cost differs: FVTPL 10000.00 against the price paid, FVOCI 8000.00 against cost including transaction costs.”
    - 真。
  - 状态 精确相等 · 输入：`soldAtOnce` 改 `transactionCosts "0.00"`
    - 状态证明：`fairValueRows` 0，两列处置差额都是 10000.00。
    - 演示中：“买入当期即卖出，没有期末公允价值；没有交易费用，两列成本相同，处置差额也相同：10000.00 元”。
    - 演示英：“with no transaction costs both columns have the same cost and the same disposal difference, 10000.00”。
    - 真。
- **FA17-3**
  - 状态 精确相等 · 输入：样例改 `fairValues ["510000.00","500000.00"]`
    - 状态证明：`fvtpl.fairValueChangeTotal` 0.00（`fvoci.ociTotal` -2000.00）。
    - 演示中：“公允价值变动：交易性金融资产累计 0.00 元计入当期损益，FVOCI 权益累计 -2000.00 元计入其他综合收益。”
    - 演示英：“Fair value changed: FVTPL books 0.00 in profit or loss, FVOCI equity -2000.00 in OCI.”
    - 真。
  - 判据：
    - 有变动时，正确说法是“FVTPL 的公允价值变动计入当期损益”。
    - 累计为 0 时，正确说法相同，累计额为 0：各期变动仍然逐期入账，只是合计为 0。
    - “变动”一词对 0 成立，没有误称“上涨”。
- **FA17-4**（第二轮由 P2 改为 P1）
  - 状态 从未产生 · 输入 `noCostsNoDividends`
    - 状态证明：`fvtpl.dividendIncome` 0.00，`fvoci.profitOrLoss` 0.00。
    - 出站实际：固定句 (b)“Dividends are investment income in both columns.”
    - 演示中：“现金股利 0.00 元两列都计入投资收益。…FVOCI 权益损益合计 0.00 元，只有股利；两列损益相差 60000.00 元。”
    - 演示英：“Dividends of 0.00 are investment income in both columns. … FVOCI equity's profit or loss is 0.00, dividends only; the difference is 60000.00.”
    - 假：“只有股利 / dividends only”把股利说成 FVOCI 权益损益的唯一来源，但本例没有股利，损益为 0 并不来自股利。
  - 状态 从未产生 · 输入 `soldAtOnce`（股利 0）
    - 状态证明：`dividendIncome` 0.00，`fvoci.profitOrLoss` 0.00。
    - 出站实际：固定句 (b)。
    - 演示中：“现金股利 0.00 元两列都计入投资收益。…FVOCI 权益损益合计 0.00 元，只有股利；两列损益相差 8000.00 元。”
    - 演示英：“…FVOCI equity's profit or loss is 0.00, dividends only; the difference is 8000.00.”
    - 假，理由同上。
  - 判据：
    - 有股利时，正确说法是“两列股利都计入投资收益，FVOCI 权益的损益只有股利”（CAS 22 股利收入确认）。
    - 没有股利时，正确说法是“本例无现金股利，无股利分录，FVOCI 权益本期没有损益”。
  - 分类：
    - 出站 (b) 和演示首句是不带因果的处理规则；单看它们，按 P2 处理。
    - 但演示的“只有股利 / dividends only”在没有股利时陈述了一个不存在的损益驱动，而且 `:41–42` 没有分支出口，符合规则 1，整行归 P1。
    - 第一轮认为“只有股利”在 0 时仍成立，这个理由在规则 1 下不成立。
- **FA17-5**
  - 状态 精确相等 · 输入 `atCarryingAmount`（`:192`）
    - 状态证明：`fvoci.disposalDifference` 0.00，`fvtpl.disposalGain` 0.00。
    - 演示中：“出售价款等于账面价值，处置差额为 0.00 元，计入留存收益合计 13000.00 元全部来自其他综合收益转入 13000.00 元，不进损益。”
    - 演示英：“The price equals the carrying amount, so the disposal difference is 0.00; the retained earnings total 13000.00 is all OCI transferred 13000.00, never profit or loss.”
    - 真。同一输入下 FVTPL 句“处置收益 0.00 元计入投资收益”只是引用金额。
- **FA17-6**
  - 状态 从未产生 · 输入：样例改 `disposalPrice "0.00"`
    - 状态证明：`disposalPrice` 0.00，`fvtpl.disposalGain` -515000.00。
    - 演示中：“出售价款为 0.00 元，两列处置分录都没有银行存款行。”
    - 演示英：“The price is 0.00, so neither disposal entry has a bank line.”
    - 真，处置分录按非零行列示。

出站中 “Walk through `excerpt` of `fairValueRows` periods” 在 0 行时没有断言任何关系，也没有指名第几行。除上表外，FA-17 没有其他有条件论断。

---

#### FA-18 预期信用损失（三阶段）· `expectedCreditLoss`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/expected-credit-loss.ts:60–74`；claims 钩子：无（scope 条目只有 `refusal: () => undefined`，`:82`）
- 判定：无 `xxxClaims()`；分支取自结果字段：`status`/`reason`（`rate_below_zero` | `rate_above_limit`，`packages/core/src/contracts/effective-interest.ts:67`，`:78` 严格大于未折现合计才拒绝）、行字段 `interestBasis`（grossAmount/amortisedCost）、`impairment` 符号、`allowanceUnwinding` 是否为 0
- 演示：`packages/infra/src/demo-ai-expected-credit-loss.ts`（拒绝 `:18–25`，计息基础 `:38`，准备句 `:51–58`，摊余成本段 `:61–68`，合计与提醒 `:71–82`）
- 页面判定位置：页面不调用判定函数（该范围没有判定函数）
- 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA18-1 | 无实际利率时“explain from `reason`”；演示“实际利率为负 / 超出上限，本页不计算减值” | 出站 `:62–63`、演示 `:18–25` | `reason` 枚举 `rate_below_zero`/`rate_above_limit`（`effective-interest.ts:67,78`） | 不可能（必填字段，无可选输入） | 不可能（拒绝只看价款与现金流） | 可能（价款 = 未折现合计，利率恰为 0） | 不可能 | N（已区分） |
| FA18-2 | “after stage 3 interest is earned on the amortised cost…”；演示“第 1 期末判定为阶段 3，第 2 期才按摊余成本…计息” | 出站 `:65–67`、演示 `:38` | 行字段 `interestBasis` 枚举 grossAmount/amortisedCost | 不可能 | 可能（从未进入阶段 3） | 可能（利率 0 时利息 0） | 不可能 | N（已区分） |
| FA18-3 | 演示“所以本期只计提 0.00 元” / “this period charges only 0.00”；出站“a negative `impairment` is a reversal” | 演示 `:51–58`、出站 `:67–70` | `reversal = negative(impairment)`（`:53`），0 落入“计提” | 不可能 | 可能（本期无减值计提） | 可能（未确认利息恰等于预期损失增加额） | 不可能 | **P1** |
| FA18-4 | 演示“预期信用损失不变也有转回 X 元” | 演示 `:55,57–58` | `kept = expectedLoss === opening`（字符串比较） | 不可能 | 可能（利率 0，无未确认利息，整句不出） | 可能（E 不变） | 不可能 | P2 |
| FA18-5 | 演示“合计为负，是因为假设票面利息照常收到…应重新评估预期信用损失” | 演示 `:71–82` | `reassess = summarised && negative(loss)`（`:79`） | 不可能 | 可能（合计 0） | 可能（合计恰为 0） | 不可能 | N（共享事实） |

无其他有条件论断（其余固定指令只规定怎样解释）。

**复现与判据**：
- FA18-1
  - 状态 精确相等 · 输入 `FA18-1 精确相等 · rateExactlyZero`（`{"faceValue":"1250000.00","couponRatePercent":"4.72","periods":"5","price":"1540000.00","transactionCosts":"5000.00",…}`）— 状态证明：价款 1540000.00 + 费用 5000.00 = 票面利息 59000.00 × 5 + 面值 1250000.00 = 1545000.00，利率恰为 0、未拒绝 · 出站实际：“When `status` is `invalid`, explain from `reason` that no effective rate exists and quote no figures.”（固定文本，与输入无关；本范围无钩子）· 演示中：“…第 1 期末为阶段 1，预期信用损失 0.00 元。合计：利息收入 0.00 元，信用减值损失 0.00 元，期末损失准备 0.00 元。” · 演示英：“…At the end of period 1 the stage is 1 and expected losses are 0.00. Totals: interest income 0.00, credit impairment losses 0.00, closing loss allowance 0.00.” · 页面：不适用 · 真（利率 0 有效，不出拒绝句）。
  - 对照（第 1 轮脚本输出）`rateBelowZero`（价款 1540000.01）演示中：“初始入账金额高于未折现的现金流合计，实际利率为负，本页不计算减值。” · 判据：只有严格大于才拒绝，两状态各自措辞 → N（已区分）。
- FA18-2
  - 状态 从未产生 · 输入 `FA18-2 从未产生 · stageOneOnly` — 状态证明：四次评估均为 `"stage":"1"` · 出站实际：“Each period's `interestBasis` follows the stage at the end of the period before: after stage 3 interest is earned on the amortised cost `interestBasisAmount`, so it changes only from the next period.”（固定文本，与输入无关；无钩子）· 演示中：“…第 1 期末为阶段 1，预期信用损失 8000.00 元。合计：利息收入 426050.65 元，信用减值损失 0.00 元，期末损失准备 0.00 元。”（无阶段 3 句）· 演示英：平行文本，同样无阶段 3 句 · 页面：不适用 · 真（固定句是条件句“after stage 3”，此状态无对应行）。
  - 状态 精确相等 · 输入 `FA18-2 精确相等 · FA18-4 从未产生 · rateZero twoStageThree` — 状态证明：价款同 FA18-1 利率 0，评估两期均为阶段 3 · 出站实际：同上固定句 · 演示中：“第 1 期末判定为阶段 3，第 2 期才按摊余成本 1186000.00 元计息，利息收入 0.00 元。…合计：利息收入 0.00 元，信用减值损失 300000.00 元，期末损失准备 300000.00 元。” · 演示英：“Stage 3 was assessed at the end of period 1, so period 2 earns interest on amortised cost 1186000.00: 0.00.” · 页面：不适用 · 真（IFRS 9 5.4.1(b) / CAS 22 第 39 条）→ N（已区分）。
- FA18-3
  - 状态 从未产生 · 输入 `FA18-3 从未产生 · stage 1 E unchanged (impairment 0, no unwinding)` — 状态证明：两期阶段 1，E 1000.00 → 1000.00，第 2 期 impairment 0 且无未确认利息 · 出站实际：“`allowanceUnwinding` is interest at the gross amount not recognised, added to the allowance, so `impairment` plus `allowanceUnwinding` takes the allowance from the last period's `expectedLoss` to this one's; a negative `impairment` is a reversal.”（固定文本，与输入无关；无钩子）· 演示中：“第 1 期末为阶段 1，预期信用损失 1000.00 元。合计：利息收入 203999.77 元，信用减值损失 1000.00 元，期末损失准备 1000.00 元。”（演示不逐期展开第 2 期，不出“计提”句）· 演示英：平行文本 · 页面：不适用 · 真（该论断未发出）。
  - 状态 精确相等 · 输入 `FA18-3 精确相等 · impairmentExactlyZero` — 状态证明：阶段 3，E 300000.00 → 329985.95，增加额恰等于未确认利息 29985.95，impairment = 0.00 · 出站实际：同上固定句 · 演示中：“少确认的 29985.95 元计入损失准备，所以本期只计提 0.00 元，准备 300000.00 + 29985.95 + 0.00 = 329985.95 元。” · 演示英：“The 29985.95 not recognised goes to the allowance, so this period charges only 0.00: 300000.00 + 29985.95 + 0.00 = 329985.95.” · 页面：不适用 · 假（方向）：本期既无计提也无转回，演示却给出“计提”方向（`reversal = negative(impairment)`，0 并入计提），出站也只为负数给出“reversal”的讲法、没有为 0 给出出口。
  - 判据：精确相等的正确讲法是“未确认利息 29985.95 元恰好使准备达到预期信用损失，本期无需计提或转回减值”（IFRS 9 5.5.8：调整额为 0 即不确认减值利得或损失）。演示端陈述了此状态不存在的方向（计提），且两端都没有“为 0 时不说计提/转回”的出口 → **P1**（第 2 轮按 P1 口径（第三部分）由 P2 改判）。
- FA18-4
  - 状态 从未产生 · 输入 `FA18-2 精确相等 · FA18-4 从未产生 · rateZero twoStageThree` — 状态证明：利率 0，`allowanceUnwinding` 为 0 · 演示中：“第 1 期末判定为阶段 3，第 2 期才按摊余成本 1186000.00 元计息，利息收入 0.00 元。合计：…期末损失准备 300000.00 元。”（`:66` `isZero` 跳过整段准备句）· 演示英：同样无准备句 · 页面：不适用 · 真。
  - 状态 精确相等 · 输入 `FA18-4 精确相等 · twoStageThree` — 状态证明：E 300000.00 → 300000.00 · 演示中：“…所以本期只转回 29985.95 元，准备 300000.00 + 29985.95 − 29985.95 = 300000.00 元。预期信用损失不变也有转回 29985.95 元，它抵消计入准备的差额。” · 演示英：“…so this period reverses only 29985.95: … Expected losses are unchanged, yet 29985.95 is reversed to offset the amount added to the allowance.” · 页面：不适用 · 真。
  - 状态 精确相等 · 输入 `FA18-4 精确相等 · twoStageThree spelled 300000` — 状态证明：同一经济状态，E 写作 `"300000"`（schema 接受）· 演示中：“…所以本期只转回 29985.95 元，准备 300000 + 29985.95 − 29985.95 = 300000.00 元。”（无“不变也有转回”句）· 演示英：同样缺 “Expected losses are unchanged…” · 页面：不适用 · 不假，但说明丢失。
  - 判据：E 不变仍有转回的原因（抵消计入准备的未确认利息）应始终说明；按书写形式丢失说明，但未陈述任何不存在的关系或方向 → P2。
- FA18-5
  - 状态 从未产生 · 输入 `FA18-5 从未产生 · summarised, no loss ever`（15 期，14 次评估 E 均 0.00）· 演示中：“合计：利息收入 1050481.73 元，信用减值损失 0.00 元，期末损失准备 0.00 元。”（无“重新评估”句）· 演示英：“Totals: interest income 1050481.73, credit impairment losses 0.00, closing loss allowance 0.00.” · 页面：不适用 · 真。
  - 状态 精确相等 · 输入 `FA18-5 精确相等 · summarised, charge 1000.00 then reversal 1000.00 (total 0)` · 演示中、演示英：与上一用例同句，无“重新评估”句 · 页面：不适用 · 真。
  - 对照（第 1 轮脚本输出）`summarisedNegative` 演示中：“…信用减值损失 -269192.49 元…合计为负，是因为假设票面利息照常收到…实际收到利息时，应重新评估预期信用损失。” · 判据：合计为 0 时没有可解释的负数，无需提醒 → N（共享事实）。

---

#### FA-19 可转换公司债券 · `bondPayable`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/bond-payable.ts:63–81`；claims 钩子：有（`:125`，由 `allowedClaims` `:101` 拼接 `issueSide :83–87`、`conversionSide :88–93`、`refusedEquity :94–98`）
- 判定：`bondPayableClaims`（`packages/core/src/contracts/bond-payable.ts:153–165`，取值 `equity` zero/negative/positive，`interestAdjustment` / `interestAdjustmentAtConversion` 各为 debit/credit/none）
- 演示：`packages/infra/src/demo-ai-bond-payable.ts`（发行方向 `:41`/`:48`，利息句 `:63–67`，转股方向 `:81`）
- 页面判定位置：`packages/web/src/financial-instruments/bond-payable-result.tsx:98`（拒绝时 `equity`）、`:124`（全部 claims，`:128` 发行方向、`:137` 转股方向经 `sided()` `:22–26`），共用同一判定
- 页面：FA19-1、FA19-4、FA19-5 共用判定（见各行）；FA19-2、FA19-3、FA19-6、FA19-7 不适用（页面不就这些论断调用判定；静态文案由 AUDIT-01 盘点）
- 任务书步骤 4：修订 `294e22e` 已含 FA-19-FIX #899 → 演示“已摊完”标“已修”，合并 SHA `294e22e`；A7 回放 `git grep` 命中 1 处，仅 `packages/core/src/textbook/fa19-bond-payable-contrasts.ts:38` 注释。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA19-1 | 原“fully amortised”→ 现“At conversion no interest adjustment remains.” | 出站 `:88–93`（none `:92`）、页面 `:137` | `interestAdjustmentAtConversion` none | 不可能 | 可能（发行时就没有） | 可能（转股时恰好摊完） | 不可能 | F（#897 `c9970e3`） |
| FA19-2 | 原“已摊完 / fully amortised”→ 现“转股时无剩余利息调整 / no interest adjustment remains at conversion” | 演示 `:81` | 同上 none | 不可能 | 可能 | 可能 | 不可能 | F（FA-19-FIX #899，已修，`294e22e`） |
| FA19-3 | 出站“the difference amortises `interestAdjustment`”；演示“差额 0.00 元摊销利息调整 / the 0.00 difference amortises the adjustment” | 出站 `:71–72`、演示 `:66–67` | 固定句，不看 `interestAdjustment` none；演示只在费用与票面都为 0 时换句（`:63–64`） | 不可能 | **可能（票面利率 = 市场利率，利息调整从未产生）** | 可能（费用 = 票面，差额 0） | 可能（无利息调整可摊） | **P1** |
| FA19-4 | 发行时方向：debit / credit:“liability is above the face” / none:“no initial interest adjustment” | 出站 `:83–87`、演示 `:41,48`、页面 `:128` | `interestAdjustment` debit/credit/none | 不可能 | 可能 | 可能（负债 = 面值） | 不可能 | N（已区分） |
| FA19-5 | 权益成分 zero：“like an ordinary bond” / negative：“the split fails” | 出站 `:94–98`、演示、页面 `:98` | `equity` zero/negative/positive | 不可能 | 可能（无权益成分） | 可能（价款 = 负债成分） | 不可能 | N（已区分） |
| FA19-6 | “the rest is `capitalReserve`”；演示“其余 0.00 元计入资本公积—股本溢价” | 出站 `:76–77`、演示 | 固定句（股本 ≤ 账面 + 权益，否则拒绝） | 不可能 | 可能 | 可能（股本恰等于两者之和） | 不可能 | N（共享事实） |
| FA19-7 | 演示“第 1 期利息费用与票面利息都为 0，所以没有利息分录” | 演示 `:63–64` | 费用与票面均为 0 | 不可能 | 可能 | 可能 | 不可能 | N（共享事实） |

**复现与判据**：
- FA19-1
  - 状态 从未产生 · 输入 `couponAtMarket`（`fa19-bond-payable-contrasts.ts:60`；`{"faceValue":"100000.00","couponRatePercent":"5.00","marketRatePercent":"5.00","proceeds":"105000.00","conversionPeriod":"2",…}`）— 状态证明：票面 = 市场利率，负债成分 = 面值，利息调整从发行起即为 none · 出站实际：钩子“Claims allowed for this result: There is no initial interest adjustment: the liability equals the face. At conversion no interest adjustment remains.” · 页面：`bond-payable-result.tsx:137` `sided(…, "none")` → `:23` 只显示“0.00”（无借/贷方文字）；页面实际渲染转 QA（输入 couponAtMarket）· 真。
  - 状态 精确相等 · 输入 `atMaturity`（`fa19-bond-payable-contrasts.ts:39`；票面 2.00%、市场 5.00%，第 5 期末转股）— 状态证明：发行时借方 12988.43，转股时恰好摊完 · 出站实际：“…The initial `interestAdjustment` is a debit. At conversion no interest adjustment remains.” · 页面：同上 `:137` → `:23`“0.00”；页面实际渲染转 QA（输入 atMaturity）· 真 → F（修复确认）。
- FA19-2
  - 状态 从未产生 · 输入 `couponAtMarket`（同上）· 演示中：“…第 2 期末转股，摊余成本 100000.00 元：结转面值，转股时无剩余利息调整，…” · 演示英：“…no interest adjustment remains at conversion…” · 真。
  - 状态 精确相等 · 输入 `atMaturity`（同上）· 演示中：“…第 5 期末转股，摊余成本 100000.00 元：结转面值，转股时无剩余利息调整，…” · 演示英：“…no interest adjustment remains at conversion…” · 真；A7 回放仅剩 `fa19-bond-payable-contrasts.ts:38` 注释（非 ✦ 文本）→ F（已修）。
- FA19-3（一个输入同时处于三个状态）
  - 状态 从未产生 + 精确相等 + 不适用 · 输入 `couponAtMarket`（同上）— 状态证明：票面 5.00% = 市场 5.00%，`interestAdjustment` none（从未产生、无可摊对象），第 1 期费用 5000.00 = 票面 5000.00（差额精确为 0）· 出站实际：“…interest expense is the exact opening amortised cost times the market rate, not the coupon, and the difference amortises `interestAdjustment`; name its side only as listed at the end of this instruction.”（固定文本，与输入无关）+ 钩子“There is no initial interest adjustment: the liability equals the face. At conversion no interest adjustment remains.” · 演示中：“负债成分等于面值，没有利息调整。…第 1 期利息费用 5000.00 元，票面利息 5000.00 元，差额 0.00 元摊销利息调整。” · 演示英：“No interest adjustment. … period 1 expense 5000.00, coupon 5000.00; the 0.00 difference amortises the adjustment.” · 页面：不适用 · 假：同一段先说没有利息调整，又说差额在摊销利息调整——摊销不存在的对象；出站固定句无条件要求说差额摊销 `interestAdjustment`，钩子只为“方向”给出口，没有“无利息调整时不说摊销”的出口 → **P1**。
  - 另一输入 `reserveExactlyZero`（同一利率组合，股本 105000.00）演示中同样出现“差额 0.00 元摊销利息调整”；`smallest`（费用与票面都为 0）走 `:63–64` 换句，不触发。
- FA19-4
  - 状态 从未产生 + 精确相等 · 输入 `couponAtMarket`（同上；负债成分恰等于面值，故利息调整从未产生）· 出站实际：钩子“There is no initial interest adjustment: the liability equals the face.” · 演示中：“负债成分等于面值，没有利息调整。” · 演示英：“No interest adjustment.” · 页面：`:128` `sided(…, "none")` → `:23`“0.00”；借/贷方时为 `bond-payable-labels.ts:56`“借方 {amount}” / `:57`“贷方 {amount}”；页面实际渲染转 QA（输入 couponAtMarket）· 真。
  - 对照（第 1 轮脚本输出）`sample` 出站“The initial `interestAdjustment` is a debit.”、`premium` 演示“负债成分高于面值，初始利息调整 4329.48 元在贷方。” · 均真 → N（已区分）。
- FA19-5
  - 状态 从未产生 + 精确相等 · 输入 `FA19-5 从未产生+精确相等 · refusal noEquity`（`proceeds` 87011.57 = 负债成分 87011.57）· 出站实际：钩子“There is no equity component: say it is like an ordinary bond without the conversion right.” · 演示中：“负债成分 87011.57 元等于发行价款 87011.57 元，没有权益成分：这相当于不附转换权的普通债券，与 FA-15 互为镜像。” · 演示英：“The liability component 87011.57 equals the proceeds 87011.57, so there is no equity component: this is an ordinary bond without the conversion right, the mirror of FA-15.” · 页面：`bond-payable-result.tsx:98` `bondPayableClaims(result).equity === "zero"` → `bond-payable-labels.ts:67–68`“没有权益成分：这相当于不附转换权的普通债券，按 FA-15 的镜像处理。”；页面实际渲染转 QA（输入 noEquity）· 真（IAS 32.31–32 / CAS 37）→ N（已区分）。
- FA19-6
  - 状态 从未产生 + 精确相等 · 输入 `FA19-6 从未产生+精确相等 · reserveExactlyZero`（`shareCapital` 105000.00 = 转股时账面 100000.00 + 权益成分 5000.00）· 出站实际：“At conversion the face, `interestAdjustmentAtConversion` and the equity component are carried out, `shareCapital` is credited and the rest is `capitalReserve`.”（固定文本，与输入无关）+ 钩子“There is no initial interest adjustment: the liability equals the face. At conversion no interest adjustment remains.” · 演示中：“贷记股本 105000.00 元，其余 0.00 元计入资本公积—股本溢价。” · 演示英：“share capital 105000.00, the rest 0.00 to capital reserve.” · 页面：不适用 · 真；判据：“全部转为股本，无股本溢价”与“其余 0.00 元计入资本公积”含义相同，未陈述不存在的关系 → N（共享事实）。
- FA19-7
  - 状态 从未产生 + 精确相等 · 输入 `FA19-7 从未产生+精确相等 · smallest`（面值 1.00，票面 0.00%，市场 0.01%）— 状态证明：第 1 期利息费用与票面利息舍入后均为 0 · 演示中：“负债成分等于面值，没有利息调整。第 1 期利息费用与票面利息都为 0，所以没有利息分录。” · 演示英：“No interest adjustment. In period 1 both the interest expense and the coupon are 0, so there is no interest entry.” · 页面：不适用 · 真 → N（共享事实）。

---

#### FA-20 固定资产折旧 · `fixedAssetDepreciation`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/fixed-asset-depreciation.ts:63–86`；claims 钩子：无
- 判定：无 `xxxClaims()`；分支取自 `switchYear`/`cappedYear`（`packages/core/src/contracts/fixed-asset-depreciation-calc.ts:81–103`，`switchYear = max(n − 1, 1)` `:89`，`cappedYear` `:96`）、`equalYears`（`fixed-asset-depreciation-figures.ts:100`）、`entry` 是否为 null、工作量是否用尽
- 演示：`packages/infra/src/demo-ai-fixed-asset-depreciation.ts`（工作量 `:19–32`，上限 `:48–54`，双倍余额 `:56–57`，等额 `:60–68`，无分录 `:88–93`）
- 页面判定位置：页面不调用判定函数；`packages/web/src/fixed-assets/fixed-asset-depreciation-result.tsx:29–34` 只显示 `switchYear`，`fixed-asset-depreciation-tables.tsx:67–69` 只按 `cappedYear`/`switchYear` 标行
- 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA20-1 | “前几年按期初账面净值 × 2 / 年限计提，不扣净残值 / early years charge the opening carrying amount × 2 / life” | 出站 `:69–72`、演示 `:56–57` | 固定句；`switchYear = max(n−1,1)` | 不可能 | 不可能 | 不可能 | **可能（n ≤ 2 时 switchYear = 1，不存在加倍计提年份）** | **P1** |
| FA20-2 | “1 年中每年折旧相等 / All 1 years are equal” | 出站 `:74`、演示 `:65–68` | `equalYears` 布尔 | 不可能 | 不可能 | 可能（各年相等） | 可能（只有 1 年，无可比年份） | **P1** |
| FA20-3 | 取到上限后仍说“从第 4 年起，剩余至多两年平均摊销期初账面净值减净残值” | 出站 `:71–73`、演示 `:56–57` | 固定句，不看 `cappedYear` | 不可能 | 可能（取上限后无余额可摊） | 可能（账面 = 残值，差为 0） | 不可能 | **P1** |
| FA20-4 | “第 3 年取到上限（账面净值降到净残值），之后折旧为 0” | 出站 `:70–71`、演示 `:48–54` | `cappedYear` null/年份 | 不可能 | 可能（不取上限 → null，不说） | 可能 | 不可能 | N（已区分） |
| FA20-5 | “第 1 年折旧为 0，所以没有首年分录 / 本期折旧为 0，所以本期不做分录” | 出站 `:76,83`、演示 `:88–93` | `entry` null | 不可能 | 可能 | 可能 | 不可能 | N（已区分） |
| FA20-6 | “预计总工作量已用尽，累计折旧等于应计折旧额” | 出站 `:81–82`、演示 `:19–32` | prior + period = total（整数比较） | 不可能 | 可能（本期 0 工作量） | 可能（恰好用尽） | 不可能 | N（共享事实） |

**复现与判据**（本范围无钩子，各用例出站 = 固定指令）：
- FA20-1
  - 状态 不适用 · 输入 `FA20-1 不适用 · FA20-2 不适用 · oneYear`（`fa20-fixed-asset-depreciation-contrasts.ts:32`；原值 5000.00，残值 500.00，1 年，双倍余额）— 状态证明：n = 1，switchYear = 1，没有任何一年按 × 2 / n 计提 · 出站实际：“Double declining charges the opening carrying amount times 2 / n without deducting the residual value, never below the residual value (`cappedYear` is the first year held there, after which it is 0); from `switchYear` the remaining at most two years share the opening amount less the residual value evenly…”（固定文本，与输入无关）· 演示中：“选中双倍余额递减法：前几年按期初账面净值 × 2 / 年限计提，不扣净残值。从第 1 年起，剩余至多两年平均摊销期初账面净值减净残值。1 年中每年折旧相等，均为 4500.00 元。” · 演示英：“Double declining is selected: early years charge the opening carrying amount × 2 / life without deducting the residual value. From year 1 the remaining at most two years share the opening amount less the residual value evenly. All 1 years are equal at 4500.00.” · 页面：不适用 · 假（× 2 / 1 将得 10000.00，实际 4500.00）。
  - 状态 不适用 · 输入 `FA20-1 不适用 · FA20-2 精确相等 · twoYears`（`:44`；原值 10000.00，残值 1000.00，2 年）— 状态证明：n = 2，switchYear = 1 · 出站实际：同上固定句 · 演示中：同上“前几年按期初账面净值 × 2 / 年限计提…从第 1 年起…”，“2 年中每年折旧相等，均为 4500.00 元。” · 演示英：“…early years charge the opening carrying amount × 2 / life… All 2 years are equal at 4500.00.” · 页面：不适用 · 假（× 2 / 2 将得 10000.00，实际第 1 年 4500.00）。
  - 判据：两端无条件陈述不存在的“前几年加倍计提”，无“switchYear = 1 时不说加倍计提”的出口 → **P1**。
- FA20-2
  - 状态 不适用 · 输入 `oneYear`（同上）— 状态证明：只有 1 年，无可比年份 · 出站实际：“Say the years are equal only when `equalYears` is true…”（固定文本，与输入无关）· 演示中：“1 年中每年折旧相等，均为 4500.00 元。” · 演示英：“All 1 years are equal at 4500.00.” · 页面：不适用 · 假（关系对象不存在）。
  - 状态 精确相等 · 输入 `twoYears`（同上）— 状态证明：两年均 4500.00 · 出站实际：同上固定句 · 演示中：“2 年中每年折旧相等，均为 4500.00 元。” · 演示英：“All 2 years are equal at 4500.00.” · 页面：不适用 · 真。
  - 判据：只有 1 年时演示陈述了不存在的“年间相等”关系；出站只说“equalYears 为 true 时才说相等”，`equalYears` 在 1 年时为 true，没有“只有 1 年时不作年间比较”的出口；正确讲法是“使用寿命 1 年，应计折旧额全部在第 1 年计提” → **P1**（第 2 轮由 P2 改判）。
- FA20-3（一个输入同时处于两个状态）
  - 状态 从未产生 + 精确相等 · 输入 `FA20-3 从未产生+精确相等 · FA20-4 精确相等 · capped`（`:56`；原值 100000.00，残值 30000.00，5 年）— 状态证明：第 3 年账面净值降到残值（期初账面净值减残值恰为 0），第 4、5 年无余额可摊 · 出站实际：同 FA20-1 固定句“…from `switchYear` the remaining at most two years share the opening amount less the residual value evenly…”（固定文本，与输入无关）· 演示中：“第 3 年取到上限（账面净值降到净残值），之后折旧为 0。从第 4 年起，剩余至多两年平均摊销期初账面净值减净残值。第 5 年（末年）折旧 0.00 元。” · 演示英：“Year 3 reaches the cap (the carrying amount is down to the residual value), and later years are 0. From year 4 the remaining at most two years share the opening amount less the residual value evenly. Year 5, the last, is 0.00.” · 页面：不适用 · 假（把不存在的剩余余额说成在末两年平分）。
  - 判据：已取上限时正确讲法是“账面净值已等于净残值，最后两年没有余额可摊、折旧为 0”；两端都陈述“平分剩余额”这一不存在的对象，出站没有“取上限后不说平分”的出口（同句“after which it is 0”只说折旧为 0，未撤回平分句）→ **P1**（第 2 轮由 P2 改判）。
- FA20-4
  - 状态 从未产生 · 输入 `FA20-4 从未产生 · sample (not capped)`（残值 4000.00）· 出站实际：“…never below the residual value (`cappedYear` is the first year held there, after which it is 0)…”（固定文本，与输入无关）· 演示中：“…不扣净残值。从第 4 年起，剩余至多两年平均摊销期初账面净值减净残值。第 5 年（末年）折旧 8800.00 元。”（无上限句）· 演示英：同样无 “reaches the cap” · 页面：不适用 · 真。
  - 状态 精确相等 · 输入 `capped`（同上）· 演示中：“第 3 年取到上限（账面净值降到净残值），之后折旧为 0。” · 演示英：“Year 3 reaches the cap…, and later years are 0.” · 页面：不适用 · 真 → N（已区分）。
- FA20-5
  - 状态 从未产生 + 精确相等 · 输入 `FA20-5 从未产生+精确相等 · cent (year 1 is 0)`（原值 0.01，直线法 3 年）— 状态证明：第 1 年直线法 0.00，`entry` null · 出站实际：“`entry` … when it is null say year 1 is 0 so there is no entry.”（固定文本，与输入无关）· 演示中：“第 1 年折旧为 0，所以没有首年分录。” · 演示英：“Year 1 depreciation is 0, so there is no first-year entry.” · 页面：不适用 · 真。
  - 状态 从未产生 · 输入 `FA20-5 从未产生 · FA20-6 从未产生 · units used up, period 0`（工作量法，prior 1000 = total，本期 0）· 出站实际：“…when it is null say the period is 0 so there is no entry.”（固定文本，与输入无关）· 演示中：“本期折旧为 0，所以本期不做分录。” · 演示英：“This period's depreciation is 0, so there is no entry this period.” · 页面：不适用 · 真 → N（已区分）。
- FA20-6
  - 状态 从未产生 · 输入 `units used up, period 0`（同上）· 出站实际：“Say the total units are used up only when `inputs.priorUnits` plus `inputs.periodUnits` equals `inputs.totalUnits`.”（固定文本，与输入无关）· 演示中：“…本期折旧 0.00 元是两者之差；…剩余可折旧额 0.00 元。预计总工作量已用尽，累计折旧等于应计折旧额。本期折旧为 0，所以本期不做分录。” · 演示英：“…The total units are used up, so accumulated depreciation equals the depreciable amount. This period's depreciation is 0, so there is no entry this period.” · 页面：不适用 · 真。
  - 状态 精确相等 · 输入 `FA20-6 精确相等 · units used up exactly this period`（800 + 200 = 1000）· 出站实际：同上固定句 · 演示中：“…本期折旧 19200.00 元是两者之差；…预计总工作量已用尽，累计折旧等于应计折旧额。本期分录：借 管理费用 19200.00 元，贷 累计折旧 19200.00 元。” · 演示英：“…The total units are used up, so accumulated depreciation equals the depreciable amount. This period's entry: …19200.00…” · 页面：不适用 · 真 → N（共享事实）。

---

#### FA-21 收入确认（五步法）· `revenueRecognition`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/revenue-recognition.ts:67–84`；claims 钩子：有（`:105–107`，`pricingClaims :86–92`，指令 `:95`）
- 判定：`revenueRecognitionClaims`（`packages/core/src/contracts/revenue-recognition.ts:136–141`，`pricing` discount/premium/none）；`gapSide`（`packages/core/src/contracts/revenue-recognition-calc.ts:43–45`，receivedExceeds/recognisedExceeds/equal）
- 演示：`packages/infra/src/demo-ai-revenue-recognition.ts`（定价 `:31–35`，全部确认 `:40–44`，差额 `:58–67`）
- 页面判定位置：`packages/web/src/revenue/revenue-recognition-result.tsx:27`（`revenueRecognitionClaims`，`:28` none 时不出句），`:160`（`gapSide`），共用同一判定
- 页面：FA21-1、FA21-2 共用判定；FA21-3 不适用（不共用判定；静态文案由 AUDIT-01 盘点）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA21-1 | discount:“这一折扣按单独售价比例分摊” / premium / none:“mention neither a discount nor an excess” | 出站 `:73–74,86–92`、演示 `:31–35`、页面 `:27–28` | `pricing` discount/premium/none | 不可能 | 可能（无折扣） | 可能（价格 = 单独售价合计） | 不可能 | N（已区分） |
| FA21-2 | equal:“已收对价与已确认收入相等”（不说无合同余额） | 出站 `:79–82`、演示 `:65–66`、页面 `:160` | `gapSide` equal | 不可能 | 可能（未收也未确认） | 可能 | 不可能 | N（已区分） |
| FA21-3 | “分摊额已全部确认 / all of its allocation” | 出站 `:74`、演示 `:42–44` | `recognised > 0 && recognised === allocated` | 不可能 | 可能（分摊额 0） | 可能 | 不可能 | N（共享事实） |

**复现与判据**：
- FA21-1（一个输入同时处于两个状态）
  - 状态 从未产生 + 精确相等 · 输入 `FA21-1 从未产生+精确相等 · noDiscount`（`fa21-revenue-recognition-contrasts.ts:27`；价格 120000.00 = 单独售价 80000 + 10000 + 30000）· 出站实际：“Speak of a discount or of the price exceeding the stand-alone total only as listed at the end of this instruction.”（固定文本，与输入无关）+ 钩子“The price equals the stand-alone total: mention neither a discount nor an excess.” · 演示中：“交易价格 120000.00 元按单独售价（合计 120000.00 元）的比例分摊：第 1 项 80000.00 元，…”（无折扣/溢价句）· 演示英：“Price 120000.00 allocated by stand-alone prices (total 120000.00): …”（无 discount 句）· 页面：`revenue-recognition-result.tsx:27–28` `pricing === "none"` → 不出句；discount/premium 时为 `revenue-recognition-labels.ts:52`“单独售价合计比交易价格多 {amount}，这笔折扣按单独售价比例分摊到各项。” / `:53`（英 `revenue-recognition-labels-en.ts:51,53`）；页面实际渲染转 QA（输入 noDiscount）· 真。
  - 对照 `dueUnpaid` 出站“The stand-alone total exceeds the price by `discount`: say this discount is shared in proportion to the stand-alone prices.”，演示“单独售价合计高出 20000.00 元，这一折扣按单独售价比例分摊到各项。” · 均真（CAS 14 第 20、21 条 / IFRS 15.81）→ N（已区分）。
- FA21-2
  - 状态 从未产生 · 输入 `FA21-2 从未产生 · dueUnpaid`（`:151`；全部未履约、进度 0，已收 0.00）— 状态证明：已收 0、已确认 0，差额从未产生 · 出站实际：“…when `equal`, say only that received and recognised are equal, never that there is no contract balance, no contract liability or no receivable.”（固定文本，与输入无关）+ 钩子“The stand-alone total exceeds the price by `discount`: …”（钩子不涉差额）· 演示中：“累计确认收入 0.00 元，已收对价 0.00 元，差额 0.00 元。已收对价与已确认收入相等。” · 演示英：“Recognised 0.00, received 0.00, difference 0.00. Received and recognised are equal.” · 页面：`revenue-recognition-result.tsx:160` `revenue.gap.equal` → `revenue-recognition-labels.ts:77`“已收对价与已确认收入相等。”（英 `-en.ts:80`“The consideration received matches the revenue recognised.”）；页面实际渲染转 QA（输入 dueUnpaid）· 真。
  - 状态 精确相等 · 输入 `FA21-2 精确相等 · allDone`（`:106`；全部履约，已收 100000.00 = 已确认 100000.00）· 出站实际：同上固定句 + 同上钩子 · 演示中：“累计确认收入 100000.00 元，已收对价 100000.00 元，差额 0.00 元。已收对价与已确认收入相等。” · 演示英：“Recognised 100000.00, received 100000.00, difference 0.00. Received and recognised are equal.” · 页面：同上 `:160` → labels `:77`；页面实际渲染转 QA（输入 allDone）· 真 → N（已区分）。
- FA21-3（一个输入同时处于两个状态）
  - 状态 从未产生 + 精确相等 · 输入 `FA21-3 从未产生+精确相等 · halfIsAll`（`:131`；价格 0.01，第 1 项分到 0.01、进度 50% 舍入后确认 0.01 = 分摊额；第 2 项分摊额 0.00）· 出站实际：“Say an obligation's revenue is fully recognised only when its `recognised` equals its `allocated` and is above 0.”（固定文本，与输入无关）+ 钩子“The stand-alone total exceeds the price by `discount`: …” · 演示中：“第 1 项在某一时段内履约，进度 50.00%，确认 0.01 元，分摊额已全部确认。第 2 项在某一时点履约，尚未履约，确认 0.00 元。” · 演示英：“#1 over time, 50.00% done: 0.01, all of its allocation. #2 at a point, not yet satisfied: 0.00.” · 页面：不适用 · 真（分摊额 0 的第 2 项不出“已全部确认”，出站有 “above 0” 出口）→ N（共享事实）。

---

#### FA-22 研发支出与无形资产 · `intangibleAsset`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/intangible-asset.ts:66–85`；claims 钩子：有（`:109–111`，`impairmentClaim :87–92`，形成与否 `:98–99`）
- 判定：`intangibleAssetClaims`（`packages/core/src/contracts/intangible-asset.ts:148–156`，`assetRecognised` `:153`、`tested` `:154`、`impaired` `:155`）；有测试而无资产被拒绝（`impairment_without_asset`，`:77–78`）
- 演示：`packages/infra/src/demo-ai-intangible-asset.ts`（未形成 `:16`，全额减值 `:30`，重新摊销 `:35`，不减值 `:39–49`）
- 页面判定位置：`packages/web/src/intangible/intangible-assets-result.tsx:137`，共用同一判定
- 页面：FA22-1～FA22-4 共用判定（见各行）；FA22-5 不适用（不共用判定；静态文案由 AUDIT-01 盘点）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA22-1 | 原“not impaired”（未勾测试）→ 现“No impairment test is made: make no claim about impairment.” | 出站 `:88`、页面 `:152` | `tested` false | 可能 | 不可能 | 不可能 | 不可能（无资产时不可有测试，`:77–78`） | F（#897 `c9970e3`） |
| FA22-2 | “The impairment test finds no impairment.”；演示“等于账面价值…不减值 / 高于账面价值…不调整” | 出站 `:81–83,91`、演示 `:39–49`、页面 `:62` | `impaired` 布尔（相等与高于合并） | 不可能（未测试走 FA22-1） | 可能（全部摊完后测试） | 可能（可收回 = 账面） | 不可能 | N（共享事实） |
| FA22-3 | “An intangible asset of `capitalised` is formed.” / “没有形成无形资产。” | 出站 `:98–99`、演示 `:16`、页面 `:150` | `assetRecognised` 布尔 | 不可能 | 可能（资本化 0） | 不可能 | 不可能（有测试无资产被拒） | N（已区分） |
| FA22-4 | “剩余年份不再摊销 / Later years are not amortised.” | 出站 `:80–81`、演示 `:30`、页面 `:63` | loss > 0 且 recoverable = 0 | 不可能 | 不可能 | 可能（可收回恰为 0） | 不可能（loss > 0 要求账面 > 0，故其后必有未摊销年份；见 `intangible-asset.ts:155`） | N（共享事实） |
| FA22-5 | “研究阶段支出 0.00 元与开发阶段不符合条件的支出 0.00 元全部计入当期损益” | 演示（固定句） | 无分支 | 不可能 | 可能（无费用化支出） | 不可能 | 不可能 | N（共享事实） |

**复现与判据**：
- FA22-1
  - 状态 未测试 · 输入 `FA22-1 未测试 · januaryStart`（`fa22-intangible-asset-contrasts.ts:65`；`"impairment":null`）· 出站实际：钩子“Claims allowed for this result: An intangible asset of `capitalised` is formed. No impairment test is made: make no claim about impairment.” · 页面：`intangible-assets-result.tsx:137` 判定，`:152` `impairment` 为 null 时不出减值句；页面实际渲染转 QA（输入 januaryStart）· 真（演示中亦无减值句：“形成无形资产 1200000.00 元，从第 1 年 1 月开始摊销…第 1 年计入损益合计 620000.00 元（含第 1 年摊销 120000.00 元）。”）→ F。
- FA22-2
  - 状态 精确相等 · 输入 `FA22-2 精确相等 · recoverableEqual`（`:106`；第 3 年末可收回 870000.00 = 账面 870000.00）· 出站实际：“…when it equals `carryingBefore`, say there is no impairment, and do not call it higher.”（固定文本，与输入无关）+ 钩子“An intangible asset of `capitalised` is formed. The impairment test finds no impairment.” · 演示中：“第 3 年年末可收回金额 870000.00 元等于账面价值 870000.00 元，不减值。” · 演示英：“At the end of year 3 the recoverable amount 870000.00 equals the carrying amount 870000.00: no impairment.” · 页面：`:62` noLoss → `intangible-assets-labels.ts:56`“第 {year} 年年末可收回金额 {recoverable} 不低于账面价值 {carrying}，不减值，也不调高账面价值。”；页面实际渲染转 QA（输入 recoverableEqual）· 真。
  - 状态 从未产生 + 精确相等 · 输入 `FA22-2 从未产生+精确相等 · lastYearZeroCarrying`（第 10 年末账面 0.00，可收回 0.00）— 状态证明：全部摊完后测试，减值不可能产生，且两者精确相等 · 出站实际：同上固定句 + 同上钩子 · 演示中：“第 10 年年末可收回金额 0.00 元等于账面价值 0.00 元，不减值。” · 演示英：“At the end of year 10 the recoverable amount 0.00 equals the carrying amount 0.00: no impairment.” · 页面：同上 `:62` → labels `:56`；页面实际渲染转 QA（输入 lastYearZeroCarrying）· 真。
  - 判据：相等时“不低于账面价值，不计提减值”（CAS 8 第 15 条 / IAS 36.59），各端均有相等的出口，未陈述不存在的关系 → N（共享事实）。
- FA22-3
  - 状态 从未产生 · 输入 `FA22-3 从未产生 · nothingCapitalised`（`:87`；资本化 0.00）· 出站实际：钩子“No intangible asset is formed. No impairment test is made: make no claim about impairment.” · 演示中：“没有形成无形资产。…第 1 年计入损益合计 500000.00 元。” · 演示英：“No intangible asset is formed. …Year 1's expense is 500000.00.” · 页面：`:150` → `intangible-assets-labels.ts:49`“没有形成无形资产：全部支出计入当期损益，没有摊销。”；页面实际渲染转 QA（输入 nothingCapitalised）· 真 → N（已区分）。
- FA22-4
  - 状态 精确相等 · 输入 `FA22-4 精确相等 · fullWriteOff`（`:111`；第 3 年末可收回 0.00）· 出站实际：“When `loss` is above 0 and `recoverable` is 0, say only that later years are not amortised.”（固定文本，与输入无关）+ 钩子“An intangible asset of `capitalised` is formed. It is impaired by `impairment.loss`.” · 演示中：“第 3 年年末发生减值 870000.00 元，账面价值由 870000.00 元减至 0.00 元。剩余年份不再摊销。” · 演示英：“An impairment of 870000.00 arises at the end of year 3, writing 870000.00 down to 0.00. Later years are not amortised.” · 页面：`:63` writtenOff（`impaired` 后 `isZero`）→ `intangible-assets-labels.ts:55`“剩余年份不再摊销；减值不转回。”；页面实际渲染转 QA（输入 fullWriteOff）· 真（CAS 6 第 17 条）→ N（共享事实）。
- FA22-5
  - 状态 从未产生 · 输入 `FA22-5 从未产生 · rounding`（`:155`；研究 0.00，费用化开发 0.00）· 演示中：“研究阶段支出 0.00 元与开发阶段不符合条件的支出 0.00 元全部计入当期损益，合计 0.00 元。” · 演示英：“Research spending 0.00 and development spending that does not qualify, 0.00, are all expensed: 0.00.” · 页面：不适用 · 真；判据：与“本期无研发费用计入损益”含义相同，未陈述不存在的关系 → N（共享事实）。

---

#### FA-23 每股收益 · `earningsPerShare`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/earnings-per-share.ts:71–82`；claims 钩子：有（`:124–126`，句子 `:85–111`：进入 `:91`、价外 `:95`、稀释 `:98`、反稀释 `:100–101`、低于基本 `:105`、无稀释 `:106`、亏损 `:107–109`）
- 判定：`earningsPerShareClaims`（`packages/core/src/contracts/earnings-per-share.ts:246–268`；`entering` `:259`、`outOfMoney` `:260`、`antidilutive` = ranked && !included `:262`，`dilutedBelowBasic` `:263`，`noneDilutive` `:264`，`lossAntidilutive` `:265`）；`included` 仅当严格下降（`earnings-per-share-calc.ts:105`），`ranked` = 均价 > 行权价（`:75`）
- 演示：`packages/infra/src/demo-ai-earnings-per-share.ts`（进入 `:24`，价外 `:29`，反稀释 `:47`，亏损 `:59`，无稀释 `:66`，低于基本 `:71`）
- 页面判定位置：`packages/web/src/earnings/earnings-per-share-result.tsx:98`（`noneDilutive`/`lossAntidilutive`），共用同一判定；页面在 `:97` 先单独判断“没有期权或可转换债券”（页面自有判断，AUDIT-01 C′）
- 页面：FA23-2、FA23-4 共用判定（`:98–100`）；FA23-1、FA23-3、FA23-5 不适用——页面试加表结论列 `earnings-per-share-result.tsx:38–41` 直接读 `step.ranked`/`step.included`，不调用 `earningsPerShareClaims`（静态文案由 AUDIT-01 盘点；对应文案见各行，供 QA 对照）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA23-1 | “C1 is antidilutive (EPS does not fall when it is added)”；演示“有反稀释性，剔除” | 出站 `:100–101`、演示 `:47` | `antidilutive` = ranked && !included（不分“上升”与“不变”） | 不可能 | 不可能 | **可能（加入后 EPS 恰等于原值）** | 不可能 | **P1** |
| FA23-2 | “No item is dilutive, so diluted EPS equals basic EPS” | 出站 `:106`、演示 `:66`、页面 `:100` | `noneDilutive` = included 为空 | 不可能 | 不可能 | 可能（见 FA23-1） | 可能（无任何潜在普通股） | P2 |
| FA23-3 | 进入：“average price is above its exercise price…enters the trials” / 价外：“not above…left out” | 出站 `:91,95`、演示 `:24,29` | `ranked` 布尔（严格大于） | 不可能 | 不可能 | 可能（均价 = 行权价） | 不可能（句子按 step 逐项生成，`earnings-per-share.ts:259–260`；无期权即无句） | N（已区分） |
| FA23-4 | “With a loss, potential ordinary shares reduce the loss per share, so they are antidilutive.” | 出站 `:107–109`、演示 `:59`、页面 `:98–99` | `lossAntidilutive` = loss && 有试加项 | 不可能 | 可能（亏损且无潜在股） | 不可能 | 可能（无潜在股） | N（已区分） |
| FA23-5 | “Diluted EPS X is below basic EPS Y” | 出站 `:105`、演示 `:71` | `dilutedBelowBasic` = 有纳入项（每项严格下降） | 不可能 | 不可能（无纳入项不说） | 不可能（精确层严格下降） | 不可能（无潜在股不说） | N（不可能） |

**复现与判据**（出站固定句：“Decide nothing about dilution yourself: make only the claims listed under “Claims for this result”…”，固定文本，与输入无关，以下各用例均同）：
- FA23-1
  - 状态 精确相等 · 输入 `FA23-1 精确相等 · FA23-2 精确相等 · equalIsNotDecrease`（`fa23-earnings-per-share-contrasts.ts:118`；利润 1000000.00，100 万股，C1 利息 100000.00、税率 0、100000 股）— 状态证明：加入 C1 后 1100000 ÷ 1100000 = 1.00，与基本 1.00 精确相等 · 出站实际：钩子“Claims for this result: Basic EPS is 1.00 on 1000000.00 weighted average shares. C1 is antidilutive (EPS does not fall when it is added) and is excluded. No item is dilutive, so diluted EPS equals basic EPS.” · 演示中：“加入 C1 后每股收益不下降，有反稀释性，剔除。” · 演示英：“C1 is antidilutive (EPS does not fall when added) and excluded.” · 页面：不适用（不调用判定）；对照文案：试加表结论列 `earnings-per-share-result.tsx:40` `included` 为 false → `earnings-per-share-labels.ts:67`“反稀释，剔除”（英 `-en.ts:65` “Antidilutive, excluded”），同样把恰好相等说成反稀释——建议修复时一并处理，页面实际渲染转 QA（输入 equalIsNotDecrease）· 假。
  - 状态 精确相等 · 输入 `FA23-1 精确相等 · zeroEarningsOption`（利润 0.00，O1 均价 10.00 > 行权价 5.00）— 状态证明：EPS 0.00 → 0.00 · 出站实际：“…O1's average price is above its exercise price, so it has positive incremental shares and enters the trials. O1 is antidilutive (EPS does not fall when it is added) and is excluded. No item is dilutive, so diluted EPS equals basic EPS.” · 演示中：“O1 的平均市价高于行权价，进入试加。加入 O1 后每股收益不下降，有反稀释性，剔除。” · 演示英：“O1 is antidilutive (EPS does not fall when added) and excluded.” · 页面：不适用（同上，对照文案 labels `:67`）；页面实际渲染转 QA（输入 zeroEarningsOption）· 假。
  - 判据：IAS 33.5 定义反稀释为“每股收益增加或每股亏损减少”，CAS 34 应用指南同义；EPS 不变既非稀释也非反稀释，应说“不改变每股收益，不纳入（无稀释性）”。两端陈述此状态不存在的关系，无出口 → **P1**。
- FA23-2
  - 状态 精确相等 · 输入 `equalIsNotDecrease`（同上）· 出站实际：钩子“…No item is dilutive, so diluted EPS equals basic EPS.” · 演示中：“没有稀释性项目，稀释每股收益等于基本每股收益 1.00 元。” · 演示英：“No item is dilutive, so diluted EPS equals basic EPS, 1.00.” · 页面：`:98` 判定，`:100` noneDilutive → `earnings-per-share-labels.ts:71`“没有项目具有稀释性，稀释每股收益等于基本每股收益。”（英 `-en.ts:70`）；页面实际渲染转 QA（输入 equalIsNotDecrease）· 真。
  - 状态 不适用 · 输入 `FA23-2 不适用 · noPotentialShares`（期权与债券均空）· 出站实际：钩子“Claims for this result: Basic EPS is 1.00 on 11500000.00 weighted average shares. No item is dilutive, so diluted EPS equals basic EPS.” · 演示中：“加权平均股数 11500000.00，基本每股收益 1.00 元。没有稀释性项目，稀释每股收益等于基本每股收益 1.00 元。” · 演示英：“Basic EPS is 1.00 on 11500000.00 weighted average shares. No item is dilutive, so diluted EPS equals basic EPS, 1.00.” · 页面：`:97` steps 为空 → `earnings-per-share-labels.ts:70`“没有期权或可转换债券。”（页面自有判断，未出 `:71`）；页面实际渲染转 QA（输入 noPotentialShares）· 不假。
  - 状态 不适用 · 输入 `FA23-2 不适用 · FA23-4 从未产生+不适用 · lossNoPotentialShares`（利润 -100000.00，无潜在股）· 出站实际：“Basic EPS is -0.10 on 1000000.00 weighted average shares. No item is dilutive, so diluted EPS equals basic EPS.” · 演示中：“…基本每股收益 -0.10 元。没有稀释性项目，稀释每股收益等于基本每股收益 -0.10 元。” · 演示英：“…No item is dilutive, so diluted EPS equals basic EPS, -0.10.” · 页面：同上 `:97` → labels `:70`；页面实际渲染转 QA（输入 lossNoPotentialShares）· 不假。
  - 判据：“没有稀释性项目”在无潜在股时如实陈述“不存在”，未断言不存在对象的关系或原因（是/否问题的真答）；但有潜在股而均无稀释性（“逐项试加均未使 EPS 下降”）与根本没有潜在股（CAS 34 第 11 条、IAS 33.31）讲法不同，✦ 两端未区分（页面已用 `:97` 区分）→ P2。
- FA23-3
  - 状态 精确相等 · 输入 `FA23-3 精确相等 · optionAtPrice`（O1 均价 8.00 = 行权价 8.00；C1 利息 800000.00、税率 25、2000000 股）— 状态证明：均价不严格大于行权价，`ranked` false · 出站实际：钩子“Claims for this result: Basic EPS is 1.00 on 11500000.00 weighted average shares. O1's average price is not above its exercise price; it is left out of the calculation. Including C1 lowers EPS to 0.90; C1 is dilutive. Diluted EPS 0.90 is below basic EPS 1.00.” · 演示中：“O1 的平均市价不高于行权价，不参与计算。加入 C1 后每股收益降到 0.90 元，C1 有稀释性，纳入。” · 演示英：“O1 is left out of the calculation: the average price is not above the exercise price. Including C1 lowers EPS to 0.90; C1 is dilutive.” · 页面：不适用——`earnings-per-share-result.tsx:39` 直接读 `step.ranked`，不调用 `earningsPerShareClaims`；对照文案 `earnings-per-share-labels.ts:68`“平均市价不高于行权价，不参与计算”（英 `-en.ts:66`），与 ✦ 措辞一致；页面实际渲染转 QA（输入 optionAtPrice）· 真（IAS 33.47：均价等于行权价时增量股数为 0）。
  - 不适用状态：不可能——进入/价外句按 step 逐项生成（`earnings-per-share.ts:259–260`），没有期权就没有该句。
  - 判据：`ranked` 区分严格大于与不大于，相等落入“不高于”且措辞真 → N（已区分）。
- FA23-4
  - 状态 从未产生 + 不适用 · 输入 `lossNoPotentialShares`（同上）— 状态证明：亏损且无试加项，`lossAntidilutive` false · 出站实际：钩子“Basic EPS is -0.10 on 1000000.00 weighted average shares. No item is dilutive, so diluted EPS equals basic EPS.”（无亏损句）· 演示中：“…没有稀释性项目，稀释每股收益等于基本每股收益 -0.10 元。”（无亏损句）· 演示英：同样无 “With a loss…” · 页面：`:97` 先出 labels `:70`“没有期权或可转换债券。”，不到 `:99` lossNote（labels `:72`）；页面实际渲染转 QA（输入 lossNoPotentialShares）· 真。
  - 对照（第 1 轮脚本输出）`loss` 出站：“…With a loss, potential ordinary shares reduce the loss per share, so they are antidilutive.” · 真（IAS 33.43）→ N（已区分）。
- FA23-5 · 四状态均不可能（纳入项都使 EPS 严格下降，`earnings-per-share-calc.ts:105`）→ N（不可能）；页面：不适用（不调用判定读此字段）。**观察（四状态之外，不计入分类）**：第 1 轮脚本输出 `dilutedEqualsBasicShown` 出站：“Diluted EPS 1.00 is below basic EPS 1.00.”，演示中：“稀释每股收益 1.00 元，低于基本每股收益 1.00 元。”——精确值不等，仅显示精度相同，建议另行评估。

---

#### FA-24 预计负债 · `provisions`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/provisions.ts:61–75`；claims 钩子：有（`:88–90`，指令 `:78–79`，英文句子 `packages/core/src/application/provisions.ts`：层级 `:34/36/38`，计量基础 `:43–46`，折现 `:58`，不折现 `:59`，资产 `:61`，上限 `:62–63`）
- 判定：`provisionsClaims`（`packages/core/src/contracts/provisions-claims.ts:37–58`；`discounted` 仅 recognised 且 C < E `:45`，`undiscounted` 仅 recognised 且 years = 0 `:54`，资产仅 A > 0，`reimbursementCapped` 仅 q > 95 且 R > C `:56`）；E 在任何层级都计算（`provisions-calc.ts:101`），C、利息、A 仅确认层非 0（`:28,96`）
- 演示：`packages/infra/src/demo-ai-provisions.ts`（层级 `:12–15`，基础 `:20–22`，折现/不折现 `:31–32`，资产/上限 `:34–35`）
- 页面判定位置：`packages/web/src/provisions/provisions-result.tsx:118`，共用同一判定（层级 `:95`，折现行 `:46–57`，附注 `:61–80`，资产行 `:121–123`）
- 页面：FA24-1、FA24-4、FA24-5、FA24-7、FA24-8 共用判定（见各行）；FA24-2、FA24-3、FA24-6 不适用——计量基础行 `:132` 读 `result.basis`、最佳估计数行 `:133` 读 `result.classification`，不经 `provisionsClaims`（静态文案由 AUDIT-01 盘点）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA24-1 | 层级：“高于 50%，属于很可能” / “高于 5% 且不超过 50%…披露” / “不超过 5%，属于极小可能” | 出站钩子、演示 `:12–15`、页面 `:95` | `classification` recognise/disclose/none | 不可能 | 可能（可能性 0%） | 可能（恰 50% / 5%） | 不可能 | N（已区分） |
| FA24-2 | “`bestEstimate` is the best estimate E, …; outside the recognised tier they are 0 and not applicable.” | 出站 `:64–66` | 固定句，不看层级 | 不可能 | 不可能 | 不可能 | **可能（未确认层级：E 实为 105000.00）** | **P1** |
| FA24-3 | 非确认层级仍说“最佳估计数 105000.00 元是各结果的期望值” | 出站钩子 `provisions.ts:43–46`、演示 `:20–22` | `basis` 不看层级 | 不可能 | 不可能 | 不可能 | 可能（极小可能，不确认不披露） | P2 |
| FA24-4 | 折现句“按现值计量，账面金额…低于最佳估计数，第一年利息…”；C = E 且 years > 0 时既无折现句也无不折现句 | 出站钩子、演示 `:31–32`、页面 `:53,67–74` | `discounted` 需 C < E；`undiscounted` 仅 years = 0 | 不可能 | 可能（利率 0，无利息） | 可能（C 舍入后 = E） | 不可能 | P2 |
| FA24-5 | “不折现，没有利息需要确认” | 出站钩子 `:59`、演示 `:32`、页面 `:53,73` | `undiscounted` | 不可能 | 可能（years 0） | 不可能 | 不可能 | N（已区分） |
| FA24-6 | “区间中点，区间内各点可能性相同” | 出站钩子 `:43–46`、演示 `:22` | `basis` midpoint | 不可能 | 不可能 | 可能（low = high） | 可能（区间退化为一点） | **P1** |
| FA24-7 | “补偿基本确定能收到，单独确认资产…不从预计负债中扣减” | 出站钩子 `:61`、演示 `:34`、页面 `:76` | A > 0 | 不可能 | 可能（R = 0） | 不可能 | 不可能 | N（共享事实） |
| FA24-8 | “补偿资产以预计负债的账面金额为上限” | 出站钩子 `:62–63`、演示 `:35`、页面 `:77` | R > C | 不可能 | 不可能 | 可能（R = C） | 不可能 | N（共享事实） |

**复现与判据**（出站固定句“Answer in this order: the tier and why, the basis and amount of E, discounting and first-year interest, then the reimbursement. Say only the claims listed…”，固定文本，与输入无关，以下各用例均同；各用例共用 outcomes 0.00/80%、300000.00/15%、1200000.00/5%，除另注）：
- FA24-1
  - 状态 从未产生 · 输入 `FA24-1 从未产生 · FA24-3 不适用 · likelihood 0`（`"likelihood":"0"`）· 出站实际：钩子“Claims allowed for this result: The likelihood of an outflow, 0%, is at most 5%: it is remote, so it is neither recognised nor disclosed. The best estimate 105000.00 is the expected value of the outcomes.” · 演示中：“流出可能性 0% 不超过 5%，属于极小可能，既不确认也不披露。” · 演示英：“The likelihood of an outflow, 0%, is at most 5%: it is remote, so it is neither recognised nor disclosed.” · 页面：`:95` → `provisions-labels.ts:61`“可能性 {p}% 不超过 5%，极小可能，既不确认也不披露。”；页面实际渲染转 QA（输入 likelihood 0）· 真。
  - 状态 精确相等 · 输入 `FA24-1 精确相等 · FA24-2 不适用 · disclosedAtFifty`（`fa24-provisions-contrasts.ts:74`；50%）· 出站实际：“The likelihood of an outflow, 50%, is above 5% and at most 50%: no provision is recognised; it is disclosed as a contingent liability.” · 演示中：“流出可能性 50% 高于 5% 且不超过 50%，不确认预计负债，作为或有负债披露。” · 演示英：同出站句 · 页面：`:95` → labels `:60`“可能性 {p}% 在 5% 以上、不超过 50%，不确认，作为或有负债披露。”；页面实际渲染转 QA（输入 disclosedAtFifty）· 真。
  - 状态 精确相等 · 输入 `FA24-1 精确相等 · FA24-2 不适用 · FA24-3 不适用 · noneAtFive`（`:83`；5%）· 出站实际：“The likelihood of an outflow, 5%, is at most 5%: it is remote, so it is neither recognised nor disclosed.” · 演示中：“流出可能性 5% 不超过 5%，属于极小可能，既不确认也不披露。” · 演示英：同出站句 · 页面：`:95` → labels `:61`；页面实际渲染转 QA（输入 noneAtFive）· 真（CAS 13 第 4 条、应用指南）→ N（已区分）。
- FA24-2
  - 状态 不适用 · 输入 `disclosedAtFifty`（同上）— 状态证明：披露层级，E 照常计算为 105000.00（`provisions-calc.ts:101`），C、利息、A 为 0（`:28,96`）· 出站实际：“`bestEstimate` is the best estimate E, `carrying` the carrying amount C, `firstYearInterest` the first year's unwinding and `reimbursementAsset` the separate asset A; outside the recognised tier they are 0 and not applicable.”（固定文本，与输入无关）+ 钩子“…The best estimate 105000.00 is the expected value of the outcomes.” · 页面：不适用（`:133` 按 `result.classification` 显示 `provisions-labels.ts:68`“披露的财务影响估计” 105000.00，不说 E 为 0）· 假：固定句断言 E 在未确认层级为 0 且不适用，与钩子及计算结果矛盾；披露层级 E 恰是 IAS 37.86(a) / CAS 13 第 14 条要求披露的财务影响估计。
  - 状态 不适用 · 输入 `noneAtFive`（同上）· 出站实际：同上固定句 + 钩子“…5%, is at most 5%…The best estimate 105000.00 is the expected value of the outcomes.” · 页面：不适用（`:133` 显示 labels `:69`“最佳估计数（不确认、不披露）”）· 假。
  - 判据：出站陈述了不存在的对象值（E = 0），没有“E 在所有层级都计算”的出口 → **P1**。
- FA24-3
  - 状态 不适用 · 输入 `likelihood 0`（同上）· 出站实际：钩子“…0%, is at most 5%: it is remote, so it is neither recognised nor disclosed. The best estimate 105000.00 is the expected value of the outcomes.” · 演示中：“…属于极小可能，既不确认也不披露。最佳估计数 105000.00 元是各结果的期望值。” · 演示英：“…neither recognised nor disclosed. The best estimate 105000.00 is the expected value of the outcomes.” · 页面：不适用 · 不假。
  - 状态 不适用 · 输入 `noneAtFive`（同上）· 出站实际：钩子“…5%, is at most 5%…The best estimate 105000.00 is the expected value of the outcomes.” · 演示中：“流出可能性 5% 不超过 5%，属于极小可能，既不确认也不披露。最佳估计数 105000.00 元是各结果的期望值。” · 演示英：同出站句 · 页面：不适用 · 不假。
  - 判据：E 与其计量基础在此状态确实存在（计算照常给出），句子未陈述不存在的对象；但极小可能时正确讲法是“既不确认也不披露，无需计量最佳估计数”（IAS 37.86 首句 / CAS 13 第 14 条），教学含义不同 → P2。
- FA24-4
  - 状态 从未产生 · 输入 `FA24-4 从未产生 · zeroRate`（`:113`；90%，years 5，rate 0）— 状态证明：利率 0，C = E，无利息，years ≠ 0 · 出站实际：钩子“…90%, is above 50%: it is probable, so a provision is recognised. The best estimate 105000.00 is the expected value of the outcomes. The reimbursement is virtually certain: an asset of 30000.00 is recognised separately and not deducted from the provision.”（无折现句，也无不折现句）· 演示中：“最佳估计数 105000.00 元是各结果的期望值。补偿基本确定能收到，单独确认资产 30000.00 元，不从预计负债中扣减。” · 演示英：同出站句 · 页面：`:118` 判定 `discounted` false、`undiscounted` false → `:67–74` 无折现附注，`:53` 利息行显示 `figures.firstYearInterest`；页面实际渲染转 QA（输入 zeroRate）· 不假（缺说明）。
  - 状态 精确相等 · 输入 `FA24-4 精确相等 · smallestMidpoint`（区间 0.01–0.02，years 1，rate 5）— 状态证明：E 0.02，折现后舍入 C = 0.02 = E · 出站实际：钩子“…The best estimate 0.02 is the midpoint of the range, each point in which is as likely as any other. The reimbursement is virtually certain: an asset of 0.02 is recognised separately and not deducted from the provision. The reimbursement asset is capped at the provision's carrying amount.”（无折现/不折现句）· 演示中：“最佳估计数 0.02 元是区间中点，区间内各点可能性相同。补偿基本确定能收到，单独确认资产 0.02 元，不从预计负债中扣减。补偿资产以预计负债的账面金额为上限。” · 演示英：同出站句 · 页面：同上，无折现附注；页面实际渲染转 QA（输入 smallestMidpoint）· 不假（缺说明）。
  - 判据：利率 0 或折现影响不足 1 分时正确讲法是“按现值计量但无折现影响，账面金额等于最佳估计数，无利息”（IAS 37.45–47）；两端只是不说，未陈述不存在的关系 → P2。
- FA24-5
  - 状态 从未产生 · 输入 `FA24-5 从未产生 · zeroYears`（`:114`；years 0）· 出站实际：钩子“…It is not discounted, so there is no interest to recognise. …”· 演示中：“不折现，没有利息需要确认。” · 演示英：“It is not discounted, so there is no interest to recognise.” · 页面：`:53` → `provisions-labels.ts:76`“不适用（不折现）”，`:73` → labels `:79`“当期支付，不折现，因此没有利息需要确认。”；页面实际渲染转 QA（输入 zeroYears）· 真 → N（已区分）。
- FA24-6（一个输入同时处于两个状态）
  - 状态 精确相等 + 不适用 · 输入 `FA24-6 精确相等+不适用 · degenerate range low = high`（`"mode":"range","low":"100000.00","high":"100000.00"`）— 状态证明：区间两端精确相等，区间退化为一点，不存在“区间内各点” · 出站实际：钩子“…The best estimate 100000.00 is the midpoint of the range, each point in which is as likely as any other. Measured at present value, the carrying amount 95238.10 is below the best estimate; the first year's interest is 4761.91. …” · 演示中：“最佳估计数 100000.00 元是区间中点，区间内各点可能性相同。” · 演示英：“The best estimate 100000.00 is the midpoint of the range, each point in which is as likely as any other.” · 页面：不适用（`:132` 读 `result.basis`，不经判定；但同义文案 `provisions-labels.ts:66`“区间中点（区间内各点可能性相同）”，英 `-en.ts:68`，建议修复时一并处理，页面实际渲染转 QA（输入 degenerate range））· 假。
  - 判据：两端陈述了此状态不存在的关系（“各点可能性相同”），钩子无“low = high 时说金额确定”的出口；正确讲法是“金额确定为 100000.00 元，即最佳估计数”（IAS 37.39 / CAS 13 第 6 条只适用于真区间）→ **P1**（第 2 轮由 P2 改判）。
- FA24-7
  - 状态 从未产生 · 输入 `FA24-7 从未产生 · certain but zero reimbursement`（R 0.00，确定性 100）· 出站实际：钩子“…Measured at present value, the carrying amount 100000.00 is below the best estimate; the first year's interest is 5000.00.”（无资产句）· 演示中：“…按现值计量，账面金额 100000.00 元低于最佳估计数，第一年利息 5000.00 元。”（无资产句）· 演示英：同出站句 · 页面：`:76` `reimbursementAsset` 为假 → 不出 `provisions-labels.ts:80`；资产行 `:121–122` 显示 0.00；页面实际渲染转 QA（输入 certain but zero reimbursement）· 真 → N（共享事实）。
- FA24-8
  - 状态 精确相等 · 输入 `FA24-8 精确相等 · reimbursement equals carrying`（R 100000.00 = C 100000.00）· 出站实际：钩子“…The reimbursement is virtually certain: an asset of 100000.00 is recognised separately and not deducted from the provision.”（无上限句）· 演示中：“补偿基本确定能收到，单独确认资产 100000.00 元，不从预计负债中扣减。” · 演示英：同出站句 · 页面：`:76` → labels `:80`“补偿基本确定，单独确认资产 {asset}，不冲减预计负债。”，`:77` `reimbursementCapped` false → 不出 labels `:81`；页面实际渲染转 QA（输入 reimbursement equals carrying）· 真（CAS 13 第 7 条 / IAS 37.53）→ N（共享事实）。

### 管理会计

#### MA-1 本量利分析 · `cvp`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:47–54`；claims 钩子：无
- 判定：没有独立的判定函数。`calculateCvp` 在 `packages/core/src/application/management-accounting/cvp.ts` 里分支如下：
  - `c <= 0n` 时返回 invalid，代码为 `contribution_not_positive`（`:97–101`）。
  - `positive = profit > 0n`（`:105`），不为正时 `operatingLeverage` 和 sensitivity 的 `coefficient` 都为 null（`:128`、`:132`）。
  - `q === 0n` 时安全边际率为 null（`:126`）。
  - 敏感度增量：price 为 `q*p`，actualVolume 为 `q*c`（`:106–111`），v = 0 时两者相等。
- 演示：`packages/infra/src/demo-ai-cvp.ts`，由 `demo-ai-interpret.ts:102` 分发
- 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。MA1-1～MA1-4 的论断文本只在出站与演示；页面经 `/api/v1/ma/cvp`（`packages/web/src/management/use-cvp.ts:17`）只显示同一 `calculateCvp` 结果的数值，null 一律显示“—”（`cvp-result.tsx:38`，`cvp-labels.ts:49`、`:112`），没有与这些论断对应的条件句。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA1-1 | “which factor in `context.result.sensitivity` moves profit most” | 出站 | `cvp.ts:106–111`、`:132`；无并列标记，利润 ≤ 0 时系数全 null | 不可能（五项均必填，`cvp.ts:49–56`、`:72–79`） | 不可能（单期计算，无期间概念） | **可能**（v = 0 时 price 与 actualVolume 系数并列；恰好保本时系数全为 null） | **可能**（亏损时系数全为 null） | **P1** |
| MA1-2 | “Explain … operating leverage” | 出站 | `cvp.ts:128`，利润 ≤ 0 时为 null | 不可能（同上） | 不可能 | **可能**（恰好保本） | **可能**（亏损） | **P1** |
| MA1-3 | “contribution_not_positive means price does not exceed unit variable cost, so there is no break-even point” | 出站 / 演示 | `cvp.ts:97–101`，status invalid | 不可能 | 不可能 | 可能（单价 = 单位变动成本） | 可能（单价 < 单位变动成本） | N（已区分） |
| MA1-4 | 演示“安全边际率 X%”“经营杠杆系数 X”仅在非 null 时出现 | 演示 | `demo-ai-cvp.ts:21–28`，null 时省略 | 不可能 | 不可能 | 可能（恰好保本） | 可能（销量 0；亏损） | N（已区分） |

**复现与判据**：
- **MA1-1**（P1，组长裁定）
  - 状态 精确相等（两因素并列）· 输入 `{"price":"10","unitVariableCost":"0","fixedCost":"100","targetProfit":"0","actualVolume":"50"}`（第 2 轮脚本「MA-1 price/volume coefficients tie (v = 0)」）— 状态证明：上下文 `{"factor":"price","profit":"450.00","coefficient":"1.25"}` 与 `{"factor":"actualVolume","profit":"450.00","coefficient":"1.25"}` 并列最大 · 出站实际（固定文本，与输入无关；钩子输出无）：“Explain the break-even point, the margin of safety, operating leverage and which factor in `context.result.sensitivity` moves profit most.” · 演示中（不在端列，仅对照，不涉及最大因素）：“…安全边际率 80.00%，经营杠杆系数 1.25。…” · **假（无据）**：指令要模型指出唯一“最大”因素，而两个因素并列，且指令没有并列时的出口。
  - 状态 精确相等（利润恰为 0）· 输入 ma1 样例改 `actualVolume:"500"`（第 2 轮脚本「MA-1 exactly break-even (volume 500)」）— 状态证明：`"actualProfit":"0.00"`，四项 `"coefficient":null` · 出站实际（固定文本）：同上句 · 演示中（仅对照）：“…安全边际 0.00，安全边际率 0.00%。…” · **假（无据）**：没有任何敏感系数，指令仍要求指出影响最大的因素，且无“系数为 null 时”的出口。
  - 状态 不适用（亏损，系数不存在）· 输入 ma1 样例改 `actualVolume:"400"`（第 2 轮脚本「MA-1 loss (volume 400 < break-even 500)」）— 状态证明：`"actualProfit":"-2400.00"`，四项 `"coefficient":null` · 出站实际（固定文本）：“…operating leverage and which factor in `context.result.sensitivity` moves profit most.” · 演示中（仅对照）：“…安全边际 −100.00，安全边际率 −25.00%。…” · 演示英：“…margin of safety −100.00, margin of safety ratio −25.00%. …” · **假（无据）**：同上。
  - invalid 状态（单价 ≤ 单位变动成本）有明确出口“When `context.result.status` is invalid, explain the issues…; do not guess.”，见 MA1-3，不计入本行。
- **MA1-2**（P1，组长裁定）
  - 状态 精确相等（恰好保本）· 输入 ma1 样例改 `actualVolume:"500"` — 状态证明：`"actualProfit":"0.00","operatingLeverage":null` · 出站实际（固定文本）：“Explain the break-even point, the margin of safety, operating leverage and which factor…” · 演示中（仅对照）：“…安全边际 0.00，安全边际率 0.00%。…经营杠杆系数说明销量变动 1% 时利润变动几个百分点。”（省略系数，未给错数） · **假（无据）**：经营杠杆系数此时分母为 0、不存在，指令仍要求解释经营杠杆，没有“为 null 时说明不存在”的出口。
  - 状态 不适用（亏损）· 输入 ma1 样例改 `actualVolume:"400"` — 状态证明：`"actualProfit":"-2400.00","operatingLeverage":null` · 出站实际：同上 · 演示中（仅对照）：“…安全边际 −100.00，安全边际率 −25.00%。…经营杠杆系数说明销量变动 1% 时利润变动几个百分点。” · **假（无据）**：同上。零销量输入（`actualVolume:"0"`，`"operatingLeverage":null`）同属此状态，文本相同。
  - 教材说明：恰好保本时经营杠杆系数趋于无穷，亏损时为负，教材不作杠杆解释（CPA《财务成本管理》杠杆原理）。
- **MA1-3**（N（已区分））
  - 状态 精确相等 · 输入 ma1 样例改 `unitVariableCost:"60"`（第 2 轮脚本「MA-1 price = unit variable cost」）— 状态证明：单价 60 = 单位变动成本 60，上下文 `{"status":"invalid","issues":[{"path":["unitVariableCost"],"code":"contribution_not_positive"}]}` · 出站实际（固定文本）：“When `context.result.status` is invalid, explain the issues (contribution_not_positive means price does not exceed unit variable cost, so there is no break-even point); do not guess.” · 演示中：“演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。单价减单位变动成本是单位边际贡献…”（无数字） · 演示英：“Demo interpretation: … Price less unit variable cost is the unit contribution…” · 真：单位边际贡献 = 0，无保本点；“does not exceed”涵盖相等。
  - 状态 不适用 · 输入 ma1 样例改 `unitVariableCost:"70"`（第 2 轮脚本「MA-1 price < unit variable cost」）— 状态证明：单价 60 < 70，同一 invalid 代码 · 出站实际：同上句 · 演示中 / 英：与上一状态逐字相同 · 真：单位边际贡献 < 0，无保本点（教材 ma1 定义）。
- **MA1-4**（N（已区分））
  - 状态 精确相等 · 输入 ma1 样例改 `actualVolume:"500"` — 状态证明：`"operatingLeverage":null` · 演示中：“这组数字的单位边际贡献 24.00，保本量 500.00，保本额 30,000.00，安全边际 0.00，安全边际率 0.00%。” · 演示英：“For these numbers: unit contribution 24.00, break-even volume 500.00, break-even sales 30,000.00, margin of safety 0.00, margin of safety ratio 0.00%.” · 真：省略不存在的杠杆系数。
  - 状态 不适用 · 输入 ma1 样例改 `actualVolume:"0"`（第 2 轮脚本「MA-1 zero volume」）— 状态证明：`"ratio":null`、`"operatingLeverage":null` · 演示中：“…保本额 30,000.00，安全边际 −500.00。” · 演示英：“…break-even sales 30,000.00, margin of safety −500.00.” · 真：安全边际率与杠杆系数都省略。亏损输入（`actualVolume:"400"`）同属此状态：演示只省略杠杆系数，“安全边际率 −25.00%”为真。

无其他有条件论断。演示中“实际销量超出保本销量的部分就是安全边际，越大越安全”“经营杠杆系数说明销量变动 1% 时利润变动几个百分点”是一般定义句。

---

#### MA-2 标准成本差异 · `variance`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:76–83`；claims 钩子：无
- 判定：`varianceVerdict`（`packages/core/src/domain/standard-cost.ts:168–171`），取值 `even` / `unfavourable` / `favourable`。
  - 它比较的是已舍入的差异金额。价格差异 = 实际成本 − 标准成本 − 用量差异，三者各自舍入（`standard-cost.ts:104–111`）。
  - 上下文在 `ai-interpret-scopes/variance.ts:93` 取值。
- 演示：`packages/infra/src/demo-ai-variance.ts`，由 `demo-ai-interpret.ts:101` 分发
- 页面判定位置：服务端 `packages/core/src/application/management-accounting/variance.ts:119` 调用同一 `varianceVerdict`，页面经 `/api/v1/ma/variance`（`packages/web/src/management/use-variance.ts:12`）取结果，`variance-result.tsx:33` 显示 `variance.verdict.${verdict}`（共用同一判定）；标签 `variance-labels.ts:106–108`（有利 / 不利 / 持平），英文 `:38–40`。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA2-1 | 出站要求按 verdict 说“favourable, unfavourable or even”；演示为“（有利）/（不利）/（持平）”；页面为“有利/不利/持平” | 出站 / 演示 / 页面 | `standard-cost.ts:168`，比较舍入后的差额 | 不可能（全部输入必填且 > 0，`standard-cost.ts:66`、`:80`） | 不可能（同上，每项差异都有数量和价格） | **可能**（实际价格 = 标准价格，但舍入尾差为 ±0.01） | 不可能（同上） | **P1** |
| MA2-2 | “…and its likely causes: price and rate variances point to purchasing and pay…” | 出站 | 同上，verdict `even` 时无出口 | 不可能 | 不可能 | **可能**（实际 = 标准；或价格相等仅余舍入尾差） | 不可能 | **P1** |

**复现与判据**：
- **MA2-1**（P1）
  - 状态 精确相等（价格相等、有舍入尾差）· 输入 `ma2Rounding`（`packages/core/src/textbook/ma2-standard-cost.ts:90`；第 2 轮脚本「MA-2 ma2Rounding」）— 状态证明：`standardPrice` = `actualPrice` = `"0.005"`，上下文 `{"kind":"materialsPrice","amount":"-0.01","verdict":"favourable"}` · 出站实际（固定文本，与输入无关）：“For each of the four variances say whether it is favourable, unfavourable or even (`verdict`) and its likely causes…” · 演示中：“材料价格差异 −0.01（有利）” · 演示英：“materials price variance −0.01 (favourable)” · 页面：同一 verdict `favourable` 经 `variance-result.tsx:33` 显示 `variance-labels.ts:106`“有利”/ `:38`“Favourable”；页面实际渲染转 QA（输入 `ma2Rounding`，另需按页面要求填七个科目） · **假**：价格差异的经济含义是 (实际价格 − 标准价格) × 实际用量 = 0，应为持平；−0.01 只是舍入尾差（教材 `ma2-standard-cost.ts:108` 注释“0.01 − 0.01 − 0.01”，为分录平衡挤入），判“有利”无据。出站要求模型照 `verdict` 说有利，同样为假。
  - 同一状态第二例 · 输入 ma2 样例改 `units:"1"`、`standardHours:"1"`、`standardRate:"1.005"`、`actualHours:"2"`、`actualRate:"1.005"`（第 2 轮脚本「MA-2 labour rate equal (1.005) with rounding residue」）— 状态证明：实际工资率 = 标准工资率 = 1.005，上下文 `{"kind":"labourRate","amount":"-0.01","verdict":"favourable"}` · 出站实际：同上句 · 演示中：“人工工资率差异 −0.01（有利）” · 演示英：“labour rate variance −0.01 (favourable)” · 页面：`variance-labels.ts:106`“有利”，渲染转 QA（本输入） · **假**。
  - 同一状态无尾差的对照 · 输入 actual = standard（ma2 样例改 AQ 2000、AP 15、AH 500、AR 40；第 2 轮脚本「MA-2 actual = standard」）— 状态证明：四项 `"amount":"0.00","verdict":"even"` · 演示中：“材料价格差异 0.00（持平）；材料数量差异 0.00（持平）；人工工资率差异 0.00（持平）；人工效率差异 0.00（持平）” · 演示英：“materials price variance 0.00 (even); …” · 页面：`variance-labels.ts:108`“持平”/ `:40`“Even”，渲染转 QA · 真。
- **MA2-2**（P1，组长裁定）
  - 状态 精确相等 · 输入 actual = standard（同上）— 状态证明：四项 `"verdict":"even"` · 出站实际（固定文本，与输入无关）：“For each of the four variances say whether it is favourable, unfavourable or even (`verdict`) and its likely causes: price and rate variances point to purchasing and pay, quantity and efficiency variances to usage on the shop floor.” · 演示中（不在端列，仅对照）：“…人工效率差异 0.00（持平）。正数是不利差异（实际高于标准），负数是有利差异。价格、工资率差异通常追问采购价格与工资水平，数量、效率差异追问车间的用料与工时。” · 演示英：“…labour efficiency variance 0.00 (even). … Price and rate variances point to purchasing prices and pay levels…” · **假（无据）**：指令对每项差异都要求说出“可能原因”，持平的差异没有原因可指，且指令没有“持平时不指原因”的出口。按例外管理原则，持平无需追查（CPA《财务成本管理》标准成本法·成本差异分析）。
  - 同一状态第二例 · 输入 `ma2Rounding` — 状态证明：价格相等，`materialsPrice` 为 −0.01 `favourable` · 出站实际：同上句 · **假（无据）**：要求模型为一个舍入尾差找采购原因。
  - 演示中“价格、工资率差异通常追问…”是一般说法（“通常”），不陈述本次差异的原因，不计为论断。

无其他有条件论断。“正数是不利差异…负数是有利差异”是一般符号规则。

---

#### MA-5 弹性预算与制造费用差异 · `flexibleBudget`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:133–143`；claims 钩子：无
- 判定：`variance()`（`packages/core/src/contracts/flexible-budget-calc.ts:88–92`），金额为 0 时 `even`，否则依“越大越好”给出 `favourable` / `unfavourable`。
  - 变动制造费用耗费差异 = 实际 − 已分配 − 效率差异，各项分别舍入（`:169`）。
  - 固定制造费用产量差异 = 预算 − 已分配（`:172`）。
- 演示：`packages/infra/src/demo-ai-flexible-budget.ts`，由 `demo-ai-interpret.ts:105` 分发
- 页面判定位置：`packages/web/src/management/use-flexible-budget.ts:50` 调用 `calculateFlexibleBudget`，`flexible-budget-result.tsx:15` 显示 `flexibleBudget.verdict.${verdict}`（共用同一判定）；标签 `flexible-budget-labels.ts:121–123`（有利 / 不利 / 持平），英文 `:61–63`。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA5-1 | 出站要求“quote each `verdict` (favourable, unfavourable or even)”；演示为“（有利）/（不利）/（持平）”；页面为“有利/不利/持平” | 出站 / 演示 / 页面 | `flexible-budget-calc.ts:88–92`、`:169`，比较舍入后的差额 | 不可能（字段必填；只有 budgetUnits 和 standardHoursPerUnit 须 > 0，`flexible-budget.ts:34–37`） | 可能（无固定制造费用） | **可能**（实际变动制造费用 = AH × SR，但耗费差异为 −0.01） | 可能（分配率为 0） | **P1** |
| MA5-2 | 固定制造费用产量差异和变动制造费用效率差异为“0.00（持平）”，同时有“固定制造费用产量差异只说明产能利用不足或超额” | 出站 / 演示 / 页面 | 同上，`even` 同时覆盖几种情况 | 不可能 | 可能（固定制造费用预算为 0） | 可能（实际产量 = 预算产量） | 可能（分配率为 0） | P2 |

**复现与判据**：
- **MA5-1**（P1）
  - 状态 精确相等 · 输入 `{"budgetUnits":"1","actualUnits":"1",…,"standardHoursPerUnit":"1","variableOverheadRate":"0.005",…,"actualHours":"2","actualVariableOverhead":"0.01",…}`（第 2 轮脚本「MA-5 actual VOH = AH × SR…」）— 状态证明：实际变动制造费用 0.01 = 实际工时 2 × 标准分配率 0.005，上下文 `{"kind":"variableSpending","amount":"-0.01","verdict":"favourable"}` · 出站实际（固定文本，与输入无关）：“…then the four overhead variances in `context.result.overhead.variances`; quote each `verdict` (favourable, unfavourable or even).” · 演示中：“变动制造费用耗费差异 −0.01（有利），变动制造费用效率差异 0.01（不利）” · 演示英：“variable overhead spending variance −0.01 (favourable), variable overhead efficiency variance 0.01 (unfavourable)” · 页面：`flexible-budget-result.tsx:15` 显示 `flexible-budget-labels.ts:121`“有利”/ `:61`“Favourable”；页面实际渲染转 QA（本输入） · **假**：耗费差异 = 0.01 − 0.01 = 0，应为持平；−0.01 是效率差异 0.005 舍入为 0.01 后挤出的尾差，判“有利”无据（CPA《财务成本管理》变动制造费用耗费差异定义）。
  - 状态 从未产生 · 输入 ma5 样例改 `fixedOverheadBudget:"0"`、`actualFixedOverhead:"0"`（第 2 轮脚本「MA-5 no fixed overhead」）— 状态证明：固定制造费用预算与实际都为 0，上下文 `fixedSpending`、`fixedVolume` 均 `"amount":"0.00","verdict":"even"` · 出站实际：同上句 · 演示中：“…固定制造费用耗费差异 0.00（持平），固定制造费用产量差异 0.00（持平）。” · 演示英：“…fixed overhead spending variance 0.00 (even), fixed overhead volume variance 0.00 (even).” · 页面：`flexible-budget-labels.ts:123`“持平”/ `:63`“Even”，渲染转 QA（本输入） · 真（金额为 0，“持平”的字面意义成立；教学含义见 MA5-2）。
  - 状态 不适用 · 输入 ma5 样例改 `variableOverheadRate:"0"`、`actualVariableOverhead:"0"`（第 2 轮脚本「MA-5 no variable overhead」）— 状态证明：分配率 0、实际 0，`variableSpending`、`variableEfficiency` 均 `"0.00","even"` · 出站实际：同上句 · 演示中：“变动制造费用耗费差异 0.00（持平），变动制造费用效率差异 0.00（持平）” · 演示英：“variable overhead spending variance 0.00 (even), variable overhead efficiency variance 0.00 (even)” · 页面：`:123`“持平”，渲染转 QA（本输入） · 真（同上）。
- **MA5-2**（P2）
  - 状态 从未产生 · 输入 ma5 样例改 `fixedOverheadBudget:"0"`、`actualFixedOverhead:"0"` — 状态证明：同上 · 出站实际（固定文本）：“…quote each `verdict` (favourable, unfavourable or even).” · 演示中：“…固定制造费用产量差异 0.00（持平）。…固定制造费用产量差异只说明产能利用不足或超额，不是多花了钱。” · 演示英：“…fixed overhead volume variance 0.00 (even). … The fixed overhead volume variance only shows capacity used below or above plan; it is not extra spending.” · 页面：`flexible-budget-labels.ts:123`“持平”，渲染转 QA（本输入） · 真（字面）。
  - 状态 精确相等 · 输入 ma5 样例改 `actualUnits:"1200"`（第 2 轮脚本「MA-5 actual volume = budget volume (1200)」）— 状态证明：实际产量 = 预算产量 1200，`{"kind":"fixedVolume","amount":"0.00","verdict":"even"}` · 出站实际：同上句 · 演示中：“…销量差异 0.00（持平）；…固定制造费用产量差异 0.00（持平）。…固定制造费用产量差异只说明产能利用不足或超额，不是多花了钱。” · 演示英：“…sales volume variance 0.00 (even). … fixed overhead volume variance 0.00 (even). …” · 页面：`:123`“持平”，渲染转 QA（本输入） · 真。
  - 状态 不适用 · 输入 ma5 样例改 `variableOverheadRate:"0"`、`actualVariableOverhead:"0"` — 状态证明：同 MA5-1 · 出站实际：同上句 · 演示中：“变动制造费用耗费差异 0.00（持平），变动制造费用效率差异 0.00（持平）” · 演示英：“variable overhead spending variance 0.00 (even), variable overhead efficiency variance 0.00 (even)” · 页面：`:123`“持平”，渲染转 QA（本输入） · 真（字面）。
  - 第 2 轮规则复核：出站只要求“quote each `verdict`”，每个状态下 `even` 都是真实取值，没有要求解释原因或方向；演示“只说明产能利用不足或超额，不是多花了钱”是对该指标含义的一般限定，没有断言本次存在不足或超额。故不记 P1，按教学含义检验：
  - 判据，分状态的教材解释：
    - 产量 = 预算时，产能利用与计划一致，产量差异为 0（CPA《财务成本管理》固定制造费用三因素/二因素分析）。
    - 无固定制造费用时，没有可分摊的固定成本，产量差异这一概念不适用，谈不上“产能利用”。
    - 分配率为 0 时，工时效率不影响变动制造费用，效率差异不适用，原因与“工时与标准一致”不同。
  - 原因与下一步不同，但都显示为“持平”，故 P2。

无其他有条件论断。

---

#### MA-6 资本预算 · `capitalBudget`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:144–153`；claims 钩子：无
- 判定：
  - 回收期 `packages/core/src/contracts/capital-budgeting-calc.ts:57`（累计 `total >= 0n`，未回收为 null）。
  - IRR `packages/core/src/contracts/capital-budgeting-irr.ts:89`、`:92`，取值 `noSignChange` / `multipleSignChanges` / `outOfRange`。
- 演示：`packages/infra/src/demo-ai-capital-budget.ts`，由 `demo-ai-interpret.ts:106` 分发
- 页面判定位置：`packages/web/src/management/use-capital-budgeting.ts:47` 调用 `calculateCapitalBudget`；`capital-budgeting-result.tsx:8–11`（paybackText：null →`capitalBudgeting.notRecovered`，否则 `capitalBudgeting.years`）、`:15`（irr.reason）共用同一判定。标签：`capital-budgeting-labels.ts:95`“期内未回收”/ `:43`“Not recovered within the years given”，`:94`“{value} 年”/ `:42`“{value} years”，`:96–98` / `:44–48` 三种 IRR 原因。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA6-1 | “Say whether the project earns more than `context.inputs.discountRate` percent.” | 出站 | NPV 符号；无“等于”提示 | 不可能（折现率必填，`capital-budgeting.ts:56–59`） | 不可能（投资必须 > 0，`capital-budgeting.ts:53`） | 可能（NPV = 0，IRR = 折现率） | 可能（IRR notApplicable，无报酬率可比） | P2 |
| MA6-2 | “payback … (null: not recovered within the years given)”；演示为“期内未回收” | 出站 / 演示 / 页面 | `capital-budgeting-calc.ts:57`，null 或年数 | 不可能 | 可能（从无流入） | 可能（累计恰为 0，记为当年末） | 可能（有流入但期内未收回） | N（已区分） |
| MA6-3 | “when `irr.status` is notApplicable, say why from `irr.reason` and never give a rate”；演示为“现金流量没有由负转正，内含报酬率不适用”等 | 出站 / 演示 / 页面 | `capital-budgeting-irr.ts:89`、`:92`，三种 reason | 不可能 | 可能（noSignChange） | 不可能（不是比较） | 可能（multipleSignChanges / outOfRange） | N（已区分） |

**复现与判据**：
- **MA6-1**（P2，是非指令，组长裁定保留）
  - 状态 精确相等 · 输入 `{"initialInvestment":"100","discountRate":"10","cashFlows":["110"]}`（第 2 轮脚本「MA-6 NPV exactly 0」）— 状态证明：`"npv":"0.00"`，`"irr":{"status":"value","rate":"10.00"}` = 折现率 10% · 出站实际（固定文本，与输入无关）：“Say whether the project earns more than `context.inputs.discountRate` percent.” · 演示中（不在端列，仅对照）：“按折现率 10%，净现值 0.00 元，现值指数 1.0000，…内含报酬率 10.00%。净现值大于 0 说明项目的报酬高于折现率…” · 指令为是非问，本状态真实答案“否，恰好等于”存在 · 教材说明：NPV = 0 时项目报酬率恰等于必要报酬率，不增不减企业价值，理论上可接受；与“未超过、应放弃”不同（CPA《财务成本管理》投资项目评价·净现值法）。
  - 状态 不适用 · 输入 `{"initialInvestment":"100","discountRate":"10","cashFlows":["0","-10"]}`（第 2 轮脚本「MA-6 no inflow ever」）— 状态证明：`"irr":{"status":"notApplicable","reason":"noSignChange"}`，`"npv":"-108.26"` · 出站实际：同上句 · 演示中（仅对照）：“…现金流量没有由负转正，内含报酬率不适用。” · 本状态真实答案“否（NPV 为负）”存在 · 教材说明：IRR 不存在时只能按 NPV 判断报酬是否超过折现率。
  - 是非二分会把“等于”并入“没有超过”，教学结论不同，故 P2。演示句“净现值大于 0 说明…”是条件一般句，NPV = 0 时其前提不成立，不为假。
- **MA6-2**（N（已区分））
  - 状态 从未产生 · 输入 `{"initialInvestment":"100","discountRate":"10","cashFlows":["0","-10"]}` — 状态证明：无任何正流入，`"payback":null,"discountedPayback":null` · 出站实际（固定文本）：“Quote the net present value (`npv`), profitability index, payback and discounted payback in years (null: not recovered within the years given) and the internal rate of return…” · 演示中：“静态回收期 期内未回收，折现回收期 期内未回收” · 演示英：“the payback period not recovered within the years given, the discounted payback not recovered within the years given” · 页面：`capital-budgeting-result.tsx:9` → `capital-budgeting-labels.ts:95`“期内未回收”/ `:43`；渲染转 QA（本输入） · 真。
  - 状态 不适用（回收点不在期内）· 输入 `{"initialInvestment":"100","discountRate":"10","cashFlows":["50"]}`（第 2 轮脚本「MA-6 partly recovered」）— 状态证明：累计 −50，`"payback":null` · 出站实际：同上句 · 演示中：“静态回收期 期内未回收，折现回收期 期内未回收，内含报酬率 −50.00%” · 演示英：“the payback period not recovered within the years given…” · 页面：同上标签，渲染转 QA（本输入） · 真。
  - 状态 精确相等 · 输入 `{"initialInvestment":"100","discountRate":"0","cashFlows":["40","60"]}`（第 2 轮脚本「MA-6 cumulative exactly 0 at year 2 end」）— 状态证明：累计第 2 年末恰为 0，`"payback":"2.00","discountedPayback":"2.00"` · 出站实际：同上句 · 演示中：“静态回收期 2.00 年，折现回收期 2.00 年” · 演示英：“the payback period 2.00 years, the discounted payback 2.00 years” · 页面：`capital-budgeting-result.tsx:10` → `capital-budgeting-labels.ts:94`“{value} 年”，渲染转 QA（本输入） · 真：按教材累计现金流量为 0 即收回。
- **MA6-3**（N（已区分））
  - 状态 从未产生 · 输入 `["0","-10"]`（同上）— 状态证明：`"reason":"noSignChange"` · 出站实际（固定文本）：“…when `irr.status` is notApplicable, say why from `irr.reason` and never give a rate.” · 演示中：“现金流量没有由负转正，内含报酬率不适用” · 演示英：“the cash flows never turn from negative to positive, so there is no IRR” · 页面：`capital-budgeting-result.tsx:15` → `capital-budgeting-labels.ts:96`“现金流量没有由负转正，内含报酬率不适用。”，渲染转 QA（本输入） · 真。
  - 状态 不适用（多次变号）· 输入 `{"initialInvestment":"100","discountRate":"10","cashFlows":["230","-132"]}`（第 2 轮脚本「MA-6 multiple sign changes」）— 状态证明：`"reason":"multipleSignChanges"` · 出站实际：同上句 · 演示中：“现金流量多次变号，内含报酬率可能不唯一” · 演示英：“the cash flows change sign more than once, so the IRR may not be unique” · 页面：`:97`，渲染转 QA（本输入） · 真（CPA《财务成本管理》内含报酬率法局限）。
  - 状态 不适用（超出范围）· 输入 `{"initialInvestment":"1","discountRate":"10","cashFlows":["100"]}`（第 2 轮脚本「MA-6 IRR above 1,000%」）— 状态证明：`"reason":"outOfRange"` · 出站实际：同上句 · 演示中：“内含报酬率超出 −99%～1,000%” · 演示英：“the IRR lies outside −99% to 1,000%” · 页面：`:98`，渲染转 QA（本输入） · 真。

无其他有条件论断。

---

#### MA-7 作业成本法 · `activityCosting`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:154–163`；claims 钩子：无
- 判定：`verdictOf`（`packages/core/src/contracts/activity-costing-calc.ts:89–90`，按精确差额取 `undercosted` / `overcosted` / `even`）。无人工工时时 `notApplicable`，reason 为 `zeroLaborHours`（`:70–73`、`:85`、`:99`）。演示用 `activityCostingExtremes` 选产品（`demo-ai-activity-costing.ts:43–48`）。
- 演示：`packages/infra/src/demo-ai-activity-costing.ts`，由 `demo-ai-interpret.ts:107` 分发
- 页面判定位置：`packages/web/src/management/use-activity-costing.ts:92` 调用 `calculateActivityCosting`，`activity-costing-result.tsx:70` 显示 verdict、`:60–62` 显示不适用（共用同一判定）；标签 `activity-costing-labels.ts:130–132`（传统法低估 / 传统法高估 / 持平）、`:133`“不适用（直接人工工时合计为 0）”，英文 `:66–69`。页面不调用 `activityCostingExtremes`。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA7-1 | “传统法低估 / 传统法高估 / 两种方法持平 X”；“（无直接人工工时，传统法不适用）”；出站中“When `traditional.status` is notApplicable … give no traditional figure” | 出站 / 演示 / 页面 | `activity-costing-calc.ts:89–90`，精确差额；`:99` notApplicable | 不可能（产量须 > 0，`activity-costing.ts:47`；字段必填） | 可能（工时全为 0） | 可能（单产品，或动因与工时成比例） | 可能（工时全为 0） | N（已区分） |
| MA7-2 | “Explain which activities drive the gap.” | 出站 | 同上，`even` 或 notApplicable 时无差额 | 不可能 | **可能**（无工时） | **可能**（全部持平） | **可能**（无工时） | **P1** |

**复现与判据**：
- **MA7-1**（N（已区分））
  - 状态 精确相等 · 输入两产品、准备次数 40/10、机器小时 4000/1000（与工时 4000/1000 成比例；第 2 轮脚本「MA-7 drivers proportional to labour hours (all even)」）— 状态证明：两产品 `"difference":"0.00","verdict":"even"` · 出站实际（固定文本）：“Quote each activity's `rate`, then per product its activity-based unit cost (`abcUnitCost`) against the labour-hour unit cost (`traditional.unitCost`) and the `verdict`: undercosted means the single labour-hour rate understates that product.” · 演示中：“两种方法持平 A：作业成本法单位成本 134.00 元，传统法 134.00 元；两种方法持平 B：作业成本法单位成本 230.00 元，传统法 230.00 元。” · 演示英：“both methods agree on A: 134.00 yuan a unit by activities, 134.00 by labor hours; both methods agree on B: …” · 页面：`activity-costing-result.tsx:70` → `activity-costing-labels.ts:132`“持平”/ `:68`“Even”，渲染转 QA（本输入） · 真。单产品输入（第 1 轮脚本「MA-7 one product (exact tie)」）同属此状态：演示中“两种方法持平 A：作业成本法单位成本 150.00 元，传统法 150.00 元”，真。
  - 状态 从未产生 / 不适用（同一输入同时处于两状态：整个期间没有人工工时，传统法的比较对象也不存在）· 输入 ma7 样例把两产品 `laborHours` 改为 `"0"`（第 2 轮脚本「MA-7 no labour hours」）— 状态证明：`"traditional":{"status":"notApplicable","reason":"zeroLaborHours"}` · 出站实际（固定文本）：“When `traditional.status` is notApplicable there are no labour hours: give no traditional figure.” · 演示中：“A（标准款） 作业成本法单位成本 128.00 元（无直接人工工时，传统法不适用）；B（定制款） 作业成本法单位成本 360.00 元（无直接人工工时，传统法不适用）” · 演示英：“A（标准款） costs 128.00 yuan a unit by activities (no labor hours, so no traditional cost)…” · 页面：`activity-costing-result.tsx:60–62` → `activity-costing-labels.ts:133`“不适用（直接人工工时合计为 0）”/ `:69`，渲染转 QA（本输入） · 真：无分配基础时传统法无法计算。
- **MA7-2**（P1，组长裁定）
  - 状态 精确相等 · 输入同上“成比例”输入 — 状态证明：两产品 `verdict` 均 `even`，差额 0.00 · 出站实际（固定文本，与输入无关）：“…and the `verdict`: undercosted means the single labour-hour rate understates that product.” “Explain which activities drive the gap.” · 演示中（不在端列，仅对照）：“两种方法持平 A：…传统法 134.00 元；两种方法持平 B：…传统法 230.00 元。” · **假（无据）**：没有差距，指令仍要求解释哪些作业造成差距，且没有“持平时说明无差距”的出口。教材：各作业动因耗用比例与人工工时一致时单一工时分配率不扭曲成本（CPA《财务成本管理》作业成本法·成本扭曲成因）。
  - 状态 从未产生 / 不适用（同一输入）· 输入工时全为 0 — 状态证明：`notApplicable`/`zeroLaborHours` · 出站实际：“Explain which activities drive the gap.” “When `traditional.status` is notApplicable there are no labour hours: give no traditional figure.” · 演示中（仅对照）：“…（无直接人工工时，传统法不适用）” · **假（无据）**：该状态的出口只禁止给传统法数字，没有说明不存在可解释的差距，“Explain which activities drive the gap”仍无条件适用。
  - 演示句“…小批量产品耗用得多而工时少，所以传统法会低估它的成本”是带前提的一般机理句，持平例中前提不成立而非为假，不计为论断。

---

#### MA-8 分步法（约当产量） · `processCosting`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:173–183`；claims 钩子：无
- 判定：
  - FIFO 为 `notApplicable`，reason 为 `openingNotCompleted`（`packages/core/src/contracts/process-costing-calc.ts:109–110`）或 `zeroEquivalentUnits`（`:118–119`）。
  - `averageUnitCost` 为 `notApplicable`，reason 为 `noUnitsCompleted`（`packages/core/src/contracts/process-costing-shown.ts:68–71`）。
  - 演示中的月末在产品相等分支见 `demo-ai-process-costing.ts:35`。
  - 无月初在产品时，期初成本必须为 0（`packages/core/src/contracts/process-costing.ts:88–89`），所以两种方法结果相同。
- 演示：`packages/infra/src/demo-ai-process-costing.ts`，由 `demo-ai-interpret.ts:109` 分发
- 页面判定位置：`packages/web/src/management/use-process-costing.ts:54` 调用 `calculateProcessCosting`；`process-costing-result.tsx:34`、`:91`、`:101` 显示 reason（共用同一判定），标签 `process-costing-labels.ts:140`、`:144`（英文 `:69`、`:74`）。MA8-1～MA8-4 只在演示端（`demo-ai-process-costing.ts` 的固定或分支句），页面不输出这些句子；页面教学静文见 MA8-3 附注。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA8-1 | “与 Y 元口径不同：后者把月初在产品的成本也摊进了完工产品” / “which also spreads the opening work's cost over the units completed” | 演示 | `demo-ai-process-costing.ts:24–25`，只要 FIFO 有值就输出，不看月初在产品 | 不可能（字段必填） | **可能**（无月初在产品，`openingUnits` 可为 0） | 可能（有月初在产品、单价相同，句子为真） | **可能**（同一输入：无月初在产品） | **P1** |
| MA8-2 | “两种方法分配的是同一笔总成本，只是在完工产品与月末在产品之间分法不同” / “they only split it differently” | 演示 | `demo-ai-process-costing.ts:55`、`:60`，无条件输出 | 不可能 | **可能**（无月初在产品，两法分配完全相同） | **可能**（单价相同，两法结果相同） | **可能**（FIFO 不适用，只有一种方法） | **P1** |
| MA8-3 | “…所以两种方法的单位成本不同” / “so the unit costs differ” | 演示（教学原理段） | `demo-ai-process-costing.ts:57`、`:62`，无条件输出 | 不可能 | **可能**（无月初在产品） | **可能**（单价相同） | **可能**（FIFO 不适用，无 FIFO 单位成本） | **P1** |
| MA8-4 | “两种方法的月末在产品成本都是 X 元” / “月末在产品成本：加权平均法 X 元，先进先出法 Y 元” | 演示 | `demo-ai-process-costing.ts:35`，按相等分支 | 不可能 | 可能 | 可能 | 可能（FIFO 不适用时只报一个） | N（已区分） |
| MA8-5 | 出站要求“When `averageUnitCost.status` or `fifo.status` is notApplicable, say why from `reason` and give no figure”；演示为“先进先出法本月不适用”“本月无完工产品，所以没有完工产品平均单位成本” | 出站 / 演示 / 页面 | `process-costing-calc.ts:110`、`:119`；`process-costing-shown.ts:70` | 不可能 | 可能（本月无完工） | 不可能（不是比较） | 可能（完工 < 月初） | N（已区分） |

**复现与判据**：
- **MA8-1**（P1）
  - 状态 从未产生 / 不适用（同一输入同时处于两状态：整月没有月初在产品，“月初在产品的成本”这一对象也不存在）· 输入 `{"openingUnits":"0","openingCompletion":"0","openingMaterials":"0","openingConversion":"0","unitsStarted":"1000","unitsCompleted":"800","endingCompletion":"50","currentMaterials":"20000.00","currentConversion":"18000.00"}`（第 2 轮脚本「MA-8 no opening work in process」）— 状态证明：`openingUnits` 0，两法 `unitCost.total` 均 `"40.00"`，`"difference":{"status":"value","completed":"0.00","endingWip":"0.00"}` · 演示中：“完工产品平均单位成本：加权平均法 40.00 元，先进先出法 40.00 元。先进先出法的约当产量单位成本 40.00 元只按本月成本计算，与 40.00 元口径不同：后者把月初在产品的成本也摊进了完工产品。” · 演示英：“…FIFO's cost per equivalent unit, 40.00, covers this month's costs only and differs from 40.00, which also spreads the opening work's cost over the units completed.” · **假**：没有月初在产品，完工产品成本中没有月初成本可摊；“differs from 40.00”与同句相等数字矛盾。教材：没有月初在产品时，加权平均法与先进先出法结果相同（CPA《会计》/《成本会计》约当产量法）。
  - 状态 精确相等 · 输入 opening 100 件 50%、期初 1000/500、本月 9000/8500（第 2 轮脚本「MA-8 opening WIP at this month's unit costs (exact tie)」）— 状态证明：两法 `unitCost.total` 均 `"20.00"`，差额 0.00/0.00 · 演示中：“…先进先出法 20.00 元。先进先出法的约当产量单位成本 20.00 元只按本月成本计算，与 20.00 元口径不同：后者把月初在产品的成本也摊进了完工产品。” · 演示英：“…differs from 20.00, which also spreads the opening work's cost over the units completed.” · 真：确有月初成本被摊入，口径确实不同。
- **MA8-2**（P1）
  - 状态 从未产生 · 输入“no opening work in process”（同上）— 状态证明：差额 `"completed":"0.00","endingWip":"0.00"` · 演示中：“两种方法的月末在产品成本都是 6000.00 元。两种方法分配的是同一笔总成本，只是在完工产品与月末在产品之间分法不同。” · 演示英：“Ending work in process is 6000.00 by both methods. Both methods share out the same total cost; they only split it differently between the units completed and the work still in process.” · **假**：同一段刚说两法月末在产品相同，完工产品也相同，分法并无不同。`ma8NoUnitsCompleted`（`ma8-process-costing.ts:156`，也无月初在产品）同样输出“两种方法的月末在产品成本都是 1500.00 元。两种方法分配的是同一笔总成本，只是…分法不同。”
  - 状态 精确相等 · 输入“exact tie”（同上）— 状态证明：差额 0.00/0.00 · 演示中：“两种方法的月末在产品成本都是 3000.00 元。两种方法分配的是同一笔总成本，只是在完工产品与月末在产品之间分法不同。” · 演示英：“Ending work in process is 3000.00 by both methods. Both methods share out the same total cost; they only split it differently…” · **假**：同上。
  - 状态 不适用 · 输入 `ma8OpeningNotCompleted`（`ma8-process-costing.ts:137`；第 2 轮脚本同名用例）— 状态证明：`"fifo":{"status":"notApplicable","reason":"openingNotCompleted"}`，`"difference":{"status":"notApplicable","reason":"fifoNotApplicable"}` · 演示中：“加权平均法下完工产品平均单位成本 67.95 元；先进先出法本月不适用。月末在产品成本 44287.89 元。两种方法分配的是同一笔总成本，只是在完工产品与月末在产品之间分法不同。” · 演示英：“…FIFO does not apply this month. Ending work in process is 44287.89. Both methods share out the same total cost; they only split it differently…” · **假（无据）**：本月只有加权平均法一种结果，“两种方法…分法不同”所比较的 FIFO 分配不存在。
- **MA8-3**（P1）
  - 状态 从未产生 · 输入“no opening work in process” — 状态证明：两法单位成本均 40.00 · 演示中（教学原理段）：“会计原理：…先进先出法先把月初在产品做完，单位成本只用本月成本除以本月约当产量，所以两种方法的单位成本不同。” · 演示英：“Accounting principles: … FIFO finishes the opening work first and divides only this month's costs by this month's equivalent units, so the unit costs differ.” · **假**：同一回答中两法单位成本均为 40.00；没有月初在产品可“先做完”。
  - 状态 精确相等 · 输入“exact tie” — 状态证明：两法单位成本均 20.00 · 演示中 / 英：与上一状态的原理段逐字相同 · **假**：同一回答中两法单位成本相等。教材：两法单位成本只有在月初在产品存在且其单位成本与本月不同时才不同。
  - 状态 不适用 · 输入 `ma8OpeningNotCompleted` — 状态证明：FIFO notApplicable · 演示中 / 英：原理段逐字相同（“…所以两种方法的单位成本不同。”/“…so the unit costs differ.”） · **假（无据）**：本月没有 FIFO 单位成本，“两种方法的单位成本不同”无比较对象。
  - 附注：页面教学静文 `packages/web/src/management/process-costing-labels.ts:148`（“所以约当产量单位成本不同”）有同类表述。它不经同一判定函数，属 AUDIT-01 范围，此处不计数，仅提示。
- **MA8-4**（N（已区分））
  - 状态 从未产生 · 输入“no opening work in process” — 状态证明：`endingWip` 差额 0.00 · 演示中：“两种方法的月末在产品成本都是 6000.00 元。” · 演示英：“Ending work in process is 6000.00 by both methods.” · 真。
  - 状态 精确相等 · 输入“exact tie” — 演示中：“两种方法的月末在产品成本都是 3000.00 元。” · 演示英：“Ending work in process is 3000.00 by both methods.” · 真。
  - 状态 不适用 · 输入 `ma8OpeningNotCompleted` — 状态证明：FIFO notApplicable · 演示中：“月末在产品成本 44287.89 元。” · 演示英：“Ending work in process is 44287.89.” · 真（只报一个，不比较）。
  - 对照（非前提缺位）：ma8 样例（第 1 轮脚本「MA-8 sample」）演示中“月末在产品成本：加权平均法 10380.00 元，先进先出法 10800.00 元。”
- **MA8-5**（N（已区分））
  - 状态 从未产生 · 输入 `ma8NoUnitsCompleted`（`ma8-process-costing.ts:156`；第 2 轮脚本同名用例）— 状态证明：`unitsCompleted` 0 · 出站实际（固定文本，与输入无关）：“When `averageUnitCost.status` or `fifo.status` is notApplicable, say why from `reason` and give no figure.” · 演示中：“本月无完工产品，所以没有完工产品平均单位成本。” · 演示英：“No units were completed this month, so there is no cost per unit completed.” · 页面：`process-costing-result.tsx:34` → `process-costing-labels.ts:144`“本月无完工产品，不适用”/ `:74`；渲染转 QA（本输入） · 真。
  - 状态 不适用 · 输入 `ma8OpeningNotCompleted` — 状态证明：`"fifo":{"status":"notApplicable","reason":"openingNotCompleted"}` · 出站实际：同上句 · 演示中：“加权平均法下完工产品平均单位成本 67.95 元；先进先出法本月不适用。” · 演示英：“The weighted-average cost per unit completed is 67.95; FIFO does not apply this month.” · 页面：`process-costing-result.tsx:91` → `process-costing-labels.ts:140`“不适用：完工数量少于月初在产品数量。”/ `:69`；渲染转 QA（本输入） · 真（演示未说 reason，但没有给出假数字）。
  - `zeroEquivalentUnits`（`process-costing-calc.ts:118–119`）本轮未单独构造输入；它与 `openingNotCompleted` 走同一出站句与同一演示分支（FIFO 非 value），页面标签 `process-costing-labels.ts:141`。

---

#### MA-9 特殊订单 · `specialOrder`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/special-order.ts:59–67`。claims 钩子有（`:83–86`）：`negativeOpportunity` 时追加 “the opportunity cost is negative, which means the displaced regular sales were themselves loss-making.”（`:70–74`）。
- 判定：
  - `specialOrderClaims`（`core/src/contracts/special-order.ts:137`）：`withinCapacity` 取被挤占数量 = 0，`negativeOpportunity` 取机会成本 < 0。
  - `decisionOf`（`special-order-shown.ts:95`）：取值 accept / reject / indifferent。
- 演示：`infra/src/demo-ai-special-order.ts`，各段位置如下：
  - `decisionSentence` `:19–36`
  - `displacedSentence` `:39–48`
  - `fixedCostSentence` `:51–55`
  - 格言 `:70`、`:75`
  - 原理 `:72`、`:77`
- 页面：`web/src/management/special-order-result.tsx:137` 调用 `specialOrderClaims`（`:140` CapacityNote，`:142–143` 负机会成本提示）；决定徽标 `:76` 用 `decisionOf`，无差别说明 `:78`。MA9-1、MA9-2 的页面端共用判定；其余行不列页面。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA9-1 | “应接受/应拒绝…”；无差别：“订单单价正好等于精确保本单价” | 演示 + 页面 `:76` | `decisionOf` `special-order-shown.ts:95`，accept/reject/indifferent | 不可能（所有字段必填） | 不可能（差量利润总有值） | 可能（`indifferent`） | 不可能 | N（已区分） |
| MA9-2 | “订单在剩余产能 N 件之内，不挤占正常销售，没有机会成本” / “fits within the spare capacity” | 演示 + 页面 `:140` | `specialOrderClaims.withinCapacity`（挤占数 = 0） | 不可能 | 可能（无挤占） | 可能（订单量 = 剩余产能） | 不可能 | N（已区分） |
| MA9-3 | “…失去的边际贡献即机会成本 X 元，是决定的关键” / “…an opportunity cost of X, decides the case” | 演示 | `withinCapacity` 为 false 的分支（`demo-ai-special-order.ts:46–47`），不看机会成本大小 | 不可能 | 不可能 | **可能**（正常售价 = 单位变动成本 → 机会成本恰为 0） | 不可能 | **P1** |
| MA9-4 | 钩子：“the opportunity cost is negative…” | 出站 | `negativeOpportunity`（< 0） | 不可能 | 可能（无挤占 → 0） | 可能（= 0） | 不可能 | N（共享事实） |
| MA9-5 | “固定成本 X 元在接受与不接受两栏相同，是无关成本”；出站 “The fixed cost is the same in both profit columns, so it is irrelevant to the decision.” | 出站 + 演示 | 无条件（`special-order.ts:59–67`；`demo-ai-special-order.ts:51–55`） | 不可能 | 可能（`fixedCost` 0） | 不可能 | 不可能 | N（共享事实） |
| MA9-6 | “订单单价高于单位变动成本并不足以说明应当接受。” | 演示 | 无条件（`:70`/`:75`） | 不可能 | 不可能 | 可能（订单价 = 单位变动成本） | 可能（订单价 < 单位变动成本） | P2 |

**复现与判据**

- **MA9-1**
  - 状态 精确相等 · 输入 `indifferent`（`core/src/textbook/ma9-special-order.ts:119`）— 状态证明：`profit "0.00"`，`decision "indifferent"`，订单价 217.50 = `minimumPrice` 217.50 · 演示中：“差量利润 0.00 元，接受与否利润相同，订单单价正好等于精确保本单价” · 演示英：“The incremental profit is 0.00: accepting or not gives the same profit, as the price equals the exact break-even price” · 页面：`special-order-result.tsx:76` 徽标 `specialOrder.decision.indifferent` “无差别”（`special-order-labels.ts:136`，英 “Indifferent” `:63`），`:78` 说明 “接受与否利润相同。”（`:137`，英 “Profit is the same whether or not the order is accepted.” `:64–65`），页面实际渲染转 QA（输入 `indifferent`）· 真。
- **MA9-2**
  - 状态 从未产生 · 输入 `{...ma9SpecialOrder.inputs, orderUnits: "1000"}`（label “MA-9 custom orderUnits=1000 (< spare 1500)”）— 状态证明：`spareCapacity "1500"`，`displacedUnits "0"`，订单 1000 严格小于剩余产能 · 演示中：“订单在剩余产能 1500 件之内，不挤占正常销售，没有机会成本。” · 演示英：“The order fits within the spare capacity of 1500 units, so no regular sales are lost and there is no opportunity cost.” · 页面：`special-order-result.tsx:140` CapacityNote 取 `withinCapacity`（`specialOrderClaims` `:137`），标签 “剩余产能 {spare} 件，订单在剩余产能之内，不挤占正常销售。”（`special-order-labels.ts:116`，英 “Spare capacity {spare} units; the order fits, displacing no regular sales.” `:40–41`），页面实际渲染转 QA（输入同上）· 真。
  - 状态 精确相等 · 输入 `noDisplacement`（`ma9-special-order.ts:101`）— 状态证明：`orderUnits "1500"` = `spareCapacity "1500"`，`displacedUnits "0"` · 演示中：“订单在剩余产能 1500 件之内，不挤占正常销售，没有机会成本。” · 演示英：“The order fits within the spare capacity of 1500 units, so no regular sales are lost and there is no opportunity cost.” · 页面：同上标签（`:116` / `:40–41`），页面实际渲染转 QA（输入 `noDisplacement`）· 真（“之内”含端点，挤占数确为 0）。
  - 挤占数 > 0 时走 MA9-3 的分支，页面改用 `specialOrder.displaced`（`:117–118`）。
- **MA9-3**
  - 状态 精确相等 · 输入 `{...ma9SpecialOrder.inputs, regularPrice: "180.00"}`（label “MA-9 custom regularPrice=unitVariableCost”）— 状态证明：正常售价 180.00 = 单位变动成本 180.00，`displacedUnits "600"`，`opportunityCost "0.00"`，`profit "69000.00"`，`decision "accept"` · 演示中：“订单超出剩余产能 1500 件，挤占正常销售 600 件，失去的边际贡献即机会成本 0.00 元，是决定的关键。” · 演示英：“The order goes beyond the spare capacity of 1500 units and displaces 600 regular units; the contribution margin lost, an opportunity cost of 0.00, decides the case.” · **假**。
  - 判据：机会成本为 0 时没有“失去的边际贡献”可言，也不可能“决定”任何事：差量利润 69000.00 元，接受与否与挤占无关。演示把一个不存在的驱动因素说成决定的关键，且该分支对机会成本为 0 没有出口，按 P1 口径（第三部分）为 P1。
  - 旁证（不属于前提缺失状态）：`negativeMargin` 对照（`:137`）的“机会成本 -6000.00 元，是决定的关键”同样不成立（见 第 1 轮脚本输出）。
- **MA9-4**
  - 状态 从未产生 · 输入 `{...ma9SpecialOrder.inputs, orderUnits: "1000"}` — 状态证明：`displacedUnits "0"`，`opportunityCost "0.00"` · 出站实际：钩子输出“(none)”；固定文本相关子句 “quote the incremental `profit`, the `opportunityCost` (the contribution margin lost on `displacedUnits` of regular sales beyond `spareCapacity`)”（固定文本，与输入无关）· 真（钩子不发出负值论断；固定子句只定义字段，照引 0 即真）。
  - 状态 精确相等 · 输入 `{...ma9SpecialOrder.inputs, regularPrice: "180.00"}` — 状态证明：`displacedUnits "600"`，`opportunityCost "0.00"` · 出站实际：钩子输出“(none)”；固定子句同上（固定文本，与输入无关）· 真（被挤占的正常销售边际贡献为零，放弃它们既无损失也无收益）。
  - 判据：两态都不需要额外论断，与“正值不说”的含义一致（教材 `ma9-special-order.ts:101`、`:137` 注释）。负值时（`negativeMargin` 对照）出站为 “Claim for this result: the opportunity cost is negative, which means the displaced regular sales were themselves loss-making.”（第 1 轮脚本输出）。
- **MA9-5**
  - 状态 从未产生 · 输入 `{...ma9SpecialOrder.inputs, fixedCost: "0.00"}`（label “MA-9 custom fixedCost=0”）— 状态证明：`profit.fixedCost "0.00"` · 出站实际：“The fixed cost is the same in both profit columns, so it is irrelevant to the decision.”（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“固定成本 0.00 元在接受与不接受两栏相同，是无关成本：利润从 1020000.00 元变为 1017000.00 元。” · 演示英：“The fixed cost of 0.00 is the same with or without the order, so it is irrelevant: profit moves from 1020000.00 to 1017000.00.” · 真。
  - 判据：固定成本为 0 时两栏都是 0，“两栏相同、与决定无关”这一关系确实存在，教学解释不变（相关成本原则，OpenStax MA ch.10），不触发 P1 口径（第三部分）。
- **MA9-6**
  - 状态 精确相等 · 输入 `{...ma9SpecialOrder.inputs, orderPrice: "180.00"}`（label “MA-9 custom orderPrice=unitVariableCost”）— 状态证明：订单价 180.00 = 单位变动成本 180.00，`profit "-87000.00"`，`decision "reject"` · 演示中：“差量利润 -87000.00 元为负，应拒绝这笔订单；…订单单价高于单位变动成本并不足以说明应当接受。” · 演示英：“The incremental profit is -87000.00, so reject the order; … A price above the unit variable cost alone does not mean the order should be accepted.” · 假（就本例而言前提不存在）。
  - 状态 不适用 · 输入 `{...ma9SpecialOrder.inputs, orderPrice: "170.00"}`（label “MA-9 custom orderPrice<unitVariableCost”）— 状态证明：订单价 170.00 < 单位变动成本 180.00，`profit "-108000.00"`，`decision "reject"` · 演示中：“差量利润 -108000.00 元为负，应拒绝这笔订单；…订单单价高于单位变动成本并不足以说明应当接受。” · 演示英：“The incremental profit is -108000.00, so reject the order; … A price above the unit variable cost alone does not mean the order should be accepted.” · 假（就本例而言前提不存在）。
  - 判据（按 P1 口径（第三部分）复核，维持 P2）：这句对所有输入无条件输出（含订单价高于变动成本、应接受的输入），是“若高于则仍不足”的条件式一般规则，没有说本例单价高于变动成本，也没有被选作本例决定的理由；它不陈述本例不存在的关系，所以不触发 P1 口径（第三部分）。但本例的正确教学解释不同：
    - 订单价 < 变动成本：每件订单都亏边际贡献，拒绝无需考虑产能（教材特殊订单定价下限 = 单位变动成本）。
    - 订单价 = 变动成本：边际贡献为零，专属成本使差量利润为负。
    - 两者都与“高于变动成本但仍不足”不同，属于 P2。

---

#### MA-10 自制或外购 · `makeOrBuy`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/make-or-buy.ts:54–63`，其中 `:60` 是 “`fullCost.unitCost` includes it, so never compare it with the purchase price”。claims 钩子无（各输入钩子尾部均为“(none)”）。
- 判定：
  - `decisionOf`（`core/src/contracts/make-or-buy-shown.ts:93`）：取值 make / buy / indifferent。
  - 演示自带 `savingFromOpportunity`（`infra/src/demo-ai-make-or-buy.ts:11–13`，条件为机会成本 > −差额）。
- 演示：`infra/src/demo-ai-make-or-buy.ts`，各段位置如下：
  - `buySentence` `:16–27`
  - `decisionSentence` `:30–40`
  - `fullCostPrinciple` `:50–54`
- 页面：`web/src/management/make-or-buy-result.tsx:85` 用 `decisionOf` 的结果（MA10-1 列页面）。页面不调用 `savingFromOpportunity`，MA10-3 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）；MA10-2 的页面原理文案 `make-or-buy-labels.ts:78` 是静态文案，同由 AUDIT-01 盘点。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA10-1 | “应自制 / 应外购 / 两者无差别” | 演示 + 页面 `:85` | `decisionOf`，make/buy/indifferent | 不可能 | 不可能 | 可能（差额 0） | 不可能 | N（已区分） |
| MA10-2 | 出站 “`fullCost.unitCost` includes it, so never compare it with the purchase price”；演示 “本例分摊的共同固定成本 X 元两种方案都会发生；完全单位成本 Y 元包含它，不能直接与外购单价比较” | 出站 + 演示 | 无条件（`make-or-buy.ts:60`；`demo-ai-make-or-buy.ts:52–53`） | 不可能 | **可能**（`allocatedFixedCost` 0） | **可能**（分摊 0 且闲置收益 0 → 完全单位成本 = 最高可接受价） | 不可能 | **P1** |
| MA10-3 | “外购省下的成本来自外购后闲置产能的收益…扣除这笔收益后自制并不更贵” | 演示 | `savingFromOpportunity`（> 严格） | 不可能 | 可能（闲置收益 0 → 不说，真） | **可能**（机会成本 = 外购节省 → 不说） | 不可能 | P2 |

**复现与判据**

- **MA10-1**
  - 状态 精确相等 · 输入 `indifferent`（`core/src/textbook/ma10-make-or-buy.ts:110`）— 状态证明：`difference "0.00"`，`decision "indifferent"`，自制相关成本 858000.00 = 外购 858000.00 · 演示中：“差额（外购 − 自制）为 0.00 元，自制与外购的相关成本都是 858000.00 元，两者无差别。” · 演示英：“The difference (buy less make) is 0.00: making and buying both cost 858000.00, so the two are indifferent.” · 页面：`make-or-buy-result.tsx:85` 徽标 “无差别”（`make-or-buy-labels.ts:130`，英 “Indifferent” `:58`），`:87` 说明 “自制与外购成本相同。”（`:131`，英 “Making and buying cost the same.” `:59`），页面实际渲染转 QA（输入 `indifferent`）· 真。
- **MA10-2**
  - 状态 从未产生 · 输入 `{...ma10MakeOrBuy.inputs, allocatedFixedCost: "0.00"}`（label “MA-10 custom allocatedFixedCost=0”）— 状态证明：`fullCost.allocatedFixedCost "0.00"`，`unitCost "77.14"`，闲置收益 30000.00 · 出站实际：“`fullCost.allocatedFixedCost` is incurred either way and is irrelevant; `fullCost.unitCost` includes it, so never compare it with the purchase price.”（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“本例分摊的共同固定成本 0.00 元两种方案都会发生；完全单位成本 77.14 元包含它，不能直接与外购单价比较。” · 演示英：“Here the allocated common fixed cost of 0.00 occurs either way; the full unit cost of 77.14 includes it, so it cannot be compared directly with the purchase price.” · **假**：没有分摊成本，“包含它”无所指；此时完全成本不可比的真实原因是漏了机会成本 30000，而不是含分摊成本。
  - 状态 精确相等 · 输入 `{...ma10MakeOrBuy.inputs, allocatedFixedCost: "0.00", idleCapacityIncome: "0.00"}`（label “MA-10 custom allocatedFixedCost=0, idle=0”）— 状态证明：`fullCost.unitCost "77.14"` = `maximumPurchasePrice "77.14"`，`decision "make"` · 出站实际：同上（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“最高可接受外购单价约为 77.14 元（四舍五入）。… 本例分摊的共同固定成本 0.00 元两种方案都会发生；完全单位成本 77.14 元包含它，不能直接与外购单价比较。” · 演示英：“The highest acceptable purchase price is about 77.14 (rounded). … Here the allocated common fixed cost of 0.00 occurs either way; the full unit cost of 77.14 includes it, so it cannot be compared directly with the purchase price.” · **假**：完全单位成本恰等于相关单位成本，直接与外购单价 78.00 比较正是正确做法，“never compare / 不能直接比较”是错误禁令。
  - 判据：两端都陈述/指示一个不存在的对象（被包含的分摊成本）及由此导出的禁令，且无出口，P1。
- **MA10-3**
  - 状态 从未产生 · 输入 `{...ma10MakeOrBuy.inputs, idleCapacityIncome: "0.00", purchasePrice: "75.00"}`（label “MA-10 custom idle=0, purchasePrice=75 (buy)”）— 状态证明：`opportunityCost "0.00"`，`difference "-23500.00"`，`decision "buy"` · 演示中：“差额（外购 − 自制）为 -23500.00 元，外购的相关成本更低，应外购。最高可接受外购单价约为 77.14 元（四舍五入）。”（无来源句）· 演示英：“The difference (buy less make) is -23500.00, so buying costs less: buy the part. The highest acceptable purchase price is about 77.14 (rounded).” · 真（节省与闲置收益无关，不说正确）。
  - 状态 精确相等 · 输入 `{...ma10MakeOrBuy.inputs, avoidableFixedCost: "93500.00"}`（label “MA-10 custom saving == opportunity cost”）— 状态证明：`opportunityCost "30000.00"` = −`difference`（`"-30000.00"`），不计闲置收益时自制 764500 + 93500 = 858000 = 外购 858000 · 演示中：“差额（外购 − 自制）为 -30000.00 元，外购的相关成本更低，应外购。最高可接受外购单价约为 80.73 元（四舍五入）。”（无来源句）· 演示英：“The difference (buy less make) is -30000.00, so buying costs less: buy the part. The highest acceptable purchase price is about 80.73 (rounded).” · 不假，但漏了来源。
  - 对照样例（30000 > 20500，来源句出现）：“外购省下的成本来自外购后闲置产能的收益（如出租）30000.00 元：自制相关成本把它作为机会成本计入，扣除这笔收益后自制并不更贵。”
  - 判据（按 P1 口径（第三部分）复核，维持 P2）：精确相等时演示什么都不说，没有陈述不存在的关系，不触发 P1 口径（第三部分）。正确的教学解释（教材 `noRental` 对照 `ma10-make-or-buy.ts:99`：没有出租收益则自制更便宜）应说明“外购的节省完全来自机会成本”，现行文本漏掉这一来源，属于 P2。判定位于演示而非合同，页面不共用。

---

#### MA-11 停产与否 · `keepOrDrop`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/keep-or-drop.ts:54–63`，其中 `:59` 起是 “The `allocatedFixedCost` is still incurred after dropping and moves to the other products, so a negative `operatingProfit` alone does not mean the product should be dropped.”。claims 钩子无（各输入钩子尾部均为“(none)”）。
- 判定：`decisionOf`（`core/src/contracts/keep-or-drop.ts:134`）：取值 drop (>0) / keep (<0) / indifferent。
- 演示：`infra/src/demo-ai-keep-or-drop.ts`，各段位置如下：
  - `productSentence` `:8–13`
  - `decisionSentence` `:16–29`（keep 分支 `:20–21`）
  - `allocatedPrinciple` `:32–36`
- 页面：`web/src/management/keep-or-drop-result.tsx:60` 用 `decisionOf` 的结果（MA11-1 列页面）。MA11-2/3/4 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点，如 `keep-or-drop-labels.ts:69`）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA11-1 | “应继续生产 / 应停产 / 两者无差别” | 演示 + 页面 `:60` | `decisionOf`，keep/drop/indifferent | 不可能 | 不可能 | 可能（停产影响 0） | 不可能 | N（已区分） |
| MA11-2 | keep 分支：“账面亏损不等于应停产。” / “A book loss does not by itself mean the product should be dropped.” | 演示 | `decision === "keep"`（`:18–21`），不看营业利润符号 | 不可能 | 可能（营业利润 > 0） | 可能（营业利润 = 0） | 不可能 | **P1** |
| MA11-3 | “本例分摊的共同固定成本 X 元停产后仍发生，转由其余产品承担” | 演示 | 无条件（`:34–35`） | 不可能 | 可能（`allocatedFixedCost` 0） | 不可能 | 不可能 | **P1** |
| MA11-4 | 出站 “The `allocatedFixedCost` is still incurred after dropping and moves to the other products, so a negative `operatingProfit` alone does not mean the product should be dropped” | 出站 | 无条件；后半句限定为“负的营业利润” | 不可能 | 可能（分摊 0） | 可能（营业利润 0） | 不可能 | **P1** |

**复现与判据**

- **MA11-1**
  - 状态 精确相等 · 输入 `indifferent`（`core/src/textbook/ma11-keep-or-drop.ts:98`）— 状态证明：`change "0.00"`，`decision "indifferent"`，`companyProfit.keep` = `drop` = 161562.50 · 演示中：“停产影响为 0.00 元：继续生产与停产的公司利润都是 161562.50 元，两者无差别。” · 演示英：“The change on dropping is 0.00: company profit is 161562.50 either way, so the two are indifferent.” · 页面：`keep-or-drop-result.tsx:60` 徽标 “无差别”（`keep-or-drop-labels.ts:122`，英 “Indifferent” `:58`），`:62` 说明 “停产与否公司利润相同。”（`:123`，英 “Company profit is the same either way.” `:59`），页面实际渲染转 QA（输入 `indifferent`）· 真。
- **MA11-2**
  - 状态 从未产生 · 输入 `{...ma11KeepOrDrop.inputs, allocatedFixedCost: "0.00"}`（label “MA-11 custom allocatedFixedCost=0”）— 状态证明：`operatingProfit "50562.50"`（> 0），`decision "keep"` · 演示中：“该产品按完全成本算的营业利润为 50562.50 元，… 应继续生产。账面亏损不等于应停产。” · 演示英：“The product's operating profit at full cost is 50562.50; … so keep the line. A book loss does not by itself mean the product should be dropped.” · **假**。
  - 状态 精确相等 · 输入 `{...ma11KeepOrDrop.inputs, allocatedFixedCost: "50562.50"}`（label “MA-11 custom operatingProfit=0”）— 状态证明：`operatingProfit "0.00"`，`decision "keep"` · 演示中：“该产品按完全成本算的营业利润为 0.00 元，… 应继续生产。账面亏损不等于应停产。” · 演示英：“The product's operating profit at full cost is 0.00; … so keep the line. A book loss does not by itself mean the product should be dropped.” · **假**。
  - 判据（P2 → P1）：这句只在 keep 分支输出（`demo-ai-keep-or-drop.ts:18–21`），紧跟“应继续生产”，是本例决定的理由；它把一个不存在的账面亏损当作需要反驳的对象。分支不看营业利润符号，对营业利润 ≥ 0 没有出口，按 P1 口径（第三部分）为 P1。正确的教学解释（教材样例 `ma11-keep-or-drop.ts:43` 起）：营业利润 ≥ 0 时产品按完全成本也不亏，直接因专属利润为正而继续生产；只有营业利润 < 0 才需要说明“账面亏损不等于应停产”。
- **MA11-3**
  - 状态 从未产生 · 输入 `{...ma11KeepOrDrop.inputs, allocatedFixedCost: "0.00"}` — 状态证明：`product.allocatedFixedCost "0.00"` · 演示中：“本例分摊的共同固定成本 0.00 元停产后仍发生，转由其余产品承担。” · 演示英：“Here the allocated common fixed cost of 0.00 is still incurred after dropping and moves to the other products.” · **假**。
  - 判据（P2 → P1）：句子以“本例”陈述一笔分摊成本停产后仍发生并转给其余产品，而本例没有这笔成本，无可转移；无出口，按 P1 口径（第三部分）为 P1（与 MA10-2 的“包含它”同一标准）。正确解释是“本例没有分摊的共同固定成本，营业利润就等于专属利润 50562.50”。
- **MA11-4**
  - 状态 从未产生 · 输入 `{...ma11KeepOrDrop.inputs, allocatedFixedCost: "0.00"}` — 状态证明：`allocatedFixedCost "0.00"`，`operatingProfit "50562.50"` · 出站实际：“The `allocatedFixedCost` is still incurred after dropping and moves to the other products, so a negative `operatingProfit` alone does not mean the product should be dropped.”（固定文本，与输入无关；钩子输出“(none)”）· **假**（前半句）：指令陈述一笔被转移的分摊成本，本例不存在；后半句以负营业利润为条件，本例营业利润为正，也不适用。
  - 状态 精确相等 · 输入 `{...ma11KeepOrDrop.inputs, allocatedFixedCost: "50562.50"}` — 状态证明：`operatingProfit "0.00"` · 出站实际：同上（固定文本，与输入无关；钩子输出“(none)”）· 真：分摊 50562.50 确实转移；后半句只对负营业利润成立，句子没有声称本例为负。
  - 判据（N（共享事实）→ P1）：v1 只看了后半句的条件限定。前半句无条件陈述分摊成本“still incurred … and moves to the other products”，在分摊为 0 时指示模型陈述一个不存在的对象及其转移，固定指令对此没有出口，按 P1 口径（第三部分）为 P1。
- **页面**：MA11-2/3/4 不列页面（见本节页面行）。

---

#### MA-12 产品组合 · `productMix`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/product-mix.ts:64–75`。开头是 “Interpret the product mix under one constrained resource”，`:66–67` 是 “Products are ranked by `contributionPerHour` (contribution per hour of the constrained resource), not by `unitContribution`; a product with `negativeMargin` is not produced.”，`:69` 起是 `nextContributionPerHour` null 的说明。claims 钩子无（各输入钩子尾部均为“(none)”）。
- 判定：
  - `productMixClaims`（`core/src/contracts/product-mix.ts:169`，`rankingNotOptimal` = 差额 < 0）。
  - `negativeMargin` = 单位边际贡献 ≤ 0（`core/src/contracts/product-mix-plan.ts:143`）。
- 演示：`infra/src/demo-ai-product-mix.ts`，各段位置如下：
  - `rankingClause` `:16–29`（`:27`）
  - `notProducedSentence` `:41–48`
  - `extraHourSentence` `:51–62`
  - `contrastSentence` `:65–71`（`:67` 调用 `productMixClaims`）
- 页面：`web/src/management/product-mix-result.tsx:190` 调用 `productMixClaims`（MA12-4 列页面）。MA12-1/2/3 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA12-1 | “按单位约束资源边际贡献（而非单位边际贡献）从高到低排序生产” / “Ranked by contribution per hour, not by unit contribution”；出站 “the product mix under one constrained resource … Products are ranked by `contributionPerHour` (contribution per hour of the constrained resource)…” | 出站 + 演示 | 无条件（`demo-ai-product-mix.ts:27`；`product-mix.ts:64–67`） | 不可能 | 不可能 | **可能**（产能恰等于全部需求工时，资源刚好用完、无产品受限） | 可能（产能不构成约束，需求全满足） | **P1** |
| MA12-2 | 出站 “a product with `negativeMargin` is not produced”；演示 “单位边际贡献不为正、不生产的产品” | 出站 + 演示 | `negativeMargin` = 贡献 ≤ 0 | 不可能 | 不可能 | 可能（单价 = 单位变动成本） | 不可能 | P2 |
| MA12-3 | “下一产品每小时…约 X（近似），多一小时实际增加 Y” / “正边际贡献的产品需求已全部满足，再多一小时实际增加 0.00 元” | 演示 | `nextContributionPerHour` null 与否（`:51–62`） | 不可能 | 可能（需求全满足 → null） | 可能（多一小时增量 0） | 不可能 | N（已区分） |
| MA12-4 | “整数产量下按资源排序不一定最优…” | 演示 + 页面 `:190` | `productMixClaims.rankingNotOptimal`（< 0） | 不可能 | 不可能 | 可能（差额 0） | 不可能 | N（共享事实） |

**复现与判据**

- **MA12-1**
  - 状态 不适用 · 输入 `allDemandMet`（`core/src/textbook/ma12-product-mix.ts:113`）— 状态证明：`capacity "3000.00"`，`idleHours "1100.00"`，三个产品 `demandMet: true`，`byUnitContribution.difference "0.00"` · 出站实际：“Interpret the product mix under one constrained resource in `context.result` … Products are ranked by `contributionPerHour` (contribution per hour of the constrained resource), not by `unitContribution`”（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“按单位约束资源边际贡献（而非单位边际贡献）从高到低排序生产：C 插线板 500、A 台灯 300、B 风扇 150；…闲置产能 1100.00 小时。…差额 0.00 元。” · 演示英：“Ranked by contribution per hour, not by unit contribution: C 插线板 500, A 台灯 300, B 风扇 150; … idle 1100.00 hours. … the difference is 0.00.” · **假**。
  - 状态 精确相等 · 输入 `{...ma12ProductMix.inputs, capacity: "1900.00"}`（label “MA-12 custom capacity=1900 (= demand hours)”）— 状态证明：`hoursUsed "1900.00"` = 产能，`idleHours "0.00"`，三个产品 `demandMet: true`，`difference "0.00"` · 出站实际：同上（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“按单位约束资源边际贡献（而非单位边际贡献）从高到低排序生产：C 插线板 500、A 台灯 300、B 风扇 150；总边际贡献 37000.00 元，利润 25000.00 元，闲置产能 0.00 小时。…差额 0.00 元。” · 演示英：“Ranked by contribution per hour, not by unit contribution: C 插线板 500, A 台灯 300, B 风扇 150; contribution 37000.00, profit 25000.00, idle 0.00 hours. … the difference is 0.00.” · **假**。
  - 判据（P2 → P1）：两态里产能没有限制任何产品的产量，机器小时不是约束资源，排序不影响产量和利润（两种排序差额 0）。出站把资源称为 “the constrained resource” 并陈述产品按它排序，演示把排序写成产量的依据，都是陈述不存在的约束和驱动因素；出站唯一的出口（`nextContributionPerHour` null 的括注）只管近似值，不管排序，按 P1 口径（第三部分）为 P1。正确解释是“资源充足，所有正边际产品按需求生产，排序规则不起作用”（教材该对照注释 `:112`；OpenStax MA ch.10 约束资源只在资源稀缺时适用）。
  - 状态变化：精确相等由 v1 的“不可能”改为“可能”，证据即上面的 capacity=1900 输入。
- **MA12-2**
  - 状态 精确相等 · 输入：基础样例加 “E 零毛利”（`unitPrice "30.00"` = `unitVariableCost "30.00"`），label “MA-12 custom zero-margin product” — 状态证明：E `unitContribution "0.00"`，`negativeMargin: true`，`quantity 0` · 出站实际：“a product with `negativeMargin` is not produced”（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“单位边际贡献不为正、不生产的产品：E 零毛利。” · 演示英：“Not produced, as the unit contribution is not positive: E 零毛利.” · 出站子句真（E 确未生产），演示真。
  - 判据（按 P1 口径（第三部分）复核，维持 P2）：出站陈述的是规则“带 `negativeMargin` 的产品不生产”，在本态为真，没有指示模型说明亏损原因或称其为负；不触发 P1 口径（第三部分）。但字段名 `negativeMargin` 在零边际贡献时为 true，出站没有交代 ≤ 0 的含义：零边际贡献的产品生产与否对利润无影响（无差别），负边际贡献的产品每生产一件都亏（教材 `negativeMargin` 对照 `:145`）。两态教学解释不同，演示已用“不为正”合并，出站未区分，属于 P2。
- **MA12-3**
  - 状态 从未产生 · 输入 `allDemandMet` — 状态证明：`nextContributionPerHour null` · 演示中：“正边际贡献的产品需求已全部满足，再多一小时实际增加 0.00 元。” · 演示英：“Every product with a positive contribution has its demand met; one more hour adds 0.00.” · 真。
  - 状态 精确相等 · 输入基础样例 `ma12ProductMix` — 状态证明：`nextContributionPerHour "20.00"`，`extraHourContribution "0.00"` · 演示中：“下一产品每小时边际贡献约 20.00 元（近似），多一小时实际增加 0.00 元。” · 演示英：“The next product earns about 20.00 an hour (an approximation); one more hour actually adds 0.00.” · 真（近似与实际增量分别引出）。
- **MA12-4**
  - 状态 精确相等 · 输入 `approximationNotIncrement`（`:196`）— 状态证明：`byUnitContribution.difference "0.00"`，`rankingNotOptimal` 为 false · 演示中：“按单位边际贡献排序的对照利润为 9.00 元，差额 0.00 元。”（无“不一定最优”句）· 演示英：“Ranked by unit contribution, profit is 9.00; the difference is 0.00.” · 页面：`product-mix-result.tsx:190` 仅在 `rankingNotOptimal` 为真时渲染 “整数产量下按资源排序不一定最优，剩余产能放不下下一件时，对照方案可能更好。”（`product-mix-labels.ts:146`，英 `:72`），本态不渲染，页面实际渲染转 QA（输入 `approximationNotIncrement`）· 真。
  - 对照 `rankingNotOptimal`（`:164`，差额 -2.00）：演示中“差额 -2.00 元。整数产量下按资源排序不一定最优，剩余产能放不下下一件时，对照方案可能更好。”
  - 判据：差额 0 时两种排序利润相同，照引 0.00 即为完整解释，与正差额一样不需要额外论断。

---

#### MA-13 投资中心 · `investmentCenter`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/investment-center.ts:63–74`，含以下内容：
  - “`decision.byRoi` accepts when ROI after is not below ROI now; `decision.byResidualIncome` accepts when the project's residual income is not negative.”
  - `:70` “If `decision.goalConflict` is true, say the two measures disagree and in which direction.”
  - `:70–71` “When `project` is null, describe only the current centre.”

  claims 钩子无（各有效输入钩子尾部均为“(none)”）。
- 判定：`decide`（`core/src/contracts/investment-center-figures.ts:99–107`）：ROI 接受后 ≥ 现在则接受，项目 RI ≥ 0 则接受，`goalConflict` = 两者不同。半填项目被拒（`core/src/contracts/investment-center.ts:109–110`，`project_incomplete`）。
- 演示：`infra/src/demo-ai-investment-center.ts`，各段位置如下：
  - `projectSentence` `:25–31`
  - `conflictSentence` `:34–43`（反向 `:38`，正向 `:41`）
  - `filled` `:45–53`
  - 原理 `:69`
- 页面：`web/src/management/investment-center-decisions.tsx:62–92` 用 `decide` 的 `decision`：`:65–66` 无项目，决定行 `:78–84`，`decision.goalConflict` 时 `:85–92` 渲染标题 “目标不一致”（`investment-center-labels.ts:69`，英 “Goal incongruence” `-en.ts:70`）加方向句；`:70` 依 `projectGains`（`use-investment-center.ts:63`，项目 RI 严格 > 0）在 conflictReverse / conflictGain / conflictEven 之间选择。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA13-1 | “按投资报酬率：接受/拒绝；按剩余收益：接受/拒绝” | 出站 + 演示 + 页面 | `decide`，相等即接受 | 不可能 | 不可能 | 可能（ROI 相等；RI = 0） | 不可能 | N（共享事实） |
| MA13-2 | 正向冲突：“项目报酬率不低于公司要求的 r%，但低于本中心现在的报酬率，按投资报酬率考核的经理会拒绝它，这就是目标不一致” / “…would turn it down: goal incongruence” | 演示 + 页面 `:85–92` | `goalConflict` 且 byRoi 拒绝（`:41`；页面 conflictEven `:70`） | 不可能 | 不可能 | 可能（项目 RI = 0） | 不可能 | **P1** |
| MA13-3 | 反向冲突：“项目报酬率低于公司要求…但不低于本中心现在的报酬率，…会接受一个对公司不利的项目” | 演示 + 页面 `:85–92` | `goalConflict` 且 byRoi 接受（`:38`；页面 conflictReverse） | 不可能 | 不可能 | 可能（项目 ROI = 现在 ROI） | 不可能 | N（共享事实） |
| MA13-4 | 无项目：出站 “When `project` is null, describe only the current centre”；演示只说本中心 | 出站 + 演示 + 页面 `:66` | `project` null / `decision` null | 可能（项目未填） | 不可能 | 不可能 | 可能（无项目可比） | N（已区分） |

**复现与判据**

- **MA13-1**
  - 状态 精确相等（ROI）· 输入 `roiEqual`（`core/src/textbook/ma13-investment-center.ts:116`）— 状态证明：项目 `roi "20.00"`，`after.roi "20.00"` = 现在 `"20.00"`，`roiChange "0.00"`，`byRoi "accept"` · 出站实际：“`decision.byRoi` accepts when ROI after is not below ROI now; `decision.byResidualIncome` accepts when the project's residual income is not negative.”（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“项目投资报酬率 20.00%，项目剩余收益 15000.00 元；接受后投资报酬率为 20.00%。按投资报酬率：接受；按剩余收益：接受。” · 演示英：“The project's ROI is 20.00% and its residual income 15000.00; after it the ROI is 20.00%. By ROI: accept; by residual income: accept.” · 页面：`investment-center-decisions.tsx:78–84` 两条决定行都取 “接受”（`investment-center-labels.ts:61`，英 “accept” `-en.ts:60`），依据括注 `center.byRoiBasis`（英 `-en.ts:63`），页面实际渲染转 QA（输入 `roiEqual`）· 真。
  - 状态 精确相等（RI）· 输入 `residualIncomeZero`（`:126`）— 状态证明：项目 `residualIncome "0.00"`，`byResidualIncome "accept"`，`byRoi "reject"` · 出站实际：同上（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“项目投资报酬率 15.00%，项目剩余收益 0.00 元；接受后投资报酬率为 18.85%。按投资报酬率：拒绝；按剩余收益：接受。” · 演示英：“The project's ROI is 15.00% and its residual income 0.00; after it the ROI is 18.85%. By ROI: reject; by residual income: accept.” · 页面：决定行 “拒绝”（`:62`）/“接受”（`:61`），页面实际渲染转 QA（输入 `residualIncomeZero`）· 真。
  - 判据：教材对照注释 `:115` 写明 “equal, so ROI accepts”，`:124` 写明 “residual income exactly 0, so RI accepts”；指令和演示原理“恰好等于时不变”也一致。相等时“不降低即接受”的约定是规则本身，回答是/否的事实在每个状态都存在，与严格大于时的含义相同。
- **MA13-2**
  - 状态 精确相等 · 输入 `residualIncomeZero` — 状态证明：项目 `roi "15.00"` = 要求报酬率 15.00%，项目 `residualIncome "0.00"`，`after.residualIncomeChange "0.00"`，`goalConflict: true` · 演示中：“按投资报酬率：拒绝；按剩余收益：接受。两种指标给出相反的决定：项目报酬率不低于公司要求的 15.00%，但低于本中心现在的报酬率，按投资报酬率考核的经理会拒绝它，这就是目标不一致。” · 演示英：“By ROI: reject; by residual income: accept. The two measures disagree: the project earns at least the company's required 15.00% but less than the centre's ROI now, so a manager judged by ROI would turn it down: goal incongruence.” · **假**（“这就是目标不一致”）。· 页面：`projectGains` 为 false（RI 恰为 0），`:70` 选 conflictEven，渲染标题 “目标不一致”（`investment-center-labels.ts:69`，英 “Goal incongruence” `-en.ts:70`）加 “两种指标给出相反的决定：项目报酬率 {project} 刚好达到公司要求 {required}，按剩余收益规则接受；但低于本中心现在的 {now}，按投资报酬率考核的经理会拒绝。”（`:73–74`，英 `-en.ts:74–75`）；`tied` 为 false（项目 15.00 ≠ 现在 20.00），不加 conflictTied。方向句真；标题 “目标不一致” **假**。页面实际渲染转 QA（输入 `residualIncomeZero`）。
  - 判据（P2 → P1）：项目 RI 为 0 时公司对此项目无差别，经理拒绝它不损害公司，并不存在目标不一致（公司目标与部门决定之间没有冲突的利益）。演示和页面标题都把不存在的“目标不一致”陈述为本例事实，演示对 RI = 0 没有出口；页面方向句（conflictEven）已有出口，但同一段的标题仍断言目标不一致。按 P1 口径（第三部分）为 P1。出站 `:70` 只指示 “say the two measures disagree and in which direction”，两指标确实给出相反决定，出站不在本行端内。演示自己的原理也说 RI “恰好等于时不变”。
- **MA13-3**
  - 状态 精确相等 · 输入 `{...ma13InvestmentCenter.inputs, operatingIncome: "100000.00", projectInvestment: "300000.00", projectIncome: "30000.00"}`（label “MA-13 custom reverse tie”）— 状态证明：项目 `roi "10.00"` = 现在 `roi "10.00"`，`roiChange "0.00"`，项目 `residualIncome "-15000.00"`，`byRoi "accept"`，`byResidualIncome "reject"`，`goalConflict: true` · 演示中：“按投资报酬率：接受；按剩余收益：拒绝。两种指标给出相反的决定：项目报酬率低于公司要求的 15.00%，但不低于本中心现在的报酬率，按投资报酬率考核的经理会接受一个对公司不利的项目。” · 演示英：“By ROI: accept; by residual income: reject. The two measures disagree: the project earns less than the company's required 15.00% but not less than the centre's ROI now, so a manager judged by ROI would accept a project that is bad for the company.” · 页面：`:70` 选 conflictReverse，标题 “目标不一致”（`:69`）加 “两种指标给出相反的决定：项目报酬率 {project} 低于公司要求 {required}，对公司不利；但不低于本中心现在的 {now}，按投资报酬率考核的经理会接受。”（`investment-center-labels.ts:75–76`，英 `-en.ts:76–77`）；`tied` 为 false，页面实际渲染转 QA（输入同上）· 真。
  - 判据：项目 RI 为 -15000，对公司确实不利；“不低于”含相等，经理按规则接受，冲突真实存在。与 `reverseConflict` 对照（`:142`）同义。
- **MA13-4**
  - 状态 未测试 + 不适用（同一输入同时处于两态：项目两项都留空即“未填”，也因此“无项目可比”）· 输入 `lossNoProject`（`:135`）— 状态证明：`projectInvestment ""`、`projectIncome ""`，结果 `project null`、`after null`、`decision null` · 出站实际：“When `project` is null, describe only the current centre.”（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“本中心现在的投资报酬率为 -5.00%（销售利润率 -2.50% × 资产周转率 2.00 次），剩余收益 -200000.00 元。”（无项目或决定句）· 演示英：“The centre's ROI now is -5.00% (a margin of -2.50% × a turnover of 2.00 times), and its residual income is -200000.00.” · 页面：`investment-center-decisions.tsx:65–66` 渲染 “未填项目：只显示本中心现状。”（`investment-center-labels.ts:60`，英 “No project entered: only the centre as it is now is shown.” `-en.ts:59`），页面实际渲染转 QA（输入 `lossNoProject`）· 真。
  - 半填项目（`projectIncomplete` `:176`）被校验拒绝（`investment-center.ts:109–110`）：出站为 “[invalid: [{"path":["projectInvestment"],"code":"project_incomplete"}]]”（不含固定前缀），演示只有模板开头和原理段，不产生论断。

---

#### MA-14 转移定价 · `transferPricing`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/transfer-pricing.ts:54–66`，其中 `range.companyGain` 定义为 “the company's gain from the transfer and does not depend on the price”，`:62–63` 是 “If `goalConflict` is true, say a transfer good for the company does not happen at that price. The price only divides the company's gain between the two divisions.”。claims 钩子无（各输入钩子尾部均为“(none)”）。
- 判定：
  - `transferPricingClaims`（`core/src/contracts/transfer-pricing.ts:161`）的语气取值 gain / zero / loss / slightGain / slightLoss（`toneOf` `:150`）。
  - `range.exists`（`transfer-pricing-figures.ts:99`）定义为最低价 ≤ 最高价；`goalConflict`（`:110–123`）= 公司收益 > 0 而不转移，或公司收益 < 0 而转移。
- 演示：`infra/src/demo-ai-transfer-pricing.ts`，各段位置如下：
  - `change` `:18–28`
  - `decision` `:36–46`
  - `rangeSentence` `:69–83`（`:76`）
  - 结尾句 `:96–97`
- 页面：`web/src/management/use-transfer-pricing.ts:83` 调用 `transferPricingClaims`；变化单元格 `transfer-pricing-methods.tsx:96–97`（`changeCell` `transfer-pricing-wording.ts:29–36`）；接受判断 `:47`；结果与目标不一致标记 `:64–77`（`:68`）；区间与无区间 `transfer-pricing-range.tsx:57–64`（`range.exists`）。MA14-5 页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA14-1 | 利润“增加 / 持平 / 减少 / 按未舍入值略增/略减” | 演示 + 页面 | `toneOf`，5 值 | 不可能 | 可能（某方 0） | 可能（变化 0；舍入为 0） | 不可能 | N（已区分） |
| MA14-2 | 价格区间：“卖方可接受的最低价…买方可接受的最高价…”；无区间：“没有双方都能接受的价格，不转移对公司有利” | 演示 + 页面 `transfer-pricing-range.tsx:64` | `range.exists`（≤） | 不可能 | 不可能 | 可能（最低 = 最高） | 可能（最低 > 最高） | N（已区分） |
| MA14-3 | 持平时“双方接受，转移” / “both accept” | 演示 + 页面 | 卖方 ≥ 最低、买方 ≤ 最高接受 | 不可能 | 不可能 | 可能（`noIdle`） | 不可能 | N（共享事实） |
| MA14-4 | “买方拒绝，不转移：目标不一致” | 出站 + 演示 + 页面 `:68` | `goalConflict` | 不可能 | 不可能 | 可能（公司收益 0） | 可能（无区间） | N（已区分） |
| MA14-5 | 结尾：“转移价只在两个部门之间分配利润，不改变公司整体。”；出站 “The price only divides the company's gain between the two divisions.” | 出站 + 演示 | 无条件（`transfer-pricing.ts:63`；`demo-ai-transfer-pricing.ts:96–97`） | 不可能 | 不可能 | 可能（公司收益 0） | 可能（无区间，不转移） | **P1** |

**复现与判据**

- **MA14-1**
  - 状态 从未产生 + 精确相等（变化 0；同一输入同时处于两态：卖方与买方的利润变化都恰为 0，即“某方的变化从未产生”且“变化 = 0”）· 输入 `noIdle`（`core/src/textbook/ma14-transfer-pricing.ts:118`）— 状态证明：`market.sellerGain "0.00"`、`sellerEffect "zero"`，`buyerGain "0.00"`、`buyerEffect "zero"` · 演示中：“市价 50.00 元：卖方利润持平，买方利润持平；双方接受，转移。” · 演示英：“Market 50.00: seller flat, buyer flat; both accept.” · 页面：`transfer-pricing-methods.tsx:96–97` 单元格 “{value}，不变”（`transfer-pricing-labels.ts:68`，英 “{value}, unchanged” `-en.ts:65`），页面实际渲染转 QA（输入 `noIdle`）· 真。
  - 状态 精确相等（舍入为 0）· 输入 `hiddenLoss`（`:177`）— 状态证明：`costPlus.buyerGain "0.00"` 而 `buyerEffect "loss"`（未舍入值为负）· 演示中：“成本加成价 50.00 元：卖方利润增加 20.00 元，买方利润按未舍入值略减；买方拒绝，不转移：目标不一致。” · 演示英：“Cost-plus 50.00: seller up 20.00, buyer slightly down before rounding; the buyer refuses: goal incongruence.” · 页面：单元格 “{value}，按未舍入值略减”（`transfer-pricing-labels.ts:70`，英 “{value}, slightly down before rounding” `-en.ts:67`），页面实际渲染转 QA（输入 `hiddenLoss`）· 真，枚举区分。
- **MA14-2**
  - 状态 精确相等 · 输入 `noIdle` — 状态证明：`minimumPrice "50.00"` = `maximumPrice "50.00"`，`exists: true`，`companyGain "0.00"` · 演示中：“卖方可接受的最低价 50.00 元（单位变动成本加单位机会成本 20.00 元），买方可接受的最高价 50.00 元（外购价）；内部转移使公司整体利润不变。” · 演示英：“Lowest price 50.00 (variable cost plus 20.00 opportunity cost), highest 50.00 (the buyer's outside price); the company's profit from the transfer is unchanged.” · 页面：`transfer-pricing-range.tsx` 渲染 “最低价 {price}”“最高价 {price}”“公司整体利润变化：{change}”（`transfer-pricing-labels.ts:45`、`:47`、`:49`，变化取 `:68` “{value}，不变”），`exists` 为真不渲染 NoRange（`:64`），页面实际渲染转 QA（输入 `noIdle`）· 真。
  - 状态 不适用 · 输入 `noRange`（`:129`）— 状态证明：`minimumPrice "50.00"` > `maximumPrice "45.00"`，`exists: false`，`companyGain "-50000.00"`，`negotiated null` · 演示中：“最低价 50.00 元高于最高价 45.00 元，没有双方都能接受的价格，不转移对公司有利。” · 演示英：“The lowest price 50.00 is above the highest 45.00: no price suits both divisions, and not transferring is better for the company.” · 页面：`transfer-pricing-range.tsx:64` 渲染 “最低价 {minimum} 高于最高价 {maximum}，没有双方都能接受的价格；不转移对公司有利。”（`transfer-pricing-labels.ts:50–51`，英 `-en.ts:47–48`），页面实际渲染转 QA（输入 `noRange`）· 真（公司收益 −50000）。
- **MA14-3**
  - 状态 精确相等 · 输入 `noIdle` — 状态证明：市价与协商价 50.00 = 最低价 = 最高价，`sellerAccepts`、`buyerAccepts`、`transfers` 均为 true，双方变化 `zero` · 演示中：“市价 50.00 元：卖方利润持平，买方利润持平；双方接受，转移。…协商价 50.00 元：卖方利润持平，买方利润持平；双方接受，转移。” · 演示英：“Market 50.00: seller flat, buyer flat; both accept. … Negotiated 50.00: seller flat, buyer flat; both accept.” · 页面：`transfer-pricing-methods.tsx:47–58` 单元格 “等于{bound} {limit}，利润不变”（`transfer-pricing-labels.ts:74`，英 `-en.ts:71`）+ “接受”（`:78`，英 “accepts” `-en.ts:75`），结果 “转移”（`:80`），页面实际渲染转 QA（输入 `noIdle`）· 真。
  - 判据：教材对照期望 `market: method("50.00", zero, zero, both)`（`:122`）；“可接受的最低/最高价”按定义含端点，持平即可接受，与严格优于时的“接受”含义一致。
- **MA14-4**
  - 状态 精确相等 · 输入 `noIdle` — 状态证明：`companyGain "0.00"`，成本加成价 `transfers: false`、`goalConflict: false` · 出站实际：“If `goalConflict` is true, say a transfer good for the company does not happen at that price.”（固定文本，与输入无关；钩子输出“(none)”；本态标志为 false，条件不成立）· 演示中：“成本加成价 52.50 元：卖方利润增加 25000.00 元，买方利润减少 25000.00 元；买方拒绝，不转移。”（无“目标不一致”）· 演示英：“Cost-plus 52.50: seller up 25000.00, buyer down 25000.00; the buyer refuses.” · 页面：`transfer-pricing-methods.tsx:68` 标志为 false，不渲染 “目标不一致”（`transfer-pricing-labels.ts:82`），结果只有 “不转移”（`:81`），页面实际渲染转 QA（输入 `noIdle`）· 真。
  - 状态 不适用 · 输入 `noRange` — 状态证明：`exists: false`，`companyGain "-50000.00"`，市价、成本加成价 `transfers: false`、`goalConflict: false` · 出站实际：同上（固定文本，与输入无关；钩子输出“(none)”；条件不成立）· 演示中：“市价 50.00 元：卖方利润持平，买方利润减少 50000.00 元；买方拒绝，不转移。成本加成价 52.50 元：卖方利润增加 25000.00 元，买方利润减少 75000.00 元；买方拒绝，不转移。” · 演示英：“Market 50.00: seller flat, buyer down 50000.00; the buyer refuses. Cost-plus 52.50: seller up 25000.00, buyer down 75000.00; the buyer refuses.” · 页面：同样不渲染 “目标不一致”，协商价行 “没有双方都能接受的价格”（`transfer-pricing-labels.ts:65`），页面实际渲染转 QA（输入 `noRange`）· 真。
  - 对照：基础样例出现“…买方拒绝，不转移：目标不一致。”；对照注释 `:117`：“with nothing to gain that is no conflict”。已区分。
- **MA14-5**
  - 状态 精确相等 · 输入 `noIdle` — 状态证明：`companyGain "0.00"`，`companyEffect "zero"` · 出站实际：“`range.companyGain` is the company's gain from the transfer and does not depend on the price. … The price only divides the company's gain between the two divisions.”（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“…内部转移使公司整体利润不变。…转移价只在两个部门之间分配利润，不改变公司整体。” · 演示英：“…the company's profit from the transfer is unchanged. … A transfer price only divides the profit between the divisions; it does not change the company's.” · **假**：没有收益可分。
  - 状态 不适用 · 输入 `noRange` — 状态证明：`exists: false`，`companyGain "-50000.00"`，没有任何口径转移 · 出站实际：同上（固定文本，与输入无关；钩子输出“(none)”）· 演示中：“最低价 50.00 元高于最高价 45.00 元，没有双方都能接受的价格，不转移对公司有利。…转移价只在两个部门之间分配利润，不改变公司整体。” · 演示英：“The lowest price 50.00 is above the highest 45.00: no price suits both divisions, and not transferring is better for the company. … A transfer price only divides the profit between the divisions; it does not change the company's.” · **假**：不转移，没有收益也没有分配。
  - 判据（P2 → P1）：出站无条件陈述价格“divides the company's gain”，演示无条件陈述转移价“在两个部门之间分配利润”，两者都预设存在一笔待分配的公司收益。收益为 0 时无可分配；无区间时公司收益为负、不发生转移，正确结论是“不转移，价格问题不存在”（教材 `noRange` 注释 `:127–128`，`negotiated: null`）。两端对这两态都没有出口（出站对 `negotiated` 的 null 括注只管协商价，不管这句），按 P1 口径（第三部分）为 P1。
  - 附注（不属于前提缺失状态）：基础样例出现“目标不一致”后紧接这句，与“价格使对公司有利的转移不发生”在字面上有张力，建议一并评估措辞。

---

#### MA-15 分批法 · `jobCosting`

- 出站：固定指令 `job-costing.ts:55–66`；claims 钩子：无（`:69–74`；各输入 `claims: (none)`）。
- 判定：`effectOf`（`packages/core/src/contracts/job-costing-calc.ts:107–110`），由 `:127` 写入 `differenceEffect`，枚举 under / over / zero（类型在 `:21`）。
- 演示：`demo-ai-job-costing.ts`
  - `costsSentence` `:8–19`：在产句只在有在产订单时输出（`:15–18`）。
  - `differenceSentence` `:25–39`：zero 分支 `:28–31`。
  - 原理 `:52`、`:57`。
- 页面判定位置：`packages/web/src/management/job-costing-result.tsx:119`（`:126` 标签 `jobCosting.effect.${effect}`，`:129` 标签 `jobCosting.difference.${effect}`）、`packages/web/src/costing-posting/posting-lines.tsx:31`（`costing.difference.${differenceEffect}`）——共用同一判定，只涉及 MA15-1。MA15-2、MA15-3 是出站固定句，页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA15-1 | “实际制造费用与已分配数相等，销售成本不调整 / 少分配…全部转入 / 多分配…冲减”；出站 “`differenceEffect` (under…; over…; zero: equal)” | 出站 `:59`、演示 `:25–39`、页面 | `effectOf`，under/over/zero | 不可能（`actualOverhead` 必填，`job-costing-schema.ts:15–21`） | 可能（预计与实际制造费用都为 0.00） | 可能（`exactlyApplied`） | 不可能（jobs 至少 1 个，`job-costing-schema.ts:15–21`） | N（已区分） |
| MA15-2 | “the whole difference closes to cost of goods sold” | 出站 `:62` | 无分支，固定句 | 不可能（同上） | 可能（同上，差额 0.00） | 可能（`exactlyApplied`） | 不可能 | **P1** |
| MA15-3 | “Say that `workInProcess` (jobs in process) and `finishedGoods` (finished, unsold) stay on the balance sheet” | 出站 `:60–62` | 无分支，固定句（演示在 `:15–18` 按在产订单有无门控） | 不可能 | 不可能（状态字段必选） | 不可能 | 可能（全部订单 sold：无在产、无产成品） | **P1** |

**复现与判据**

- **MA15-1**（N（已区分））
  - 状态 精确相等 · 输入 `exactlyApplied`（`ma15-job-costing-contrasts.ts:31`）— 状态证明：`actual 61500.00 = applied 61500.00`，`diff 0.00`，`effect zero` · 出站实际（固定文本，与输入无关）：“…the `overheadDifference` with its `differenceEffect` (under: actual overhead above applied; over: below; zero: equal)…”；钩子 `(none)` · 演示中：“实际制造费用与已分配数相等，销售成本不调整。” · 演示英：“Actual overhead equals the overhead applied, so cost of goods sold is not adjusted.” · 页面：`effect` = zero → `jobCosting.effect.zero`“无差额 / No difference”（`job-costing-labels.ts:80`、`-en.ts:78`）与 `jobCosting.difference.zero`“实际 {actual} = 已分配 {applied}：无差额 → 销售成本不调整，仍为 {adjusted} / Actual {actual} = applied {applied}: no difference → cost of goods sold unchanged at {adjusted}”（`job-costing-labels.ts:85–86`、`-en.ts:83–84`）；过账预览 `costing.difference.zero`“无差额：已分配数等于实际制造费用。/ No difference: the overhead applied equals the actual overhead.”（`costing-labels.ts:56`、`costing-labels-en.ts:55`）；页面实际渲染转 QA（输入 `exactlyApplied`） · 真。
  - 状态 从未产生 · 输入 `zeroOverhead`（样例改 `budgetedOverhead` "0.00"、`actualOverhead` "0.00"、三单都 sold）— 状态证明：`actual 0.00`，`applied 0.00`，`diff 0.00`，`effect zero` · 出站实际：同上固定文本；钩子 `(none)` · 演示中：“实际制造费用与已分配数相等，销售成本不调整。” · 演示英：“Actual overhead equals the overhead applied, so cost of goods sold is not adjusted.” · 页面：同上 zero 标签；页面实际渲染转 QA（输入 `zeroOverhead`） · 真。
  - 判据：出站对 zero 有明示出口（“zero: equal”），演示与页面都有 zero 专句，两状态的正确说明都是“无差额，销售成本不调整”（`exactlyApplied` 注释 `ma15-job-costing-contrasts.ts:30`）。
- **MA15-2**（P2 → **P1**，出站）
  - 状态 精确相等 · 输入 `exactlyApplied` — 状态证明：`diff 0.00`，`effect zero` · 出站实际（固定文本，与输入无关）：“…stay on the balance sheet and only `costOfGoodsSold` is this period's expense; the whole difference closes to cost of goods sold.”；钩子 `(none)` · 假（无差额可结转）。
  - 状态 从未产生 · 输入 `zeroOverhead` — 状态证明：`actual 0.00`、`applied 0.00`、`diff 0.00` · 出站实际：同上固定句；钩子 `(none)` · 假。
  - 判据：在零差额状态下，出站固定句仍指示陈述“差额全部转入销售成本”这一不存在的结转，且该句没有为零差额给出出口（“zero: equal”只定义枚举含义，不是“无差额时说销售成本不调整”）。正确说明是“没有差额可结转，销售成本不调整”（`ma15-job-costing-contrasts.ts:30`；演示 `:28–31`）。按 D1150 第 2 轮规则（同 FA11-1）记 **P1**。演示与页面都说“销售成本不调整”，为真（见 MA15-1），不在本行端内。
- **MA15-3**（P2 → **P1**，出站）
  - 状态 不适用 · 输入 `allSoldUnder`（样例三单都改 sold，实际 63,500.00）— 状态证明：`wip 0.00`、`fg 0.00`、`status [sold, sold, sold]` · 出站实际（固定文本，与输入无关）：“Say that `workInProcess` (jobs in process) and `finishedGoods` (finished, unsold) stay on the balance sheet and only `costOfGoodsSold` is this period's expense…”；钩子 `(none)` · 演示中：没有在产 / 产成品余额句，匹配 /在产|产成品|资产负债表/ 的只有原理段两句“期末实际数高于已分配数为少分配…按比例分摊法则在在产品、产成品与销售成本之间分配。”“与 MA-8 分步法对照：…在产订单的成本全额留在在产品…” · 演示英：同样只有原理段“…proration spreads it over WIP, finished goods and COGS.”“Versus MA-8 process costing: here the cost object is the job and an unfinished job stays in WIP in full…” · 出站假；演示真（原理段为方法陈述）。
  - 判据：无在产订单、无产成品时，出站仍指示“说在产订单和完工未售订单留在资产负债表上”，所说对象不存在且没有出口。正确说明是“全部订单已售，成本全部进入本期销售成本，资产负债表上没有在产品或产成品”。记 **P1**。

---

#### MA-16 变动成本法与完全成本法 · `variableCosting`

- 出站：固定指令 `variable-costing.ts:58–73`；claims 钩子：无（`:76–82`；各输入 `claims: (none)`）。
- 判定：`directionOf`（`packages/core/src/contracts/variable-costing-figures.ts:53–56`），枚举 absorptionHigher / equal / variableHigher（类型在 `:8`）。两个金额门控字段是 `retainedCurrentFixed` 和 `releasedFixed`。两种利润对每个有效输入都算出（`variable-costing-figures.ts:71`、`:79`）。
- 演示：`demo-ai-variable-costing.ts`
  - `profitSentence` `:11–24`：equal 分支在 `:17`。
  - `sourceSentences` `:34–48`：留存句 `:40`，释放句 `:45`，各自按金额 > 0 门控。
  - `differenceSentence` `:51–57`：equal 时不输出。
- 页面判定位置：`packages/web/src/management/variable-costing-result.tsx:78`（`variableCosting.direction.${direction}`）——只涉及 MA16-1。留存 / 释放金额：页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA16-1 | “两法利润相同 / the two are equal”；“完全成本法高 X”；出站 “State which profit is higher only from `direction`” | 出站 `:65–66`、演示 `:11–24`、页面 | `directionOf`，三值 | 不可能（各字段必填，`contracts/variable-costing.ts:38` 起） | 可能（F = 0） | 可能（留存 = 释放 ≠ 0） | 不可能（比较的两种利润对每个有效输入都存在，`variable-costing-figures.ts:71`、`:79`） | **P1** |
| MA16-2 | “Say this period's overhead is **partly** deferred in ending inventory only when `retainedCurrentFixed` is above 0”；演示 “本期固定制造费用中有 X 元留在期末存货中” | 出站 `:66–67`、演示 `:40` | 金额门控 `retainedCurrentFixed > 0` | 不可能 | **可能**（本期产品一件也没售出：`salesUnits` = 0，或销量 ≤ 期初数量） | 不可能（不是比较） | 不可能 | **P1** |
| MA16-3 | “prior-period overhead in beginning inventory is released into cost of goods sold only when `releasedFixed` is above 0”；演示 “期初存货带来的上期固定制造费用 X 元在本期释放进销货成本” | 出站 `:67–68`、演示 `:45` | 金额门控 `releasedFixed > 0` | 不可能 | 可能（期初单位固定费用为 0，`noBeginningFixed`；一件未售，`nothingSold`） | 不可能 | 可能（期初数量 0，`not_applicable` 规则 `contracts/variable-costing.ts:85–88`） | N（已区分） |

**复现与判据**

- **MA16-1**（N（已区分）→ **P1**，出站）
  - 状态 从未产生 · 输入 `fZero`（`ma16With({ salesUnits: "0", fixedManufacturingOverhead: "0.00" })`）— 状态证明：`F 0.00`、`retained 0.00`、`released 0.00`、`difference 0.00`、`direction equal` · 出站实际（固定文本，与输入无关）：“…`difference` is absorption profit less variable profit and equals `retainedCurrentFixed` − `releasedFixed`. State which profit is higher only from `direction`.”；钩子 `(none)` · 演示中：“变动成本法利润 -40000.00 元，完全成本法利润 -40000.00 元，两法利润相同。” · 演示英：“Variable costing profit is -40000.00 and absorption costing profit -40000.00; the two are equal.” · 页面：`direction` = equal → `variableCosting.direction.equal`“本例两法利润相同：差额为 0.00。/ The two profits are equal here: the difference is 0.00.”（`variable-costing-labels.ts:54`、`-en.ts:54`），页面实际渲染转 QA（输入 `fZero`） · 出站假（指示说哪种利润更高，而没有更高者）；演示、页面真。
  - 状态 精确相等 · 输入 `tie12000`（`ma16With({ beginningUnits: "1000", beginningFixedOverheadPerUnit: "12.00", productionUnits: "10000", salesUnits: "10000" })`）— 状态证明：`retained 12000.00 = released 12000.00`，`difference 0.00`，`direction equal` · 出站实际：同上固定句；钩子 `(none)` · 演示中：“变动成本法利润 110000.00 元，完全成本法利润 110000.00 元，两法利润相同。” · 演示英：“Variable costing profit is 110000.00 and absorption costing profit 110000.00; the two are equal.” · 页面：同上 equal 标签，页面实际渲染转 QA（输入 `tie12000`） · 出站假；演示、页面真。
  - 判据：出站“State which profit is higher”要求说出一个方向；在 equal 状态下没有更高者，固定指令也没有“相等时说两法利润相同”的出口（“only from `direction`”只限定来源，不是出口）。按第 2 轮规则（同组 4 的 MA2-2 / MA7-2）记 **P1**（出站）。演示与页面各有 equal 专句，为真。
- **MA16-2**（P1，出站）
  - 状态 从未产生 · 输入 `bothLayers`（`ma16-variable-costing-beginning.ts:66–67`：“Sell 1,000 of 2,000 old units; all 10,000 new units stay”）— 状态证明：`F 120000.00`、`sales 1000 ≤ beginUnits 2000`、`retained 120000.00`（= F，本期产品无一售出） · 出站实际（固定文本，与输入无关）：“Say this period's overhead is partly deferred in ending inventory only when `retainedCurrentFixed` is above 0…”；钩子 `(none)`；门控打开（120000.00 > 0） · 演示中：“本期固定制造费用中有 120000.00 元留在期末存货中，推迟到以后期间。” · 演示英：“120000.00 of this period's fixed overhead stays in ending inventory, deferred to later periods.” · 出站假（全部递延，不是 partly）；演示真（X = F）。
  - 状态 从未产生 · 输入 `salesZero`（`ma16With({ salesUnits: "0" })`）— 状态证明：`sales 0`、`retained 120000.00 = F` · 出站实际：同上固定句，门控打开；钩子 `(none)` · 演示中：“本期固定制造费用中有 120000.00 元留在期末存货中，推迟到以后期间。” · 演示英：“120000.00 of this period's fixed overhead stays in ending inventory, deferred to later periods.” · 出站假；演示真。
  - 判据：“部分递延”的前提是本期产品有一部分已售出，此前提从未产生；本期固定制造费用**全部**随期末存货递延（`bothLayers` 期末 132,000 = 期初 24,000 中 12,000 + 本期 120,000）。记 **P1**（出站）。
- **MA16-3**（N（已区分））
  - 状态 从未产生 · 输入 `noBeginningFixed`（`ma16-variable-costing-beginning.ts:104`）— 状态证明：`beginUnits 2000`、`released 0.00` · 出站实际（固定文本，与输入无关）：“…and that prior-period overhead in beginning inventory is released into cost of goods sold only when `releasedFixed` is above 0.”；钩子 `(none)`；门控关闭 · 演示中 / 英：匹配 /释放/、/releas/ 为 `(none)`（不说） · 真。
  - 状态 从未产生 · 输入 `nothingSold`（`ma16-variable-costing-beginning.ts:163`）— 状态证明：`beginUnits 2`、`sales 0`、`released 0.00` · 出站实际：同上固定句，门控关闭；钩子 `(none)` · 演示中 / 英：`(none)` · 真。
  - 状态 不适用 · 输入 `balanced`（`ma16-variable-costing-contrasts.ts:31`）— 状态证明：`beginUnits 0`、`released 0.00` · 出站实际：同上，门控关闭；钩子 `(none)` · 演示中 / 英：`(none)` · 真。
  - 判据：出站带明示出口（“only when `releasedFixed` is above 0”），演示按同一金额门控；未释放的各状态都不说。

> 其余为方法陈述（先进先出、期初单位变动成本与本期相同的假设、`difference` = 留存 − 释放），无其他有条件论断。

---

#### MA-17 辅助生产费用分配 · `supportAllocation`

- 出站：固定指令 `support-allocation.ts:63–82`；claims 钩子：无（`:85–91`；各输入 `claims: (none)`）。
- 判定：`supportAllocationShown`（`packages/core/src/contracts/support-allocation-calc.ts:124–152`）。
  - `mutualServices` 在 `:144`。
  - `same`（三个两两布尔）在 `:145–149`。
  - `ignoredBp` 在 `:49`。
- 演示：`demo-ai-support-allocation.ts`
  - `sameSentence` `:28–41`
  - `ignoredSentence` `:44–61`
  - `totalCostSentence` `:64–75`
  - `spreadSentence` `:78–93`
- 页面判定位置：`packages/web/src/management/support-allocation-steps.tsx:33–41`（`ignoredBp`，`bp > 0` 时渲染 `support.stepDown.ignored`）——只涉及 MA17-3。`same`、`mutualServices`、交互后总成本比较、最大差距：页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA17-1 | “三种方法结果相同 / X与Y结果相同” | 出站 `:72–73`、演示 `:28–41` | `same.{directStep, stepReciprocal, directReciprocal}` 布尔 | 不可能（费用、比例必填，`contracts/support-allocation.ts:56–61`、`:81–82`） | 可能（费用全 0） | 可能（`noMutual`、`oneWay`） | 可能（无相互服务，`noMutual`） | N（已区分） |
| MA17-2 | “直接分配法忽略了辅助部门之间相互提供的服务 / The direct method ignores services between support departments” | 出站 `:73–74`、演示 `:44–61` | `mutualServices` | 不可能 | 可能（相互服务比例 > 0 但费用为 0.00） | 不可能 | 可能（无相互服务 → 不说） | N（共享事实） |
| MA17-3 | “顺序分配法中 S2 向已分配部门提供的 10.00% 被忽略” | 出站 `:74–75`、演示 `:44–61`、页面 | `ignoredBp > 0` | 不可能 | 可能（被忽略的待分配额为 0.00） | 不可能 | 可能（`ignoredBp` = 0 → 不说） | N（共享事实） |
| MA17-4 | “S1 的交互后总成本 X 元高于其原始费用 Y 元” | 出站 `:75–76`、演示 `:64–75` | 显示值 T > cost（T ≥ cost 恒成立） | 不可能 | 可能（cost 0.00） | 可能（`oneWay` S1；`shownEqual`） | 可能（不接受服务 → T = cost，`oneWay`） | N（已区分） |
| MA17-5 | “三种方法差异最大的是 P1、P2，相差 X 元” | 出站 `:76–78`、演示 `:78–93` | 差距 > 0，列出并列 | 不可能 | 可能（费用全 0 → 差距 0） | 可能（差距 0 → 不说，`noMutual`） | 不可能 | N（已区分） |

**复现与判据**（出站全部为固定文本，与输入无关；钩子在所有输入下都是 `(none)`）

- **MA17-1**（N（已区分））
  - 状态 从未产生 · 输入 `zero`（两项费用 0.00，相互服务 20% / 10%）— 状态证明：`costs [0.00, 0.00]`，三法合计全 0.00，`same` 全 true · 出站实际：“Say two or three methods give the same result only from `same`.” · 演示中：“三种方法结果相同。” · 演示英：“All three methods give the same result.” · 真。
  - 状态 精确相等 / 不适用（同一输入两种状态都成立）· 输入 `noMutual`（`ma17-support-allocation-contrasts.ts:50`）— 状态证明：S1→S2、S2→S1 比例都 0（`mutual false`，不适用），三法合计都 [46000.00, 54000.00]（精确相等），`same` 全 true · 出站实际：同上 · 演示中：“三种方法结果相同。” · 演示英：“All three methods give the same result.” · 真。
  - 状态 精确相等 · 输入 `oneWay`（`:144`）— 状态证明：`stepReciprocal true`，其余 false · 出站实际：同上 · 演示中：“顺序分配法与交互分配法结果相同。” · 演示英：“Step-down and reciprocal give the same result.” · 真。
  - 判据：只在 `same` 为真时说，出站有明示门控，各状态措辞都为真。
- **MA17-2**（N（共享事实））
  - 状态 从未产生 · 输入 `zero` — 状态证明：`mutual true`，`costs [0.00, 0.00]` · 出站实际：“Say the direct method ignores services between support departments only when `mutualServices` is true.” · 演示中：“直接分配法忽略了辅助部门之间相互提供的服务。” · 演示英：“The direct method ignores services between support departments.” · 真。
  - 状态 不适用 · 输入 `noMutual` — 状态证明：`mutual false` · 出站实际：同上，门控关闭 · 演示中 / 英：匹配 /忽略/、/ignor|left out/ 为 `(none)` · 真。
  - 判据：所说对象是相互服务的**比例**，费用为 0 时比例仍存在，不是“不存在的对象”，第 2 轮规则不适用。教学含义检验：费用非零时正确说明是“直接分配法不考虑辅助部门间的相互服务”（演示原理段 `:96` 起）；费用为 0 时说明相同，金额上的后果已由同段“三种方法结果相同”给出；后续文字不需改写。记 **N（共享事实）**。
- **MA17-3**（N（共享事实））
  - 状态 从未产生 · 输入 `zero` — 状态证明：`ignoredBp [0, 1000]`，`pools [0.00, 0.00]`（被忽略的待分配额为 0） · 出站实际：“Say the step-down method ignores a department's services only when its `ignoredBp` is above 0, quoting that share.” · 演示中：“顺序分配法中 S2 向已分配部门提供的 10.00% 被忽略。” · 演示英：“Step-down ignores S2's 10.00% to departments already allocated.” · 页面：`bp > 0` → `support.stepDown.ignored`“{code} 向已分配完的部门提供的 {share} % 不再计入。/ {code}'s {share} % to departments already allocated is left out.”（`support-allocation-labels.ts:55`、`-en.ts:55`），页面实际渲染转 QA（输入 `zero`） · 真。
  - 状态 不适用 · 输入 `noMutual` — 状态证明：`ignoredBp [0, 0]` · 出站实际：同上，门控关闭 · 演示中 / 英：`(none)` · 页面：`bp > 0` 不成立，不渲染（`support-allocation-steps.tsx:34`），页面实际渲染转 QA（输入 `noMutual`） · 真。
  - 判据：所说的是被忽略的服务**比例**，两状态都存在。待分配额非零时正确说明是“该比例对应的服务不再分回已分配部门”；为 0 时说明相同。记 **N（共享事实）**。
- **MA17-4**（N（已区分））
  - 状态 从未产生 · 输入 `s1Zero`（S1 费用 0.00，S2 40,000.00）— 状态证明：`costs [0.00, 40000.00]`，`recipTotal [4081.63, 40816.33]` · 出站实际：“Say a department's reciprocal total cost is above its cost only when its shown `totalCosts` entry is above its `cost`.” · 演示中：“S1 的交互后总成本 4081.63 元高于其原始费用 0.00 元。”“S2 的交互后总成本 40816.33 元高于其原始费用 40000.00 元。” · 演示英：“S1's reciprocal total cost 4081.63 is above its cost 0.00.”“S2's reciprocal total cost 40816.33 is above its cost 40000.00.” · 真。
  - 状态 精确相等 / 不适用（同一输入）· 输入 `oneWay` — 状态证明：`receives [false, true]`，S1 `recipTotal 60000.00 = cost 60000.00` · 出站实际：同上 · 演示中：只有“S2 的交互后总成本 52000.00 元高于其原始费用 40000.00 元。” · 演示英：只有“S2's reciprocal total cost 52000.00 is above its cost 40000.00.” · 真（S1 不说）。
  - 状态 精确相等 · 输入 `shownEqual`（`:204`）— 状态证明：`recipTotal [100.00, 0.01]` = `costs [100.00, 0.01]` · 出站实际：同上 · 演示中 / 英：只有原理段（“…交互分配法把辅助部门之间的相互服务全部解出来，交互后总成本只供显示，不相加。”/“…reciprocal solves all mutual services, its total costs shown, not added.”），无比较句 · 真。
- **MA17-5**（N（已区分））
  - 状态 从未产生 · 输入 `zero` — 状态证明：三法合计全 [0.00, 0.00]，差距 0 · 出站实际：“Name the production department whose three totals differ most only when that difference is above 0, listing ties.” · 演示中 / 英：匹配 /差异最大/、/differ most|most/ 为 `(none)` · 真。
  - 状态 精确相等 · 输入 `noMutual` — 状态证明：三法合计都 [46000.00, 54000.00] · 出站实际：同上 · 演示中 / 英：`(none)` · 真。

---

#### MA-18 联产品成本分配与加工决策 · `jointProducts`

- 出站：固定指令 `joint-products.ts:72–90`；claims 钩子：无（`:93–99`；各输入 `claims: (none)`）。
- 判定：`jointProductsShown`（`packages/core/src/contracts/joint-products-calc.ts:110–137`）。
  - `same` 在 `:125–129`。
  - `decisions[].choice` 由 `choiceOf` 给出（`:81–82`），三值 process / sell / indifferent。
- 演示：`demo-ai-joint-products.ts`
  - `sameSentence` `:24–37`
  - `causeSentence` `:40–53`
  - `decisionSentence` `:56–68`：indifferent 在 `:62`。
  - `decisionsSentence` `:71–77`：“已经发生”在 `:75`。
  - 原理 `:79–99`
- 页面判定位置：`packages/web/src/management/joint-products-result.tsx:101`（决策为空 → `joint.noDecision`）、`:121–129`（`joint.choice.${choice}`）、`:135`（决策非空时 `joint.irrelevant`）——涉及 MA18-3、MA18-4。`same`：页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA18-1 | “三种方法结果相同 / X与Y结果相同” | 出站 `:79–80`、演示 `:24–37` | `same` 三个布尔 | 不可能（必填，`contracts/joint-products.ts:61–65`、`:119`） | 可能（联合成本 0.00） | 可能（`allSame`、`indifferent`） | 不可能（产品至少 2 个，`MIN_PRODUCTS` `contracts/joint-products.ts:16`） | N（已区分） |
| MA18-2 | “差异来自各产品单价不同 / 进一步加工改变了产品的价值” | 出站 `:80–82`、演示 `:40–53` | `same.physicalSales` / `same.salesNrv` 为 false | 不可能 | 可能（联合成本 0 → same 全真 → 不说） | 可能（`allSame`；`indifferent`：salesNrv 真 → 不说） | 可能（无加工 → salesNrv 真 → 不说） | N（已区分） |
| MA18-3 | “应进一步加工 / 分离点出售 / 加工与否无差别，增量为 0.00 元” | 出站 `:82–84`、演示 `:56–68`、页面 | `choiceOf`，三值 | 不可能 | 不可能 | 可能（`indifferent`） | 可能（无 `further` → decisions 空 → 不说，页面显示 `joint.noDecision`） | N（已区分） |
| MA18-4 | “联合成本在分离点之前已经发生，加工与否都不改变它，所以联合成本与加工决策无关 / The joint cost is incurred before split-off whatever is decided…”；出站 “`jointCost` was incurred before the split-off point”“because it is incurred either way”；页面 “联合成本不论加工与否都已发生” | 出站 `:74–75`、`:85–86`、演示 `:75`（英 `:76`）、页面 | `decisions` 非空（出站 `:85`；页面 `:101`/`:135`）；“incurred”无条件 | 不可能 | **可能**（`jointCost` "0.00"，最小 0：`contracts/joint-products.ts:61–65`） | 不可能 | 可能（decisions 空 → 不说） | **P1** |

**复现与判据**（出站全部为固定文本，与输入无关；钩子在所有输入下都是 `(none)`）

- **MA18-1**（N（已区分））
  - 状态 从未产生 · 输入 `zeroWithFurther`（样例改 `jointCost` "0.00"）— 状态证明：`jointCost 0.00`，`same` 全 true · 出站实际：“Say two or three methods give the same result only from `same`.” · 演示中：“三种方法结果相同。” · 演示英：“All three methods give the same result.” · 真。
  - 状态 精确相等 · 输入 `allSame`（`ma18-joint-products-contrasts.ts:81`）— 状态证明：`same` 全 true，`jointCost 120000.00` · 出站实际：同上 · 演示中：“三种方法结果相同。” · 演示英：“All three methods give the same result.” · 真。
  - 状态 精确相等 · 输入 `indifferent`（`:125`）— 状态证明：`same.salesNrv true`，其余 false · 出站实际：同上 · 演示中：“分离点售价法与可变现净值法结果相同。” · 演示英：“Sales value and net realisable value give the same result.” · 真。
- **MA18-2**（N（已区分））
  - 状态 从未产生 · 输入 `zeroWithFurther` — 状态证明：`same` 全 true · 出站实际：“Say the difference between physical units and sales value comes from different unit prices only when `same.physicalSales` is false; say processing changes the value only when `same.salesNrv` is false.” · 演示中 / 英：匹配 /差异来自/、/comes from|changes the value|because/ 为 `(none)` · 真。
  - 状态 精确相等 · 输入 `allSame` — 状态证明：`same` 全 true · 出站实际：同上 · 演示中 / 英：`(none)` · 真。
  - 状态 精确相等 · 输入 `indifferent` — 状态证明：`physicalSales false`、`salesNrv true` · 出站实际：同上 · 演示中：只有“实物数量法与分离点售价法的差异来自各产品单价不同。” · 演示英：只有“Physical units and sales value differ because the products' unit prices differ.” · 真（单价 20 / 15 不同；加工句不说）。
  - 状态 不适用 · 输入 `noFurther`（样例联合成本 120,000.00，两产品都无 `further`）— 状态证明：`further [null, null]`，`salesNrv true`，`physicalSales false` · 出站实际：同上 · 演示中：只有“实物数量法与分离点售价法的差异来自各产品单价不同。” · 演示英：只有“Physical units and sales value differ because the products' unit prices differ.” · 真。
  - 判据：单价相同时售价按数量成比例，分配完全一致，所以 `physicalSales` 为 false 只能由单价不同造成；两句都有明示门控。
- **MA18-3**（N（已区分））
  - 状态 精确相等 · 输入 `indifferent` — 状态证明：`decisions [{seq 1, increment 0.00, choice indifferent}]` · 出站实际：“Then, for each entry of `decisions` only: `process` means…, `sell` means…, `indifferent` means no difference.” · 演示中：“J1 加工与否无差别，增量为 0.00 元。” · 演示英：“For J1, processing further makes no difference (increment 0.00).” · 页面：`joint.choice.indifferent`“无差别 / No difference”（`joint-products-labels.ts:57`、`-en.ts:57`，渲染于 `joint-products-result.tsx:129`），页面实际渲染转 QA（输入 `indifferent`） · 真。
  - 状态 不适用 · 输入 `noFurther` — 状态证明：`decisions []` · 出站实际：同上（“for each entry of `decisions` only”，无条目） · 演示中：匹配 /加工|分离点/ 的句子只有分配数、相同句、原因句与原理段，无决策句 · 演示英：同样无决策句 · 页面：`joint.noDecision`“没有产品填了进一步加工数据，不作加工决策。/ No product has further processing data, so there is no decision.”（`joint-products-labels.ts:58`、`-en.ts:58`，`joint-products-result.tsx:101`），页面实际渲染转 QA（输入 `noFurther`） · 真。
- **MA18-4**（P1，出站 + 演示 + 页面）
  - 状态 从未产生 · 输入 `zeroWithFurther` — 状态证明：`jointCost 0.00`，`decisions [{seq 1, increment 18000.00, choice process}]` · 出站实际（固定文本，与输入无关）：“`jointCost` was incurred before the split-off point. … Say the joint cost is irrelevant to the processing decision only when `decisions` is not empty, because it is incurred either way.”；门控（decisions 非空）打开 · 演示中：“每种方法分配的合计都等于联合成本 0.00 元。”“联合成本在分离点之前已经发生，加工与否都不改变它，所以联合成本与加工决策无关。” · 演示英：“Each method's amounts add up to the joint cost, 0.00.”“The joint cost is incurred before split-off whatever is decided, so it is irrelevant to the processing decision.” · 页面：decisions 非空 → `joint.irrelevant`“增量利润 = 可变现净值 − 分离点售价。联合成本不论加工与否都已发生，与加工决策无关。/ …The joint cost is incurred whatever is decided, so it is irrelevant to the decision.”（`joint-products-labels.ts:59–60`、`-en.ts:59–60`，`joint-products-result.tsx:135`），页面实际渲染转 QA（输入 `zeroWithFurther`） · 假（三端都说联合成本“已经发生”，而本例没有联合成本）。
  - 状态 不适用 · 输入 `noFurther` — 状态证明：`jointCost 120000.00`，`decisions []` · 出站实际：“`jointCost` was incurred before the split-off point.”（120,000.00 确已发生，真）；“irrelevant”句门控关闭 · 演示中：只有“每种方法分配的合计都等于联合成本 120000.00 元。”“会计原理：联合成本在分离点之前发生，要分配到各联产品。”“每种方法都用最大余额法，合计都等于联合成本。” · 演示英：“Each method's amounts add up to the joint cost, 120000.00.”“Accounting principles: the joint cost, incurred before split-off, is split by…” · 页面：`:101` 提前返回 `joint.noDecision`，`:135` 不渲染，页面实际渲染转 QA（输入 `noFurther`） · 真。
  - 判据：联合成本从未产生（0.00）时，“已经发生 / was incurred / 都已发生”是无依据的存在论断，与 FA-19“已摊完”同型。正确说明是“本例没有联合成本，是否加工只看增量收入减增量成本 18,000.00”。记 **P1**。演示原理段 `:82`“联合成本在分离点之前发生，要分配到各联产品”是方法定义，不单列。

---

#### MA-19 现金预算 · `cashBudget`

- 出站：固定指令 `cash-budget.ts:69–84`；claims 钩子：有，`cashBudgetClaimsInstruction` `:89–103`，登记在 `:112–115`。
- 判定：`cashBudgetClaims`（`packages/core/src/contracts/cash-budget.ts:199–212`；字段说明 `:177–196`）。
  - `noBorrowing` 与 `allRepaid` 是分开的字段（`:180–181`、`:208–209`）。
- 演示：`demo-ai-cash-budget.ts`
  - `borrowedSentence` `:16–33`
  - `repaidSentence` `:36–52`（付息 `:46`）
  - `yearEndSentence` `:55–83`（`:59`、`:67`、`:80`）
  - 原理 `:85–98`（应计利息句 `:89`，仅在 owed 时附加）
- 页面判定位置：`packages/web/src/management/cash-budget-result.tsx:99–101`（`allRepaid` → `cash.noOutstanding`，`noBorrowing` → `cash.noLoan`）——只涉及 MA19-4。还款明细（`:79–88`）与年末未还 / 应计利息行（`:109–113`）读 `result` 字段，不调用 `cashBudgetClaims`：页面：不适用（不共用判定；静态文案由 AUDIT-01 盘点）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA19-1 | “Borrows in quarters N, each below the minimum before financing / 融资前余额低于最低现金余额…借入” | 钩子 `:91–92`、演示 `:16–33` | `borrowedIn`（严格低于才借，`contracts/cash-budget-loans.ts:89–93`） | 不可能（各项必填，`contracts/cash-budget.ts:100–114`） | 可能（全年不借 → 不说） | 可能（恰在最低余额：`atMinimumNoDebt`） | 不可能 | N（已区分） |
| MA19-2 | 钩子 “Repays principal with its interest in quarters N”；固定 “then when principal and interest are repaid”；演示 “还本 X 元、付息 Y 元” | 钩子 `:93–94`、出站 `:76–77`、演示 `:36–52` | `repaidIn` | 不可能 | 可能（利率 0：利息从未产生；`rateIssue` 允许 0，`contracts/cash-budget.ts:86–96`、`:113`） | 可能（恰在最低余额且有借款：`atMinimumWithDebt` 第 3 季不还） | 可能（不借 → 不说） | **P1** |
| MA19-3 | “Repays from more than one loan, earliest first, in quarters N” | 钩子 `:95–96`、演示 `:46` | `acrossLoans` | 不可能 | 可能（只有一笔 → 不说） | 不可能 | 可能（不借） | N（已区分） |
| MA19-4 | “Nothing needs to be borrowed this year / 全年无需借款”；“Every loan is repaid by year end / 借款已全部还清” | 钩子 `:97–98`、演示 `:55–70`、页面 | `noBorrowing`、`allRepaid` 分字段 | 不可能 | 可能（`noBorrowing`） | 可能（`atMinimumNoDebt`） | 可能（无借款可还清，`noBorrowing`） | N（已区分） |
| MA19-5 | “Some principal is still owed at year end; its accrued interest is not yet paid and is not taken from cash / 年末仍有未还本金，应计利息尚未支付、未计入现金” + 原理“未还借款的应计利息是负债，还款时才付现”；固定 “interest accrued on a loan still owed stays out of cash until it is paid” | 钩子 `:99–100`、出站 `:80–81`、演示 `:80–81`、`:89` | `owedAtYearEnd` | 不可能 | **可能**（利率 0：应计利息从未产生） | 不可能 | 可能（无余额 → 不说） | **P1** |
| MA19-6 | 固定指令答题顺序 “which quarter falls below `input.minimumCash` before financing and how much it borrows…”；“Say only the claims listed at the end of this instruction about borrowing, repaying and loans owed” | 出站 `:76–79` | 由钩子补充 `noBorrowing` | 不可能 | 可能（`noBorrowing`） | 可能（`atMinimumNoDebt`） | 可能（`noBorrowing`） | N（已区分） |

**复现与判据**

- **MA19-1**（N（已区分））
  - 状态 从未产生 · 输入 `noBorrowing`（`ma19-cash-budget-contrasts.ts:70`）— 状态证明：`before [70000.00, 190000.00, 305000.00, 415000.00]` 都高于最低 40,000.00，`borrowed` 全 0.00，`claims.borrowedIn []`、`noBorrowing true` · 出站实际：钩子“Claims allowed for this result: Nothing needs to be borrowed this year.”（无 “Borrows in quarters”） · 演示中：“全年无需借款。”（另有原理段“低于最低余额时，季初按借款单位的最小整数倍借款…”） · 演示英：“Nothing needs to be borrowed this year.” · 真。
  - 状态 精确相等 · 输入 `atMinimumNoDebt`（`:164`）— 状态证明：`before[Q1] 40000.00 = min 40000.00`，`borrowedIn []` · 出站实际：钩子“Claims allowed for this result: Nothing needs to be borrowed this year.” · 演示中：“全年无需借款。” · 演示英：“Nothing needs to be borrowed this year.” · 真（教材：低于最低余额才融资，`:163` 注释）。
- **MA19-2**（P2 → **P1**，出站）
  - 状态 从未产生 · 输入 `rate0`（`withMa19({ interestRate: "0" })`）— 状态证明：`rate 0`，`repayments` Q3 `{principal 110000.00, interest 0.00}`、Q4 `{principal 40000.00, interest 0.00}` · 出站实际：钩子“Claims allowed for this result: Borrows in quarters 2, each below the minimum before financing. Repays principal with its interest in quarters 3, 4. Every loan is repaid by year end.”；固定文本（与输入无关）“…how much it borrows, then when principal and interest are repaid…” · 演示中：“季末先还最早的借款，利息从借入季算到还款季、首尾都计：第 3 季还本 110000.00 元、付息 0.00 元；第 4 季还本 40000.00 元、付息 0.00 元。” · 演示英：“Repaid at quarter end, earliest loans first, interest counted from the quarter borrowed to the quarter repaid, both included: Q3 110000.00 principal + 0.00 interest; Q4 40000.00 principal + 0.00 interest.” · 出站假（钩子说“连同其利息还本”，固定句要求说利息何时偿还，而利息从未产生且无出口）；演示以“付息 0.00 元”明示金额，真。
  - 状态 精确相等 · 输入 `atMinimumWithDebt`（`:186`）— 状态证明：`before[Q3] 40000.00 = min`，Q3 无还款，Q4 `{principal 100000.00, interest 3000.00}` · 出站实际：钩子“…Repays principal with its interest in quarters 4. …” · 演示中：“…第 4 季还本 100000.00 元、付息 3000.00 元。” · 演示英：“…Q4 100000.00 principal + 3000.00 interest.” · 真。
  - 状态 不适用 · 输入 `noBorrowing` — 状态证明：`repayments` 全空，`repaidIn []` · 出站实际：钩子只有“Nothing needs to be borrowed this year.”；固定句见 MA19-6 · 演示中 / 英：只有原理段“…季末先还最早的借款，取还本付息后仍不低于最低余额的最大整数倍。”/“…the earliest loans are repaid at the end by the largest multiple that leaves the minimum after interest.”（方法陈述），无还款句 · 真。
  - 判据：利率为 0 时出站仍说“with its interest”，并要求说明“principal and interest”何时偿还，所说利息不存在，钩子与固定指令都没有“无息时说只还本金”的出口。正确说明是“无息借款，只还本金，不付利息”。按第 2 轮规则记 **P1**（出站）。
- **MA19-3**（N（已区分））
  - 状态 从未产生 · 输入 `sample`（`ma19-cash-budget.ts` 样例）— 状态证明：只在 Q2 借一笔，`acrossLoans []` · 出站实际：钩子“Claims allowed for this result: Borrows in quarters 2, each below the minimum before financing. Repays principal with its interest in quarters 3, 4. Every loan is repaid by year end.”（无 “more than one loan”） · 演示中：“季末先还最早的借款，利息从借入季算到还款季、首尾都计：第 3 季还本 110000.00 元、付息 2200.00 元；第 4 季还本 40000.00 元、付息 1200.00 元。” · 演示英：“Repaid at quarter end, earliest loans first, …: Q3 110000.00 principal + 2200.00 interest; Q4 40000.00 principal + 1200.00 interest.” · 真（“先还最早的借款 / earliest loans first”是还款规则陈述，不断言有多笔）。
  - 状态 不适用 · 输入 `noBorrowing` — 状态证明：无借款，`acrossLoans []` · 出站实际：钩子只有“Nothing needs to be borrowed this year.” · 演示中 / 英：只有原理段方法陈述，无还款句 · 真。
  - 有两笔时（`twoLoans`，第 1 轮脚本输出）钩子“Repays from more than one loan, earliest first, in quarters 4.”，为真。
- **MA19-4**（N（已区分））
  - 状态 从未产生 / 不适用（同一输入两种状态都成立：从未借款，也就没有可还清的借款）· 输入 `noBorrowing` — 状态证明：`claims.noBorrowing true`、`allRepaid false` · 出站实际：钩子“Claims allowed for this result: Nothing needs to be borrowed this year.” · 演示中：“全年无需借款。”（无“借款已全部还清”） · 演示英：“Nothing needs to be borrowed this year.” · 页面：`allRepaid` false、`noBorrowing` true → `cash.noLoan`“年末无未还借款。/ No loan is owed at year end.”（`cash-budget-labels.ts:71`、`-en.ts:69`；`cash-budget-result.tsx:101`），页面实际渲染转 QA（输入 `noBorrowing`） · 真。
  - 状态 精确相等 · 输入 `atMinimumNoDebt` — 状态证明：`before[Q1] = min`，`noBorrowing true`、`allRepaid false` · 出站实际：钩子“Claims allowed for this result: Nothing needs to be borrowed this year.” · 演示中：“全年无需借款。” · 演示英：“Nothing needs to be borrowed this year.” · 页面：同上 `cash.noLoan`，页面实际渲染转 QA（输入 `atMinimumNoDebt`） · 真。
  - 借过且还清时（`sample`）钩子“Every loan is repaid by year end.”，页面 `cash.noOutstanding`“年末借款已全部还清。/ Every loan is repaid by year end.”（`cash-budget-labels.ts:70`、`-en.ts:68`；`cash-budget-result.tsx:100`）。两种状态分字段、分措辞。
- **MA19-5**（P1，出站 + 演示）
  - 状态 从未产生 · 输入 `owedAtYearEnd@0%`（`ma19-cash-budget-contrasts.ts:89` 的输入改 `interestRate` "0"）— 状态证明：`rate 0`，`outstanding [{borrowedIn 2, principal 230000.00, accruedInterest 0.00}]`，`owedAtYearEnd true` · 出站实际：钩子“…Some principal is still owed at year end; its accrued interest is not yet paid and is not taken from cash.”；固定文本（与输入无关）“…interest accrued on a loan still owed stays out of cash until it is paid…” · 演示中：“年末仍有未还本金，应计利息尚未支付、未计入现金：第 2 季借款 230000.00 元（利息 0.00 元）。”“未还借款的应计利息是负债，还款时才付现。” · 演示英：“Still owed at year end, its accrued interest not yet paid and not in cash: Q2 loan 230000.00 (interest 0.00).”“Accrued interest on a loan still owed is a liability, paid on repayment.” · 假。
  - 状态 不适用 · 输入 `sample` — 状态证明：`outstanding []`，`owedAtYearEnd false` · 出站实际：钩子“…Every loan is repaid by year end.”（无 owed 句）；固定句为一般规则 · 演示中 / 英：匹配 /应计利息|未还本金|仍有/、/accrued|still owed/ 为 `(none)` · 真。
  - 判据：零利率下应计利息从未产生，“应计利息尚未支付”“应计利息是负债”是无依据的存在论断（与 FA-19“已摊完”同型）。正确说明是“年末仍欠本金 230,000.00；无息借款没有应计利息”。有利息时（`atMinimumWithDebt`：“第 2 季借款 50000.00 元（利息 1500.00 元）”）为真。记 **P1**。
- **MA19-6**（N（已区分））
  - 状态 从未产生 / 不适用（同一输入）· 输入 `noBorrowing` — 状态证明：`noBorrowing true`，无低于最低余额的季度 · 出站实际：固定文本（与输入无关）“Answer in this order: which quarter falls below `input.minimumCash` before financing and how much it borrows, then when principal and interest are repaid, then `endingCash` and each loan in `outstanding`. Say only the claims listed at the end of this instruction about borrowing, repaying and loans owed at year end.”；钩子“Claims allowed for this result: Nothing needs to be borrowed this year.” · 演示中：“全年无需借款。” · 演示英：“Nothing needs to be borrowed this year.” · 真。
  - 状态 精确相等 · 输入 `atMinimumNoDebt` — 状态证明：`before[Q1] 40000.00 = min`，`noBorrowing true` · 出站实际：同上固定文本；钩子“Claims allowed for this result: Nothing needs to be borrowed this year.” · 演示中：“全年无需借款。” · 演示英：“Nothing needs to be borrowed this year.” · 真。
  - 判据：出站文本本身为无借款状态给出明示出口：固定句把借款 / 还款论断限定为末尾列出的论断，钩子在该状态列出且只列出“Nothing needs to be borrowed this year.”。这是指令文字中的出口，不是靠上下文推断，所以保留 N（已区分）。零利率下“principal and interest are repaid”的问题归入 MA19-2。

---

#### MA-20 经济订货量与再订货点 · `economicOrderQuantity`

- 出站：固定指令 `economic-order-quantity.ts:59–76`；claims 钩子：有，`economicOrderQuantityClaimsInstruction` `:79–97`，登记在 `:106–112`。
- 判定：`economicOrderQuantityClaims`（`packages/core/src/contracts/economic-order-quantity-claims.ts:30–43`），由 `economicOrderQuantityInputClaims`（`packages/core/src/application/economic-order-quantity.ts:64–72`）调用。
  - 事实来自 `economicOrderQuantityShown`（`packages/core/src/contracts/economic-order-quantity-calc.ts:144–174`）。
  - `customComparison` 为 none / equal / same / more（`:61`、`:133`）。
- 演示：`demo-ai-economic-order-quantity.ts`
  - `quantitySentence` `:17–37`
  - `costSentence` `:40–56`
  - `reorderSentence` `:59–70`
  - `customSentence` `:73–88`
- 页面判定位置：`packages/web/src/management/use-economic-order-quantity.ts:63`（共用同一判定），注释渲染于 `economic-order-quantity-result.tsx:67–69`（belowOne / neighbours / tie）、`:123`（balanced）、`:124–125`（safety）、`:126–128`（more / same）、`:147`（roundedUp）——本节各行都涉及页面。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA20-1 | “The custom quantity costs the same a year to the cent.” | 钩子 `:94`、演示 `:73–88`、页面 | `customSameToTheCent`（`same`） | 不可能 | 不可能 | 可能（用例 10 `tieOther`） | 不可能 | F（#892 `a5b13d4`） |
| MA20-2 | “自定批量…多花 X 元 / 年成本相同（到分）/ 就是经济订货量” | 钩子 `:93–94`、演示 `:73–88`、页面 | `customComparison` none/equal/same/more | 可能（不填自定批量 → none → 不说） | 不可能 | 可能（`customAtQ` equal；`splitCents` same） | 可能（none） | N（已区分） |
| MA20-3 | “At `quantity` the ordering cost exactly equals the holding cost / 订货成本恰好等于储存成本” | 钩子 `:88`、演示 `:46–50`、页面 | `costsBalanced`（精确 2DK = Q²H） | 不可能 | 不可能 | 可能（样例真；`splitCents` 显示同为 0.03 但不等 → 不说） | 不可能 | N（已区分） |
| MA20-4 | “Q* is not a whole number…compared / The two neighbours cost exactly the same; the smaller is taken” | 钩子 `:85–87`、演示 `:23–34`、页面 | `starFractional`、`candidateTie` | 不可能 | 不可能 | 可能（`tie` 精确并列） | 可能（Q* 为整数 → 不说） | N（已区分） |
| MA20-5 | “The formula gives less than one unit, so one unit is ordered” | 钩子 `:84`、演示 `:23–26`、页面 | `belowOne`（2DK < H） | 不可能 | 不可能 | 可能（2DK = H → Q* = 1，不说） | 不可能 | N（已区分） |
| MA20-6 | “Safety stock adds X of holding cost… but does not change the order quantity” | 钩子 `:89–90`、演示 `:51–55`、页面 | `hasSafetyStock` | 不可能（必填，`contracts/economic-order-quantity.ts:90`） | 可能（安全库存 0） | 不可能 | 可能（同一输入） | N（已区分） |
| MA20-7 | “The lead-time demand is not a whole number, so the reorder point rounds it up” | 钩子 `:91–92`、演示 `:64–68`、页面 | `leadDemandRoundedUp` | 不可能 | 可能（交货期 0） | 可能（整除） | 不可能 | N（已区分） |

**复现与判据**（固定指令与输入无关，相关子句：“…then the reorder point, then the custom quantity's extra cost when there is one. Say only the claims listed at the end of this instruction about balanced costs, neighbouring quantities, safety stock, rounding up and the custom quantity.”）

- **MA20-1**（F 复核）
  - 状态 精确相等 · 输入 `tieOther`（`ma20-economic-order-quantity-contrasts.ts:232–239`，用例 10）— 状态证明：`quantity 10`，`custom 11`，`extra 0.00`，`claims.customSameToTheCent true`、`customCostsMore false` · 出站实际：钩子“Claims allowed for this result: Q* is not a whole number; the two neighbouring whole quantities are compared by total cost. The two neighbours cost exactly the same; the smaller is taken. The lead-time demand is not a whole number, so the reorder point rounds it up. The custom quantity costs the same a year to the cent.” · 演示中：“自定批量 11 件与经济订货量的年成本相同（到分）。” · 演示英：“A custom order of 11 costs the same a year to the cent.” · 页面：`eoq.note.same`“自定批量与经济订货量的年成本相同（到分）。/ The custom order costs the same a year as the economic order, to the cent.”（`economic-order-quantity-labels.ts:66`、`-en.ts:67`；`economic-order-quantity-result.tsx:128`），页面实际渲染转 QA（输入 `tieOther`） · 真。
  - 在 294e22e 上没有否认精确相等的措辞，也没有同时出现 “costs … more”。已修，`a5b13d4`（#892 第三个提交 “the Copilot same-to-the-cent claim no longer denies exactness”）。
- **MA20-2**（N（已区分））
  - 状态 未测试 / 不适用（同一输入：未填自定批量，比较对象不存在）· 输入 `noLeadNoSafety`（`:130`）— 状态证明：`custom null`，`extra null`，`customCostsMore false`、`customSameToTheCent false` · 出站实际：钩子“Claims allowed for this result: At `quantity` the ordering cost exactly equals the holding cost.”（无自定批量句）；固定“…the custom quantity's extra cost when there is one.” · 演示中 / 英：匹配 /自定批量/、/custom/ 为 `(none)` · 页面：无自定批量列（`economic-order-quantity-result.tsx:95`、`:110`），无 more / same 注释，页面实际渲染转 QA（输入 `noLeadNoSafety`） · 真。
  - 状态 精确相等（equal）· 输入 `customAtQ`（`:160`）— 状态证明：`custom 600 = quantity 600`，`extra 0.00`，more / same 都 false · 出站实际：钩子“Claims allowed for this result: At `quantity` the ordering cost exactly equals the holding cost. Safety stock adds 120.00 of holding cost a year but does not change the order quantity.”（无自定批量句） · 演示中：“自定批量 600 件就是经济订货量。” · 演示英：“The custom order of 600 is the economic order quantity itself.” · 页面：自定批量列“多花”格显示 0.00（`:114`，无 `eoq-extra` 强调），无 more / same 注释，页面实际渲染转 QA（输入 `customAtQ`） · 真。
  - 状态 精确相等（same）· 输入 `splitCents`（`:217`）— 状态证明：`quantity 5`，`custom 4`，`extra 0.00`，`customSameToTheCent true` · 出站实际：钩子“Claims allowed for this result: Q* is not a whole number; the two neighbouring whole quantities are compared by total cost. The custom quantity costs the same a year to the cent.” · 演示中：“自定批量 4 件与经济订货量的年成本相同（到分）。” · 演示英：“A custom order of 4 costs the same a year to the cent.” · 页面：`eoq.note.same`（同 MA20-1），页面实际渲染转 QA（输入 `splitCents`） · 真。
  - 状态 精确相等（same）· 输入 `tieOther` — 见 MA20-1，真。
- **MA20-3**（N（已区分））
  - 状态 精确相等（精确相等成立）· 输入 `sample`（`ma20-economic-order-quantity.ts` 样例）— 状态证明：`ordering 1200.00 = holding 1200.00`，`costsBalanced true` · 出站实际：钩子“Claims allowed for this result: At `quantity` the ordering cost exactly equals the holding cost. Safety stock adds 120.00 of holding cost a year but does not change the order quantity. The custom quantity costs 200.00 more a year.” · 演示中：“在经济订货量处，订货成本恰好等于储存成本。” · 演示英：“At this quantity ordering exactly equals holding.” · 页面：`eoq.note.balanced`“在经济订货量处，订货成本恰好等于储存成本。/ At the economic order quantity ordering cost exactly equals holding cost.”（`economic-order-quantity-labels.ts:63`、`-en.ts:63`；`economic-order-quantity-result.tsx:123`），页面实际渲染转 QA（输入 `sample`） · 真。
  - 状态 精确相等（仅显示相等）· 输入 `splitCents` — 状态证明：`ordering 0.03`、`holding 0.03`（显示相等），`costsBalanced false`（精确值不等） · 出站实际：钩子无 balanced 句（见 MA20-2 引文） · 演示中 / 英：匹配 /恰好等于/、/exactly equals/ 为 `(none)` · 页面：不渲染 balanced 注释，页面实际渲染转 QA（输入 `splitCents`） · 真。
- **MA20-4**（N（已区分））
  - 状态 精确相等 · 输入 `tie`（`:158`）— 状态证明：`quantity 10`，`claims.comparesNeighbours true`、`tieTakesSmaller true` · 出站实际：钩子“Claims allowed for this result: Q* is not a whole number; the two neighbouring whole quantities are compared by total cost. The two neighbours cost exactly the same; the smaller is taken. The lead-time demand is not a whole number, so the reorder point rounds it up.” · 演示中：“Q* 不是整数，比较相邻两个整数批量的总成本后取 Q。”“两个相邻批量总成本相等，取较小的 Q。” · 演示英：“Q* is not whole, so the two neighbouring whole quantities are compared by total cost. The two cost exactly the same; the smaller is taken.”（第 1 轮脚本输出 第 384 行） · 页面：`eoq.note.neighbours`“Q* 不是整数，比较相邻两个整数批量的总成本后取 Q。”、`eoq.note.tie`“两个相邻批量总成本相等，取较小的 Q。/ The two neighbouring sizes cost exactly the same; the smaller is taken.”（`economic-order-quantity-labels.ts:50–51`、`-en.ts:48–50`；`economic-order-quantity-result.tsx:68–69`），页面实际渲染转 QA（输入 `tie`） · 真。
  - 状态 不适用 · 输入 `sample` — 状态证明：Q* = 600 为整数，`comparesNeighbours false`、`tieTakesSmaller false` · 出站实际：钩子无相邻 / 并列句（见 MA20-3 引文） · 演示中：匹配 /相邻|整数/ 只有原理段“…Q* = √(2DK/H)，取年成本最小的整数批量。” · 演示英：只有原理段“…and the whole quantity with the least annual cost is ordered.” · 页面：不渲染 neighbours / tie 注释，页面实际渲染转 QA（输入 `sample`） · 真。
- **MA20-5**（N（已区分））
  - 状态 精确相等 · 输入 `exactOne`（`withMa20({ demand: "1", orderCost: "0.50", holdingCost: "1.00", leadDays: "0", safetyStock: "0", customQuantity: "" })`，2DK = 1.00 = H）— 状态证明：`quantity 1`，`claims.ordersOne false` · 出站实际：钩子“Claims allowed for this result: At `quantity` the ordering cost exactly equals the holding cost.”（无“不足一件”句） · 演示中 / 英：匹配 /不足 1 件|按公式/、/less than one|formula/ 为 `(none)` · 页面：`ordersOne` false，不渲染 `eoq.note.belowOne`（`economic-order-quantity-result.tsx:67`），页面实际渲染转 QA（输入 `exactOne`） · 真（Q* 恰为 1，不是“不足一件”）。
- **MA20-6**（N（已区分））
  - 状态 从未产生 / 不适用（同一输入）· 输入 `noLeadNoSafety` — 状态证明：`safety 0`，`safetyStockAddsCost false` · 出站实际：钩子“Claims allowed for this result: At `quantity` the ordering cost exactly equals the holding cost.”（无安全库存句） · 演示中：只有数字引用“每年订货成本 1200.00 元、储存成本 1200.00 元、安全库存储存成本 0.00 元，合计 2400.00 元（合计按精确值舍入一次）。”“交货期需求 0.00 件，加安全库存 0 件，再订货点 0 件。”及原理段公式 · 演示英：“A year's ordering cost is 1200.00, holding 1200.00 and safety stock 0.00: 2400.00 in total, its exact sum rounded once.”“Lead-time demand is 0.00 units; with 0 of safety stock the reorder point is 0.”及原理段公式 · 页面：不渲染 `eoq.note.safety`（`economic-order-quantity-result.tsx:124–125`），页面实际渲染转 QA（输入 `noLeadNoSafety`） · 真。
- **MA20-7**（N（已区分））
  - 状态 从未产生 · 输入 `noLeadNoSafety` — 状态证明：`leadDays 0`，`leadDemand 0.00`，`leadDemandRoundedUp false` · 出站实际：钩子无取整句（见上） · 演示中：“交货期需求 0.00 件，加安全库存 0 件，再订货点 0 件。”“再订货点 = 交货期需求（向上取整）+ 安全库存。” · 演示英：“Lead-time demand is 0.00 units; with 0 of safety stock the reorder point is 0.”“Reorder point = lead-time demand, rounded up, + safety stock.” · 页面：不渲染 `eoq.note.roundedUp`（`economic-order-quantity-result.tsx:147`），页面实际渲染转 QA（输入 `noLeadNoSafety`） · 真（原理段为公式陈述）。
  - 状态 精确相等 · 输入 `sample` — 状态证明：`leadDemand 50.00`（整除），`leadDemandRoundedUp false` · 出站实际：钩子无取整句（见 MA20-3 引文） · 演示中：“交货期需求 50.00 件，加安全库存 30 件，再订货点 80 件。”“再订货点 = 交货期需求（向上取整）+ 安全库存。” · 演示英：“Lead-time demand is 50.00 units; with 30 of safety stock the reorder point is 80.”“Reorder point = lead-time demand, rounded up, + safety stock.” · 页面：不渲染 `eoq.note.roundedUp`，页面实际渲染转 QA（输入 `sample`） · 真。

## 五、FA-19 演示端“已摊完”（第 4 步）

- 所核对 revision `294e22e` 已含 FA-19-FIX（#899，合并 SHA `294e22e`），按任务书记为**已修**（清单行 FA19-2）。
- 现措辞为“转股时无剩余利息调整 / no interest adjustment remains at conversion”（`packages/infra/src/demo-ai-bond-payable.ts:81`），在 `atMaturity`（恰好摊完）与 `couponAtMarket`（从未产生）两个状态下都为真。
- 重放 A7：`git grep -n -e "已摊完" -e "fully amortised" 294e22e -- packages/` 命中 1 处，即 `packages/core/src/textbook/fa19-bond-payable-contrasts.ts:38` 的代码注释，不是 ✦ 文本。基线 `c9970e3` 上为 3 处，`demo-ai-bond-payable.ts:81`、`:88` 两处已由 #899 去掉。
- 同一范围的 FA19-3（“差额 0.00 元摊销利息调整”）是另一处问题，仍可见，按 P1 记，不并入 FA-19-FIX。

## 六、拆分建议（S63）

后续任务书由 PO 写，决定号另行申领。每项不超过 6 个范围，P1、P2 不混；每个 P1 行恰好出现在一项中。

### P1（48 行，5 项）

| 建议 | 范围 | 论断行 | 预估改动端 |
| --- | --- | --- | --- |
| P1-甲 | FA-7、FA-8、FA-9、FA-10、FA-11、FA-13 | FA7-1、FA8-2、FA9-1、FA10-2、FA10-4、FA11-1、FA11-2、FA13-3、FA13-5、FA13-6（10 行） | 出站（FA-7、FA-10、FA-11、FA-13 固定句）、演示 |
| P1-乙 | FA-14、FA-15、FA-17、FA-18、FA-19、FA-20 | FA14-3、FA14-6、FA15-2、FA15-3、FA15-7、FA17-4、FA18-3、FA19-3、FA20-1、FA20-2、FA20-3（11 行） | 出站（FA-14、FA-15、FA-19、FA-20 固定句）、演示 |
| P1-丙 | FA-23、FA-24、MA-1、MA-2、MA-5、MA-7 | FA23-1、FA24-2、FA24-6、MA1-1、MA1-2、MA2-1、MA2-2、MA5-1、MA7-2（9 行） | 出站（含 FA-24 钩子）、演示；判定函数（FA-23 “不变”的取值，MA-2 / MA-5 舍入前判定）；页面（MA-2、MA-5 共用判定） |
| P1-丁 | MA-8、MA-9、MA-10、MA-11、MA-12、MA-13 | MA8-1、MA8-2、MA8-3、MA9-3、MA10-2、MA11-2、MA11-3、MA11-4、MA12-1、MA13-2（10 行） | 出站（MA-10、MA-11、MA-12 固定句）、演示；页面（MA-13 标题） |
| P1-戊 | MA-14、MA-15、MA-16、MA-18、MA-19 | MA14-5、MA15-2、MA15-3、MA16-1、MA16-2、MA18-4、MA19-2、MA19-5（8 行） | 出站（MA-14、MA-15、MA-16、MA-18 固定句，MA-19 钩子与固定句）、演示 |

### P2（21 行，3 项；修与不修由 PO 在 S63 决定）

| 建议 | 范围 | 论断行 | 预估改动端 |
| --- | --- | --- | --- |
| P2-甲 | FA-6、FA-7、FA-8、FA-9、FA-10、FA-11 | FA6-1、FA7-2、FA7-4、FA8-1、FA9-2、FA10-3、FA11-3（7 行） | 出站、演示、页面 |
| P2-乙 | FA-12、FA-13、FA-16、FA-17、FA-18、FA-23 | FA12-3、FA13-2、FA13-7、FA16-2、FA17-1、FA18-4、FA23-2（7 行） | 出站、演示、页面（FA23-2） |
| P2-丙 | FA-24、MA-5、MA-6、MA-9、MA-10、MA-12 | FA24-3、FA24-4、MA5-2、MA6-1、MA9-6、MA10-3、MA12-2（7 行） | 出站（含 FA-24 钩子）、演示、页面（FA24-4、MA5-2） |

## 七、检索表 A1–A7（规则 29）

命令中的 `<rev>` 取 `294e22e`。计数用 `git grep -c`、或把 `-l` / `-n` 的输出交给 `| Measure-Object` 计行（PowerShell）。未命中不作为“不存在”的证据；各范围的论断仍逐文件读出，并由脚本实际生成。

| # | 检索 | 命令 | 基线（`c9970e3`） | `294e22e` 原始计数 |
| --- | --- | --- | --- | --- |
| A1 | 解读范围总数 | `git grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` | 65 | 65 |
| A2 | 计算器样例数 | `git grep -c "\.\.\.calculator" <rev> -- packages/core/src/textbook/catalogue-fa.ts packages/core/src/textbook/catalogue-ma.ts` | 19 + 18 = 37 | 19 + 18 = 37 |
| A3 | 汇集在 `calculatorBaseInstructions` 的范围 | `git grep -n -E "^\s+\w+: joined\(" <rev> -- packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | 31 行 | 31 行 |
| A4 | 有 `claims` 钩子的范围文件 | `git grep -l -E "^\s+claims[(:]" <rev> -- packages/core/src/application/ai-interpret-scopes` | 11 | 11 |
| A5 | 判定函数文件 | `git grep -l -E "export function \w+Claims\(" <rev> -- packages/core/src` | 15（contracts 14、application 1） | 15（contracts 14、application 1） |
| A6 | 使用判定函数的演示文件 | `git grep -l -E "Claims\(" <rev> -- "packages/infra/src/demo-ai-*.ts"` | 14 | 14 |
| A7 | FA-19 “已摊完”（第 4 步） | `git grep -n -e "已摊完" -e "fully amortised" <rev> -- packages/` | 3 | 1（仅 `fa19-bond-payable-contrasts.ts:38` 注释） |

- A7 与基线不同，原因是 #899 去掉了 `demo-ai-bond-payable.ts:81`、`:88` 两处；其余各行与基线相同。
- A4 的 11 个文件：bond-payable、cash-budget、earnings-per-share、economic-order-quantity、equity-method、intangible-asset、inventory-costing、profit-appropriation、provisions、revenue-recognition、special-order。
