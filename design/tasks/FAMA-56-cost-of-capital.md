# FAMA-56 加权平均资本成本（MA-23）

- S66 候选（TL 派发到空闲开发位），设计决定 D1195（PO 提议，TL 授权决定号）。
- 基线：main `6d495c0`（FAMA-55 #968 已合并）。与 FG26-C 并行：本项不碰银行对账域、不加迁移；共用文件都只追加，后合并者 rebase（见“冲突域”）。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 只计算，不过账，不加迁移（D685）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–37 适用（规则 35–37 自 S65 起，D1180）；DoD 沿用 [S65](S65.md) 的“DoD”节，S66 计划另有更新时以 S66 为准。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-56-cost-of-capital.md` @ `<main 上的提交>`”（规则 22）。

## 来由

加权平均资本成本（WACC）是 CPA《财务成本管理》“资本成本”章与 OpenStax《Principles of Finance》[17.3 Calculating the Weighted Average Cost of Capital](https://openstax.org/books/principles-finance/pages/17-3-calculating-the-weighted-average-cost-of-capital) 的核心计算：WACC = 债务权重 × 税前债务成本 × (1 − 所得税税率) + 股权权重 × 普通股资本成本。普通股资本成本不能直接观察，教材并列两种估计：**资本资产定价模型**（CAPM，r = Rf + β(Rm − Rf)）与**股利增长模型**（DDM，r = D1 / P0 + g，只适用于发放股利且股利按固定比率增长的公司）；两种估计通常不同，由此得到两个 WACC，选用哪个是判断，不是计算。

学员的难点：债务成本要用**税后**数（利息可在税前扣除）；权重用**市场价值**；DDM 的 D1 是**下一期**预计股利，不是本期已付的 D0；两种股权成本估计不一致时不能说某一种“正确”。

现状缺口：MA-6 资本预算（`/management/capital-budgeting`，`catalogue-ma.ts:83`）、FA-14 租赁负债（`catalogue-fa.ts:156`）与 FA-15 债权投资（`:157`）都把折现率或实际利率作为输入，系统里没有任何地方计算资本成本。检索表 P1（`cost-of-capital` / `costOfCapital` / `资本成本` / `WACC` / `cost of capital`）在 `6d495c0` 上 `packages scripts docs` 内文本 0 行（`-I` 排除两张演示截图的二进制误中）。

先例：页面结构、严格 schema、contracts 层判定函数与子路径照 [FAMA-53](FAMA-53-sales-mix-cvp.md)（MA-22，管理会计组的上一个计算器）与 [FAMA-55](FAMA-55-asset-group-impairment.md)（最近一个计算器）。三处子路径登记的基线末项为 `core/package.json:129`、`scripts/check-boundaries-data.mjs:173` 与 `:285`、`core/test/package-exports.test.ts:132`，均为 FAMA-55 的 `asset-group-impairment-schema`。

## 设计

### 口径（页面固定说明）

- 只有债务与普通股两种资本来源；不含优先股（OpenStax 式 17.8 的 P% = 0 情形）。
- 权重按**市场价值**：w_d = D / (D + E)，w_e = E / (D + E)；D、E 直接输入，本页不由债券价格或股数推算。
- 税前债务成本 rd 直接输入（通常是到期收益率）；本页不计算到期收益率。利息可在税前扣除，所以 WACC 用税后债务成本 rd × (1 − T)。
- CAPM：Rs = Rf + β(Rm − Rf)，Rm − Rf 是市场风险溢价。
- DDM：Rs = D1 / P0 + g。**D1 是下一期预计每股股利**；只知道本期已付的 D0 时，先按 D1 = D0 × (1 + g) 换算（本页不换算，固定说明写明）。只适用于发放股利且股利按固定比率 g 增长的公司。D1 / P0 > 0，所以**舍入前**的 D1 / P0 + g 总严格大于 g，满足模型 g < Rs 的前提；舍入到 0.01 个百分点后，显示值可能等于 g（用例 p：精确 5.00001…%，显示并以 5.00% 参与 WACC），这只是显示精度，不表示模型前提不成立。
- 两种估计算出两个 WACC；**本页不判断哪一个更合适**，也不给出“应采用”的结论。
- WACC 是公司整体的平均资本成本；固定说明写明：项目风险与公司整体不同时，不能直接把它用作该项目的折现率。

### 输入

所有百分比字段输入百分数本身（`3.00` 表示 3.00%）。

| 字段 | 范围 | 错误码 |
| --- | --- | --- |
| 无风险报酬率 Rf（%） | 0.00–20.00，最多两位小数 | `required`、`invalid`、`out_of_range` |
| 贝塔系数 β | 0.00–5.00，最多两位小数 | `required`、`invalid`、`out_of_range` |
| 市场平均报酬率 Rm（%） | 0.00–40.00，最多两位小数；且 Rm ≥ Rf | `required`、`invalid`、`out_of_range`、`below_risk_free` |
| 下一期预计每股股利 D1 | 0.01–9,999.99 | `required`、`invalid`、`out_of_range` |
| 当前每股价格 P0 | 0.01–99,999.99 | `required`、`invalid`、`out_of_range` |
| 股利固定增长率 g（%） | 0.00–20.00 | `required`、`invalid`、`out_of_range` |
| 税前债务成本 rd（%） | 0.00–30.00 | `required`、`invalid`、`out_of_range` |
| 所得税税率 T（%） | 0.00–50.00 | `required`、`invalid`、`out_of_range` |
| 债务市场价值 D | 0.00–99,999,999,999.99 | `required`、`invalid`、`out_of_range` |
| 股权市场价值 E | 0.01–99,999,999,999.99 | `required`、`invalid`、`out_of_range` |

- 全部必填；留空与空白等价（去掉首尾空白后为空 → `required`）；页面与 schema 用同一规范化函数。
- **唯一的跨字段错误**：Rf 与 Rm 都单独合法且 Rm < Rf 时，Rm 挂 `below_risk_free`（“市场平均报酬率不能低于无风险报酬率”）；任一单独不合法时不判跨字段。改 Rf 也会重判 Rm（Rm 9.00 时把 Rf 改为 10.00，Rm 显示 `below_risk_free`）。Rm = Rf 合法（市场风险溢价为 0）。
- 负数按可带负号解析、低于下限给 `out_of_range`（照 `investment-property.ts:45`、`:55`）；三位小数给 `invalid`。

### 计算（整数，BigInt 精确有理数；D11）

百分比与 β 换成以 0.01 为单位的整数，金额换成分。舍入一律**四舍五入远离零到 0.01**（百分比即 0.01 个百分点）。

1. 各分项资本成本先各自舍入一次（与教材手算一致，页面显示的就是参与下一步的数）：
   - Rs_CAPM = round(Rf + β × (Rm − Rf))；
   - Rs_DDM = round(D1 / P0 × 100 + g)；
   - rd_after = round(rd × (1 − T / 100))。
2. 权重不舍入：w_d = D / (D + E)，w_e = E / (D + E)（精确有理数）。
3. WACC_CAPM = round(w_d × rd_after + w_e × Rs_CAPM)；WACC_DDM = round(w_d × rd_after + w_e × Rs_DDM)；各精确计算、只舍入一次。
4. 税盾效应 taxShield = round(w_d × (rd − rd_after))：等于按税前债务成本算的 WACC 与按税后算的 WACC 在**末次舍入前**的精确差，再单独舍入一次；它**不一定等于两个显示 WACC 之差**（用例 o：精确 8.496% / 7.904%，显示 8.50% / 7.90%，相减 0.60，税盾 0.59）；w_d 用精确的 D / (D + E)，**不用显示的债务权重**（用例 r：精确 1/14 × 0.07 = 0.005 → 0.01，而显示权重 7.14% × 0.07 = 0.004998 → 0.00）。页面不显示按税前债务成本算的 WACC。
5. 显示：债务权重 = round(w_d × 100)；股权权重**显示为 100.00 − 债务权重显示值**（两者显示之和恒为 100.00%，见用例 k；计算仍用精确权重）。
6. 不单独显示“两个 WACC 之差”（避免与两个已舍入的 WACC 相减不一致）；两种股权成本之差 = Rs_DDM − Rs_CAPM（两者都已舍入，相减无误差）由论断使用。

### 样例 MA-23（PO 自编，按 OpenStax 17.3 与 CPA 教材的算法）

Rf 3.00，β 1.20，Rm 9.00；D1 1.50，P0 25.00，g 5.00；rd 6.00，T 25.00；D 4,000,000.00，E 6,000,000.00。

| 项目 | 结果 |
| --- | --- |
| Rs_CAPM | 3.00 + 1.20 × 6.00 = **10.20%** |
| Rs_DDM | 1.50 / 25.00 + 5.00 = **11.00%** |
| rd_after | 6.00 × 75% = **4.50%** |
| 债务权重 / 股权权重 | 40.00% / 60.00% |
| WACC_CAPM | 0.4 × 4.50 + 0.6 × 10.20 = **7.92%** |
| WACC_DDM | 0.4 × 4.50 + 0.6 × 11.00 = **8.40%** |
| 税盾效应 | 0.4 × (6.00 − 4.50) = **0.60** 个百分点 |
| 论断 | 债务 `cheaper`；股权估计 `ddmHigher` |

### 对照用例

| # | 相对样例的改动 | 结果 | 论断（债务；股权估计） |
| --- | --- | --- | --- |
| a | D = 0.00 | 债务权重 0.00%；WACC 10.20% / 11.00%（= 股权成本）；税盾 0.00 | `absent`；`ddmHigher` |
| b | g = 4.20 | Rs_DDM 10.20%；两个 WACC 都是 7.92% | `cheaper`；`equal` |
| c | g = 3.00 | Rs_DDM 9.00%；WACC_DDM 7.20% | `cheaper`；`capmHigher` |
| d | rd = 14.00 | rd_after 10.50%；WACC 10.32% / 10.80%；税盾 1.40 | `notCheaper`；`ddmHigher` |
| e | T = 0.00 | rd_after 6.00%；WACC 8.52% / 9.00%；税盾 0.00 | `cheaper`；`ddmHigher` |
| f | D = 1,000,000.00，E = 2,000,000.00 | 债务权重 33.33% / 股权 66.67%；WACC_CAPM 8.30%；WACC_DDM 精确 8.8333… → **8.83%**；税盾 0.50 | `cheaper`；`ddmHigher` |
| g | Rm = 9.02，β = 1.25 | Rs_CAPM 精确 10.525 → **10.53%**；WACC_CAPM 0.4 × 4.50 + 0.6 × 10.53 = 8.118 → **8.12%**（用已舍入的 10.53） | `cheaper`；`ddmHigher` |
| h | D1 = 1.00，P0 = 3.00 | Rs_DDM 精确 38.3333… → **38.33%**；WACC_DDM 精确 24.798 → **24.80%** | `cheaper`；`ddmHigher` |
| i | Rm = 3.00（= Rf） | Rs_CAPM 3.00%；WACC_CAPM 3.60%；税后债务成本 4.50% 高于 CAPM 估计 | `notCheaper`；`ddmHigher` |
| j | Rf 20.00，β 5.00，Rm 40.00，D1 9,999.99，P0 0.01，g 20.00，rd 30.00，T 50.00，D 0.00，E 99,999,999,999.99 | Rs_CAPM 120.00%；Rs_DDM **99,999,920.00%**（最宽，13 字符）；WACC 120.00% / 99,999,920.00% | `absent`；`ddmHigher` |
| j2 | 样例改 D1 9,999.99，P0 0.01，g 20.00，rd 30.00，T 50.00，D 99,999,999,999.99，E 0.01 | rd_after 15.00%；债务权重 100.00% / 股权 0.00%；WACC 15.00% / 15.00%（精确 14.9999… 与 15.00001…）；税盾 15.00 | `notCheaper`；`ddmHigher` |
| k | D = 99,999,999,999.99，E = 0.01 | 债务权重显示 100.00%、股权 0.00%（E > 0，仅显示舍入）；WACC 精确 4.5000000000006 → **4.50%** / 4.50%；税盾 1.50 | `cheaper`；`ddmHigher` |
| m | Rm = 8.99，D = E = 5,000,000.00 | Rs_CAPM 精确 10.188 → 10.19%；WACC_CAPM 精确 **7.345 → 7.35%**（远离零；银行家舍入会得 7.34）；WACC_DDM 7.75%；税盾 0.75 | `cheaper`；`ddmHigher` |
| o | rd = 5.94 | rd_after 精确 4.455 → 4.46%；WACC_CAPM 精确 7.904 → 7.90%；按税前债务成本的 WACC 精确 8.496（显示应为 8.50，页面不显示）；税盾 0.4 × (5.94 − 4.46) = 0.592 → **0.59**（不是 8.50 − 7.90 = 0.60）；WACC_DDM 8.38% | `cheaper`；`ddmHigher` |
| p | D1 = 0.01，P0 = 99,999.99 | Rs_DDM 精确 5.0000100… → **5.00%**（= g 的显示值；舍入前仍 > g）；WACC_DDM 0.4 × 4.50 + 0.6 × 5.00 = 4.80% | `cheaper`；`capmHigher` |
| r | rd = 0.28，T = 25.00，D = 1,000,000.00，E = 13,000,000.00 | rd_after 0.21%；债务权重显示 7.14%（精确 1/14）；税盾 1/14 × 0.07 = 0.005 → **0.01**（用显示权重 7.14% 相乘得 0.004998 → 0.00，错误）；WACC_CAPM 精确 9.4864… → 9.49%；WACC_DDM 精确 10.2293… → 10.23% | `cheaper`；`ddmHigher` |
| q | 用例 g 的 Rm 9.02、β 1.25，且 D = 100,000.00、E = 9,900,000.00（债务权重 1%） | Rs_CAPM 10.525 → 10.53%；WACC_CAPM 0.01 × 4.50 + 0.99 × **10.53** = 10.4697 → **10.47%**（若错用未舍入的 10.525，得 10.46475 → 10.46%，锁住“先舍入分项”的顺序；用例 g、h 的末值无法区分）；WACC_DDM 10.935 → 10.94%；税盾 0.015 → 0.02 | `cheaper`；`ddmHigher` |
| n | 字段错误：Rm = 2.00；β = 5.01；T = 50.01；rd = `1.234`；E = 0.00；P0 留空；g = −1；D1 = 0.00；Rf 留空且 Rm = 2.00 | `below_risk_free`（Rm）；`out_of_range`（β）；`out_of_range`（T）；`invalid`（rd）；`out_of_range`（E）；`required`（P0）；`out_of_range`（g）；`out_of_range`（D1）；`required`（Rf），Rm 不挂跨字段错误 | — |

- **可达组合**：债务 3 种 × 股权估计 3 种 = **9 种，全部可达**。显式见证：`absent` × 三种 = a、a+b、a+c；`cheaper` × 三种 = 样例、b、c；`notCheaper` × 三种 = d、d+b、d+c（d+b：rd_after 10.50% ≥ 10.20%）。PO 以 20,000 组种子随机输入（seed 56）复算，9 种都出现（`equal` 各只 1 次，所以测试必须用上面的显式见证，不依赖随机）。没有不可达组合。
- **宽度（规则 35 的事实输入，开发者须按渲染器重算）**：百分比结果至多 13 字符（用例 j 的 99,999,920.00）；金额至多 17 字符（99,999,999,999.99）；其余百分比 ≤ 6 字符（120.00）。

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 由精确事实判定 | 正例 / 反例 |
| --- | --- | --- | --- |
| 债务 `debt` | `absent` / `cheaper` / `notCheaper` | D = 0 → `absent`；否则 rd_after < min(Rs_CAPM, Rs_DDM)（已舍入的显示值）→ `cheaper`，否则 `notCheaper` | a、样例、d、i |
| 股权估计 `equityGap` | `capmHigher` / `ddmHigher` / `equal` | 已舍入的 Rs_CAPM 与 Rs_DDM 比较 | c、样例、b |

三端措辞（中文；英文同义，演示与出站同取）：

| 取值 | 说 | 不说 |
| --- | --- | --- |
| `absent` | “没有债务，WACC 等于股权资本成本（CAPM {Rs_CAPM}%，股利增长模型 {Rs_DDM}%），没有利息抵税效应” | 任何税盾数值；“债务成本为 0” |
| `cheaper` | “税后债务成本 {rd_after}%（税前 {rd}% × (1 − {T}%)）低于两种方法估计的股权资本成本；利息可在税前扣除，按未舍入的债务权重计算，税盾效应为 {taxShield} 个百分点” | “多借债就能降低 WACC”“债务越多越好”（本页不考虑负债增加对股权与债务成本的影响）；“WACC 比按税前计算低 {taxShield}”或用两个显示 WACC 相减说税盾（用例 o 两者不同）；T = 0 时（用例 e）说“低 0.00”；把显示的债务权重当作等式操作数写出税盾算式（用例 r 会得出与 {taxShield} 不符的积） |
| `notCheaper` | “税后债务成本 {rd_after}% 不低于至少一种方法估计的股权资本成本，与通常情形（债务成本低于股权成本）不同，宜复核输入”；接同一税盾句 | “债务比股权便宜”；“输入错误”（只说“宜复核”） |
| `capmHigher` | “CAPM 估计 {Rs_CAPM}% 高于股利增长模型估计 {Rs_DDM}%，相差 {Rs_CAPM − Rs_DDM} 个百分点，对应 WACC 分别为 {WACC_CAPM}% 与 {WACC_DDM}%” | 任一方法“更准确”“应采用”；“两个 WACC 相差 x 个百分点” |
| `ddmHigher` | 同上，方向相反 | 同上 |
| `equal` | “两种方法估计的股权资本成本相同，均为 {Rs_CAPM}%，WACC 都是 {WACC_CAPM}%” | “两种方法等价”“模型被验证” |

- **不允许的论断**：“提高负债比例一定降低 WACC”；任何“应采用 CAPM / 股利增长模型”的建议；“WACC 可直接作为任何项目的折现率”；“股利增长模型适用于不发放股利的公司”；把 D1 说成“本期已付股利”；任何关于最优资本结构、财务杠杆风险或股价的结论；因 Rs_DDM 显示值等于 g（用例 p）而说“模型前提不成立”或“股权成本等于增长率”。样例与用例 a、b、d、i 的完整回答都不出现。
- **单一判定**：`costOfCapitalClaims` 放在 contracts 层新子路径 `core/src/contracts/cost-of-capital-claims.ts`；计算函数（`cost-of-capital-calc.ts`）返回前**调用一次**，把 `{ debt, equityGap }` 放进结果的 `claims`；页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`（照 FAMA-55）。
- 新子路径（`cost-of-capital`、`cost-of-capital-calc`、`cost-of-capital-claims`、`cost-of-capital-schema`，以实际拆分为准）三处登记：`core/package.json`、`scripts/check-boundaries-data.mjs` 两处、`core/test/package-exports.test.ts`，各在合并时末项之后（基线末项见“先例”）。
- 回答顺序：股权资本成本两种估计 → 税后债务成本与权重 → 两个 WACC → 债务论断（含税盾句）→ 股权估计论断 → 教学原则段（市场价值权重；税后债务成本；D1 是下一期股利；DDM 的适用条件；两种估计的选择是判断；WACC 不能直接用作风险不同的项目的折现率）。
- 重放识别分支时用完整的分支句（例如“不低于至少一种方法”“均为”），不用可能同时出现在教学段的短词（#947 评审提示）。

### 结果 JSON 与 ✦ `costOfCapital`

- 新范围 `costOfCapital`（`core/src/contracts/ai-interpret.ts` 在合并时最后一个 `kind: z.literal(` 条目之后追加；基线末项为 `:300` `assetGroupImpairment`，共 73 项），请求 `{ kind, input }`，服务端用同一纯函数重算。
- **线上 `input`**：`core/src/contracts/cost-of-capital-schema.ts`，`z.strictObject`，恰 10 键：`riskFree`、`beta`、`marketReturn`、`dividend`、`price`、`growth`、`debtRate`、`taxRate`、`debtValue`、`equityValue`，都是十进制文本（≤ 20 字符）。schema 内跑页面同一套字段规则（含 `below_risk_free`）。页面接受的每个输入，schema 也接受（规则 35；含前导零与 `1.2`/`1.20` 的回归）。任何错误、多键、少键或附带 `result` → 400，不调用模型。
- AI 上下文 = `{ scope, teaching, language, input, result }`；`result` 白名单恰 8 键：`afterTaxDebt`、`equityCapm`、`equityDdm`、`debtWeight`、`waccCapm`、`waccDdm`、`taxShield`、`claims`；嵌套 `claims` 恰 2 键：`debt`、`equityGap`。股权权重由渲染器用 100.00 − `debtWeight` 得出，不另加键。
- 隐私断言照 FAMA-55：两个适配器的记录端口，顶层五键、`input` 恰 10 键、`result` 恰上列 8 键、`result.claims` 恰 2 键（分别断言键集合）、序列化串不含 `"status"`；附带 `result` 或多余键返回 400，模型调用 0 次。
- **D990（规则 33、35、36）**：在 AUDIT-13 搜索框架登记 `costOfCapital`（由输入重算的计算器范围，照 `demo-answer-search-scopes.ts:134` 与 `:222–227` 的 `assetGroupImpairment`）；放进哪个搜索文件由规则 37 决定（各文件 ≤ 10 s 设计目标）。搜索起点复用样例与合法对照用例（a–m、o–r）以及上节 9 种组合的显式见证；对实际起点集合断言覆盖 9 种组合。这些用例同时进入 `demo-answer-cases.ts`（基线 `:44` 导入、`:98` 展开之后追加）；错误用例 n 只走契约测试，不进长度守护。最宽与随机样本在测长度前逐条通过与保存路径相同的域校验（规则 36）。结构上界按渲染器实际引用的原文宽度计算（规则 35，宽度见上），与合法实测样本分列；中英 × 教学开关四种组合都 ≤ 1200，PR 贴最大长度与结构上界。
- 登记：`calculator-instructions.ts`（基线 `:37` 导入、`:83` 映射之后）；`registry.ts`（`:103`、`:293` 之后）；`request-scope.ts`（`:117` 之后）；`contexts.ts`（`:77` 之后）；演示分派 `infra/src/demo-ai-interpret.ts`（导入在 `:65` 之后，分派在 `:173` 之后、`:174` 之前）；`docs/user/ai.md` 在末行（`:77`）之后加一行，范围总数按合并时 `git grep -c "kind: z.literal(" -- packages/core/src/contracts/ai-interpret.ts` 实测（基线 73）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- 页面三组输入：“股权资本成本：CAPM”（Rf、β、Rm）、“股权资本成本：股利增长模型”（D1、P0、g）、“债务与资本结构”（rd、T、D、E）；结果一张表：行“CAPM”“股利增长模型”，列“股权资本成本”“WACC”；表下列税后债务成本、债务权重、股权权重、税盾效应。
- 一个 `InterpretButton`，在结果区标题“加权平均资本成本”旁，`aria-label`“解读加权平均资本成本”（英文 “Interpret the weighted average cost of capital”），`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。
- 状态与 FAMA-55 相同：面板关闭时有字段错误（含 `below_risk_free`）则 ✦ `blocked`；面板已打开时出现错误，✦ 仍可收起（点击或 Esc），收起后 `blocked`。
- **异步事件表**按 [S59 共用表](S59.md#计算器--共用状态与异步事件表fama-43fama-44) a–i 逐行验收：业务键 = 公司 + 各字段有效性 + 有效字段的规范值（百分比与 β 为以 0.01 为单位的整数，金额为整数分）；a′ 行同时锁定：同值但变无效（β 由 `1.20` 改为 `1.200`：回答过时、旧结果隐藏，打开的面板仍可用 ✦ 收起，收起后才 `blocked`）与合法同值不变（β 由 `1.2` 改为 `1.20`，或 D 由 `4000000` 改为 `4000000.00`，回答不过时）；合法修改：g 改为 3.00（股权估计变为 `capmHigher`）；不合法修改：Rm 改为 2.00（`below_risk_free`），另测 β 改为 5.01（`out_of_range`）；第 i 行：有回答且面板打开时把 P0 清空（`required`），✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回到 ✦ 且 `blocked`，改回后可用。
- **规则 24、26**：本页没有增删行或其他状态改变操作，写明不适用。Tab 顺序为 Rf、β、Rm、D1、P0、g、rd、T、D、E、“载入 MA-23”，组件测试断言。
- **规则 28 布局**：390 px 下用用例 j 与 j2（13 字符百分比、17 字符金额）实测；结果表需横向滚动时用 `infra/test/support/ai-interpret-layout.ts` 的 `expectFrameClear`，并断言 `expectNoOverflow` 与数字不跨行。
- 红绿主题：`notCheaper` 的提示与字段错误用强调色（同时有文字，不只靠颜色）。

### 端到端场景（✦ 触点与 e2e）

- **GUI 走查慢测**（`infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`，生产服务器夹具，`AI_PROVIDER=demo`）：新增支撑文件 `infra/test/support/textbook-walkthrough-ma23.ts`（照 `textbook-walkthrough-ma22.ts`），在 `textbook-walkthrough-samples.ts:44` 之后导出 `walkMa23`，在 MA 用例（基线 `:140` 标题 “MA-1 to MA-22”、`:168` `walkMa22`）中 `walkMa22` 之后调用并把标题改为 “MA-1 to MA-23”、文件头注释加一行 FAMA-56 说明；单个慢测用例超过 60 s 按 D1134 拆分（与 FA 走查拆分同法）。只用键盘：公司页样例目录“打开 MA-23” → 页面已填样例、地址里已无 `sample` → 核对 10.20、11.00、4.50、40.00、7.92、8.40、0.60 → Enter 打开 ✦，演示回答引用 7.92、8.40 与 4.50，表格不被面板遮挡（规则 28）→ Esc 关闭、焦点回到 ✦；390 px 中文红、英文绿各跑用例 j。全程不写库（沿用走查的写入监视）。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s66-cost-of-capital.test.ts`，照 `ai-interpret-ma-s64-sales-mix.test.ts`）：真实路由 + 演示适配器，样例与用例 a、b、d 的请求得到完整回答且只含对应取值的说法；隐私与 400 断言在同文件。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `6d495c0` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -I -i -e "cost-of-capital" -e "costOfCapital" -e "资本成本" -e "\bWACC\b" -e "cost of capital" <rev> -- packages scripts docs` | 没有已有实现；新标识符未被占用（不加 `-I` 会误中两张 PNG；不加 `\b` 的 `wacc` 会误中 `belowAccepted`） | 0 |
| P2 | `git grep -n -I -w -e "CAPM" -e "股利增长模型" -e "dividend growth" -e "贝塔系数" -e "beta coefficient" <rev> -- packages docs/user` | 没有已有的 CAPM / DDM 计算或说法 | 0 |
| P3 | `git grep -n -e "samples).toHaveLength(50)" -e "样例共 50" -e "50 行样例" -e "目录 50 行" <rev> -- packages docs/user scripts` | 样例数 50 → 51，逐条分类 | 4（`demo-textbook.test.ts:160`、`teaching-samples.md:76`、`:78`、`ui-guide.md:187`） |
| P4 | `git grep -n -e "sales-mix" <rev> -- packages/core/src/textbook/catalogue.ts packages/core/src/textbook/catalogue-ma.ts packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | MA 末项锚点（基线：`catalogue.ts:86`、`catalogue-ma.ts:50`、`:146`、`demo-textbook.ts:93`、`routes.ts:72`、`lazy-pages.ts:143`、`navigation.ts:117`） | 7 |
| P5 | `git grep -n -e "MA-22" <rev> -- packages/infra/test` | MA 走查标题与 MA-22 所在用例（基线 `textbook-walkthrough-ma-gui.slow.test.ts:140`） | 开工时实测 |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateCostOfCapital(" -e "costOfCapitalClaims(" <head> -- packages/web/src` 的命令与输出：页面结果所有者调用一次计算函数，`packages/web/src` 中 `costOfCapitalClaims(` 为 0 处。

## 冲突域

- **专属**：新页面 `web/src/cost-of-capital/CostOfCapital.tsx` 与 `cost-of-capital-*`；`core/src/contracts/cost-of-capital*.ts`；`core/src/application/cost-of-capital.ts`；`ai-interpret-scopes/cost-of-capital.ts`；演示 `infra/src/demo-ai-cost-of-capital.ts`；样例 `ma23-cost-of-capital.ts`、`ma23-cost-of-capital-contrasts.ts`、`figures-ma23.ts`；D990 用例文件 `demo-answer-cases-cost-of-capital.ts`；走查支撑 `textbook-walkthrough-ma23.ts`；HTTP 测试文件。
- **教材共享面**（只本项改样例计数）：
  - 目录：`catalogue-ma.ts` 在 MA-22（`:146`）之后加 MA-23，导入在 `:17` 与 `:50` 之后；`textbook/index.ts` 在 MA-22 导出（`:303–314`）之后追加；路由联合类型在 `catalogue.ts:92`（当前末项 `/asset-group-impairment`）之后追加 `/management/cost-of-capital`，注释“FAMA-56 (D1195): MA-23 alone; appended after FA-28.”；
  - 教材契约路由枚举在 `demo-textbook.ts:99` 之后追加；
  - `routes.ts:75`、`lazy-pages.ts:150` 之后各加一行；导航“管理会计”组在多产品本量利（`navigation.ts:117`）之后加“加权平均资本成本”；`ui/labels.ts`（`:86`、`:204` 之后各加一键 `shell.costOfCapital`：“加权平均资本成本” / “Weighted average cost of capital”）；
  - 样例数 50 → 51（`demo-textbook.test.ts:160`；`docs/user/teaching-samples.md:76` 之后加一条，`:78` 行数与样例表末行之后各加一行；`docs/user/ui-guide.md:187` 之后加一行；`docs/user/management-accounting.md` 在 MA-22 节（`:201–209`）之后加 MA-23 节）。
- **共用（只追加）**：`ai-interpret.ts`、`registry.ts`、`request-scope.ts`、`contexts.ts`、`calculator-instructions.ts`、`demo-ai-interpret.ts`、`demo-answer-cases.ts`、AUDIT-13 搜索登记、`scripts/test-shard-weights.json`、`docs/user/ai.md`、contracts 子路径三处登记、`web/test/App.test.tsx` 与 `app-route-table-baseline.ts` 的导航与路由基线。
- **与 FG26-C**：FG26-C 在银行对账域（`bank-statement*`、`bank-match*`、`bank_adjustments`）并会在上述解读登记文件追加 `bankStatement` 一类条目；本项不改银行对账文件，也不用 422（字段错误都是 400）。两者都只追加，后合并者 rebase，不改对方的行，并按实测更新 `ai.md` 的范围总数。
- **不改**：`web/src/ai-interpret/` 共用代码；已有页面（含 MA-6 的折现率输入）；仓储、SQL、迁移；`infra/http/errors.ts`。越界停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 样例与用例 a–m、o–r 逐分（0.01 个百分点）相等，含用例 f、g、h、m、o、p、q、r 的舍入（m 锁定远离零，不是银行家舍入；q 锁定先舍入分项再算 WACC；o 锁定税盾单独舍入、不等于显示 WACC 之差；r 锁定税盾用精确权重而非显示权重；p 锁定 DDM 舍入前 > g 而显示可等于 g）；随机输入下：分项成本与 WACC 都只舍入一次、WACC 用已舍入的分项成本与精确权重；min(rd_after, Rs_x) ≤ WACC_x 的精确值 ≤ max(rd_after, Rs_x)；taxShield 的舍入前值 = 按税前债务成本的 WACC 与按税后 WACC 的**舍入前**精确差（不是两个显示值之差）；舍入前 Rs_DDM > g | 纯函数单测 + 性质测试 |
| 2 | 论断两行按已舍入的显示值判定；9 种组合各有显式见证断言（见“可达组合”），不依赖随机 | 纯函数单测 |
| 3 | 字段规则：用例 n 各一例；`below_risk_free` 只在 Rf、Rm 都单独合法时出现，改 Rf 会重判；有错误时结果区不显示旧结果；股权权重显示 = 100.00 − 债务权重显示（用例 f、k） | 契约单测 + 组件测试 |
| 4 | 服务端重算与隐私：出站满足上节，`input` 恰 10 键、`result` 恰 8 键、`claims` 恰 2 键；多键、少键、附带 `result` → 400、模型调用 0 次；页面接受的等价写法出站也被接受 | HTTP 测试 |
| 5 | D990：搜索框架登记，9 种组合 × 中英 × 教学开关都 ≤ 1200，对实际起点集合断言覆盖 9 种组合；样本先过域校验；PR 分列结构上界与合法实测最大长度 | 长度测试 + PR 正文 |
| 6 | 每个论断取值只在 `costOfCapitalClaims` 一处判定；每个取值的反例下，完整教学回答（中英）、Copilot 外发指令与页面文案三端只出现该取值的说法，不出现“不说”列与不允许的论断；样例三端说“按未舍入的债务权重计算，税盾效应为 0.60 个百分点”，用例 o 说 0.59、不出现 8.50 或“低 0.60”，用例 e 说“税盾效应为 0.00 个百分点”而不说“低 0.00”，用例 r 说 0.01、不出现“7.14% ×”算式，用例 a 不出现任何税盾数值；固定说明（市场价值权重、税后债务成本、D1 是下一期股利、DDM 适用条件、不判断哪种估计更合适、WACC 不能直接用作风险不同项目的折现率）三端相同 | 演示测试 + 适配器测试 + 组件测试 |
| 7 | 异步事件表 a–i 每行一个组件测试，第 i 行点击与 Esc 各一个；a′ 行同时锁定 `1.20`→`1.200` 与 `1.2`→`1.20`、`4000000`→`4000000.00`；Tab 顺序断言；页面隐私文字与面板披露一致 | 组件测试 |
| 8 | **端到端场景**：GUI 走查按上节从样例目录打开 MA-23、核对数字、✦ 演示回答引用关键数、Esc 回焦，全程不写库；HTTP 端到端按上节；全仓样例数 51；检索表 P3 分类附 PR | 慢测 + HTTP 测试 + 教材契约测试 |
| 9 | 中英双语、红绿主题（强调色同时有文字）、键盘（Enter 打开 ✦、Esc 关闭后焦点回到 ✦）；390 px 真实 Chrome 实测用例 j、j2：无横向溢出，数字不跨行 | 真实浏览器慢测 |
| 10 | bundle：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；其余 ±0；PR 附最终 head 的 Linux bundle 原始数据（规则 8），超出停下按规则 17 报 TL | bundle-measure + PR 正文 |
| 11 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 12 | 检索表 P1–P5 逐行回应；调用点清单；规则 32 的 HTTP 检索与本地运行摘要；本文用例的复算命令原样重跑（规则 34） | PR 正文 |
| 13 | 新增或拆分的测试文件设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s；PR 贴总耗时、各文件耗时与基线比值（规则 37） | PR 正文 |
| 14 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 走查样例与用例 a、d、n，读中英回答确认通顺、同义 | QA 回执 |
| 15 | DoD 逐条勾选；规则 14 不适用（固定 10 个字段、2 行结果），写明 | PR 正文 |

## 性能、可读性、R3

- 纯计算：10 个字段，同步重算；解读请求服务端 < 50 ms（不含 AI）。
- **预算组成（规则 9）**：首屏 = 导航一项 + 路由登记 ≈ 110 B + 余量 20 B（FAMA-53 先例）；新路由 = 计算 ≈ 1 KB、固定说明与教学文字（中英）≈ 5 KB、三组输入 ≈ 4 KB、结果表与汇总 ≈ 2 KB、过时提示与隐私文字 ≈ 1 KB，余量约 7 KB；公司页 = 目录一行 ≈ 64 B + 余量 64 B；面板 ≈ 390 B + 余量 60 B。
- **可读性**：具名函数各 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数（D940）。
- R3：需要。迁移：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction` 独立复算样例、用例 a–m、o–r 与 20,000 组随机输入（seed 56）的论断组合；脚本与原始输出贴在本任务书的 PR 正文。开发者的单测须独立实现，不复制该脚本。

## 不在范围

优先股；到期收益率与债券定价；债券收益率风险调整模型；发行费用；账面价值权重与目标资本结构；多阶段股利增长；β 的估计（回归）与杠杆调整（哈马达公式）；项目风险调整折现率；把结果写回 MA-6 的折现率；分录与过账。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1195 | FAMA-56 设计：新增 MA-23 加权平均资本成本计算器 `/management/cost-of-capital`（导航“管理会计”组多产品本量利之后，目录追加在 FA-28 之后）。<br>① 输入 Rf、β、Rm（Rm ≥ Rf，唯一跨字段错误 `below_risk_free`）、D1、P0、g、税前债务成本、税率、债务与股权市场价值，全部必填；<br>② CAPM 与股利增长模型两种股权成本、税后债务成本各舍入一次到 0.01 个百分点，WACC 用精确市场价值权重计算、只舍入一次，四舍五入远离零；另出税盾效应（同一股权估计下，税前债务成本 WACC 与税后债务成本 WACC 在末次舍入前的精确差，即精确 D / (D + E) × (rd − 已舍入 rd_after)，单独舍入；不一定等于显示值相减，也不是 CAPM 与 DDM 两个 WACC 之差）；舍入前 DDM 估计严格大于 g，显示值可等于 g；股权权重显示为 100.00 − 债务权重显示值；不显示两个 WACC 之差；<br>③ 论断两行（债务 `absent`/`cheaper`/`notCheaper`；股权估计 `capmHigher`/`ddmHigher`/`equal`）按显示值判定，在 contracts 子路径 `cost-of-capital-claims.ts` 唯一判定，三端只读 `result.claims`；9 种组合全部可达并各有显式见证；固定说明含市场价值权重、税后债务成本、D1 为下一期股利、DDM 适用条件、不判断哪种估计更合适、WACC 不能直接用作风险不同项目的折现率；<br>④ 新 ✦ 范围 `costOfCapital`，严格 schema 10 键、服务端重算、白名单出站 `result` 8 键、`claims` 2 键；在 AUDIT-13 搜索框架登记，适用规则 35–37；<br>⑤ 端到端：MA 走查从样例目录打开 MA-23 并用 ✦ 演示回答，HTTP 端到端覆盖样例与用例 a、b、d；<br>⑥ 预算：首屏 ≤ +130 B，新路由 ≤ 20,480 B，公司页 ≤ +128 B，面板 ≤ +450 B；不加迁移，不碰银行对账域，可与 FG26-C 并行；<br>⑦ 优先股、到期收益率、发行费用、账面价值权重、多阶段增长、β 估计与杠杆调整、项目风险调整、写回 MA-6 不在本项 | 设计（PO 提议，TL 授权决定号） | 本文；OpenStax Principles of Finance 17.3；D990；D1180；D1174（FAMA-53）；D1192（FAMA-55） |
