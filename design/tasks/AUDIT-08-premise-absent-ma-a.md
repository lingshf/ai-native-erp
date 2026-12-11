# AUDIT-08：P1-丁“前提不存在”修正（MA-8 … MA-13）

- 来源：[AUDIT-04 清单](AUDIT-04-inventory.md)（#901，main `142b9df`）第六节拆分建议 P1-丁，共 10 行：MA8-1、MA8-2、MA8-3、MA9-3、MA10-2、MA11-2、MA11-3、MA11-4、MA12-1、MA13-2。设计决定 D1158（PO 提议，TL 批准申领）。Backlog 位置见 [S62 · S63 候选 Backlog](S62.md#s63-候选-backlogaudit-04-拆分d1151)（D1151）。
- 基线：main `8db0966`。前缀 `web/`、`core/`、`infra/` 分别指 `packages/web/src/`、`packages/core/src/`、`packages/infra/src/`。开工时若行号已变，以新 main 上的位置为准，并在 PR 正文写明（规则 18）。
- 规则：S60 规则 23（论断只在一处判定）、规则 27；S61 规则 29–31（D1147）。分类口径沿用 D1150：P1 指某一端说出一个不存在的关系、事件、对象、原因或差额，且没有“当……时”之类的出口。
- 与 AUDIT-05（D1152）、AUDIT-06（D1154）、AUDIT-07（D1157）、AUDIT-09（D1155）没有共用的业务文件，可以并行。AUDIT-12 的 MA-9、MA-10、MA-12 行排在本任务之后（D1151 ②）。

## 来由

这 10 行的问题相同：✦ 演示回答、Copilot 出站固定句，以及 MA-13 的页面标题，都假定某个差别、成本或约束一定存在，没有按结果判断。在清单给出的反例输入下，这些说法是错的：

- **MA-8 分步成本**：没有月初在产品时，两种方法完全相同。演示仍说加权平均法“把月初在产品的成本也摊进了完工产品”“口径不同”“分法不同”“单位成本不同”。FIFO 不适用时，也仍说“两种方法”。
- **MA-9 特殊订单**：正常售价等于单位变动成本时，机会成本恰为 0，演示仍说它“是决定的关键”。
- **MA-10 自制或外购**、**MA-11 继续或停产**：分摊的共同固定成本为 0 时，出站和演示仍说完全成本“包含它”、它“停产后仍发生，转由其余产品承担”。MA-11 营业利润 ≥ 0 时，仍以“账面亏损不等于应停产”为理由。
- **MA-12 产品组合**：所有正边际贡献产品都能按需求生产时，资源没有限制产量。出站仍称“the constrained resource”，演示仍说按单位资源边际贡献排序来决定生产。
- **MA-13 投资中心**：项目剩余收益恰为 0 时，接受它不改变剩余收益（营业利润仍会增加）。演示仍说“这就是目标不一致”，页面冲突段的标题仍是“目标不一致”（方向句 `conflictEven` 已有出口，不改）。

**页面**：

- 只改 MA-13 冲突段的标题（清单 `AUDIT-04-inventory.md:1578`）。
- MA-8、MA-10、MA-11 页面上相关的静态文案（`process-costing-labels.ts:148`、`make-or-buy-labels.ts:78`、`keep-or-drop-labels.ts:69`）归 AUDIT-01 盘点，本任务不改。
- MA-9、MA-12 的页面不出相关论断，不改。

## 设计

### 1. 位置与做法

- 说法必须随结果变化时，优先读结果里已有的字段。MA-12 读 `totals.nextContributionPerHour`，MA-8 的 FIFO 是否适用读 `fifo.status`。
- 其余的新判定都放在该页 contracts 的 claims 函数中，与 AUDIT-02（D1144）的 `specialOrderClaims`、`productMixClaims` 同一形式。
  - MA-9、MA-10、MA-11 的金额都是整分，显示值就是精确值，claims 可以读结果字符串（同 `specialOrderClaims` 的注释）。
  - MA-8、MA-13 的数值可能不是整分，必须在**精确层**读输入计算，不读显示文本，不用 `Number`，不比较舍入后的金额。
- 判定位置固定，见下表；名称以检索表 S5 为准。
- 不新增 contracts 子路径（六个子路径都已登记、infra 已可导入），不改子路径登记的三处，不新增 ✦ 钩子。出站改写固定句，条件写成“when `字段` …”形式的出口。
- 演示只改下表点名的句子，其他 ✦ 措辞不动。

| 范围 | 判定（名称固定） | 出站 | 演示 | 页面 |
| --- | --- | --- | --- | --- |
| MA-8 `processCosting` | 新函数 `processCostingClaims(inputs)`（`core/contracts/process-costing-shown.ts`，经 `process-costing.ts` 导出），返回 `openingWip` 与 `allocation`，按精确值判定 | 不改（出站不含这些句子） | `infra/demo-ai-process-costing.ts:24–25`、`:55`、`:57`、`:60`、`:62`；`demoProcessCosting` 的参数从 `Pick<…, "result">` 扩为 `Pick<…, "inputs" \| "result">`（分派处已传入完整上下文，`demo-ai-interpret.ts:110`） | 不改 |
| MA-9 `specialOrder` | `SpecialOrderClaims` 新增 `zeroOpportunity`（`core/contracts/special-order.ts:129–142`） | 不改（钩子 `specialOrderClaimsInstruction` 不读新字段，逐字不变） | `infra/demo-ai-special-order.ts:45–47` | 不改 |
| MA-10 `makeOrBuy` | 新函数 `makeOrBuyClaims(result)`（`core/contracts/make-or-buy-shown.ts`，经 `make-or-buy.ts` 导出），返回 `fullCostGap` | 固定句 `ai-interpret-scopes/make-or-buy.ts:59–61` | `infra/demo-ai-make-or-buy.ts:50–54`（`fullCostPrinciple`，只在教学模式） | 不改 |
| MA-11 `keepOrDrop` | 新函数 `keepOrDropClaims(result)`（`core/contracts/keep-or-drop.ts`），返回 `operatingLoss` 与 `hasAllocatedCost` | 固定句 `ai-interpret-scopes/keep-or-drop.ts:58–60` | `infra/demo-ai-keep-or-drop.ts:18–21`（keep 分支末句）、`:32–36`（`allocatedPrinciple`） | 不改 |
| MA-12 `productMix` | 不新增；读已有 `totals.nextContributionPerHour` 与有无排名产品（`noneRanked`） | 固定句 `ai-interpret-scopes/product-mix.ts:65–67` | `infra/demo-ai-product-mix.ts:26–28`（`rankingClause`） | 不改 |
| MA-13 `investmentCenter` | 新函数 `investmentCenterClaims(inputs)`（`core/contracts/investment-center-figures.ts`，经 `investment-center.ts` 导出），返回 `projectBreaksEven`；页面的 `projectGains`（`use-investment-center.ts:62–64`）改为读它 | 不改（清单 MA-13 出站 `:70` 不在本行） | `infra/demo-ai-investment-center.ts:40–42`（`conflictSentence` 正向分支） | `web/src/management/investment-center-decisions.tsx:70`、`:89`；新增键 `center.measuresDisagree` |

### 2. 各行的判定与说法（规则 31：列出全部取值，每个取值一条反例）

反例输入写成对样例的改动，例如 `{...ma10MakeOrBuy.inputs, allocatedFixedCost:"0.00"}`；表中的“样例”指各页 `ma*` 教材样例。

| 行 | 判定字段与全部取值 | 每个取值的说法（中英同义） | 反例输入（每个取值一条） |
| --- | --- | --- | --- |
| MA8-1 | `openingWip`：`inputs.openingUnits` 的精确值 > 0 为 true，= 0 为 false。<br>（`openingUnits` 为 0 时，月初成本必须为 0，`process-costing.ts:88–89`，所以两种方法完全相同。）<br>只作用于 `completedSentence` 的最后一个分支（两种方法的完工产品平均单位成本都有值）；前两个分支不变 | **true**：zh 原句不变（只说口径不同，不说数字不同）；en 改为 “Cost per unit completed: A by weighted average and F by FIFO. FIFO's cost per equivalent unit, P, covers this month's costs only; F is measured differently, as it also spreads the opening work's cost over the units completed.”（去掉 “differs from”：两者可能精确相等）。<br>**false**：zh “完工产品平均单位成本：加权平均法 A 元，先进先出法 F 元。没有月初在产品，两种方法都只分配本月成本，先进先出法的约当产量单位成本 P 元就是完工产品的单位成本。”<br>en “Cost per unit completed: A by weighted average and F by FIFO. There is no opening work in process, so both methods share out only this month's costs, and FIFO's cost per equivalent unit, P, is the cost per unit completed.” | true：MA-8 样例（`openingUnits` 200）。<br>true 且两法单价相同：清单的精确持平输入（月初 100 件、完工率 50%、月初成本 1000/500、本月 9000/8500，投产 900、完工 800；FIFO 约当产量单位成本与完工产品平均单位成本都精确为 20.00），新英文句不再说两者不同。<br>false：清单输入 `{"openingUnits":"0","openingCompletion":"0","openingMaterials":"0","openingConversion":"0","unitsStarted":"1000","unitsCompleted":"800","endingCompletion":"50","currentMaterials":"20000.00","currentConversion":"18000.00"}`（40.00 / 40.00） |
| MA8-2 | `allocation`：<br>`fifoNotApplicable`：FIFO 不适用；<br>`same`：FIFO 适用，且两种方法的完工产品成本与月末在产品成本按**精确值**都相等；<br>`different`：其余情况。<br>不用 `difference` 的舍入字符串判定。结果无效（没有数字）时，演示只有一般说明，原句不变 | **different**：原句不变。<br>**same**：zh “两种方法分配的是同一笔总成本，本例在完工产品与月末在产品之间的分法也完全相同。”；en “Both methods share out the same total cost, and here they split it the same way between the units completed and the work still in process.”<br>**fifoNotApplicable**：zh “本月先进先出法不适用，只按加权平均法分配总成本。”；en “FIFO does not apply this month, so only the weighted-average method shares out the total cost.” | different：MA-8 样例（月末在产品 10380.00 与 10800.00）。<br>same：MA8-1 的 false 输入；精确持平输入；`ma8NoUnitsCompleted`（`core/textbook/ma8-process-costing.ts:156`）。<br>fifoNotApplicable：`ma8OpeningNotCompleted`（`:137`）。<br>舍入后相同但精确不等：开发构造一组输入，使 `difference` 两项都显示 0.00 但精确值不为 0，应判为 different，并在 PR 写明关键数；构造不出时在 PR 说明理由 |
| MA8-3 | 不判定，改用中性的条件说法（原理段是一般原理，全量改写） | zh 原理段末句“…单位成本只用本月成本除以本月约当产量，所以两种方法的单位成本不同。”改为“…单位成本只用本月成本除以本月约当产量。月初在产品的单位成本与本月不同时，两种方法的单位成本可能不同；没有月初在产品时，两者相同。”<br>en “…divides only this month's costs by this month's equivalent units, so the unit costs differ.” 改为 “…divides only this month's costs by this month's equivalent units. When the opening work's unit cost differs from this month's, the unit costs may differ; with no opening work, they are the same.” | 样例（新句）；MA8-1 的 false 输入（新句，不再与同一回答中的两个相等单价矛盾）；成本项目抵消的反例：月初成本改 1100/400、本月 9000/9500、完工 1000，加权平均法材料/加工单位成本 10.10/9.90，先进先出法 10.00/10.00，两种方法的**总**单位成本都是 20.00，说明为什么用“可能不同” |
| MA9-3 | `withinCapacity` 为 false 时，再按 `incremental.opportunityCost` 的整分值分三种：<br>**> 0**；<br>**= 0**（`zeroOpportunity` 为 true）；<br>**< 0**（已有 `negativeOpportunity`）。<br>`zeroOpportunity` 与已有两字段在同一函数中判定 | **> 0**：原句不变。<br>**= 0**：zh “订单超出剩余产能 S 件，挤占正常销售 D 件，但这些正常销售的边际贡献为 0，机会成本 0.00 元，不影响决定。”；en “The order goes beyond the spare capacity of S units and displaces D regular units, but they earn no contribution margin: the opportunity cost is 0.00 and does not affect the decision.”<br>**< 0**：zh “订单超出剩余产能 S 件，挤占正常销售 D 件；这些正常销售本身亏损，机会成本 X 元为负，挤占它们反而减少损失。”；en “The order goes beyond the spare capacity of S units and displaces D regular units, which were themselves loss-making: the opportunity cost of X is negative, so displacing them reduces the loss.”（与出站钩子 `special-order.ts:72` 一致） | > 0：MA-9 样例。<br>= 0：`{...ma9SpecialOrder.inputs, regularPrice:"180.00"}`（挤占 600 件，机会成本 0.00，差量利润 69000.00，接受）。<br>< 0：对照 `negativeMargin`（机会成本 −6000.00；开发按 main 上的实际名称与位置在 PR 写明） |
| MA10-2 | `fullCostGap`（读整分值，只判定**成本构成**，不判定金额大小）：<br>`allocated`：`fullCost.allocatedFixedCost` > 0；<br>`opportunityOnly`：分摊为 0，`make.opportunityCost` > 0；<br>`none`：两者都为 0，此时完全成本与自制的相关成本由相同的成本项目构成。<br>（完全成本 = 变动 + 可避免固定 + 分摊，`make-or-buy-shown.ts:55`；相关成本 = 变动 + 可避免固定 + 机会成本，`:52`。两者之差 = 分摊 − 机会成本：两项相等且都 > 0 时精确金额也相等，所以不能由“金额相等”推出“构成相同”，也不能由“构成相同”推出“可用单价决策”。）<br>**决策口径（与取值无关）**：决定只按整分的总额 `difference`（外购成本 − 自制相关成本）判断；输入的外购单价是精确整分（schema 限两位小数，`make-or-buy-shown.ts:53` 直接乘数量），但计算出的 `fullCost.unitCost` 与 `maximumPurchasePrice` 会舍入；任何单位金额的比较都不用于决策 | 演示（只在教学模式）：<br>**allocated**：原句不变。<br>**opportunityOnly**：zh “本例没有分摊的共同固定成本；完全单位成本 U 元不含闲置产能的机会成本 O 元，也不能直接与外购单价比较。”；en “ Here there is no allocated common fixed cost; the full unit cost of U leaves out the idle capacity's opportunity cost of O, so it cannot be compared directly with the purchase price either.”<br>**none**：zh “本例没有分摊的共同固定成本，闲置产能也没有其他收益，完全成本与自制的相关成本由相同的成本项目构成；但完全单位成本 U 元是舍入后的展示值，决定仍按总额差额 D 元，不用单价比较。”；en “ Here there is no allocated common fixed cost and the idle capacity earns nothing else, so the full cost is made of the same costs as the relevant cost of making; but the full unit cost of U is rounded for display, so the decision still follows the total difference of D, not a comparison of unit prices.”（D 为 `difference`）<br>出站全量改写 `:59–61` 中的 “`fullCost.allocatedFixedCost` is incurred either way and is irrelevant; `fullCost.unitCost` includes it, so never compare it with the purchase price.” 为 “`fullCost.unitCost` includes `fullCost.allocatedFixedCost`, which is incurred either way and is irrelevant, and leaves out `make.opportunityCost`. The purchase price is an exact input, but `fullCost.unitCost` and `maximumPurchasePrice` are computed and rounded for display: decide only from `difference`, the exact total, and never by comparing unit amounts, even when two shown unit amounts are equal.”（单一规则，不按取值分支，不再说“两者为 0 时相等”） | allocated：MA-10 样例。<br>allocated 且分摊 = 机会成本：`{...ma10MakeOrBuy.inputs, allocatedFixedCost:"30000.00"}`（与闲置收益 30000.00 相等，完全成本精确等于相关成本），仍走 allocated，原句为真（它讲构成，不讲金额）。<br>opportunityOnly：`{...ma10MakeOrBuy.inputs, allocatedFixedCost:"0.00"}`（单位 77.14，闲置收益 30000）。<br>none 且展示单价相同而决定为自制：`{...ma10MakeOrBuy.inputs, allocatedFixedCost:"0.00", idleCapacityIncome:"0.00", purchasePrice:"77.14"}`：页面两个单价都显示 77.14，自制相关成本 848500.00、外购 848540.00，`difference` 40.00，决定自制；none 句与出站句都不得暗示两单价相同即无差别 |
| MA11-2 | `operatingLoss`：`product.operatingProfit` 的整分值 < 0 为 true，≥ 0 为 false。只作用于 keep 分支 | **true**：原句不变（含“账面亏损不等于应停产。” / “A book loss does not by itself mean the product should be dropped.”）。<br>**false**：去掉这一句，keep 分支其余文字不变 | true：MA-11 样例（营业利润 −24437.50）。<br>false 且 > 0：`{...ma11KeepOrDrop.inputs, allocatedFixedCost:"0.00"}`（营业利润 50562.50，keep）。<br>false 且 = 0：`allocatedFixedCost:"50562.50"`（营业利润 0.00，keep） |
| MA11-3 | `hasAllocatedCost`：`product.allocatedFixedCost` 的整分值 > 0 为 true，= 0 为 false | **true**：原句不变。<br>**false**：zh “本例没有分摊的共同固定成本，营业利润等于专属利润 M 元。”；en “ Here there is no allocated common fixed cost, so the operating profit equals the segment margin of M.”（M 为 `product.segmentMargin`） | true：样例。<br>false：`allocatedFixedCost:"0.00"` |
| MA11-4 | 同 MA11-3（出站不读 claims，由模型按字段判断） | 出站全量改写 `:58–60` 中的 “The `allocatedFixedCost` is still incurred after dropping and moves to the other products, so a negative `operatingProfit` alone does not mean the product should be dropped.” 为 “When `allocatedFixedCost` is above 0, it is still incurred after dropping and moves to the other products, so a negative `operatingProfit` alone does not mean the product should be dropped; when it is 0, `operatingProfit` equals `segmentMargin`.” | 以说明生成测试断言新句原文为证；输入同 MA11-3 |
| MA12-1 | 已有字段，有排名产品时（非 `noneRanked`）分两种：<br>`totals.nextContributionPerHour` 不为 null：资源限制产量；<br>为 null：每种正边际贡献产品都满足需求，资源不限制产量（含产能恰好用完的情形，`product-mix-plan.ts:110–115`）。<br>无排名产品的分支不变 | 演示 `rankingClause`：<br>**不为 null**：原句不变。<br>**null**：zh “正边际贡献的产品都按需求全部生产，产能没有限制产量，排序不改变产量：PLAN”；en “Every product with a positive contribution is made to its full demand, so capacity limits nothing and the ranking changes no quantity: PLAN”。<br>出站全量改写 `:65–67` 为 “Interpret the product mix under one limited resource in `context.result` for a management accountant, in plain text only. Products with a positive margin are ranked by `contributionPerHour` (contribution per hour of the resource), not by `unitContribution`; a product with `negativeMargin` is not produced. When `totals.nextContributionPerHour` is null and some product is ranked, every product with a positive margin has its demand met, so the resource does not constrain the plan and the ranking changes no quantity; say so, and do not call the resource a constraint.” 其后各句不变 | 不为 null：MA-12 样例。<br>null 且有闲置：`allDemandMet`（`core/textbook/ma12-product-mix.ts:113`，闲置 1100）。<br>null 且产能恰好用完：`{...ma12ProductMix.inputs, capacity:"1900.00"}`（闲置 0）。<br>无排名：已有用例，原句不变 |
| MA13-2 | `projectBreaksEven`：有项目，且项目剩余收益的**精确值**（`exactInvestmentCenter(inputs).project.residualIncome`）等于 0 为 true；其余为 false（含无项目）。不读舍入后的 `residualIncome` 字符串（精确值可能是不足一分的小数）。<br>页面：`projectGains` 删除，`Shown` 改为 `projectBreaksEven`；方向句选择改为 `byRoi ? "conflictReverse" : projectBreaksEven ? "conflictEven" : "conflictGain"`。<br>注意：目前精确 RI < 0 且 byRoi 拒绝时两种决定一致，不进冲突段；正向冲突下精确 RI ≥ 0，所以 `!projectBreaksEven` 与原 `projectGains` 在冲突段内等价，方向句选择不变。开发在 PR 写明这一点，并以已有组件测试（`web/test/investment-center.test.tsx:130`）证明 | 只在 `goalConflict` 时适用：<br>**false**：页面标题“目标不一致” / “Goal incongruence”，演示原句不变。<br>**true**：页面标题改用新键 `center.measuresDisagree`“两种指标结论不同” / “The measures disagree”，方向句仍为 `conflictEven`（不改）；演示正向分支改为 zh “两种指标给出相反的决定：项目报酬率恰好等于公司要求的 r%，扣除资本的要求报酬后剩余收益为 0，接受它不改变剩余收益；按投资报酬率考核的经理会拒绝它，这不减少公司的剩余收益，不是目标不一致。”；en “The two measures disagree: the project earns exactly the company's required r%, so after the required return on its capital its residual income is 0 and accepting it leaves residual income unchanged; a manager judged by ROI would turn it down, which costs the company no residual income, so it is not goal incongruence.”（不得说“对公司利润没有影响”：接受后营业利润仍增加项目收益）<br>反向冲突（byRoi 接受）不变 | false（真冲突）：MA-13 样例。<br>true：`ma13Contrasts.residualIncomeZero`（`core/textbook/ma13-investment-center.ts:126`，项目报酬率 15.00 等于要求，剩余收益 0.00，byRoi 拒绝；接受后营业利润 200000.00 → 245000.00，要求报酬同增 45000.00，剩余收益不变）。<br>舍入为 0.00 但精确 > 0：`{...ma13Contrasts.residualIncomeZero.inputs, projectInvestment:"299999.99"}`（精确 RI = 45000.00 − 15% × 299999.99 = +0.0015 元，展示 0.00；byRoi 拒绝、byResidualIncome 接受），应为 false，标题仍为“目标不一致”，演示仍为原句 |

- 新判定的**开头注释**列出“字段 → 取值 → ✦ 句 → 出站句（→ 页面键）”的对应。MA-8、MA-13 写明“按精确值判定，不比较舍入后的数”；MA-9、MA-10、MA-11 写明“金额为整分，显示值即精确值”。
- MA-13：页面与演示都只调用 `investmentCenterClaims`，不各自重算 `residualIncome.n`。`use-investment-center.ts:62` 的注释同步更新。
- MA-9：`specialOrderClaimsInstruction` 不读 `zeroOpportunity`，出站文本逐字不变。

### 3. 行为不变

- 计算出的金额、决定与各页其他判定都不变。
- 各页样例的 ✦ 回答、出站文本与页面，除第 2 节的句子外逐字不变。PR 中对 6 个样例各贴一次改前 / 改后的回答 diff（中英）；MA-13 另贴 `residualIncomeZero` 下冲突段改前 / 改后截图。
- 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查原样通过。需要改预期的测试，在 PR 正文逐条列出“哪一句、哪个输入、改前、改后”。
- 若某个反例下出现清单未列的错句，记在 PR 正文，不在本任务修（P2 或另行立项），除非它与上表是同一句。

### 4. 测试

- 判定单测，每个取值至少一条：
  - `processCostingClaims`：`openingWip` 两值；`allocation` 三值，以及舍入后相同但精确不等；
  - `zeroOpportunity`：> 0、= 0、< 0；
  - `makeOrBuyClaims`：三值；
  - `keepOrDropClaims`：`operatingLoss` 两值（false 含 > 0 与 = 0），`hasAllocatedCost` 两值；
  - `investmentCenterClaims`：true、false（真冲突）、无项目，以及舍入为 0.00 但精确 > 0。
- 规则 31 的三端，每个取值一条反例：
  - ✦ 演示回答：中英各一次，**只断言被改的那一句**含或不含；
  - 出站：MA-10、MA-11、MA-12 断言改写后的固定句原文，以检索表 S2 为证；MA-9 断言钩子文本不变；
  - 页面：MA-13 在已有组件测试中断言新键（中英）在 `residualIncomeZero` 下出现，在样例下不出现、标题仍为 `center.conflict`。
- 优先加进已有测试文件：`packages/infra/test/demo-ai-{process-costing,special-order,make-or-buy,keep-or-drop,product-mix,investment-center}.test.ts`；`packages/core/test/application/` 下同名测试；`packages/web/test/investment-center.test.tsx`。
- 新测试文件各在 `scripts/test-shard-weights.json` 加一个键（`node scripts/ci.ts weights-check`）。

### 5. 检索表（规则 29）

PR 正文按编号逐行回应：原样贴出带 revision 与 pathspec 的完整命令，以及原始计数（改前取 `8db0966`，改后取最终 head）。检索未命中不能作为“不存在”的证据。

| # | 检索 | 命令（替换 `<rev>`） | 原因 |
| --- | --- | --- | --- |
| S1 | 被改的演示句 | `git grep -n -e "所以两种方法的单位成本不同" -e "so the unit costs differ" -e "只是在完工产品与月末在产品之间分法不同" -e "是决定的关键" -e "账面亏损不等于应停产" -e "包含它，不能直接与外购单价比较" -e "停产后仍发生" -e "从高到低排序生产" -e "这就是目标不一致" -e "covers this month's costs only and differs from" -e "对公司利润没有影响" <rev> -- packages/infra/src` | 改后：“所以两种方法的单位成本不同”“so the unit costs differ”“covers this month's costs only and differs from”“对公司利润没有影响”必须为 0；其余每条只能出现在第 2 节所列判定为“原句不变”的分支中，逐条贴出所在分支的条件 |
| S2 | 被改的出站句 | `git grep -n -e "includes it, so never compare it" -e "is still incurred after dropping" -e "constrained resource" -e "only when both are 0" <rev> -- packages/core/src/application` | 改后：“includes it, so never compare it”“constrained resource”“only when both are 0”必须为 0；“is still incurred after dropping”只能出现在改写后的条件句中，贴原文。页面静态文案中的 constrained resource（`product-mix-labels.ts`）归 AUDIT-01，不在本检索范围 |
| S3 | 有 `claims` 钩子的范围文件 | `git grep -l -E "^\s+claims[(:]" <rev> -- packages/core/src/application/ai-interpret-scopes` | 改前改后数目不变（本任务不新增钩子） |
| S4 | MA-13 的重复判定 | `git grep -n -e "projectGains" -e "residualIncome.n" <rev> -- packages/web/src packages/infra/src` | 改后：`projectGains` 必须为 0；`residualIncome.n` 在 `packages/web/src` 与 `packages/infra/src` 中必须为 0（只在 `investmentCenterClaims` 与 `decide` 中读） |
| S5 | 新判定的名称与位置 | `git grep -n -e "processCostingClaims" -e "zeroOpportunity" -e "makeOrBuyClaims" -e "fullCostGap" -e "keepOrDropClaims" -e "operatingLoss" -e "hasAllocatedCost" -e "investmentCenterClaims" -e "projectBreaksEven" -e "measuresDisagree" <rev> -- packages/core/src packages/web/src packages/infra/src` | 名称按第 1 节固定，不得改名。各判定只在第 1 节所列文件中定义，其他命中只能是读取，不得以别名（`as`）再导出，也不得在其他文件重新判定。确需改名时，先报 PO 改本表，再按新名检索 |

## 冲突域

- **专属**：
  - `core/contracts/process-costing{,-shown}.ts`、`core/contracts/special-order.ts`、`core/contracts/make-or-buy{,-shown}.ts`、`core/contracts/keep-or-drop.ts`、`core/contracts/investment-center{,-figures}.ts`（各加一个 claims 函数或字段及导出）；
  - `ai-interpret-scopes/{make-or-buy,keep-or-drop,product-mix}.ts`（固定句）；
  - `infra/demo-ai-{process-costing,special-order,make-or-buy,keep-or-drop,product-mix,investment-center}.ts`；
  - `web/src/management/{investment-center-decisions.tsx,use-investment-center.ts,investment-center-format.ts,InvestmentCenter.tsx,investment-center-labels.ts,investment-center-labels-en.ts}`（只加 `center.measuresDisagree` 一个键）；
  - 对应测试。
- **共用**：`scripts/test-shard-weights.json`（只追加）。
- **不改**：
  - 其余页面；各页“会计原理”面板与静态文案（AUDIT-01）；
  - 计算与决定；各结果 schema；
  - `specialOrderClaimsInstruction` 的文本；MA-13 出站；
  - 教材共享面（目录、路由枚举、导航、走查、样例与对照用例文件）；
  - `web/src/ai-interpret/`、`ai-interpret-scopes/registry.ts`、`calculator-instructions.ts`；contracts 子路径登记三处。
- 若在“不改”的文件上冲突，说明越界，停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 第 1 节的判定都在所列文件中；MA-8、MA-13 按精确值判定。没有新增子路径，没有新增钩子，结果 schema 不变 | diff |
| 2 | 10 行全部按第 2 节改：每个取值的说法与表一致，中英同义 | diff + 演示测试 |
| 3 | 出站：MA-10、MA-11、MA-12 的固定句按第 2 节改写；MA-9 钩子与 MA-8、MA-13 出站逐字不变 | diff + 说明生成测试 |
| 4 | 规则 31：第 2 节每个取值一条反例，✦ 中英与出站各断言一次，只断言被改的句子。MA-13 页面有组件测试。第 2 节反例列中的每个输入都要有自动化断言，含以下补充反例：<br>MA8-1 精确持平输入：两种单位成本都为 20.00，英文为新句；<br>MA8-3 成本项目抵消输入：加权平均法 10.10/9.90、先进先出法 10.00/10.00、两种总单位成本都是 20.00，原理段为新句；<br>MA10-2 `allocatedFixedCost:"30000.00"`：走 allocated，原句；`allocatedFixedCost:"0.00", idleCapacityIncome:"0.00", purchasePrice:"77.14"`：走 none，两个单位值都显示 77.14、`difference` 40.00、决定自制，none 句为新句；<br>MA13-2 `projectInvestment:"299999.99"`：`projectBreaksEven` 为 false，页面标题“目标不一致”，演示原句（组件测试 + 演示测试） | 测试 + PR 正文 |
| 5 | 行为不变：6 个样例的 ✦ 回答、出站文本与页面，除被改句外逐字不变，PR 贴改前 / 改后 diff。被改句分三类：<br>**全量改写**（对所有输入都换新句，样例也变）：MA8-3 演示原理段；MA8-1 最后一个分支的**英文**（true 与 false 两支都换新句，样例 `openingUnits` 200 走 true，英文为新句）；MA10-2、MA11-4、MA12-1 的出站固定句。<br>**分支改写，样例走保留原句的分支**（样例上逐字不变）：MA8-1 **中文**（样例为 true，中文原句不变）；MA8-2（样例为 different）；MA9-3（> 0）；MA10-2 演示（allocated）；MA11-2（营业利润为负）；MA11-3（分摊 > 0）；MA12-1 演示（不为 null）；MA13-2 演示与页面标题（真冲突）。<br>**分支改写，样例走改后的分支**：无 | PR 正文 + 测试 |
| 6 | 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查都通过，需要更新的预期逐条列出 | Full |
| 7 | 检索表 S1–S5 逐行回应，命令原样，附原始计数（规则 29）。S4 为 0 | PR 正文 |
| 8 | 每个新判定的每个取值至少一条单测；新测试文件有分片权重 | 单测 + `weights-check` |
| 9 | 首屏 **±0**。以下路由及其入口 chunk 允许增长（PO 估计值，变小同样允许）：投资中心（`InvestmentCenter`，判定函数与一个中英新键）各 **≤ +192 B**；特殊订单（`SpecialOrder`，页面调用的 `specialOrderClaims` 多一个字段）各 **≤ +64 B**。在 bundle-measure 中对每个路由同时传 `--route <key>=+N` 与 `--chunk <key>=+N`，`<key>` 取 bundle-measure 输出的 manifest 键。英文文案若在独立 chunk，按同一预算另传 `--chunk`。其余路由、chunk 与面板 **±0**：页面不调用的新 claims 函数应被摇树去除，否则停下报 PO；改动落进共享 chunk 时，同样停下报 PO。超出预算时停下，按规则 17 报 TL，不自行放宽；不得为凑预算缩短可见文案 | bundle-measure，最终 head 的 Linux 原始数据（规则 8） |
| 10 | 合并前在最终 head 手动触发 Full，且全绿 | Full run 链接 |
| 11 | **独立 QA**（✦ 回答与页面文案对用户可见）：在 Demo 窗口外、真实 Windows Chrome、演示账套中进行。<br>用每个取值的反例点 ✦ 取演示回答，中英各一次，核对改后的句子：MA-8 无月初在产品输入、`ma8OpeningNotCompleted` 与精确持平输入（英文为新句，不说两者不同）；MA-9 `regularPrice` 180；MA-10 `{...ma10MakeOrBuy.inputs, allocatedFixedCost:"0.00"}`（opportunityOnly）与 `{...ma10MakeOrBuy.inputs, allocatedFixedCost:"0.00", idleCapacityIncome:"0.00", purchasePrice:"77.14"}`（none，页面两个单位值都显示 77.14 而决定为自制）；MA-11 分摊 0 与 50562.50；MA-12 `allDemandMet`；MA-13 `residualIncomeZero`。<br>页面：MA-13 在 `residualIncomeZero` 下核对冲突段标题为“两种指标结论不同”；在样例与 `projectInvestment` 299999.99（剩余收益显示 0.00）下仍为“目标不一致”，中英各一次。<br>另用各页样例核对：分支改写的句子在样例上仍是原句（MA8-1 只核中文；英文为新句），MA-8 原理段已是新句（需开教学模式）。<br>MA8-3 成本项目抵消输入、MA10-2 `allocatedFixedCost` 30000.00 只以 AC4 的自动化测试为证，不要求 QA。<br>MA10-2、MA11-4、MA12-1 的出站只以说明生成测试为证，不要求 QA 取出站文本。证据为回答原文与截图 | QA 回执 |
| 12 | [S62 DoD](S62.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选。规则 13、14、20、21、24、26、30 不适用（不新增 ✦ 入口、页面、虚拟列表或状态改变操作，不改实时结果页），在 PR 中写明 | PR 正文 |

## 性能、可读性、R3

- 计算量：MA-8、MA-13 各多一次精确比较，其余为整分比较，可以忽略。
- 可读性：新判定的开头注释写明对应关系与判定口径。具名函数 ≤ 80 行、嵌套 ≤ 3（D940）。
- R3：需要（改变 6 个范围的 ✦ 回答、3 个范围的出站文本，以及 MA-13 页面的一个标题）。迁移：无。

## 不在范围

- 清单中的 P2 行：MA9-6、MA10-3、MA12-2，归 AUDIT-12。
- 其他 P1 项：AUDIT-05、AUDIT-06、AUDIT-07、AUDIT-09。
- MA-8、MA-10、MA-11 页面的静态文案（`process-costing-labels.ts:148`、`make-or-buy-labels.ts:78`、`keep-or-drop-labels.ts:69`），归 AUDIT-01。
- MA-13 出站（清单 `:70` 一行不在 P1-丁）。
- 页面“会计原理”面板，✦ 回答 `principles` 段中 MA8-3 以外的一般原理，判定口径之外的措辞润色。
- 发现清单事实与 main 不符时，停下报 PO（规则 18）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1158 | AUDIT-08（AUDIT-04 P1-丁）设计：<br>① 修 MA8-1、MA8-2、MA8-3、MA9-3、MA10-2、MA11-2、MA11-3、MA11-4、MA12-1、MA13-2 共 10 行。页面只改 MA-13 冲突段标题；MA-8、MA-10、MA-11 的页面静态文案归 AUDIT-01；<br>② 判定放在各页 contracts 的 claims 函数中：新增 `processCostingClaims`、`makeOrBuyClaims`、`keepOrDropClaims`、`investmentCenterClaims`，`SpecialOrderClaims` 加 `zeroOpportunity`；MA-12 读已有 `nextContributionPerHour`。MA-8、MA-13 按精确值判定；MA-9、MA-10、MA-11 的金额为整分，可读显示值；<br>③ MA-8：没有月初在产品时，说两种方法相同；按精确值区分 FIFO 不适用 / 分配相同 / 不同；原理段改为条件说法；<br>④ MA-9：机会成本为 0 时说不影响决定，为负时说被挤占的销售本身亏损；MA-10：区分有分摊、只有机会成本、两者皆无（此时两者成本构成相同；决策一律用精确总额差 `difference`，不比较显示的单位金额）；MA-11：只在营业利润为负时说“账面亏损不等于应停产”，分摊为 0 时说营业利润等于专属利润；<br>⑤ MA-12：资源不限制产量时，说排序不改变产量，出站不再称资源为约束；<br>⑥ MA-13：项目剩余收益精确为 0 时，演示不说目标不一致，页面标题改为“两种指标结论不同”；页面的 `projectGains` 改读同一判定；<br>⑦ 测试只断言被改的句子；规则 31 每个取值一条反例；<br>⑧ bundle：首屏 ±0，`InvestmentCenter` ≤ +192 B、`SpecialOrder` ≤ +64 B（路由与入口 chunk 各自，PO 估计），其余 ±0，超出即停下报 TL；需独立 QA | 设计（PO 提议） | AUDIT-04 清单（#901）第六节；D1144；D1150；D1151；S60 规则 23、27；S61 规则 29–31（D1147） |
