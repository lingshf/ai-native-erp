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
- **复现与判据**：每节表格下列出，只为含“可能”状态的行而写。引文逐字取自临时脚本在 `294e22e` 上的实际输出，“…”表示截断；脚本内容、运行命令与原始输出见 PR 正文。
- **路径简写**：均相对仓库根，缩写如下：
  - `ai-interpret-scopes/` = `packages/core/src/application/ai-interpret-scopes/`
  - `contracts/`、`core/src/…` = `packages/core/src/contracts/`、`packages/core/src/…`
  - `infra/src/`、`demo-ai-*.ts` = `packages/infra/src/`
  - 只写 `:行号` 时，指同一行或同一节已出现的文件。

## 一、结论摘要

| 分类 | 行数 | 含义 |
| --- | --- | --- |
| F（已修） | 4 | FA19-1、FA19-2、FA22-1、MA20-1：S61 已修三处与 FA-19 演示端。在 `294e22e` 上重新生成，确认现措辞在各状态下为真 |
| **P1 缺陷** | **23** | 某端在可能出现的前提不存在状态下说假话或无依据的话。共涉及 18 个范围 |
| P2 隐患 | 40 | 措辞在合并状态下都真，但至少一个状态的教材说明多出一个区分。共涉及 27 个范围 |
| N（不可能） | 2 | FA14-5、FA23-5：四种状态都被输入校验或判定条件排除 |
| N（已区分） | 67 | 判定已分开各状态，各端实际措辞都为真 |
| N（共享事实） | 29 | 各状态的正确说明与现措辞相同 |
| 合计 | 165 | 37 个范围，每个范围至少 1 行 |

**P1 一览**（详见各节；拆分见[第六部分](#六拆分建议s63)）：

| 行 | 端 | 前提不存在状态 → 实际说法 |
| --- | --- | --- |
| FA7-1 | 出站、演示 | 调整前余额为 0 或无应收时，应有余额与本期计提相等，仍说“不是同一个数 / different figures” |
| FA9-1 | 演示 | 说按总额比较差额“只有 S / only S”：可变现净值为负时 S 反而大于逐项应有准备（5200.00 > 5000.00）；两者相等（如单项）时“只有”无依据 |
| FA11-1 | 出站 | 递延所得税为 0 时，所得税费用等于应交所得税，仍要求“explain why the expense differs” |
| FA11-2 | 演示 | 收益只来自递延所得税负债转回时，仍说“可抵扣差异增加多于应纳税差异增加” |
| FA13-3 | 演示 | 子公司净利润与分配都为 0、抵销分录已被省略时，仍说“投资收益与子公司利润分配互相抵销” |
| FA13-5 | 出站 | 没有内部销售或未实现利润为 0 时，固定句仍要求讲“全额抵销的内部销售与存货中的 `unrealizedProfit`” |
| FA14-3 | 演示 | 只有一期或各期利息相等时，仍说“利息随之总体下降” |
| FA15-2 | 演示 | 价款低于面值、只因加上交易费用才等于面值时，说“按面值购入”；价款等于面值时，说“溢价购入” |
| FA15-3 | 演示 | 票面利率 20 % 但票面利息舍入为 0.00 时，说“零息债券”和“实际利率 0.0000 % 等于票面利率” |
| FA19-3 | 出站、演示 | 票面利率等于市场利率、利息调整从未产生时，说“差额 0.00 元摊销利息调整 / the difference amortises `interestAdjustment`” |
| FA20-1 | 出站、演示 | 双倍余额递减法、年限 ≤ 2 时第 1 年即转直线，仍说“前几年按期初账面净值 × 2 / 年限计提” |
| FA23-1 | 出站、演示 | 加入某项后每股收益恰好不变，说“有反稀释性 / antidilutive”（IAS 33 要求每股收益增加） |
| FA24-2 | 出站 | 仅披露或无需处理的档次，固定句说 E 等“are 0 and not applicable”，但 `bestEstimate` 为 105000.00，同一指令也给出该数 |
| MA2-1 | 出站、演示、页面 | 实际价格等于标准价格，舍入残差 −0.01，`varianceVerdict` 判为“有利” |
| MA5-1 | 出站、演示、页面 | 变动制造费用实际额恰等于 AH × SR，舍入残差 −0.01，仍判“有利” |
| MA8-1 | 演示 | 无月初在产品时，仍说加权平均法“把月初在产品的成本也摊进了完工产品”，并称两者“口径不同” |
| MA8-2 | 演示 | 无月初在产品或单位成本相等时，仍说两种方法“分法不同” |
| MA8-3 | 演示（原理段） | 同一回答中两种单位成本相等，仍说“所以两种方法的单位成本不同” |
| MA9-3 | 演示 | 正常售价等于单位变动成本时，说“机会成本 0.00 元，是决定的关键” |
| MA10-2 | 出站、演示 | 分摊固定成本为 0 时，仍说完全单位成本“包含它，不能直接与外购单价比较” |
| MA16-2 | 出站 | 本期产品全未售出时，固定制造费用全部留在期末存货，仍要求说“partly deferred” |
| MA18-4 | 出站、演示 | 联合成本为 0.00 时，仍说联合成本“已经发生 / was incurred” |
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
| FA-8 | 存货发出计价 | /inventory-costing | `inventoryCosting` | `packages/core/src/application/ai-interpret-scopes/inventory-costing.ts:68` 起 | 有（`:103`，文本 `:84–88`） | `inventoryCostingClaims`（`packages/core/src/contracts/inventory-costing.ts:215`） | `packages/infra/src/demo-ai-inventory-costing.ts` |
| FA-9 | 存货跌价准备 | /inventory-write-down | `inventoryWriteDown` | `packages/core/src/application/ai-interpret-scopes/inventory-write-down.ts:64` 起 | 无 | `inventoryWriteDownClaims`（`packages/core/src/contracts/inventory-write-down.ts:154`） | `packages/infra/src/demo-ai-inventory-write-down.ts` |
| FA-10 | 利润分配 | /profit-appropriation | `profitAppropriation` | `packages/core/src/application/ai-interpret-scopes/profit-appropriation.ts:68` 起 | 有（`:98`，文本 `:81–89`） | `profitAppropriationClaims`（`packages/core/src/contracts/profit-appropriation.ts:143`）；标志 `statutoryCapped`/`discretionaryLimited`（`profit-appropriation-figures.ts:93,95`） | `packages/infra/src/demo-ai-profit-appropriation.ts` |
| FA-11 | 所得税费用与递延所得税 | /deferred-tax | `deferredTax` | `packages/core/src/application/ai-interpret-scopes/deferred-tax.ts:67` 起 | 无 | 结果字段 `deferredEffect`（`packages/core/src/contracts/deferred-tax-figures.ts:167`） | `packages/infra/src/demo-ai-deferred-tax.ts` |
| FA-12 | 长期股权投资权益法 | /equity-method | `equityMethod` | `ai-interpret-scopes/equity-method.ts:65–77` | 有（`:94–97`，`equityMethodClaimsInstruction` `:80–85`） | `contracts/equity-method.ts:136–140`；页面 `equity-method-result.tsx:58` | `infra/src/demo-ai-equity-method.ts` |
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
  - 出站指令已列出持平 / 不适用的取值（如 `verdict` 含 even），只是后续“解释原因 / 哪个因素最大”等要求在该状态下预设了不存在的东西，记 **P2**（MA1-1、MA1-2、MA2-2、MA6-1、MA7-2）。理由：上下文带判定值，模型可据此正确回答，但教材对该状态的说明不同。
  - 文本带着 0.00 金额陈述一条处理规则（“X 0.00 元冲减 / 计入 Y”），按算术不算错，但范围自己的分录表在金额为 0 时省略该分录，记 **P2**；若同一回答前文已说该对象不存在，则构成自相矛盾，记 **P1**（如 FA19-3）。
- **判定的舍入**：判定对舍入后的金额取值，把精确相等判为有利或不利，记 P1（MA2-1、MA5-1）。页面共用同一判定，所以页面端也计入。
- **非论断**：只引用数字、不陈述关系的句子，以及不依赖本次数据的一般原理句（如“净现值大于 0 说明…”），不计为论断。

## 四、逐范围论断清单（第 2、3 步）

### 财务会计

#### FA-6 银行存款余额调节表 · `bankReconciliation`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:164–172`；claims 钩子：无
- 判定：结果字段 `verdict`（`packages/core/src/contracts/bank-reconciliation.ts:199`，`difference === 0n ? "balanced" : "unbalanced"`）
- 演示：`packages/infra/src/demo-ai-bank-reconciliation.ts`（`:10–15` 结论句，`:31` 会计原理）
- 页面判定位置：`packages/web/src/bank/bank-reconciliation-statement.tsx:70–73`（读同一 `verdict` 字段）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA6-1 | “调节后都是 X 元，已平衡”＋原理“企业一侧的未达账项要等收到银行的收付款凭证后才入账” / “Both sides adjust to X: balanced” | 演示 | `verdict` balanced/unbalanced | 不可能（两边余额为必填，模式校验） | 可能（四张未达账项表全空） | 即 balanced 本身 | 可能（无未达账项时调节无对象） | P2 |
| FA6-2 | “仍差 D，未平衡：检查记账错误或漏列的未达账项” / 出站 “suggest a recording error or a missed reconciling item” | 两端 | `verdict` unbalanced | 不可能 | 可能（无未达账项而余额不等） | 不可能（不等才进入此分支） | 不可能 | N（共享事实） |

**复现与判据**：
- FA6-1 · 输入 `noReconcilingItems`（自拟：两边余额 50000.00，四表全空）· 出站：固定指令“Say whether the statement is `balanced`”· 演示中：“企业日记账与银行对账单调节后都是 50000.00 元，已平衡。未达账项是一方已入账、另一方尚未入账的款项…… 会计原理：…企业一侧的未达账项要等收到银行的收付款凭证后才入账” · 演示英：“Both sides adjust to 50000.00 yuan: the statement is balanced.” · 真（平衡为真），但与样例（有未达账项调节后相等，`fa6-bank-reconciliation.ts:43`）同句 · 判据：有未达账项时应讲“补记后相等”；无未达账项时应讲“本期没有未达账项，两边余额本就一致，无需调节”，原理段对企业一侧未达账项的预设此时无对象。两种情形教学不同、句子相同 → P2。
- FA6-2 · 输入 `fa6Unbalanced`（`fa6-bank-reconciliation.ts:81`）· 演示英：“The book side adjusts to 62000.00 yuan and the bank side to 61950.00; still differs by -50.00, so it is unbalanced: check for recording errors or a missed reconciling item.” · 真 · 判据：无论是否列有未达账项，余额不等的正确教学都是“查错账或漏列的未达账项”，与原文一致 → N（共享事实）。

---

#### FA-7 坏账准备 · `badDebtAllowance`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:184–194`；claims 钩子：无
- 判定：结果字段 `adjustment.direction` provision/reversal/none（`packages/core/src/contracts/bad-debt-allowance-shown.ts:101–103`）；`allowanceRatio` value/notApplicable noReceivables（`:124`）
- 演示：`packages/infra/src/demo-ai-bad-debt-allowance.ts`（`:12–19` 调整句，`:27–28` 首句，`:40` 账龄句）
- 页面判定位置：页面读结果字段 `adjustment.direction`（`packages/web/src/receivables/bad-debt-allowance-result.tsx:57`），不调用独立判定函数

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA7-1 | “应有余额 X 元，与本期计提不是同一个数” / “that is not this period's charge”；出站 “the required balance and the adjustment are different figures” | 两端 | 无判定；无条件输出 | 不可能（期初余额必填） | 可能（调整前余额 0：首次计提，计提额＝应有余额） | 可能（0 = 0，无应收） | — | **P1** |
| FA7-2 | “应有余额与调整前余额相等，本期无需调整” / “nothing is adjusted” | 演示 | `direction` none | 不可能 | 可能（无应收，0 = 0） | 即 none 本身 | — | P2 |
| FA7-3 | 计提 / 转回句；出站 “a negative `existingAllowance` is a debit balance, so more is provided” | 两端 | `direction` provision/reversal | 不可能 | 可能（调整前 0） | 不可能（相等走 none） | — | N（已区分） |
| FA7-4 | 演示 “账龄越长，估计损失率通常越高”；出站 “Rates that do not rise with age are valid but worth pointing out” | 两端 | 无判定 | 不可能 | — | 可能（各档比率相等） | 可能（只有一个账龄档） | P2 |
| FA7-5 | 出站 “when `allowanceRatio.status` is notApplicable there are no receivables: give no ratio” | 出站 | `allowanceRatio` notApplicable noReceivables | 不可能 | 即 notApplicable | — | — | N（已区分） |

**复现与判据**：
- FA7-1 · 输入 `existingZero`（样例账龄档，`existingAllowance` 0.00）· 出站实际：“…this period's `adjustment`: the required balance and the adjustment are different figures.”（脚本确认出站包含该句：true）· 演示中：“坏账准备应有余额 10205.78 元，与本期计提不是同一个数：调整前余额 0.00 元，本期计提 10205.78 元。” · 演示英：“The allowance should stand at 10205.78; that is not this period's charge. With 0.00 before adjustment, 10205.78 is provided this period.” · **假**：两个数同为 10205.78。另见 `fa7Contrasts.noReceivables`（`fa7-bad-debt-allowance.ts:102`）：“坏账准备应有余额 0.00 元，与本期计提不是同一个数：应有余额与调整前余额相等，本期无需调整”，应有余额与调整额都是 0.00，同样为假。
- FA7-2 · 输入 `fa7Contrasts.noReceivables` · 演示中：“应有余额与调整前余额相等，本期无需调整。应收款项账面价值 0.00 元。” · 真 · 判据：有应收而准备已足（`fa7Contrasts.none`，`:101`）应讲“准备已足额，无需调整”；无应收时应讲“没有应收款项，无需计提坏账准备”。同句覆盖两种情形 → P2。
- FA7-3 · 输入 `fa7Contrasts.reversal`/`debitBalance`/`existingZero` · 演示中：“调整前余额 12000.00 元高于应有余额，本期转回 1794.22 元”；“调整前余额 -500.00 元，本期计提 10705.78 元”；“调整前余额 0.00 元，本期计提 10205.78 元” · 真 · 方向由 `direction` 区分，调整前为 0 时计提句仍真 → N（已区分）。
- FA7-4 · 输入 `singleBucket`（自拟：一个账龄档 100000.00 × 5%）· 演示中：“应收款项账面价值 95000.00 元。账龄越长，估计损失率通常越高。” · 出站：固定 “Rates that do not rise with age are valid but worth pointing out.” · 真（一般陈述） · 判据：多档递增时“随账龄上升”是常规；单档时没有账龄比较可言，应讲“只用一个比率（余额百分比法）”；各档相等时应指出“未随账龄上升”。出站与演示都不区分 → P2。
- FA7-5 · 输入 `fa7Contrasts.noReceivables` · 出站：“when `allowanceRatio.status` is notApplicable there are no receivables: give no ratio.” · 真 · 判据：由 `allowanceRatio.status` 区分 → N（已区分）。

---

#### FA-8 存货发出计价 · `inventoryCosting`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/inventory-costing.ts:68` 起；claims 钩子：有（`:103`，`inventoryCostingClaimsInstruction` `:84–88`）
- 判定：`inventoryCostingClaims`（`packages/core/src/contracts/inventory-costing.ts:215`，`pageRanks` lowest/highest/…，`fifoPosition` uniqueLowest/uniqueHighest/neither）
- 演示：`packages/infra/src/demo-ai-inventory-costing.ts`（`:48–49` neither 句）
- 页面判定位置：`packages/web/src/inventory/inventory-costing-result.tsx:17`（共用同一判定）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA8-1 | claims “The three costs of goods sold are equal; call none of them the lowest or the highest.” | 出站 | `pageRanks` 全相等 | 不可能 | 可能（本月无发出，三者都是 0.00） | 即该分支 | — | P2 |
| FA8-2 | “先进先出的发出成本既不是唯一最低也不是唯一最高” / “neither the only lowest nor the only highest” | 演示 | `fifoPosition` neither | 不可能 | 可能（无发出） | 可能（三者相等） | — | P2 |
| FA8-3 | claims “The lowest … is X; the highest is Y”（含并列） | 出站 | `pageRanks` | 不可能 | 不可能（有发出才会不等） | 可能（两法并列） | — | N（已区分） |

**复现与判据**：
- FA8-1 · 输入 `noIssue`（自拟：期初 200 @50，购入 300 @52，无发出）· 出站实际 claims：“The three costs of goods sold are equal; call none of them the lowest or the highest.” · 演示中：“发出成本：先进先出 0.00 元，月末一次加权平均 0.00 元，移动加权平均 0.00 元。” · 真 · 判据：有发出而单价不变（`constantPrice`，三者均 20000.00）应讲“单价未变，三法结果相同”；无发出应讲“本月没有发出，三法没有差别可比，可供发出成本全部留在期末存货”。claims 同句 → P2。
- FA8-2 · 输入 `noIssue`、`constantPrice` · 演示中（两者相同）：“本组结果中先进先出的发出成本既不是唯一最低也不是唯一最高。” · 演示英：“Here first in, first out is neither the only lowest nor the only highest cost of goods sold.” · 真 · 判据：该句同时覆盖“先进先出居中”“三者相等”“无发出”，三者教学不同（居中 → 说明排序；相等/无发出 → 说明没有差别及原因） → P2。
- FA8-3 · 输入样例、`fa8Contrasts.fallingPrices`（`fa8-inventory-costing.ts:126`）· 出站 claims：“The lowest cost of goods sold is fifo; the highest is weightedAverage.” / “The lowest cost of goods sold is weightedAverage; the highest is fifo.” · 真；并列时 `rankedAs` 列出多个方法 → N（已区分）。

---

#### FA-9 存货跌价准备 · `inventoryWriteDown`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/inventory-write-down.ts:64` 起；claims 钩子：无
- 判定：`inventoryWriteDownClaims`（`packages/core/src/contracts/inventory-write-down.ts:154`，`noItemAdjusted`、`netOffset` `:158–161`）；`aggregateShortfall` = max(0, Σ成本 − Σ可变现净值)（`inventory-write-down-shown.ts:119`）
- 演示：`packages/infra/src/demo-ai-inventory-write-down.ts`（`:12–13` 总额句，`:26–34` 调整句）
- 页面判定位置：`packages/web/src/inventory/inventory-write-down-result.tsx:145`（共用同一判定）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA9-1 | “按总额比较差额只有 S 元；逐项比较，应有准备 R 元” / “a shortfall of only S” | 演示 | 无判定；无条件输出 | 不可能 | 可能（S = R = 0） | 可能（S = R，如单项） | 可能（单项无抵消可言；NRV<0 时 S>R） | **P1** |
| FA9-2 | “应有准备与已有准备相等，本期无需调整” / “nothing is adjusted” | 演示 | `noItemAdjusted` | 不可能 | 可能（无跌价，0 = 0） | 即该分支 | — | P2 |
| FA9-3 | “各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录” | 演示 | `netOffset` | 不可能 | — | 即该分支 | — | N（已区分） |
| FA9-4 | 出站 “when it is 0.00 but the required allowance is not, say that the item-by-item comparison still needs the allowance” | 出站 | 条件句 | 不可能 | — | — | — | N（共享事实） |
| FA9-5 | 出站 “An item with `nrvBelowZero` is written down to zero, never below” | 出站 | 项目字段 `nrvBelowZero` | 不可能 | — | 可能（NRV = 0） | — | N（共享事实） |

**复现与判据**：
- FA9-1 · 输入 `damagedAlone`（自拟：单项成本 5000.00，NRV −200.00）· 演示中：“合计成本 5000.00 元，合计可变现净值 -200.00 元，按总额比较差额只有 5200.00 元；逐项比较，应有准备 5000.00 元。” · 演示英：“so the totals show a shortfall of only 5200.00; item by item, the allowance should be 5000.00.” · **假**：总额差额大于应有准备，“只有/only”与事实相反。另见 `fa9Contrasts.noAdjustment`（`fa9-inventory-write-down.ts:214`）：“按总额比较差额只有 7836.45 元；逐项比较，应有准备 7836.45 元”（两者相等，“只有”无依据，单项无抵消）；`noImpairment`（自拟：仅钢笔）：“按总额比较差额只有 0.00 元；逐项比较，应有准备 0.00 元”。
- FA9-2 · 输入 `noImpairment`（自拟：仅钢笔，无跌价，已有准备 0）· 演示中：“应有准备与已有准备相等，本期无需调整。” · 真 · 判据：已有准备恰好足额（`noAdjustment`，7836.45 = 7836.45）应讲“准备已足额”；无跌价应讲“成本低于可变现净值，未发生跌价，不计提”。同句 → P2。
- FA9-3 · 输入 `fa9Contrasts.netOffset`（`:232`）· 演示中：“各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录。” · 真 → N（已区分）。
- FA9-4 · 输入样例 · 出站固定句如上；样例 `aggregateShortfall` 0.00、应有准备 7836.45，条件成立；条件不成立时指令不要求该句 → N（共享事实）。
- FA9-5 · 输入 `fa9Contrasts.nrvBelowZero` · 出站：“An item with `nrvBelowZero` is written down to zero, never below.” · NRV 恰为 0 时也减记至零，教学相同 → N（共享事实）。

---

#### FA-10 利润分配 · `profitAppropriation`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/profit-appropriation.ts:68` 起；claims 钩子：有（`:98`，`profitAppropriationClaimsInstruction` `:81–89`）
- 判定：`profitAppropriationClaims`（`packages/core/src/contracts/profit-appropriation.ts:143`，`lossRecovered`、`unrecoveredLoss`）；`statutoryCapped`/`discretionaryLimited`（`profit-appropriation-figures.ts:93,95`）
- 演示：`packages/infra/src/demo-ai-profit-appropriation.ts`（`:19`/`:24` 提取句，`:31` 上限句，`:50` 股利句）
- 页面判定位置：`packages/web/src/equity/profit-appropriation-result.tsx:53`（共用同一判定）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA10-1 | claims “`lossRecovered` makes good a loss brought forward” / “No loss brought forward is made good this year” / “negative `availableToInvestors` is a loss not yet made good” | 出站 | `lossRecovered`、`unrecoveredLoss` | 不可能 | 可能（期初非亏损） | — | — | N（已区分） |
| FA10-2 | “先提取法定盈余公积 0.00 元，再提取任意盈余公积 0.00 元” / 出站 “the `statutoryReserve` is drawn first” | 两端 | 无判定 | 不可能 | 可能（提取基数 0：本年亏损或全部弥补亏损） | — | 可能（比率 0） | P2 |
| FA10-3 | 上限句“法定盈余公积已达累计上限，本年只能再提取 X 元”（`statutoryCapped` 为假时不说） | 两端 | `statutoryCapped`（受限才为真） | 不可能 | — | 可能（余额恰好补到上限） | — | P2 |
| FA10-4 | “宣告现金股利 0.00 元后，期末未分配利润为 X 元” | 演示 | 无判定 | 不可能 | 可能（未宣告股利） | — | — | P2 |
| FA10-5 | “任意盈余公积只能在法定提取后的余额内提取” | 两端 | `discretionaryLimited` | 不可能 | — | 可能 | — | N（已区分） |

**复现与判据**：
- FA10-1 · 输入样例、`lossForward`、`profitForward`、`lossYear`（`fa10-profit-appropriation-contrasts.ts:28` 起）· claims 实际分别为“First say that `lossRecovered` makes good a loss brought forward…”、加 “The negative `availableToInvestors` is a loss not yet made good…”、“No loss brought forward is made good this year…” · 真 → N（已区分）。
- FA10-2 · 输入 `fa10Contrasts.lossYear`（`:103`）· 演示中：“提取基数为 0.00 元；先提取法定盈余公积 0.00 元，再提取任意盈余公积 0.00 元。” · `noStatutory`（自拟：两比率 0）：“余下的提取基数为 130000.00 元；先提取法定盈余公积 0.00 元，再提取任意盈余公积 0.00 元。” · 真（金额为 0） · 判据：有基数时讲“先法定后任意”；基数为 0 应讲“本年无可提取基数，不提取公积”；比率为 0 应讲“本年未设提取比率”。同句 → P2。
- FA10-3 · 输入 `capExact`（自拟：样例改法定公积余额 187000.00，上限 200000，余额空间 13000 = 按比率 13000）· 演示中：“先提取法定盈余公积 13000.00 元，再提取任意盈余公积 6500.00 元。可供投资者分配的利润为 110500.00 元…”（无上限句，与样例逐字相同）· 对照 `capped`（`:30`）：“法定盈余公积已达累计上限，本年只能再提取 5000.00 元。” · 沉默为真（未受限） · 判据：恰好到上限应讲“本年提取后正好达到注册资本 50%，以后可不再提取”；`statutoryCapped` 只在受限时为真，恰好相等落入普通情形 → P2。
- FA10-4 · 输入 `lossYear`、`noStatutory` · 演示中：“可供投资者分配的利润为 20000.00 元，宣告现金股利 0.00 元后，期末未分配利润为 20000.00 元。” · 真 · 判据：未宣告股利应讲“本年未分配股利，可供分配利润全部留存” → P2。
- FA10-5 · 输入 `fa10Contrasts.overRates` · 演示中：“任意盈余公积只能在法定提取后的余额内提取。” · 真；由 `discretionaryLimited` 区分 → N（已区分）。

---

#### FA-11 所得税费用与递延所得税 · `deferredTax`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/deferred-tax.ts:67` 起（`:73` “explain why the expense differs…”）；claims 钩子：无
- 判定：结果字段 `deferredEffect` expense/benefit/zero（`packages/core/src/contracts/deferred-tax-figures.ts:167`）
- 演示：`packages/infra/src/demo-ai-deferred-tax.ts`（`:25` zero，`:29–30` benefit，`:32` expense）
- 页面判定位置：`packages/web/src/income-tax/deferred-tax-result.tsx:99`（读同一 `deferredEffect` 字段）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA11-1 | 出站 “explain why the expense differs from the tax payable by the movements of `deferredTaxAsset` and `deferredTaxLiability`” | 出站 | 无条件（未按 `deferredEffect` 分支） | 不可能 | 可能（无暂时性差异） | 可能（变动相抵，递延 0） | — | **P1** |
| FA11-2 | “本期可抵扣差异增加多于应纳税差异增加” / “as deductible differences grew more than taxable ones” | 演示 | `deferredEffect` benefit | 不可能 | 可能（无可抵扣差异，只有应纳税差异转回） | — | 可能 | **P1** |
| FA11-3 | “递延所得税净额为零，所得税费用等于当期所得税” | 演示 | `deferredEffect` zero | 不可能 | 可能（无差异） | 可能（资产、负债变动相等） | — | P2 |
| FA11-4 | 理论值句 / 出站 “quote `reconciliation.roundingDifference` … when it is not zero” | 两端 | `roundingDifference` 是否为 0 | 不可能 | — | 即为 0 分支 | — | N（共享事实） |

**复现与判据**：
- FA11-1 · 输入 `fa11Contrasts.noDifferences`（`fa11-deferred-tax-contrasts.ts:47`）· 出站实际：“…and the `incomeTaxExpense`; explain why the expense differs from the tax payable by the movements of `deferredTaxAsset` and `deferredTaxLiability`.”（脚本确认出站包含该句：true）· 演示中（正确）：“递延所得税 0.00 元，所得税费用 252500.00 元…递延所得税净额为零，所得税费用等于当期所得税。” · **无依据**：费用与应交相等（均 252500.00），指令仍要求解释“为何不同”，预设的差额不存在；`accountingLoss`、自拟 `offsetZero` 同。
- FA11-2 · 输入 `dtlReversalOnly`（自拟：一项固定资产，期初账面 120000.00/计税基础 100000.00，期末 100000.00/100000.00，税率 25%）· 演示中：“所得税费用小于应交所得税：递延所得税资产本期变动 0.00 元，大于递延所得税负债本期变动 -5000.00 元，本期可抵扣差异增加多于应纳税差异增加。” · 演示英：“the deferred tax asset moved by 0.00, more than the deferred tax liability's -5000.00, as deductible differences grew more than taxable ones.” · **假**：本期没有任何可抵扣差异（增加为 0），费用小于应交的原因是应纳税差异转回、递延所得税负债减少 5000.00。对照 expense 分支（`:32`）用“递延所得税负债增加或资产转回”涵盖两种原因，benefit 分支只写一种。
- FA11-3 · 输入 `noDifferences` 与 `offsetZero`（自拟：可抵扣差异 +20000、应纳税差异 +20000）· 演示中（两者相同）：“递延所得税净额为零，所得税费用等于当期所得税。” · 真 · 判据：无差异应讲“没有暂时性差异，无递延分录”；相抵应讲“递延所得税资产、负债各增加 5000.00，仍需分别入账，只是对费用的影响相抵”。同句 → P2。
- FA11-4 · 输入样例与 `fa11Contrasts.rounding` · 演示中：“按税率计算的理论值 252500.00 元等于所得税费用” / “与按税率计算的理论值差 -0.0025 元（理论值 25.0025 元）” · 真，两种情形已分支 → N（共享事实）。

---

#### FA-12 长期股权投资权益法 · `equityMethod`

- 出站：
  - 固定指令在 `packages/core/src/application/ai-interpret-scopes/equity-method.ts:65–77`。
  - 有 claims 钩子（`:94–97`），文案来自 `equityMethodClaimsInstruction`（`:80–85`）。
- 判定：`equityMethodClaims`（`packages/core/src/contracts/equity-method.ts:136–140`），返回布尔值 `lossUnrecognized`，即 `unrecognizedLoss ≠ 0`。
- 演示：`packages/infra/src/demo-ai-equity-method.ts`。
- 页面判定位置：`packages/web/src/long-term-investment/equity-method-result.tsx:58`，与出站、演示共用同一判定。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA12-1 | “恰好等于投资成本…无需调整” / 高于（负商誉）/ 低于（商誉） | 出站、演示 | `goodwillEffect` 三值；演示 `demo-ai-equity-method.ts:24` | 不可能（各项必填，`equity-method.ts:35–41`） | 不可能（份额总能算出） | 可能 | 不可能 | N（已区分） |
| FA12-2 | 其他综合收益份额“不改变 / leaves it unchanged”，否则写调增或调减 | 演示 | `ociShare === "0.00"`（`demo-ai-equity-method.ts:32`）加正负号 | 不可能 | 可能（`investeeOci` 可以为 0，`equity-method.ts:40`） | 不可能 | 不可能 | N（已区分） |
| FA12-3 | “现金股利份额 0.00 元冲减账面价值，而不是确认收益” / “the dividend share of 0.00 reduces the carrying amount”；出站“a dividend reduces the carrying amount” | 出站、演示 | 无判定，句子固定（`demo-ai-equity-method.ts:41`；`equity-method.ts:70–71`） | 不可能 | 可能（`investeeDividends` 最小为 0，`equity-method.ts:41`） | 不可能 | 不可能 | P2 |
| FA12-4 | “No loss is left unrecognised; do not mention a memorandum amount.”；演示和页面不出现备查句 | 出站、演示、页面 | `lossUnrecognized` 为假（`equity-method.ts:139`） | 不可能 | 可能（盈利） | 可能（亏损恰好把账面价值冲到 0） | 不可能 | N（共享事实） |

**复现与判据**：

- **FA12-1**
  - 输入：`equal`（`fa12-equity-method-contrasts.ts:125`）。
  - 演示中：“应享有份额 3600000.00 元恰好等于投资成本，初始账面价值为 3600000.00 元，无需调整。”
  - 真。依据：对照组 `equal`，以及 CAS 2 第十条（份额等于成本时不调整）。
  - 高于、低于两种取值分别见样例（负商誉）和 `implicit`（“差额 400000.00 元是商誉，含在投资成本中”），都为真。
- **FA12-2**
  - 输入：样例改 `investeeOci "0.00"`。
  - 演示中：“其他综合收益份额 0.00 元不改变长期股权投资账面价值”。
  - 真，已单独分支。
- **FA12-3**
  - 输入：样例改 `investeeDividends "0.00"`。
  - 演示中：“现金股利份额 0.00 元冲减账面价值，而不是确认收益”。
  - 演示英：“the dividend share of 0.00 reduces the carrying amount rather than being income”。
  - 按金额算不假，但股利分录在金额为 0 时被省略（`equity-method-figures.ts:61–71`，`dividends` 一步被过滤掉）。
  - 判据：
    - 有股利时，正确说法是“宣告的现金股利份额冲减长期股权投资（损益调整）”，见 CAS 2 第十一条、CPA《会计》长期股权投资章。
    - 从未产生时，正确说法是“本期被投资单位未分派现金股利，无冲减分录，账面价值不因股利变动”。
    - 两者处理不同（无分录），所以归 P2。
- **FA12-4**
  - 输入：样例改 `investeeNetIncome "-11700000.00"`，亏损恰好冲至 0。
  - 出站实际：“Claims allowed for this result: No loss is left unrecognised; do not mention a memorandum amount.”
  - 演示中：“确认投资收益 -3510000.00 元后，期末账面价值为 0.00 元。”，没有备查句。
  - 盈利时（样例）出站文本相同。真。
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
- 页面判定位置：页面不调用该判定。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA13-1 | 全资时省略少数股东，写“全部归属于母公司” / “all the parent's” | 演示 | `wholly`（`:71`） | 不可能 | 不可能 | 不可能 | 可能（持股 100 %，`consolidation-elimination.ts:58`） | N（已区分） |
| FA13-2 | “确认投资收益 0.00 元，冲回股利 0.00 元” / “0.00 investment income, less the 0.00 dividend” | 演示 | 只按 `loss` 分支，0 落在非亏损分支（`:22–25`） | 不可能 | 可能（子公司股利、净利润都可为 0，`consolidation-elimination.ts:61`） | 不可能 | 不可能 | P2 |
| FA13-3 | “投资收益与子公司利润分配互相抵销” / “investment income offsets the distributions” | 演示 | 句子固定（`:32`） | 不可能 | 可能（净利润 0 且股利 0，该分录被省略，`consolidation-elimination-figures.ts:144–151`） | 不可能 | 不可能 | P1 |
| FA13-4 | “内部销售整笔抵销…；未实现利润 X 元是顺流交易，全部由母公司承担”，以及原理句 | 演示 | 内部销售分录是否存在（`:38`）、`unrealizedProfit` 是否为 0（`:39`） | 不可能 | 可能（无内部销售；未售比例 0 %） | 可能（售价等于成本，毛利 0） | 不可能 | N（已区分） |
| FA13-5 | “walk through the `entries` in order: … the intra-group sale eliminated in full and the `unrealizedProfit` left in inventory, which the parent bears in full…”；同一处还列出“the investment income against the distributions” | 出站 | 固定句，假定这些分录存在（`consolidation-elimination.ts:69–72`） | 不可能 | 可能（无内部销售；净利润、股利均为 0） | 可能（毛利 0） | 不可能 | P1 |

**复现与判据**：

- **FA13-1**
  - 输入：`whollyOwned`（`fa13-consolidation-elimination-contrasts.ts:26`）。
  - 演示中：“合并净利润 4380000.00 元，全部归属于母公司。”，全文不出现少数股东。
  - 真，见对照组 `whollyOwned`。
- **FA13-2**
  - 输入：样例改 `subsidiaryNetIncome "0.00"`、`subsidiaryDividends "0.00"`。
  - 演示中：“确认投资收益 0.00 元，冲回股利 0.00 元，投资调整后为 9000000.00 元。”
  - 演示英：“0.00 investment income, less the 0.00 dividend, gives 9000000.00.”
  - `loss`（`:74`，股利为 0）同样出现“冲回股利 0.00 元”。
  - 判据：
    - 有利润或股利时，正确说法是“按权益法确认投资收益、冲回成本法下的股利收入”（CPA《会计》合并财务报表章，调整分录）。
    - 两者都为 0 时，正确说法是“子公司本期无损益、无分配，无需权益法调整分录，投资仍为成本”。
    - 两者处理不同，所以归 P2。
- **FA13-3**
  - 输入：同 FA13-2。
  - 演示中：“少数股东损益 0.00 元；投资收益与子公司利润分配互相抵销。”
  - 演示英：“investment income offsets the distributions.”
  - 假（没有依据）：净利润、股利都为 0 时，`incomeElimination` 分录的每一行都是 0，按 `consolidation-elimination-figures.ts:144–151` 被省略，这时并不存在“互相抵销”。
  - 亏损时（`loss`）该分录存在，文本为真。
- **FA13-4**
  - 输入：`noIntraGroup`（`:118`）。演示中整句省略，只剩“…互相抵销。合并净利润 4500000.00 元…”。
  - 样例改 `unsoldPercent "0.00"`：“内部销售整笔抵销，因为对集团只是商品换了地方。”，不再提未实现利润。
  - 样例改 `intraCost "1000000.00"`（毛利 0）：文本同上。
  - 各状态都为真。
- **FA13-5**
  - 输入：`noIntraGroup`（`:118`），此时 `entries` 没有 `intraSales` / `unrealizedProfit`；或净利润、股利都为 0。
  - 出站实际是固定指令原文（临时脚本输出中 “=== fixed instruction consolidationElimination”）：“Then walk through the `entries` in order: … the investment income against the distributions (`nciIncome`), the intra-group sale eliminated in full and the `unrealizedProfit` left in inventory, which the parent bears in full on a downstream sale.”
  - 没有依据：指令要求按顺序讲解一笔不存在的内部销售抵销，以及“留在存货中的未实现利润”。没有“when … exists”这类条件。
  - 对照：租赁范围用“When `scheduleRows` is 0 … do not discuss interest”处理了同类情况；本范围的演示也在 `:38` 按分录是否存在作了区分。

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
- 页面判定位置：页面不调用该判定。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA14-1 | 出站 “When `scheduleRows` is 0 no payment is left unpaid: say so and do not discuss interest.”；演示“没有租赁负债（0.00 元），也没有摊销表” | 出站、演示 | `scheduleRows > 0`（`:75`；`lease-liability.ts:61`） | 不可能 | 不可能 | 不可能 | 可能（只有一期且期初付款） | N（已区分） |
| FA14-2 | “利率为 0 时不折现，租赁负债就等于尚未支付的付款合计” | 演示 | `ratePercent === 0`（`:34`） | 不可能 | 可能（利率下限为 0，`contracts/lease-liability.ts:44`） | 不可能 | 不可能 | N（已区分） |
| FA14-3 | “负债余额变小，利息随之总体下降（舍入到分，个别期可差一分），最后一期为 X 元” / “interest broadly falls” | 演示 | 只要有摊销行、利率不为 0，就固定输出（`:42`） | 不可能 | 不可能 | 可能（各期利息相等，如都为 0.00） | 可能（只有一行，无所谓“下降”） | P1 |
| FA14-4 | “负债加上开始日已付 0.00 元和初始直接费用 0.00 元” | 出站、演示 | 无判定，公式句（`:27`；`lease-liability.ts:59–61`） | 不可能 | 可能（期末付款，或初始直接费用为 0） | 不可能 | 不可能 | N（共享事实） |
| FA14-5 | 期初付款时写“少折一期”，期末付款时写普通年金 | 演示 | `timing === "start"`（`:12`） | 不可能（`timing` 只能是 `end` 或 `start`，`contracts/lease-liability.ts:14`、`:25`） | 不可能 | 不可能 | 不可能 | N（不可能） |

**复现与判据**：

- **FA14-1**
  - 输入：`onePeriodInAdvance`（`fa14-lease-liability-contrasts.ts:134`）。
  - 演示中：“唯一一期付款已在开始日付清，没有尚未支付的付款，所以没有租赁负债（0.00 元），也没有摊销表；使用权资产为 110000.00 元。”
  - 真。
- **FA14-2**
  - 输入：`zeroRate`（`:78`）。
  - 演示中：“利率为 0 时不折现，租赁负债就等于尚未支付的付款合计。”
  - 真。
- **FA14-3**
  - 不适用：输入 `onePeriodInArrears`（`:107`）。
    - 演示中：“第 1 期利息 4761.90 元；付款先冲利息、余下的才减本金，负债余额变小，利息随之总体下降（舍入到分，个别期可差一分），最后一期为 4761.90 元；合计利息 4761.90 元。”
    - 演示英：“as the balance shrinks interest broadly falls …, to 4761.90 in the last”。
    - 只有一期，“第 1 期”就是“最后一期”，不存在下降。没有依据。`halfCent`（`:154`）同理。
  - 精确相等：输入 `{payment "0.01", periods "2", ratePercent "1.00", timing "end", initialDirectCosts "0.00"}`。
    - 演示中：“第 1 期利息 0.00 元；…利息随之总体下降…，最后一期为 0.00 元”。
    - 两期利息相等（都为 0.00），“下降”为假。
- **FA14-4**
  - 输入：样例（期末付款）。
  - 演示中：“负债加上开始日已付 0.00 元和初始直接费用 10000.00 元，为 442947.67 元。”
  - 判据：
    - 有已付款项时，正确说法是“使用权资产 = 租赁负债 + 开始日已付款项 + 初始直接费用 …”（CAS 21 使用权资产初始计量）。
    - 未付时，正确说法同一条公式，该项为 0。
    - 两者含义相同。
- **FA14-5**：没有可能的状态，不需要复现。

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
- 页面判定位置：页面不调用该判定。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA15-1 | “入账金额等于面值，没有利息调整” / “与面值之差 X 元记入利息调整（折价/溢价）” | 出站、演示 | `atPar`（`:15`）；出站写“negative is a discount, positive a premium”（`debt-investment.ts:64–65`） | 不可能 | 不可能 | 可能 | 不可能 | N（已区分） |
| FA15-2 | “按面值购入，实际利率 … 等于票面利率” / “溢价购入” / “折价购入” | 演示 | 按 `interestAdjustment`（即入账金额减面值）的正负号判断（`:26–36`），句子却描述“购入价” | 不可能 | 不可能 | 可能（价款 + 交易费用 = 面值，但价款 ≠ 面值） | 不可能 | P1 |
| FA15-3 | “零息债券每期没有票面利息…”，以及“按面值购入，实际利率 0.0000 % 等于票面利率” | 演示 | `Number(couponCash) === 0`（`:45`），叠加 `atPar` | 不可能 | 可能（票面利息舍入到分后为 0，但票面利率不为 0） | 可能（入账金额 = 面值） | 不可能 | P1 |
| FA15-4 | 拒绝原因：“实际利率为负…” / “实际利率超过每期 100%…”；出站 “When `status` is `invalid`, explain from `reason`…” | 出站、演示 | `reason` 两值（`:57`；`debt-investment.ts:60–63`） | 不可能 | 不可能 | 可能（入账金额 = 未折现合计时利率为 0，不拒绝） | 不可能 | N（已区分） |
| FA15-5 | “交易费用 0 元…——交易费用计入投资成本” | 演示 | 句子固定（`:17`） | 不可能 | 可能（交易费用下限为 0，`contracts/debt-investment.ts:44`） | 不可能 | 不可能 | N（共享事实） |
| FA15-6 | “when `couponCash` is 0.00 there is no coupon entry” | 出站 | 固定条件句（`debt-investment.ts:69–70`） | 不可能 | 可能 | 不可能 | 不可能 | N（共享事实） |

**复现与判据**：

- **FA15-1**
  - 输入：`atPar`（`fa15-debt-investment-contrasts.ts:67`）。
  - 演示中：“入账金额等于面值，没有利息调整。按面值购入，实际利率 4.0000 % 等于票面利率，利息收入就是票面利息。”
  - 真。
- **FA15-2**
  - 输入：`atPar` 改 `price "99000.00"`、`transactionCosts "1000.00"`。
  - 演示中：“初始入账金额是价款 99000.00 元加交易费用 1000.00 元，为 100000.00 元…入账金额等于面值，没有利息调整。按面值购入，实际利率 4.0000 % 等于票面利率”。
  - 演示英：“Bought at par, the effective rate 4.0000 % equals the coupon rate.”
  - 假：价款 99000.00 低于面值 100000.00，并不是“按面值购入”。只是入账金额（含交易费用）恰好等于面值。
  - 反向情况：`price "100000.00"`、`transactionCosts "1000.00"` 时演示写“溢价购入，实际利率 3.7768 % 低于票面利率 4.00 %”，而实际是按面值买入，利息调整来自交易费用。
  - 正确说法：“价款低于面值，加上交易费用后入账金额恰好等于面值，故无利息调整、实际利率等于票面利率”（CAS 22 初始计量：交易费用计入初始确认金额）。
- **FA15-3**
  - 输入：`smallLong`（`:189`），即面值 0.01、票面利率 20.00 %、60 期。
  - 演示中：“按面值购入，实际利率 0.0000 % 等于票面利率…零息债券每期没有票面利息，利息收入全部计入摊余成本，所以没有收取利息的分录。”
  - 演示英：“Bought at par, the effective rate 0.0000 % equals the coupon rate. … With no coupon, income adds to amortised cost”。
  - 假：
    - 票面利率是 20.00 %，不是零息债券；
    - 实际利率 0.0000 % 不等于票面利率 20 %。
    - 实际原因是每期票面利息 0.002 元舍入到分为 0.00。
  - 真正的零息债券是 `zeroCoupon`（`:90`），那里的文本为真。
  - 出站侧（FA15-6）只说“没有收取利息的分录”，为真。
- **FA15-4**
  - 输入 `belowZero`（`fa15-debt-investment-limits.ts:23`），演示中：“初始入账金额 120000.01 元高于未折现的现金流合计 120000.00 元：收回的钱比付出的少，实际利率为负，本页不计算。”
  - 输入 `aboveLimit`（`:34`），演示中：“…实际利率超过每期 100%，本页不计算。”
  - 精确相等：输入 `zeroRate`（`fa15-debt-investment-contrasts.ts:124`，入账金额 120000.00 等于未折现合计）。正常计算，演示写“溢价购入，实际利率 0.0000 % 低于票面利率 4.00 %…合计利息收入 0.00 元”。
  - 各状态都为真。
- **FA15-5**
  - 输入：`atPar`。
  - 演示中：“初始入账金额是价款 100000.00 元加交易费用 0 元，为 100000.00 元——交易费用计入投资成本。”
  - 判据：
    - 有交易费用时，正确说法是“交易费用计入初始确认金额”。
    - 没有交易费用时，正确说法相同，入账金额就是价款。初始分录只有一笔，金额已经包含交易费用，处理方式不变（CAS 22 初始计量）。
- **FA15-6**
  - 输入：`zeroCoupon`、`smallLong`。出站固定句原文：“when `couponCash` is 0.00 there is no coupon entry”。
  - 判据：
    - 真零息时，正确说法是“没有收取票面利息的分录”。
    - 舍入为 0 时，正确说法相同（这时分录表里也没有收息分录）。
    - 两者含义相同。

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
- 页面判定位置：页面不调用该判定。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA16-1 | “出售价款等于摊余成本 X 元（如持有至到期按面值收回），累计其他综合收益为 0，总收益为 0，没有转出分录” / 转出句（负数时“方向相反”） | 演示 | `totalGain === 0`（`:39`）；`reversed`（`:43`） | 不可能 | 可能（持有至到期） | 可能（提前出售，价款恰好等于摊余成本） | 不可能 | N（已区分） |
| FA16-2 | “`ociReclassified` moved to investment income … a negative amount reverses the entry” | 出站 | 固定句（`fvoci-debt.ts:69–71`） | 不可能 | 可能 | 可能 | 不可能 | P2 |
| FA16-3 | “中途累计为负不影响总收益…” | 演示 | `dippedMidway`（`:22`），只在为真时追加一句 | 不可能 | 可能（中途从未为负） | 不可能 | 可能（处置期为第 1 期，没有中途） | N（已区分） |
| FA16-4 | “处置日先按价款 X 元重估，变动 0.00 元” / 出站 “revalued to the sale price” | 出站、演示 | 句子固定（`:30`；`fvoci-debt.ts:67–68`） | 不可能 | 可能（处置期变动为 0） | 不可能 | 不可能 | N（共享事实） |

**复现与判据**：

- **FA16-1**
  - 输入 `heldToMaturity`（`fa16-fvoci-debt-contrasts.ts:83`），演示中：“出售价款等于摊余成本 1250000.00 元（如持有至到期按面值收回），累计其他综合收益为 0，总收益为 0，没有转出分录。”
  - 输入 `atAmortisedCost`（`:110`），演示中：“出售价款等于摊余成本 1135548.91 元（如持有至到期按面值收回）…没有转出分录。”（括号是举例，不是断言。）
  - 输入 `zeroFairValue` 时为负数分支：“（累计为负，方向相反：借投资收益、贷其他综合收益）”。
  - 各状态都为真，与 `fvoci-debt-figures.ts:157–160` 一致（金额为 0 时省略转出分录）。
- **FA16-2**
  - 输入：`heldToMaturity` 或 `atAmortisedCost`，这时 `ociReclassified` 为 0.00，`entries` 没有 `ociReclassification`。
  - 出站实际是固定句原文：“From `disposal`, quote `carryingAmount` as the price, `ociReclassified` moved to investment income and `totalGain` as price minus `amortisedCost` … a negative amount reverses the entry.”
  - 判据：
    - 累计额不为 0 时，正确说法是“将累计其他综合收益转入投资收益”（CAS 22；CPA《会计》金融资产章）。
    - 累计额为 0 时，正确说法是“累计其他综合收益为 0，无转出分录”，即演示 `:41` 已采用的说法。
    - 处理方式不同（无分录），所以归 P2。
    - 它不归 P1，是因为句子带金额 0.00，算术上不算错。
- **FA16-3**
  - 输入 `soldAfterOne`（`:61`）和样例：都不追加该句，为真。
  - 输入 `negativeMidway`（`:43`）：追加“中途累计为负不影响总收益：总收益只取决于出售价款与摊余成本。”，为真。
- **FA16-4**
  - 输入：`atAmortisedCost`。
  - 演示中：“处置日先按价款 1135548.91 元重估，变动 0.00 元，累计 0.00 元。”
  - 判据：
    - 有变动时，正确说法是“出售前按价款重估”。
    - 变动为 0 时，正确说法是“按价款重估，公允价值已等于价款，变动为 0”。
    - 两者含义相同，重估这一计量步骤本身成立。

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
- 页面判定位置：页面不调用该判定。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA17-1 | “交易费用 0.00 元：交易性金融资产冲减投资收益” / “FVTPL expenses them in investment income”；出站 “transaction costs (`transactionCostExpense`) reduce investment income” | 出站、演示 | 句子固定（`:17`；`fair-value-investment.ts:62–64`） | 不可能 | 可能（交易费用下限为 0，`contracts/fair-value-investment.ts:61`） | 不可能 | 不可能 | P2 |
| FA17-2 | “买入当期即卖出，没有期末公允价值；没有交易费用，两列…处置差额也相同” / “…两列处置差额不同，因为成本不同” | 演示 | `fairValueRows === 0` 以及差额是否相等（`:24`、`:28`） | 不可能 | 不可能 | 可能（交易费用为 0） | 可能（没有期末公允价值） | N（已区分） |
| FA17-3 | “公允价值下跌…减少” / “变动…计入” | 演示 | `fell`，按负号判断（`:32`） | 不可能 | 不可能 | 可能（累计变动恰好为 0） | 不可能 | N（共享事实） |
| FA17-4 | “现金股利 0.00 元两列都计入投资收益…FVOCI 权益损益合计 0.00 元，只有股利” / “Dividends of 0.00 are investment income in both columns … dividends only”；出站 “Dividends are investment income in both columns” | 出站、演示 | 句子固定（`:41`；`fair-value-investment.ts:67–68`） | 不可能 | 可能（股利下限为 0，`contracts/fair-value-investment.ts:19–20`） | 不可能 | 不可能 | P2 |
| FA17-5 | “出售价款等于账面价值，处置差额为 0.00 元…全部来自其他综合收益转入” | 演示 | `isZero(difference)`（`:50`） | 不可能 | 不可能 | 可能 | 不可能 | N（已区分） |
| FA17-6 | “出售价款为 0.00 元，两列处置分录都没有银行存款行” | 演示 | `isZero(price)`（`:61`） | 不可能 | 可能（价款下限为 0，`contracts/fair-value-investment.ts:21–22`） | 不可能 | 不可能 | N（已区分） |

**复现与判据**：

- **FA17-1**
  - 输入：`noCostsNoDividends`（`fa17-fair-value-investment-contrasts.ts:134`）。
  - 演示中：“交易费用 0.00 元：交易性金融资产冲减投资收益，FVOCI 权益计入成本，初始金额 500000.00 元。”
  - 演示英：“Transaction costs of 0.00: FVTPL expenses them in investment income”。
  - 按金额算不假，但费用行金额为 0（`fair-value-investment-figures.ts:94`）。
  - 判据：
    - 有交易费用时，正确说法是“FVTPL 的交易费用借记投资收益”（CAS 22 初始计量；CPA《会计》金融资产章）。
    - 没有交易费用时，正确说法是“本例无交易费用，FVTPL 不确认费用，两列初始金额相同”。对照组 `noCostsNoDividends` 的注释正是“both columns' changes are equal”。
    - 两者处理不同，所以归 P2。
- **FA17-2**
  - 不适用：输入 `soldAtOnce`（`:88`）。演示中：“买入当期即卖出，没有期末公允价值；两列处置差额不同，因为成本不同：交易性金融资产 10000.00 元按买价算，FVOCI 权益 8000.00 元按含交易费用的成本算。”
  - 精确相等：`soldAtOnce` 改 `transactionCosts "0.00"`。演示中：“买入当期即卖出，没有期末公允价值；没有交易费用，两列成本相同，处置差额也相同：10000.00 元”。
  - 各状态都为真。
- **FA17-3**
  - 输入：样例改 `fairValues ["510000.00","500000.00"]`。
  - 演示中：“公允价值变动：交易性金融资产累计 0.00 元计入当期损益，FVOCI 权益累计 -2000.00 元计入其他综合收益。”
  - 判据：
    - 有变动时，正确说法是“FVTPL 的公允价值变动计入当期损益”。
    - 累计为 0 时，正确说法相同，累计额为 0：各期变动仍然逐期入账，只是合计为 0。
    - “变动”一词对 0 成立，没有误称“上涨”。
- **FA17-4**
  - 输入：`noCostsNoDividends`。
  - 演示中：“现金股利 0.00 元两列都计入投资收益。…FVOCI 权益损益合计 0.00 元，只有股利”。
  - 演示英：“Dividends of 0.00 are investment income in both columns. … FVOCI equity's profit or loss is 0.00, dividends only”。
  - 判据：
    - 有股利时，正确说法是“两列股利都计入投资收益”（CAS 22 股利收入确认）。
    - 没有股利时，正确说法是“本例无现金股利，无股利分录，FVOCI 权益本期没有损益”。
    - 处理方式不同（无分录），所以归 P2。
    - “只有股利”作为损益构成的说明，在 0 时仍成立。
- **FA17-5**
  - 输入：`atCarryingAmount`（`:192`）。
  - 演示中：“出售价款等于账面价值，处置差额为 0.00 元，计入留存收益合计 13000.00 元全部来自其他综合收益转入 13000.00 元，不进损益。”
  - 真。同一输入下 FVTPL 句“处置收益 0.00 元计入投资收益”只是引用金额。
- **FA17-6**
  - 输入：样例改 `disposalPrice "0.00"`。
  - 演示中：“出售价款为 0.00 元，两列处置分录都没有银行存款行。”
  - 真，处置分录按非零行列示。

出站中 “Walk through `excerpt` of `fairValueRows` periods” 在 0 行时没有断言任何关系。除上表外，FA-17 没有其他有条件论断。

---

#### FA-18 预期信用损失（三阶段）· `expectedCreditLoss`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/expected-credit-loss.ts:60–74`；claims 钩子：无（scope 条目只有 `refusal: () => undefined`，`:82`）
- 判定：无 `xxxClaims()`；分支取自结果字段：`status`/`reason`（`rate_below_zero` | `rate_above_limit`，`packages/core/src/contracts/effective-interest.ts:67`，`:78` 严格大于未折现合计才拒绝）、行字段 `interestBasis`（grossAmount/amortisedCost）、`impairment` 符号、`allowanceUnwinding` 是否为 0
- 演示：`packages/infra/src/demo-ai-expected-credit-loss.ts`（拒绝 `:18–25`，计息基础 `:38`，准备句 `:51–58`，摊余成本段 `:61–68`，合计与提醒 `:71–82`）
- 页面判定位置：页面不调用判定函数（该范围没有判定函数）

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA18-1 | 无实际利率时“explain from `reason`”；演示“实际利率为负 / 超出上限，本页不计算减值” | 出站 `:62–63`、演示 `:18–25` | `reason` 枚举 `rate_below_zero`/`rate_above_limit`（`effective-interest.ts:67,78`） | 不可能（必填字段，无可选输入） | 不可能（拒绝只看价款与现金流） | 可能（价款 = 未折现合计，利率恰为 0） | 不可能 | N（已区分） |
| FA18-2 | “after stage 3 interest is earned on the amortised cost…”；演示“第 1 期末判定为阶段 3，第 2 期才按摊余成本…计息” | 出站 `:65–67`、演示 `:38` | 行字段 `interestBasis` 枚举 grossAmount/amortisedCost | 不可能 | 可能（从未进入阶段 3） | 可能（利率 0 时利息 0） | 不可能 | N（已区分） |
| FA18-3 | 演示“所以本期只计提 0.00 元” / “this period charges only 0.00”；出站“a negative `impairment` is a reversal” | 演示 `:51–58`、出站 `:67–70` | `reversal = negative(impairment)`（`:53`），0 落入“计提” | 不可能 | 可能（本期无减值计提） | 可能（未确认利息恰等于预期损失增加额） | 不可能 | P2 |
| FA18-4 | 演示“预期信用损失不变也有转回 X 元” | 演示 `:55,57–58` | `kept = expectedLoss === opening`（字符串比较） | 不可能 | 可能（利率 0，无未确认利息，整句不出） | 可能（E 不变） | 不可能 | P2 |
| FA18-5 | 演示“合计为负，是因为假设票面利息照常收到…应重新评估预期信用损失” | 演示 `:71–82` | `reassess = summarised && negative(loss)`（`:79`） | 不可能 | 可能（合计 0） | 可能（合计恰为 0） | 不可能 | N（共享事实） |

无其他有条件论断（其余固定指令只规定怎样解释）。

**复现与判据**：
- FA18-1 · 输入 `rateExactlyZero`（`price` 1540000.00，`transactionCosts` 5000.00 = 票面 × 5 期 + 面值）· 演示中：“…利息收入 0.00 元，信用减值损失 0.00 元，期末损失准备 0.00 元。” · 对照 `rateBelowZero`（价款 1540000.01）演示中：“初始入账金额高于未折现的现金流合计，实际利率为负，本页不计算减值。” / 英：“…so the effective rate would be negative and no impairment is calculated.” · `noRate` 中：“…实际利率超出上限，本页不计算减值。” · 均真：利率恰为 0 是有效利率，不拒绝。
- FA18-2 · 输入 `twoStageThree`（`fa18-expected-credit-loss-contrasts.ts:137`）· 演示中：“第 1 期末判定为阶段 3，第 2 期才按摊余成本 740953.19 元计息，利息收入 74060.63 元。” · 利率 0（`rateZero twoStageThree`）演示中：“第 2 期才按摊余成本 1186000.00 元计息，利息收入 0.00 元。” · 从未进入阶段 3（`stageOneOnly`）不出此句 · 均真（IFRS 9 5.4.1(b) / CAS 22 第 39 条：已发生信用减值后按摊余成本 × 实际利率确认利息）。
- FA18-3 · 输入 `impairmentExactlyZero`（twoStageThree 第 2 期 E 改为 329985.95）· 演示中：“少确认的 29985.95 元计入损失准备，所以本期只计提 0.00 元，准备 300000.00 + 29985.95 + 0.00 = 329985.95 元。” · 演示英：“…so this period charges only 0.00: 300000.00 + 29985.95 + 0.00 = 329985.95.” · 不假（金额 0），但“只计提 0.00 元”把“不需计提”说成一笔计提 · 判据：计提状态的正确讲法是“未确认利息不足以达到预期损失，差额计提减值”；精确相等状态的正确讲法是“未确认利息 29985.95 元恰好使准备达到预期信用损失，本期无需计提或转回减值”（IFRS 9 5.5.8：减值利得或损失是把准备调整到应有金额所需的金额，调整额为 0 即不确认）——原因与处理不同 → P2。
- FA18-4 · 输入 `twoStageThree` 演示中：“预期信用损失不变也有转回 29985.95 元，它抵消计入准备的差额。”（真）· 同一经济状态改写为 `"300000"`（`twoStageThree spelled 300000`，schema 接受）演示中：“…所以本期只转回 29985.95 元，准备 300000 + 29985.95 − 29985.95 = 300000.00 元。”——`kept` 用字符串比较，E 不变的说明句消失 · 利率 0（`rateZero twoStageThree`）无未确认利息，`:66` `isZero` 跳过整段准备句，真 · 判据：精确相等（E 不变）的正确讲法应始终说明“E 未变仍有转回，是为抵消计入准备的未确认利息”（contrast `twoStageThree` 期望值即此情形）；按书写形式丢失该说明 → P2。
- FA18-5 · 输入 `summarisedNegative`（15 期，阶段 3 后末期 E 降为 0）· 演示中：“合计：利息收入 781289.24 元，信用减值损失 -269192.49 元，期末损失准备 0.00 元。合计为负，是因为假设票面利息照常收到…实际收到利息时，应重新评估预期信用损失。” · 真；合计为 0 或为正时不出此句 · 判据：负数合计 = 已发生信用减值后未确认利息计入准备又部分转回（contrast `backToStageTwo` 的转回机理）；合计为 0 时没有可解释的负数，无需提醒——与现有措辞含义一致 → N（共享事实）。

---

#### FA-19 可转换公司债券 · `bondPayable`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/bond-payable.ts:63–81`；claims 钩子：有（`:125`，由 `allowedClaims` `:101` 拼接 `issueSide :83–87`、`conversionSide :88–93`、`refusedEquity :94–98`）
- 判定：`bondPayableClaims`（`packages/core/src/contracts/bond-payable.ts:153–165`，取值 `equity` zero/negative/positive，`interestAdjustment` / `interestAdjustmentAtConversion` 各为 debit/credit/none）
- 演示：`packages/infra/src/demo-ai-bond-payable.ts`（发行方向 `:41`/`:48`，利息句 `:63–67`，转股方向 `:81`）
- 页面判定位置：`packages/web/src/financial-instruments/bond-payable-result.tsx:98`（equity）、`:124`（全部 claims），共用同一判定
- 任务书步骤 4：修订 `294e22e` 已含 FA-19-FIX #899 → 演示“已摊完”标“已修”，合并 SHA `294e22e`；A7 回放 `git grep` 命中 1 处，仅 `packages/core/src/textbook/fa19-bond-payable-contrasts.ts:38` 注释。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA19-1 | 原“fully amortised”→ 现“At conversion no interest adjustment remains.” | 出站 `:88–93`（none `:92`） | `interestAdjustmentAtConversion` none | 不可能 | 可能（发行时就没有） | 可能（转股时恰好摊完） | 不可能 | F（#897 `c9970e3`） |
| FA19-2 | 原“已摊完 / fully amortised”→ 现“转股时无剩余利息调整 / no interest adjustment remains at conversion” | 演示 `:81` | 同上 none | 不可能 | 可能 | 可能 | 不可能 | F（FA-19-FIX #899，已修，`294e22e`） |
| FA19-3 | 出站“the difference amortises `interestAdjustment`”；演示“差额 0.00 元摊销利息调整 / the 0.00 difference amortises the adjustment” | 出站 `:71–72`、演示 `:66–67` | 固定句，不看 `interestAdjustment` none；演示只在费用与票面都为 0 时换句（`:63–64`） | 不可能 | **可能（票面利率 = 市场利率，利息调整从未产生）** | 可能（费用 = 票面，差额 0） | 可能（无利息调整可摊） | **P1** |
| FA19-4 | 发行时方向：debit / credit:“liability is above the face” / none:“no initial interest adjustment” | 出站 `:83–87`、演示 `:41,48` | `interestAdjustment` debit/credit/none | 不可能 | 可能 | 可能（负债 = 面值） | 不可能 | N（已区分） |
| FA19-5 | 权益成分 zero：“like an ordinary bond” / negative：“the split fails” | 出站 `:94–98`、演示、页面 `:98` | `equity` zero/negative/positive | 不可能 | 可能（无权益成分） | 可能（价款 = 负债成分） | 不可能 | N（已区分） |
| FA19-6 | “the rest is `capitalReserve`”；演示“其余 0.00 元计入资本公积—股本溢价” | 出站 `:76–77`、演示 | 固定句（股本 ≤ 账面 + 权益，否则拒绝） | 不可能 | 可能 | 可能（股本恰等于两者之和） | 不可能 | N（共享事实） |
| FA19-7 | 演示“第 1 期利息费用与票面利息都为 0，所以没有利息分录” | 演示 `:63–64` | 费用与票面均为 0 | 不可能 | 可能 | 可能 | 不可能 | N（共享事实） |

**复现与判据**：
- FA19-1 · 输入 `atMaturity`（`fa19-bond-payable-contrasts.ts:39`）· 出站实际：“Claims allowed for this result: The initial `interestAdjustment` is a debit. At conversion no interest adjustment remains.” · `couponAtMarket`（从未产生）出站实际：“There is no initial interest adjustment: the liability equals the face. At conversion no interest adjustment remains.” · 两状态均真，修复确认 → F。
- FA19-2 · 输入 `atMaturity` · 演示中：“第 5 期末转股，摊余成本 100000.00 元：结转面值，转股时无剩余利息调整，…” · 演示英：“…the face is derecognised, no interest adjustment remains at conversion, …” · `couponAtMarket` 同句，均真；A7 回放仅剩 `fa19-bond-payable-contrasts.ts:38` 注释“// 1. Converts at the end of period 5: the discount is fully amortised, no adjustment left.”（非 ✦ 文本）→ F（已修）。
- FA19-3 · 输入 `couponAtMarket`（`fa19-bond-payable-contrasts.ts:60`：票面 5.00% = 市场 5.00%，价款 105000.00）· 出站实际：固定句“…interest expense is the exact opening amortised cost times the market rate, not the coupon, and the difference amortises `interestAdjustment`…”与钩子“There is no initial interest adjustment: the liability equals the face.”同时发出 · 演示中：“负债成分等于面值，没有利息调整。利息费用按期初摊余成本 × 市场利率，不是票面利率：第 1 期利息费用 5000.00 元，票面利息 5000.00 元，差额 0.00 元摊销利息调整。” · 演示英：“No interest adjustment. Expense = … period 1 expense 5000.00, coupon 5000.00; the 0.00 difference amortises the adjustment.” · 假：同一段先说没有利息调整，又说差额在摊销利息调整——摊销不存在的东西；出站固定句同样无条件要求说差额摊销 `interestAdjustment` · 另一输入 `reserveExactlyZero`（同上，股本 105000.00）文字相同；`smallest`（费用与票面都为 0）走 `:63–64` 换句，不触发。
- FA19-4 · `sample` 出站：“The initial `interestAdjustment` is a debit.”，演示：“初始利息调整 12988.43 元在借方。” · `premium` 出站：“…is a credit: the liability is above the face.”，演示：“负债成分高于面值，初始利息调整 4329.48 元在贷方。” · `couponAtMarket` 演示：“负债成分等于面值，没有利息调整。” · 均真（CPA《会计》应付债券：负债成分低于/高于面值分别形成借方/贷方利息调整）。
- FA19-5 · `refusal noEquity` 出站：“There is no equity component: say it is like an ordinary bond without the conversion right.”，演示中：“负债成分 87011.57 元等于发行价款 87011.57 元，没有权益成分：这相当于不附转换权的普通债券，与 FA-15 互为镜像。” · `refusal splitFails` 演示中：“发行价款 999999999.99 元低于负债成分 12957493783.25 元，拆分不成立。” · 均真（IAS 32.31–32 / CAS 37：权益成分 = 价款 − 负债成分）。
- FA19-6 · 输入 `reserveExactlyZero` · 演示中：“贷记股本 105000.00 元，其余 0.00 元计入资本公积—股本溢价。” · 判据：股本恰等于账面价值与权益成分之和时，正确讲法是“全部转为股本，无股本溢价”，与“其余 0.00 元计入资本公积”含义相同，后续无不同处理 → N（共享事实）。
- FA19-7 · 输入 `smallest`（`fa19-bond-payable-contrasts.ts` 边界例）· 演示中：“负债成分等于面值，没有利息调整。第 1 期利息费用与票面利息都为 0，所以没有利息分录。” · 真；判据：零息且舍入后利息为 0，正确讲法即“无利息可确认”→ N（共享事实）。

---

#### FA-20 固定资产折旧 · `fixedAssetDepreciation`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/fixed-asset-depreciation.ts:63–86`；claims 钩子：无
- 判定：无 `xxxClaims()`；分支取自 `switchYear`/`cappedYear`（`packages/core/src/contracts/fixed-asset-depreciation-calc.ts:81–103`，`switchYear = max(n − 1, 1)` `:89`，`cappedYear` `:96`）、`equalYears`（`fixed-asset-depreciation-figures.ts:100`）、`entry` 是否为 null、工作量是否用尽
- 演示：`packages/infra/src/demo-ai-fixed-asset-depreciation.ts`（工作量 `:19–32`，上限 `:48–54`，双倍余额 `:56–57`，等额 `:60–68`，无分录 `:88–93`）
- 页面判定位置：页面不调用判定函数；`packages/web/src/fixed-assets/fixed-asset-depreciation-result.tsx:29–34` 只显示 `switchYear`，`fixed-asset-depreciation-tables.tsx:67–69` 只按 `cappedYear`/`switchYear` 标行

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA20-1 | “前几年按期初账面净值 × 2 / 年限计提，不扣净残值 / early years charge the opening carrying amount × 2 / life” | 出站 `:69–72`、演示 `:56–57` | 固定句；`switchYear = max(n−1,1)` | 不可能 | 不可能 | 不可能 | **可能（n ≤ 2 时 switchYear = 1，不存在加倍计提年份）** | **P1** |
| FA20-2 | “1 年中每年折旧相等 / All 1 years are equal” | 出站 `:74`、演示 `:65–68` | `equalYears` 布尔 | 不可能 | 不可能 | 可能（各年相等） | 可能（只有 1 年，无可比年份） | P2 |
| FA20-3 | 取到上限后仍说“从第 4 年起，剩余至多两年平均摊销期初账面净值减净残值” | 出站 `:71–73`、演示 `:56–57` | 固定句，不看 `cappedYear` | 不可能 | 可能（取上限后无余额可摊） | 可能（账面 = 残值，差为 0） | 不可能 | P2 |
| FA20-4 | “第 3 年取到上限（账面净值降到净残值），之后折旧为 0” | 出站 `:70–71`、演示 `:48–54` | `cappedYear` null/年份 | 不可能 | 可能（不取上限 → null，不说） | 可能 | 不可能 | N（已区分） |
| FA20-5 | “第 1 年折旧为 0，所以没有首年分录 / 本期折旧为 0，所以本期不做分录” | 出站 `:76,83`、演示 `:88–93` | `entry` null | 不可能 | 可能 | 可能 | 不可能 | N（已区分） |
| FA20-6 | “预计总工作量已用尽，累计折旧等于应计折旧额” | 出站 `:81–82`、演示 `:19–32` | prior + period = total（整数比较） | 不可能 | 可能（本期 0 工作量） | 可能（恰好用尽） | 不可能 | N（共享事实） |

**复现与判据**：
- FA20-1 · 输入 `oneYear`（`fa20-fixed-asset-depreciation-contrasts.ts:32`：原值 5000.00，残值 500.00，1 年）· 演示中：“选中双倍余额递减法：前几年按期初账面净值 × 2 / 年限计提，不扣净残值。从第 1 年起，剩余至多两年平均摊销期初账面净值减净残值。” · 演示英：“Double declining is selected: early years charge the opening carrying amount × 2 / life without deducting the residual value. From year 1 the remaining at most two years share …” · 出站固定句：“Double declining charges the opening carrying amount times 2 / n without deducting the residual value…” · 另一输入 `twoYears`（`:44`）文字相同 · 假：switchYear = 1，没有任何一年按 × 2 / n 计提（实际第 1 年 4500.00 = 原值减残值后平均，而 × 2 / 1 将得 10000.00），“前几年”不存在；出站同样无条件断言“charges … times 2 / n”，会诱导模型把第 1 年说成 × 2 / n。
- FA20-2 · 输入 `oneYear`（以及 `oneYear straightLine`）· 演示中：“1 年中每年折旧相等，均为 4500.00 元。” · 演示英：“All 1 years are equal at 4500.00.” · 判据：多年且各年相等时“每年折旧相等”是直线法特征（CAS 4 第 17 条）；只有 1 年时正确讲法是“使用寿命 1 年，应计折旧额全部在第 1 年计提”，不存在年间比较——讲法不同 → P2。`twoYears` 的“2 年中每年折旧相等”为真。
- FA20-3 · 输入 `capped`（`:56`，残值 30000.00）· 演示中：“第 3 年取到上限（账面净值降到净残值），之后折旧为 0。从第 4 年起，剩余至多两年平均摊销期初账面净值减净残值。第 5 年（末年）折旧 0.00 元。” · 演示英：“Year 3 reaches the cap …, and later years are 0. From year 4 the remaining at most two years share the opening amount less the residual value evenly.” · 不假（平分 0），但讲成仍有余额待摊 · 判据：未取上限时末两年平分剩余可折旧额（CPA《会计》固定资产：双倍余额递减法最后两年改直线法）；已取上限时正确讲法是“账面净值已等于净残值，最后两年没有余额可摊、折旧为 0”——处理不同 → P2。
- FA20-4 · `capped` 演示见上（真）；`sample` 不取上限，演示无该句 · `cappedYear` 区分 null/年份，各状态文字真 → N（已区分）。
- FA20-5 · 输入 `cent`（`:80`）演示中：“第 1 年折旧为 0，所以没有首年分录。” / 英：“Year 1 depreciation is 0, so there is no first-year entry.” · 输入 `units period 0, not used up` 演示中：“本期折旧为 0，所以本期不做分录。” · 均真 → N（已区分）。
- FA20-6 · 输入 `units usedUp, period 0`（prior 1000 = total）演示中：“…本期折旧 0.00 元是两者之差；…剩余可折旧额 0.00 元。预计总工作量已用尽，累计折旧等于应计折旧额。本期折旧为 0，所以本期不做分录。” · 真 · 对照 `units period 0, not used up` 不出“已用尽” · 判据：本期 0 工作量而上期已用尽，正确讲法即“已用尽、本期不再计提”，与现有两句含义一致 → N（共享事实）。

---

#### FA-21 收入确认（五步法）· `revenueRecognition`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/revenue-recognition.ts:67–84`；claims 钩子：有（`:105–107`，`pricingClaims :86–92`，指令 `:95`）
- 判定：`revenueRecognitionClaims`（`packages/core/src/contracts/revenue-recognition.ts:136–141`，`pricing` discount/premium/none）；`gapSide`（`packages/core/src/contracts/revenue-recognition-calc.ts:43–45`，receivedExceeds/recognisedExceeds/equal）
- 演示：`packages/infra/src/demo-ai-revenue-recognition.ts`（定价 `:31–35`，全部确认 `:40–44`，差额 `:58–67`）
- 页面判定位置：`packages/web/src/revenue/revenue-recognition-result.tsx:27`（`revenueRecognitionClaims`），`:160`（`gapSide`），共用同一判定

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA21-1 | discount:“这一折扣按单独售价比例分摊” / premium / none:“mention neither a discount nor an excess” | 出站 `:73–74,86–92`、演示 `:31–35`、页面 `:27` | `pricing` discount/premium/none | 不可能 | 可能（无折扣） | 可能（价格 = 单独售价合计） | 不可能 | N（已区分） |
| FA21-2 | equal:“已收对价与已确认收入相等”（不说无合同余额） | 出站 `:79–82`、演示 `:65–66`、页面 `:160` | `gapSide` equal | 不可能 | 可能（未收也未确认） | 可能 | 不可能 | N（已区分） |
| FA21-3 | “分摊额已全部确认 / all of its allocation” | 出站 `:74`、演示 `:42–44` | `recognised > 0 && recognised === allocated` | 不可能 | 可能（分摊额 0） | 可能 | 不可能 | N（共享事实） |

**复现与判据**：
- FA21-1 · `noDiscount`（`fa21-revenue-recognition-contrasts.ts:27`）出站：“The price equals the stand-alone total: mention neither a discount nor an excess.”，演示无折扣句 · `tiedRemainders`（`:47`）演示中：“单独售价合计高出 50.00 元，这一折扣按单独售价比例分摊到各项。” · `premium`（`:86`）演示中：“交易价格高于单独售价合计 10000.00 元，同样按单独售价比例分摊。” · 均真（CAS 14 第 20、21 条 / IFRS 15.81）。
- FA21-2 · `dueUnpaid`（`:151`，已收 0、已确认 0）演示中：“累计确认收入 0.00 元，已收对价 0.00 元，差额 0.00 元。已收对价与已确认收入相等。” · `allDone`（`:106`）同句 · 出站禁止说“no contract balance”· 均真 → N（已区分）。
- FA21-3 · `halfIsAll`（`:131`）演示中：“第 1 项在某一时段内履约，进度 50.00%，确认 0.01 元，分摊额已全部确认。第 2 项在某一时点履约，尚未履约，确认 0.00 元。”（第 2 项分摊额 0.00，不出“已全部确认”）· 真 · 判据：分摊额为 0 时正确讲法是“该项未分到交易价格，无收入可确认”，现文“确认 0.00 元”含义相同，无后续不同处理 → N（共享事实）。

---

#### FA-22 研发支出与无形资产 · `intangibleAsset`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/intangible-asset.ts:66–85`；claims 钩子：有（`:109–111`，`impairmentClaim :87–92`，形成与否 `:98–99`）
- 判定：`intangibleAssetClaims`（`packages/core/src/contracts/intangible-asset.ts:148–156`，`assetRecognised` `:153`、`tested` `:154`、`impaired` `:155`）；有测试而无资产被拒绝（`impairment_without_asset`，`:77–78`）
- 演示：`packages/infra/src/demo-ai-intangible-asset.ts`（未形成 `:16`，全额减值 `:30`，重新摊销 `:35`，不减值 `:39–49`）
- 页面判定位置：`packages/web/src/intangible/intangible-assets-result.tsx:137`，共用同一判定

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA22-1 | 原“not impaired”（未勾测试）→ 现“No impairment test is made: make no claim about impairment.” | 出站 `:88` | `tested` false | 可能 | 不可能 | 不可能 | 不可能（无资产时不可有测试，`:77–78`） | F（#897 `c9970e3`） |
| FA22-2 | “The impairment test finds no impairment.”；演示“等于账面价值…不减值 / 高于账面价值…不调整” | 出站 `:81–83,91`、演示 `:39–49`、页面 `:137` | `impaired` 布尔（相等与高于合并） | 不可能（未测试走 FA22-1） | 可能（全部摊完后测试） | 可能（可收回 = 账面） | 不可能 | N（共享事实） |
| FA22-3 | “An intangible asset of `capitalised` is formed.” / “没有形成无形资产。” | 出站 `:98–99`、演示 `:16`、页面 `:137` | `assetRecognised` 布尔 | 不可能 | 可能（资本化 0） | 不可能 | 不可能（有测试无资产被拒） | N（已区分） |
| FA22-4 | “剩余年份不再摊销 / Later years are not amortised.” | 出站 `:80–81`、演示 `:30` | loss > 0 且 recoverable = 0 | 不可能 | 不可能 | 可能（可收回恰为 0） | 不可能 | N（共享事实） |
| FA22-5 | “研究阶段支出 0.00 元与开发阶段不符合条件的支出 0.00 元全部计入当期损益” | 演示（固定句） | 无分支 | 不可能 | 可能（无费用化支出） | 不可能 | 不可能 | N（共享事实） |

**复现与判据**：
- FA22-1 · 输入 `januaryStart`（`fa22-intangible-asset-contrasts.ts:65`）· 出站实际：“Claims allowed for this result: An intangible asset of `capitalised` is formed. No impairment test is made: make no claim about impairment.” · 演示中无减值句 · 真，修复确认 → F。
- FA22-2 · `recoverableEqual`（`:106`）出站：“The impairment test finds no impairment.”，演示中：“第 3 年年末可收回金额 870000.00 元等于账面价值 870000.00 元，不减值。” · `recoverableAbove`（`:101`）演示中：“…900000.00 元高于账面价值 870000.00 元，不调整。” · 最小例 `lastYearZeroCarrying`（第 10 年末账面 0，可收回 0）出站同上，演示中：“第 10 年年末可收回金额 0.00 元等于账面价值 0.00 元，不减值。” · 判据：相等时“可收回金额不低于账面价值，不计提减值”（CAS 8 第 15 条 / IAS 36.59）；高于时同样不减值，且不得调增（CAS 6 / IAS 38.75 不允许按成本模式调高）——演示已分别措辞，钩子“finds no impairment”对两者均真 → N（共享事实）。
- FA22-3 · `nothingCapitalised`（`:87`）出站：“No intangible asset is formed. No impairment test is made: make no claim about impairment.”，演示中：“没有形成无形资产。” · 真 → N（已区分）。
- FA22-4 · `fullWriteOff`（`:111`）演示中：“第 3 年年末发生减值 870000.00 元，账面价值由 870000.00 元减至 0.00 元。剩余年份不再摊销。” · 真；判据：账面减至 0 后无可摊销金额（CAS 6 第 17 条），与现文一致 → N（共享事实）。
- FA22-5 · `rounding`（`:155`）演示中：“研究阶段支出 0.00 元与开发阶段不符合条件的支出 0.00 元全部计入当期损益，合计 0.00 元。” · 真；判据：没有费用化支出时正确讲法“本期无研发费用计入损益”，与“合计 0.00 元”含义相同 → N（共享事实）。

---

#### FA-23 每股收益 · `earningsPerShare`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/earnings-per-share.ts:71–82`；claims 钩子：有（`:124–126`，句子 `:85–111`：进入 `:91`、价外 `:95`、稀释 `:98`、反稀释 `:100–101`、低于基本 `:105`、无稀释 `:106`、亏损 `:107–109`）
- 判定：`earningsPerShareClaims`（`packages/core/src/contracts/earnings-per-share.ts:246–268`；`antidilutive` = ranked && !included `:262`，`dilutedBelowBasic` `:263`，`noneDilutive` `:264`）；`included` 仅当严格下降（`earnings-per-share-calc.ts:105`），`ranked` = 均价 > 行权价（`:75`）
- 演示：`packages/infra/src/demo-ai-earnings-per-share.ts`（进入 `:24`，价外 `:29`，反稀释 `:47`，亏损 `:59`，无稀释 `:66`，低于基本 `:71`）
- 页面判定位置：`packages/web/src/earnings/earnings-per-share-result.tsx:98`（`noneDilutive`/`lossAntidilutive`），共用同一判定；页面在 `:97` 先单独判断“没有期权或可转换债券”

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA23-1 | “C1 is antidilutive (EPS does not fall when it is added)”；演示“有反稀释性，剔除” | 出站 `:100–101`、演示 `:47` | `antidilutive` = ranked && !included（不分“上升”与“不变”） | 不可能 | 不可能 | **可能（加入后 EPS 恰等于原值）** | 不可能 | **P1** |
| FA23-2 | “No item is dilutive, so diluted EPS equals basic EPS” | 出站 `:106`、演示 `:66` | `noneDilutive` = included 为空 | 不可能 | 不可能 | 可能（见 FA23-1） | 可能（无任何潜在普通股） | P2 |
| FA23-3 | 进入：“average price is above its exercise price…enters the trials” / 价外：“not above…left out” | 出站 `:91,95`、演示 `:24,29` | `ranked` 布尔（严格大于） | 不可能 | 不可能 | 可能（均价 = 行权价） | 不可能 | N（已区分） |
| FA23-4 | “With a loss, potential ordinary shares reduce the loss per share, so they are antidilutive.” | 出站 `:107–109`、演示 `:59`、页面 `:98–99` | `lossAntidilutive` = loss && 有试加项 | 不可能 | 可能（亏损且无潜在股） | 不可能 | 可能（无潜在股） | N（已区分） |
| FA23-5 | “Diluted EPS X is below basic EPS Y” | 出站 `:105`、演示 `:71` | `dilutedBelowBasic` = 有纳入项（每项严格下降） | 不可能 | 不可能（无纳入项不说） | 不可能（精确层严格下降） | 不可能（无潜在股不说） | N（不可能） |

**复现与判据**：
- FA23-1 · 输入 `equalIsNotDecrease`（`fa23-earnings-per-share-contrasts.ts:118`：C1 加 100000 元、100000 股，1.1M ÷ 1.1M = 1.00 精确相等）· 出站实际：“Basic EPS is 1.00 on 1000000.00 weighted average shares. C1 is antidilutive (EPS does not fall when it is added) and is excluded. No item is dilutive, so diluted EPS equals basic EPS.” · 演示中：“加入 C1 后每股收益不下降，有反稀释性，剔除。” · 演示英：“C1 is antidilutive (EPS does not fall when added) and excluded.” · 另一最小输入 `zeroEarningsOption`（利润 0，期权 O1）出站：“O1 is antidilutive (EPS does not fall when it is added) and is excluded.”，演示中：“加入 O1 后每股收益不下降，有反稀释性，剔除。”（EPS 0.00 → 0.00）· 假：IAS 33.5 定义反稀释为“每股收益增加或每股亏损减少”，CAS 34 应用指南同义；加入后 EPS 不变既非稀释也非反稀释，应说“不改变每股收益，不纳入（无稀释性）”。合约注释（contrast `:117`）只说“not a decrease”，并不支持“antidilutive”。（页面表格结论列 `earnings-per-share-labels.ts:67`“反稀释，剔除”按 `included` 取，不经判定函数，属 AUDIT-01 范围，仅记录。）
- FA23-2 · 输入 `noPotentialShares`（`:113` 附近，期权与债券均空）· 出站实际：“Basic EPS is 1.00 on 11500000.00 weighted average shares. No item is dilutive, so diluted EPS equals basic EPS.” · 演示中：“没有稀释性项目，稀释每股收益等于基本每股收益 1.00 元。” · 另一输入 `lossNoPotentialShares` 同句 · 不假，但对象不存在 · 判据：有潜在普通股而均无稀释性时，正确讲法“逐项试加均未使 EPS 下降，故稀释 = 基本”；没有任何潜在普通股时正确讲法“企业不存在稀释性潜在普通股，只列报基本每股收益/稀释等于基本”（CAS 34 第 11 条、IAS 33.31）——原因不同；页面已在 `earnings-per-share-result.tsx:97` 单列“没有期权或可转换债券。”，✦ 两端未区分 → P2。
- FA23-3 · `optionAtPrice`（均价 8.00 = 行权价 8.00）出站：“O1's average price is not above its exercise price; it is left out of the calculation.”，演示中：“O1 的平均市价不高于行权价，不参与计算。” · `sample` 进入句真 · 判据 IAS 33.47：期权仅在平均市价高于行权价时有稀释性；相等时增量股数为 0 → 文字真，`ranked` 区分 → N（已区分）。
- FA23-4 · `loss` 出站：“…No item is dilutive, so diluted EPS equals basic EPS. With a loss, potential ordinary shares reduce the loss per share, so they are antidilutive.” · `lossNoPotentialShares` 不出亏损句（无试加项）· 均真（IAS 33.43）→ N（已区分）。
- FA23-5 · 精确层：纳入项都使 EPS 严格下降（`earnings-per-share-calc.ts:105`），故 diluted < basic 恒真，四状态均不可能 → N（不可能）。**观察（四状态之外，不计入分类）**：显示精度下两者相同时文字读来自相矛盾——`dilutedEqualsBasicShown`（利润 1004000.00，期权 4000 份）出站：“Including O1 lowers EPS to 1.00; O1 is dilutive. Diluted EPS 1.00 is below basic EPS 1.00.”，演示中：“稀释每股收益 1.00 元，低于基本每股收益 1.00 元。”；contrast `afterTaxInterestExact` 出站：“Diluted EPS 0.00 is below basic EPS 0.00.”。精确值不等，故不属“精确相等”状态，建议另行评估是否注明“四舍五入后显示相同”。

---

#### FA-24 预计负债 · `provisions`

- 出站：固定指令 `packages/core/src/application/ai-interpret-scopes/provisions.ts:61–75`；claims 钩子：有（`:88–90`，指令 `:78–79`，英文句子 `packages/core/src/application/provisions.ts`：层级 `:34/36/38`，计量基础 `:43–46`，折现 `:58`，不折现 `:59`，资产 `:61`，上限 `:62–63`）
- 判定：`provisionsClaims`（`packages/core/src/contracts/provisions-claims.ts:37–58`；`discounted` 仅 recognised 且 C < E `:45`，`undiscounted` 仅 recognised 且 years = 0 `:54`，资产仅 A > 0，`reimbursementCapped` 仅 q > 95 且 R > C `:56`）；E 在任何层级都计算（`provisions-calc.ts:101`），C、利息、A 仅确认层非 0（`:28,96`）
- 演示：`packages/infra/src/demo-ai-provisions.ts`（层级 `:12–15`，基础 `:20–22`，折现/不折现 `:31–32`，资产/上限 `:34–35`）
- 页面判定位置：`packages/web/src/provisions/provisions-result.tsx:118`，共用同一判定

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FA24-1 | 层级：“高于 50%，属于很可能” / “高于 5% 且不超过 50%…披露” / “不超过 5%，属于极小可能” | 出站钩子、演示 `:12–15`、页面 | `classification` recognise/disclose/none | 不可能 | 可能（可能性 0%） | 可能（恰 50% / 5%） | 不可能 | N（已区分） |
| FA24-2 | “`bestEstimate` is the best estimate E, …; outside the recognised tier they are 0 and not applicable.” | 出站 `:64–66` | 固定句，不看层级 | 不可能 | 不可能 | 不可能 | **可能（未确认层级：E 实为 105000.00）** | **P1** |
| FA24-3 | 非确认层级仍说“最佳估计数 105000.00 元是各结果的期望值” | 出站钩子 `provisions.ts:43–46`、演示 `:20–22` | `basis` 不看层级 | 不可能 | 不可能 | 不可能 | 可能（极小可能，不确认不披露） | P2 |
| FA24-4 | 折现句“按现值计量，账面金额…低于最佳估计数，第一年利息…”；C = E 且 years > 0 时既无折现句也无不折现句 | 出站钩子、演示 `:31–32` | `discounted` 需 C < E；`undiscounted` 仅 years = 0 | 不可能 | 可能（利率 0，无利息） | 可能（C 舍入后 = E） | 不可能 | P2 |
| FA24-5 | “不折现，没有利息需要确认” | 出站钩子 `:59`、演示 `:32` | `undiscounted` | 不可能 | 可能（years 0） | 不可能 | 不可能 | N（已区分） |
| FA24-6 | “区间中点，区间内各点可能性相同” | 出站钩子 `:43–46`、演示 `:22` | `basis` midpoint | 不可能 | 不可能 | 可能（low = high） | 可能（区间退化为一点） | P2 |
| FA24-7 | “补偿基本确定能收到，单独确认资产…不从预计负债中扣减” | 出站钩子 `:61`、演示 `:34` | A > 0 | 不可能 | 可能（R = 0） | 不可能 | 不可能 | N（共享事实） |
| FA24-8 | “补偿资产以预计负债的账面金额为上限” | 出站钩子 `:62–63`、演示 `:35` | R > C | 不可能 | 不可能 | 可能（R = C） | 不可能 | N（共享事实） |

**复现与判据**：
- FA24-1 · `disclosedAtFifty`（`fa24-provisions-contrasts.ts:74`）出站：“The likelihood of an outflow, 50%, is above 5% and at most 50%: no provision is recognised; it is disclosed as a contingent liability.” · `noneAtFive`（`:83`）演示中：“流出可能性 5% 不超过 5%，属于极小可能，既不确认也不披露。” · `likelihood 0` 演示中：“流出可能性 0% 不超过 5%，属于极小可能，既不确认也不披露。” · 均真（CAS 13 第 4 条、应用指南“很可能 > 50%、极小可能 ≤ 5%”）。
- FA24-2 · 输入 `disclosedAtFifty`（同一份出站指令）· 出站固定句：“`bestEstimate` is the best estimate E, `carrying` the carrying amount C, `firstYearInterest` the first year's unwinding and `reimbursementAsset` the separate asset A; outside the recognised tier they are 0 and not applicable.” · 同一指令尾部钩子：“The best estimate 105000.00 is the expected value of the outcomes.” · 演示英：“…it is disclosed as a contingent liability. The best estimate 105000.00 is the expected value of the outcomes.” · 假：未确认层级 E 并不为 0（`provisions-calc.ts:101` 照常计算，只有 C、利息、A 为 0，`:28,96`）；且披露层级 E 并非“不适用”——IAS 37.86(a) / CAS 13 第 14 条要求披露或有负债财务影响的估计。固定句与钩子自相矛盾，可能使模型说“最佳估计数为 0 / 不适用”；另一输入 `noneAtFive` 出站同句。
- FA24-3 · 输入 `noneAtFive` / `likelihood 0` · 出站钩子：“The likelihood of an outflow, 5%, is at most 5%: it is remote, so it is neither recognised nor disclosed. The best estimate 105000.00 is the expected value of the outcomes.” · 演示中：“…属于极小可能，既不确认也不披露。最佳估计数 105000.00 元是各结果的期望值。” · 判据：披露层级给出 E 是正确的（IAS 37.86(a)）；极小可能时正确讲法是“既不确认也不披露，无需计量最佳估计数”（IAS 37.86 首句 / CAS 13 第 14 条），处理不同 → P2。
- FA24-4 · 输入 `zeroRate`（`:113`，years 5，rate 0）· 出站钩子：“…The best estimate 105000.00 is the expected value of the outcomes. The reimbursement is virtually certain: …”（无折现、无不折现句）· 演示中：“最佳估计数 105000.00 元是各结果的期望值。补偿基本确定能收到，…” · 另一输入 `smallestMidpoint`（`:138`，E 0.02，C 舍入后 = E）同样两句皆无 · 不假（缺句）· 判据：years 0 时“不折现，没有利息”（已有）；利率 0 或折现后舍入不变时正确讲法是“按现值计量，但折现率为 0 / 折现影响不足 1 分，账面金额等于最佳估计数，无利息”（IAS 37.45–47），原因与 years 0 不同，现两端都不说明 → P2。
- FA24-5 · `zeroYears`（`:114`）出站：“It is not discounted, so there is no interest to recognise.”，演示中：“不折现，没有利息需要确认。” · 真 → N（已区分）。
- FA24-6 · 输入 `degenerateRange low = high`（low = high = 100000.00）· 出站钩子：“The best estimate 100000.00 is the midpoint of the range, each point in which is as likely as any other.” · 演示中：“最佳估计数 100000.00 元是区间中点，区间内各点可能性相同。” · 判据：真区间时“各点可能性相同，取中点”（IAS 37.39 / CAS 13 第 6 条）；区间退化为单一金额时正确讲法是“金额确定为 100000.00 元，即最佳估计数”，不存在“区间内各点” → P2。
- FA24-7 · `certainButZeroReimbursement`（R 0，确定性 100）出站与演示均无资产句 · 真；判据：无补偿时正确讲法“没有补偿资产”，与不出句含义一致 → N（共享事实）。
- FA24-8 · `reimbursementEqualsCarrying`（R 100000.00 = C 100000.00）演示中：“补偿基本确定能收到，单独确认资产 100000.00 元，不从预计负债中扣减。”（无上限句）· `capped`（`:103`）演示中：“…单独确认资产 100000.00 元…补偿资产以预计负债的账面金额为上限。” · 判据：R = C 时资产恰等于账面，未被截取，不说上限正确（CAS 13 第 7 条 / IAS 37.53）→ N（共享事实）。

### 管理会计

#### MA-1 本量利分析 · `cvp`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:47–54`；claims 钩子：无
- 判定：没有独立的判定函数。`calculateCvp` 在 `packages/core/src/application/management-accounting/cvp.ts` 里分支如下：
  - `c <= 0n` 时返回 invalid，代码为 `contribution_not_positive`（`:97–101`）。
  - `positive = profit > 0n`（`:105`），不为正时 `operatingLeverage` 和 sensitivity 的 `coefficient` 都为 null（`:128`、`:132`）。
  - `q === 0n` 时安全边际率为 null（`:126`）。
  - 敏感度增量：price 为 `q*p`，actualVolume 为 `q*c`（`:106–111`）。
- 演示：`packages/infra/src/demo-ai-cvp.ts`，由 `demo-ai-interpret.ts:102` 分发
- 页面判定位置：页面不调用该判定。`packages/web/src` 中无 `calculateCvp(`，页面只显示服务端结果，见 `cvp-result.tsx:23`。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA1-1 | “which factor in `context.result.sensitivity` moves profit most” | 出站 | `cvp.ts:106–111`、`:132`；无并列标记 | 不可能（五项均必填，`cvp.ts:49` 正则） | 不可能（单期计算，无期间概念） | 可能（v=0 时 price 与 actualVolume 系数相等） | 可能（利润 ≤ 0 时系数全为 null） | P2 |
| MA1-2 | “Explain … operating leverage” | 出站 | `cvp.ts:128`，利润 ≤ 0 时为 null | 不可能（同上） | 不可能 | 可能（恰好保本） | 可能（亏损） | P2 |
| MA1-3 | “contribution_not_positive means price does not exceed unit variable cost, so there is no break-even point” | 出站 / 演示 | `cvp.ts:97–101`，status invalid | 不可能 | 不可能 | 可能（单价 = 单位变动成本） | 可能（单价 < 单位变动成本） | N（已区分） |
| MA1-4 | 演示“安全边际率 X%”“经营杠杆系数 X”仅在非 null 时出现 | 演示 | `demo-ai-cvp.ts:21–28`，null 时省略 | 不可能 | 不可能 | 可能（保本点） | 可能（销量 0） | N（已区分） |

**复现与判据**：
- **MA1-1**
  - 输入 `{"price":"10","unitVariableCost":"0","fixedCost":"100","targetProfit":"0","actualVolume":"50"}`。上下文为 `result.sensitivity: [{"factor":"price",…"coefficient":"1.25"},…,{"factor":"actualVolume",…"coefficient":"1.25"}]`，两项并列最大。
  - 恰好保本输入 `{"price":"10","unitVariableCost":"6","fixedCost":"400",…"actualVolume":"100"}` 时，四项 `"coefficient":null`。
  - 出站实际：“…operating leverage and which factor in `context.result.sensitivity` moves profit most.”
  - 演示不涉及最大因素。
  - 判据，分状态的教材解释：
    - 并列时，单位变动成本为 0，单价与销量的敏感系数都等于经营杠杆系数，不存在唯一最敏感因素（CPA《财务成本管理》本量利·敏感分析：销量敏感系数即经营杠杆系数）。
    - 系数为 null 时利润为 0，敏感系数分母为 0，无法计算，应改看利润变动额。
  - 两种状态都需要与“指出最大者”不同的说法，故 P2。
- **MA1-2**
  - 输入同上（恰好保本）。上下文为 `result.operatingLeverage: null`。
  - 出站实际：“Explain the break-even point, the margin of safety, operating leverage…”，指令没有说明 null 的含义。
  - 演示中：“…安全边际 0.00，安全边际率 0.00%。…经营杠杆系数说明销量变动 1% 时利润变动几个百分点。”演示省略了系数，没有给出错误数字。
  - 判据：恰好保本时经营杠杆系数趋于无穷，因为分母息税前利润为 0；亏损时为负，教材不作杠杆解释（CPA《财务成本管理》杠杆原理）。“解释经营杠杆”在这两种状态下应改为说明为何无系数，故 P2。
- **MA1-3**
  - 输入为 ma1 样例改 `unitVariableCost:"60"`。
  - 出站实际：“When `context.result.status` is invalid, explain the issues (contribution_not_positive means price does not exceed unit variable cost, so there is no break-even point)”。
  - 演示中只有一般说明，没有数字：“演示解读：…单价减单位变动成本是单位边际贡献…”。
  - 判据：单位边际贡献 ≤ 0 时无保本点（教材 ma1 定义）。两种状态都属同一 invalid 代码，原文为真。
- **MA1-4**
  - 恰好保本时，演示中为“…安全边际 0.00，安全边际率 0.00%。”，省略杠杆系数。
  - 销量为 0（ma1 样例改 `actualVolume:"0"`）时，演示中为“…安全边际 −500.00。”，省略安全边际率；上下文为 `"ratio":null`。
  - 判据：两个省略都对应 null，没有给出不存在的数字，为真。

无其他有条件论断。演示中“实际销量超出保本销量的部分就是安全边际，越大越安全”是一般定义句。

---

#### MA-2 标准成本差异 · `variance`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:76–83`；claims 钩子：无
- 判定：`varianceVerdict`（`packages/core/src/domain/standard-cost.ts:168–171`），取值 `even` / `unfavourable` / `favourable`。
  - 它比较的是已舍入的差异金额。价格差异 = 实际成本 − 标准成本 − 用量差异，三者各自舍入（`standard-cost.ts:104–111`）。
  - 上下文在 `ai-interpret-scopes/variance.ts:93` 取值。
- 演示：`packages/infra/src/demo-ai-variance.ts`，由 `demo-ai-interpret.ts:101` 分发
- 页面判定位置：服务端 `packages/core/src/application/management-accounting/variance.ts:119` 调用同一 `varianceVerdict`；页面 `packages/web/src/management/variance-result.tsx:33` 显示该判定（共用同一判定）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA2-1 | 出站要求按 verdict 说“favourable, unfavourable or even”；演示为“（有利）/（不利）/（持平）”；页面为“有利/不利/持平” | 出站 / 演示 / 页面 | `standard-cost.ts:168`，比较舍入后的差额 | 不可能（全部输入必填且 > 0，`standard-cost.ts:66`、`:80`） | 不可能（同上，每项差异都有数量和价格） | **可能**（实际价格 = 标准价格，但舍入尾差为 ±0.01） | 不可能（同上） | **P1** |
| MA2-2 | “…and its likely causes: price and rate variances point to purchasing and pay…” | 出站 | 同上，verdict `even` | 不可能 | 不可能 | 可能（实际 = 标准） | 不可能 | P2 |

**复现与判据**：
- **MA2-1**
  - 输入 `ma2Rounding`（`packages/core/src/textbook/ma2-standard-cost.ts:90`），其中 `standardPrice` 和 `actualPrice` 都是 `"0.005"`。上下文为 `{"kind":"materialsPrice","amount":"-0.01","verdict":"favourable"}`。
  - 出站实际：“For each of the four variances say whether it is favourable, unfavourable or even (`verdict`)…”
  - 演示中：“材料价格差异 −0.01（有利）”
  - 演示英：“materials price variance −0.01 (favourable)”
  - 第二例：输入 `{"units":"1",…,"standardHours":"1","standardRate":"1.005","actualHours":"2","actualRate":"1.005"}`，实际工资率等于标准工资率。演示中为“人工工资率差异 −0.01（有利）”。
  - **假**。价格差异的经济含义是 (实际价格 − 标准价格) × 实际用量 = 0，此时应为持平。−0.01 只是舍入尾差：教材 `ma2-standard-cost.ts:108` 注释“0.01 − 0.01 − 0.01”，为分录平衡而挤入。判“有利”无据，也会误导采购部门的责任认定。精确相等的对照例“actual = standard”输出“材料价格差异 0.00（持平）”，为真。
- **MA2-2**
  - 输入为 actual = standard（ma2 样例改 AQ 2000、AP 15、AH 500、AR 40）。上下文中四项均为 `"verdict":"even"`。
  - 出站实际：“…say whether it is favourable, unfavourable or even (`verdict`) and its likely causes…”
  - 演示中：“材料价格差异 0.00（持平）；…人工效率差异 0.00（持平）。…价格、工资率差异通常追问采购价格与工资水平…”
  - 判据：持平表示实际与标准一致。按例外管理原则无需追查原因（CPA《财务成本管理》标准成本法·成本差异分析）。有差异时才追查采购或车间原因。持平需要不同说法，故 P2。

无其他有条件论断。“正数是不利差异…负数是有利差异”是一般符号规则。

---

#### MA-5 弹性预算与制造费用差异 · `flexibleBudget`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:133–143`；claims 钩子：无
- 判定：`variance()`（`packages/core/src/contracts/flexible-budget-calc.ts:88–92`），金额为 0 时 `even`，否则依“越大越好”给出 `favourable` / `unfavourable`。
  - 变动制造费用耗费差异 = 实际 − 已分配 − 效率差异，各项分别舍入（`:169`）。
  - 固定制造费用产量差异 = 预算 − 已分配（`:172`）。
- 演示：`packages/infra/src/demo-ai-flexible-budget.ts`，由 `demo-ai-interpret.ts:105` 分发
- 页面判定位置：`packages/web/src/management/use-flexible-budget.ts:50` 调用 `calculateFlexibleBudget`，`flexible-budget-result.tsx:15` 显示 verdict（共用同一判定）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA5-1 | 出站要求“quote each `verdict` (favourable, unfavourable or even)”；演示为“（有利）/（不利）/（持平）”；页面为“有利/不利/持平” | 出站 / 演示 / 页面 | `flexible-budget-calc.ts:88–92`、`:169`，比较舍入后的差额 | 不可能（字段必填；只有 budgetUnits 和 standardHoursPerUnit 须 > 0，`flexible-budget.ts:34–37`） | 可能（无变动或固定制造费用，见 MA5-2） | **可能**（实际变动制造费用 = AH × SR，但耗费差异为 −0.01） | 可能（见 MA5-2） | **P1** |
| MA5-2 | 固定制造费用产量差异和变动制造费用效率差异为“0.00（持平）”，同时有“固定制造费用产量差异只说明产能利用不足或超额” | 出站 / 演示 / 页面 | 同上，`even` 同时覆盖两种情况 | 不可能 | 可能（固定制造费用预算为 0，或分配率为 0） | 可能（实际产量 = 预算产量） | 可能（同“从未产生”） | P2 |

**复现与判据**：
- **MA5-1**
  - 输入 `{"budgetUnits":"1","actualUnits":"1",…,"standardHoursPerUnit":"1","variableOverheadRate":"0.005",…,"actualHours":"2","actualVariableOverhead":"0.01",…}`，实际变动制造费用 0.01 = 2 × 0.005。
  - 演示中：“变动制造费用耗费差异 −0.01（有利），变动制造费用效率差异 0.01（不利）”
  - 演示英：“variable overhead spending variance −0.01 (favourable)”
  - 出站实际：“quote each `verdict` (favourable, unfavourable or even).”
  - **假**。耗费差异 = 实际变动制造费用 − 实际工时 × 标准分配率 = 0.01 − 0.01 = 0，应为持平。−0.01 是效率差异 0.005 舍入为 0.01 后挤出的尾差。判“有利”无据（CPA《财务成本管理》变动制造费用耗费差异定义）。
- **MA5-2**
  - 无固定制造费用（`fixedOverheadBudget:"0"`，`actualFixedOverhead:"0"`）时，演示中为“…固定制造费用耗费差异 0.00（持平），固定制造费用产量差异 0.00（持平）。…固定制造费用产量差异只说明产能利用不足或超额，不是多花了钱。”
  - 实际产量 = 预算产量（`actualUnits:"1200"`）时，演示中为“…固定制造费用产量差异 0.00（持平）。”
  - 无变动制造费用（`variableOverheadRate:"0"`）时，演示中为“变动制造费用耗费差异 0.00（持平），变动制造费用效率差异 0.00（持平）”。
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
- 页面判定位置：`packages/web/src/management/use-capital-budgeting.ts:47` 调用 `calculateCapitalBudget`；`capital-budgeting-result.tsx:8`（paybackText）、`:15`（irr.reason）共用同一判定。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA6-1 | “Say whether the project earns more than `context.inputs.discountRate` percent.” | 出站 | NPV 符号；无“等于”提示 | 不可能（折现率必填，`capital-budgeting.ts:56–59`） | 不可能（投资必须 > 0，`capital-budgeting.ts:53`） | **可能**（NPV = 0，IRR = 折现率） | 可能（IRR notApplicable，无报酬率可比） | P2 |
| MA6-2 | “payback … (null: not recovered within the years given)”；演示为“期内未回收” | 出站 / 演示 / 页面 | `capital-budgeting-calc.ts:57`，null 或年数 | 不可能 | 可能（无流入或流入不足） | 可能（累计恰为 0，记为当年末） | 可能（同“从未产生”） | N（已区分） |
| MA6-3 | “when `irr.status` is notApplicable, say why from `irr.reason` and never give a rate”；演示为“现金流量没有由负转正，内含报酬率不适用”等 | 出站 / 演示 / 页面 | `capital-budgeting-irr.ts:89`、`:92`，三种 reason | 不可能 | 可能（noSignChange） | 不可能（不是比较） | 可能（multipleSignChanges / outOfRange） | N（已区分） |

**复现与判据**：
- **MA6-1**
  - 输入 `{"initialInvestment":"100","discountRate":"10","cashFlows":["110"]}`。演示中：“按折现率 10%，净现值 0.00 元，现值指数 1.0000，…内含报酬率 10.00%。净现值大于 0 说明项目的报酬高于折现率…”
  - 出站实际：“Say whether the project earns more than `context.inputs.discountRate` percent.”
  - 判据，分状态的教材解释：
    - NPV = 0 时，项目报酬率恰等于资本成本（必要报酬率），不增不减企业价值，理论上可接受（CPA《财务成本管理》投资项目评价·净现值法）。这与“未超过”时的“报酬低于必要报酬率、应放弃”不同。
    - IRR 不适用时（输入 `["0","-10"]`，演示为“现金流量没有由负转正，内含报酬率不适用”），只能按 NPV 判断。
  - 是非二分会把“等于”并入“没有超过”，故 P2。演示句“净现值大于 0 说明…”是条件一般句，本例中不为假。
- **MA6-2** 各状态实际文本：
  - 输入 `["0","-10"]` 时，演示中为“静态回收期 期内未回收，折现回收期 期内未回收”，为真。
  - 输入 `["50"]` 时，演示中为“静态回收期 期内未回收…内含报酬率 −50.00%”，为真。
  - 输入 `{"discountRate":"0","cashFlows":["40","60"]}` 时，演示中为“静态回收期 2.00 年，折现回收期 2.00 年”。累计在第 2 年末恰好为 0，按教材即在第 2 年末收回，为真。
  - 演示英：“the payback period not recovered within the years given”。
- **MA6-3** 各状态实际文本：
  - `["0","-10"]`：演示中“现金流量没有由负转正，内含报酬率不适用”；英“the cash flows never turn from negative to positive, so there is no IRR”。
  - `["230","-132"]`：演示中“现金流量多次变号，内含报酬率可能不唯一”。
  - `{"initialInvestment":"1","cashFlows":["100"]}`：演示中“内含报酬率超出 −99%～1,000%”。
  - 三者都没有给出报酬率，与教材一致：多次变号时 IRR 可能多解，见 CPA《财务成本管理》内含报酬率法局限。为真。

无其他有条件论断。

---

#### MA-7 作业成本法 · `activityCosting`

- 出站：固定指令 `packages/core/src/application/ai-interpret-instructions.ts:154–163`；claims 钩子：无
- 判定：`verdictOf`（`packages/core/src/contracts/activity-costing-calc.ts:89–90`，按精确差额取 `undercosted` / `overcosted` / `even`）。无人工工时时 `notApplicable`，reason 为 `zeroLaborHours`（`:70–73`、`:85`、`:99`）。演示用 `activityCostingExtremes` 选产品（`demo-ai-activity-costing.ts:43–48`）。
- 演示：`packages/infra/src/demo-ai-activity-costing.ts`，由 `demo-ai-interpret.ts:107` 分发
- 页面判定位置：`packages/web/src/management/use-activity-costing.ts:92` 调用 `calculateActivityCosting`，`activity-costing-result.tsx:70` 显示 verdict（共用同一判定）。页面不调用 `activityCostingExtremes`。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA7-1 | “传统法低估 / 传统法高估 / 两种方法持平 X”；“（无直接人工工时，传统法不适用）”；出站中“When `traditional.status` is notApplicable … give no traditional figure” | 出站 / 演示 / 页面 | `activity-costing-calc.ts:89–90`，精确差额；`:99` notApplicable | 不可能（产量须 > 0，`activity-costing.ts:47`；字段必填） | 可能（工时全为 0） | 可能（单产品，或动因与工时成比例） | 可能（工时全为 0） | N（已区分） |
| MA7-2 | “Explain which activities drive the gap.” | 出站 | 同上，`even` 或 notApplicable 时无差额 | 不可能 | 可能（无工时） | 可能（全部持平） | 可能（无工时） | P2 |

**复现与判据**：
- **MA7-1** 各状态实际文本：
  - 单产品时，演示中为“两种方法持平 A：作业成本法单位成本 150.00 元，传统法 150.00 元”；英为“both methods agree on A”。为真。
  - 动因与工时成比例时，演示中为“两种方法持平 A：…134.00 元，传统法 134.00 元；两种方法持平 B：…230.00 元，传统法 230.00 元”。为真。
  - 工时全为 0 时，演示中为“A（标准款） 作业成本法单位成本 128.00 元（无直接人工工时，传统法不适用）”；英为“(no labor hours, so no traditional cost)”。为真，因为无分配基础时传统法无法计算。
- **MA7-2**
  - 输入为动因与工时成比例（ma7 样例的两种产品；准备次数 40/10，机器小时 4000/1000），两种产品均为 `even`。工时全为 0 时则为 notApplicable。
  - 出站实际：“…the `verdict`: undercosted means the single labour-hour rate understates that product. Explain which activities drive the gap.”
  - 判据，分状态的教材解释：
    - 持平时，各作业动因的耗用比例与人工工时一致，单一工时分配率恰好不扭曲成本，没有差距要解释（CPA《财务成本管理》作业成本法·成本扭曲成因）。
    - 无工时时传统法不适用，没有差距可比。
  - 两种状态都要求不同于“解释哪些作业造成差距”的说法，故 P2。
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
- 页面判定位置：`packages/web/src/management/use-process-costing.ts:54` 调用 `calculateProcessCosting`；`process-costing-result.tsx:34`、`:91`、`:101` 显示 reason（共用同一判定）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA8-1 | “与 Y 元口径不同：后者把月初在产品的成本也摊进了完工产品” / “which also spreads the opening work's cost over the units completed” | 演示 | `demo-ai-process-costing.ts:24–25`，只要 FIFO 有值就输出，不看月初在产品 | 不可能（字段必填） | **可能**（无月初在产品，`openingUnits` 可为 0） | 可能（有月初在产品、单价相同，句子为真） | **可能**（同“从未产生”） | **P1** |
| MA8-2 | “两种方法分配的是同一笔总成本，只是在完工产品与月末在产品之间分法不同” / “they only split it differently” | 演示 | `demo-ai-process-costing.ts:55`、`:60`，无条件输出 | 不可能 | **可能**（无月初在产品，两法分配完全相同） | **可能**（单价相同，两法结果相同） | 可能（同“从未产生”） | **P1** |
| MA8-3 | “…所以两种方法的单位成本不同” / “so the unit costs differ” | 演示（教学原理段） | `demo-ai-process-costing.ts:57`、`:62`，无条件输出 | 不可能 | **可能**（无月初在产品） | **可能**（单价相同） | 可能（同“从未产生”） | **P1** |
| MA8-4 | “两种方法的月末在产品成本都是 X 元” / “月末在产品成本：加权平均法 X 元，先进先出法 Y 元” | 演示 | `demo-ai-process-costing.ts:35`，按相等分支 | 不可能 | 可能 | 可能 | 可能（FIFO 不适用时只报一个） | N（已区分） |
| MA8-5 | 出站要求“When `averageUnitCost.status` or `fifo.status` is notApplicable, say why from `reason` and give no figure”；演示为“先进先出法本月不适用”“本月无完工产品，所以没有完工产品平均单位成本” | 出站 / 演示 / 页面 | `process-costing-calc.ts:110`、`:119`；`process-costing-shown.ts:70` | 不可能 | 可能（本月无完工） | 不可能（不是比较） | 可能（完工 < 月初） | N（已区分） |

**复现与判据**：
- **MA8-1**
  - 输入 `{"openingUnits":"0","openingCompletion":"0","openingMaterials":"0","openingConversion":"0","unitsStarted":"1000","unitsCompleted":"800","endingCompletion":"50",…}`。
  - 演示中：“完工产品平均单位成本：加权平均法 40.00 元，先进先出法 40.00 元。先进先出法的约当产量单位成本 40.00 元只按本月成本计算，与 40.00 元口径不同：后者把月初在产品的成本也摊进了完工产品。”
  - 演示英：“…differs from 40.00, which also spreads the opening work's cost over the units completed.”
  - **假**。本例没有月初在产品，完工产品成本中没有月初成本可摊。“口径不同”“differs from 40.00”与同句的相等数字矛盾。教材：没有月初在产品时，加权平均法与先进先出法结果相同（CPA《会计》/《成本会计》约当产量法）。
  - 对照：有月初在产品、单价相同时（opening 100 件 50%、期初 1000/500、本月 9000/8500），演示中为“…先进先出法 20.00 元。先进先出法的约当产量单位成本 20.00 元只按本月成本计算，与 20.00 元口径不同：后者把月初在产品的成本也摊进了完工产品。”此时确有月初成本被摊入，为真。
- **MA8-2**
  - 无月初在产品时，演示中为“两种方法的月末在产品成本都是 6000.00 元。两种方法分配的是同一笔总成本，只是在完工产品与月末在产品之间分法不同。”
  - 单价相同时，上下文为 `WA unitCost: {…"total":"20.00"} FIFO unitCost: {…"total":"20.00"} difference: {"status":"value","completed":"0.00","endingWip":"0.00"}`，演示中为“两种方法的月末在产品成本都是 3000.00 元。两种方法分配的是同一笔总成本，只是在完工产品与月末在产品之间分法不同。”
  - 演示英：“Ending work in process is 6000.00 by both methods. Both methods share out the same total cost; they only split it differently…”
  - **假**。同一段刚说两法月末在产品相同，因此完工产品也相同，分法并无不同。差额 `difference` 为 0.00/0.00。
- **MA8-3**
  - 输入同 MA8-2 两例。教学原理段：“会计原理：…先进先出法先把月初在产品做完，单位成本只用本月成本除以本月约当产量，所以两种方法的单位成本不同。”
  - 英：“…so the unit costs differ.”
  - **假**。同一回答中两例的单位成本均相等（40.00/40.00、20.00/20.00；上下文 `unitCost` 相等）。
  - 教材：两法单位成本只有在月初在产品存在且其单位成本与本月不同时才不同。
  - 附注：页面教学静文 `packages/web/src/management/process-costing-labels.ts:148`（“所以约当产量单位成本不同”）有同类表述。它不经同一判定函数，属 AUDIT-01 范围，此处不计数，仅提示。
- **MA8-4** 各状态实际文本：
  - 无月初在产品时：“两种方法的月末在产品成本都是 6000.00 元。”
  - 样例中：“月末在产品成本：加权平均法 10380.00 元，先进先出法 10800.00 元。”
  - `ma8OpeningNotCompleted` 中：“月末在产品成本 44287.89 元。”
  - 均为真。
- **MA8-5** 各状态实际文本：
  - `ma8OpeningNotCompleted`（`ma8-process-costing.ts:137`）：演示中“加权平均法下完工产品平均单位成本 67.95 元；先进先出法本月不适用。”；英“FIFO does not apply this month.”
  - `ma8NoUnitsCompleted`（`:156`）：演示中“本月无完工产品，所以没有完工产品平均单位成本。”
  - 出站实际：“When `averageUnitCost.status` or `fifo.status` is notApplicable, say why from `reason` and give no figure.”
  - 均为真。演示未说 reason，但没有给出假数字。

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
- 页面判定位置：`web/src/management/special-order-result.tsx:137`（共用 `specialOrderClaims`：`:140` CapacityNote，`:142` 负机会成本提示）。决定徽标见 `:76`（`decisionOf`）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA9-1 | “应接受/应拒绝…”；无差别：“订单单价正好等于精确保本单价” | 演示（页面 `:76`） | `decisionOf` `special-order-shown.ts:95`，accept/reject/indifferent | 不可能（所有字段必填） | 不可能（差量利润总有值） | 可能（`indifferent`） | 不可能 | N（已区分） |
| MA9-2 | “订单在剩余产能 N 件之内，不挤占正常销售，没有机会成本” / “fits within the spare capacity” | 演示 + 页面 `:140` | `specialOrderClaims.withinCapacity`（挤占数 = 0） | 不可能 | 可能（无挤占） | 可能（订单量 = 剩余产能） | 不可能 | N（已区分） |
| MA9-3 | “…失去的边际贡献即机会成本 X 元，是决定的关键” / “…an opportunity cost of X, decides the case” | 演示 | `withinCapacity` 为 false 的分支（`demo-ai-special-order.ts:46–47`），不看机会成本大小 | 不可能 | 不可能 | **可能**（正常售价 = 单位变动成本 → 机会成本恰为 0） | 不可能 | **P1** |
| MA9-4 | 钩子：“the opportunity cost is negative…” | 出站 | `negativeOpportunity`（< 0） | 不可能 | 可能（无挤占 → 0） | 可能（= 0） | 不可能 | N（共享事实） |
| MA9-5 | “固定成本 X 元在接受与不接受两栏相同，是无关成本” | 演示（出站 `:59–67` 同义） | 无条件 | 不可能 | 可能（`fixedCost` 0） | 不可能 | 不可能 | N（共享事实） |
| MA9-6 | “订单单价高于单位变动成本并不足以说明应当接受。” | 演示 | 无条件（`:70`/`:75`） | 不可能 | 不可能 | 可能（订单价 = 单位变动成本） | 可能（订单价 < 单位变动成本） | P2 |

**复现与判据**

- **MA9-1**
  - 输入 `indifferent`（`core/src/textbook/ma9-special-order.ts:119`）。
  - 演示中：“差量利润 0.00 元，接受与否利润相同，订单单价正好等于精确保本单价”。
  - 演示英：“The incremental profit is 0.00: accepting or not gives the same profit, as the price equals the exact break-even price”。
  - 真。
- **MA9-2**
  - 输入 `noDisplacement`（`:101`，订单 1500 = 剩余产能 1500，即精确相等）。
  - 演示中：“订单在剩余产能 1500 件之内，不挤占正常销售，没有机会成本。”
  - 演示英：“The order fits within the spare capacity of 1500 units, so no regular sales are lost and there is no opportunity cost.”
  - 真。另有一个“可能”状态：挤占数 > 0 时走 MA9-3 的分支。
- **MA9-3**
  - 输入：基础样例改 `regularPrice: "180.00"`（等于 `unitVariableCost`），label “MA-9 custom regularPrice=unitVariableCost”。
  - 演示中：“订单超出剩余产能 1500 件，挤占正常销售 600 件，失去的边际贡献即机会成本 0.00 元，是决定的关键。”
  - 演示英：“…displaces 600 regular units; the contribution margin lost, an opportunity cost of 0.00, decides the case.”
  - **假**：机会成本为 0，不可能“决定”任何事。这里差量利润 69000.00 元，决定为接受，与是否挤占无关；演示自己的原理段也只说机会成本“是相关成本”。
  - 旁证（不属于前提缺失状态）：`negativeMargin` 对照（`:137`）的“机会成本 -6000.00 元，是决定的关键”同样不成立。去掉机会成本后差量利润为 69000，仍是接受。
- **MA9-4**
  - 输入 `noDisplacement`，以及 MA9-3 的输入（机会成本 0.00）。
  - 出站钩子：“(none)”。负值时（`negativeMargin` 对照）出站为 “Claim for this result: the opportunity cost is negative, which means the displaced regular sales were themselves loss-making.”
  - 判据：
    - 机会成本 = 0 且有挤占：被挤占的正常销售边际贡献为零，放弃它们既无损失也无收益，基础指令的 “the contribution margin lost on `displacedUnits`” 照引 0 即为真。
    - 无挤占：没有机会成本。
    - 两态都不需要额外论断，与“正值不说”的含义一致（教材 `ma9-special-order.ts:101`、`:137` 注释）。
- **MA9-5**
  - 输入：label “MA-9 custom fixedCost=0, orderPrice<unitVariableCost”。
  - 演示中：“固定成本 0.00 元在接受与不接受两栏相同，是无关成本：利润从 1020000.00 元变为 990000.00 元。”
  - 判据：固定成本为 0 时“两栏相同、与决定无关”仍成立，教学解释不变（相关成本原则，OpenStax MA ch.10）。
- **MA9-6**
  - 输入：同 MA9-5（订单价 170.00 < 单位变动成本 180.00）。
  - 演示中：“差量利润 -30000.00 元为负，应拒绝这笔订单；…订单单价高于单位变动成本并不足以说明应当接受。”
  - 演示英：“…A price above the unit variable cost alone does not mean the order should be accepted.”
  - 判据：作为一般格言不假，但本例前提“单价高于变动成本”不存在。
    - 订单价 < 变动成本时，正确的教学解释是：每件订单都亏边际贡献，连变动成本都不能弥补，拒绝无需考虑产能（教材特殊订单定价下限 = 单位变动成本）。
    - 订单价 = 变动成本时，正确的解释是：边际贡献为零，专属成本使差量利润为负。
    - 两者理由都与“高于变动成本但仍不足”不同，属于 P2。

---

#### MA-10 自制或外购 · `makeOrBuy`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/make-or-buy.ts:54–63`，其中 `:60` 是 “`fullCost.unitCost` includes it, so never compare it with the purchase price”。claims 钩子无。
- 判定：
  - `decisionOf`（`core/src/contracts/make-or-buy-shown.ts:93`）：取值 make / buy / indifferent。
  - 演示自带 `savingFromOpportunity`（`infra/src/demo-ai-make-or-buy.ts:11–13`，条件为机会成本 > −差额）。
- 演示：`infra/src/demo-ai-make-or-buy.ts`，各段位置如下：
  - `buySentence` `:16–27`
  - `decisionSentence` `:30–40`
  - `fullCostPrinciple` `:50–54`
- 页面判定位置：`web/src/management/make-or-buy-result.tsx:85`（共用 `decisionOf` 的结果）。页面不调用 `savingFromOpportunity`。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA10-1 | “应自制 / 应外购 / 两者无差别” | 演示（页面 `:85`） | `decisionOf`，make/buy/indifferent | 不可能 | 不可能 | 可能（差额 0） | 不可能 | N（已区分） |
| MA10-2 | 出站 “`fullCost.unitCost` includes it, so never compare it with the purchase price”；演示 “本例分摊的共同固定成本 X 元两种方案都会发生；完全单位成本 Y 元包含它，不能直接与外购单价比较” | 出站 + 演示 | 无条件（`make-or-buy.ts:60`；`demo-ai-make-or-buy.ts:52–53`） | 不可能 | **可能**（`allocatedFixedCost` 0） | **可能**（分摊 0 且闲置收益 0 → 完全单位成本 = 最高可接受价） | 不可能 | **P1** |
| MA10-3 | “外购省下的成本来自外购后闲置产能的收益…扣除这笔收益后自制并不更贵” | 演示 | `savingFromOpportunity`（> 严格） | 不可能 | 可能（闲置收益 0 → 不说，真） | **可能**（机会成本 = 外购节省 → 不说） | 不可能 | P2 |

**复现与判据**

- **MA10-1**
  - 输入 `indifferent`（`core/src/textbook/ma10-make-or-buy.ts:110`）。
  - 演示中：“差额（外购 − 自制）为 0.00 元，自制与外购的相关成本都是 858000.00 元，两者无差别。”
  - 演示英：“…making and buying both cost 858000.00, so the two are indifferent.”
  - 真。
- **MA10-2**
  - 输入：基础样例改 `allocatedFixedCost: "0.00", idleCapacityIncome: "0.00"`，label “MA-10 custom allocatedFixedCost=0, idle=0”。
  - 出站实际（固定）：“`fullCost.allocatedFixedCost` is incurred either way and is irrelevant; `fullCost.unitCost` includes it, so never compare it with the purchase price.”
  - 演示中：“最高可接受外购单价约为 77.14 元（四舍五入）。… 本例分摊的共同固定成本 0.00 元两种方案都会发生；完全单位成本 77.14 元包含它，不能直接与外购单价比较。”
  - 演示英：“…the full unit cost of 77.14 includes it, so it cannot be compared directly with the purchase price.”
  - **假**：
    - 分摊成本为 0 时，“包含它”无所指。
    - 闲置收益也为 0 时，完全单位成本 77.14 恰等于相关单位成本，即最高可接受价 77.14。此时直接与外购单价 78.00 比较正是正确做法，“不能直接比较 / never compare”是错误禁令。
  - 另一输入 “MA-10 custom allocatedFixedCost=0”（闲置收益 30000）：演示同样说“完全单位成本 77.14 元包含它”。此时不可比较的真实原因是完全成本漏了机会成本 30000，而不是含分摊成本，所以理由无据。
- **MA10-3**
  - 输入：基础样例改 `avoidableFixedCost: "93500.00"`，label “MA-10 custom saving == opportunity cost”。不计闲置收益时，自制 764500 + 93500 = 858000，恰等于外购 858000。
  - 演示中：“差额（外购 − 自制）为 -30000.00 元，外购的相关成本更低，应外购。最高可接受外购单价约为 80.73 元（四舍五入）。”来源句缺失。
  - 对照样例（30000 > 20500，来源句出现）：“外购省下的成本来自外购后闲置产能的收益（如出租）30000.00 元：自制相关成本把它作为机会成本计入，扣除这笔收益后自制并不更贵。”
  - 判据：精确相等时，节省的 30000 全部来自闲置产能收益；扣除后两方案相等，“并不更贵”仍真。正确的教学解释（教材 `noRental` 对照 `ma10-make-or-buy.ts:99`：没有出租收益则自制更便宜）应说明“外购的节省完全来自机会成本”，现行文本漏掉了这一来源，属于 P2。
  - 判定位于演示而非合同，页面也不共用。

---

#### MA-11 停产与否 · `keepOrDrop`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/keep-or-drop.ts:54–63`，其中 `:59` 起是 “`allocatedFixedCost` is still incurred after dropping and moves to the other products, so a negative `operatingProfit` alone does not mean the product should be dropped”。claims 钩子无。
- 判定：`decisionOf`（`core/src/contracts/keep-or-drop.ts:134`）：取值 drop (>0) / keep (<0) / indifferent。
- 演示：`infra/src/demo-ai-keep-or-drop.ts`，各段位置如下：
  - `productSentence` `:8–13`
  - `decisionSentence` `:16–29`（keep 分支 `:20–21`）
  - `allocatedPrinciple` `:32–36`
- 页面判定位置：`web/src/management/keep-or-drop-result.tsx:60`（共用 `decisionOf` 的结果）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA11-1 | “应继续生产 / 应停产 / 两者无差别” | 演示（页面 `:60`） | `decisionOf`，keep/drop/indifferent | 不可能 | 不可能 | 可能（停产影响 0） | 不可能 | N（已区分） |
| MA11-2 | keep 分支：“账面亏损不等于应停产。” / “A book loss does not by itself mean the product should be dropped.” | 演示 | `decision === "keep"`（`:18–21`），不看营业利润符号 | 不可能 | 可能（营业利润 > 0） | 可能（营业利润 = 0） | 不可能 | P2 |
| MA11-3 | “本例分摊的共同固定成本 X 元停产后仍发生，转由其余产品承担” | 演示 | 无条件（`:34–35`） | 不可能 | 可能（`allocatedFixedCost` 0） | 不可能 | 不可能 | P2 |
| MA11-4 | 出站 “…so a negative `operatingProfit` alone does not mean the product should be dropped” | 出站 | 无条件，但句内限定为“负的营业利润” | 不可能 | 可能（分摊 0） | 可能（营业利润 0） | 不可能 | N（共享事实） |

**复现与判据**

- **MA11-1**
  - 输入 `indifferent`（`core/src/textbook/ma11-keep-or-drop.ts:98`）。
  - 演示中：“停产影响为 0.00 元：继续生产与停产的公司利润都是 161562.50 元，两者无差别。”
  - 真。
- **MA11-2**
  - 输入 “MA-11 custom operatingProfit=0”（`allocatedFixedCost: "50562.50"`）。
    - 演示中：“该产品按完全成本算的营业利润为 0.00 元…应继续生产。账面亏损不等于应停产。”
    - 演示英：“…operating profit at full cost is 0.00; … so keep the line. A book loss does not by itself mean the product should be dropped.”
  - 输入 “MA-11 custom allocatedFixedCost=0”：演示中“营业利润为 50562.50 元…应继续生产。账面亏损不等于应停产。”
  - 判据：作为一般格言不假，但本例没有账面亏损。正确的教学解释（教材样例 `ma11-keep-or-drop.ts:43` 起）分两种：
    - 营业利润 ≥ 0：产品按完全成本也不亏，专属利润为正，继续生产，无需“亏损也不停产”的辩解。
    - 营业利润 < 0：才需要说明分摊成本转移、账面亏损不等于应停产。
  - 两种情形的理由不同，属于 P2。边界说明：该句由 keep 分支选出，读作针对本例的解释；若从严把“暗指不存在的亏损”视为无据，可升 P1。本审计按“一般格言为真”记 P2。
- **MA11-3**
  - 输入 “MA-11 custom allocatedFixedCost=0”。
  - 演示中：“本例分摊的共同固定成本 0.00 元停产后仍发生，转由其余产品承担。”
  - 演示英：“Here the allocated common fixed cost of 0.00 is still incurred after dropping and moves to the other products.”
  - 判据：0 元“仍发生、转由其余产品承担”是空真。正确解释是“本例没有分摊的共同固定成本，营业利润就等于专属利润（50562.50）”，多出“两者相等”的教学区分，属于 P2。
- **MA11-4**
  - 输入同 MA11-3。
  - 出站实际（固定）：“The `allocatedFixedCost` is still incurred after dropping and moves to the other products, so a negative `operatingProfit` alone does not mean the product should be dropped.”
  - 判据：
    - 分摊为 0 时，负营业利润即负专属利润；“单凭此不足以停产”仍真，因为还要比较替代收益。
    - 营业利润 = 0 时，句子以“negative”为前提，不触发。
  - 教学含义一致。

---

#### MA-12 产品组合 · `productMix`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/product-mix.ts:64–75`。`:67` 起是 “a product with `negativeMargin` is not produced”，`:69` 起是 `nextContributionPerHour` null 的说明。claims 钩子无。
- 判定：
  - `productMixClaims`（`core/src/contracts/product-mix.ts:169`，`rankingNotOptimal` = 差额 < 0）。
  - `negativeMargin` = 单位边际贡献 ≤ 0（`core/src/contracts/product-mix-plan.ts:143`）。
- 演示：`infra/src/demo-ai-product-mix.ts`，各段位置如下：
  - `rankingClause` `:16–29`（`:27`）
  - `notProducedSentence` `:41–48`
  - `extraHourSentence` `:51–62`
  - `contrastSentence` `:65–71`（`:67` 调用 `productMixClaims`）
- 页面判定位置：`web/src/management/product-mix-result.tsx:190`（共用 `productMixClaims`）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA12-1 | “按单位约束资源边际贡献（而非单位边际贡献）从高到低排序生产” / “Ranked by contribution per hour, not by unit contribution”；出站 “Products are ranked by `contributionPerHour`…” | 出站 + 演示 | 无条件（`demo-ai-product-mix.ts:27`；`product-mix.ts:66–67`） | 不可能 | 不可能 | 不可能 | 可能（产能不构成约束，需求全满足） | P2 |
| MA12-2 | 出站 “a product with `negativeMargin` is not produced”；演示 “单位边际贡献不为正、不生产的产品” | 出站 + 演示 | `negativeMargin` = 贡献 ≤ 0 | 不可能 | 不可能 | 可能（单价 = 单位变动成本） | 不可能 | P2 |
| MA12-3 | “下一产品每小时…约 X（近似），多一小时实际增加 Y” / “正边际贡献的产品需求已全部满足，再多一小时实际增加 0.00 元” | 演示 | `nextContributionPerHour` null 与否（`:51–62`） | 不可能 | 可能（需求全满足 → null） | 可能（多一小时增量 0） | 不可能 | N（已区分） |
| MA12-4 | “整数产量下按资源排序不一定最优…” | 演示 + 页面 `:190` | `productMixClaims.rankingNotOptimal`（< 0） | 不可能 | 不可能 | 可能（差额 0） | 不可能 | N（共享事实） |

**复现与判据**

- **MA12-1**
  - 输入 `allDemandMet`（`core/src/textbook/ma12-product-mix.ts:113`，产能 3000，闲置 1100）。
  - 演示中：“按单位约束资源边际贡献（而非单位边际贡献）从高到低排序生产：C 插线板 500、A 台灯 300、B 风扇 150；…闲置产能 1100.00 小时。…差额 0.00 元。”
  - 演示英：“Ranked by contribution per hour, not by unit contribution: C 插线板 500, A 台灯 300, B 风扇 150; … idle 1100.00 hours.”
  - 判据：产能不构成约束时，机器小时不是约束资源，排序不影响产量和利润（两种排序差额 0）。正确解释是“资源充足，所有正边际产品按需求生产，排序规则不起作用”（教材该对照注释 `:112`；OpenStax MA ch.10 约束资源只在资源稀缺时适用）。现行文本把排序当作产量的原因，属于 P2。
- **MA12-2**
  - 输入：基础样例加 “E 零毛利”（单价 30.00 = 单位变动成本 30.00），label “MA-12 custom zero-margin product”。
  - 演示中：“单位边际贡献不为正、不生产的产品：E 零毛利。”
  - 演示英：“Not produced, as the unit contribution is not positive: E 零毛利.”（真）
  - 出站实际（固定）：“a product with `negativeMargin` is not produced”。context 中 E 的 `negativeMargin: true`，模型会把零边际贡献说成“负”。
  - 判据：
    - 零边际贡献的产品生产与否对利润无影响（无差别），不是亏损品。
    - 负边际贡献的产品每生产一件都亏（教材 `negativeMargin` 对照 `:145`）。
  - 两态的教学解释不同。演示已用“不为正”合并，出站没有交代 ≤ 0 的含义，属于 P2。
- **MA12-3**
  - 输入 `allDemandMet`：演示中“正边际贡献的产品需求已全部满足，再多一小时实际增加 0.00 元。”
  - 输入样例：演示中“下一产品每小时边际贡献约 20.00 元（近似），多一小时实际增加 0.00 元。”
  - 两者为真，枚举区分。
- **MA12-4**
  - 输入 `approximationNotIncrement`（`:196`，差额 0.00）：演示中“按单位边际贡献排序的对照利润为 9.00 元，差额 0.00 元。”，无“不一定最优”句。
  - 输入 `rankingNotOptimal`（`:164`）：演示中“差额 -2.00 元。整数产量下按资源排序不一定最优…”
  - 判据：差额 0 时两种排序利润相同，照引 0.00 即为完整解释，与正差额一样不需要额外论断。

---

#### MA-13 投资中心 · `investmentCenter`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/investment-center.ts:63–74`，含以下内容：
  - byRoi 在 “not below” 时接受；byResidualIncome 在 “not negative” 时接受。
  - `:70` “If `decision.goalConflict` is true, say the two measures disagree and in which direction”。
  - `:70–71` “When `project` is null, describe only the current centre”。

  claims 钩子无。
- 判定：`decide`（`core/src/contracts/investment-center-figures.ts:99`）：ROI 接受后 ≥ 现在则接受，项目 RI ≥ 0 则接受，`goalConflict` = 两者不同。半填项目被拒（`core/src/contracts/investment-center.ts:110`，`project_incomplete`）。
- 演示：`infra/src/demo-ai-investment-center.ts`，各段位置如下：
  - `projectSentence` `:25–31`
  - `conflictSentence` `:34–43`（反向 `:38`，正向 `:41`）
  - `filled` `:45–53`
  - 原理 `:69`
- 页面判定位置：`web/src/management/investment-center-decisions.tsx:67–92`（共用 `decide` 的 `decision`）。`:70` 依 `projectGains` 在 conflictGain / conflictEven 之间选择；`investment-center-labels.ts:73–74` 的 conflictEven 写作“刚好达到公司要求…按剩余收益规则接受”。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA13-1 | “按投资报酬率：接受/拒绝；按剩余收益：接受/拒绝” | 出站 + 演示 + 页面 | `decide`，相等即接受 | 不可能 | 不可能 | 可能（ROI 相等；RI = 0） | 不可能 | N（共享事实） |
| MA13-2 | 正向冲突：“项目报酬率不低于公司要求的 r%，但低于本中心现在的报酬率，按投资报酬率考核的经理会拒绝它，这就是目标不一致” / “…would turn it down: goal incongruence” | 演示 | `goalConflict` 且 byRoi 拒绝（`:41`） | 不可能 | 不可能 | 可能（项目 RI = 0） | 不可能 | P2 |
| MA13-3 | 反向冲突：“项目报酬率低于公司要求…但不低于本中心现在的报酬率，…会接受一个对公司不利的项目” | 演示 | `goalConflict` 且 byRoi 接受（`:38`） | 不可能 | 不可能 | 可能（项目 ROI = 现在 ROI） | 不可能 | N（共享事实） |
| MA13-4 | 无项目：出站 “When `project` is null, describe only the current centre”；演示只说本中心 | 出站 + 演示 + 页面 `:66` | `project` null / `decision` null | 可能（项目未填） | 不可能 | 不可能 | 可能（无项目可比） | N（已区分） |

**复现与判据**

- **MA13-1**
  - 输入 `roiEqual`（`core/src/textbook/ma13-investment-center.ts:116`）：演示中“项目投资报酬率 20.00%…接受后投资报酬率为 20.00%。按投资报酬率：接受；按剩余收益：接受。”
  - 输入 `residualIncomeZero`（`:126`）：演示中“项目剩余收益 0.00 元…按剩余收益：接受。”
  - 判据：教材对照注释 `:115` 写明 “equal, so ROI accepts”，`:124` 写明 “residual income exactly 0, so RI accepts”；指令和演示原理“恰好等于时不变”也一致。相等时“不降低即接受”的约定与严格大于时的含义相同。
- **MA13-2**
  - 输入 `residualIncomeZero`。
  - 演示中：“按投资报酬率：拒绝；按剩余收益：接受。两种指标给出相反的决定：项目报酬率不低于公司要求的 15.00%，但低于本中心现在的报酬率，按投资报酬率考核的经理会拒绝它，这就是目标不一致。”
  - 演示英：“…the project earns at least the company's required 15.00% but less than the centre's ROI now, so a manager judged by ROI would turn it down: goal incongruence.”
  - 判据：文字本身不假（“不低于”含等于，`goalConflict` 为真）。但精确相等时项目剩余收益为 0，公司对此项目无差别，经理拒绝它不损害公司。
  - 页面对此用 conflictEven 单独措辞：“项目报酬率 {project} 刚好达到公司要求 {required}，按剩余收益规则接受”（`investment-center-labels.ts:73–74`），区别于 conflictGain 的“高于公司要求…对公司有利”。演示自己的原理也说 RI“恰好等于时不变”。
  - 正确的教学解释多出“公司无差别、只是规则约定接受”的区分，属于 P2。
- **MA13-3**
  - 输入：label “MA-13 custom reverse tie”，`operatingIncome "100000.00"`, `projectInvestment "300000.00"`, `projectIncome "30000.00"`。
  - 演示中：“项目投资报酬率 10.00%，项目剩余收益 -15000.00 元；接受后投资报酬率为 10.00%。按投资报酬率：接受；按剩余收益：拒绝。…项目报酬率低于公司要求的 15.00%，但不低于本中心现在的报酬率，按投资报酬率考核的经理会接受一个对公司不利的项目。”
  - 演示英：“…but not less than the centre's ROI now, so a manager judged by ROI would accept a project that is bad for the company.”
  - 判据：项目 RI 为 -15000，对公司确实不利；“不低于”含相等，经理按规则接受，真。与 `reverseConflict` 对照（`:142`）同义。
- **MA13-4**
  - 输入 `lossNoProject`（`:135`）。
  - 演示中：“本中心现在的投资报酬率为 -5.00%（销售利润率 -2.50% × 资产周转率 2.00 次），剩余收益 -200000.00 元。”没有项目或决定句。
  - 半填项目（`projectIncomplete`）时，出站为 “[invalid: … project_incomplete]”，不会产生论断。
  - 页面 `investment-center-decisions.tsx:65–66` 显示 `center.noProject`。真。

---

#### MA-14 转移定价 · `transferPricing`

- 出站：固定指令 `core/src/application/ai-interpret-scopes/transfer-pricing.ts:54–66`，其中 `:62–63` 是 “If `goalConflict` is true, say a transfer good for the company does not happen at that price. The price only divides the company's gain between the two divisions.”。claims 钩子无。
- 判定：
  - `transferPricingClaims`（`core/src/contracts/transfer-pricing.ts:161`）的语气取值 gain / zero / loss / slightGain / slightLoss（`toneOf` `:150`）。
  - `range.exists`（`transfer-pricing-figures.ts:99`）定义为最低价 ≤ 最高价。
- 演示：`infra/src/demo-ai-transfer-pricing.ts`，各段位置如下：
  - `change` `:18–28`
  - `decision` `:36–46`
  - `rangeSentence` `:69–83`（`:76`）
  - 结尾句 `:96–97`
- 页面判定位置：`web/src/management/use-transfer-pricing.ts:83`（共用 `transferPricingClaims`）；目标不一致见 `transfer-pricing-methods.tsx:68`。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA14-1 | 利润“增加 / 持平 / 减少 / 按未舍入值略增/略减” | 演示 + 页面 | `toneOf`，5 值 | 不可能 | 可能（某方 0） | 可能（变化 0；舍入为 0） | 不可能 | N（已区分） |
| MA14-2 | 价格区间：“卖方可接受的最低价…买方可接受的最高价…”；无区间：“没有双方都能接受的价格，不转移对公司有利” | 演示 | `range.exists`（≤） | 不可能 | 不可能 | 可能（最低 = 最高） | 可能（最低 > 最高） | N（已区分） |
| MA14-3 | 持平时“双方接受，转移” / “both accept” | 演示 + 页面 | 卖方 ≥ 最低、买方 ≤ 最高接受 | 不可能 | 不可能 | 可能（`noIdle`） | 不可能 | N（共享事实） |
| MA14-4 | “买方拒绝，不转移：目标不一致” | 出站 + 演示 + 页面 `:68` | `goalConflict` | 不可能 | 不可能 | 可能（公司收益 0） | 可能（无区间） | N（已区分） |
| MA14-5 | 结尾：“转移价只在两个部门之间分配利润，不改变公司整体。”；出站 “The price only divides the company's gain between the two divisions.” | 出站 + 演示 | 无条件（`transfer-pricing.ts:63`；`demo-ai-transfer-pricing.ts:96–97`） | 不可能 | 不可能 | 可能（公司收益 0） | 可能（无区间，不转移） | P2 |

**复现与判据**

- **MA14-1**
  - 输入 `noIdle`（`core/src/textbook/ma14-transfer-pricing.ts:118`）：演示中“市价 50.00 元：卖方利润持平，买方利润持平”。
  - 输入 `hiddenLoss`：演示中“买方利润按未舍入值略减”。
  - 真，枚举区分。
- **MA14-2**
  - 输入 `noIdle`：演示中“卖方可接受的最低价 50.00 元…买方可接受的最高价 50.00 元（外购价）；内部转移使公司整体利润不变。”
  - 输入 `noRange`（`:129`）：演示中“最低价 50.00 元高于最高价 45.00 元，没有双方都能接受的价格，不转移对公司有利。”
  - 演示英：“…no price suits both divisions, and not transferring is better for the company.”
  - 真（公司收益 −50000）。
- **MA14-3**
  - 输入 `noIdle`。
  - 演示中：“市价 50.00 元：卖方利润持平，买方利润持平；双方接受，转移。…协商价 50.00 元：卖方利润持平，买方利润持平；双方接受，转移。”
  - 判据：教材对照期望 `market: method("50.00", zero, zero, both)`（`:122`）；“可接受的最低/最高价”按定义含端点，持平即可接受，与严格优于时的“接受”含义一致。
- **MA14-4**
  - 输入 `noIdle`：演示中“成本加成价 52.50 元：卖方利润增加 25000.00 元，买方利润减少 25000.00 元；买方拒绝，不转移。”，无“目标不一致”。
  - 输入基础样例：演示中“…买方拒绝，不转移：目标不一致。”
  - 对照注释 `:117`：“with nothing to gain that is no conflict”。真，已区分。
- **MA14-5**
  - 输入 `noRange`。
    - 演示中：“最低价 50.00 元高于最高价 45.00 元，没有双方都能接受的价格，不转移对公司有利。…转移价只在两个部门之间分配利润，不改变公司整体。”
    - 演示英：“…A transfer price only divides the profit between the divisions; it does not change the company's.”
    - 出站实际（固定）：“The price only divides the company's gain between the two divisions.”
  - 输入 `noIdle`（公司收益 0）：演示同一结尾句。
  - 判据：作为恒等式（若转移，公司变化与价格无关）不假。但这两个状态里没有可分配的收益：
    - 无区间（不适用）时，公司收益为负，正确结论是“不转移，价格问题不存在”（教材 `noRange` 注释 `:127–128`，`negotiated: null`）。
    - 收益为 0（精确相等）时，转移与否公司都不变。
  - 出站的 “divides the company's gain” 预设存在收益，演示的“分配利润”也预设存在收益。正确解释多出“无收益可分、无需定价”的区分，属于 P2。
  - 附注（不属于前提缺失状态）：基础样例出现“目标不一致”后紧接这句，与“价格使对公司有利的转移不发生”在字面上有张力，建议一并评估措辞。

---

#### MA-15 分批法 · `jobCosting`

- 出站：固定指令 `job-costing.ts:55–66`；claims 钩子：无（`:69–74`）。
- 判定：`effectOf`（`packages/core/src/contracts/job-costing-calc.ts:107–110`），由 `:127` 写入 `differenceEffect`，枚举 under / over / zero（类型在 `:21`）。
- 演示：`demo-ai-job-costing.ts`
  - `costsSentence` `:8–19`：在产句只在有在产订单时输出（`:15–18`）。
  - `differenceSentence` `:25–39`：zero 分支 `:28–31`。
  - 原理 `:52`、`:57`。
- 页面判定位置：`packages/web/src/management/job-costing-result.tsx:119`、`packages/web/src/costing-posting/posting-lines.tsx:31`（都用 `differenceEffect`）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA15-1 | “实际制造费用与已分配数相等，销售成本不调整 / 少分配…全部转入 / 多分配…冲减”；出站 “`differenceEffect` (under…; over…; zero: equal)” | 出站 `:59`、演示 `:25–39`、页面 | `effectOf`，under/over/zero | 不可能（`actualOverhead` 必填，`job-costing-schema.ts:15–21`） | 可能（预计与实际制造费用都为 0.00，分配率 0） | 可能（`exactlyApplied`） | 不可能（jobs 至少 1 个，`job-costing-schema.ts:15–21`） | N（已区分） |
| MA15-2 | “the whole difference closes to cost of goods sold” | 出站 `:62` | 无分支，固定句 | 不可能（同上） | 可能（同上，差额 0.00） | 可能（`exactlyApplied`） | 不可能 | P2 |
| MA15-3 | “Say that `workInProcess` (jobs in process) and `finishedGoods` (finished, unsold) stay on the balance sheet” | 出站 `:60–62` | 无分支，固定句（演示在 `:15–18` 按在产订单有无门控） | 不可能 | 不可能（状态字段必选） | 不可能 | 可能（全部订单 sold：无在产、无产成品） | P2 |

**复现与判据**

- **MA15-1**
  - 输入 `exactlyApplied`（`ma15-job-costing-contrasts.ts:31`）。演示中：“…实际制造费用与已分配数相等，销售成本不调整。”演示英：“…Actual overhead equals the overhead applied, so cost of goods sold is not adjusted.”
  - 输入“zero overhead”（预计 0.00、实际 0.00、全部 sold）。演示中：“预定分配率为每工时 0.0000 元，各订单已分配制造费用合计 0.00 元…实际制造费用与已分配数相等，销售成本不调整。”
  - 出站固定句把 zero 定义为 “equal”。页面也按同一枚举取 `costing.difference.zero`。
  - 判定：各状态都为真。精确相等与“从未产生”（0 = 0）都落在 zero，两者的教学说明相同：“无差额，销售成本不调整”（`exactlyApplied` 注释 `:30` “no difference, cost of goods sold unchanged”）。
- **MA15-2**
  - 输入 `exactlyApplied`。出站实际（固定指令）：“…stay on the balance sheet and only `costOfGoodsSold` is this period's expense; the whole difference closes to cost of goods sold.”
  - 这句在 0.00 差额下只是空真。按教学含义检验：
    - 差额非零时的正确说明是“少/多分配额按简化法全部转入（冲减）销售成本”（演示 `:32–38`）。
    - 精确相等或从未产生时的正确说明是“没有差额可结转，销售成本不调整”（`ma15-job-costing-contrasts.ts:30`；演示 `:28–31`）。
  - 零差额多出了“无需调整”这一处理结论。出站固定句不区分，只是因为省略了这一点才碰巧为真，所以记 **P2**。
- **MA15-3**
  - 输入“exact tie, all sold”（实际 61,500.00，三单都 sold）。出站实际（固定指令）：“Say that `workInProcess` (jobs in process) and `finishedGoods` (finished, unsold) stay on the balance sheet…”
  - 演示中：“…调整前销售成本 182500.00 元。实际制造费用与已分配数相等，销售成本不调整。”演示没有在产句，因为 `:15–18` 门控了。
  - 按教学含义检验：
    - 有在产或产成品时，正确说明是“在产订单成本留在在产品、完工未售留在产成品，只有销售成本计入当期”（`allInProcess`，`ma15-job-costing-contrasts.ts:41–42`）。
    - 无在产、无产成品时，正确说明是“全部订单已售，成本全部进入本期销售成本，资产负债表上没有在产品或产成品”。
  - 后一状态多出“全部转入当期费用”的结论。出站固定句仍要求“说它们留在资产负债表上”（余额 0.00，空真），所以记 **P2**。

---

#### MA-16 变动成本法与完全成本法 · `variableCosting`

- 出站：固定指令 `variable-costing.ts:58–73`；claims 钩子：无（`:76–82`）。
- 判定：`directionOf`（`packages/core/src/contracts/variable-costing-figures.ts:53–56`），枚举 absorptionHigher / equal / variableHigher（类型在 `:8`）。两个金额门控字段是 `retainedCurrentFixed` 和 `releasedFixed`。
- 演示：`demo-ai-variable-costing.ts`
  - `profitSentence` `:11–24`：equal 分支在 `:17`。
  - `sourceSentences` `:34–48`：留存句 `:40`，释放句 `:45`，各自按金额 > 0 门控。
  - `differenceSentence` `:51–57`：equal 时不输出。
- 页面判定位置：`packages/web/src/management/variable-costing-result.tsx:78`（`direction`）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA16-1 | “两法利润相同 / the two are equal”；“完全成本法高 X”；出站 “State which profit is higher only from `direction`” | 出站 `:65–66`、演示 `:11–24`、页面 | `directionOf`，三值 | 不可能（各字段必填，`contracts/variable-costing.ts:38` 起） | 可能（F = 0 或无存货变动，`balanced`） | 可能（留存 = 释放 ≠ 0） | 可能（无期初存货，`balanced`） | N（已区分） |
| MA16-2 | “Say this period's overhead is **partly** deferred in ending inventory only when `retainedCurrentFixed` is above 0”；演示 “本期固定制造费用中有 X 元留在期末存货中” | 出站 `:66–67`、演示 `:40` | 金额门控 `retainedCurrentFixed > 0` | 不可能 | **可能**（本期产品一件也没售出：`salesUnits` = 0，或销量 ≤ 期初数量） | 不可能（不是比较） | 不可能 | **P1** |
| MA16-3 | “prior-period overhead in beginning inventory is released into cost of goods sold only when `releasedFixed` is above 0”；演示 “期初存货带来的上期固定制造费用 X 元在本期释放进销货成本” | 出站 `:67–68`、演示 `:45` | 金额门控 `releasedFixed > 0` | 不可能 | 可能（期初单位固定费用为 0，`noBeginningFixed`；一件未售，`nothingSold`） | 不可能 | 可能（期初数量 0，`not_applicable` 规则 `contracts/variable-costing.ts:85–88`） | N（已区分） |

**复现与判据**

- **MA16-1**
  - `balanced`（`ma16-variable-costing-contrasts.ts:31`，无期初、产销相等）演示中：“变动成本法利润 56000.00 元，完全成本法利润 56000.00 元，两法利润相同。存货中的固定制造费用：期初 0.00 元，期末 0.00 元。”
  - 自编“留存 = 释放 = 12000”（期初 1,000 件 × 12.00，产销都 10,000）演示中：“…两法利润相同。…本期固定制造费用中有 12000.00 元留在期末存货中，推迟到以后期间。期初存货带来的上期固定制造费用 12000.00 元在本期释放进销货成本。”
  - `nothingSold`（`ma16-variable-costing-beginning.ts:163`）演示英：“…the two are equal. Fixed overhead in inventory: 24.00 at the beginning, 24.00 at the end.”
  - 页面取 `variableCosting.direction.equal`：“本例两法利润相同：差额为 0.00。”
  - 判定：每个状态的三端文字都为真，并各自说明了来源（留存与释放各有门控），所以是已区分。
- **MA16-2**
  - 输入 `bothLayers`（`ma16-variable-costing-beginning.ts:66–67`：“Sell 1,000 of 2,000 old units; all 10,000 new units stay”）。
    - 本期 F = 120,000.00 全部留在期末存货，`retainedCurrentFixed` = 120000.00 > 0，出站门控打开，要模型说 “this period's overhead is partly deferred in ending inventory”。
    - 演示中：“本期固定制造费用中有 120000.00 元留在期末存货中，推迟到以后期间。”
  - 自编“nothing sold”（样例改 `salesUnits` "0"）同样：
    - 演示中：“完全成本法高 120000.00 元。…期末 120000.00 元。本期固定制造费用中有 120000.00 元留在期末存货中”。
    - 演示英：“120000.00 of this period's fixed overhead stays in ending inventory, deferred to later periods.”
  - 判定：
    - “部分（partly）递延”的前提是本期产品有一部分已售出、其固定费用已进入销货成本。这个前提从未产生（本期产品一件未售）。此时本期固定制造费用**全部**递延，出站要求的 “partly deferred” 是假话。
    - 演示用“中有 X 元”，X = F，为真。
    - 教材说明：本期产品全部留存时，本期固定制造费用全部随期末存货递延（`bothLayers` 期末 132,000 = 期初 24,000 中 12,000 + 本期 120,000）。
  - 出站一端在可能状态下为假，所以记 **P1**（出站）。
- **MA16-3**
  - `noBeginningFixed`（`ma16-variable-costing-beginning.ts:104`）演示中只有：“…两法利润相同。存货中的固定制造费用：期初 0.00 元，期末 0.00 元。”没有释放句。
  - `nothingSold` 同样没有释放句（期初 24.00 留在原处）。
  - `bothLayers` 释放 12000.00 时演示中：“期初存货带来的上期固定制造费用 12000.00 元在本期释放进销货成本。”为真。
  - 门控把“未释放”的各状态都排除在外，所以是已区分。

> 其余为方法陈述（先进先出、期初单位变动成本与本期相同的假设、`difference` = 留存 − 释放），无其他有条件论断。

---

#### MA-17 辅助生产费用分配 · `supportAllocation`

- 出站：固定指令 `support-allocation.ts:63–82`；claims 钩子：无（`:85–91`）。
- 判定：`supportAllocationShown`（`packages/core/src/contracts/support-allocation-calc.ts:124–152`）。
  - `mutualServices` 在 `:144`。
  - `same`（三个两两布尔）在 `:145–149`。
  - `ignoredBp` 在 `:49`。
- 演示：`demo-ai-support-allocation.ts`
  - `sameSentence` `:28–41`
  - `ignoredSentence` `:44–61`
  - `totalCostSentence` `:64–75`
  - `spreadSentence` `:78–93`
- 页面判定位置：`packages/web/src/management/support-allocation-steps.tsx:33`（`ignoredBp`）。`same` 与 `mutualServices`：页面不调用该判定。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA17-1 | “三种方法结果相同 / X与Y结果相同” | 出站 `:72–73`、演示 `:28–41` | `same.{directStep, stepReciprocal, directReciprocal}` 布尔 | 不可能（费用、比例必填，`contracts/support-allocation.ts:56–61`、`:81–82`） | 可能（费用全 0） | 可能（`noMutual`、`oneWay`） | 可能（无相互服务，`noMutual`） | N（已区分） |
| MA17-2 | “直接分配法忽略了辅助部门之间相互提供的服务 / The direct method ignores services between support departments” | 出站 `:73–74`、演示 `:44–61` | `mutualServices` | 不可能 | 可能（相互服务比例 > 0 但费用为 0.00） | 不可能 | 可能（无相互服务 → 不说） | N（共享事实） |
| MA17-3 | “顺序分配法中 S2 向已分配部门提供的 10.00% 被忽略” | 出站 `:74–75`、演示 `:44–61`、页面 | `ignoredBp > 0` | 不可能 | 可能（被忽略的待分配额为 0.00） | 不可能 | 可能（`ignoredBp` = 0 → 不说） | N（共享事实） |
| MA17-4 | “S1 的交互后总成本 X 元高于其原始费用 Y 元” | 出站 `:75–76`、演示 `:64–75` | 显示值 T > cost（T ≥ cost 恒成立） | 不可能 | 可能（cost 0.00） | 可能（`oneWay` S1；`shownEqual`） | 可能（不接受服务 → T = cost） | N（已区分） |
| MA17-5 | “三种方法差异最大的是 P1、P2，相差 X 元” | 出站 `:76–78`、演示 `:78–93` | 差距 > 0，列出并列 | 不可能 | 可能 | 可能（差距 0 → 不说，`noMutual`） | 不可能 | N（已区分） |

**复现与判据**

- **MA17-1**
  - `noMutual`（`ma17-support-allocation-contrasts.ts:50`）演示中：“…三种方法结果相同。”
  - `oneWay`（`:144`）演示英：“Step-down and reciprocal give the same result.”
  - 自编“两项费用都 0.00”演示中：“直接分配法：P1 0.00 元，P2 0.00 元；…三种方法结果相同。”
  - 都为真，是 `same` 的直接取值，未相同时不说。所以是已区分。
- **MA17-2**
  - 自编“两项费用都 0.00、相互服务 20%/10%”演示中：“…三种方法结果相同。直接分配法忽略了辅助部门之间相互提供的服务。”英：“All three methods give the same result. The direct method ignores services between support departments.”
  - 教学含义检验：
    - 费用非零时，正确说明是“直接分配法不考虑辅助部门间的相互服务”（任务样例；演示原理 `:96` 起）。
    - 费用为 0 时，正确说明相同：方法仍然忽略这些服务比例，只是没有金额。同句之前的“三种方法结果相同”已经给出金额上的后果。
  - 后续文字（原理段）不需要因状态而改写，所以记 **N（共享事实）**。
  - `noMutual` 时不输出，为真。
- **MA17-3**
  - 同一输入演示中：“顺序分配法中 S2 向已分配部门提供的 10.00% 被忽略。”页面 `support-allocation-steps.tsx:33` 列出同一 `ignoredBp`。
  - 教学含义检验：说的是被忽略的服务**比例**，而这个比例在两种状态下都存在。
    - 待分配额非零时，正确说明是“该比例对应的服务不再分回已分配部门”。
    - 待分配额为 0 时，正确说明相同。
  - 所以记 **N（共享事实）**。
- **MA17-4**
  - 自编“maintenance 0.00”演示中：“S1 的交互后总成本 4081.63 元高于其原始费用 0.00 元。”为真。
  - `oneWay` 中 S1 不接受服务（T = cost），演示没有 S1 句，只有：“S2 的交互后总成本 52000.00 元高于其原始费用 40000.00 元。”
  - `shownEqual`（`:204`）显示相等时也不说。
  - 门控把精确相等排除在外，所以是已区分。
- **MA17-5**
  - `noMutual` 演示里没有“差异最大”句。样例演示中：“三种方法差异最大的是 P1、P2，相差 2166.67 元。”
  - 差距为 0 时不说，所以是已区分。

---

#### MA-18 联产品成本分配与加工决策 · `jointProducts`

- 出站：固定指令 `joint-products.ts:72–90`；claims 钩子：无（`:93–99`）。
- 判定：`jointProductsShown`（`packages/core/src/contracts/joint-products-calc.ts:110–137`）。
  - `same` 在 `:125–129`。
  - `decisions[].choice` 由 `choiceOf` 给出（`:81–82`），三值 process / sell / indifferent。
- 演示：`demo-ai-joint-products.ts`
  - `sameSentence` `:24–37`
  - `causeSentence` `:40–53`
  - `decisionSentence` `:56–68`：indifferent 在 `:62`。
  - `decisionsSentence` `:71–77`：“已经发生”在 `:75`。
  - 原理 `:79–99`
- 页面判定位置：`packages/web/src/management/joint-products-result.tsx:101`（决策为空时）、`:121–129`（`choice`）。`same`：页面不调用该判定。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA18-1 | “三种方法结果相同 / X与Y结果相同” | 出站 `:79–80`、演示 `:24–37` | `same` 三个布尔 | 不可能（必填，`contracts/joint-products.ts:61–65`、`:119`） | 可能（联合成本 0.00） | 可能（`allSame`、`indifferent`） | 不可能（产品至少 2 个，`MIN_PRODUCTS` `contracts/joint-products.ts:16`） | N（已区分） |
| MA18-2 | “差异来自各产品单价不同 / 进一步加工改变了产品的价值” | 出站 `:80–82`、演示 `:40–53` | `same.physicalSales` / `same.salesNrv` 为 false | 不可能 | 可能（联合成本 0 → same 全真 → 不说） | 可能（`indifferent`：salesNrv 真 → 不说） | 可能（无加工 → salesNrv 真 → 不说） | N（已区分） |
| MA18-3 | “应进一步加工 / 分离点出售 / 加工与否无差别，增量为 0.00 元” | 出站 `:82–85`、演示 `:56–68`、页面 | `choiceOf`，三值 | 不可能 | 不可能 | 可能（`indifferent`） | 可能（无 `further` → decisions 空 → 不说，页面显示 `joint.noDecision`） | N（已区分） |
| MA18-4 | “联合成本在分离点之前已经发生，加工与否都不改变它，所以联合成本与加工决策无关 / The joint cost is incurred before split-off whatever is decided…”；出站 “`jointCost` was incurred before the split-off point”“because it is incurred either way” | 出站 `:74`、`:85–86`、演示 `:75`（英 `:76`） | `decisions` 非空（出站 `:85`）；“incurred”无条件 | 不可能 | **可能**（`jointCost` "0.00"，最小 0：`contracts/joint-products.ts:61–65`） | 不可能 | 可能（decisions 空 → 不说） | **P1** |

**复现与判据**

- **MA18-1**
  - `allSame`（`ma18-joint-products-contrasts.ts:81`）演示中：“…三种方法结果相同。”
  - `indifferent`（`:125`）演示英：“Sales value and net realisable value give the same result.”
  - 自编“jointCost 0.00”演示中：“每种方法分配的合计都等于联合成本 0.00 元。三种方法结果相同。”
  - 都为真，所以是已区分。
- **MA18-2**
  - 样例演示中：“实物数量法与分离点售价法的差异来自各产品单价不同。分离点售价法与可变现净值法的差异来自进一步加工改变了产品的价值。”
  - `indifferent` 时只有前一句（salesNrv 相同，后一句不说）。`allSame` 两句都不说。
  - 单价相同时，售价按数量成比例，分配完全一致，所以 false 只能由单价不同造成。
  - 结论：已区分。
- **MA18-3**
  - `indifferent` 演示中：“J1 加工与否无差别，增量为 0.00 元。”英：“For J1, processing further makes no difference (increment 0.00).”
  - 自编“jointCost 0、无加工”时，演示里没有决策句和无关性句。页面 `:101` 显示无决策。
  - 精确相等有单独的 indifferent，所以是已区分。
- **MA18-4**
  - 输入自编“jointCost 0 with further processing”（样例改 `jointCost` "0.00"）。
    - 演示中：“每种方法分配的合计都等于联合成本 0.00 元。三种方法结果相同。J1 进一步加工可多得 18000.00 元，应进一步加工。联合成本在分离点之前已经发生，加工与否都不改变它，所以联合成本与加工决策无关。”
    - 演示英：“…Processing J1 further earns 18000.00 more. The joint cost is incurred before split-off whatever is decided, so it is irrelevant to the processing decision.”
    - 出站实际（固定指令）：“`jointCost` was incurred before the split-off point. … Say the joint cost is irrelevant to the processing decision only when `decisions` is not empty, because it is incurred either way.”
  - 判定：
    - 联合成本从未产生（0.00），“已经发生 / was incurred”和“because it is incurred either way”是无依据的存在论断，与 FA-19“已摊完”同型。
    - 正确说明是“本例没有联合成本，是否加工只看增量收入减增量成本 18,000.00”。
  - 出站和演示两端都为无依据，所以记 **P1**。
  - 演示原理段 `:82`“联合成本在分离点之前发生，要分配到各联产品”是方法定义，不单列。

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
- 页面判定位置：`packages/web/src/management/cash-budget-result.tsx:99`（`allRepaid`、`noBorrowing`）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA19-1 | “Borrows in quarters N, each below the minimum before financing / 融资前余额低于最低现金余额…借入” | 钩子 `:91–92`、演示 `:16–33` | `borrowedIn`（严格低于才借，`contracts/cash-budget-loans.ts:89–93`） | 不可能（各项必填，`contracts/cash-budget.ts:100–114`） | 可能（全年不借 → 不说） | 可能（恰在最低余额：`atMinimumNoDebt`） | 不可能 | N（已区分） |
| MA19-2 | “Repays principal with its interest in quarters N / 还本 X 元、付息 Y 元” | 钩子 `:93–94`、演示 `:36–52` | `repaidIn` | 不可能 | 可能（利率 0：利息从未产生；`rateIssue` 允许 0，`contracts/cash-budget.ts:86–96`、`:113`） | 可能（恰在最低余额且有借款：`atMinimumWithDebt` 第 3 季不还） | 可能（不借 → 不说） | P2 |
| MA19-3 | “Repays from more than one loan, earliest first, in quarters N” | 钩子 `:95–96`、演示 `:46` | `acrossLoans` | 不可能 | 可能（只有一笔 → 不说） | 不可能 | 可能 | N（已区分） |
| MA19-4 | “Nothing needs to be borrowed this year / 全年无需借款”；“Every loan is repaid by year end / 借款已全部还清” | 钩子 `:97–98`、演示 `:55–70`、页面 | `noBorrowing`、`allRepaid` 分字段 | 不可能 | 可能（`noBorrowing`） | 可能（`atMinimumNoDebt`） | 可能 | N（已区分） |
| MA19-5 | “Some principal is still owed at year end; its accrued interest is not yet paid and is not taken from cash / 年末仍有未还本金，应计利息尚未支付、未计入现金” + 原理“未还借款的应计利息是负债，还款时才付现” | 钩子 `:99–100`、演示 `:80–81`、`:89` | `owedAtYearEnd` | 不可能 | **可能**（利率 0：应计利息从未产生） | 不可能 | 可能（无余额 → 不说） | **P1** |
| MA19-6 | 固定指令答题顺序 “which quarter falls below `input.minimumCash` before financing and how much it borrows, then when principal and interest are repaid” | 出站 `:76–78` | 由钩子补充 `noBorrowing` | 不可能 | 可能（`noBorrowing`） | 可能（`atMinimumNoDebt`） | 可能 | N（已区分） |

**复现与判据**

- **MA19-1**
  - `atMinimumNoDebt`（`ma19-cash-budget-contrasts.ts:164`）钩子实际：“Claims allowed for this result: Nothing needs to be borrowed this year.”演示中：“全年无需借款。年末现金 385000.00 元。”
  - `atMinimumWithDebt`（`:186`）钩子实际：“Borrows in quarters 2, each below the minimum before financing.”第 3 季恰在最低余额，不列入。
  - 都为真（教材：低于最低余额才融资，`:163` 注释）。
- **MA19-2**
  - 自编“样例改 `interestRate` "0"”。
    - 钩子实际：“…Repays principal with its interest in quarters 3, 4. Every loan is repaid by year end.”
    - 演示中：“第 3 季还本 110000.00 元、付息 0.00 元；第 4 季还本 40000.00 元、付息 0.00 元。”
    - 演示英：“Q3 110000.00 principal + 0.00 interest”。
  - `atMinimumWithDebt` 演示中：“第 4 季还本 100000.00 元、付息 3000.00 元”，第 3 季（恰在最低余额）不还，为真。
  - 教学含义检验：
    - 利率 > 0 时，正确说明是“季末还本并付自借入季至还款季的利息”（样例，`ma19-cash-budget-contrasts.ts:35`）。
    - 利率 0 时，正确说明是“无息借款，只还本金，不付利息”。
  - 后者多出“无利息”的结论。钩子句 “with its interest” 与演示“付息 0.00 元”在金额上不假（演示明示 0.00），只是没有区分，所以记 **P2**。
- **MA19-3**
  - `twoLoans`（`:126`）钩子实际：“Repays from more than one loan, earliest first, in quarters 4.”为真。只有一笔借款时（样例）不说。
- **MA19-4**
  - `noBorrowing`（`:70`）：钩子只有 “Nothing needs to be borrowed this year.”，演示中只有“全年无需借款。”，没有“借款已全部还清”。
  - 样例：钩子 “Every loan is repaid by year end.”，演示中“借款已全部还清。”
  - 两种状态分开说明，与任务书第 3 步 P2 示意的“不合并”一致。页面 `cash-budget-result.tsx:99` 分别取用这两个字段。
- **MA19-5**
  - 输入自编“`owedAtYearEnd` 改 `interestRate` "0"”（`ma19-cash-budget-contrasts.ts:89` 的输入，利率 0）。
    - 钩子实际：“…Some principal is still owed at year end; its accrued interest is not yet paid and is not taken from cash.”
    - 演示中：“年末仍有未还本金，应计利息尚未支付、未计入现金：第 2 季借款 230000.00 元（利息 0.00 元）。”原理段追加“未还借款的应计利息是负债，还款时才付现。”
    - 演示英：“Still owed at year end, its accrued interest not yet paid and not in cash: Q2 loan 230000.00 (interest 0.00).”
  - 判定：
    - 零利率下应计利息从未产生，“应计利息尚未支付”“应计利息是负债”是无依据的存在论断（与 FA-19“已摊完”同型）。
    - 正确说明是“年末仍欠本金 230,000.00；无息借款没有应计利息”。
  - 钩子与演示（含原理段）两端都无依据，所以记 **P1**。
  - 有利息时（`atMinimumWithDebt` “第 2 季借款 50000.00 元（利息 1500.00 元）”）为真。
- **MA19-6**
  - `noBorrowing` 钩子尾部 “Claims allowed for this result: Nothing needs to be borrowed this year.” 紧随固定指令，而固定指令要求 “Say only the claims listed at the end of this instruction about borrowing, repaying and loans owed”。
  - 无借款状态有专门字段和专门句，演示中“全年无需借款。年末现金 415000.00 元。”为真。所以是已区分。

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
- 页面判定位置：`packages/web/src/management/use-economic-order-quantity.ts:63`（共用同一判定）。

| # | 论断（原文，中 / 英） | 端 | 判定来源与取值 | 未测试 | 从未产生 | 精确相等 | 不适用 | 分类 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MA20-1 | “The custom quantity costs the same a year to the cent.” | 钩子 `:94` | `customSameToTheCent`（`same`） | 不可能 | 不可能 | 可能（用例 10 `tieOther`） | 不可能 | F（#892 `a5b13d4`） |
| MA20-2 | “自定批量…多花 X 元 / 年成本相同（到分）/ 就是经济订货量” | 钩子 `:93–94`、演示 `:73–88`、页面 | `customComparison` none/equal/same/more | 可能（不填自定批量 → none → 不说） | 不可能 | 可能（`customAtQ` equal；`splitCents` same） | 可能（none） | N（已区分） |
| MA20-3 | “At `quantity` the ordering cost exactly equals the holding cost / 订货成本恰好等于储存成本” | 钩子 `:88`、演示 `:46–50` | `costsBalanced`（精确 2DK = Q²H） | 不可能 | 不可能 | 可能（样例真；`splitCents` 显示同为 0.03 但不等 → 不说） | 不可能 | N（已区分） |
| MA20-4 | “Q* is not a whole number…compared / The two neighbours cost exactly the same; the smaller is taken” | 钩子 `:85–87`、演示 `:23–34` | `starFractional`、`candidateTie` | 不可能 | 不可能 | 可能（`tie` 精确并列） | 可能（Q* 为整数 → 不说） | N（已区分） |
| MA20-5 | “The formula gives less than one unit, so one unit is ordered” | 钩子 `:84`、演示 `:23–26` | `belowOne`（2DK < H） | 不可能 | 不可能 | 可能（2DK = H → Q* = 1，不说） | 不可能 | N（已区分） |
| MA20-6 | “Safety stock adds X of holding cost… but does not change the order quantity” | 钩子 `:89–90`、演示 `:51–55` | `hasSafetyStock` | 不可能（必填，`contracts/economic-order-quantity.ts:90`） | 可能（安全库存 0） | 不可能 | 可能 | N（已区分） |
| MA20-7 | “The lead-time demand is not a whole number, so the reorder point rounds it up” | 钩子 `:91–92`、演示 `:64–68` | `leadDemandRoundedUp` | 不可能 | 可能（交货期 0） | 可能（整除） | 不可能 | N（已区分） |

**复现与判据**

- **MA20-1（F 复核）**
  - 输入 `tieOther`（`ma20-economic-order-quantity-contrasts.ts:232–239`，用例 10：Q = 10，自定 11，两者精确同为 21.00）。钩子实际：“…The two neighbours cost exactly the same; the smaller is taken. … The custom quantity costs the same a year to the cent.”
  - 在 294e22e 上只给出 “same to the cent” 这一句，没有否认精确相等的措辞，也没有同时出现 “costs … more”。它在精确相等时为真。
  - 演示中：“自定批量 11 件与经济订货量的年成本相同（到分）。”为真。
  - 已修，`a5b13d4`（#892 第三个提交 “the Copilot same-to-the-cent claim no longer denies exactness”）。
- **MA20-2**
  - `customAtQ`（`:160`）：钩子无自定批量句，演示中：“自定批量 600 件就是经济订货量。”
  - 自编“tie with custom 10（= Q）”演示中：“自定批量 10 件就是经济订货量。”
  - `splitCents`（`:217`）：钩子 “The custom quantity costs the same a year to the cent.”，演示中“自定批量 4 件与经济订货量的年成本相同（到分）。”
  - `orderMore`（`:241`）：钩子 “The custom quantity costs 200.00 more a year.”
  - 四个取值各有专门措辞，都为真，所以是已区分。
- **MA20-3**
  - `splitCents` 中订货、储存都显示 0.03，钩子没有 balanced 句（精确值 0.026 ≠ 0.025）。
  - `noLeadNoSafety`（`:130`）钩子：“At `quantity` the ordering cost exactly equals the holding cost.”为真。
  - 判定读精确事实，所以是已区分。
- **MA20-4**
  - `tie`（`:158`）钩子：“…The two neighbours cost exactly the same; the smaller is taken.”演示中：“两个相邻批量总成本相等，取较小的 Q。”
  - `neighbours`（`:89`）只有比较句，没有并列句。样例（Q* = 600 整数）两句都不说。
- **MA20-5**
  - `belowOne`（`:107`）钩子：“The formula gives less than one unit, so one unit is ordered.”演示中：“按公式不足 1 件，按 1 件订货。”
  - 样例不说。为真。
- **MA20-6**
  - `noLeadNoSafety`：钩子没有安全库存句，演示中只有数字引用“安全库存储存成本 0.00 元”“加安全库存 0 件”。
  - 样例钩子：“Safety stock adds 120.00 of holding cost a year but does not change the order quantity.”为真。
- **MA20-7**
  - `noLeadNoSafety`（交货期 0）、样例（整除 50）都不说。
  - `roundedUp`（`:141`）钩子：“The lead-time demand is not a whole number, so the reorder point rounds it up.”为真。

## 五、FA-19 演示端“已摊完”（第 4 步）

- 所核对 revision `294e22e` 已含 FA-19-FIX（#899，合并 SHA `294e22e`），按任务书记为**已修**（清单行 FA19-2）。
- 现措辞为“转股时无剩余利息调整 / no interest adjustment remains at conversion”（`packages/infra/src/demo-ai-bond-payable.ts:81`），在 `atMaturity`（恰好摊完）与 `couponAtMarket`（从未产生）两个状态下都为真。
- 重放 A7：`git grep -n -e "已摊完" -e "fully amortised" 294e22e -- packages/` 命中 1 处，即 `packages/core/src/textbook/fa19-bond-payable-contrasts.ts:38` 的代码注释，不是 ✦ 文本。基线 `c9970e3` 上为 3 处，`demo-ai-bond-payable.ts:81`、`:88` 两处已由 #899 去掉。
- 同一范围的 FA19-3（“差额 0.00 元摊销利息调整”）是另一处问题，仍可见，按 P1 记，不并入 FA-19-FIX。

## 六、拆分建议（S63）

后续任务书由 PO 写，决定号另行申领。每项不超过 6 个范围，P1、P2 不混；每个 P1 行恰好出现在一项中。

### P1（23 行，3 项）

| 建议 | 范围 | 论断行 | 预估改动端 |
| --- | --- | --- | --- |
| P1-甲 | FA-7、FA-9、FA-11、FA-13、FA-14、FA-15 | FA7-1、FA9-1、FA11-1、FA11-2、FA13-3、FA13-5、FA14-3、FA15-2、FA15-3（9 行） | 出站（FA-7、FA-11、FA-13 固定句）、演示 |
| P1-乙 | FA-19、FA-20、FA-23、FA-24、MA-2、MA-5 | FA19-3、FA20-1、FA23-1、FA24-2、MA2-1、MA5-1（6 行） | 出站、演示；判定函数（FA-23 “不变”的取值，MA-2 / MA-5 舍入前判定）；页面（MA-2、MA-5 共用判定） |
| P1-丙 | MA-8、MA-9、MA-10、MA-16、MA-18、MA-19 | MA8-1、MA8-2、MA8-3、MA9-3、MA10-2、MA16-2、MA18-4、MA19-5（8 行） | 出站（MA-10、MA-16、MA-18 固定句，MA-19 钩子）、演示 |

### P2（40 行，5 项；修与不修由 PO 在 S63 决定）

| 建议 | 范围 | 论断行 | 预估改动端 |
| --- | --- | --- | --- |
| P2-甲 | FA-6、FA-7、FA-8、FA-9、FA-10、FA-11 | FA6-1、FA7-2、FA7-4、FA8-1、FA8-2、FA9-2、FA10-2、FA10-3、FA10-4、FA11-3（10 行） | 出站、演示 |
| P2-乙 | FA-12、FA-13、FA-16、FA-17、FA-18、FA-20 | FA12-3、FA13-2、FA16-2、FA17-1、FA17-4、FA18-3、FA18-4、FA20-2、FA20-3（9 行） | 出站、演示 |
| P2-丙 | FA-23、FA-24、MA-1、MA-2、MA-5、MA-6 | FA23-2、FA24-3、FA24-4、FA24-6、MA1-1、MA1-2、MA2-2、MA5-2、MA6-1（9 行） | 出站（含 FA-24 钩子）、演示、页面（MA5-2） |
| P2-丁 | MA-7、MA-9、MA-10、MA-11、MA-12、MA-13 | MA7-2、MA9-6、MA10-3、MA11-2、MA11-3、MA12-1、MA12-2、MA13-2（8 行） | 出站、演示 |
| P2-戊 | MA-14、MA-15、MA-19 | MA14-5、MA15-2、MA15-3、MA19-2（4 行） | 出站（含 MA-19 钩子）、演示 |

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
