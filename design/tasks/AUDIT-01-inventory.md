# AUDIT-01 清单：计算器页结果区条件文案

- 任务书：[AUDIT-01](AUDIT-01-page-claim-copy.md) @ `9a077567`；走“只交清单”分支（第 3 步、L1–L5）。
- **A + B 合计 12 页**（A 0 页，B 12 页），超过 8 页上限。
- 核对基线：main `9a077567`（与任务书基线 `5361ef3` 相比，`packages/` 无差异）。下文所有 `path:line` 都在 `9a077567` 上核对过。路径省略前缀：`web/` 指 `packages/web/src/`，`infra/` 指 `packages/infra/src/`，`core/` 指 `packages/core/src/`。

## 1. 发现（可重放）

每页结果区组件的原始命中数（排除输入区文件 `*input*`、`*field*`）：

```powershell
$w = 'packages/web/src/'
git grep -c -e 't("' -- "$w<页面组件>" ":(exclude)$w**/*input*" ":(exclude)$w**/*field*"
git grep -c -e 't(`' -- "$w<页面组件>" ":(exclude)$w**/*input*" ":(exclude)$w**/*field*"
```

在命中行中人工筛出条件文案，再到 ✦ 侧核对同一论断的判定位置：

```powershell
# ✦ 演示回答里的条件
git grep -n -E 'startsWith|"0(\.00)?"|isZero|=== 0n|Number\(|length (===|>)' -- 'packages/infra/src/demo-ai-*.ts'
# Copilot 范围提示里的判定函数
git grep -n -E 'Claims\(' -- 'packages/core/src/application/ai-interpret-scopes/*.ts'
```

正则只用来发现候选，不能证明 ✦ 没有某个论断。凡归 C′ 的行，都逐句读过该页的演示回答全文，以及范围提示的说明文字（`core/application/ai-interpret-scopes/<页>.ts` 的 `*Instructions`；FA-7、MA-8 的说明在 `core/application/ai-interpret-instructions.ts`）。

| 页面 | 结果区组件（`web/` 下） | `t("` 命中 | `` t(` `` 命中 |
| --- | --- | ---: | ---: |
| FA-6 | `bank/bank-reconciliation-statement.tsx` | 9 | 2 |
| FA-7 | `receivables/bad-debt-allowance-result.tsx` | 22 | 1 |
| FA-8 | `inventory/inventory-costing-result.tsx` | 19 | 5 |
| FA-9 | `inventory/inventory-write-down-result.tsx` | 20 | 4 |
| FA-10 | `equity/profit-appropriation-result.tsx` | 15 | 5 |
| FA-11 | `income-tax/deferred-tax-*.tsx` | 31 | 8 |
| FA-12 | `long-term-investment/equity-method-*.tsx` | 28 | 7 |
| FA-13 | `consolidation/consolidation-*.tsx` | 13 | 6 |
| FA-14 | `lease/lease-liability-*.tsx` | 13 | 5 |
| FA-15 | `financial-instruments/debt-investment-*.tsx` | 13 | 6 |
| FA-16 | `financial-instruments/expected-credit-loss-*.tsx` | 19 | 7 |
| FA-17 | `financial-instruments/fair-value-investment-*.tsx` | 13 | 8 |
| FA-18 | `financial-instruments/fvoci-debt-*.tsx` | 19 | 6 |
| FA-19 | `financial-instruments/bond-payable-*.tsx` | 14 | 7 |
| FA-20 | `fixed-assets/fixed-asset-depreciation-*.tsx` | 19 | 7 |
| FA-21 | `revenue/revenue-recognition-result.tsx` | 18 | 3 |
| FA-22 | `intangible/intangible-assets-result.tsx` | 11 | 1 |
| FA-23 | `earnings/earnings-per-share-result.tsx` | 11 | 3 |
| MA-1 | `management/cvp-result.tsx` | 10 | 1 |
| MA-2 | `management/variance-result.tsx` | 6 | 2 |
| MA-5 | `management/flexible-budget-result.tsx` | 7 | 4 |
| MA-6 | `management/capital-budgeting-result.tsx` | 7 | 3 |
| MA-7 | `management/activity-costing-*.tsx` | 25 | 3 |
| MA-8 | `management/process-costing-result.tsx` | 14 | 5 |
| MA-9 | `management/special-order-result.tsx` | 22 | 3 |
| MA-10 | `management/make-or-buy-result.tsx` | 20 | 4 |
| MA-11 | `management/keep-or-drop-result.tsx` | 15 | 3 |
| MA-12 | `management/product-mix-result.tsx` | 12 | 0 |
| MA-13 | `management/investment-center-*.tsx` | 16 | 3 |
| MA-14 | `management/transfer-pricing-*.tsx` | 13 | 4 |
| MA-15 | `management/job-costing-*.tsx` | 16 | 9 |
| MA-16 | `management/variable-costing-result.tsx` | 8 | 2 |
| MA-17 | `management/support-allocation-*.tsx` | 14 | 1 |
| MA-18 | `management/joint-products-result.tsx` | 15 | 3 |
| MA-19 | `management/cash-budget-result.tsx` | 16 | 1 |

## 2. 分类口径

- **A**：无判定，始终显示，但只在部分结果下成立。
- **B**：页面在组件内自行算条件（`startsWith("-")`、`"0.00"`、`length`、比较等），✦ 对同一论断（或它的反面）另有判定，并明说出来。判定可以在演示回答 `infra/demo-ai-*.ts` 里，也可以在范围提示的说明里（模型按说明自行读数判断）。
- **C**：共享门控（D1143）。页面与 ✦ 都读计算结果里的同一离散字段（`decision`、`verdict`、`status`、`direction`、`effect`、`rank` 等），或同一判定函数。
- **C′**（仅页面，不计入 B，也不算 C）：页面自行判定，✦ 不说这一论断，没有第二个判定位置可以分叉。✦ 只在条件成立时**省略**某句、不明说相反论断的（下称“省略门控”），也归 C′，并在表中注明相关门控。逐条论断判断：同一页的其它论断可以是 B。
- 不计入：定义、公式、恒等式、舍入说明、准则引用、“仅预览”与表题。例：`bankReconciliation.intro`（规范性陈述）、`makeOrBuy.irrelevant`（行名）、`joint.identity` / `variableCosting.check.identity`（计算保证的恒等式）、`cash.negative`（颜色图例）。

## 3. 清单（按教材目录顺序）

| 页面 | 样例 | 文案键 | 中文原文 | 成立条件 | 当前判定位置 | 处理 |
| --- | --- | --- | --- | --- | --- | --- |
| FA-6 | 银行存款余额调节表 | `bankReconciliation.verdict.balanced` / `.unbalanced` | 调节后相等 / 不等 | 调节后余额相等 | 核心字段 `result.verdict`：`web/bank/bank-reconciliation-statement.tsx:72`；✦ 同字段 `infra/demo-ai-bank-reconciliation.ts:26` | C |
| FA-7 | 坏账准备 | `badDebt.direction.*` | 补提 / 冲回 / 无需调整 | 调整方向 | 核心字段 `adjustment.direction`：`web/receivables/bad-debt-allowance-result.tsx:65`、`:94` | C |
| FA-7 | 坏账准备 | `badDebt.noReceivables` | 应收余额为 0，不适用 | 比例状态 | 核心 `ratio.status`：`web/receivables/bad-debt-allowance-result.tsx:110`；✦ 说明读同一字段（`core/application/ai-interpret-instructions.ts:189-190`） | C |
| FA-8 | 存货计价 | `costing.lowest` / `costing.highest` | 最低 / 最高 | 三法中发出成本最低 / 最高，且不全相等 | 组件内 `costRanks`：`web/inventory/inventory-costing-result.tsx:17-28`；✦ 另算排序 `infra/demo-ai-inventory-costing.ts:35-48` | **B** |
| FA-9 | 存货跌价 | `writeDown.provision` / `.reversal` / `.none` | 计提 / 转回 / 无 | 方向 | 核心字段 `direction`：`web/inventory/inventory-write-down-result.tsx:27` | C |
| FA-9 | 存货跌价 | `writeDown.nrvBelowZero` | 可变现净值低于零 | 单项标志 | 核心字段 `item.nrvBelowZero`：`web/inventory/inventory-write-down-result.tsx:51`；✦ 说明读同一字段（`ai-interpret-scopes/inventory-write-down.ts:71-72`） | C |
| FA-9 | 存货跌价 | `writeDown.journalNone` | 本期无需调整，没有分录。 | 每一项都无调整 | 组件内 `lines.length === 0`（逐项分录）：`web/inventory/inventory-write-down-result.tsx:137`、`:144`；✦ 另按合计判定 `totals.adjustment.direction === "none"` 说“本期无需调整”（`infra/demo-ai-inventory-write-down.ts:19-22`）。一项计提、一项等额转回时两处结论相反 | **B** |
| FA-10 | 利润分配 | `appropriation.flag.lossRecovered` | 先弥补亏损 | 弥补额不为 0 | 组件内 `lossRecovered !== "0.00"`：`web/equity/profit-appropriation-result.tsx:27`；✦ 演示回答不判定、总是说（`infra/demo-ai-profit-appropriation.ts:11`，见第 5 节） | **B** |
| FA-10 | 利润分配 | `appropriation.flag.unrecovered` | 尚有未弥补的亏损，不是超额提取 | 可供投资者分配为负 | 组件内 `startsWith("-")`：`web/equity/profit-appropriation-result.tsx:38`；✦ 另算 `infra/demo-ai-profit-appropriation.ts:33` | **B** |
| FA-10 | 利润分配 | `appropriation.flag.capped` / `.limited` | 已达上限… / 受限 | 核心标志 | 核心字段 `statutoryCapped` / `discretionaryLimited`：`web/equity/profit-appropriation-result.tsx:31`、`:35` | C |
| FA-11 | 递延所得税 | `deferredTax.effect.*` | 递延所得税影响方向 | 核心字段 | `result.deferredEffect`：`web/income-tax/deferred-tax-result.tsx:99` | C |
| FA-11 | 递延所得税 | `deferredTax.notApplicable` / `deferredTax.taxLoss` | 不适用 / 应纳税所得为负 | 税率缺省 / 状态 | 核心字段：`web/income-tax/deferred-tax-result.tsx:118`、`:162` | C |
| FA-12 | 权益法 | `equityMethod.effect.*` | 负商誉 / 隐含商誉 / 无差额 | 核心字段 | `goodwillEffect`：`web/long-term-investment/equity-method-result.tsx:36` | C |
| FA-12 | 权益法 | `equityMethod.memorandum` / `equityMethod.excessLoss` | 备查登记 {amount} / 净亏损份额…超出的 {amount} 不入账 | 未确认亏损不为 0 | 组件内 `unrecognizedLoss !== "0.00"`：`web/long-term-investment/equity-method-result.tsx:79`、`:96`；✦ 另算 `infra/demo-ai-equity-method.ts:45-46` | **B** |
| FA-13 | 合并抵销 | 无 | — | — | 结果区只有表题、步骤与固定说明；`consolidation.rule.*` 属输入拒绝 | 无 |
| FA-14 | 租赁负债 | `leaseLiability.noUnpaid` | 无未付租金 | 计划表行数为 0 | 核心 `scheduleRows`：`web/lease/lease-liability-result.tsx:43`；✦ 同字段 `infra/demo-ai-lease-liability.ts:75` | C |
| FA-15 | 债权投资 | `debtInvestment.refusal.*` | 拒绝原因 | 核心 `reason` | `web/financial-instruments/debt-investment-result.tsx:83` | C |
| FA-16 | 预期信用损失 | `expectedCreditLoss.refusal.*`、`.basis.*` | 拒绝原因 / 计息基础 | 核心字段 | `web/financial-instruments/expected-credit-loss-result.tsx:71`、`:149` | C |
| FA-17 | 公允价值计量 | 无 | — | — | 计划表按 `schedule.length > 0` 显示（`web/financial-instruments/fair-value-investment-result.tsx:153`），不是论断；说明句为恒等式 | 无 |
| FA-18 | FVOCI 债务工具 | `fvociDebt.refusal.*` | 拒绝原因 | 核心 `reason` | `web/financial-instruments/fvoci-debt-result.tsx:124` | C |
| FA-19 | 可转换债券 | `bondPayable.side.debit` / `.side.credit` | 借方 {amount} / 贷方 {amount} | 利息调整的正负与零 | 组件内 `isZero` / `startsWith("-")`：`web/financial-instruments/bond-payable-result.tsx:19-25`；✦ 另算 `infra/demo-ai-bond-payable.ts:38`、`:45` | **B** |
| FA-19 | 可转换债券 | `bondPayable.refusal.noEquity` / `.splitFails` | 没有权益成分… / 价款低于负债成分，拆分不成立… | 权益成分为 0 或为负 | 组件内 `isZero(equityComponent)`：`web/financial-instruments/bond-payable-result.tsx:95-100`；✦ 另算 `infra/demo-ai-bond-payable.ts:103` | **B** |
| FA-20 | 固定资产折旧 | `depreciation.mark.switch` / `.capped` | 转换年 / 封顶年 | 核心年份 | `switchYear` / `cappedYear`：`web/fixed-assets/fixed-asset-depreciation-tables.tsx:67-69` | C |
| FA-20 | 固定资产折旧 | `depreciation.noEntry` / `.noPeriodEntry` | 本年 / 本期无折旧分录 | 核心 `entry === null` | `web/fixed-assets/fixed-asset-depreciation-tables.tsx:134-136` | C |
| FA-21 | 收入确认 | `revenue.discount` / `revenue.premium` | 单独售价合计比交易价格多 {amount}… / 交易价格高于单独售价合计 {amount}（溢价）… | 折扣不为 0，按正负选句 | 组件内 `=== "0.00"` / `startsWith("-")`：`web/revenue/revenue-recognition-result.tsx:26-27`；✦ 另算 `infra/demo-ai-revenue-recognition.ts:32` | **B** |
| FA-21 | 收入确认 | `revenue.gap.*`、`revenue.done` / `.notDone` | 差额解读 / 已履约 / 未履约 | 核心字段 | `gapSide`、`row.satisfied`：`web/revenue/revenue-recognition-result.tsx:159`、`:50` | C |
| FA-22 | 无形资产 | `intangible.noLoss` / `intangible.loss` | 第 {year} 年年末可收回金额…不减值… / …减值 {loss} | 减值额为 0 | 组件内 `isZero(test.loss)`：`web/intangible/intangible-assets-result.tsx:60`；✦ 另算 `infra/demo-ai-intangible-asset.ts:55` | **B** |
| FA-22 | 无形资产 | `intangible.asset` / `intangible.noAsset` | 形成无形资产… / 没有形成无形资产：全部支出计入当期损益，没有摊销。 | 资本化额不为 0 | 组件内 `!isZero(capitalised)`：`web/intangible/intangible-assets-result.tsx:135`；✦ 另算 `cents(capitalised) === 0n`（`infra/demo-ai-intangible-asset.ts:14-15`），说明也要求先说是否形成（`ai-interpret-scopes/intangible-asset.ts:65-66`） | **B** |
| FA-23 | 每股收益 | `eps.lossNote` / `eps.noneDilutive` | 亏损时…全部剔除。/ 没有项目具有稀释性… | 亏损且有项目参与 / 无稀释项 | 组件内 `DilutionNote`：`web/earnings/earnings-per-share-result.tsx:95-99`；✦ 用判定函数 `earningsPerShareClaims` 的 `lossAntidilutive`、`noneDilutive`（`core/application/earnings-per-share.ts:63-64`，经 `ai-interpret-scopes/earnings-per-share.ts:126`） | **B** |
| FA-23 | 每股收益 | `eps.noPotential` | 没有期权或可转换债券。 | 无潜在股 | 组件内 `steps.length === 0`：`web/earnings/earnings-per-share-result.tsx:94`；✦ 不说“没有期权或可转换债券”（此时只由 `noneDilutive` 说没有稀释项） | C′ |
| FA-23 | 每股收益 | `eps.conclusion.*` | 纳入 / 剔除 / 不参与 | 核心 `ranked` / `included` | `web/earnings/earnings-per-share-result.tsx:37-39` | C |
| MA-1 | 本量利 | 无 | — | — | `cvp.none`（`web/management/cvp-result.tsx:38`）是缺值符号“—” | 无 |
| MA-2 | 标准成本差异 | `variance.verdict.*` | 有利 / 不利 | 核心 `verdict` | `web/management/variance-result.tsx:33`；✦ 共用 `varianceVerdict` | C |
| MA-5 | 弹性预算 | `flexibleBudget.verdict.*` | 有利 / 不利 | 核心 `variance.verdict` | `web/management/flexible-budget-result.tsx:15` | C |
| MA-6 | 资本预算 | `capitalBudgeting.notRecovered`、`capitalBudgeting.irr.*` | 期内未收回 / 内含报酬率不适用原因 | 核心 `years === null`、`irr.status` | `web/management/capital-budgeting-result.tsx:9`、`:15` | C |
| MA-7 | 作业成本法 | `activityCosting.verdict.*` | 高估 / 低估 | 核心 `traditional.verdict` | `web/management/activity-costing-result.tsx:60`、`:70` | C |
| MA-8 | 分步法 | `processCosting.higher` / `.lower` / `.same` | 较高 / 较低 / 相同 | 差额正负 | 组件内 `differenceText`：`web/management/process-costing-result.tsx:21-26`；✦ 不比较两法高低（演示回答与 `core/application/ai-interpret-instructions.ts:173-180` 都没有这一论断） | C′ |
| MA-9 | 特殊订单 | `specialOrder.spare` / `specialOrder.displaced` | 剩余产能 {spare} 件，订单在剩余产能之内… / 订单超出剩余产能 {displaced} 件… | 挤占件数为 0 | 组件内 `displacedUnits === "0"`：`web/management/special-order-result.tsx:21`；✦ 另算 `infra/demo-ai-special-order.ts:40` | **B** |
| MA-9 | 特殊订单 | `specialOrder.decision.*`、`.decisionNote.indifferent` | 接受 / 拒绝 / 无差异 | 核心 `decision` | `web/management/special-order-result.tsx:71`、`:73` | C |
| MA-9 | 特殊订单 | `specialOrder.negativeOpportunity` | 机会成本为负，表示挤占的正常销售本来就亏损。 | 机会成本为负 | 组件内 `startsWith("-")`：`web/management/special-order-result.tsx:136-137`；✦ 说明给出同一论断，由模型自行看正负（`ai-interpret-scopes/special-order.ts:63-64`） | **B** |
| MA-10 | 自制或外购 | `makeOrBuy.decision.*`、`.decisionNote.indifferent` | 自制 / 外购 / 无差异 | 核心 `decision` | `web/management/make-or-buy-result.tsx:85`、`:87` | C |
| MA-11 | 亏损产品 | `keepOrDrop.decision.*`、`.decisionNote.indifferent` | 保留 / 停产 / 无差异 | 核心 `decision` | `web/management/keep-or-drop-result.tsx:60`、`:62` | C |
| MA-12 | 产品组合 | `productMix.notOptimal` | 整数产量下按资源排序不一定最优… | 对照差额为负 | 组件内 `startsWith("-")`：`web/management/product-mix-result.tsx:186`；✦ 另算同句 `infra/demo-ai-product-mix.ts:66` | **B** |
| MA-12 | 产品组合 | `productMix.notRanked` | 不排序 | `rank === null` | 核心字段 `rank`：`web/management/product-mix-result.tsx:79`；✦ 同字段（`infra/demo-ai-product-mix.ts:12`、`:16-19`） | C |
| MA-12 | 产品组合 | `productMix.extraHourZero` | 多出的一小时不够再生产一件。 | 额外贡献为 `0.00` | 组件内比较：`web/management/product-mix-result.tsx:128`；✦ 只引用数字（`infra/demo-ai-product-mix.ts:59`，`ai-interpret-scopes/product-mix.ts:70-71`），不说“不够再生产一件” | C′ |
| MA-13 | 投资中心 | `center.byRoi*`、`center.conflict*`、`center.noProject` | 接受 / 拒绝、目标冲突、未填项目 | 核心 `decision`、`goalConflict` | `web/management/investment-center-decisions.tsx:65-70`、`:85`；✦ 同字段 `infra/demo-ai-investment-center.ts:35-36` | C |
| MA-13 | 投资中心 | `center.byRoiBasisTied` / `.byResidualIncomeBasisTied` / `.conflictTied` | 舍入后相同… / 略低于 0… | 舍入后相等 | 组件内比较：`web/management/investment-center-decisions.tsx:50`、`:54`、`:73-75`；✦ 不说舍入后相同（演示回答与 `ai-interpret-scopes/investment-center.ts:63-73` 都没有） | C′ |
| MA-14 | 内部转移价格 | `transfer.change.slightGain` / `.slightLoss`、`transfer.word.slightGain` / `.slightLoss` | {value}，按未舍入值略增 / 略减 | 显示为 0.00 而 `effect` 不为零 | 组件内 `toneOf`：`web/management/transfer-pricing-wording.ts:29-33`；✦ 另算 `infra/demo-ai-transfer-pricing.ts:19` | **B** |
| MA-14 | 内部转移价格 | `transfer.method.goalConflict`、`sellerAccepts` / `buyerAccepts`、无区间 | 目标冲突 / 接受方 / 无可行区间 | 核心字段 | `web/management/transfer-pricing-methods.tsx:44-66`、`web/management/transfer-pricing-range.tsx:61`；✦ 同字段 `infra/demo-ai-transfer-pricing.ts:36` | C |
| MA-15 | 分批法 | `jobCosting.status.*`、`jobCosting.effect.*`、`jobCosting.difference.*` | 完工 / 在产、多分配 / 少分配 | 核心 `status`、`differenceEffect` | `web/management/job-costing-result.tsx:46`、`:119-129` | C |
| MA-16 | 变动成本法 | `variableCosting.direction.*` | 完全成本法高 / 低 | 核心 `direction` | `web/management/variable-costing-result.tsx:78`；✦ 同字段 `infra/demo-ai-variable-costing.ts:18` | C |
| MA-17 | 辅助部门分配 | 无 | — | — | 只有方法说明与舍入说明（`web/management/support-allocation-steps.tsx:24-82`） | 无 |
| MA-18 | 联产品 | `joint.choice.*` | 进一步加工 / 分离点出售 | 核心 `choice` | `web/management/joint-products-result.tsx:129` | C |
| MA-18 | 联产品 | `joint.noDecision` | 无加工决策 | 决策数为 0 | `web/management/joint-products-result.tsx:101`；✦ 省略门控：没有决策时只省略决策句（`infra/demo-ai-joint-products.ts:72`），不说“无加工决策” | C′ |
| MA-19 | 现金预算 | `cash.noOutstanding` / `cash.noLoan` | 年末借款已全部还清。/ 年末无未还借款。 | 全年是否借款 | 组件内 `Number(borrowed) > 0`：`web/management/cash-budget-result.tsx:28-29`、`:122`；✦ 用 `cashBudgetClaims` 的 `allRepaid`（`core/application/cash-budget.ts:45-51`） | **B** |
| MA-19 | 现金预算 | `cash.noRepayment` | 全年没有还款。 | 无还款 | 组件内 `parts.length === 0`：`web/management/cash-budget-result.tsx:76-79`；✦ 省略门控：`repaidIn` 为空时只省略还款句（`infra/demo-ai-cash-budget.ts:37`，`ai-interpret-scopes/cash-budget.ts:93-94`），不说“全年没有还款” | C′ |

## 4. 拆分建议

单个任务不超过 8 页，每页只出现在一个任务中。两项都是 B 类，A 类为 0 页。

| 后续任务 | 页面 | 类别 | 对应清单行 | 理由 |
| --- | --- | --- | --- | --- |
| 后续 1 | FA-23、MA-19、MA-9、MA-12、MA-14（5 页） | 全为 B | 上表中这 5 页的 **B** 行 | FA-23 与 MA-19 已有判定函数（`earningsPerShareClaims`、`cashBudgetClaims`），只需移到 contracts 层并登记子路径，先立下模式；其余 3 页同在 `management/`，判定都很小 |
| 后续 2 | FA-8、FA-9、FA-10、FA-12、FA-19、FA-21、FA-22（7 页） | 全为 B | 上表中这 7 页的 **B** 行 | 都需要新建判定函数（目前只在组件与 ✦ 里各算一遍），沿用后续 1 的 contracts 模式；建议在后续 1 合并后开工 |

## 5. 顺带发现（不在本任务范围，报 PO）

- `infra/demo-ai-profit-appropriation.ts:11`：演示回答总说“先弥补以前年度亏损 {lossRecovered}”，`lossRecovered` 为 `0.00` 时也这么说。这是 ✦ 回答文本，按任务书“不在范围”，未改。
- `infra/demo-ai-inventory-write-down.ts:19-22`：演示回答按合计方向说“本期无需调整”，逐项有等额计提与转回时这句话不成立。页面一侧随后续 2 统一判定，✦ 文本本身由 PO 决定是否另立任务。
- C′ 类（仅页面、✦ 不说同一论断）共 6 行：FA-23 `noPotential`、MA-8、MA-12 `extraHourZero`、MA-13 舍入相同、MA-18 `noDecision`、MA-19 `noRepayment`。其中 MA-18、MA-19 两行是省略门控。这些行没有第二个判定位置，不计入 B。若 PO 认为也应纳入同一判定，可在后续任务中追加。
