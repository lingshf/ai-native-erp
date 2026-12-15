# FAMA-57 经济增加值（MA-24）

- S67 第 2 个开发位（[S67](S67.md)，D1212 ①）。设计决定 D1213（PO 提议，TL 授权决定号）。
- 基线：main `bfee80d`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）。开工与 rebase 时都要重核，不符时停下报 PO。
- **合并顺序**：在 NAV-01t 之后合并（两者都改 `navigation.ts`）。可以先开发，合并前 rebase 到含 NAV-01t 的 main，并在实际 base 上重测首屏（D1212 ①）。
- 只计算，不过账，不加迁移（D685）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，S66 回顾的改进项（D1212 ②）也适用。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-57-economic-value-added.md` @ `<main 上的提交>`”（规则 22）。

## 来由

经济增加值（EVA）是 CPA《财务成本管理》“业绩评价”章的核心指标：

- **EVA** = 税后净营业利润 − 调整后资本 × 资本成本率。
- **简化口径**：国资委对中央企业负责人的经营业绩考核采用的简化口径，教材以它为例：
  - 税后净营业利润 = 净利润 + （利息支出 + 研究开发费用调整项）× (1 − 25%)；
  - 调整后资本 = 平均所有者权益 + 平均带息负债 − 平均在建工程；
  - 资本成本率常用 5.5%。

本页只把 5.5% 用作样例值，不说它是规定。

**学员的难点**：
- **会计利润扣了债务的成本，没有扣股权的成本**，所以“有利润”不等于“创造价值”。
- **利息要加回**：资本成本里已经包含债务资本的成本，所以计算 NOPAT 时要把利息加回，并且按税后加回。
- **研发费用是投资**：研究开发费用按投资对待，所以也要加回。
- **在建工程不计入资本**：在建工程还没有形成生产能力，所以从资本中扣除。

**现状缺口**：

| 已有 | 位置 | 与 EVA 的关系 |
| --- | --- | --- |
| MA-13 投资中心 | `/management/investment-center` | 计算投资报酬率与剩余收益（`core/src/contracts/investment-center-figures.ts:30–41`）；剩余收益用营业利润与经营资产，不做 EVA 的会计调整 |
| MA-23 | `/management/cost-of-capital` | 算出资本成本率，但没有地方使用它 |
| 菜单搜索别名 | `packages/web/src/app/nav-aliases.ts:65` | `"/management/investment-center": ["ROI", "EVA"]`：搜 “EVA” 会跳到不计算 EVA 的页面 |

- 检索表 P1 在 `bfee80d` 上只有上表最后一行这 1 处命中。

**先例**：
- 页面结构、严格 schema、contracts 层判定函数与子路径，都照 [FAMA-56](FAMA-56-cost-of-capital.md)（MA-23，D1195），它是管理会计组的上一个计算器。
- 三处子路径登记，在基线上的末项都是 FG32-B 的 `accrual-schema`：
  - `core/package.json:137`；
  - `scripts/check-boundaries-data.mjs:181` 与 `:302`；
  - `core/test/package-exports.test.ts:140`。

## 设计

### 口径（页面固定说明）

- **税后净营业利润（NOPAT）** = 净利润 + （利息支出 + 研究开发费用调整项）× (1 − 所得税税率)。
  - 研究开发费用调整项直接输入，即当期费用化的研发支出。本页不区分资本化与费用化。
  - 利息支出直接输入，即财务费用中的利息支出。
- **调整后资本** = 平均所有者权益 + 平均带息负债 − 平均在建工程。三项都直接输入平均值，本页不由期初期末计算。
- **资本成本（资本占用费）** = 调整后资本 × 资本成本率。
- **EVA** = NOPAT − 资本成本。
- **投入资本回报率（ROIC）** = NOPAT ÷ 调整后资本，**只作对照显示**。
  - 固定说明写明恒等式 EVA = (ROIC − 资本成本率) × 调整后资本，它**按未舍入的值成立**。
  - “未舍入的值”是**理论值**，不是产品值去掉显示舍入：理论调整额 adj* = (I + R)(1 − T/100) 不舍入，理论 NOPAT* = NI + adj*，理论 ROIC* = NOPAT* ÷ capital，理论 EVA* = NOPAT* − capital × W/100（资本成本也不舍入）。恒等式对 (ROIC*, EVA*) 精确成立；产品的 ROIC 用的是已舍入的 NOPAT，即使不做显示舍入也不能代入恒等式。
  - 用例 h 可区分两者：adj* = 0.005，NOPAT* = 0.005，ROIC* = 5%，EVA* = 0.005 − 0.005 = 0，与产品 EVA 0.00 一致；若误用产品 NOPAT 0.01 得出的 ROIC 10%，代入恒等式得 (10% − 5%) × 0.10 = 0.005，与产品 EVA 不符。
  - 显示值可能不满足这个恒等式（用例 i：ROIC 与资本成本率都显示 13.89%，EVA 却为 −1,000.00）。
- **价值是否创造只看 EVA 的符号**，不比较显示的 ROIC 与资本成本率。
- 本页**不做**的项：非经常性收益调整、无息流动负债、商誉、递延税项等其他会计调整（见“不在范围”）。固定说明写明“简化口径”。

### 输入

所有百分比字段输入百分数本身（`5.50` 表示 5.50%）。金额以元输入，最多两位小数；内部按分（整数）计算。

| 字段 | 键 | 范围 | 错误码 |
| --- | --- | --- | --- |
| 净利润 NI | `netProfit` | −99,999,999,999.99 到 99,999,999,999.99 | `required`、`invalid`、`out_of_range` |
| 利息支出 I | `interest` | 0.00–99,999,999,999.99 | 同上 |
| 研究开发费用调整项 R | `rdAdjust` | 0.00–99,999,999,999.99 | 同上 |
| 所得税税率 T（%） | `taxRate` | 0.00–50.00 | 同上 |
| 平均所有者权益 E | `equity` | 0.00–99,999,999,999.99 | 同上 |
| 平均带息负债 D | `debt` | 0.00–99,999,999,999.99 | 同上 |
| 平均在建工程 C | `construction` | 0.00–99,999,999,999.99 | 同上，另有 `capital_not_positive` |
| 资本成本率 W（%） | `costRate` | 0.00–30.00 | `required`、`invalid`、`out_of_range` |

- **必填与规范化**：全部必填。留空与空白等价：去掉首尾空白后为空 → `required`。页面与 schema 用同一个规范化函数。
- **长度上限（单一规则）**：去掉首尾空白后的文本超过 20 个字符 → `invalid`，页面与 schema 用同一判定。前导零允许，但计入这 20 个字符。页面出站发送的是去掉首尾空白后的文本，不再另做改写；因此页面接受的文本恰好就是 schema 接受的文本，两端不会分歧。合法值本身最长 15 个字符（`-99999999999.99`），这条上限只约束前导零与无意义的长写法。
- **负数与小数位**：负数按带负号解析，低于下限给 `out_of_range`（NI 除外，它允许负数）；三位小数给 `invalid`。
- **金额单位**：上限写成元（两位小数），即最小单位分（D1201 ④）。
- **唯一的跨字段错误**：E、D、C 都单独合法且 E + D − C ≤ 0 时，C 挂 `capital_not_positive`（“调整后资本必须大于零”）。
  - 任一单独不合法时不判跨字段。
  - 改 E 或 D 也会重判 C。例如 E 60,000,000、D 0 时，把 C 改为 60,000,000 → C 挂错误；再把 D 改为 1 → 错误消失。
- **负所有者权益不在范围**：E 下限为 0。

### 计算（整数，BigInt 精确有理数；D11）

金额换成分，百分比换成以 0.01 为单位的整数。资本 × 资本成本率以分计可达约 6 × 10¹⁶，超过 2⁵³，**必须用 BigInt**。舍入一律**四舍五入，远离零，到 0.01**。

| 步 | 公式 | 舍入 |
| --- | --- | --- |
| 1 | 调整额 adj = (I + R) × (1 − T / 100) | 舍入一次 |
| 2 | NOPAT = NI + adj | 精确（分） |
| 3 | 调整后资本 capital = E + D − C | 精确 |
| 4 | 资本成本 charge = capital × W / 100 | 舍入一次 |
| 5 | EVA = NOPAT − charge | 精确 |
| 6 | ROIC = NOPAT / capital × 100 | 舍入到 0.01 个百分点；只显示 |

- **ROIC 上界**：舍入后 |ROIC| > 9,999.99 时，`roic` 为 `null`，页面写“投入资本回报率超出显示范围，不显示”（用例 m2、m3、j2）。EVA 照常显示。
- **宽度**（规则 35 的事实输入，开发者须按渲染器重算）：
  - 金额结果最宽 19 字符（用例 j 的 −159,999,999,999.98）；
  - 正数最宽 18 字符（用例 j2 的 299,999,999,999.97）；
  - ROIC 最宽 9 字符（−9,999.99）。

### 样例 MA-24（PO 自编，按 CPA 简化口径）

| 字段 | 值 |
| --- | --- |
| 净利润 NI | 8,000,000.00 |
| 利息支出 I | 2,000,000.00 |
| 研究开发费用调整项 R | 4,000,000.00 |
| 所得税税率 T | 25.00% |
| 平均所有者权益 E | 60,000,000.00 |
| 平均带息负债 D | 40,000,000.00 |
| 平均在建工程 C | 10,000,000.00 |
| 资本成本率 W | 5.50% |

| 结果 | 值 |
| --- | --- |
| 调整额 (2,000,000 + 4,000,000) × 75% | 4,500,000.00 |
| NOPAT | 12,500,000.00 |
| 调整后资本 | 90,000,000.00 |
| 资本成本 90,000,000 × 5.50% | 4,950,000.00 |
| **EVA** | **7,550,000.00** |
| ROIC | 13.89% |
| 论断 | `created`、`profitable` |

### 对照用例

未写的字段同样例。

| 用例 | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | W = 15.00 | 资本成本 13,500,000.00；EVA **−1,000,000.00**；ROIC 13.89 | `destroyed`、`profitable`（**本页的核心教学点：有利润但没有创造价值**） |
| b | C = 0，W = 12.50 | 资本 100,000,000.00；资本成本 12,500,000.00；EVA 0.00；ROIC 12.50 | `breakEven`、`profitable` |
| c | NI = −1,000,000.00 | NOPAT 3,500,000.00；EVA −1,450,000.00；ROIC 3.89 | `destroyed`、`notProfitable` |
| d | NI = −1,000,000.00，R = 20,000,000.00 | 调整额 16,500,000.00；NOPAT 15,500,000.00；EVA 10,550,000.00；ROIC 17.22 | `created`、`notProfitable` |
| e | NI = 0，W = 5.00 | NOPAT 4,500,000.00；资本成本 4,500,000.00；EVA 0.00；ROIC 5.00 | `breakEven`、`notProfitable`（NI = 0 不算盈利） |
| f | R = 0 | 调整额 1,500,000.00；NOPAT 9,500,000.00；EVA 4,550,000.00；ROIC 10.56 | `created`、`profitable` |
| g | T = 0 | 调整额 6,000,000.00；NOPAT 14,000,000.00；EVA 9,050,000.00；ROIC 15.56 | `created`、`profitable` |
| h | NI 0，I 0.01，R 0，T 50，E 0.10，D 0，C 0，W 5 | 调整额 0.005 → **0.01**；NOPAT 0.01；资本 0.10；资本成本 0.005 → **0.01**；EVA 0.00；ROIC 10.00 | `breakEven`、`notProfitable`（锁定远离零舍入；ROIC 10.00 ≠ W 5.00 而 EVA 为 0，锁定“不按 ROIC 与 W 比较”） |
| i | W = 13.89 | 资本成本 12,501,000.00；EVA **−1,000.00**；ROIC 显示 13.89 = W | `destroyed`、`profitable`（不得说“回报率等于资本成本率”） |
| j | NI −99,999,999,999.99，I 0，R 0，T 0，E 与 D 取上限，C 0，W 30 | 资本 199,999,999,999.98；资本成本 59,999,999,999.994 → 59,999,999,999.99；EVA **−159,999,999,999.98**；ROIC −50.00 | `destroyed`、`notProfitable`（最宽负数；BigInt） |
| j2 | NI、I、R 取上限，T 0，E 0.01，D 0，C 0，W 0 | 调整额 199,999,999,999.98；NOPAT 与 EVA 299,999,999,999.97；ROIC `null` | `created`、`profitable` |
| k | NI −1.25，I 0，R 0，E 1,000，D 0，C 0，W 0 | ROIC −0.125 → **−0.13**（银行家舍入会得 −0.12）；EVA −1.25 | `destroyed`、`notProfitable` |
| m1 | NI 9,999.99，I 0，R 0，E 100，D 0，C 0，W 0 | ROIC 9,999.99（显示） | `created`、`profitable` |
| m2 | 同 m1，NI 10,000.00 | ROIC `null` | `created`、`profitable` |
| m3 | 同 m1，NI −10,000.00 | ROIC `null` | `destroyed`、`notProfitable` |
| p | NI 0，I 0.03，R 0，T 50 | 调整额 0.015 → 0.02；EVA −4,949,999.98；ROIC 0.00 | `destroyed`、`notProfitable` |
| q | NI 0.01，I 0，R 0，E 0.01，D 0，C 0，W 0.50 | 资本 0.01；资本成本 0.00005 → 0.00；EVA 0.01；ROIC 100.00 | `created`、`profitable` |
| r | NI 100，I 0.08，R 0，T 12.50 | 调整额 0.07；EVA −4,949,899.93；ROIC 0.00 | `destroyed`、`profitable`（ROIC 显示 0.00 但 NOPAT 为正） |
| n | 字段错误：NI 留空；I = `1.234`；T = 50.01；W = 30.01；R = −1；E = D = C = 0 | NI `required`；I `invalid`；T、W、R `out_of_range`；C `capital_not_positive` | — |

- **可达组合**：价值 3 种 × 利润 2 种 = **6 种，全部可达**。显式见证：

  | 组合 | 见证 |
  | --- | --- |
  | `created` × `profitable` | 样例 |
  | `created` × `notProfitable` | d |
  | `breakEven` × `profitable` | b |
  | `breakEven` × `notProfitable` | e、h |
  | `destroyed` × `profitable` | a、i |
  | `destroyed` × `notProfitable` | c |

- PO 用 20,000 组随机输入（seed 57）复算，只出现 4 种组合，`breakEven` 一次也没有出现。所以测试必须用上面的显式见证，不依赖随机。

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 由精确事实判定 | 正例 / 反例 |
| --- | --- | --- | --- |
| 价值 `value` | `created` / `breakEven` / `destroyed` | EVA（精确到分）> 0 / = 0 / < 0 | 样例、b、a |
| 利润 `profit` | `profitable` / `notProfitable` | NI > 0 / NI ≤ 0 | 样例、e |

三端措辞（中文；英文同义，演示与出站同取）：

| 取值 | 说 | 不说 |
| --- | --- | --- |
| `created` | “经济增加值为 {eva}：税后净营业利润 {nopat} 超过资本成本 {charge}，创造了价值” | “投入资本回报率比资本成本率高 x 个百分点”（显示值相减不可靠）；任何关于股价或市值的结论 |
| `breakEven` | “经济增加值为 0.00：税后净营业利润 {nopat} 恰好等于资本成本 {charge}，既没有创造也没有损失价值” | “投入资本回报率等于资本成本率”（用例 h 中 10.00% ≠ 5.00%） |
| `destroyed` | “经济增加值为 {eva}：税后净营业利润 {nopat} 不足以覆盖资本成本 {charge}，损失了价值” | “公司亏损”（用例 a、i 净利润为正）；“回报率等于资本成本率”（用例 i） |
| `profitable` | “净利润 {netProfit} 为正” | — |
| `notProfitable` | “净利润 {netProfit} 不为正” | “亏损”（NI = 0 时，用例 e） |

- **组合句**：只在对应组合时出现，由同一 `claims` 决定。
  - `profitable` + `destroyed`：“有会计利润但没有创造价值：会计利润只扣除了债务的利息，没有扣除股权资本的成本。”
  - `notProfitable` + `created`：“净利润不为正，但加回利息与研究开发费用调整项（税后 {adjustment}）后，税后净营业利润超过资本成本。”
  - 其他组合不出组合句。
- **不允许的论断**（样例与用例 a、b、d、e、h、i 的完整回答中都不得出现）：
  - “EVA 为正就应该投资 / 提高薪酬”；
  - “资本成本率 5.5% 是法定 / 统一标准”；
  - 任何关于最优资本结构、股价、市值或公司估值的结论；
  - 把剩余收益与 EVA 说成同一指标；
  - “研发支出越多 EVA 越高”。
- **单一判定**：`economicValueAddedClaims` 放在 contracts 层的新子路径 `core/src/contracts/economic-value-added-claims.ts`。
  - 计算函数 `economic-value-added-calc.ts` 返回前**调用一次**，把 `{ value, profit }` 放进结果的 `claims`。
  - 页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`（照 FAMA-56）。
- **子路径登记**：新子路径为 `economic-value-added`、`economic-value-added-calc`、`economic-value-added-claims`、`economic-value-added-schema`，以实际拆分为准。在三处登记，各在合并时的末项之后（基线末项见“先例”）：
  - `core/package.json`；
  - `scripts/check-boundaries-data.mjs` 两处；
  - `core/test/package-exports.test.ts`。
- **回答顺序**：
  1. 调整额与 NOPAT；
  2. 调整后资本与资本成本；
  3. EVA；
  4. 价值论断；
  5. 利润论断与组合句；
  6. ROIC（为 `null` 时说“超出显示范围”）；
  7. 教学原则段：利息为什么税后加回；研发按投资加回；在建工程不计入资本；会计利润不扣股权成本；EVA = (ROIC − 资本成本率) × 资本按未舍入值成立；简化口径。
- 重放识别分支时用完整的分支句，不用可能同时出现在教学段的短词（#947 评审提示）。

### 结果 JSON 与 ✦ `economicValueAdded`

- **新范围** `economicValueAdded`：
  - 追加在 `core/src/contracts/ai-interpret.ts` 中合并时的最后一个 `kind: z.literal(` 条目之后。基线末项为 `:311` `deferralSchedule`，共 76 项。
  - 请求 `{ kind, input }`，服务端用同一个纯函数重算。
- **线上 `input`**：
  - 定义在 `core/src/contracts/economic-value-added-schema.ts`，`z.strictObject`，恰好 8 个键：`netProfit`、`interest`、`rdAdjust`、`taxRate`、`equity`、`debt`、`construction`、`costRate`。
  - 值都是十进制文本：去掉首尾空白后 ≤ 20 字符，与页面同一规则（见“输入”的长度上限）；出站即页面去掉首尾空白后的文本。
  - schema 内跑页面同一套字段规则，包括 `capital_not_positive`。
  - 页面接受的每个输入，schema 也接受，反之亦然（规则 35；包括前导零，以及 `25` 与 `25.00` 的回归）。
  - **恰好跨过 20 字符的 UI→HTTP 验收**：NI 输入 `00000099999999999.99`（20 字符，值等于上限）→ 页面合法，✦ 请求出站该原文，HTTP 200；NI 输入 `000000099999999999.99`（21 字符）→ 页面给 `invalid`，✦ 为 `blocked`，不发请求；把同一 21 字符文本直接 POST → 400，模型调用 0 次。另加一例 `  00000099999999999.99  `（首尾各两个空格）→ 页面合法，出站为去掉空白后的 20 字符文本，HTTP 200。
  - 任何字段错误、多键、少键或附带 `result` → 400，不调用模型。
- **AI 上下文** = `{ scope, teaching, language, input, result }`：
  - `result` 的白名单恰好 7 个键：`adjustment`、`nopat`、`capital`、`charge`、`eva`、`roic`（可为 `null`）、`claims`；
  - 嵌套的 `claims` 恰好 2 个键：`value`、`profit`。
- **隐私断言**（照 FAMA-56），在两个适配器的记录端口上断言：
  - 顶层 5 个键；
  - `input` 恰好 8 个键；
  - `result` 恰好上列 7 个键；
  - `result.claims` 恰好 2 个键（分别断言键集合）；
  - 序列化串不含 `"status"`；
  - 附带 `result` 或多余键时返回 400，模型调用 0 次。
- **D990（规则 33、35、36）**：
  - **登记**：在 AUDIT-13 搜索框架登记 `economicValueAdded`，属于由输入重算的计算器范围。照 `demo-answer-search-scopes.ts` 中 `costOfCapital` 的写法（基线 `:82`、`:146`、`:240–241`），放进哪个搜索文件按规则 37 决定（每个文件的设计目标 ≤ 10 s）。若放进慢测清单，在 `:269` 一并登记。
  - **搜索起点**：复用样例与合法对照用例（a–m3、p–r），以及上节 6 种组合的显式见证；对实际起点集合断言覆盖 6 种组合。
  - **长度守护**：这些用例同时进入 `demo-answer-cases.ts`，追加在基线 `:45` 的导入与 `:54` 的展开之后（若已拆为 `:102`/`:111` 的第二组，照同组追加）。错误用例 n 只走契约测试，不进长度守护。
  - **域校验**：最宽样本与随机样本在测长度前，逐条通过与保存路径相同的域校验（规则 36）。
  - **结构上界**：按渲染器实际引用的原文宽度计算（规则 35，宽度见上），与合法实测样本分列。
  - **长度上限**：中英 × 教学开关四种组合都 ≤ 1200。PR 贴出最大长度与结构上界。
- **登记**（各在合并时末项之后，基线行号如下）：

  | 文件 | 位置 |
  | --- | --- |
  | `calculator-instructions.ts` | `:38` 导入、`:85` 映射 |
  | `registry.ts` | `:106`、`:299` |
  | `request-scope.ts` | `:121` |
  | `contexts.ts` | `:82` |
  | `ai-interpret-scopes/index.ts` | 照 `:97–115` 的写法 |
  | 演示分派 `infra/src/demo-ai-interpret.ts` | 导入在 `:67` 之后；分派在 `:178–179` 之后 |
  | `web/src/ai-interpret/interpret-labels-calculators.ts` | 照 `:42/:52`、`:94/:104`、`:145/:155` |
  | `docs/user/ai.md` | 末行 `:88` 之后加一行 |

  - `ai.md` 的范围总数按合并时 `git grep -c "kind: z.literal(" -- packages/core/src/contracts/ai-interpret.ts` 实测（基线 76，预期 77）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面**：
  - 三组输入：“利润调整”（NI、I、R、T）、“资本占用”（E、D、C）、“资本成本率”（W）。
  - 结果一张表，行依次为：调整额（税后）、税后净营业利润、调整后资本、资本成本、**经济增加值**、投入资本回报率。
  - 表下是价值与利润两行论断，以及固定说明。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题“经济增加值”旁。
  - `aria-label`：“解读经济增加值”（英文 “Interpret the economic value added”）。
  - `key = 公司`。
  - 只用 D1106 `onPanel` 与 D1115 `onToggle`。
- **状态**（与 FAMA-56 相同）：
  - 面板关闭时有字段错误（含 `capital_not_positive`），✦ 为 `blocked`。
  - 面板已打开时出现错误，✦ 仍可收起（点击或 Esc），收起后为 `blocked`。
- **让回答过时的入口（D1212 ②，逐个列出）**：
  - 8 个字段中任一字段的规范值变化，或有效性变化；
  - 切换公司；
  - 按“载入 MA-24”或从目录 `?sample=MA-24` 进入；
  - 切换语言或教学开关：按 [S59 共用表](S59.md#计算器--共用状态与异步事件表fama-43fama-44) 的既有行为。

  除这几项外，不得有别的入口让回答过时。
- **异步事件表**：按 S59 共用表 a–i 逐行验收。
  - **业务键** = 公司 + 各字段有效性 + 有效字段的规范值（金额为整数分，百分比为以 0.01 为单位的整数）。
  - **a′ 行同时锁定两件事**：
    - 同值但变为无效：T 由 `25.00` 改为 `25.000` → 回答过时，旧结果隐藏；打开的面板仍可用 ✦ 收起，收起后才 `blocked`。
    - 合法同值不变：T 由 `25` 改为 `25.00`，或 E 由 `60000000` 改为 `60000000.00` → 回答不过时。
  - **合法修改**：W 改为 15.00，价值变为 `destroyed`。
  - **不合法修改**：C 改为 100,000,000.00 → `capital_not_positive`；另测 T 改为 50.01 → `out_of_range`。
  - **第 i 行**：有回答且面板打开时清空 NI（`required`）：
    - ✦ 仍可关闭，点击与 Esc 各一个测试；
    - 关闭后焦点回到 ✦，且为 `blocked`；
    - 改回后可用。
- **规则 24、26**：本页没有增删行或其他改变状态的操作，写明不适用。
- **Tab 顺序**：NI、I、R、T、E、D、C、W、“载入 MA-24”，由组件测试断言。
- **规则 28 布局**：390 px 下用用例 j（最宽负数 19 字符）与 j2（最宽正数 18 字符，且 ROIC 为 `null`，走“超出显示范围”的替代文字）实测。结果表需横向滚动时，用 `infra/test/support/ai-interpret-layout.ts` 的 `expectFrameClear`，并断言 `expectNoOverflow` 以及数字不跨行。
- **红绿主题**：`destroyed` 的论断与字段错误用强调色，同时有文字，不只靠颜色。
- **菜单搜索别名**：
  - 把 `nav-aliases.ts:65` 中的 `"EVA"` 移到新路由：新路由为 `["EVA", "NOPAT"]`，投资中心改为 `["ROI", "剩余收益"]`。
  - 每个路由 ≤ 4 个、总数 ≤ 160 的既有守护照常通过。
  - 组件测试断言：搜 “EVA” 命中新页面，不再命中投资中心。

### 端到端场景（✦ 触点与 e2e）

- **GUI 走查慢测**（`infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`，生产服务器夹具，`AI_PROVIDER=demo`）：
  - **支撑与登记**：
    - 新增支撑文件 `infra/test/support/textbook-walkthrough-ma24.ts`，照 MA-23 的支撑文件写。
    - 在 `textbook-walkthrough-samples.ts:45` 之后导出 `walkMa24`。
    - 在 MA 用例 “MA-13 to MA-23”（基线 `:174`，`walkMa23` 在 `:186`）中，`walkMa23` 之后调用 `walkMa24`，并把标题改为 “MA-13 to MA-24”。
    - 文件头注释（`:5` 附近）加一行 FAMA-57 说明。
  - **拆分**：单个慢测用例超过 60 s 时，按 D1134 拆分。
  - **走查步骤**（只用键盘）：
    1. 在公司页样例目录按“打开 MA-24”。
    2. 页面已填好样例，地址里已没有 `sample`。
    3. 核对 4,500,000.00、12,500,000.00、90,000,000.00、4,950,000.00、7,550,000.00、13.89。
    4. 按 Enter 打开 ✦。演示回答引用 7,550,000.00、12,500,000.00 与 4,950,000.00；表格不被面板遮挡（规则 28）。
    5. 按 Esc 关闭，焦点回到 ✦。
    6. 把 W 改为 15.00，结果为 −1,000,000.00，论断出现“有会计利润但没有创造价值”。
  - **390 px 运行矩阵**（真实 Chrome，每格一次）：

    | 用例 | 语言 / 主题 | 断言 |
    | --- | --- | --- |
    | j | 中文 / 红 | EVA −159,999,999,999.98 与资本 199,999,999,999.98 不跨行；`expectNoOverflow`；结果表需滚动时 `expectFrameClear` |
    | j | 英文 / 绿 | 同上 |
    | j2 | 中文 / 红 | NOPAT 与 EVA 299,999,999,999.97 不跨行；ROIC 处显示“投入资本回报率超出显示范围，不显示”，该句可换行但不溢出；`expectNoOverflow` |
    | j2 | 英文 / 绿 | 同上，英文替代文字 |

  - **不写库**：全程沿用走查的写入监视。
  - **本地运行**：本地不跑这个慢测，以 CI 为准；确需本地跑时先向 TL 申请（D1212 ②）。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s67-economic-value-added.test.ts`，照 FAMA-56 的 HTTP 测试写）：
  - 真实路由 + 演示适配器。
  - 样例与用例 a、b、d 的请求得到完整回答，且只含对应取值的说法。
  - 隐私与 400 断言放在同一文件。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `bfee80d` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -I -i -e "economic-value-added" -e "economicValueAdded" -e "经济增加值" -e "\bEVA\b" <rev> -- packages scripts docs` | 没有已有实现；新标识符未被占用 | 1（`nav-aliases.ts:65`，本项要移动它） |
| P2 | `git grep -n -I -e "NOPAT" -e "税后净营业利润" -e "调整后资本" <rev> -- packages docs/user` | 没有已有的 NOPAT 计算或说法 | 开工时实测并分类 |
| P3 | `git grep -n -e "samples).toHaveLength(51)" -e "样例共 51" -e "51 行样例" -e "目录 51 行" <rev> -- packages docs/user scripts` | 样例数 51 → 52，逐条分类 | 开工时实测（已知：`demo-textbook.test.ts:161`、`teaching-samples.md:77`、`:79`、`ui-guide.md:195`） |
| P4 | `git grep -n -e "cost-of-capital" -e "transfer-pricing" <rev> -- packages/core/src/textbook/catalogue.ts packages/core/src/textbook/catalogue-ma.ts packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | MA 末项锚点与导航位置（基线：`catalogue.ts:94`、`catalogue-ma.ts:52`、`:152`、`demo-textbook.ts:101`、`routes.ts:76`、`lazy-pages.ts:151`、`navigation.ts:158`） | 开工时实测 |
| P5 | `git grep -n -e "MA-23" <rev> -- packages/infra/test` | MA 走查标题与教材契约中的 MA-23 行（基线 `demo-textbook.test.ts:147`、`:285`；`textbook-walkthrough-ma-gui.slow.test.ts:5`、`:174`） | 开工时实测 |

### 调用点（规则 30）

PR 正文附上以下命令及其输出：

`git grep -n -e "calculateEconomicValueAdded(" -e "economicValueAddedClaims(" <head> -- packages/web/src`

预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `economicValueAddedClaims(` 为 0 处。

## 冲突域

- **专属文件**：
  - 新页面 `web/src/economic-value-added/EconomicValueAdded.tsx` 与 `economic-value-added-*`；
  - `core/src/contracts/economic-value-added*.ts`；
  - `core/src/application/economic-value-added.ts`；
  - `ai-interpret-scopes/economic-value-added.ts`；
  - 演示 `infra/src/demo-ai-economic-value-added.ts`；
  - 样例 `ma24-economic-value-added.ts`、`ma24-economic-value-added-contrasts.ts`、`figures-ma24.ts`；
  - D990 用例文件 `demo-answer-cases-economic-value-added.ts`；
  - 走查支撑 `textbook-walkthrough-ma24.ts`；
  - HTTP 测试文件。
- **教材共享面**（只有本项改样例计数）：
  - **目录**：
    - `catalogue-ma.ts`：MA-24 加在 MA-23 条目（`:150–154`）之后，导入加在 `:52` 之后；
    - `textbook/index.ts`：在 MA-23 导出（`:348–357`）之后追加；
    - 路由联合类型：在 `catalogue.ts:94`（当前末项 `/management/cost-of-capital`）之后追加 `/management/economic-value-added`，注释“FAMA-57 (D1213): MA-24 alone; appended after MA-23.”。
  - **教材契约**：路由枚举在 `demo-textbook.ts:101` 之后追加。
  - **路由与导航**：
    - `routes.ts:76`、`lazy-pages.ts:151` 之后各加一行；
    - 导航“管理会计”组的 `shell.nav.performance` 子组，在 `/management/transfer-pricing`（`navigation.ts:158`）之后加 `/management/economic-value-added`。NAV-01t 若已去掉显式 `label:`，按推导后的写法加。
  - **标签**：`ui/labels.ts`（`:104`、`:240` 之后）各加一个键，中文“经济增加值”，英文 “Economic value added”。键名按合并时 `labelOf` 的推导规则取。
  - **样例数 51 → 52**：
    - `demo-textbook.test.ts`：`:161` 的计数、`:69` 的顺序串、`:147` 与 `:285` 的行；
    - `docs/user/teaching-samples.md`：`:77` 之后加一条，`:79` 的行数改为 52，样例表末行之后加一行；
    - `docs/user/ui-guide.md`：`:195` 之后加一行；
    - `docs/user/management-accounting.md`：在 MA-23 节（`:211–218`）之后加 MA-24 节。
- **共用文件**（只追加）：
  - `ai-interpret.ts`、`registry.ts`、`request-scope.ts`、`contexts.ts`、`calculator-instructions.ts`、`ai-interpret-scopes/index.ts`；
  - `demo-ai-interpret.ts`、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`；
  - `interpret-labels-calculators.ts`、`scripts/test-shard-weights.json`、`docs/user/ai.md`；
  - contracts 子路径的三处登记；
  - `web/test/App.test.tsx`（`:490`）、`nav-search.test.tsx`（`:62`）与 `app-route-table-baseline.ts` 中的导航与路由基线。
- **与 NAV-01t**：两者都改 `navigation.ts`，并且都在 NAV-01 冲突域。
  - 本项只在 `navigation.ts` 追加一行，在 `nav-aliases.ts` 改两行。
  - NAV-01t 先合并，本项 rebase 后不改对方的行（D1212 ①）。
- **与 TEST-LOCAL-01**：不相交。
- **不改**：
  - `web/src/ai-interpret/` 的共用代码；
  - 已有页面，包括 MA-13 投资中心与 MA-23；
  - 仓储、SQL、迁移；
  - `infra/http/errors.ts`。

  越界时停下，报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与用例 a–m3、p–r 逐分相等（ROIC 到 0.01 个百分点）。<br>舍入锁定：h、p 锁定远离零舍入；k 锁定不用银行家舍入；q 锁定资本成本单独舍入；j 锁定 BigInt 与最宽负数。<br>`null` 锁定：m1、m2、m3、j2 锁定 ROIC 的 `null` 边界。<br>随机输入下：<br>• 调整额与资本成本各只舍入一次；<br>• NOPAT 与 EVA 精确；<br>• 理论 EVA* = (ROIC* − W) × capital / 100（ROIC* 取 NI + 未舍入调整额，见“口径”）与产品 EVA 之差只来自两次货币舍入：\|EVA − EVA*\| ≤ 0.01；不得用产品 ROIC（含仅去掉显示舍入的值）代入。用例 h 断言 EVA* = 0 且产品 EVA = 0 | 纯函数单测 + 性质测试 |
| 2 | **论断**：两行都按精确 EVA 与 NI 判定。6 种组合各有显式见证断言（见“可达组合”），不依赖随机。用例 h、i 断言判定不依赖 ROIC 与 W 的比较 | 纯函数单测 |
| 3 | **字段规则**：<br>• 用例 n 各一例；<br>• `capital_not_positive` 只在 E、D、C 都单独合法时出现；<br>• 改 E 或 D 会重判；<br>• 有错误时结果区不显示旧结果 | 契约单测 + 组件测试 |
| 4 | **服务端重算与隐私**：<br>• 出站满足上节：`input` 恰好 8 个键，`result` 恰好 7 个键，`claims` 恰好 2 个键；<br>• 多键、少键或附带 `result` → 400，模型调用 0 次；<br>• 页面接受的等价写法，出站也被接受；20/21 字符与首尾空白三例按“结果 JSON”一节 | HTTP 测试 |
| 5 | **D990**：<br>• 已在搜索框架登记；<br>• 6 种组合 × 中英 × 教学开关都 ≤ 1200；<br>• 对实际起点集合断言覆盖 6 种组合；<br>• 样本先过域校验；<br>• PR 分列结构上界与合法实测最大长度 | 长度测试 + PR 正文 |
| 6 | **三端措辞**：<br>• 每个论断取值只在 `economicValueAddedClaims` 一处判定。<br>• 每个取值的反例下，三端（完整教学回答中英、Copilot 外发指令、页面文案）只出现该取值的说法，不出现“不说”列与不允许的论断。<br>• 用例 a：出现组合句“有会计利润但没有创造价值”，不出现“亏损”。<br>• 用例 i、h：不出现“回报率等于资本成本率”。<br>• 用例 e：不出现“亏损”。<br>• 用例 d：出现 `notProfitable` + `created` 组合句。<br>• 固定说明在三端相同（利息税后加回、研发按投资加回、在建工程不计入资本、恒等式按未舍入值成立、简化口径） | 演示测试 + 适配器测试 + 组件测试 |
| 7 | **组件测试**：<br>• 异步事件表 a–i 每行一个组件测试，第 i 行点击与 Esc 各一个；<br>• a′ 行同时锁定两种情形：`25.00` → `25.000`（变无效），`25` → `25.00` 与 `60000000` → `60000000.00`（合法同值）；<br>• “让回答过时的入口”逐项一个断言；<br>• Tab 顺序断言；<br>• 菜单搜 “EVA” 命中新页面；<br>• 页面隐私文字与面板披露一致 | 组件测试 |
| 8 | **端到端场景**：<br>• GUI 走查：按上节从样例目录打开 MA-24，核对数字，看到 ✦ 演示回答引用关键数，Esc 回焦；改 W 后出现组合句；全程不写库。<br>• HTTP 端到端：按上节。<br>• 全仓样例数 52。<br>• PR 附检索表 P3 的分类 | 慢测 + HTTP 测试 + 教材契约测试 |
| 9 | **界面通用要求**：<br>• 中英双语。<br>• 红绿主题：强调色同时有文字。<br>• 键盘：Enter 打开 ✦，Esc 关闭后焦点回到 ✦。<br>• 390 px：在真实 Chrome 中按“端到端场景”的运行矩阵实测 j、j2 各两格（中文红、英文绿），无横向溢出，数字不跨行；j2 的 ROIC 替代文字可见 | 真实浏览器慢测 |
| 10 | **bundle**：<br>• 首屏 ≤ +130 B；<br>• 新路由 ≤ 20,480 B；<br>• 公司页 ≤ +128 B；<br>• 面板 ≤ +450 B；<br>• `src/app/nav-search.tsx` 路由 / chunk ≤ +25 B，且绝对值 ≤ 3,072 B（D1215：别名迁移落在 nav-search chunk，不在首屏）；<br>• 其余 ±0。<br>bundle 的 base 为含 NAV-01t 的实际 base（D1214 ④：首屏 +130 B 从该 base 起算，不因 NAV-01t 多降而放宽）。PR 附最终 head 的 Linux bundle 原始数据（规则 8）。超出时停下，按规则 17 报 TL；gzip 降而 raw 升的现象也先报 TL（D1212 ⑥） | bundle-measure + PR 正文 |
| 11 | **Full**：合并前在最终 head 上手动触发 Full，并全绿 | Full run 链接 |
| 12 | **PR 正文**：<br>• 检索表 P1–P5 逐行回应；<br>• 调用点清单；<br>• 规则 32 的 HTTP 检索与本地运行摘要（只用 `test:local` 或 `test:changed`，见 D1212 ②）；<br>• 本文用例的复算命令原样重跑（规则 34） | PR 正文 |
| 13 | **测试耗时**：新增或拆分的测试文件，设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s。PR 贴总耗时、各文件耗时与基线比值（规则 37） | PR 正文 |
| 14 | **独立 QA**：在 Demo 窗口外、真实 Windows Chrome 上走查样例与用例 a、d、n，读中英回答，确认通顺、同义 | QA 回执 |
| 15 | **DoD**：逐条勾选；规则 14 不适用（固定 8 个字段、6 行结果），写明 | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，8 个字段，同步重算。解读请求在服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：

  | 预算项 | 组成 |
  | --- | --- |
  | 首屏 | 导航一项 + 路由登记 + 别名移动，约 110 B；余量 20 B（FAMA-56 先例） |
  | 新路由 | 计算约 1 KB；固定说明与教学文字（中英）约 5 KB；三组输入约 3 KB；结果表与论断约 2 KB；过时提示与隐私文字约 1 KB；余量约 8 KB |
  | 公司页 | 目录一行约 64 B；余量 64 B |
  | 面板 | 约 390 B；余量 60 B |

- **可读性**：
  - 具名函数各 ≤ 80 行，嵌套 ≤ 3 层；
  - 新文件各 ≤ 250 行；
  - PR 列出最长的三个文件与三个函数（D940）。
- **R3**：需要。
- **迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction` 独立复算：
- 样例；
- 用例 a–m3、p–r；
- 20,000 组随机输入（seed 57）的论断组合。

结果：
- 所有用例与上表逐分相等。
- 随机输入只出现 4 种组合，没有 `breakEven`：

  | 组合 | 次数 |
  | --- | --- |
  | `created` × `profitable` | 8,364 |
  | `created` × `notProfitable` | 5,122 |
  | `destroyed` × `notProfitable` | 3,148 |
  | `destroyed` × `profitable` | 15 |

- 资本不为正的抽样已跳过。
- 脚本与原始输出贴在本任务书的 PR 正文。开发者的单测须独立实现，不复制该脚本。

## 不在范围

以下内容都不在本项范围内：
- **其他会计调整**：
  - 非经常性收益调整；
  - 无息流动负债的扣除；
  - 商誉、递延税项、减值准备等其他会计调整；
  - 研发支出的资本化与摊销。
- **输入的推算**：
  - 由期初、期末余额计算平均值；
  - 从总账读取数据；
  - 把 MA-23 的 WACC 自动带入资本成本率。
- **负所有者权益**。
- **其他指标**：
  - 市场增加值（MVA）；
  - 修正的经济增加值；
  - 多期 EVA 与以 EVA 为基础的估值。
- **业绩与激励**：EVA 业绩考核分值，以及薪酬或激励计算。
- **分录与过账**。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1213 | FAMA-57 设计：新增 MA-24 经济增加值计算器 `/management/economic-value-added`（导航“管理会计”组业绩评价子组、转移定价之后；目录追加在 MA-23 之后）。<br>① 输入净利润（可负）、利息支出、研究开发费用调整项、所得税税率（0–50%）、平均所有者权益、平均带息负债、平均在建工程、资本成本率（0–30%），全部必填；唯一跨字段错误 `capital_not_positive`（E + D − C ≤ 0，挂在 C）；<br>② 简化口径：调整额 = (I + R) × (1 − T) 舍入一次，NOPAT = NI + 调整额，资本 = E + D − C，资本成本 = 资本 × W 舍入一次，EVA = NOPAT − 资本成本；四舍五入远离零；BigInt；ROIC 只显示，\|ROIC\| > 9,999.99 时为 `null`；<br>③ 论断两行：价值 `created`/`breakEven`/`destroyed` 只看 EVA 的符号；利润 `profitable`/`notProfitable` 看 NI > 0。在 contracts 子路径 `economic-value-added-claims.ts` 唯一判定，三端只读 `result.claims`；6 种组合全部可达，各有显式见证；不按显示的 ROIC 与 W 比较判断；“有利润但没有创造价值”与“净利润不为正但创造价值”为组合句；<br>④ 新 ✦ 范围 `economicValueAdded`：严格 schema 8 键，服务端重算，白名单出站 `result` 7 键、`claims` 2 键；在 AUDIT-13 搜索框架登记，适用规则 35–37；让回答过时的入口逐个列出（D1212 ②）；<br>⑤ 菜单别名 “EVA” 从投资中心移到本页，投资中心改为 “剩余收益”；<br>⑥ 端到端：MA 走查从样例目录打开 MA-24，用 ✦ 演示回答，再改 W 看到组合句；HTTP 端到端覆盖样例与用例 a、b、d；<br>⑦ 预算：首屏 ≤ +130 B，新路由 ≤ 20,480 B，公司页 ≤ +128 B，面板 ≤ +450 B；不加迁移；在 NAV-01t 之后合并；<br>⑧ 非经常性收益调整、无息流动负债、其他会计调整、平均值推算、读账、自动带入 WACC、负权益、MVA、考核分值与过账不在本项 | 设计（PO 提议，TL 授权决定号） | 本文；CPA《财务成本管理》业绩评价章；D990；D1195（FAMA-56）；D1212 |
| D1215 | FAMA-57 nav-search 预算补列（TL 裁定）：<br>① 任务书要求的菜单别名迁移（“EVA”“NOPAT” 移到 `/management/economic-value-added`，投资中心加“剩余收益”）落在 `src/app/nav-search.tsx` 的懒加载 chunk，不在首屏；原 AC10 没有该行，按“其余 ±0”会判 FAIL；<br>② 接受 nav-search 路由 / chunk +25 B（2,896 → 2,921 B），绝对值仍 ≤ D1212 / D1199 ⑥ 的 3,072 B；<br>③ 依据：首屏 +77 B（152,543 → 152,620）加 nav-search +25 B 共 +102 B，在 +130 B 本意之内；实测来源为 #1018 最终 head `21213fd9cc13aa436470684c069219cfa692372e` 的 Linux Bundle run 49489623089；<br>④ 不作先例：其他片的 nav-search 增长仍须在任务书中单列预算 | 表 | TL 裁定；#1018 |
