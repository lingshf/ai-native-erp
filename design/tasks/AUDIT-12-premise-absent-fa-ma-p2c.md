# AUDIT-12：P2-丙“前提不存在”修正（FA-24、MA-5、MA-6、MA-9、MA-10、MA-12）

- 来源：[AUDIT-04 清单](AUDIT-04-inventory.md)（#901）第六节拆分建议 P2-丙，共 7 行：FA24-3、FA24-4、MA5-2、MA6-1、MA9-6、MA10-3、MA12-2；另加 [AUDIT-07](AUDIT-07-premise-absent-fa-ma.md#不在范围) 转来的观察项：FA-24 页面计量基础标签 `prov.basis.midpoint`。设计决定 D1161（PO 提议，TL 批准申领）。Backlog 位置见 [S62 · S63 候选 Backlog](S62.md#s63-候选-backlogaudit-04-拆分d1151)（D1151）。
- 基线：main `2600ffd`（AUDIT-05…AUDIT-11 实现均已合并）。前缀 `web/`、`core/`、`infra/` 分别指 `packages/web/src/`、`packages/core/src/`、`packages/infra/src/`。开工时若行号已变，以新 main 上的位置为准，并在 PR 正文写明（规则 18）。
- 规则：S60 规则 23（论断只在一处判定）、规则 27；S61 规则 29–31（D1147）。分类口径沿用 D1150：P2 指一句话在每个状态下都为真，但至少一个状态下没有讲出该状态的教学区别（清单 `AUDIT-04-inventory.md:30`）。
- **开工顺序（D1151 ②）**：FA-24、MA-5 在 AUDIT-07 之后，MA-9、MA-10、MA-12 在 AUDIT-08 之后，均已满足；MA-6 无前置。一个 PR 完成，开发名额空出即可开工。
- 与其他任务：AUDIT-05…AUDIT-11 已全部合并，没有在途任务共用本任务的业务文件。AUDIT-07（D1157）已在 FA-24（`degenerateRange`）、MA-5（`roundingNote`）的同一批文件中改过句子；AUDIT-08（D1158）已在 MA-9（`zeroOpportunity`）、MA-10（`fullCostGap`）中加过判定。本任务在其结果上增改，不回退任何既有分支。

## 来由

这 7 行的句子本身都不假，但在“对象不存在”或“恰好相等”的状态下，学生读到的仍是一般情形的说法，看不出本例发生了什么：

- **FA24-3**：极小可能（不确认也不披露）时，钩子与演示仍说“最佳估计数 105000.00 元是各结果的期望值”，像是要计量一个最佳估计数。
- **FA24-4**：确认、折现期 > 0，但折现后账面金额按分舍入仍等于最佳估计数（利率为 0，或金额很小）时，既没有折现句也没有不折现句，学生看不出本例其实按现值计量。
- **观察项**：区间上下限相等时，页面计量基础一行仍显示“区间中点（区间内各点可能性相同）”。钩子与演示已由 AUDIT-07 按 `degenerateRange` 改为“金额确定”，页面这一行未改。
- **MA5-2**：固定制造费用产量差异、变动制造费用效率差异为“0.00（持平）”，可能是因为没有固定制造费用预算或分配率为 0（差异根本不存在），也可能是产量等于预算产量、工时等于标准工时（确实持平）。三端都只给“持平”，演示还说“产量差异只说明产能利用不足或超额”。
- **MA6-1**：出站固定句只要求“Say whether the project earns more than `discountRate` percent”。NPV 恰为 0 时项目恰好赚得折现率；内含报酬率不适用时没有报酬率可比；NPV 显示 0.00 时精确值仍可能为正或为负。
- **MA9-6**：演示无条件说“订单单价高于单位变动成本并不足以说明应当接受”，在单价等于或低于单位变动成本时前提不成立。
- **MA10-3**：演示的 `savingFromOpportunity`（`infra/demo-ai-make-or-buy.ts:12–14`）用严格大于；机会成本恰好等于外购节省时不说来源，而这时“扣除这笔收益后自制与外购成本相同”正是要讲的区别。
- **MA12-2**：`negativeMargin` 实为“单位边际贡献不为正”（`core/contracts/product-mix-plan.ts:143`，`<= 0n`），出站说 “a product with `negativeMargin` is not produced”，模型会把单位边际贡献为 0 的产品说成负毛利；演示也不区分为 0（生产与否不改变利润）与为负（每生产一件都减少利润）。

## 设计

### 1. 位置与做法

- 只在被点名的状态下**加一个分支**，一般情形的原句保留。MA6-1、MA12-2 的出站固定句对样例也会变，见第 3 节。
- 新判定按分、百万分之一或整数精确比较，不用 `Number`，也不比较字符串拼写。判定位置与名称固定，见下表与检索表 S5。
- 不新增 contracts 子路径，不改子路径登记的三处（新函数放在已有子路径的文件中）。新增两个 ✦ 钩子：`flexibleBudget`、`capitalBudget`（这两个范围此前没有钩子），因此本任务**允许改** `core/application/ai-interpret-scopes/registry.ts` 中这两个条目（只加 `claims`）。结果 schema 与出站上下文字段不变。
- 演示只改下表点名的句子，其他 ✦ 措辞不动。

| 范围 | 判定（名称固定） | 出站 | 演示 | 页面 |
| --- | --- | --- | --- | --- |
| FA-24 `provisions` | FA24-3 不新增字段，读已有 `classification`。FA24-4：`ProvisionClaims` 新增 `discountNoEffect`（`core/contracts/provisions-claims.ts:17–36`、`:42–64`） | 已有钩子：英文句子 `core/application/provisions.ts:49–52`（`basisSentence`）与 `:58–70`（`provisionsClaimSentences`）；固定句 `ai-interpret-scopes/provisions.ts:61–76` 不改 | `infra/demo-ai-provisions.ts:25–28`（`zhBasisSentence`）、`:31–44`（`zhClaimSentences`） | `web/src/provisions/provisions-result.tsx`：折现附注 `:61–80` 加 `discountNoEffect`；计量基础行 `:132` 读 `claims.degenerateRange`；标签 `provisions-labels.ts`、`provisions-labels-en.ts` 各新增 2 个键 |
| MA-5 `flexibleBudget` | 新增导出函数 `flexibleBudgetClaims(inputs)`，返回 `{ fixedVolumeReason, variableEfficiencyReason }`（`core/contracts/flexible-budget.ts`，与 `calculateFlexibleBudget` 相邻；只对有效输入调用） | 新钩子：`ai-interpret-scopes/flexible-budget.ts` 新增 `flexibleBudgetClaimsInstruction(claims)`；`registry.ts:180–185` 条目加 `claims`；固定句 `ai-interpret-instructions.ts:141–152` 不改 | `infra/demo-ai-flexible-budget.ts:62–77`（参数增加 `inputs`；`:67`/`:72` 的产量差异一般句按判定替换） | `web/src/management/flexible-budget-result.tsx`：`OverheadTable` 在 `:81–91` 的依据段后加附注段；`FlexibleBudgetTables` 增加 `inputs` 参数，由页面传入与结果同一组输入；标签 `flexible-budget-labels.ts` 中英各新增 4 个键 |
| MA-6 `capitalBudget` | 新增导出函数 `capitalBudgetClaims(inputs, result)`，返回 `{ npvAtRate, shownNpvRounded }`（`core/contracts/capital-budgeting.ts`，与 `npvExact` 相邻；只对有效结果调用） | 新钩子：`ai-interpret-scopes/capital-budget.ts` 新增 `capitalBudgetClaimsInstruction(claims, irrApplicable)`；`registry.ts:187–192` 条目加 `claims`；固定句 `ai-interpret-instructions.ts:157–158` 删去 “Say whether the project earns more than `context.inputs.discountRate` percent.” | 不改（`:56`/`:61` 的“NPV 为正说明…”是一般原理条件句） | 不改 |
| MA-9 `specialOrder` | `SpecialOrderClaims` 新增 `priceVsVariableCost`（`core/contracts/special-order.ts:133–151`） | 不改（钩子 `ai-interpret-scopes/special-order.ts:70` 不读新字段） | `infra/demo-ai-special-order.ts:83`/`:88` 的尾句按判定替换 | 不改文案（页面已读 `specialOrderClaims`，只因函数多一个字段而 bundle 增长，见 AC9） |
| MA-10 `makeOrBuy` | `MakeOrBuyClaims` 新增 `buySavingSource`（`core/contracts/make-or-buy-shown.ts:133–141`）；删除演示的 `savingFromOpportunity` | 不改 | `infra/demo-ai-make-or-buy.ts:12–28`（`buySentence` 改读 claims） | 不改（页面不读 `makeOrBuyClaims`） |
| MA-12 `productMix` | `ProductMixClaims` 新增 `notPositiveMargins`（`core/contracts/product-mix.ts:163–171`，与 `rankingNotOptimal` 并列） | 固定句 `ai-interpret-scopes/product-mix.ts:66–68` 改写 | `infra/demo-ai-product-mix.ts:48–55`（`notProducedSentence` 后追加） | 不改文案（页面已读 `productMixClaims`，只因函数多一个字段而 bundle 增长） |

### 2. 各行的判定与说法（规则 31：列出全部取值，每个取值一条反例）

反例中“自拟”的输入写在测试内；表中所列结果已由 PO 在 `2600ffd` 上按现有计算函数核对。开发如发现不符，停下报 PO，不自行换输入。

| 行 | 判定字段与全部取值 | 每个取值的说法（中英同义） | 反例输入（每个取值一条） |
| --- | --- | --- | --- |
| FA24-3 | 读已有 `classification`。<br>取值：`none`；`recognise`、`disclose` | **钩子与演示，`none`**：计量基础句（含 `degenerateRange` 分支）整句换为：“流出属于极小可能，无需计量最佳估计数；按页面口径算出的 {E} 元仅供参考。” / “As the outflow is remote, no best estimate needs to be measured; the {E} computed here is shown for reference only.”（IAS 37.86、CAS 13 第 14 条：极小可能不披露）。<br>**`recognise`、`disclose`**：原句不变（披露层级须披露财务影响估计，E 仍有意义） | `none`：`fa24Contrasts.noneAtFive`（`core/textbook/fa24-provisions-contrasts.ts:83`，5 %）；样例改 `likelihood: "0"`（自拟）。<br>`disclose`：`disclosedAtFifty`（`:74`），断言仍为期望值原句。<br>`recognise`：样例 |
| FA24-4 | `discountNoEffect` = 确认层、`years` 为正（整数精确比较，不用 `Number`）且 `hundredths(carrying) === hundredths(bestEstimate)` 时为 `{ carrying, firstYearInterest }`，否则 null。与 `discounted`（C < E）、`undiscounted`（years = 0）三者互斥。<br>取值：非 null；null | **钩子与演示，非 null**：“按现值计量，但折现后金额按分舍入仍等于最佳估计数：账面金额 {C} 元，第一年利息 {I} 元。” / “Measured at present value, but discounting does not change the amount at cent precision: the carrying amount is {C}, the same as the best estimate; the first year's interest is {I}.”<br>**页面，非 null**：折现表下附注，新键 `prov.note.discountNoEffect`，中英与上句同义（插值 `{carrying}`、`{interest}`）。<br>**null**：不出该句；`discounted`、`undiscounted` 两句不变 | 非 null：`zeroRate`（`:113`，C = E = 105000.00，利息 0.00）；`smallestMidpoint`（`:138`，C = E = 0.02，利息 0.00）；自拟 `mode: "single"`、`outcomes: [{ amount: "0.50", probability: "100" }]`、`years: "1"`、`rate: "1"`（其余同样例；C = E = 0.50，**利息 0.01**，证明“利息为 0”不是判定条件）。<br>null：样例（`discounted`）；`zeroYears`（`:114`，`undiscounted`）；`noneAtFive`（非确认层） |
| 观察项 | 读已有 `degenerateRange`。<br>取值：true；false | **页面，true**：计量基础行显示新键 `prov.basis.degenerate`：“区间上下限相等（金额确定）” / “Range ends equal (the amount is certain)”。<br>**false**：仍按 `prov.basis.${result.basis}`，`prov.basis.midpoint` 文案不变 | true：自拟 `mode: "range"`、`low: "100000.00"`、`high: "100000.00"`；另以 `low: "100000"` 拼写各断言一次。<br>false：`fa24Contrasts.midpoint`（`:89`） |
| MA5-2 | `flexibleBudgetClaims(inputs)`，按 `micros()` 精确比较：<br>`fixedVolumeReason`：`fixedOverheadBudget` 为 0 → `"noFixedOverhead"`（优先）；否则 `actualUnits` 等于 `budgetUnits` → `"volumeAsBudgeted"`；否则 null。<br>`variableEfficiencyReason`：`variableOverheadRate` 为 0 → `"noVariableRate"`（优先）；否则 `actualHours` 等于 `actualUnits × standardHoursPerUnit`（同一精度下的整数等式）→ `"hoursAsStandard"`；否则 null。<br>两个字段相互独立，可同时非 null。非 null 时对应差异精确为 0（`variance()` 判 `even`）；null 时差异可能非零，也可能因舍入显示 0.00（由已有 `roundingNote` 处理，D1157 的舍入说明不变）。<br>`volumeAsBudgeted` 只说明产量口径：按实际产量算的标准工时等于预算工时，**不**说明实际工时或产能按计划利用 | **钩子与页面用完整句（中英）**：<br>`noFixedOverhead`：“本例没有固定制造费用预算，产量差异为 0，与产能利用无关” / “With no fixed overhead budget, the volume variance is zero and says nothing about capacity use”<br>`volumeAsBudgeted`：“实际产量等于预算产量，固定制造费用产量差异为 0” / “Actual units equal budgeted units, so the fixed overhead volume variance is zero”<br>`noVariableRate`：“变动制造费用分配率为 0，无论工时多少效率差异都为 0” / “The variable overhead rate is zero, so the efficiency variance is zero whatever the hours”<br>`hoursAsStandard`：“实际工时等于实际产量的标准工时，效率差异为 0” / “Actual hours equal standard hours for actual output, so the efficiency variance is zero”<br>**演示用短句，合并为一句（不逐句追加）**：两者都为 null 时，结尾一般句“；固定制造费用产量差异只说明产能利用不足或超额，不是多花了钱。” / “ The fixed overhead volume variance only shows capacity used below or above plan; it is not extra spending.” 原样保留。否则该一般句**整句替换**为一句：<br>前半句（固定）：`noFixedOverhead` “无固定费用预算，产量差异为 0” / “No fixed overhead budget: zero volume variance”（说的是预算为 0，不说实际固定制造费用为 0）；`volumeAsBudgeted` “产量等于预算，产量差异为 0” / “Units equal budget, so volume variance is zero”；null “产量差异只反映产能，非多花钱” / “Volume variance shows capacity use, not spending”。<br>后半句（变动，非 null 才有，以“；” / “; ”相接）：`noVariableRate` “分配率为零，效率差异为 0” / “zero variable rate, so efficiency variance is zero”；`hoursAsStandard` “工时合标准，效率差异为 0” / “hours equal standard, so efficiency variance is zero”。<br>句末“。” / “.”；中文以“。”、英文以一个空格与前文衔接。<br>**D990（不变式）**：替换句连同衔接符的长度不超过被替换的一般句（英文 ≤ 107、中文 ≤ 31，UTF-16 计）。PO 实测 8 种组合英文 48–104、中文 16–31。因此任一输入的回答都不长于现行回答，本任务不会让任何输入新超 1200。开发不得加长短句、另加句子或逐句追加；改措辞须仍满足本不变式，否则停下报 PO。<br>**钩子**：每个非 null 理由出上述完整英文句；`noFixedOverhead` 另加 “Do not describe the fixed overhead volume variance as capacity used below or above plan.”；`volumeAsBudgeted` 另加 “Do not say actual hours or capacity were as planned.”；两者都为 null 时返回空串（样例出站逐字不变）。<br>**页面**：附注段列出非 null 理由（每个理由一条，用上述完整中英句），新键 `flexibleBudget.note.{noFixedOverhead,volumeAsBudgeted,noVariableRate,hoursAsStandard}`；都为 null 时不渲染该段 | 均以 MA-5 样例（`ma5FlexibleBudget.inputs`）为底，自拟：<br>`noFixedOverhead`：`fixedOverheadBudget: "0"`、`actualFixedOverhead: "0"`；**只清零预算**（锁定）：仅 `fixedOverheadBudget: "0"`，实际仍 12500（合法，产量差异 0.00），断言演示不出现“无固定制造费用，” / “No fixed overhead,”，页面与钩子同样只说预算；与 `actualUnits: "1200"` 同时改仍为 `noFixedOverhead`（优先级）。<br>`volumeAsBudgeted`：`actualUnits: "1200"`（标准工时 600，实际工时仍 520；产量差异 0.00 持平，效率差异 −640.00 有利；断言不出现“按计划利用” / “as planned”）。<br>`noVariableRate`：`variableOverheadRate: "0"`、`actualVariableOverhead: "0"`；与 `actualHours: "500"` 同时改仍为 `noVariableRate`。<br>`hoursAsStandard`：`actualHours: "500"`（1000 × 0.5）。<br>**两者同现**（锁定）：`actualUnits: "1200"`、`actualHours: "600"`（`volumeAsBudgeted` + `hoursAsStandard`；英文带会计原理回答改前 987，按本设计 982）；另 `fixedOverheadBudget: "0"`、`actualFixedOverhead: "0"`、`actualHours: "500"`（`noFixedOverhead` + `hoursAsStandard`）。<br>null：样例（两项均不利）；`actualHours: "500.000001"`（效率差异显示 0.00、判不利，`roundingNote` 处理，本判定为 null） |
| MA6-1 | `capitalBudgetClaims(inputs, result)`：<br>`npvAtRate` = `npvExact(inputs, inputs.discountRate).numerator` 的符号：`"positive"`、`"zero"`、`"negative"`。<br>`shownNpvRounded` = 显示的 `npv` 按分为 0 而 `npvAtRate` 不为 `"zero"`。<br>钩子另读已有 `result.irr.status`（`irrApplicable`）。`notApplicable` 的原因（`noSignChange`、`multipleSignChanges`、`outOfRange`）不在钩子中解释：`outOfRange` 可能有唯一 IRR，只是超出计算范围 | **钩子**（替代删除的固定句）：<br>`irrApplicable` 为 true：<br>`positive`：“At `context.inputs.discountRate` percent the net present value is positive: say the project earns more than that rate.”<br>`zero`：“At `context.inputs.discountRate` percent the net present value is exactly zero: say the project earns exactly that rate, adding and losing no value; do not say it earns more or less.”<br>`negative`：“At `context.inputs.discountRate` percent the net present value is negative: say the project earns less than that rate.”<br>`irrApplicable` 为 false：只按折现率说增值 / 不增不减 / 减值，不比较报酬率：“At `context.inputs.discountRate` percent the net present value is positive / exactly zero / negative: say the project adds value / neither adds nor loses value / loses value at that rate, and compare it with no rate of return.” IRR 为何不适用由固定句已有的 “say why from `irr.reason` and never give a rate” 说明，钩子不另写原因。<br>`shownNpvRounded` 为 true 时追加 “The shown `npv` is rounded to the cent; the sign above is from the unrounded value.”<br>无效结果：返回空串（固定句已有无效处理） | `zero`、IRR 适用：自拟 `{ initialInvestment: "100", discountRate: "10", cashFlows: ["110"] }`（NPV 0.00，IRR 10.00）。<br>`negative` 且显示 0.00：同上但 `discountRate: "10.004"`（`shownNpvRounded` true）。<br>`positive` 且显示 0.00：`discountRate: "9.996"`。<br>`positive`、IRR 不适用（`outOfRange`）：`{ initialInvestment: "100", discountRate: "10", cashFlows: ["1200"] }`（NPV 990.91；数学上唯一 IRR 为 1100%，超出范围）。<br>`zero`、IRR 不适用（`multipleSignChanges`）：`cashFlows: ["330", "-242"]`，投资与折现率同上（NPV 精确为 0）。<br>`negative`、IRR 不适用（`noSignChange`）：`cashFlows: ["0", "-10"]`、`discountRate: "10"`（NPV −108.26）。<br>`positive`、IRR 适用：样例。<br>IRR 不适用的三条均断言钩子不含 “earns” 与 “no single rate” |
| MA9-6 | `priceVsVariableCost` = 比较 `incremental.revenue` 与 `incremental.variableCost` 的分（订单数量 > 0，与单价比较同号）：`"above"`、`"equal"`、`"below"` | **演示尾句**：<br>`above`：原句不变。<br>`equal`：“订单单价等于单位变动成本，每件订单的边际贡献为 0，增量利润只取决于专属固定成本与机会成本。” / “The order price equals the unit variable cost, so each order unit adds no contribution; the incremental profit depends only on the specific fixed cost and the opportunity cost.”<br>`below`：“订单单价低于单位变动成本，每件订单都减少边际贡献；只有被挤占的正常销售本身亏损（机会成本为负）时，接受才可能有利。” / “The order price is below the unit variable cost, so each order unit loses contribution; accepting can pay only when the displaced regular sales were themselves loss-making (a negative opportunity cost).”<br>不得在 `below` 时说“应拒绝” | 以 MA-9 样例为底，自拟：<br>`equal`：`orderPrice: "180.00"`（拒绝，−87000.00）；`orderUnits: "1500"`、`orderPrice: "180.00"`、`specificFixedCost: "0.00"`（无差别，0.00）。<br>`below`：`orderPrice: "170.00"`（拒绝，−108000.00）；`regularPrice: "100.00"`、`orderPrice: "170.00"`、`specificFixedCost: "0.00"`（机会成本 −48000.00，**接受**，+27000.00）。<br>`above`：样例 |
| MA10-3 | `buySavingSource`：决策为外购且机会成本 > 0 时，比较 `make.opportunityCost` 与 `−difference` 的分：大于 → `"exceeds"`，等于 → `"equals"`，小于 → null；其他情形 null | **演示**：<br>`exceeds`：原句不变。<br>`equals`：“外购省下的成本恰好等于外购后闲置产能的收益（如出租）{O} 元：扣除这笔收益后，自制与外购成本相同。” / “The saving equals exactly the income of {O} the idle capacity earns (such as rent) once the part is bought: without it, making and buying would cost the same. ”<br>null：不出来源句（不变） | `equals`：MA-10 样例改 `avoidableFixedCost: "93500.00"`（差额 −30000.00，机会成本 30000.00）。<br>`exceeds`：样例（30000.00 > 20500.00）。<br>null：样例改 `idleCapacityIncome: "0.00"`、`purchasePrice: "75.00"`（外购，机会成本 0）；样例改 `idleCapacityIncome: "10000.00"`、`purchasePrice: "75.00"`（外购，机会成本小于节省；开发核对决策为外购） |
| MA12-2 | `notPositiveMargins`：在 `negativeMargin` 为 true 的产品中，按 `hundredths(unitContribution)`（单价与单位变动成本均为两位小数，精确）区分：`"none"`（没有此类产品）、`"zeroOnly"`、`"negativeOnly"`、`"both"` | **固定句（全量改写）**：“a product with `negativeMargin` is not produced” 改为 “`negativeMargin` is true when `unitContribution` is not positive, zero included, and such a product is not produced: when its `unitContribution` is 0.00 say producing it would not change profit, and call a margin negative only when it is below zero.”<br>**演示**（追加在不生产句之后；不生产句原文不变）：<br>`zeroOnly`：“这些产品的单位边际贡献恰为 0，生产与否都不改变利润。” / “Their unit contribution is exactly zero, so producing them would not change profit. ”<br>`both`：“其中单位边际贡献恰为 0 的产品生产与否都不改变利润，为负的产品每生产一件都减少利润。” / “Those with a unit contribution of exactly zero would not change profit; each unit of the others would reduce it. ”<br>`negativeOnly`、`none`：不追加 | `zeroOnly`：`ma12Contrasts.negativeMargin` 中 D 小夜灯改 `unitPrice: "32.00"`（自拟；单位边际贡献 0.00）。<br>`both`：`ma12Contrasts.negativeMargin` 再加 `{ label: "E 零毛利", unitPrice: "30.00", unitVariableCost: "30.00", resourcePerUnit: "1.00", maxDemand: "100" }`（自拟；D −2.00、E 0.00，均不生产）。<br>`negativeOnly`：`ma12Contrasts.negativeMargin`（`core/textbook/ma12-product-mix.ts:145`）、`allMetWithNegative`（`:154`）。<br>`none`：样例 `ma12ProductMix` |

### 3. 行为不变

- 计算出的显示金额、分录、合计与各页其他判定都不变；结果 schema 与出站上下文字段不变。
- **样例上逐字不变**：6 个样例的 ✦ 演示回答（样例分别走 `recognise`/`discounted`、两个理由均 null、`above`、`exceeds`、`none`；MA-6 演示不改）；FA-24、MA-5、MA-9、MA-10 的出站文本；全部页面。
- **样例上会变**（仅出站）：MA-6 固定句删去一句，钩子在样例上出 `positive` 句；MA-12 固定句改写。PR 中对这两个样例各贴一次出站改前 / 改后 diff。
- 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查原样通过。需要改预期的测试，在 PR 正文逐条列出“哪一句、哪个输入、改前、改后”。
- 若某个反例下出现清单未列的错句，记在 PR 正文，不在本任务修，除非它与上表是同一句。

### 4. 测试

- 判定单测，每个取值至少一条：`discountNoEffect` 两值；`flexibleBudgetClaims` 两个字段各三值（含两处优先级与 `"500.000001"`）；`capitalBudgetClaims` 三个符号与 `shownNpvRounded` 两值，钩子另按 `irrApplicable` 两值各覆盖三个符号（IRR 不适用用第 2 节 `outOfRange`、`multipleSignChanges`、`noSignChange` 三条反例）；`priceVsVariableCost` 三值；`buySavingSource` 三值；`notPositiveMargins` 四值。
- 规则 31，每个取值一条反例：
  - ✦ 演示回答：中英各一次，**只断言被改的那一句**含或不含（FA-24、MA-5、MA-9、MA-10、MA-12）；
  - 出站：FA-24、MA-5、MA-6 断言钩子在每个取值下的内容；MA-6、MA-12 断言改写后的固定句原文，以检索表 S2 为证；
  - 页面：FA-24 在已有组件测试中断言 `discountNoEffect` 附注（`zeroRate`、0.50 反例）与 `prov.basis.degenerate`（两种拼写），样例下不显示；MA-5 断言四个附注键各自出现、样例下附注段不渲染（中英各一次）。
- **D990 长度**（MA-5）：
  - 判定单测断言第 2 节的不变式：对 8 种非 null 理由组合，中英替换句（含衔接符）长度均不超过被替换的一般句。
  - 在 `packages/infra/test/support/demo-answer-cases-calculators.ts` 已有 MA-5 条目旁追加：8 种组合各一条 `calculatorCases(…, flexibleBudgetClaims)` 用例（保持判定的加宽输入），并带每处 `roundingNote` 的上界；含两者同现反例 `actualUnits: "1200"`、`actualHours: "600"`；另锁评审给出的不对称宽输入（`null` / `hoursAsStandard`，按原样作固定输入，不再加宽）：
    `{"budgetUnits":"1","actualUnits":"1000000000000","standardPrice":"800000000.00","actualPrice":"999999999999.99","standardMaterialPerUnit":"999999999999.99","standardLaborPerUnit":"0.00","standardHoursPerUnit":"1","variableOverheadRate":"1000000000000","fixedOverheadBudget":"999999999999.99","actualMaterial":"1000000000000","actualLabor":"800000000.00","actualHours":"1000000000000","actualVariableOverhead":"0.00","actualFixedOverhead":"0.00"}`
  - PO 在 `2600ffd` 按本设计实测英文带会计原理回答：上述宽输入改前 1163、改后 1160（带每处舍入标记 1196 → 1193）；8 种组合保持判定加宽且带舍入标记时改后最长 1141，均不长于改前。
  - 两者都为 null 的情形不在本任务（演示文本不变，见“不在范围”）。D1157 的舍入说明保留，不得为腾长度删减。
- 优先加进已有测试文件：`packages/core/test/application/{provisions-claims,flexible-budget,capital-budgeting,special-order,make-or-buy,product-mix}.test.ts`、`packages/infra/test/demo-ai-{provisions,special-order,make-or-buy,product-mix}.test.ts`、`packages/web/test/{provisions,flexible-budget}.test.tsx`。MA-5 演示没有现成测试文件时可新建 `packages/infra/test/demo-ai-flexible-budget.test.ts`。
- 不改教材文件；自拟反例写在测试内。新测试文件各在 `scripts/test-shard-weights.json` 加一个键（`node scripts/ci.ts weights-check`）。

### 5. 检索表（规则 29）

PR 正文按编号逐行回应：原样贴出带 revision 与 pathspec 的完整命令，以及原始计数（改前取 `2600ffd`，改后取最终 head）。检索未命中不能作为“不存在”的证据。

| # | 检索 | 命令（替换 `<rev>`） | 原因 |
| --- | --- | --- | --- |
| S1 | 被改的演示句与判定 | `git grep -n -e "是各结果的期望值" -e "低于最佳估计数" -e "只说明产能利用不足或超额" -e "only shows capacity used" -e "并不足以说明应当接受" -e "alone does not mean the order" -e "savingFromOpportunity" -e "不为正、不生产" <rev> -- packages/infra/src` | `2600ffd` 为 10 条。改后：`savingFromOpportunity` 必须为 0；其余每条命中须说明属于第 2 节的哪个分支（保留的原句），不得出现第 2 节之外的新增命中 |
| S2 | 被改的出站句 | `` git grep -n -F -e "is the expected value of the outcomes" -e "is below the best estimate" -e "earns more than `context.inputs.discountRate`" -e "with `negativeMargin` is not produced" <rev> -- packages/core/src/application ``（PowerShell 中反引号写作两个） | `2600ffd` 为 4 条。改后：后两条为 0（MA-6 句已移入钩子、MA-12 句已改写）；前两条仍各 1 条（FA-24 非 `none` / `discounted` 分支的原句），逐条贴原文 |
| S3 | 有 `claims` 钩子的范围文件 | `git grep -l -E "^\s+claims[(:]" <rev> -- packages/core/src/application/ai-interpret-scopes` | `2600ffd` 为 14 个文件。改后为 15：`registry.ts` 因两个条目新增 `claims` 而计入；新钩子的说明函数写在 `flexible-budget.ts`、`capital-budget.ts` 顶层（不缩进的签名不计入）。若结果不是 15，逐个说明 |
| S4 | FA-24 页面计量基础与 MA-5 附注 | `git grep -n -e "prov.basis." -e "flexibleBudget.note." <rev> -- packages/web/src` | `2600ffd` 为 9 条（标签 8 条、`provisions-result.tsx:132` 1 条）。改后：新增 `prov.basis.degenerate` 中英各 1 条、`flexibleBudget.note.` 中英各 4 条及页面读取处；`prov.basis.midpoint` 文案不变 |
| S5 | 新判定的名称与位置 | `git grep -n -e "discountNoEffect" -e "flexibleBudgetClaims" -e "fixedVolumeReason" -e "variableEfficiencyReason" -e "capitalBudgetClaims" -e "npvAtRate" -e "shownNpvRounded" -e "priceVsVariableCost" -e "buySavingSource" -e "notPositiveMargins" <rev> -- packages/core/src packages/web/src packages/infra/src` | `2600ffd` 为 0。名称按第 1 节固定，不得改名。改后：各判定只在第 1 节所列文件中定义，其他命中只能是读取，不得以别名（`as`）再导出，也不得在其他文件重新判定。`capitalBudgetClaims`、`priceVsVariableCost`、`buySavingSource`、`notPositiveMargins` 在 `packages/web/src` 中为 0。确需改名时，先报 PO 改本表，再按新名检索 |

## 冲突域

- **专属**：
  - `core/contracts/{provisions-claims,flexible-budget,capital-budgeting,special-order,make-or-buy-shown,product-mix}.ts`（各一个判定）；
  - `core/application/provisions.ts`；`core/application/ai-interpret-scopes/{flexible-budget,capital-budget,product-mix}.ts`；`ai-interpret-scopes/registry.ts`（**只**给 `flexibleBudget`、`capitalBudget` 两个条目加 `claims`）；`core/application/ai-interpret-instructions.ts`（只删 `capitalBudget` 那一句）；
  - `infra/demo-ai-{provisions,flexible-budget,special-order,make-or-buy,product-mix}.ts`；
  - `web/src/provisions/{provisions-result.tsx,provisions-labels.ts,provisions-labels-en.ts}`；`web/src/management/{flexible-budget-result.tsx,flexible-budget-labels.ts}` 、`web/src/management/FlexibleBudget.tsx`（`:64` 向 `FlexibleBudgetTables` 传入 `inputs`）；对应测试。
- **共用**：`scripts/test-shard-weights.json`（只追加）；`infra/test/support/demo-answer-cases-calculators.ts`（只在 MA-5 条目旁追加第 4 节的 D990 用例，不改其他条目与 `widest`）。
- **不改**：
  - MA-6、MA-9、MA-10、MA-12 的页面文案；各页“会计原理”面板与 `principles` 段；
  - `infra/demo-ai-capital-budget.ts`；结果 schema、显示金额与分录计算；
  - 教材文件与教材共享面（目录、路由枚举、导航、走查、样例数、对照用例）；
  - `web/src/ai-interpret/`、`calculator-instructions.ts`；`registry.ts` 中其他条目；contracts 子路径登记三处。
- 若在“不改”的文件上冲突，说明越界，停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 第 1 节的判定都在所列文件中，按分、百万分之一或整数精确判定，不用 `Number`，不比较字符串拼写。没有新增子路径、schema 字段或出站上下文字段；新增钩子只有 `flexibleBudget`、`capitalBudget` 两个 | diff + S3 + S5 |
| 2 | 7 行与观察项全部按第 2 节处理，每个取值的说法与表一致，中英同义 | diff + 演示测试 + 页面测试 |
| 3 | 出站：FA-24 由已有钩子、MA-5 与 MA-6 由新钩子按判定生成；MA-6、MA-12 固定句按第 2 节改写；MA-9、MA-10 出站不改 | diff + 说明生成测试 |
| 4 | 规则 31：第 2 节每个取值一条反例，✦ 中英与出站各断言一次，只断言被改的句子。FA-24、MA-5 页面有组件测试 | 测试 + PR 正文 |
| 5 | 行为不变：被改句分三类：<br>**全量改写**（对所有输入都换新句，样例也变）：MA-6 出站（固定句删去、钩子出句）、MA-12 出站固定句。<br>**分支改写，样例走保留原句的分支**（样例上逐字不变）：FA24-3、FA24-4 钩子与演示；FA24-4、观察项页面；MA5-2 钩子、演示与页面；MA9-6、MA10-3、MA12-2 演示。<br>**分支改写，样例走改后的分支**：无。<br>除此之外，6 个样例的 ✦ 回答、出站文本与页面逐字不变，PR 贴改前 / 改后 diff | PR 正文 + 测试 |
| 6 | 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查都通过，需要更新的预期逐条列出 | Full |
| 7 | 检索表 S1–S5 逐行回应，命令原样，附原始计数（规则 29） | PR 正文 |
| 8 | 每个新判定的每个取值至少一条单测；新测试文件有分片权重 | 单测 + `weights-check` |
| 9 | 首屏 **±0**。以下路由及其入口 chunk 允许增长（PO 估计值；变小同样允许）：预计负债（`Provisions`）各 **≤ +384 B**（判定字段、附注与 2 个标签键）；弹性预算（`FlexibleBudget`）各 **≤ +512 B**（判定函数、附注段与 4 个标签键）；特殊订单（`SpecialOrder`）、产品组合（`ProductMix`）各 **≤ +64 B**（只因页面已读的 claims 函数多一个字段）。在 bundle-measure 中对每个路由同时传 `--route <key>=+N` 与 `--chunk <key>=+N`，`<key>` 取 bundle-measure 输出的 manifest 键。其余路由（含资本预算、自制或外购）、chunk 与面板 **±0**；改动落进共享 chunk 时，停下报 PO。超出预算时停下，按规则 17 报 TL，不自行放宽；不得为凑预算缩短可见文案 | bundle-measure，最终 head 的 Linux 原始数据（规则 8） |
| 10 | 合并前在最终 head 手动触发 Full，且全绿 | Full run 链接 |
| 11 | **独立 QA**（✦ 回答与页面对用户可见）：在 Demo 窗口外、真实 Windows Chrome、演示账套中进行。<br>用每个改后分支的反例点 ✦ 取演示回答，中英各一次，核对改后的句子：FA-24 `noneAtFive`、`zeroRate`、0.50 反例（须出现“第一年利息 0.01 元”）；MA-5 四个理由各一组输入及两者同现（`actualUnits` 1200、`actualHours` 600，须是一句合并句，且不出现“按计划利用”）；MA-9 `orderPrice` 180.00 与“低于但接受”的输入（不得出现“应拒绝”）；MA-10 `avoidableFixedCost` 93500.00；MA-12 `zeroOnly` 与 `both`。<br>页面：FA-24 `zeroRate` 附注与上下限 100000.00 的计量基础行；MA-5 四个附注各一次；中英各一次。<br>另用各页样例核对：分支改写的句子在样例上仍是原句、页面无新增附注。<br>MA-5、MA-6 钩子与 MA-6、MA-12 固定句只改出站文本，以说明生成测试为证，不要求 QA 取出站文本。证据为回答原文与截图 | QA 回执 |
| 12 | [S62 DoD](S62.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选。规则 13、14、20、21、24、26、30 不适用（不新增 ✦ 入口、页面、虚拟列表或状态改变操作，不改实时结果页），在 PR 中写明 | PR 正文 |

## 性能、可读性、R3

- 计算量：每页多几次分或百万分之一的整数比较；MA-6 多一次 `npvExact`（与结果计算同阶，≤ 30 年），可以忽略。
- 可读性：新判定的开头注释写明对应关系（判定字段 → 哪一端的哪一句）与“按精确值判定”。具名函数 ≤ 80 行、嵌套 ≤ 3（D940）。
- R3：需要（改变 5 个范围的 ✦ 回答分支、4 个范围的出站文本、2 页的附注与标签）。迁移：无。

## 不在范围

- 清单中的其他 P2 行：P2-甲归 AUDIT-10，P2-乙归 AUDIT-11（均已合并）。
- MA-5 两个理由都为 null 时的 D990 上界：PO 实测在保持判定的加宽输入下，现行英文回答已达 1210（每处带舍入标记 1216），随机合法输入也见 1206，超过 1200。这是现有缺口，与本任务改动无关，已报 TL 另立任务。
- 清单判 N 的行；FA24-2、FA24-6、MA5-1（归 AUDIT-07）；MA9、MA10 的 P1 行（归 AUDIT-08）。
- `core/contracts/provisions-claims.ts:60` 的 `Number(input.years) === 0`（清单未列，FA24-5 判 N）：本任务新判定不得沿用 `Number`；若开工时发现它在某个拼写下判错，记在 PR 正文，不在本任务修。
- MA-12 页面的 `productMix.notProduced`、`productMix.notPositive` 两条文案（说“不为正”，对为 0 与为负都成立）。
- 各页静态文案（归 AUDIT-01 盘点）；“会计原理”面板与 ✦ 回答 `principles` 段中的一般原理；判定口径之外的措辞润色。
- 发现清单事实与 main 不符时，停下报 PO（规则 18）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1161 | AUDIT-12（P2-丙，7 行加 1 个观察项）的修正口径：<br>① 只在被点名的状态下加分支，原句保留；新判定 `discountNoEffect`、`flexibleBudgetClaims`（`fixedVolumeReason`、`variableEfficiencyReason`）、`capitalBudgetClaims`（`npvAtRate`、`shownNpvRounded`）、`priceVsVariableCost`、`buySavingSource`、`notPositiveMargins` 按精确值判定，位置与名称固定，不新增子路径或 schema 字段；<br>② FA24-3 在极小可能时说无需计量最佳估计数、E 仅供参考；FA24-4 新增“按现值计量但折现按分无影响”，条件是 C = E 而不是利息为 0；观察项：页面计量基础行在上下限相等时显示“金额确定”；<br>③ MA5-2 区分差异不存在（无固定制造费用预算、分配率为 0，优先）与确实持平（产量等于预算、工时等于标准）；产量等于预算只说产量差异为 0，不说产能或工时按计划；任一理由非 null 时，演示把“只说明产能利用”一般句整句替换为一句不长于原句的合并短句（同现时也只一句），保证回答不长于现行回答；钩子与页面用完整句；MA-5、MA-6 新增 ✦ 钩子，允许只改 `registry.ts` 这两个条目；<br>④ MA6-1 按精确 NPV 符号说高于 / 恰等于 / 低于折现率，IRR 不适用时只说按折现率增值 / 不增不减 / 减值，不比较报酬率，也不说“没有单一报酬率”（`outOfRange` 可有唯一 IRR），显示 0.00 而精确值非零时说明按未舍入值判定；<br>⑤ MA9-6 按订单单价与单位变动成本三分，低于时不说“应拒绝”；MA10-3 机会成本恰等于外购节省时说自制与外购成本相同；MA12-2 出站说明 `negativeMargin` 含 0，演示区分为 0 与为负；<br>⑥ bundle：首屏 ±0，`Provisions` ≤ +384 B、`FlexibleBudget` ≤ +512 B、`SpecialOrder`、`ProductMix` ≤ +64 B（路由与入口 chunk 各自，PO 估计），其余 ±0；需独立 QA | 设计（PO 提议，TL 批准申领） | [AUDIT-04 清单](AUDIT-04-inventory.md) P2-丙；D1150、D1151、D1157、D1158；S60 规则 23；S61 规则 29–31；IAS 37.86；CAS 13 第 14 条 |
