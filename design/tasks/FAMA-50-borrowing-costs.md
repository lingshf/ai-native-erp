# FAMA-50 借款费用资本化计算器（FA-25）

- S62 第 ① 项（[S62](S62.md#有序-backlogd1146)），设计决定 D1149（PO 提议，待评审）。
- 基线：main `c9970e3`。S62 内只有本项碰教材共享面；与 [AUDIT-04](AUDIT-04-premise-absent-claims.md)、FA-19-FIX 无合并顺序，合并前 rebase 到最新 main。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 只计算，不过账，不加迁移（D685）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-50-borrowing-costs.md` @ `<main 上的提交>`”（规则 22）。

## 来由

借款费用是 CPA《会计》“借款费用”一章与 CAS 17、IAS 23 的内容，也是资产章最后一个常考的计算缺口。学员的难点有四个：

- **资本化期间**：开始、暂停、停止。非正常中断且连续超过 3 个月才暂停；正常中断或不超过 3 个月照常资本化；
- **专门借款**：资本化金额 = 资本化期间的实际利息 − 尚未动用资金的闲置收益；资本化期间以外的利息费用化；
- **一般借款**：资本化金额 = 累计资产支出超过专门借款部分的加权平均数 × 一般借款的资本化率（加权平均利率），且不超过一般借款当期实际利息；
- 两类借款分开算、再合计，和 FA-22 开发支出“满足条件后才资本化”的口径不同。

仓内没有这一页：检索表 B1（`借款费用` / `borrowing cost`）在 `c9970e3` 上 0 行；B2（`资本化` / `capitali[sz]`）在 `packages/core/src` 与 `packages/web/src` 命中 61 行、18 个文件，都是 FA-22 无形资产开发支出、FA-17 与 FA-19 / FA-10 的标签，与借款费用无关。

先例：

- 页面结构与行编辑：FAMA-48（`web/src/provisions/Provisions.tsx` 与 `provisions-*`，结果行增删）；
- 严格 schema：`core/src/contracts/provisions-schema.ts`；
- contracts 层判定函数：`core/src/contracts/provisions-claims.ts` 与 `economic-order-quantity-claims` 子路径（`core/package.json:93`、`scripts/check-boundaries-data.mjs:147`、`:237`、`core/test/package-exports.test.ts:96`）。

## 设计

### 时间口径与教学假定（页面固定说明）

- 只算**一个会计年度**，时间单位为**月**，一个月 = 1/12 年；资产支出都在**当月月初**支付。
- 专门借款**1 月 1 日借入、全年未还**；一般借款各笔也**全年占用**。年中借入或归还的情形不在本页范围。
- 资本化开始的三个条件（资产支出已发生、借款费用已发生、购建活动已开始，CAS 17 第五条）由学员判断后输入开始月份，本页不判断。
- 闲置资金收益只计**资本化期间内**的部分；资本化期间以外的闲置收益不在本页范围。

### 输入

| 组 | 字段 | 范围 | 错误码 |
| --- | --- | --- | --- |
| 资本化期间与中断 | 开始月 s、结束月 e | 整数 1–12，s ≤ e | `required`、`invalid`、`out_of_range`；e < s → `order` |
| | 中断：起月 a、止月 b（可选）；“非正常中断”勾选 | a、b 同时填或同时空；1–12；a ≤ b；须在 [s, e] 内 | 只填一个 → `required`；a > b → `order`；越出 [s, e] → `outside` |
| 专门借款 | 本金 Ps；年利率 rs%；闲置资金月收益率 i% | Ps 0.00–999,999,999.99（0 表示没有专门借款）；rs 0–100、i 0–100，最多两位小数 | 同上；Ps > 0 且 i × 12 > rs → `idle_rate` |
| 一般借款 | 0–3 行，每行本金与年利率 | 本金 0.01–999,999,999.99；年利率 0–100，最多两位小数 | 同上 |
| 资产支出 | 1–5 行，每行月份与金额 | 月份 1–12，须在 [s, e] 内；金额 0.01–999,999,999.99 | 同上；月份越出 [s, e] → `outside` |

- 没有名称或备注字段，行以序号表示。
- e < s 时只报 `order`，此时不再对中断与支出报 `outside`；s、e 有字段错误时同理。
- **暂停的判定**：中断已填、勾选“非正常”、且 b − a + 1 > 3 时，a–b 各月暂停资本化（CAS 17 第十一条“连续超过 3 个月”）；正常中断或不超过 3 个月照常资本化。
- **`idle_rate` 的理由**：i × 12 ≤ rs 保证闲置收益不超过资本化期间利息，专门借款资本化金额不会为负（舍入单调，展示值也不会）。等号允许（对照用例 9）。Ps = 0 时 rs、i 仍做格式校验，但不参与计算，也不触发 `idle_rate`。

### 计算（整数分，BigInt；D11）

资本化月份 M = [s..e] 去掉暂停月份，k = |M|；cum_m 为第 m 月末（含当月）的累计资产支出。

| 项目 | 公式 |
| --- | --- |
| 专门借款全年利息 Is | round(Ps × rs) |
| 资本化期间利息 Ic | round(Ps × rs × k / 12) |
| 闲置资金收益 Y | round(Σ_{m∈M} max(0, Ps − cum_m) × i) |
| 专门借款资本化 | Ic − Y |
| 专门借款费用化 | Is − Ic |
| 一般借款利息 Ig | round(Ig\*)，Ig\* = Σ P_g × r_g（精确值；各行利息不单独舍入、不单独显示） |
| 资本化率 | Σ(P_g × r_g) / ΣP_g（精确值参与计算；页面显示 4 位小数的百分数） |
| 超过专门借款的支出加权平均数 W | Σ_{m∈M} max(0, cum_m − Ps) / 12（精确值参与计算；页面显示舍入到分） |
| 一般借款资本化 | round(min(A, Ig\*))，A = W × 资本化率（两者都是精确值，比较不经舍入；舍入单调，所以不超过 Ig） |
| 一般借款费用化 | Ig − 一般借款资本化 |
| 资本化合计 / 费用化合计 | 两类展示值相加 |

- 每个分项只舍入一次，四舍五入远离零（与 `bad-debt-allowance-shown.ts:31` 一致）；合计是展示值之和，不再舍入。
- 没有一般借款行时，一般借款各项显示“不适用”，不显示资本化率。

### 样例 FA-25（手算，已用精确分数脚本核对）

某公司建造厂房，年初借入专门借款 2,000,000 元，年利率 6%，闲置资金存银行月收益率 0.25%；另有两笔一般借款：3,000,000 元年利率 8%、2,000,000 元年利率 5%。全年资本化期间 1–12 月，5–8 月因施工安全事故**非正常中断** 4 个月。资产支出：1 月 1,500,000 元、4 月 1,000,000 元、9 月 1,500,000 元。

| 项目 | 计算 | 金额 |
| --- | --- | ---: |
| 资本化月份 | 12 − 4（5–8 月暂停） | 8 个月 |
| 专门借款资本化期间利息 | 2,000,000 × 6% × 8/12 | 80,000.00 |
| 闲置资金收益 | 500,000 × 0.25% × 3（1–3 月） | 3,750.00 |
| 专门借款资本化 | 80,000 − 3,750 | 76,250.00 |
| 专门借款费用化 | 120,000 − 80,000 | 40,000.00 |
| 资本化率 | (240,000 + 100,000) / 5,000,000 | 6.8000% |
| 超额支出加权平均数 | 500,000 × 5/12（4 月、9–12 月）+ 1,500,000 × 4/12（9–12 月） | 708,333.33 |
| 一般借款资本化 | 708,333.33… × 6.8% | 48,166.67 |
| 一般借款费用化 | 340,000 − 48,166.67 | 291,833.33 |
| **资本化合计** | 76,250.00 + 48,166.67 | **124,416.67** |
| **费用化合计** | 40,000.00 + 291,833.33 | **331,833.33** |

### 对照用例（已用精确分数脚本核对，金额单位元）

| # | 输入（未写的同样例） | 关键结果 | 用途 |
| --- | --- | --- | --- |
| 1 | 样例 | 见上表 | 主例 |
| 2 | 中断改为 5–7 月（3 个月） | k 12；专门资本化 116,250.00、费用化 0；W 875,000.00；一般资本化 59,500.00；合计 175,750.00 | 边界：3 个月不暂停 |
| 2′ | 中断 5–8 月，不勾“非正常” | 同用例 2 | 正常中断不暂停 |
| 2e | 同用例 2，一般借款改为一行 875,000 @ 6.8% | A = Ig\* = 59,500 精确相等（`atCap`）；一般资本化 59,500.00，费用化 0；合计 175,750.00 | 精确等于上限 |
| 2e′ | 同 2e，本金 875,000.01 | A 59,500 < Ig\* 59,500.00068（`belowCap`）；资本化与利息显示同为 59,500.00 | 舍入后同值不是精确相等 |
| 2e″ | 同 2e，本金 874,999.99 | A 59,500 > Ig\* 59,499.99932（`capped`）；资本化与利息显示同为 59,500.00 | 同上，反向 |
| 5′ | 一般借款改为一行 1,000,000 @ 0% | Ig\* 0（`noInterest`）；一般资本化 0、费用化 0；合计 76,250.00 | 一般借款没有利息 |
| 3 | Ps 0，i 0 | 专门借款“不适用”；W 1,916,666.67；一般资本化 130,333.33、费用化 209,666.67；合计 130,333.33 | 没有专门借款 |
| 4 | 删去全部一般借款 | 一般借款“不适用”；合计 76,250.00 | 有超额支出但没有一般借款 |
| 5 | 一般借款改为一行 200,000 @ 10% | 一般资本化以利息 20,000.00 为限；合计 96,250.00 | 上限 |
| 6 | Ps 5,000,000 | Ic 200,000.00；Y 42,500.00；专门资本化 157,500.00；W 0；一般资本化 0；合计 157,500.00 | 没有超额支出 |
| 7 | s 4，e 9；支出 4 月 1,500,000、6 月 1,000,000、9 月 1,500,000；无中断 | k 6；Ic 60,000.00；Y 2,500.00；专门资本化 57,500.00；W 291,666.67；一般资本化 19,833.33；合计 77,333.33 | 年中开始与停止 |
| 8 | s = e = 12；支出 12 月 3,000,000；无中断 | Ic 10,000.00；Y 0（资金当月用完）；一般资本化 5,666.67；合计 15,666.67 | 单月；闲置收益为 0 |
| 9 | i 0.5 | Y 7,500.00；合计 120,666.67 | 边界：i × 12 = rs |
| 9′ | i 0.51 | `idle_rate` | 边界 |
| 10 | s 5，e 8；中断 5–8 月非正常；支出 5 月 3,000,000 | k 0；专门资本化 0、费用化 120,000.00；一般资本化 0、费用化 340,000.00；合计 0 | 整个期间都暂停 |
| 11 | Ps 999,999,999.99，rs 100，i 8.33；一般借款 3 行各 999,999,999.99 @ 100%；支出 5 行各 999,999,999.99 都在 1 月；无中断 | 专门资本化 999,999,999.99；W 3,999,999,999.96；一般资本化以利息 2,999,999,999.97 为限；合计 3,999,999,999.96 | 上限与 BigInt 精度；390 px 下最长金额 |
| 12 | Ps 100，rs 1，i 0；无一般借款；s = e = 1；支出 1 月 100 | Ic 0.08；专门费用化 0.92 | 最小金额舍入；收益率为 0 |
| 12′ | 同 12，i 0.01，支出 1 月 99.99 | 闲置资金 0.01 > 0（`positive`）；Y 显示 0.00；专门资本化 0.08、费用化 0.92 | 正收益舍入为 0 不是“无闲置” |
| 12″ | 样例，rs 0、i 0 | 专门借款 `noInterest`；Is、Ic、Y 均 0；一般资本化 48,166.67、费用化 291,833.33；合计 48,166.67 | 专门借款没有利息 |
| 13 | s 4、e 3 | `order` | 字段规则 |
| 13′ | 中断只填起月 6 | `required` | 字段规则 |
| 13″ | e 8；中断 6–9 | 中断 `outside`；第 3 行支出（9 月）`outside` | 字段规则 |
| 13‴ | 第 3 行支出月份 13；i 100.01 | `out_of_range`（两处）；以上各例结果区都不显示旧结果 | 字段规则 |

### 论断清单与“前提不存在”的取值（规则 7、19、23、27、31）

判定函数 `borrowingCostsClaims(exact)` 返回下列枚举（入参与流向见下文“枚举的唯一计算点与流向”），每个取值有一条反例输入；**不并入 `false`**。**所有判定都用未舍入的事实**：输入都是整数分，k、累计支出、闲置资金与超额支出都是精确整数分；A 与 Ig\* 用 BigInt 有理数交叉相乘比较。**不得用展示值（舍入到分）比较**，展示值相同不等于精确相等（用例 2e′、2e″、12′）。取值按表中顺序取第一个成立的。

| 论断 | 取值（按优先顺序） | 由未舍入事实判定 | 页面文案 | 正例 / 反例 |
| --- | --- | --- | --- | --- |
| 中断与暂停 | `noneEntered` / `normal` / `notLongEnough` / `suspended` | 中断是否填写、是否非正常、月数是否 > 3 | 资本化期间表下说明 | 用例 7、2′、2、1 各只出现自己的说法 |
| 本年有无资本化月份 | `some` / `none` | k > 0 | 同上 | 用例 10 才说“本年没有资本化月份” |
| 专门借款 | `present` / `absent` | Ps > 0 | 专门借款表 | 用例 3 显示“不适用”，不说任何专门借款结论 |
| 闲置收益 | `notApplicable`（Ps = 0）/ `noCapitalisedMonths`（k = 0）/ `noYield`（i = 0）/ `noIdleFunds`（Σ_{m∈M} max(0, Ps − cum_m) = 0）/ `positive`（闲置资金 > 0 且 i > 0） | Ps、k、i、闲置资金（不看 Y） | 专门借款表下说明 | 用例 3、10、12、8、1、12′ 各只出现自己的说法 |
| 专门借款利息的归属 | `notApplicable`（Ps = 0）/ `noInterest`（rs = 0）/ `noCapitalisedMonths`（k = 0）/ `all`（k = 12）/ `partly`（0 < k < 12） | Ps、rs、k（不看费用化展示值） | 同上 | 用例 3、12″、10、2、1 各只出现自己的说法 |
| 一般借款 | `noCapitalisedMonths`（k = 0）/ `noExcess`（Σ_{m∈M} max(0, cum_m − Ps) = 0）/ `noGeneralBorrowing`（无一般借款行）/ `noInterest`（Ig\* = 0）/ `belowCap`（A < Ig\*）/ `atCap`（A = Ig\*）/ `capped`（A > Ig\*） | k、超额支出、行数、A 与 Ig\* 精确比较 | 一般借款表下说明 | 用例 10、6、4、5′、1、2e、5 各只出现自己的说法；2e′ 为 `belowCap`、2e″ 为 `capped`，都不说“恰好相等” |

三端措辞（中文；英文同义，演示与出站同取）：

| 取值 | 说 | 不说 |
| --- | --- | --- |
| 闲置 `noCapitalisedMonths` | “本年没有资本化月份，不计算闲置资金收益” | “专门借款已用尽”“没有闲置资金” |
| 闲置 `noYield` | “闲置资金收益率为 0，不冲减” | “没有闲置资金” |
| 闲置 `noIdleFunds` | “资本化月份内专门借款资金没有闲置” | — |
| 闲置 `positive` | “资本化期间有闲置专门借款资金，其收益 {Y} 冲减资本化金额”（Y 可能显示 0.00） | “没有闲置收益” |
| 专门 `noInterest` | “专门借款利率为 0，没有利息可资本化或费用化” | “全部资本化”“部分费用化” |
| 专门 `noCapitalisedMonths` | “本年没有资本化月份，专门借款利息全部费用化” | “全部资本化”“部分费用化” |
| 专门 `all` | “全年都在资本化期间，专门借款利息没有费用化部分” | — |
| 专门 `partly` | “资本化期间以外 12 − k 个月的专门借款利息费用化”（说归属，不断言金额 > 0） | — |
| 一般 `noCapitalisedMonths` | “本年没有资本化月份，一般借款利息全部费用化” | “支出未超过专门借款” |
| 一般 `noExcess` | “资本化月份内累计支出未超过专门借款，一般借款不资本化” | — |
| 一般 `noGeneralBorrowing` | “超过专门借款的支出没有一般借款占用，本页不资本化” | “用自有资金” |
| 一般 `noInterest` | “一般借款利率均为 0，没有利息可资本化” | “恰好全部资本化” |
| 一般 `belowCap` | “按资本化率计算的金额未超过一般借款利息，按该金额资本化” | “恰好等于”（即使展示值相同） |
| 一般 `atCap` | “按资本化率计算的金额恰好等于一般借款利息，利息全部资本化” | “以利息为限” |
| 一般 `capped` | “按资本化率计算的金额超过一般借款利息，以实际利息为限” | “恰好等于”（即使展示值相同） |
- **不允许的论断**：“暂停月份的利息也资本化”“正常中断超过 3 个月要暂停”“闲置收益冲减一般借款”“资本化率按年末余额计算”“一般借款资本化可以超过实际利息”“专门借款资本化包含资本化期间以外的利息”。用例 1、2′、5、6 的完整回答都不出现。
- **单一判定**：`borrowingCostsClaims` 放在 contracts 层新子路径 `core/src/contracts/borrowing-costs-claims.ts`，因为页面只能导入 `@erp/core/contracts/*`。演示回答主文、教学原则段、Copilot 范围提示（`claims?`，`registry.ts:111`）与页面文案都从这一处取（规则 23、27）。
- **枚举的唯一计算点与流向**：展示值不足以判定（2e、2e′、2e″ 的展示值完全相同，本金也不在 `result` 中），所以判定必须在计算内部、用精确事实完成：
  - 计算函数（`borrowing-costs-calc.ts`）内部持有精确事实 `BorrowingCostsExact`（k、各月累计支出、闲置资金与超额支出的整数分合计、A 与 Ig\* 的有理数分子分母、Ps、rs、i 是否为 0、是否有一般借款行）。它在返回前**调用一次** `borrowingCostsClaims(exact)`，把枚举放进结果的 `claims` 字段。`BorrowingCostsExact` 不导出到结果，不外发 BigInt，也不进入任何上下文。
  - `claims` = `{ suspension, period, specific, idle, specificAllocation, general }`，依次对应上表“中断与暂停”“本年有无资本化月份”“专门借款”“闲置收益”“专门借款利息的归属”“一般借款”六行，值都是该行的枚举字符串，不含数值。
  - **三个消费者都只读 `result.claims`，不再调用 `borrowingCostsClaims`，也不重算**：页面由结果所有者那一次计算得到 `result.claims` 并向下传；服务端按请求的 `input` 用同一计算函数重算一次（本来就要重算，见下节），AI 上下文的 `result` 是该结果的投影，含 `claims`；演示回答与 Copilot `claims?(context)` 都读 `context.result.claims`。
  - 全仓 `borrowingCostsClaims(` 的调用点只有计算函数一处（及其单测），PR 正文附检索输出（规则 30）。新子路径同时登记 `core/package.json` 导出（`:92–94` 之后）、`scripts/check-boundaries-data.mjs` 的 `:146–148` 与 `applicationContracts`（`:236–238`）以及 `core/test/package-exports.test.ts`（`:95–97` 之后）。
- **反例测试**：每个取值的反例输入下，断言完整的教学模式回答（中英）、记录下来的 Copilot 外发指令与页面文案三端都只出现该取值的说法（规则 31）。
- 回答顺序：资本化期间与暂停 → 专门借款（利息、闲置收益、资本化与费用化）→ 一般借款（资本化率、加权平均数、资本化与上限）→ 合计。

### 结果 JSON 与 ✦ `borrowingCosts`

- 新范围 `borrowingCosts`（`core/src/contracts/ai-interpret.ts` 在 `:219` `economicOrderQuantity` 之后追加），请求 `{ kind, input }`，服务端用同一纯函数重算，不信任客户端结果。
- **线上 `input` 与页面状态分开定义**：`core/src/contracts/borrowing-costs-schema.ts`（页面不打包），`z.strictObject`：
  - `start`、`end`；`interruption`：`{ from, to, abnormal }` 或 `null`；
  - `specific`：`{ principal, rate, idleYield }`；
  - `general`：0–3 个 `{ principal, rate }`；`expenditures`：1–5 个 `{ month, amount }`。
  - 金额与比例都是十进制文本（≤ 20 字符），月份是整数文本，`abnormal` 为布尔。schema 内再跑页面同一套字段规则；任何字段错误、多键、少键、行数越界或附带 `result` → 400，不调用模型。
- AI 上下文 = `{ scope, teaching, language, input, result }`；`result` 去掉页面判别字段 `status`。
- `result` 白名单：`capitalisedMonths`、`claims`（上节六个枚举键，含 `suspension`；不另设顶层 `suspension`）、`specificInterest`、`specificCapitalised`、`specificExpensed`、`idleIncome`、`generalInterest`、`capitalisationRate`（4 位小数百分数文本，无一般借款时为 `null`）、`weightedExcess`、`generalCapitalised`、`generalExpensed`、`totalCapitalised`、`totalExpensed`。
- **隐私断言覆盖整个出站上下文**（照 `infra/test/http/ai-interpret-fa-s60-earnings-per-share.test.ts`）：两个适配器的记录端口，顶层五键、`input` 键集合（有 / 无中断、0 行与 3 行一般借款各一次）、`result` 白名单（`claims` 恰为六键且值都属于各自枚举集合）、序列化串与 Copilot payload 不含 `"status"`，也不含 `exact` 或任何未舍入的中间值；用例 2e、2e′、2e″ 的出站 `result` 只在 `claims.general` 上不同；附带 `result` 或多余键返回 400，模型调用 0 次。
- **D990 长度护栏**：在 `infra/test/demo-ai-answer-limit.test.ts`（`:37` 的导入与 `:81` 的用例表之后追加，`:101` “covers every interpret scope”）登记样例与最宽上下文用例 11；中英 × 教学开 / 关都不超过 `aiInterpretLimits.answer`，且保留论断清单的全部区分。
- `calculator-instructions.ts` 只追加本条目（`:31` 导入、`:71` 映射之后）；注册在 `registry.ts:80`、`:249` 之后；演示分派在 `infra/src/demo-ai-interpret.ts:151` 之后；`docs/user/ai.md` 在 `:70` 之后加一行，范围总数 66（规则 21）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- 页面只有一个 `InterpretButton`，在结果区标题“借款费用资本化”旁，`aria-label`“解读借款费用资本化”（英文 “Interpret borrowing costs”），`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。
- 状态（有字段错误 / 已算出 / 解读中 / 输入已更改 / 载入样例）与 FAMA-48 相同；字段错误时 ✦ 处于 `blocked`。
- **异步事件表**按 [S59 共用表](S59.md#计算器--共用状态与异步事件表fama-43fama-44) a–i 逐行验收：
  - **业务键** = 公司 + 规范化输入（月份为整数、金额为分、比例为万分之一整数、中断 `null` 或三元组、行按序号）；
  - **合法修改**：取消“非正常中断”勾选（用例 1 → 2′，暂停 → 照常资本化）；
  - **不合法修改**：第 3 行支出月份 9 → 13（`out_of_range`）；另测把结束月改为 8 使第 3 行越出 [s, e]（`outside`）；
  - **第 i 行**：有回答时把第 3 行月份改为 13，然后在面板内按 Esc（另测“收起”按钮）→ ✦ 恢复 `blocked`、按 ✦ 不打开面板；改回 9 后 ✦ 可用。
- **规则 24、26 的状态改变操作**（PR 正文逐项写“操作 → 提交的测试 `path:line`”，独立 QA 不能代替）：
  1. 增加支出行：第 5 行出现后“增加”禁用，焦点留在新行月份框；
  2. 删除支出行：只剩 1 行时“删除”禁用，焦点移到上一行（删第 1 行时移到下一行）；
  3. 增加一般借款行：第 3 行出现后“增加”禁用，焦点留在新行本金框；
  4. 删除一般借款行：可删到 0 行，此时焦点移到“增加一般借款”按钮，一般借款结果显示“不适用”。
  每项由键盘实际执行，并断言按钮可用状态、焦点位置与 ✦ 状态。
- **规则 28 布局**：390 px 下若结果表需横向滚动，遮挡与溢出断言用 `packages/infra/test/support/ai-interpret-layout.ts` 的 `expectFrameClear`；Tab 顺序断言沿用 `infra/test/support/textbook-walkthrough-fa23.ts` 的写法。另写同类断言须在 PR 写明理由。

### 检索表（规则 29）

PR 正文按编号逐行回应，原样贴出带 revision 与 pathspec 的完整命令和原始计数（`| Measure-Object` 或 `wc -l`）；未命中不能当作“不存在”的证据，须配合下列具体锚点。

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `c9970e3` 计数 |
| --- | --- | --- | --- |
| B1 | `git grep -n -i -e "借款费用" -e "borrowing cost" <rev> -- packages` | 确认没有已有实现 | 0 |
| B2 | `git grep -n -i -e "资本化" -e "capitali[sz]" <rev> -- packages/core/src packages/web/src` | 新文案不与 FA-22 等已有“资本化”键冲突；PR 列出新增命中 | 61（18 个文件） |
| B3 | `git grep -n -e "toHaveLength(44)" -e "44 个" -e "44 条" -e "44 行" -e "forty-four" -e "(44)" <rev> -- packages docs scripts` | 样例数 44 → 45（模板自查第 28 条），逐条分类 | 9（需改 4：`teaching-samples.md:70`、`:72`，`ui-guide.md:181`，`demo-textbook.test.ts:154`；无关 5：`shell-targets.test.ts:84–86`、`:97` 的触控尺寸，`joint-products.test.ts:134`） |
| B4 | `git grep -n -e "economic-order-quantity" <rev> -- packages/core/src/textbook/catalogue.ts packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 末项锚点：新路由接在其后 | 4 |
| B5 | `git grep -n -e '"MA-20"' -e "\.last()" -e "\.at(-1)" <rev> -- packages/infra/test/http packages/web/test` | 依赖“最后一个样例”的测试，逐条判断是否需改 | 186 |
| B6 | `git grep -n -e "范围总数 65" <rev> -- docs` | 范围总数 65 → 66 | 1 |
| B7 | `git grep -n -i -e "borrowingCosts" -e "borrowing-costs" <rev> -- packages scripts docs` | 新标识符未被占用 | 0 |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "borrowingCosts(" -e "borrowingCostsClaims(" <head> -- packages/web/src` 的命令与输出，说明每次结果渲染只算一次：页面结果所有者调用一次计算函数，把结果（含 `claims`）传给结果区；`packages/web/src` 中 `borrowingCostsClaims(` 应为 0 处，判定只在计算函数内调用一次。业务键只做字段校验，不调用计算器。

## 冲突域

- **专属**：
  - 新页面 `web/src/borrowing-costs/BorrowingCosts.tsx` 与 `borrowing-costs-*`；
  - `core/src/contracts/borrowing-costs.ts`、`borrowing-costs-calc.ts`、`borrowing-costs-schema.ts`、`borrowing-costs-claims.ts`；`core/src/application/borrowing-costs.ts`；`ai-interpret-scopes/borrowing-costs.ts`；
  - 演示回答 `infra/src/demo-ai-borrowing-costs.ts` 与披露文件；
  - 样例文件 `fa25-borrowing-costs.ts`、`fa25-borrowing-costs-contrasts.ts`、`figures-fa25.ts`；
  - 走查辅助 `infra/test/support/textbook-walkthrough-fa25.ts`；D990 用例文件 `demo-answer-cases-borrowing-costs.ts`。
- **教材共享面**（S62 内只有本项碰）：
  - 目录顺序：FA-25 排在 MA-20 之后（`catalogue.ts:148`）；路由联合类型在 `:80` 之后追加，加 FAMA-50 注释；`catalogue-fa.ts:193`（FA-24）之后加 FA-25 条目；
  - 教材契约路由枚举在 `demo-textbook.ts:87` 之后追加 `/borrowing-costs`，加注释；
  - `web/src/app/routes.ts:69` 之后加路由；导航 FA 组在 `/provisions`（`navigation.ts:79`）之后加一项；`ui/labels.ts`；
  - FA 走查第四条用例 `walkthrough-fa-4`（`textbook-walkthrough-fa-gui.slow.test.ts:85`）在 FA-24 之后、FA-2 之前打开 FA-25，并更新 `:5–8` 的注释；该用例超过 60 s 时按 D1134 在 FA-23 / FA-24 处再拆；
  - `demo-textbook.test.ts:154` 的样例数 44 → 45；`docs/user/teaching-samples.md:70`、`:72` 与样例表；`docs/user/ui-guide.md:181` 之后加一行。
- **共用（只追加）**：解读注册文件、`calculator-instructions.ts`、`demo-ai-interpret.ts`、`demo-ai-answer-limit.test.ts`、`scripts/test-shard-weights.json`（每个新测试文件一个键，`node scripts/ci.ts weights-check`）、`docs/user/ai.md`；contracts 子路径的三处登记。
- **不改**：`web/src/ai-interpret/` 共用代码；FA-22 等已有页面；仓储、SQL、迁移。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 用例 1–12（含 2′、2e、2e′、2e″、5′、9′、12′、12″）各项逐分相等；随机输入下（含用例 11 量级）：专门资本化 ≥ 0、一般资本化 ≤ 一般借款利息、资本化合计 + 费用化合计 + Y = Is + Ig（逐分相等；主例 124,416.67 + 331,833.33 + 3,750.00 = 120,000.00 + 340,000.00）、k = 0 时资本化合计为 0、W 与资本化率按精确值只舍入一次 | 纯函数单测 + 性质测试 |
| 2 | 边界：中断 3 / 4 个月、正常 / 非正常；i × 12 = rs 通过、超过为 `idle_rate`；一般借款 `belowCap` / `atCap` / `capped` 按精确值判定（2e / 2e′ / 2e″ 展示值相同、取值各不同）；闲置 `positive` 在 Y 显示 0.00 时仍为 `positive`（12′） | 纯函数单测 |
| 3 | 字段规则：用例 13–13‴ 的错误码与 `invalid`、`too_large` 各一例；结果区不显示旧结果 | 契约单测 + 组件测试 |
| 4 | 服务端重算与隐私：两个适配器的出站上下文满足上节（含 `claims` 六键白名单、无精确中间值、2e / 2e′ / 2e″ 只差 `claims.general`）；附带 `result`、多余键或行数越界 → 400、模型调用 0 次 | HTTP 测试 |
| 4′ | D990：本范围登记样例与用例 11，中英 × 教学开关都不超过上限，论断区分齐全 | 长度测试 |
| 5 | 论断清单每个取值只在 `borrowingCostsClaims` 一处判定（规则 23、27）；每个取值的反例输入下，完整教学模式回答（中英）、Copilot 外发指令与页面文案都只出现该取值的说法（规则 31） | 演示测试 + 适配器测试 + 组件测试 |
| 6 | 异步事件表 a、a′、b、b2、c–i 每行一个组件测试；页面隐私文字与面板披露一致 | 组件测试 |
| 7 | 规则 24、26：上节四项操作各有提交的键盘测试，PR 正文逐项列 `path:line` | 组件测试或慢测 |
| 8 | FA-25 登记到教材目录（MA-20 之后），FA 走查打开 FA-25 并核对资本化合计 124,416.67 与费用化合计 331,833.33；全仓样例数为 45；检索表 B3、B5 逐条分类附在 PR | 慢测 + 教材契约测试 |
| 9 | 中英双语、红绿主题（暂停月份与“以利息为限”用强调色，字段错误为红色）、键盘（Tab 遍历全部输入，Enter 打开 ✦、Esc 关闭后焦点回到 ✦）；390 px 真实 Chrome 实测用例 11：页面本身无横向溢出，金额不跨行，布局断言按规则 28 | 真实浏览器慢测 |
| 10 | 首屏 ≤ +130 B；新路由 ≤ 21,504 B（D1153，原 20,480 B）；公司页 ≤ +128 B；面板 ≤ +450 B；其余 ±0 | bundle-measure |
| 11 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据（规则 8）；超出时停下按规则 17 报 TL，不自行放宽 | PR 正文 |
| 12 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 13 | 检索表 B1–B7 逐行回应（规则 29）；调用点清单（规则 30） | PR 正文 |
| 14 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 走查样例与用例 2、3、5、10，键盘走查第 i 行与四项状态改变操作 | QA 回执 |
| 15 | [S62 DoD](S62.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选；规则 14 不适用（无虚拟列表），PR 写明 | PR 正文 |

## 性能、可读性、R3

- 纯计算：至多 12 个月 × 5 行支出，同步重算；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：首屏 = 导航一项（中英文案）+ 路由登记 ≈ 110 B + 余量 20 B；新路由 = 计算 ≈ 2 KB、准则说明与教学文字（中英）≈ 6.5 KB、四组输入（含两个行编辑器）与四张结果小表 ≈ 8 KB、过时提示与隐私文字 ≈ 1 KB，余量约 3 KB。FAMA-48 实测 19,901 B，本页多一个行编辑器，可能接近上限；超出时停下报 TL（规则 17），不压缩教学文字凑数。公司页 = 教材目录一行 ≈ 64 B + 余量 64 B；面板 = 懒加载披露 ≈ 390 B + 余量 60 B。
- 可读性：具名函数各 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数（D940）。
- R3：需要。迁移：无。

## 不在范围

年中借入或归还借款；外币专门借款的汇兑差额；辅助费用；跨年度的资本化期间；资本化期间以外的闲置收益；与在建工程、总账联动与过账。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1149 | FAMA-50 / FA-25 设计：<br>① 新页面 `/borrowing-costs`、样例 FA-25（MA-20 之后）、范围 `borrowingCosts`，只计算；一个会计年度、按月、支出月初支付，专门借款与一般借款全年占用，资本化开始条件由学员判断，均作教学假定固定说明；<br>② 资本化期间 s–e；中断须在期间内，非正常且连续超过 3 个月才暂停；专门借款资本化 = 期间利息 − 期间内闲置收益，Ps > 0 时 i × 12 ≤ rs（`idle_rate`）；一般借款资本化 = round(min(A, Ig\*))，A 为超额支出月加权平均数 × 加权平均利率，Ig\* 为未舍入的一般借款利息合计；分项只舍入一次，合计为展示值之和；<br>③ 论断由 contracts 层 `borrowingCostsClaims(exact)` 一处判定：计算函数内部用精确事实调用一次，枚举以 `result.claims`（六个枚举键，无数值）随结果流向页面、服务端重算后的 AI 上下文、演示回答与 Copilot `claims?`，消费者不再调用判定或重算；暂停、闲置收益、专门借款、一般借款各列全部取值（含 `notApplicable`、`noCapitalisedMonths`、`noInterest`、`noYield`、`noIdleFunds`、`atCap`），不并入 `false`；全部用未舍入事实判定，展示值相同不算精确相等（用例 2e′、2e″、12′）；三端措辞按正文表，三端反例断言（规则 31）；<br>④ 线上 `input` 用严格 schema，与页面状态分开；上下文 `{ scope, teaching, language, input, result }`，`result` 白名单见正文；服务端重算；隐私断言覆盖整个出站上下文与 Copilot payload；纳入 D990；<br>⑤ S59 共用异步事件表 a–i；支出行与一般借款行增删四项操作各有提交的键盘测试（规则 24、26）；布局断言用 `expectFrameClear`（规则 28）；检索表 B1–B7（规则 29）与调用点清单（规则 30）；<br>⑥ 预算首屏 ≤ +130 B、新路由 ≤ 20,480 B、公司页 ≤ +128 B、面板 ≤ +450 B，其余 ±0；超出按规则 17 报 TL | 设计（PO 提议） | 本文；S62 D1146、D1147；CAS 17 第四–十一条；IAS 23 ¶8、¶12–14、¶17–22；CPA《会计》借款费用；D1134；D1106；D1115；D990 |
| D1153 | 补充 D1149 ⑥：新路由 `src/borrowing-costs/BorrowingCosts.tsx` 的预算放宽到 ≤ 21,504 B，其余预算不变。<br>① 实测（Linux Bundle measure）：初版 21,358 B，超出 878 B，按规则 17 停下报 TL；② 先只在代码层瘦身、不动教学文字（行编辑器直接返回焦点位置，去掉删除后的位置查找；合并重复文案键；四张结果表由一个列表生成），实测降到 21,259 B（chunk 10,203 B、CSS 476 B），仍超 779 B；③ 余下的主要是中英教学与论断文字（约 4.9 KB，任务书规定不得压缩凑数）以及两个行编辑器，所以放宽，余量 245 B；④ 本 PR 只放宽这一次，再超就拆分范围 | 预算（TL 决定） | TL 对 FAMA-50 超预算的裁定（先瘦身，再兜底放宽）；规则 17；D1149 ⑥ |
