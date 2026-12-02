# 外币设计（FEAT-03，FX-DES）

- 任务书：[FX-DES](tasks/FX-DES-foreign-currency-design.md)；S36 计划 [D684、D686](tasks/S36.md#s36-期间决定)
- 基线：main `15c7a5b`；所有现状引用按此版本
- 决定：D730–D749、D770–D772（[§17](#17-决定d730d749d770d772)）
- 数据：只用虚构数据；不读取真实旧账、4173 账套或 `.bak` 文件
- 用户可见变化：本设计无；切片合并后才有

## 1 范围

做：
- 一个法人一个会计币；贸易发票、贷项、预收预付、付款收款与核销可以用外币（原币）；
- 人工维护的汇率（即期、期末两类），带版本，新汇率不改历史；
- 未结项部分结算的已实现差额，未结项、外币现金科目与外币 GL 科目的连续重估（未实现差额，按增量）；
- 外币采购入库成本；核对公式在双币下成立；
- 报告币放在最后一个功能切片。

不做（任务书“不在范围”与本设计另定）：
- 联网汇率源、套期与远期、多会计币；
- 手工凭证过外币科目、外币之间的资金调拨（列入待决，[§16](#16-待决项)）；
- 仅损失、恢复历史基准两种重估方法（OQ-06 要求它们是不同的显式方法；本期只做标准方法，另两种列入待决）；
- 汇率文件导入（[§4.5](#45-录入方式比较) 比较后延后）。

## 2 术语

| 中文 | English | 本设计中的含义 |
| --- | --- | --- |
| 原币 | transaction currency | 单据、未结项、付款上用户录入的币种 |
| 会计币 | accounting currency | 法人记账的币种，`ledger_companies.currency`（`packages/infra/migrations/sqlite/002-master-data.sql:6`）；GL 金额一律为会计币 |
| 报告币 | reporting currency | 对外报告用的币种；可以不同于会计币（[§10](#10-报告币)） |
| 汇率 | exchange rate | 1 个“换算因子”单位的原币折合多少会计币（直接标价） |
| 换算因子 | quotation factor | 汇率所对应的原币单位数，如 JPY 常按 100 |
| 即期汇率 | spot rate | 单据、付款、预收预付按业务日取的汇率 |
| 期末汇率 | closing rate | 重估按重估日取的汇率 |
| 历史会计币金额 | historical accounting amount | 原币按单据汇率换算并固定下来的会计币金额，记作 H |
| 未实现差额 | unrealized difference | 重估累计在一个未结项或科目上的会计币差额，记作 U |
| 已实现差额 | realized difference | 结算时实际会计币金额与 H 份额之差 |
| 重估 | revaluation | 按期末汇率把外币余额调到目标会计币金额，只记增量 |
| 货币性项目 | monetary item | 未结项、现金、外币 GL 余额；存货等非货币项目不重估（OQ-06） |

## 3 金额字段清单（问题 1，DES-2）

“原币”列：该字段现在存的金额是否就是原币。现在原币必须等于会计币（`packages/core/src/domain/trade-calculation-input.ts:35-40`），所以现有字段的值同时是两者；本设计规定**现有字段一律保持原币语义**（与同表的 `currency` 列一致），会计币放到新增的旁表（[§13](#13-schema-与迁移草案)），旁表没有行即表示“原币就是会计币、汇率 1”。

| 表 / 契约 | 字段 | 位置 | 原币 | 汇率引用 | 会计币 | 说明 |
| --- | --- | --- | --- | --- | --- | --- |
| `ledger_companies` | `currency`、`scale` | `002-master-data.sql:6-7` | — | — | 定义 | 会计币与精度；没有报告币列 |
| `journal_lines` | `debit_minor`、`credit_minor` | `004-journals.sql:49-50` | 否 | 旁表 | **是**（不变） | GL 只记会计币；外币行在 `journal_line_currency` 记原币与汇率 |
| `journal_seals` | `turnover_minor` | `004-journals.sql:64` | 否 | 否 | 是 | 不变 |
| `trade_orders` | `currency` | `010-trade-documents.sql:6` | 币种 | 否 | 否 | 订单只记原币；不过账 |
| `trade_order_lines` | net / tax / gross | `010-trade-documents.sql:26-28` | 是 | 否 | 否 | 同上 |
| `trade_documents` | `currency`；net / tax / gross | `010-trade-documents.sql:44`、`:52-54` | 是 | **新增**（单据快照） | **新增**（旁表） | 发票、贷项 |
| `trade_document_lines` | net、tax、gross、deductible、expected_net | `010-trade-documents.sql:86-92` | 是 | 继承单据 | **新增**（旁表，逐行换算） | 逐行换算是会计币合计的来源 |
| `open_items` | `currency`；gross / net / tax；remaining_* | `012-trade-adjustments.sql:25`、`:30-35` | 是 | **新增** | **新增**：H 的 gross/net/tax | remaining 仍为原币 |
| `settlements` | applied gross / net / tax；`discount_minor` | `012-trade-adjustments.sql:80-83` | 是 | **新增**（结算日即期） | **新增**：H 份额、U 份额、已实现、现金与折扣会计币 | |
| `trade_actions` | `record`（JSON） | `012-trade-adjustments.sql:118` | 是 | **新增** | **新增**（逐项旁表） | 预收预付、贷项、冲销、取消对未结项的变动 |
| `trade_credit_lines` | net / tax / deductible | `012-trade-adjustments.sql:140-142` | 是 | 继承原发票 | **新增** | |
| `trade_control_segments` | gross、remaining | `012-trade-adjustments.sql:160-161` | 是 | 继承未结项 | 由未结项按段分摊 | 维度分段 |
| `trade_payments` | `receipt`（JSON） | `011-trade-settlements.sql:19` | 是 | **新增** | 结果中带会计币 | 付款回执 |
| `business_events` | `input`（JSON） | `005-business-events.sql:49` | — | — | 是 | 业务事件只用会计币，不改 |
| `trade_quotes` / 行 | `currency`；net / tax / gross | `022-trade-quotes.sql:6`、`:27-29` | 是 | 否 | 否 | 报价不过账 |
| `inventory_movements` | `cost_minor` | `021-inventory.sql:47` | 否 | 否 | **是** | 成本层只用会计币（[§8](#8-库存成本问题-7)） |
| `inventory_layers` | 成本与剩余 | `021-inventory.sql:76-78` | 否 | 否 | 是 | 同上 |
| `inventory_consumptions` | `cost_minor` | `021-inventory.sql:107` | 否 | 否 | 是 | 同上 |
| 契约 `trade-documents.ts` | 金额字段 | `packages/core/src/contracts/trade-documents.ts:14`、`:49-51`、`:114-121`、`:148-170`、`:236,242,251` | 是 | 加 `fx` 只读块 | 加 `fx` 只读块 | 库存成本字段（`:236-251`）为会计币 |
| 契约 `trade-reporting.ts` | 未结项、账龄、核对 | `packages/core/src/contracts/trade-reporting.ts:32`、`:39-41`、`:59-66`、`:77-83` | 未结项、账龄为原币 | — | 核对为会计币 | 账龄按币种分组（[§11](#11-界面问题-10des-7)） |
| 契约 `journals.ts` | 行金额；计划币种 | `packages/core/src/contracts/journals.ts:77-78`、`:129` | 否 | 加可选 `fx` | 是 | |
| 契约 `reports.ts`、`inventory.ts` | 金额 | `packages/core/src/contracts/reports.ts:76,139`；`packages/core/src/contracts/inventory.ts:46-70` | 否 | 否 | 是 | 不变 |

现有的币种校验点（发票、预收预付、结算、核销、订单匹配、业务事件），全部要求“原币 = 会计币”，由 FX-05、FX-06 逐个放开：`packages/core/src/application/trade-documents.ts:667-669`、`trade-action-advance.ts:38`、`trade-action-settlement.ts:26`、`trade-settlement-allocation.ts:72`、`trade-invoice-order-match.ts:45`。业务事件 `business-event-cash.ts:95` 与旧账导入 `packages/infra/src/legacy/import-plan.ts:610-611` 保持只接受会计币。

## 4 汇率（问题 2）

### 4.1 币种

新表 `currencies`（法人、代码、精度 0–4、启用）。会计币一行由迁移按 `ledger_companies` 写入且不可停用；外币精度按法人登记、只查所属法人，不同法人可给同一外币不同精度；新建法人时“同会计币各法人精度一致”的旧校验仍读 `ledger_companies`，只在建法人时执行（D777，[S36](tasks/S36.md#s36-期间决定)；`packages/core/src/application/master-data.ts:124-125`）。没有登记的币种或精度不明时，任何预览报 `FX_CURRENCY_UNKNOWN`（FG-23“币种/精度不明拒绝”）。（D731）

### 4.2 汇率表

`fx_rates`：法人、类型（`spot` 即期 / `closing` 期末）、原币、生效日、版本、汇率（录入为十进制文本，正数，≤ 8 位小数；存为整数 `rate_e8` = 汇率 × 10^8）、换算因子（正整数，1、10、100、1000、10000）、备注、记录时间。（D732）

- 只插入不改不删（触发器）；更正 = 同（类型，原币，生效日）新增一个更高版本，旧版本保留，作为审计；
- 取数：同类型、同原币，生效日 ≤ 业务日的最近一天，取该天最高版本（OQ-06“不晚于交易日的最近有效版本”）；
- 汇率方向固定为“原币 → 会计币”，不存反向，不做交叉汇率。

### 4.3 缺汇率

在**预览**一步拒绝，不写任何表：`FX_RATE_MISSING`（带类型、原币、业务日）。确认时重取一次，结果与预览指纹不同则 `FX_RATE_STALE`（同 TAX R8 的做法）。

### 4.4 快照与重现（FG-23）

每张外币单据、每次外币结算、每个重估批次都记下所用汇率的（类型，原币，生效日，版本）与汇率值、换算因子。之后新增的汇率版本不会改变已有快照，所以：
- 重新打开历史单据，会计币金额由快照重算，结果与当初相同（“正常重现历史折算”）；
- 新汇率只影响之后的预览（“新汇率不改历史凭证”）。（D733）

例：2026-07-01 录入 USD 即期 0.91234567（版本 1），7 月 3 日开票取它；7 月 5 日把 7 月 1 日更正为 0.91000000（版本 2）。7 月 3 日的发票仍按版本 1；7 月 6 日的新发票取版本 2。

### 4.5 录入方式比较

| 方式 | 优点 | 缺点 | 结论 |
| --- | --- | --- | --- |
| 页面逐条录入 | 无新格式，审计简单 | 多币种多日期时慢 | 本期做 |
| CSV 文件导入 | 批量快 | 要定格式、预览与冲突规则 | 延后，待决（PO） |
| 联网取数 | 省事 | 违反本地优先 | 不做 |

## 5 单据与过账（问题 3）

### 5.1 顺序与舍入（D734）

1. 用共享计算器在原币、原币精度下算出全部金额（现有行为；`TradeCalculationInput` 已带会计币参数，`packages/core/src/domain/trade-calculator.ts:33-41`，放开 `trade-calculation-input.ts:35-40` 的相等校验）；
2. 逐行、逐构成换算为会计币：净额、可抵扣税、不可抵扣税（进费用部分）各自换算；
3. 单据合计 = 各行会计币之和；不对合计再换算。

换算公式（精确整数，`bigint`，四舍五入 half-up，负数按绝对值舍入后取负）：

`会计币最小单位 = round( 原币最小单位 × 汇率 × 10^会计币精度 ÷ (换算因子 × 10^原币精度) )`

汇率按 ≤ 8 位小数的十进制整数表示（汇率 × 10^8），所以整个计算无浮点。

例 1（逐行之和 ≠ 合计直接换算）：会计币 EUR（精度 2），USD 即期 0.91234567、因子 1。一行净额 1,000.00 USD、税 200.00 USD：
- 净额 100000 → round(100000 × 0.91234567) = round(91234.567) = **91235**；
- 税 20000 → round(18246.9134) = **18247**；
- 合计 **109482**（1,094.82 EUR）。直接换算合计 120000 得 round(109481.4804) = 109481，差 1；本设计以逐行之和为准，凭证借贷与未结项都用 109482。

例 2（换算因子与零精度）：JPY（精度 0），期末 0.61234567 EUR / 100 JPY。10,000 JPY → round(10000 × 61234567 × 10^2 ÷ (100 × 10^0 × 10^8)) = round(6123.4567) = **6123**（61.23 EUR）。

### 5.2 凭证

外币发票的凭证行与现在相同（控制科目、收入或费用、税科目），金额为 §5.1 的会计币。只有由单据原币换算而来的**交易行**（控制科目、收入或费用（含采购库存品取发票行金额的存货行）、税科目）另写一条 `journal_line_currency`：原币、原币借贷金额、汇率快照。按会计币层成本记账的**历史成本行**（销售出库的销货成本与存货、销售退货回库与冲回、采购退货的存货冲出与差额行）不写；会计币换算为 0 而未写的凭证行也没有旁表行，所以原币借贷不要求平衡。会计币单据的凭证不写旁表行。（D735；细则见 [FX-05](tasks/FX-05-fx-invoice-posting.md#凭证行的原币元数据发票与贷项同一规则)）

税额：按行换算后进税科目；月度税结算按 GL 上的会计币做，不受影响（[税设计](tax-design.md#4-规则表) R2）。

### 5.3 订单与报价

订单、报价只带原币，不换算；由订单开票时按开票日取即期汇率（`trade-invoice-order-match.ts:45` 的币种相等校验改为“订单币 = 发票币”）。

## 6 未结项与核销（问题 4）

### 6.1 未结项

外币未结项保存：原币金额（现有列）、汇率快照、H（会计币 gross/net/tax）。未结项会计币余额 = H 的剩余 + U（[§7](#7-重估问题-5)）。（D735）

### 6.2 部分结算的已实现差额（D736、D776）

结算按原币核销（`applied_*` 仍为原币）；付款日取即期汇率得实际会计币 P。设未结项原币总额 G、H 总额 H₀、本次之前累计核销原币 A₀、本次核销 a、结算前 U 余额 U₀、结算前原币剩余 R₀：
- H 份额 = round(H₀ × (A₀ + a) ÷ G) − H 已消耗（累计舍入式；A₀ 与 H 已消耗都含之前的结算与动作，包括贷项核销；a = R₀ 时等于 H 剩余，尾次吃尽）。按 TL 决定 D776（[S36](tasks/S36.md#s36-期间决定)），结算、核销、原发票贷项等所有动作对同一未结项都用这一个公式，任何动作都不按对方金额覆盖 H 份额。由于 H 已消耗 = round(H₀ × A₀ ÷ G) 且 0 ≤ A₀ + a ≤ G，累计释放始终在 0 与 H₀ 之间、不越过 H₀ 的符号，结清时恰好等于 H₀；
- U 份额 = 各 U 桶份额之和；U 桶是该未结项按（未实现损益科目，维度键）分开的 U 余额 B_k（[§6.6](#66-u-按原科目分桶d770)）；桶份额 = round(B_k × a ÷ R₀)（a = R₀ 时等于 B_k，尾次吃尽）。B_k、R₀ 是本次之前的余额，所以分多次释放与一次释放在结清前可能相差若干单位（每次 ±0.5 舍入，次数多时累积，常见 ±1），结清时累计释放都等于该桶原余额、桶归零，且不越过桶的符号；
- 已实现差额 = P − H 份额（相对未结项计算）；入账方向按未结项余额方向：借方余额项（应收发票、预付）为正记已实现收益、为负记已实现损失；贷方余额项（应付发票、预收）为正记已实现损失、为负记已实现收益；冲回的未实现差额 = U 份额；
- 各桶 B_k 与 R₀ 取结算业务日（截至该日，§7.4）的值；每个桶的份额记到该桶的原科目与维度，借贷与当初入账相反；不按当前设置，也不对“−U 份额”重新套用 §7.2 选科目（D770）。

例 3（应收，EUR 会计币）：1,000.00 USD 发票，即期 0.90 → H₀ = 90000。月末重估期末 0.92 → 目标 92000，U = 2000。次月收 400.00 USD，即期 0.93 → P = 37200：
- H 份额 = round(90000 × 400/1000) = 36000；U 份额 = round(2000 × 400/1000) = 800；
- 分录：借 现金 37200；贷 应收 36800（= 36000 + 800）；借 未实现汇兑收益 800；贷 已实现汇兑收益 1200（= 37200 − 36000）；
- 剩余 600.00 USD：H 剩余 54000，U 剩余 1200。下次期末 0.95 → 目标 57000，U 目标 3000，增量 **1800**；
- 再按 0.95 收清：P = 57000，H 份额 54000，已实现 3000，冲回 U 3000。累计已实现 4200 = 400 × 0.03 + 600 × 0.05 ✓，U 归 0，应收会计币余额归 0。

例 3 的应付镜像（应付发票 1,000.00 USD，0.90，H 90000；期末 0.92 时负债增加 2000，借 未实现损失、贷 应付，记入未实现损失桶）：付 400.00 USD，即期 0.93，P 37200，H 份额 36000，损失桶份额 800。P − H = 1200，应付是贷方余额项，记已实现**损失**：借 应付 36800（36000 + 800），借 已实现汇兑损失 1200；贷 现金 37200，贷 未实现损失 800（借贷各 38000）。

折扣：折扣原币按付款日即期换算；P = 现金会计币 + 折扣会计币，已实现差额仍为 P − H 份额。

### 6.3 现金科目

付款的现金科目二选一：
- 会计币现金科目：只记 P；
- 已登记为外币的现金科目（`account_currencies`），且币种 = 未结项原币：凭证行同时写原币旁表行。
其他组合报 `FX_CASH_CURRENCY`。登记外币现金科目只在该科目还没有任何凭证行时允许，否则 `FX_ACCOUNT_IN_USE`。

### 6.4 其他动作（D737、D776）

| 动作 | 汇率 |
| --- | --- |
| 贷项 | 继承原发票快照（不产生差额）；贷项未结项的 H = 逐行换算之和 |
| 贷项核销到其原发票 | 双方各按 §6.2 自己的累计舍入式取 H 份额（D776，发票侧不再用贷项 H 覆盖）；同一快照下两者通常相等、已实现 0，舍入不同时差额按核销公式计入已实现（见下例）；双方各按 §6.2 逐桶释放自己的 U 份额 |
| 预收 / 预付 | 自身业务日即期；形成反向未结项，H 按此汇率 |
| 预收预付（或贷项）核销到其他未结项 | 双方各按 §6.2 取 H 份额与各桶 U 份额；U 逐桶按原科目冲回（§6.6）；差额 = 贷方余额项的 H 份额（本次借记）− 借方余额项的 H 份额（本次贷记），为正贷记已实现收益，为负借记已实现损失；应收、应付用同一公式，不再按侧取反 |
| 取消、冲销 | 按 `fx_settlement_amounts` / `fx_action_item_amounts` 原记录把 H、已实现取反，按 `fx_unrealized_entries` 的释放记录把 U 逐桶取反，恢复到原对象与原桶；不重取汇率；业务日受 §7.4 约束 |

例 4：发票 1,000.00 USD（0.90，H 90000）；预收 500.00 USD（0.92，H 46000）。核销 500：发票 H 份额 45000，预收 H 份额 46000 → 差额 = 46000（预收，贷方余额项）− 45000（发票，借方余额项）= +1000 → 借 预收 46000，贷 应收 45000，贷 已实现汇兑收益 1000。

例 4 的应付镜像：应付发票 1,000.00 USD（0.90，H 90000）；预付 500.00 USD（0.92，H 46000）。核销 500：差额 = 45000（应付发票，贷方余额项）− 46000（预付，借方余额项）= −1000 → 借 应付 45000，借 已实现汇兑损失 1000，贷 预付 46000（借贷各 46000）。

例 5（两边都已有 U）：发票 1,000.00 USD（0.90，H 90000）与预收 500.00 USD（0.92，H 46000）都在月末按期末 0.95 重估：发票目标 95000，U_i = 5000（借 应收，贷 未实现收益）；预收目标 47500，U_a = 1500（借 未实现损失，贷 预收）。次月核销 500：
- 发票：H 份额 45000，U 份额 round(5000 × 500/1000) = 2500；预收：H 份额 46000，U 份额 1500（尾次吃尽）；
- 分录：借 预收 47500（46000 + 1500）；贷 应收 47500（45000 + 2500）；借 未实现收益 2500；贷 未实现损失 1500；贷 已实现收益 1000（= 46000 − 45000）。借贷各 50000；
- 之后：发票剩余 500.00 USD，H 45000、U 2500，账面 47500 = 500 × 0.95 ✓；预收 H、U、账面全为 0 ✓。
- 取消该核销（业务日晚于核销日）：上述分录全部借贷对调，发票恢复 H 90000、收益桶 5000，预收恢复 H 46000、损失桶 1500。

例 6（例 5 的应付镜像）：应付发票 1,000.00 USD（0.90，H 90000）与预付 500.00 USD（0.92，H 46000）按 0.95 重估：应付负债增加 5000（借 未实现损失、贷 应付，损失桶 5000）；预付资产增加 1500（借 预付、贷 未实现收益，收益桶 1500）。核销 500：
- 应付发票：H 份额 45000，损失桶份额 2500；预付：H 份额 46000，收益桶份额 1500；差额 = 45000 − 46000 = −1000；
- 分录：借 应付 47500（45000 + 2500），借 未实现收益 1500，借 已实现汇兑损失 1000；贷 预付 47500（46000 + 1500），贷 未实现损失 2500。借贷各 50000；
- 之后：应付发票剩余 500.00 USD，H 45000、损失桶 2500，账面 47500 = 500 × 0.95 ✓；预付全为 0 ✓。

贷项核销到已重估的原发票（例：1,000.00 USD 发票 0.90、重估到 0.92、U 2000，贷项 200.00 USD）：贷项 H 18000，发票 H 份额 round(90000 × 200/1000) = 18000，已实现 0；发票 U 份额 400 冲回（借 未实现收益 400，贷 应收 400）。发票剩余 800.00 USD：H 72000、U 1600，账面 73600 = 800 × 0.92 ✓。

舍入例（D776）：应收发票 1.00 USD，汇率 0.901，H₀ = round(90.1) = 90（G = 100）。先收 0.95 USD：H 份额 = round(90 × 95/100) − 0 = round(85.5) = 86。再以同一快照的贷项 0.05 USD 核销结清：贷项 H = round(4.505) = 5；发票 H 份额 = round(90 × 100/100) − 86 = 4，累计 90 = H₀，H 剩余 0。差额 = 贷方余额项 H 5 − 借方余额项 H 4 = +1，记已实现收益：借 贷项未结项 5，贷 应收发票 4，贷 已实现汇兑收益 1。旧写法令发票 H 份额 = 贷项 H 5，累计 91，结清后 H = −1。

### 6.5 汇兑损益科目

新增版本化设置 `fx_settings`：已实现收益、已实现损失、未实现收益、未实现损失四个科目（损益类、普通科目）。缺设置时外币结算或重估预览报 `FX_POLICY_MISSING`（FG-24“缺重估冲销政策拒绝”）。（D739）新的已实现差额与新的重估增量用业务日有效的版本；已记入的 U 冲回不看设置版本，按原桶科目（§6.6）。

“业务日 D 有效的版本”（D771）：每个修订带业务生效日 `effective_from`；取 `effective_from` ≤ D 中最大的那一天上修订号最大的版本。保存新修订时：
- `effective_from` 不得早于已有任何修订的 `effective_from`（生效日单调，不回插），否则 `FX_SETTINGS_BACKDATED`；
- `effective_from` 须晚于已用过设置的最晚业务日（外币结算、动作或重估运行的业务日），否则 `FX_SETTINGS_BACKDATED`；所以已过账日期的选版结果永远不变，重新预览可重现；
- 同一生效日保存多次时修订号大的生效；在该日还没有任何外币过账前可以反复改。
- 补跑：8-05 补跑 7-31 的重估取 `effective_from` ≤ 7-31 的版本；之后（含补跑当天）保存的修订生效日必然晚于已过账日，只影响以后的新增量。运行把所用修订号记在 `settings_revision`。

### 6.6 U 按原科目分桶（D770）

- 每个外币未结项的 U 按（未实现损益科目，维度键）分桶，流水记在 `fx_unrealized_entries`（§13.3）；未结项 U = 各桶之和。同一未结项可以同时有收益桶和损失桶。
- 写入：重估增量按重估日有效的 `fx_settings` 版本（D771）与 §7.2 方向选科目，写入对应桶；金额按对象方向带符号（正 = 账面增加）。
- 释放（结算、核销、贷项）：每个桶按 §6.2 取份额，借贷与当初入账相反，记该桶的原科目与维度。
- 恢复（取消、冲销结算或动作）：按释放流水逐桶取反，回到原桶。
- 取消重估运行：按该运行写入的流水逐桶取反，记原科目（§7.3）。
- 原科目届时不可过账（如已停用）时按现有凭证校验拒绝，不改记到其他科目。
- `fx_settlement_amounts`、`fx_action_item_amounts` 的 `unrealized_acc_minor` 等于同一来源、同一未结项的释放流水合计，两者在同一事务写入。

例 7a（同一设置，两次重估先收益后损失；设置：未实现收益 6611，未实现损失 6621，科目号虚构）：应收发票 1,000.00 USD，0.90，H 90000。
- 7-31 期末 0.92：增量 +2000，借 应收、贷 6611，桶 6611 = +2000；
- 8-31 期末 0.91：目标 91000，增量 −1000，借 6621、贷 应收，桶 6621 = −1000；U = 1000；
- 9-10 收 400.00 USD，即期 0.93，P 37200：H 份额 36000；桶份额 6611 = 800，6621 = −400；U 份额 400；已实现 1200；
- 分录：借 现金 37200，借 6611 800；贷 应收 36400，贷 6621 400，贷 已实现汇兑收益 1200（借贷各 38000）；
- 剩余：H 54000，桶 6611 = 1200、6621 = −600，U 600，账面 54600 = 600 × 0.91 ✓；6611、6621 的 GL 余额分别为贷 1200、借 600，与桶一致。若按净 U 400 套 §7.2 取反，会借 6621 400、不动 6611，GL 科目与桶不再对应——本规则避免这种情况；
- 9-15 取消该收款：上述分录借贷对调，桶恢复 6611 = 2000、6621 = −1000。

例 7b（中途换设置）：同一张发票，`fx_settings` 版本 2（`effective_from` 8-15）把未实现收益改为 6612、损失改为 6622。
- 7-31 期末 0.92：桶 6611 = +2000（版本 1）；8-31 期末 0.95：增量 +3000，贷 6612，桶 6612 = +3000；U = 5000；
- 9-10 收 400.00 USD，即期 0.96，P 38400：H 份额 36000；桶份额 6611 = 800、6612 = 1200；已实现 2400（版本 2 的已实现收益科目）；
- 分录：借 现金 38400，借 6611 800，借 6612 1200；贷 应收 38000，贷 已实现汇兑收益 2400（借贷各 40400）；
- 剩余：H 54000，桶 6611 = 1200、6612 = 1800，账面 57000 = 600 × 0.95 ✓；
- 另一夹具（收款前）：9-05 取消 8-31 运行，冲回 借 6612 3000、贷 应收 3000；即使之后设置再换成版本 3，冲回仍记 6612。

## 7 重估（问题 5）

### 7.1 对象与口径（D738）

三个范围分开运行、分开出凭证，口径不混（FG-24、OQ-06）：

| 范围 | 对象 | 原币余额来源 | 会计币基准 |
| --- | --- | --- | --- |
| `items` | AP/AR 外币未结项 | 未结项原币剩余 | H 剩余 + U |
| `cash` | 登记为外币的现金科目（本系统没有银行子账，以该科目为“银行”） | 旁表原币余额 | 该科目 GL 余额 |
| `gl` | 登记为外币、非控制、非现金的科目 | 旁表原币余额 | 该科目 GL 余额 |

GL 范围不含 AP/AR 控制科目（已由 `items` 处理，OQ-06“GL 排除已由子账处理的控制科目”）。本期没有路径把原币写到 `gl` 范围的科目（手工凭证不能过外币科目，§1），所以 `gl` 运行返回“无对象”；范围先定下来，留给后续切片。

### 7.2 计算（连续、增量，标准方法）

对每个对象：目标会计币 = 原币余额按重估日**期末**汇率换算（§5.1 公式）；增量 = 目标 − 当前会计币基准；只为增量出分录。之后的重估再按新目标算增量，不冲回再重算（OQ-06“连续重估按增量”，FG-24“滚动不重复计差额”）。

- `items`：增量记在该未结项上（U 增加）；先按对象（多段按段）确定对方科目与 U 桶，再按控制科目 × 维度段汇总控制行（分批单元见下）；多段未结项按原币剩余份额分摊，尾差给剩余最大的段，并列时给（控制科目，维度键）顺序中的第一段（1:1:1 分摊 100 得 34、33、33）；
- `cash`、`gl`：增量直接调科目；
- 对方科目按对象方向：资产方向（应收发票、预付、外币现金与资产类 gl 科目）账面增加记未实现收益、减少记未实现损失；负债方向（应付发票、预收、负债类 gl 科目）账面增加记未实现损失、减少记未实现收益。科目取重估日有效的 `fx_settings` 版本（D771）。收益科目只会被贷记、损失科目只会被借记，同一对方科目在一次运行内不会出现相反方向。`items` 的增量写入该科目的 U 桶（§6.6），以对象自身方向带符号；本规则只用于新增量，不用于冲回已有 U；
- 凭证来源模块 `FX`，期间模块 `trade`。
- 分批（D740、D772）：每张凭证 ≤ 500 行，**行数包括对方损益行**。分批单元 = 一个控制键（控制科目，维度）连同它的全部对方分录：控制行为该键所有对象增量的净额（净额 0 时不出控制行），对方分录按（对方科目，维度）分别保留，不与控制净额相抵。例：同一应收键下对象 X +200（贷 未实现收益 200）、对象 Y −100（借 未实现损失 100）→ 借 应收 100、借 未实现损失 100、贷 未实现收益 200；若 Y 为 −200，则不出控制行，只出 借 未实现损失 200、贷 未实现收益 200。单元不拆分（一个单元最多 1 条控制行加该键维度下的收益、损失各 1 条）。按控制键顺序逐个装入；每张凭证内对方行按（对方科目，维度）汇总；装入下一个单元及它新增的对方行会使本张超过 500 行时，另起一张。每张凭证自身借贷平衡；一次运行的全部凭证在同一事务中写入，任一张失败整次回滚；各张增量之和 = 运行总增量。

### 7.3 批次规则

- 同一范围、同一重估日已有有效运行 → `FX_REVALUATION_DUPLICATE`；
- 重估日早于该范围最后一次有效运行日或最后一次取消日，或（`items`）截至重估日仍未结的对象已有业务日晚于重估日的结算或动作 → `FX_REVALUATION_NOT_LATEST`（列出对象）；
- 只能取消某范围的最后一次运行，且运行之后（§7.4 按凭证顺序）它的对象没有新凭证：`items` 看结算与动作，`cash`、`gl` 看该科目的任何凭证行；否则 `FX_REVALUATION_IN_USE`。取消有自己的业务日 C（≥ 重估日），冲回凭证记在 C，按原运行的科目（`items` 按其写入的 U 桶，§6.6）逐行取反，不按当前设置；
- 业务日**不晚于**对象最近一次有效重估日（含同日）的外币结算、动作或外币现金凭证 → `FX_SETTLEMENT_BEFORE_REVALUATION`（先取消重估）；这样 U₀ 总是确定的；
- 外币未结项缺少汇率快照或 H（完整性问题）→ `FX_ITEM_SOURCE_MISSING`，整次运行不写（FG-24“缺未结项来源拒绝”）。外币按 `open_items.currency` ≠ 法人会计币（`ledger_companies.currency`）**先识别**，再 LEFT JOIN `fx_item_amounts` 校验；不能因为没有旁表行就当作会计币跳过；
- 缺期末汇率 → `FX_RATE_MISSING`；缺设置 → `FX_POLICY_MISSING`。

重估不是期间关闭的前置条件（同 TAX D718），期间关闭页不变。

### 7.4 截至口径与事件顺序（D749）

- **截至重估日 D**：三个范围的原币余额、会计币基准都取截至 D 的值，不用当前余额给过去日期记账。`items` 的原币剩余、H 已消耗按业务日 ≤ D 的结算与动作（同账龄投影的 cutoff，`packages/infra/src/storage/trade-reporting-reconciliation.ts:30`）；`cash`、`gl` 的原币余额按业务日 ≤ D 的 `journal_line_currency`，GL 余额按业务日 ≤ D 的凭证行；U 按 §13.4 的有效日计入。
  - 例：7-31 外币现金 100.00 USD，8-03 又收入 50.00 USD，8-05 补跑 7-31 的 `cash` 重估：只重估 100.00；50.00 在下一次重估时按其截至日计入。
  - `items` 不允许这样补跑：若截至 D 仍未结的未结项已有业务日 > D 的结算或动作，它们已按当时的 U₀ 释放份额，补跑会让 U 无法归零，所以整次 `FX_REVALUATION_NOT_LATEST`（§7.3）。
- **同日顺序**：重估在 D 日终生效。业务日 = D 的结算、动作、现金凭证都在重估之前，计入截至 D 的余额；重估确认后再录业务日 ≤ D 的外币业务被拒（§7.3）。
- **“运行之后”按凭证顺序判断**：运行记录 `boundary_sequence` = 确认时 `journal_entries.sequence` 的最大值（`004-journals.sql:24`）。取消时，对象有 sequence 大于它的凭证即 `FX_REVALUATION_IN_USE`；不按日期判断，因此同日先重估后结算也能识别。
- **取消的有效日**：取消运行的业务日 C ≥ D，冲回凭证记在 C；截至 C 之前的报表、核对与 U 仍含原重估，从 C 起不含。之后的新运行重估日须 ≥ C。

## 8 库存成本（问题 7）

- 外币采购入库：成本 = 该发票行**会计币**的进费用部分（净额 + 不可抵扣税），即单据汇率（开票日即期）换算后的值；现在入库成本取计算器的 `expense`（`packages/core/src/application/trade-inventory-receipt.ts:35`），改为取会计币行金额。（D742）
- 成本层、消耗、移动都只存会计币（[库存设计 §6](inventory-design.md#6-核对d649)）；存货是非货币项目，不重估（OQ-06）。
- 采购退货（INV-B，D697 按来源层成本）与销售退货（D698 按消耗）都在会计币上进行；采购贷项继承原发票汇率，所以贷项会计币与来源层成本的差额规则不变，不另设汇兑分录。
- 盘点（INV-C，D755 盘盈成本）只用会计币，与汇率无关。
- 后续在 [库存设计 §9](inventory-design.md#9-后续不在-inv-a) 第 5 项登记“外币采购成本”由本设计落地。

## 9 核对（问题 8）

现有公式（`packages/infra/src/storage/trade-reporting-reconciliation.ts:8-24`）：`differenceMinor = GL − 子账`，`otherSourceMinor = GL − 贸易 GL − 期初`，贸易 GL = 来源模块是 `TRADE` 的凭证行（`:54-57` 的 `other_entries` 取 `IS NOT 'TRADE'`）。

双币下（D741）：
- **子账**（会计币，截至 cutoff）= Σ 未结项（H₀ − 截至 cutoff 的 H 已消耗 + 截至 cutoff 的 U）；会计币未结项（`currency` = 法人会计币）无旁表行，H = 原币、U = 0，结果与现在相同；外币未结项缺旁表行时核对与账龄报 `FX_ITEM_SOURCE_MISSING`，不当作汇率 1；
- **贸易 GL** = 来源模块为 `TRADE` 或 `FX` 的凭证行；`other_entries` 的谓词改为 `json_extract(r.result,'$.module') IS NOT 'TRADE' AND json_extract(r.result,'$.module') IS NOT 'FX'`，保留现有 NULL 语义：没有回执或模块为 NULL 的凭证仍算其他来源（不能写成 `NOT IN`，NULL 会被漏掉；基线 `trade-reporting-reconciliation.ts:54-57`）。重估与结算的汇兑分录都在 `FX` 或 `TRADE` 下，所以不落入 `otherSourceMinor`；
- 存货子账不变（只有会计币）；
- 新增外币现金与 `gl` 范围的检查（只读）：每个外币科目，原币余额按其最近一次重估的期末汇率换算 = GL 余额（若重估后又有业务，则列出未重估的变动，不算差额）。

数字例：例 3 收款 400 后、第二次重估前：子账 = 54000 + 1200 = 55200；GL 应收 = 90000（开票）+ 2000（重估，`FX`）− 36800（收款，`TRADE`）= 55200；差额 0，`otherSourceMinor` 0。

## 10 报告币

### 10.1 决定（问题 6，D743）

- 报告币金额**存储**，不按需换算：每条凭证行在过账时由**原币**独立换算（OQ-06“独立从原币换算会计币和报告币”），存入旁表 `journal_line_reporting`；会计币单据的原币就是会计币。旁表没有行表示报告币 = 会计币。
- 不做折算差额（CTA）：报告币是逐行历史汇率的再表述，不重估；同一凭证报告币借贷不平时，尾差给金额最大的行。
- 期间关闭、年结：照常按会计币；报告币报表读旁表加总，不参与关闭条件。
- 法人新增“报告币”设置；第一张凭证之后不能改（`FX_REPORTING_LOCKED`）。现有法人迁移时报告币 = 会计币。

在 FX-09 合并之前，FR-T02 的“报告币不同继续明确未折算”（`design/requirements.md:39`）继续成立。

### 10.2 风险

OQ-06 规定新账默认报告币 USD、会计币 EUR（`design/requirements.md:138`）。FX-09 一旦落地，新账每张凭证都需要 USD 即期汇率，缺汇率就不能过账。本设计不改默认值，列入待决（[§16](#16-待决项)，用户决定）。

## 11 界面（问题 10，DES-7）

### 11.1 入口

- 主数据组加“汇率”（`/fx-rates`，懒加载），在“贸易设置”之后（`packages/web/src/App.tsx:216`）；币种在本页上方维护；
- 总账组加“汇率重估”（`/fx-revaluations`，懒加载），在“期间关闭”之前（`App.tsx:237`）；汇兑科目设置与外币现金科目登记放在本页（FX-08；现金科目登记届时补列表端点）；
- 发票录入、结算录入加币种选择与汇率显示（现在币种固定为法人币种：`packages/web/src/trade-invoices/invoice-entry-commands.ts:44`、`packages/web/src/trade-orders/order-draft.ts:78`、`packages/web/src/trade-adjustments/action-commands.ts:77`）；发票详情在币种旁显示汇率与会计币（`packages/web/src/TradeInvoiceDetail.tsx:177`）。

### 11.2 线框（1440 宽，单列）

```
汇率                                              [教学提示：原币、会计币、汇率]
币种  代码 | 精度 | 启用      [新增币种]
──────────────────────────────────────────────────────────────
汇率  类型 [即期 ▾]  原币 [USD ▾]  生效日 [2026-07-01]  汇率 [0.91234567]  因子 [1]  [保存]
列表  生效日 | 版本 | 汇率 | 因子 | 记录时间 | 备注          （首 100 条，可翻页；旧版本灰显但可见）
```

```
发票录入（片段）
币种 [USD ▾]  汇率 即期 0.91234567（2026-07-01 v1）  会计币合计 1,094.82 EUR
缺汇率：提示“2026-07-03 没有 USD 即期汇率” + [去录入汇率]
```

```
汇率重估                                         [教学提示：已实现与未实现]
设置  已实现收益 [7810 ▾] 已实现损失 [8810 ▾] 未实现收益 [7820 ▾] 未实现损失 [8820 ▾] [保存]
运行  范围 [未结项 ▾]  重估日 [2026-07-31]  [预览]
      预览表：对象 | 原币 | 原币余额 | 期末汇率 | 目标 | 当前 | 增量   （首 100 行，可翻页）
      合计增量：收益 2,000.00  损失 0.00          [确认重估]
历史  范围 | 重估日 | 对象数 | 增量合计 | 状态 | 凭证      [取消]（只在可取消的运行上）
```

账龄与未结项列表：按原币分组显示，另加会计币合计列；不同原币不相加。

### 11.3 文案键

新文件 `packages/web/src/ui/fx-labels.ts`；导航键加在 `packages/web/src/ui/labels.ts` 现有导航键旁。

| 键 | English | 中文 |
| --- | --- | --- |
| `shell.fxRates` / `shell.fxRevaluations` | Exchange rates / FX revaluation | 汇率 / 汇率重估 |
| `fx.currency` / `scale` | Currency / Decimals | 币种 / 精度 |
| `fx.rateType.spot` / `closing` | Spot / Closing | 即期 / 期末 |
| `fx.rate` / `factor` / `validFrom` / `version` | Rate / Per units / Valid from / Version | 汇率 / 因子 / 生效日 / 版本 |
| `fx.accountingAmount` | Accounting amount | 会计币金额 |
| `fx.realized` / `unrealized` | Realized / Unrealized | 已实现 / 未实现 |
| `fx.scope.items` / `cash` / `gl` | Open items / Cash accounts / GL accounts | 未结项 / 现金科目 / 总账科目 |
| `fx.preview.delta` | Change to post | 本次增量 |
| `fx.preview.none` | Nothing to revalue for {scope}. | {scope} 没有需要重估的对象。 |
| `fx.error.*` | 每个错误码一句，含下一步 | 同左 |
| `fx.teaching.rates` / `fx.teaching.revaluation` | 见下 | 见下 |

教学文字（教学开关关闭时不显示，沿用 `TeachingTip`，`packages/web/src/Inventory.tsx:96-98`）：
- 汇率页：“原币是单据上的币种，会计币是账簿的币种。开票时按当天的即期汇率把原币换成会计币并固定下来；以后改汇率不会改已开的单据。”
- 重估页：“外币应收应付在月末按期末汇率重新折算，差额先记为未实现；收付款时，实际金额与开票时金额的差额才是已实现。每次重估只记与上次相比的变化，不会重复计算。”

键盘与主题：
- Tab 顺序按线框从上到下；保存、预览、确认、取消都是按钮，Enter 触发；取消用确认对话框（`packages/web/src/inventory/use-modal-dialog.ts`），Esc 关闭并把焦点还给取消按钮；
- 只有专业红、专业绿两种主题（`packages/web/src/ui/preferences.ts:3`），收益与损失用文字标明，不只靠颜色；
- 无币种、无汇率、无对象、请求失败分别说明并给出下一步（`design/product-guidelines.md:32`）。

### 11.4 预期 bundle 增长（PROC-11 第 2 项）

| 切片 | 首屏（入口 chunk） | 新路由 chunk | 已有 chunk |
| --- | --- | --- | --- |
| FX-03 汇率页 | ≤ 300 B gzip（一个懒加载声明、一个 Route、一个 NavLink、两个键） | ≤ 7 KB gzip（原估约 300 行、约 30 键为 ≤ 5 KB；验收增至约 1000 行、约 40 键后按 D781 调整） | 按 §11.3 复用 `use-modal-dialog.ts` 拆出的共享 chunk 使库存详情 chunk 变小，接受（D781）；其余不含 fx 代码与样式的 chunk 因入口导出别名重排各允许 ±30 B gzip（D782），fx 代码与样式不得进入这些 chunk |
| FX-08 单据与重估 | ≤ 300 B gzip（同上） | 重估页 ≤ 6 KB gzip（约 400 行、约 40 键） | 发票、结算路由 chunk 各 ≤ +2 KB gzip（币种选择、汇率行、会计币合计） |

估算方法同 [税设计 §7](tax-design.md#7-界面d721)；用 `scripts/measure/bundle-measure.mjs` 的方法实测（本机按 D695 逐步构建）；超出即停下报 TL，不得事后改预算。

## 12 性能（问题 11，D745）

依据：热读 p95 ≤ 1 秒、≤ 100 行预览与确认各 p95 ≤ 2 秒（`design/product-guidelines.md:39-40`）；容量 100 万行 GL（`:41`），现有 trade 夹具 1,000 伙伴、100,000 未结项、100 行发票（`packages/infra/bench/trade-fixture.ts:9-14`）；核对基准（`packages/infra/bench/reconciliation.ts:56`）。

| 场景 | 预算 |
| --- | --- |
| F1 汇率页首屏读、单次取数 | p95 ≤ 1,000 ms（指南 `:39`） |
| F2 外币发票预览、确认，100 行 | 各 p95 ≤ 2,000 ms（指南 `:40`） |
| F3 外币部分结算预览、确认 | 各 p95 ≤ 2,000 ms（指南 `:40`） |
| F4 重估预览、确认，100,000 外币未结项 | 预览 p95 ≤ 2,000 ms；**确认 p95 ≤ 4,000 ms（D820）**。历史：D810 原定两者各 ≤ 2,000 ms（FX-10b 实测预览 p95 18.6 s、确认超过 60 s），确认的 2,000 ms 已被 D820 取代。预览由 FX-11 达标并恢复 F4；确认在 FX-11 中 `budget: null`，由 FX-12 改 U 存储后达标（2,000 ms 在 FX-12 范围内不可达）。若 FX-11 有确认样本会达到每样本 60 s 上限，FX-11 只恢复 F4 预览，完整 F4 由 FX-12 恢复（D816） |
| F5 现有核对与账龄基准（全部会计币数据） | 现有预算不变 |

对 100 万 GL 行的影响：
- 会计币数据不写任何旁表行，`journal_lines` 不加列，行宽不变；
- 核对与账龄对未结项多一次按主键的 LEFT JOIN 旁表（空表），由 F5 验证现有预算仍成立；
- 新索引只在新表上：`fx_rates` 主键（法人，类型，原币，生效日，版本）覆盖取数；`journal_line_currency` 主键（法人，凭证，行号）与（法人，科目）索引供外币科目余额；重估按（法人，原币，状态）读外币未结项，用 `fx_item_amounts` 主键。

F4 若实测超过 2 秒，由 TL 决定预算，不由设计凭空给阈值。TL 已定（D810）：预算同 F2、F3，由 FX-11 先修重估性能再恢复 F4；D816 把确认拆到 FX-12（FX-11 中确认 `budget: null`、记录 p95，不加迁移；FX-12 带迁移 030 达到确认 2,000 ms——该确认目标仅作历史记录，已被 D820 取代为 4,000 ms）。

## 13 schema 与迁移草案

### 13.1 原则（问题 9，D735、D746）

- **旁表，不重建现有表**：现有金额列保持原币，会计币写入只为外币记录建的旁表；**币种等于法人会计币**的记录没有旁表行 = 原币即会计币、汇率 1；外币记录（币种 ≠ 会计币）没有旁表行是完整性错误（§7.3）。所以现有数据**不需要回填**，核对与账龄结果天然不变；也不重建 100,000 行的 `open_items` 或 100 万行的 `journal_lines`。
- 旁表全部只插入不改不删（同 `021-inventory.sql:67-68` 写法），取消与冲销走新记录。
- 四个迁移，串行；开发时按合并顺序取号（D685），下称 A、B、C、D。

### 13.2 迁移 A（FX-02）：币种、汇率、外币科目、设置

```sql
CREATE TABLE currencies (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  code TEXT NOT NULL CHECK(length(code)=3 AND code GLOB '[A-Z][A-Z][A-Z]'),
  scale INTEGER NOT NULL CHECK(typeof(scale)='integer' AND scale BETWEEN 0 AND 4),
  active INTEGER NOT NULL CHECK(active IN (0,1)),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,code)
) WITHOUT ROWID;
INSERT INTO currencies SELECT company_id,currency,scale,1,'1970-01-01T00:00:00.000Z' FROM ledger_companies;

CREATE TABLE fx_rates (
  company_id TEXT NOT NULL,
  rate_type TEXT NOT NULL CHECK(rate_type IN ('spot','closing')),
  currency TEXT NOT NULL,
  valid_from TEXT NOT NULL CHECK(length(valid_from)=10),
  version INTEGER NOT NULL CHECK(typeof(version)='integer' AND version>=1),
  rate_e8 INTEGER NOT NULL CHECK(typeof(rate_e8)='integer' AND rate_e8>0),  -- 汇率 × 10^8
  factor INTEGER NOT NULL CHECK(factor IN (1,10,100,1000,10000)),
  note TEXT NOT NULL CHECK(length(note)<=200),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,rate_type,currency,valid_from,version),
  FOREIGN KEY(company_id,currency) REFERENCES currencies(company_id,code)
) WITHOUT ROWID;

CREATE TABLE account_currencies (                 -- 外币现金与 gl 范围科目；登记时该科目须无凭证行
  company_id TEXT NOT NULL,
  account TEXT NOT NULL,
  currency TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,account),
  FOREIGN KEY(company_id,account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,currency) REFERENCES currencies(company_id,code)
) WITHOUT ROWID;

CREATE TABLE fx_settings (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision>=1),
  realized_gain TEXT NOT NULL, realized_loss TEXT NOT NULL,
  unrealized_gain TEXT NOT NULL, unrealized_loss TEXT NOT NULL,
  effective_from TEXT NOT NULL CHECK(length(effective_from)=10), -- 业务生效日（D771）
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,revision)
  -- 四个科目各一条 FOREIGN KEY(company_id,x) REFERENCES accounts(company_id,code)
);
```

触发器：四表禁止 UPDATE、DELETE（`currencies.active` 例外：只允许 1→0 且不能停用会计币）；会计币不能出现在 `fx_rates.currency` 与 `account_currencies.currency`；插入 `account_currencies` 时该科目在 `journal_lines` 中不能有行，且不能是控制科目。

### 13.3 迁移 B（FX-04）：会计币旁表

```sql
CREATE TABLE fx_document_amounts (                -- 外币发票（贷项的快照在其未结项的 fx_item_amounts，FX-04、FX-05）
  company_id TEXT NOT NULL, document_id TEXT NOT NULL,
  rate_type TEXT NOT NULL, currency TEXT NOT NULL, valid_from TEXT NOT NULL, version INTEGER NOT NULL,
  rate_e8 INTEGER NOT NULL, factor INTEGER NOT NULL,          -- 快照（FG-23）
  net_acc_minor INTEGER NOT NULL, tax_acc_minor INTEGER NOT NULL, gross_acc_minor INTEGER NOT NULL,
  CHECK(gross_acc_minor=net_acc_minor+tax_acc_minor),
  PRIMARY KEY(company_id,document_id),
  FOREIGN KEY(company_id,document_id) REFERENCES trade_documents(company_id,document_id),
  FOREIGN KEY(company_id,rate_type,currency,valid_from,version) REFERENCES fx_rates(company_id,rate_type,currency,valid_from,version)
) WITHOUT ROWID;
CREATE TABLE fx_document_line_amounts (
  company_id TEXT NOT NULL, document_id TEXT NOT NULL, line_id TEXT NOT NULL,
  net_acc_minor INTEGER NOT NULL, deductible_tax_acc_minor INTEGER NOT NULL,
  expense_tax_acc_minor INTEGER NOT NULL, gross_acc_minor INTEGER NOT NULL,
  CHECK(gross_acc_minor=net_acc_minor+deductible_tax_acc_minor+expense_tax_acc_minor),
  PRIMARY KEY(company_id,document_id,line_id),
  FOREIGN KEY(company_id,document_id) REFERENCES fx_document_amounts(company_id,document_id),
  FOREIGN KEY(company_id,document_id,line_id) REFERENCES trade_document_lines(company_id,document_id,line_id)
) WITHOUT ROWID;
CREATE TABLE fx_item_amounts (                    -- 外币未结项的汇率快照与 H
  company_id TEXT NOT NULL, item_id TEXT NOT NULL,
  rate_type TEXT NOT NULL, currency TEXT NOT NULL, valid_from TEXT NOT NULL, version INTEGER NOT NULL,
  rate_e8 INTEGER NOT NULL, factor INTEGER NOT NULL,
  gross_acc_minor INTEGER NOT NULL CHECK(gross_acc_minor>0), net_acc_minor INTEGER NOT NULL, tax_acc_minor INTEGER NOT NULL,
  CHECK(gross_acc_minor=net_acc_minor+tax_acc_minor),
  PRIMARY KEY(company_id,item_id),
  FOREIGN KEY(company_id,item_id) REFERENCES open_items(company_id,item_id),
  FOREIGN KEY(company_id,rate_type,currency,valid_from,version) REFERENCES fx_rates(company_id,rate_type,currency,valid_from,version)
) WITHOUT ROWID;
CREATE TABLE fx_settlement_amounts (
  company_id TEXT NOT NULL, settlement_id TEXT NOT NULL, item_id TEXT NOT NULL,
  rate_type TEXT NOT NULL, currency TEXT NOT NULL, valid_from TEXT NOT NULL, version INTEGER NOT NULL,
  rate_e8 INTEGER NOT NULL, factor INTEGER NOT NULL,
  hist_acc_minor INTEGER NOT NULL,                -- H 份额
  unrealized_acc_minor INTEGER NOT NULL,          -- 冲回的 U 份额
  paid_acc_minor INTEGER NOT NULL,                -- P（含折扣会计币）
  discount_acc_minor INTEGER NOT NULL,
  realized_acc_minor INTEGER NOT NULL,            -- = P − H 份额
  CHECK(realized_acc_minor=paid_acc_minor-hist_acc_minor),
  PRIMARY KEY(company_id,settlement_id,item_id),
  FOREIGN KEY(company_id,settlement_id,item_id) REFERENCES settlements(company_id,settlement_id,item_id),
  FOREIGN KEY(company_id,rate_type,currency,valid_from,version) REFERENCES fx_rates(company_id,rate_type,currency,valid_from,version)
) WITHOUT ROWID;
CREATE TABLE fx_action_item_amounts (             -- 贷项、预收预付核销、取消、冲销对外币未结项的会计币变动
  company_id TEXT NOT NULL, action_id TEXT NOT NULL, item_id TEXT NOT NULL,
  hist_acc_minor INTEGER NOT NULL, unrealized_acc_minor INTEGER NOT NULL, realized_acc_minor INTEGER NOT NULL,
  PRIMARY KEY(company_id,action_id,item_id),
  FOREIGN KEY(company_id,action_id,item_id) REFERENCES trade_action_items(company_id,action_id,item_id)
) WITHOUT ROWID;
CREATE TABLE fx_unrealized_entries (             -- 未结项 U 按原损益科目分桶的流水（§6.6，D770）
  company_id TEXT NOT NULL, item_id TEXT NOT NULL,
  source_kind TEXT NOT NULL CHECK(source_kind IN ('revaluation','settlement','action')),
  source_id TEXT NOT NULL,                        -- run_id（含取消运行）/ settlement_id / action_id
  pl_account TEXT NOT NULL, dimension_key TEXT NOT NULL,
  effective_date TEXT NOT NULL CHECK(length(effective_date)=10), -- 运行的 accounting_date 或结算、动作的业务日
  amount_acc_minor INTEGER NOT NULL CHECK(amount_acc_minor<>0),  -- 按对象方向带符号，正 = 账面增加
  PRIMARY KEY(company_id,item_id,source_kind,source_id,pl_account,dimension_key),
  FOREIGN KEY(company_id,item_id) REFERENCES open_items(company_id,item_id)
) WITHOUT ROWID;
CREATE TABLE journal_line_currency (              -- 只为外币行写
  company_id TEXT NOT NULL, entry_id TEXT NOT NULL, line_no INTEGER NOT NULL,
  account TEXT NOT NULL, currency TEXT NOT NULL,
  debit_txn_minor INTEGER NOT NULL CHECK(debit_txn_minor>=0),
  credit_txn_minor INTEGER NOT NULL CHECK(credit_txn_minor>=0),
  rate_e8 INTEGER NOT NULL, factor INTEGER NOT NULL,
  PRIMARY KEY(company_id,entry_id,line_no),
  FOREIGN KEY(company_id,entry_id,line_no) REFERENCES journal_lines(company_id,entry_id,line_no)
) WITHOUT ROWID;
CREATE INDEX journal_line_currency_account ON journal_line_currency(company_id,account,currency);
```

### 13.4 迁移 C（FX-07）：重估

```sql
CREATE TABLE fx_revaluation_runs (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL,
  scope TEXT NOT NULL CHECK(scope IN ('items','cash','gl')),
  revaluation_date TEXT NOT NULL CHECK(length(revaluation_date)=10),
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10), -- 原运行 = 重估日；取消运行 = 取消日 C（§7.4）
  boundary_sequence INTEGER NOT NULL,             -- 确认时 journal_entries.sequence 最大值
  cancels TEXT,                                   -- 取消运行指向原运行；取消运行不写 lines，按原运行行取反
  CHECK(cancels IS NOT NULL OR accounting_date=revaluation_date),
  settings_revision INTEGER NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,run_id),
  UNIQUE(company_id,cancels)
);
CREATE TABLE fx_revaluation_lines (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL,
  object_kind TEXT NOT NULL CHECK(object_kind IN ('item','account')),
  object_id TEXT NOT NULL,                        -- item_id 或科目代码
  currency TEXT NOT NULL, balance_txn_minor INTEGER NOT NULL,
  rate_type TEXT NOT NULL, valid_from TEXT NOT NULL, version INTEGER NOT NULL, rate_e8 INTEGER NOT NULL, factor INTEGER NOT NULL,
  target_acc_minor INTEGER NOT NULL, before_acc_minor INTEGER NOT NULL,
  delta_acc_minor INTEGER NOT NULL CHECK(delta_acc_minor=target_acc_minor-before_acc_minor),
  PRIMARY KEY(company_id,run_id,object_kind,object_id)
) WITHOUT ROWID;
CREATE TABLE fx_revaluation_journals (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL, journal_id TEXT NOT NULL,
  PRIMARY KEY(company_id,run_id,journal_id),
  FOREIGN KEY(company_id,journal_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
```

截至 cutoff 的未结项 U = Σ `fx_unrealized_entries.amount_acc_minor`（`effective_date` ≤ cutoff）；按（`pl_account`，`dimension_key`）分组即各桶。原运行、取消运行（记在 C）、结算与动作在各自事务内写流水；`items` 运行写入的流水合计 = 该运行 `object_kind='item'` 的 `delta` 合计（取消运行取反）。

### 13.5 迁移 D（FX-09）：报告币

`ledger_companies` 不改；新增 `company_reporting`（法人、报告币、记录时间；迁移写入会计币）与 `journal_line_reporting`（法人、凭证、行号、报告币借、贷、汇率快照，只为报告币 ≠ 会计币的法人写）。

### 13.6 回填与升级路径（D657，DES-5）

- 回填：只有迁移 A 写 `currencies`（每个法人一行会计币）与迁移 D 写 `company_reporting`（报告币 = 会计币）；其余旁表全空。
- 共同夹具（虚构）：已过账 AP、AR 发票各若干（含两个维度组合）；一张 AR 发票部分收款；一笔预收核销；一张贷项；固定核对 cutoff 2026-07-31、账龄日 2026-08-15。
- 每个迁移两条升级路径，各做一次**升级前后对照**：
  - ① 紧邻：在合并前实际 base 的最新迁移版本上建夹具，取核对与账龄输出 O₁；升级本迁移后取 O₂；O₁ = O₂ 逐字段。
  - ② 全链：在 020 上建同语义夹具，先升级到紧邻基线（本迁移之前的最新版本，经 021、022、INV-09 的 023、TAX-02 及届时已合并的迁移），在该版本语义下取 O₁；再升级本迁移取 O₂；O₁ = O₂ 逐字段。这样 020 之后新增的报表行为不会混入 FX 回归。另断言 020 时写入的业务表逐行哈希在升级到本迁移后保持（020 → 本迁移保真）。
- 每条路径核对：`journal_entries`、`journal_lines`、`open_items`、`settlements`、`trade_actions`、`receipts` 行数与逐行哈希不变；新表为空（A 的 `currencies`、D 的 `company_reporting` 等于法人数）；核对与账龄按上面 O₁ = O₂ 比较；`PRAGMA foreign_key_check`、`integrity_check` 通过。

## 14 验收（FX-AC，DES-3）

| 编号 | 验收 | 方法 | 环境 |
| --- | --- | --- | --- |
| FX-AC-1 | 换算纯函数：§5.1 例 1 得 91235、18247、合计 109482；例 2 得 6123；负数对称；汇率 9 位小数、因子非法、精度 5 被拒 | 单元测试 | Linux CI |
| FX-AC-2 | 汇率取数：生效日 ≤ 业务日的最近一天、最高版本；§4.4 例两张发票分别取版本 1、2；没有汇率时预览 `FX_RATE_MISSING`，无写入 | 集成测试 | 全平台 |
| FX-AC-3 | 币种：未登记币种或停用币种 `FX_CURRENCY_UNKNOWN`；会计币不能停用、不能有汇率 | 集成测试 | 全平台 |
| FX-AC-4 | 历史重现：开票后录入同日新版本汇率，重新读发票、未结项、凭证，会计币金额与快照不变；新发票取新版本 | 集成测试 | 全平台 |
| FX-AC-5 | 汇率审计：UPDATE、DELETE 被拒；更正只能新增版本，旧版本可查 | 存储测试 | 全平台 |
| FX-AC-6 | 外币发票过账：凭证会计币 = 逐行换算之和，借贷平衡；每条交易行（控制、收入或费用、税）恰有一条原币旁表，历史成本行（销货成本、存货出入与退货差额）没有；会计币发票不写旁表 | 集成测试 | 全平台 |
| FX-AC-7 | 部分结算：§6.2 例 3 两次收款的分录、H/U 份额、已实现 1200 与 3000、第二次重估增量 1800、结清后 U 与会计币余额为 0 | 集成测试 | 全平台 |
| FX-AC-8 | 核销与 U 冲回：例 4 收益 1000，其应付镜像借记已实现**损失** 1000、凭证平衡；例 5 与例 6（应付镜像）逐行断言科目、借贷方向、金额，及核销后余额；例 3 应付镜像付款借记已实现损失 1200；例 5 取消后各桶恢复；贷项核销到已重估原发票只冲 U、已实现 0、剩余账面 73600（仅此例两边 H 份额相等，已实现为 0）；D776 舍入例（§6.4）：先收 0.95 USD，再以贷项 0.05 USD 结清，断言凭证借 贷项未结项 5、贷 应收发票 4、贷 已实现汇兑收益 1 且平衡，结清后发票 H 为 0，子账与控制科目 GL 一致；例 7a、7b（§6.6）断言每行实际科目（6611、6621、6612）与借贷，收款后各桶余额与 6611、6612、6621 的 GL 余额一致，取消收款后各桶恢复原值；取消与冲销镜像原会计币 | 集成测试 | 全平台 |
| FX-AC-9 | 现金科目：外币现金科目币种不符 `FX_CASH_CURRENCY`；已有凭证行的科目登记外币 `FX_ACCOUNT_IN_USE` | 集成测试 | 全平台 |
| FX-AC-10 | 缺政策：没有 `fx_settings` 时外币结算与重估预览 `FX_POLICY_MISSING`，无写入；选版（D771）：同一生效日两次保存取修订号大者；补跑旧日期的重估取当时生效的版本，`settings_revision` 记录该版本；生效日回插或不晚于已用设置的最晚业务日 `FX_SETTINGS_BACKDATED`、无写入 | 集成测试 | 全平台 |
| FX-AC-11 | 重估（items）：增量 = 目标 − 当前；连续两次只记增量；分录按控制科目 × 维度，对方为未实现收益或损失（按 §7.2 方向）；三段 1:1:1 分摊 100 得 34、33、33；分批：≥ 600 个控制行且同时有正负增量的夹具，断言每张凭证 ≤ 500 行（含对方行）、各自借贷平衡、各张增量之和 = 总增量，并逐键核对：每个净额非零的控制键在全部凭证中恰好出现一次、金额等于输入对象增量之和，净额为零的键不出控制行，每张的对方行等于该张所装单元的对方分录按（对方科目，维度）的汇总，全部对方行之和等于各 U 桶本次写入（防止正负成对的行一起漏掉）；同键混合：+200 收益、−100 损失 → 控制 100、收益 200、损失 100 三行；同键净零：+200、−200 → 无控制行、收益 200 与损失 200 两行，凭证平衡；注入第二张写入失败时整次无写入 | 集成测试 | 全平台 |
| FX-AC-12 | 重估批次：同日 `FX_REVALUATION_DUPLICATE`；早于最后一次运行或取消日 `FX_REVALUATION_NOT_LATEST`；items 补跑遇到 D 之后已有结算 `FX_REVALUATION_NOT_LATEST`；运行后对象有新凭证（items 结算或动作；cash 该科目任何凭证）取消 `FX_REVALUATION_IN_USE`；取消运行按原桶科目冲回（例 7b：设置已换到版本 3，冲回仍记 6612）；重估后再录业务日 = D（同日）与 < D 的结算都 `FX_SETTLEMENT_BEFORE_REVALUATION` | 集成测试 | 全平台 |
| FX-AC-13 | 来源缺失：夹具含一个有效外币未结项和一个被删 `fx_item_amounts` 的外币未结项（测试库关触发器），外币按 `open_items.currency` ≠ 会计币识别；重估 `FX_ITEM_SOURCE_MISSING` 并列出该项，运行、行、凭证三表行数不变；核对与账龄同样报该错误，不当作汇率 1 | 集成测试 | 全平台 |
| FX-AC-14 | 口径与截至：items、cash、gl 三个范围分开运行、分开凭证；gl 范围不含 AP/AR 控制科目，本期返回“无对象”、不写凭证；cash 补跑：7-31 有 100.00 USD、8-03 再入 50.00，8-05 补跑 7-31 只重估 100.00；取消日 C 之前的 cutoff 核对仍含原重估，C 起不含 | 集成测试 | 全平台 |
| FX-AC-15 | 核对：例 3 每一步之后 AP/AR 核对差额 0、`otherSourceMinor` 0；FX 模块凭证计入贸易 GL；没有回执（模块为 NULL）的凭证仍计入 `otherSourceMinor`；没有任何 FX 旁表行的现有夹具，核对结果与基线逐字段相同 | 集成测试 | 全平台 |
| FX-AC-16 | 外币采购入库：存货成本 = 发票行会计币进费用部分；采购退货、销售退货、盘点不产生汇兑分录；存货核对差额 0 | 集成测试 | 全平台 |
| FX-AC-17 | 迁移：A–D 每个迁移按 §13.6 在紧邻与全链两条路径上各做一次升级前后对照（同一夹具、cutoff 2026-07-31、账龄日 2026-08-15），核对与账龄 O₁ = O₂ 逐字段；全链另证 020 业务表逐行哈希保持 | 迁移测试 | Linux CI |
| FX-AC-18 | HTTP：每个新端点成功一条、每个错误码一条，错误响应形状同现有路由 | HTTP 测试 | 全平台 |
| FX-AC-19 | 界面：zh/en × 红/绿 × 教学开/关，1440 与 390 宽；汇率页、发票币种与汇率、重估页各区可见；缺汇率、无对象、失败有说明与下一步；键盘全程可用，焦点返回正确 | R3 浏览器取证 | Windows（D442 时段） |
| FX-AC-20 | bundle：§11.4 各项 | bundle 测量 | 本机（D442 时段） |
| FX-AC-21 | 性能：F1–F3 达到预算；F4 全部样本成功且达到预算（D810；预览 FX-11，确认 FX-12，D816；确认 4,000 ms，D820）；F5 现有预算不变 | bench | Linux CI |
| FX-AC-22 | 报告币：报告币 ≠ 会计币的新法人，凭证行报告币由原币独立换算并存储，尾差给最大行；第一张凭证后改报告币 `FX_REPORTING_LOCKED`；现有法人报告币 = 会计币、报表不变 | 集成测试 | 全平台 |

### 14.1 FG-23、FG-24、OQ-06 逐句落点

| 原句 | 落点 |
| --- | --- |
| FG-23 录入原币、会计币/报告币、汇率类型/日期及精度 | §4.1、§4.2、§10；FX-AC-2、3、22 |
| 输出可追来源的换算金额 | §4.4 快照；§13.3 旁表带汇率主键；FX-AC-4、6 |
| 正常重现历史折算 | §4.4；FX-AC-4 |
| 缺汇率/币种/精度不明拒绝 | §4.1、§4.3；FX-AC-2、3 |
| 新汇率不改历史凭证 | §4.4；FX-AC-4、5 |
| FG-24 选外币未结项/GL/银行进行连续重估及结算 | §7.1（items、gl、cash）；§6.2 |
| 区分已实现/未实现差额 | §6.2、§6.5；FX-AC-7 |
| 正常重估滚动及部分结算不重复计差额 | §7.2 增量；§6.2 U 份额；FX-AC-7、11 |
| 缺未结项来源/重估冲销政策或重复批次拒绝 | §7.3；FX-AC-10、12、13 |
| AR/AP、GL 与银行口径不混同 | §7.1；FX-AC-14 |
| OQ-06 新账默认会计币 EUR、报告币 USD | §10.2 风险，§16 待决（用户） |
| 币种精度显式配置 0–4 位 | §4.1；FX-AC-3 |
| 人工汇率正向/类型/日期/换算因子保留，最多 8 位小数 | §4.2；FX-AC-1、5 |
| 取不晚于交易日的最近有效版本，缺率拒绝 | §4.2、§4.3；FX-AC-2 |
| 独立从原币换算会计币和报告币，精确定点 | §5.1、§10.1；FX-AC-1、22 |
| AR/AP 按未结项，银行按子账，GL 排除已由子账处理的控制科目 | §7.1（没有银行子账，以外币现金科目代替，D738）；FX-AC-14 |
| 部分核销只冲对应未实现差额并独立确认已实现差额，尾次吃尽余额 | §6.2；FX-AC-7 |
| 连续重估按增量 | §7.2；FX-AC-11 |
| 标准、仅损失及恢复历史基准为不同显式方法 | 本期只做标准方法；另两种待决（§16） |
| 非货币历史成本项目不重估 | §8；FX-AC-16 |

## 15 切片（问题 12，DES-4，D747）

先做汇率与只读显示（FX-01..03），再做单据（FX-04..05）：汇率表是一切换算的前提，且单独上线不影响现有单据。

| 切片 | 范围 | 依赖 | 写入域 | 加迁移 | 新测试文件 | D442 时段 |
| --- | --- | --- | --- | --- | --- | --- |
| [FX-01](tasks/FX-01-fx-domain.md) | 纯函数：换算、取数选择、H/U 份额、重估增量 | 本设计合并 | `packages/core/src/domain/fx.ts` | 否 | 是 | 否 |
| [FX-02](tasks/FX-02-fx-rates-schema.md) | 迁移 A；币种、汇率、外币科目、设置的存储、服务与 HTTP | 本设计合并；FX-01 合并（服务调用 `parseRate`，迁移与存储可先行准备）；TAX-02 合并后取号 | 迁移 A、`infra/src/storage/fx-*.ts`、`application/fx-rates*.ts`、`contracts/fx.ts`、`infra/src/http/fx.ts`、`master-data-companies.ts:24-29` | **是（A）** | 是 | 否 |
| [FX-03](tasks/FX-03-fx-rates-page.md) | 汇率页（币种、汇率版本）、导航、文案 | FX-02 | `packages/web/src/FxRates*.tsx`、`ui/fx-labels.ts`、`App.tsx`、`ui/labels.ts` | 否 | 是（e2e） | 是 |
| [FX-04](tasks/FX-04-fx-amounts-schema.md) | 迁移 B；旁表读写；核对与账龄读会计币（全部会计币数据结果不变） | FX-02 | 迁移 B、`infra/src/storage/fx-amounts*.ts`、`trade-reporting-reconciliation.ts`、`trade-reporting-projection.ts` | **是（B）** | 是 | 否 |
| [FX-05](tasks/FX-05-fx-invoice-posting.md) | 外币发票、贷项过账；订单开票；入库成本；账龄合计按币种（D778） | FX-01、FX-04 | `application/trade-documents.ts`（≤ +100 净增，见可读性）、`trade-invoice-order-match.ts`、`trade-inventory-receipt.ts`、`domain/trade-calculation-input.ts` | 否 | 是 | 否 |
| [FX-06](tasks/FX-06-fx-settlement-actions.md) | 外币结算、预收预付、核销、取消冲销；已实现差额 | FX-05 | `application/trade-action-*.ts`、`trade-settlement-*.ts` | 否 | 是 | 否 |
| [FX-07](tasks/FX-07-fx-revaluation.md) | 迁移 C；重估三范围；`FX` 适配器；核对计入 `FX` | FX-06 | 迁移 C、`application/fx-revaluation*.ts`、`posting-adapters.ts`、`journals.ts:90`、`trade-reporting-reconciliation.ts:54-57` | **是（C）** | 是 | 否 |
| FX-08（[任务书](tasks/FX-08-fx-documents-revaluation-ui.md)；D821 拆为 08a、08b、08c） | 单据币种与汇率、结算、重估页、账龄按币种 | FX-06、FX-07 | `packages/web/src/trade-*`、`FxRevaluation*.tsx` | 否 | 是（e2e） | 是 |
| FX-09 | 迁移 D；报告币 | FX-07 | 迁移 D、`application/journals.ts`、报表读 | **是（D）** | 是 | 否 |
| [FX-10](tasks/FX-10-fx-bench.md) | bench F1–F5（分 FX-10a、FX-10b，D794）；F4 移到 FX-11（D810） | FX-10b：FX-10a、FX-06（F3）；FX-10a 现在可做 | `packages/infra/bench/fx.ts`、`.github/workflows/bench.yml` | 否 | 否 | 否 |
| [FX-11](tasks/FX-11-fx-revaluation-performance.md) | 重估预览性能（D797 规模 p95 ≤ 2 s），恢复 F4，确认 `budget: null`（D810、D816） | FX-07、FX-10b、INV-17a | `application/fx-revaluation*.ts`、`infra/src/storage/fx-revaluation*.ts`、`packages/infra/bench/fx*.ts` | 否 | 是 | 否 |
| [FX-12](tasks/FX-12-fx-unrealized-storage.md) | U 与重估行存储按项有界，确认 p95 ≤ 4 s（D816、D820） | FX-11 | `migrations/sqlite/030-*.sql`、`storage/migrations.ts`、`storage/fx-amounts*.ts`、`fx-settlement-amounts.ts`、`fx-revaluation*.ts` | 是（030，重建表） | 是 | 否 |
| [FX-13](tasks/FX-13-fx-accounting-totals.md)（D828 拆为 13a、13b） | 账龄会计币余额与合计；重估运行列表对象数与损益合计；预览翻页（补 §11.2 差异，D821） | 13a：FX-08a；13b：FX-08c | `contracts/trade-reporting.ts`、`trade-reporting-*.ts`、`contracts/fx-revaluation.ts`、`application/fx-revaluation.ts`、`storage/fx-revaluation-runs.ts`、重估页 | 否 | 是 | 是 |

迁移串行：A（FX-02）→ B（FX-04）→ C（FX-07）→ D（FX-09），并且按 D685 与 TAX-02、INV-B/INV-C 的迁移片也不同时在途。可并行：FX-01 与 FX-02 的迁移、存储准备（FX-02 的服务集成与合并在 FX-01 之后）；FX-03 与 FX-04 之后的非迁移片；FX-10 的 F1 与 FX-03。FX-05、FX-06 改贸易热点，不与同样改 `application/trade-documents.ts` 的任务并行。

## 16 待决项

| 待决 | 负责 | 何时 | 本期缺省 |
| --- | --- | --- | --- |
| 新账默认报告币 USD（OQ-06）在 FX-09 后要求每张凭证有 USD 汇率，是否保留 | 用户（经 TL） | FX-09 排期前 | FX-09 之前不影响；现有法人报告币 = 会计币 |
| 仅损失、恢复历史基准两种重估方法 | PO（列入 backlog） | FX-07 合并后 | 只做标准方法 |
| 汇率 CSV 导入 | PO（列入 backlog） | FX-03 合并后看录入量 | 只做页面录入 |
| 手工凭证过外币科目、外币之间调拨、`gl` 范围的业务来源 | PO（列入 backlog） | FX-08 之后 | 不允许；`gl` 范围返回“无对象” |
| 银行子账 | TL 与 PO | 另立主题 | 以外币现金科目代替（D738） |
| 旧账导入外币未结项（现拒绝，`import-plan.ts:610-611`） | TL（随 M2-05） | M2-05 | 仍拒绝 |

## 17 决定（D730–D749、D770–D772）

| 编号 | 决定 | 理由 | 放弃的备选 |
| --- | --- | --- | --- |
| D730 | 范围按 §1：一个法人一个会计币；外币覆盖贸易发票、贷项、预收预付、结算核销、外币现金科目；订单报价只带原币；手工凭证不能过外币科目；不联网 | 覆盖 FEAT-03 与 FG-23/24 的最小闭环；本地优先 | 一次做全（外币调拨、手工外币凭证，面过大）；多会计币（任务书排除） |
| D731 | 新增 `currencies`，会计币一行由迁移写入且不可停用；`currencyScale` 查此表；未登记或停用报 `FX_CURRENCY_UNKNOWN` | 精度显式配置（OQ-06）；FG-23“精度不明拒绝” | 精度写死在代码（无法配置）；放在汇率表（精度与汇率版本无关） |
| D732 | `fx_rates`：即期与期末两类，直接标价，汇率 × 10^8 整数，换算因子，版本只增；取不晚于业务日的最近一天的最高版本；预览时缺率拒绝 | OQ-06 原文；整数避免浮点；版本即审计 | 可改的汇率行（失去审计）；存反向与交叉汇率（同一对币两个来源会不一致） |
| D733 | 单据、结算、重估都存汇率快照（主键与值），历史按快照重算 | 新汇率不改历史（FG-23） | 每次按日期重新取数（更正汇率会改历史） |
| D734 | 先在原币用共享计算器算，再逐行逐构成换算，合计为行之和；half-up 精确整数 | 凭证、未结项、税与入库成本来自同一组行金额，彼此一致 | 合计直接换算再分摊到行（多一套分摊规则）；用浮点 |
| D735 | 现有金额列保持原币；会计币与汇率写入只为外币记录建的旁表；币种 = 会计币的记录无旁表行即会计币、汇率 1；外币记录缺旁表行是完整性错误；不重建现有表，不回填 | 现有数据与 100 万 GL 行完全不动，核对结果天然不变；迁移风险最小；损坏的外币数据不会被静默当作会计币 | 在现有表加会计币列并回填（要重建 `open_items`、`settlements` 等，回填 100 万行）；把现有列改为会计币（语义与同表 `currency` 列冲突）；凡无旁表行一律当会计币（损坏数据被跳过） |
| D736 | 部分结算按累计配额取 H 份额（减去已消耗，含贷项）、各 U 桶按比例取份额，尾次吃尽；已实现 = P − H 份额，借方余额项为正记收益、贷方余额项为正记损失；U 按原桶科目冲回（D770） | OQ-06“只冲对应未实现并独立确认已实现，尾次吃尽” | 按单次比例取 H（舍入误差累积，最后不归零）；已实现 = P − (H+U)（把未实现混入已实现） |
| D737 | 贷项继承原发票汇率；核销到原发票时双方按 D776 各自取 H 份额，两边相等时已实现 0，有舍入差时差额计入已实现（已被 D776 修订）；预收预付按自身日期；核销时双方各按 H 份额与 U 份额，U 逐桶按原科目冲回；差额 = 贷方余额项 H 份额 − 借方余额项 H 份额，正为收益、负为损失，应收应付同一公式；取消冲销按原记录取反并恢复到原对象与原桶 | 贷项是原发票的减少；预收预付是独立的货币性项目；双方 U 都释放才能使子账与控制科目归零 | 贷项按当日汇率（会对同一张发票产生虚假差额）；核销只冲 H（结清后仍留 U） |
| D738 | 重估：标准方法、按增量连续、三范围（items、cash、gl）分开；外币现金科目代替银行子账；同日重复、早于最后一次、取消后对象有新凭证都拒绝；不晚于重估日的外币业务拒绝；缺来源整次拒绝 | FG-24 与 OQ-06；只取消最后一次使 U 可确定 | 每期冲回再全额重估（与 OQ-06“按增量”不符）；三范围合一（口径混同）；先建银行子账（面过大） |
| D739 | 新增版本化 `fx_settings`：已实现与未实现的收益、损失四个科目；缺设置拒绝 | FG-24“缺重估冲销政策拒绝” | 放在贸易档案（与伙伴无关）；只用一个汇兑损益科目（无法区分已实现与未实现） |
| D740 | 新适配器 `FX: ["AP","AR"]`，期间模块 `trade`；外币结算的已实现分录仍在 `TRADE` 凭证内；重估分批时每张凭证 ≤ 500 行（含对方行）且各自平衡，一次运行原子写入 | 重估要过控制科目；与贸易同一期间准入；每张凭证都满足现有凭证规则 | 复用 `TRADE` 适配器（重估来源不可区分）；先切完控制行再补一张损益凭证（单张不平衡） |
| D741 | 核对：子账 = 截至 cutoff 的 H 剩余 + U；贸易 GL 计入 `TRADE` 与 `FX`，谓词用两个 `IS NOT`，模块为 NULL 仍算其他来源；外币现金与 gl 范围另做只读检查 | 公式形式不变，会计币数据结果不变 | 把 `FX` 留在 `otherSourceMinor`（每次重估都会报差额）；`NOT IN`（漏掉 NULL） |
| D742 | 入库成本 = 发票行会计币进费用部分；存货只用会计币，不重估；退货与盘点不涉汇率 | 存货是非货币项目（OQ-06）；与 INV-A 成本层一致 | 按入库日汇率（与发票会计币不一致，要另设差异分录） |
| D743 | 报告币存储在旁表，过账时由原币独立换算，尾差给最大行；不做 CTA；第一张凭证后锁定；现有法人报告币 = 会计币；FX-09 之前维持“未折算” | OQ-06“独立从原币换算”；存储使报表可重现 | 按需换算（结果随汇率更正变化，违背 FG-23）；从会计币再换算（违背“独立”） |
| D744 | 界面按 §11：汇率页在主数据组，重估页在总账组，单据上显示币种、汇率、会计币；账龄按原币分组 | 维护与使用分开；不同原币不相加 | 汇率放在贸易设置页（REFAC-44 拆分对象，且职责不同） |
| D745 | 性能按 §12：读与 ≤ 100 行动作按指南；重估 10 万未结项待实测；现有基准预算不变 | 指南覆盖前者；重估量没有用户依据 | 给重估套 2 秒（无依据） |
| D746 | 四个迁移 A–D 串行，与其他加迁移任务也不同时在途（D685）；每个都在紧邻与全链两条路径上做升级前后对照（§13.6） | 迁移冲突与回退成本高；全链先到紧邻基线再对照，避免混入 020 之后的报表变化 | 一个大迁移（评审面过大，且阻塞汇率先上线） |
| D747 | 切片按 §15，先汇率后单据；FX-05/06 改贸易热点，每 PR 净增 ≤ 100 行 | 汇率独立可上线；热点受控 | 先做单据（没有汇率无法测试） |
| D748 | 待决项按 §16 登记，各有负责人；本设计中的规则不等待它们 | 不阻塞第一批切片 | — |
| D749 | 重估按截至重估日的余额计算，日终生效；“运行之后”按凭证 sequence 判断；取消有自己的业务日，冲回记在当天，之前的截至日仍含原重估；items 不能补跑到已有后续结算的日期 | 不用当前余额给过去日期记账；同日顺序确定；历史报表可重现 | 用当前余额补跑（把后来的变动记到过去）；按日期判断“之后”（同日结算无法识别）；取消冲回到原重估日（改写已出的历史报表） |
| D770 | 未结项 U 按（未实现损益科目，维度键）分桶记流水；增量按当时设置选科目入桶；结算、核销、贷项逐桶按比例释放并记原科目；取消结算、动作或重估运行都逐桶取反回原科目；不因设置变更改记 | 冲回的是当初确认的那笔未实现损益，GL 各科目余额始终与桶对应；跨多次重估与换设置后仍可追溯 | 只存净 U、冲回时按 §7.2 对 −U 选科目（应收正 U 会被冲到损失）；冲回按当前设置科目（换设置后旧科目留余额） |
| D771 | `fx_settings` 每个修订带业务生效日；业务日 D 取生效日 ≤ D 的最大日上修订号最大者；新修订生效日不得回插，且须晚于已用设置的最晚业务日（`FX_SETTINGS_BACKDATED`）；同日多次保存修订号大者生效 | 补跑与同日修订都可判定；已过账日期的选版结果不变，预览可重现；之后的修订只影响新增量 | 按 `recorded_at` 墙钟时间选版（与业务日不同轴，补跑无法判定）；按 `boundary_sequence` 取 D 日终的版本（设置不是凭证，没有 sequence，需另造序号） |
| D772 | 重估分批单元 = 控制键 + 其全部对方分录；控制行为净额、对方行按损益科目分别保留，净额为零时只出对方行；单元不拆分 | 与 D770 的 U 桶一致，GL 损益科目余额与桶对应；每张凭证仍 ≤ 500 行且平衡 | 按净额选对方科目（同键正负对象相抵后损益科目与桶不一致）；控制行与对方行各自分批（单张不平衡） |
