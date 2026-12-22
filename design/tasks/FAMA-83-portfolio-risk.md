# FAMA-83 投资组合的风险与报酬：两种证券组合的预期报酬率、标准差与风险分散（MA-38）

- 来源：[S80](S80.md) 有序 Backlog ②；设计决定 **D1322**（TL 分配编号；本书设计由 PO 决定，随本书 PR 评审）。样例号 MA-38；任务书号 FAMA-83。
- **排期**：一个开发位，与 S80 ①（[FAMA-82](FAMA-82-fair-value-measurement.md)，FA-40 公允价值计量，D1321）**并行**；两项可同时开发，后合并者 rebase 并按实际值改写计数（见“冲突域”）。
- 基线：main `87af2e4e`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（本项 ≤ 150 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-83-portfolio-risk.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-38” / “Load teaching sample MA-38”。
- **结构照 [FAMA-81](FAMA-81-short-term-financing.md)**（MA-37 短期筹资决策，`packages/web/src/short-term-financing/`，已合并 #1187）；**带符号字段照 [FAMA-73](FAMA-73-enterprise-valuation.md)**（MA-32 的 `enterpriseValuationFieldSigned`，`packages/core/src/contracts/enterprise-valuation-fields.ts:57`–`:59`，`inputMode` 见 `packages/web/src/enterprise-valuation/enterprise-valuation-inputs.tsx:47`；B25 #1159，D1303）。**凡本文没写的做法，一律照 FAMA-81 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason`（`:20`）与 `useSampleDeepLink`（`:35`）（D1298）。
- **登记顺序**：`shortTermFinancing` 是 `87af2e4e` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:427`–`:431`）。S80 ① 的 `fairValueMeasurement` 排在它之后，本项 `portfolioRisk` 排在 ① 之后：`shortTermFinancing` → `fairValueMeasurement` → `portfolioRisk`。① 未合并时本项直接追加在 `shortTermFinancing` 之后，① rebase 时插到两者之间。
- **与 FAMA-81 的主要不同**：
  - **6 个字段**：5 个百分比（`decimal`，不带符号），1 个**带符号**的相关系数（照 MA-32，`inputMode="text"`）。
  - **没有整组规则**：每组有效输入都计算；阻断只来自字段，没有 `outOfScope`。
  - **一个论断** `diversification`，三个取值 `noReduction` / `belowLowerAsset` / `belowWeightedAverage`，按**整数平方比较**判定，不开方、不用浮点；最大整数 10^18，**超过 2^53，必须用 bigint**。显示值相等时仍可能判为不同（用例 f、f′）。
  - 组合标准差要开方：显示值按**整数开方**取到 0.01%（见“计算”），不用 `Math.sqrt`。
  - 新建 MA 组“价值评估基础”，MA 组数 20 → 21。

## 来由

- **难点**：CPA《财务成本管理》“价值评估基础”章风险与报酬中的两种证券投资组合。学生常错在五处：
  1. 组合标准差写成两种证券标准差的加权平均：只有相关系数为 1 时才成立，否则组合标准差更低；
  2. 方差公式漏掉协方差项，或协方差项漏掉系数 2：正确是 w²σA² + (1 − w)²σB² + 2w(1 − w)ρσAσB；
  3. 协方差项把相关系数的符号丢掉：ρ 为负时这一项是减项，组合标准差可以低于两种证券中较低的标准差（用例 b、c）；
  4. 把组合的预期报酬率也当成受相关系数影响：预期报酬率只是按比例的加权平均，与相关系数无关（样例与 a、b、c 的组合预期报酬率都是 14.00%）；
  5. 把“显示相等”读成“完全相等”：用例 f 中组合标准差与加权平均标准差都显示 19.92%，精确值组合标准差更低，仍判为分散了一部分风险。
- **现状缺口**（`87af2e4e` 上实跑）：
  - P1：`git grep -n -I -e "portfolio-risk" -e "portfolioRisk" -e "PortfolioRisk" -e '"ptf\.' 87af2e4e -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-38" -e "ma38" -e "FAMA-83" 87af2e4e -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - P1′：`git grep -n -I -e "投资组合" -e "相关系数" 87af2e4e -- packages docs/user` 为 0 行；`git grep -n -I -i -e "标准差" -e "standard deviation" 87af2e4e -- packages docs/user` 也为 0 行。产品中还没有任何投资组合或风险度量的页面与文案。
  - P2：✦ 范围 100 个（`git --no-pager grep -c "kind: z.literal(" 87af2e4e -- packages/core/src/contracts/ai-interpret.ts`）、导航 96 个入口（`git --no-pager grep -c "{ to: " 87af2e4e -- packages/web/src/app/navigation.ts`）、样例 76 个（`packages/infra/test/http/demo-textbook.test.ts:193`）。
- **与已有页面的区别**：
  - MA-23 加权平均资本成本（`/management/cost-of-capital`，`docs/user/management-accounting.md:348`、`:352`）用给定的 β 与市场报酬率求股权资本成本；本页不用 β、不涉及资本资产定价模型，只用两种证券各自的预期报酬率、标准差与相关系数算组合。两页不共用页面代码，本项不改 MA-23。
  - MA-30 债券价值评估、MA-31 股票价值评估（`docs/user/management-accounting.md:274` 起）按折现率求单个证券的价值；本页不求价值，只算组合的报酬与风险。MA-35 期权价值评估同理，不改。

## 设计

### 口径（页面固定说明）

- 本页计算**两种证券**组成的投资组合的预期报酬率与标准差，并与两种证券标准差的加权平均、两种证券中较低的标准差比较，说明组合分散了多少风险。
- **教学简化**（固定说明逐条写出）：
  1. 只有证券 A、B 两种风险证券；投资于 B 的比例 = 1 − 投资于 A 的比例；
  2. 不允许卖空，也不借款：投资比例在 0% 到 100% 之间；
  3. 预期报酬率、标准差与相关系数都是**给定值**，本页不从历史数据估计；
  4. 各值按精确数计算后**各自**舍入到 2 位；比较按精确值进行（比较的是平方，精确到整数），所以两个结果显示相同时也可能判为不同；
  5. 不涉及资本资产定价模型与 β 系数，不画有效边界与资本市场线。
- 只计算，不读账，不生成凭证。

### 输入（6 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 | 类型 |
| --- | --- | --- | --- | --- | --- |
| RA | `returnA` | 证券 A 预期报酬率（%） | Expected return of A (%) | 0.00–100.00 | `decimal`，至多 2 位小数 |
| sA | `stdDevA` | 证券 A 标准差（%） | Standard deviation of A (%) | 0.00–100.00 | `decimal`，至多 2 位小数 |
| RB | `returnB` | 证券 B 预期报酬率（%） | Expected return of B (%) | 0.00–100.00 | `decimal`，至多 2 位小数 |
| sB | `stdDevB` | 证券 B 标准差（%） | Standard deviation of B (%) | 0.00–100.00 | `decimal`，至多 2 位小数 |
| w | `weightA` | 投资于 A 的比例（%） | Share invested in A (%) | 0.00–100.00 | `decimal`，至多 2 位小数 |
| ρ | `correlation` | 相关系数 | Correlation coefficient | −1.00–1.00 | **带符号**小数，至多 2 位小数 |

- 先 trim 再查长度（20 字符规则）。5 个百分比字段照 MA-37 的 `DECIMAL = /^\d+(?:\.\d{1,2})?$/u`（`packages/core/src/contracts/short-term-financing-fields.ts:40`–`:41`）：不带符号，`-0` 为 `invalid`。
- **带符号字段**：ρ 照 MA-32 的 `NUMBER = /^-?\d+(?:\.\d{1,2})?$/u`（`packages/core/src/contracts/enterprise-valuation-fields.ts:41`–`:42`，注释“"-0" reads as zero”）：可带一个 `-`，**`-0` 读作 0，合法**；`+0.5`、`--1`、`0.5%` 为 `invalid`；`1.01` 为 `out_of_range`。是否带符号由范围下界判定，写法照 `enterpriseValuationFieldSigned`（`enterprise-valuation-fields.ts:57`–`:59`，`ranges[field][0] < 0n`）：新函数 `portfolioRiskFieldSigned`。ρ 用 `inputMode="text"`（让手机键盘有负号，D1280 ①、B25），其余 5 个 `inputMode="decimal"`，写法照 `enterprise-valuation-inputs.tsx:47`。
- **整组规则**：无。6 个字段都有效即计算；任一字段有问题时只报字段问题。

### 计算

百分比字段以万分之一（同 FA-38 的 `hundredths`，10.00% = 1000）、ρ 以百分之一（0.20 = 20）表示的整数输入；精确计算，**舍入一律半分远离零**（本页显示值都不小于 0，即四舍五入），每个显示值只舍入一次。记 W = w，WB = 10^4 − W，a = W × sA，b = WB × sB。

| 符号 | 项目 | 公式（精确） | 显示（百分数 2 位） |
| --- | --- | --- | --- |
| wB | 投资于 B 的比例 | 1 − w | WB 个万分之一（无需舍入） |
| Rp | 组合预期报酬率 | w × RA + (1 − w) × RB | round((W × RA + WB × RB) ÷ 10^4) 个万分之一 |
| σp | 组合标准差 | √(w²σA² + (1 − w)²σB² + 2w(1 − w)ρσAσB) | 见下“整数开方” |
| σ̄ | 加权平均标准差 | w × σA + (1 − w) × σB | round((a + b) ÷ 10^4) 个万分之一 |

- **方差的整数形式**：M = 100a² + 100b² + 2ρab，即组合方差（以“万分之一”的平方计）乘 10^10。M 一定 ≥ 0：M ≥ 100(a − b)²（因 ρ ≥ −100）。
- **整数开方**（σp 的显示值 n 个万分之一）：n = (isqrt(⌊4M ÷ 10^10⌋) + 1) ÷ 2（整除），满足 (2n − 1)² × 10^10 ≤ 4M < (2n + 1)² × 10^10（n = 0 时只需右半），即 n 是精确 σp 四舍五入到 0.01% 的结果。实现用 bigint 的整数平方根（牛顿法或二分，在契约层写一次），**不得**用 `Math.sqrt` 或浮点。
- **σp ≤ σ̄ 恒成立**：100(a + b)² − M = 2ab(100 − ρ) ≥ 0。相等当且仅当 ρ = 1.00 或 ab = 0（w = 0、w = 100、σA = 0 或 σB = 0）。复算脚本对每一组都断言这两条。
- **论断 `diversification`**（整数平方比较，不用显示值、不开方）：记 σL = min(σA, σB)（两种证券中较低的标准差，输入值，精确），
  1. `noReduction`：M = 100(a + b)²（σp = σ̄）；
  2. `belowLowerAsset`：否则，若 M < σL² × 10^10（σp < σL）；
  3. `belowWeightedAverage`：否则（σL ≤ σp < σ̄）。
  - 判定顺序固定为 1 → 2 → 3。w = 0 或 100 时 ab = 0，总是先判为 `noReduction`；只投一种证券时不谈“低于较低的一种”。
- M、σ̄²、σL² × 10^10 最大都是 10^18（复算输出“整数比较最大值”），**超过 2^53**；比较与开方**必须用 bigint**。

### 样例 MA-38

证券 A 预期报酬率 10%、标准差 12%；证券 B 预期报酬率 18%、标准差 20%；两者相关系数 0.20；各投资一半。输入：RA 10%；sA 12%；RB 18%；sB 20%；w 50%；ρ 0.20。

| 项目 | 值 |
| --- | --- |
| 投资于 B 的比例（%） | 50.00 |
| **组合预期报酬率（%）** | **14.00** |
| **组合标准差（%）** | **12.65**（方差 160（%²），√160） |
| 加权平均标准差（%） | 16.00 |

论断：`diversification = belowWeightedAverage`（12.65% 低于 16.00%，不低于较低的 12.00%）。

### 对照用例

除注明外同样例。数字全部来自复算输出。

| # | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | ρ 1.00 | Rp 14.00%；σp 16.00%；σ̄ 16.00% | `noReduction` |
| b | ρ −1.00 | Rp 14.00%；σp **4.00%**；σ̄ 16.00% | `belowLowerAsset` |
| c | ρ 0 | Rp 14.00%；σp 11.66%（√136）；σ̄ 16.00% | `belowLowerAsset` |
| d | w 100（只投 A） | wB 0.00%；Rp 10.00%；σp 12.00%；σ̄ 12.00% | `noReduction` |
| e | w 0（只投 B） | wB 100.00%；Rp 18.00%；σp 20.00%；σ̄ 20.00% | `noReduction` |
| g | sA 0（A 无风险） | Rp 14.00%；σp 10.00%；σ̄ 10.00% | `noReduction` |
| f | w 1，ρ 0.99 | wB 99.00%；Rp 17.92%；σp **19.92%**；σ̄ **19.92%** | `belowWeightedAverage`（显示相等；精确 σp² × 10^10 = 39,675,888,000,000,000 < σ̄² × 10^10 = 39,680,640,000,000,000） |
| f′ | w 56，ρ 0.18 | wB 44.00%；Rp 13.52%；σp **12.00%**；σ̄ 15.52% | `belowLowerAsset`（σp 显示等于 σA 12.00%；精确 σp² × 10^10 = 14,388,736,000,000,000 < 12.00%² × 10^10 = 14,400,000,000,000,000） |
| w1 | RA、sA、RB、sB 都是 100，w 50，ρ 1.00 | wB 50.00%；Rp **100.00%**；σp **100.00%**；σ̄ 100.00% | `noReduction` |
| w2 | 同 w1，ρ −1.00 | Rp 100.00%；σp **0.00%**；σ̄ 100.00% | `belowLowerAsset` |
| n1 | ρ = `1.01` | `correlation` 超出范围 | — |
| n2 | ρ = `+0.5` | `correlation` 格式错误（只接受 `-`，照 MA-32） | — |
| n2′ | RA = `-0` | `returnA` 格式错误（不带符号字段） | — |
| n3 | w = `50%` | `weightA` 格式错误（✦ 点名“投资于 A 的比例（%）”） | — |
| n4 | sB 清空 | `stdDevB` 的 `required`（✦ 点名“证券 B 标准差（%）”） | — |

- **3 个取值见证**：样例（`belowWeightedAverage`）、a（`noReduction`）、b（`belowLowerAsset`）。
- **边界**：f、f′（显示相等、精确不等）、d、e（只投一种证券）、g（一种证券无风险）、w2（σp 降到 0）、ρ = `-0`（合法，等同 c）各有固定用例。

### 宽度

- 4 个结果值合法最宽都是 **6 字符**（`100.00`，w1）；方法句中的 ρ 最宽 5 字符（`-1.00`）。复算随机段 20,000 组（种子 83）：方差为负、σp 显示大于 σ̄ 显示或任何结果宽于 6 字符 0 行。
- 值列不带 `%`，单位写在行标签里。最长行标签 “Weighted average standard deviation (%)”，最长字段标签 “Standard deviation of A (%)”；规则 28 布局与窄屏量测按 w1 验证。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/portfolio-risk-claims.ts`） |
| --- | --- | --- |
| `diversification` | `noReduction` / `belowLowerAsset` / `belowWeightedAverage` | 见“计算”节，整数平方比较，顺序固定 |

随机段计数：`noReduction` 5,386；`belowLowerAsset` 3,818；`belowWeightedAverage` 10,796；无整组规则。

### 三端措辞

- **说**：本页实际填入的 6 个值；组合预期报酬率、组合标准差与加权平均标准差的计算式（方法句）；`diversification` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：资本资产定价模型（CAPM）与 β（贝塔）系数；有效边界、有效集、资本市场线；“最优组合”“更好”；具体买入或卖出哪种证券、投多少；资本成本（MA-23）。复算脚本对 3 个取值 × 中英全文（教学开）检查清单词 0 处：`CAPM`、`β`、`贝塔`、`有效边界`、`有效集`、`资本市场线`、`最优组合`、`更好`、`买入`、`卖出`、`资本成本`、`beta`、`efficient frontier`、`capital market line`、`optimal portfolio`、`better`、`buy`、`sell`、`cost of capital`。

### Claim 渲染清单

句子在 `core/src/contracts/portfolio-risk-claim-text.ts`（照 `core/src/contracts/short-term-financing-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama83.py` 的 `CHOICE`），实现须逐字一致；{sL} 为两种证券中较低的标准差：

| 取值 | 中文 | 英文 |
| --- | --- | --- |
| noReduction | 组合标准差 {sp}% 等于加权平均标准差 {sbar}%，按本页口径这一组合没有分散风险。 | The {sp}% portfolio standard deviation equals the {sbar}% weighted average, so on this page's basis the portfolio spreads no risk. |
| belowLowerAsset | 组合标准差 {sp}% 低于两种证券中较低的标准差 {sL}%，按本页口径组合的波动比单独持有任一种证券都小。 | The {sp}% portfolio standard deviation is below {sL}%, the lower of the two securities', so on this page's basis it varies less than either security alone. |
| belowWeightedAverage | 组合标准差 {sp}% 低于加权平均标准差 {sbar}%，但不低于两种证券中较低的标准差 {sL}%，按本页口径组合分散了一部分风险。 | The {sp}% portfolio standard deviation is below the {sbar}% weighted average but not below {sL}%, the lower of the two, so on this page's basis it spreads part of the risk. |

- **方法句**（页面在结果表下、论断句之前显示；回答中在事实句之后）：中文“组合预期报酬率 = {w}% × {RA}% + {wB}% × {RB}% = {Rp}%；组合标准差 = √（{w}%² × {sA}%² + {wB}%² × {sB}%² + 2 × {w}% × {wB}% × {rho} × {sA}% × {sB}%）= {sp}%；加权平均标准差 = {w}% × {sA}% + {wB}% × {sB}% = {sbar}%。”；英文“Portfolio return = {w}% × {RA}% + {wB}% × {RB}% = {Rp}%; portfolio standard deviation = √({w}%² × {sA}%² + {wB}%² × {sB}%² + 2 × {w}% × {wB}% × {rho} × {sA}% × {sB}%) = {sp}%; weighted average standard deviation = {w}% × {sA}% + {wB}% × {sB}% = {sbar}%.”
- {rho} 按输入规范到 2 位小数，负数前加 `-`（ASCII 连字符，与输入一致，如 `-1.00`）；百分数规范到 2 位小数。
- `noReduction` 只在精确相等时出现；显示相等而精确不等时（f、f′）用另两个取值的句子，读者凭口径第 4 条理解。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 组合的预期报酬率是两种证券预期报酬率按投资比例的加权平均。 | The portfolio's expected return is the average of the two, weighted by the shares invested. |
| 2 | 两种证券都有风险、各投一部分时，组合标准差只在相关系数为 1 时等于两种证券标准差的加权平均，相关系数小于 1 时低于加权平均。 | When both securities are risky and both are held, its standard deviation equals the weighted average of the two only when the correlation is 1, and is lower when the correlation is below 1. |
| 3 | 相关系数越小，组合标准差越低；相关系数为 −1 时组合标准差可以降到 0。 | The lower the correlation, the lower the portfolio standard deviation; at −1 it can fall to 0. |

### 结果 JSON 与 ✦ `portfolioRisk`

- **新范围** `portfolioRisk`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `shortTermFinancing`（`:427`–`:431`，注释 `// FAMA-81 (D1319): …` 照写为 `// FAMA-83 (D1322): MA-38's six portfolio inputs; the server swaps in its schema.`）之后；① 已合并时在 `fairValueMeasurement` 之后。本项合并后 `kind: z.literal(` 比合并时 base 多 1（只有本项时 **101**，①② 都合并后 **102**）。回答上限 1200 字符。
- **线上 `input`**：`core/src/contracts/portfolio-risk-schema.ts`，恰好 6 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次。没有整组规则，所以没有 200 与 `invalid` 的情形。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 5 键：`weightB`（wB）、`portfolioReturn`（Rp）、`portfolioStdDev`（σp）、`weightedStdDev`（σ̄），都为百分数 2 位小数字符串（不带 `%`）；`claims`（恰好 1 键 `diversification`）。6 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-portfolio-risk.ts`，照 `demo-ai-short-term-financing.ts`）：开头句与 MA-37 逐字相同（`packages/infra/src/demo-ai-short-term-financing.ts:15`–`:16`：“演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。” / “Demo interpretation: a template with these numbers filled in, not a real analysis.”）；正文 = 事实句 + 方法句 + `diversification` Claim；教学开关开时追加 `"\n\n" + 原理段`。中文句间不加空格，英文句间一个空格。
  - 事实句：中文“证券 A 预期报酬率 {RA}%、标准差 {sA}%，证券 B 预期报酬率 {RB}%、标准差 {sB}%，投资于 A 的比例 {w}%，相关系数 {rho}。”；英文“A: expected return {RA}%, standard deviation {sA}%; B: expected return {RB}%, standard deviation {sB}%; share in A {w}%, correlation {rho}.”
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”（照 `demo-ai-short-term-financing.ts:30`–`:31`）。
  - 样例（教学开 · 中文 **545** 字符；英文 + 原理 **1,106** 字符）；a（522 / 1,063）；b（533 / 1,090）。全文见复算输出末尾。
- **D990**：
  - 登记照 MA-37（同一批文件，按“登记顺序”追加）；新文件 `demo-answer-cases-portfolio-risk.ts`（照 `demo-answer-cases-short-term-financing.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–g、f′、w1、w2；断言覆盖 3 个取值。
  - **结构上界**：3 个取值 × 中英 × 教学开关，每个占位取最宽：RA、sA、RB、sB、w、wB、Rp、σp、σ̄、σL 都是 `100.00`，ρ `-1.00`：中文 425 / 中文 + 原理 574 / 英文 704 / **英文 + 原理 1,135**；四格的最宽取值都是 `belowWeightedAverage`；上限 1200，**余量 65**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量只有 65：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**：与 FAMA-81 同一批文件，按“登记顺序”追加：`core/src/contracts/ai-interpret-request.ts`（导入 `:78`、说明 `:223`、范围 `:374` 之后）、`core/src/application/ai-interpret-scopes/registry.ts`（`:129`、`:347`）、`request-scope.ts`（`:146`）、`calculator-instructions.ts`（`:61`、`:133`）、`infra/src/demo-ai-interpret.ts`（`:90`、`:226`）、`infra/test/support/demo-answer-cases.ts`（`:68`、`:150`）、`demo-answer-search-scopes.ts`（`:154`、`:346`、`:602`–`:607`、`:662`）、`web/src/ai-interpret/interpret-labels-calculators.ts`（`:66`、`:142`、`:217`）。`docs/user/ai.md` 在 MA-37 行（`:114`）之后加一行（写明 6 个 `input` 键；ρ 可带负号；无整组规则）。contracts 子路径三处同 FAMA-81，新子路径为 `portfolio-risk`、`portfolio-risk-claims`、`portfolio-risk-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/portfolio-risk/PortfolioRisk.tsx`（文件拆分照 `web/src/short-term-financing/`）。结果区标题用 `ptf.results`“计算结果” / “Results”，`id="ptf-results"`（D1313 ②：`ptf` 为单个词，`packages/web/test/results-heading.test.ts` 的守护测试会检查其键与文字；照 `packages/web/src/short-term-financing/ShortTermFinancing.tsx:101`–`:103`）。结果区：
  1. 一张两列表“组合的报酬与标准差” / “Portfolio return and standard deviation”（项目 / 值），4 行：投资于 B 的比例（%） / Share invested in B (%)（wB）；组合预期报酬率（%） / Expected portfolio return (%)（Rp）；组合标准差（%） / Portfolio standard deviation (%)（σp）；加权平均标准差（%） / Weighted average standard deviation (%)（σ̄）。
  2. 表下方法句，再是 `diversification` 论断句，再是固定说明（口径 5 条）。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读投资组合的风险与报酬” / “Interpret portfolio risk and return”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序照 MA-37（`ShortTermFinancing.tsx:63`–`:72`），去掉整组规则一步：

  ```text
  ptf.pending（解读中） → 有结果则无原因 → firstFieldReason(state, t, "ptf")（ptf.fixField / ptf.missingField）
  ```

  `ptf.pending`、`ptf.fixField`、`ptf.missingField`、`ptf.stale`、`ptf.issue.required`、`ptf.issue.invalid`、`ptf.issue.range` 的中英文逐字照 MA-37 的 `stf.*` 同名键（`packages/web/src/short-term-financing/short-term-financing-labels.ts:31`、`:33`–`:37`、`:39`，`-labels-en.ts:26`、`:28`–`:32`、`:34`）。不设 `ptf.outOfScope`、`ptf.issue.whole`。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/portfolio-risk-loading.test.tsx`（照 `short-term-financing-loading.test.tsx`）。
- **让回答过时的入口**：6 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-38`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 6 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：ρ 由 `0.20` 改为 `0.2` 或 `00.20` → 不过时；ρ 由 `0` 改为 `-0` → 不过时（都是 0）；改为 `0.201` → 过时（`invalid`）。w 由 `50` 改为 `50.0` → 不过时；改为 `50%` → 过时（`invalid`）。
  - **合法修改**：ρ 改为 1.00（a）→ `diversification` 变为 `noReduction`；改为 −1.00（b）→ `belowLowerAsset`。
  - **第 i 行**：有回答且面板打开时清空 sB：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“证券 B 标准差（%）”。
- **Tab 顺序**：RA、sA、RB、sB、w、ρ、“载入教学样例 MA-38”、✦，由组件测试断言。
- **输入方式**：RA、sA、RB、sB、w 为 `inputMode="decimal"`，ρ 为 `inputMode="text"`，由组件测试逐字段断言。
- **规则 28 布局**：照 MA-37；值列按 w1 验证。
- **红绿主题**：结果没有负数；ρ 的负号只出现在输入与方法句中，不着色；三种论断不用颜色区分，只用文字；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **导航**：`packages/web/src/app/navigation.ts` “预算与规划”子组（`:142`）在 `"/management/sustainable-growth"`（`:156`）之后、`"/management/bond-valuation"`（`:157`）之前加 `{ to: "/management/portfolio-risk" }`：教材中“价值评估基础”章在债券、股票价值评估之前。侧栏名 `shell.portfolioRisk`：“投资组合的风险与报酬” / “Portfolio risk and return”（`packages/web/src/ui/labels.ts` 中文 `:119`、英文 `:279` 的 `shell.sustainableGrowth` 之后，`shell.bondValuation`（`:125`、`:285`）之前）。S80 ① 的导航在“金融工具与长期投资”子组，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/sustainable-growth"`（`:157`）之后、`"/management/bond-valuation"`（`:158`–`:159`）之前加 `"/management/portfolio-risk"`，路径（“两条反向波动叠成平线”：上方两条相位相反的波浪，下方一条平线 = 相关系数为负时波动互相抵消，组合更平稳）：

  ```text
  M3 9c3-4 6-4 9 0s6 4 9 0M3 9c3 4 6 4 9 0s6-4 9 0M3 19h18
  ```

  56 字符。已核对 `icons.tsx` 现有图标注释（`87af2e4e`），没有两条交叉波浪类；债券里的波浪（`:80`）、行情走势（`:81`）、两圆相交（`:86`）、脉冲线（`:120`）、下行折线（`:55`）、稳步上升的折线（`:157`）都已占用且形状不同。`design/tasks/UI-23-evidence/nav-icons.json` 在 sustainable-growth 项（`:360`–`:363`）之后、bond-valuation 项（`:364`）之前同步加该键（`meaning`：“两条相位相反的波浪叠成一条平线 = 投资组合分散风险”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:162`）之后追加一行并注明“FAMA-83 追加”，计数行（`:164`）同步改写。S80 ① 的图标加在 `"/fair-value-investment"`（`:81`）之后，与本项不在同一处。若实现者或 QA 认为它与已有图标不易区分，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-81“D1253 自查”的冷路径与已加载路径；清空的字段改为 sB。
- **窄屏**：390 px，中、英各一次，用 w1（结果 6 字符）、w2（ρ `-1.00`）与 n3（w = `50%`）。量测项照 FAMA-81：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Weighted average standard deviation (%)”，最长字段标签 “Standard deviation of A (%)”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“投资于 A 的比例（%）”。”在 ✦ `title` 与页面说明中一致；方法句（w2 英文最长）不横向溢出。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma38-gui.slow.test.ts`（照 `textbook-sample-ma37-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节新组“价值评估基础”的 MA-38 行“打开”；落在 `#/management/portfolio-risk`，6 个字段已填好，地址里已没有 `sample`。
  2. 结果表 4 行与样例逐值相符；方法句与 `belowWeightedAverage` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **14.00、12.65、16.00**，含方法句与 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：ρ 改为 `-1`（b）：σp 4.00%，`diversification` 变为 `belowLowerAsset` 的本语言句子；再开 ✦，回答引用 **4.00**。再改 ρ 为 `1`（a）：σp 16.00%，`noReduction`。
  5. **可见的阻断**：再载入样例后清空 sB：✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“还缺“证券 B 标准差（%）”……”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **点名格式错误**：sB 补回后 w 改为 `50%`：原因变为“先修正“投资于 A 的比例（%）”。”；ρ 改为 `1.01`（w 补回后）：原因点名“相关系数”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts`）与 `expectNoOverflow`。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma38.ts`（照 `textbook-walkthrough-ma37.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa37` 导出（`:69`）之后导出 `walkMa38`；按 D1134 新建用例 `walkthrough-ma-9`，标题 “MA-38”，放在 `walkthrough-ma-8`（`:235` 起）之后；文件头 FAMA-81 说明（`:21`）之后加一行 FAMA-83 说明。步骤（只用键盘）：打开 MA-38 → 核对 4 个结果 → ✦ 回答 → ρ −1（b）→ 再载入样例并改 w 56、ρ 0.18（f′）→ 再载入样例并清空 sB。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红、n3 中英各一次。百分数比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s80-portfolio-risk.test.ts`，照 `ai-interpret-ma-s79-short-term-financing.test.ts`）：样例、a–g、f′ 得到完整回答且只含对应取值的说法；ρ = `-0` 得到与 c 相同的回答；n1–n4、n2′ → 400，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma38-portfolio-risk.test.ts`，照 `ma37-short-term-financing.test.ts`：样例、a、b、f、f′ 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `87af2e4e` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ 的两条命令 | 没有已有投资组合文案 | 0 / 0 |
| P3 | `git grep -n -I -e "toHaveLength(76)" -e "样例共 76" -e "76 行" -e "目录 76" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | 4（`docs/user/teaching-samples.md:104`、`:117`，`docs/user/ui-guide.md:237`，`demo-textbook.test.ts:193`）；PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "sustainable-growth" -e "bond-valuation" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-37" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -i -e "投资组合" -e "相关系数" -e "标准差" -e "standard deviation" <rev> -- packages docs/user` | 本项加入后逐条分类，确认只出现在本页相关文件与用户文档 | 0；PR 在 head 上重跑并分类 |

- **计数**（在实际 base 上重跑；只有本项时 +1，①② 都合并后以实际值为准）：

  | 计数 | `87af2e4e` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 76（MA 37） | 77（MA 38） | **78** | `demo-textbook.test.ts:193` |
  | MA 分组数 | 20 | **21** | 21 | `demo-textbook.test.ts:271` `["MA", 37, 20]` → `["MA", 38, 21]` |
  | ✦ 范围 | 100 | 101 | **102** | P2 命令 |
  | 导航 | 96 | 97 | **98** | P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-38"` 加在 `"MA-37"`（`:241`）之后、`"FA-37"`（`:242`）之前；① 的 `"FA-40"` 排在 MA-37 与 MA-38 之间。契约顺序串（`demo-textbook.test.ts:75`）末尾为 “… MA-37 FA-40 MA-38 FA-37”（① 未合并时为 “… MA-37 MA-38 FA-37”）。
  - `references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["价值评估基础"] }`（写法照 `packages/core/src/textbook/ma37-short-term-financing.ts:64`），是 MA 节**新组“价值评估基础”**的唯一一行。`textbookSampleSections`（`packages/core/src/contracts/demo-textbook.ts:236`–`:255`）按目录顺序取各组首次出现的位置，MA-38 是该组第一个样例，预期新组追加在 MA 节已有组之后：分组表在 MA 末行“期权价值评估”（`demo-textbook.test.ts:259`）之后加 `["MA", "价值评估基础", ["MA-38"]]`；分节计数 `:271` 改为 `["MA", 38, 21]`。组名与位置**以 `textbookSampleGroups`（`demo-textbook.ts:258`）实际输出为准，不符时停下报 PO**。
  - 路由表在 MA-37 行（`demo-textbook.test.ts:176`–`:177`）之后加 `["MA-38", "/management/portfolio-risk"]`；来源表在 MA-37 行（`:495`）之后加 `["MA-38", "/management/portfolio-risk", "/management/portfolio", "FAMA-83"]`（第三列照相邻行写法，以实际 base 为准）；① 的 FA-40 行按目录顺序排在两者之间。
  - 路由联合 `catalogue.ts` 在 `"/management/sustainable-growth"`（`:110`）之后、`"/management/bond-valuation"`（注释 `:111`、`:112`）之前；`contracts/demo-textbook.ts` 在 sustainable-growth（`:118`–`:119`）之后、bond（`:120`–`:121`）之前（注释 `// FAMA-83 (D1322): MA-38's page, the first of its own group; before bond valuation.`）；`catalogue-ma.ts`：导入在 ma37（`:32`、`:80`）之后，条目在 MA-37 条目（`:261`–`:266`）之后；`textbook/index.ts`：在 MA-37 块（`:531`–`:544`）之后。
  - `routes.ts`（`:87` sustainable-growth 之后、`:88` bond 之前）、`lazy-pages.ts`（`:186`–`:188` 之后）、`packages/web/test/App.test.tsx`（导航序列 `:550` sustainableGrowth 之后、`:551` bondValuation 之前）、`packages/web/test/app-route-table-baseline.ts`（路由行追加在 `:396`–`:403` 之后，注释 `// FAMA-83 (D1322): appended after sustainable-growth.`；导航行在 sustainable-growth 行 `:914`–`:920` 之后）；以实际 base 为准。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculatePortfolioRisk(" -e "portfolioRiskClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`portfolioRiskClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “投资组合的风险与报酬”页（可持续增长率之后、债券价值评估之前），结果区标题“计算结果”旁一个 ✦“解读投资组合的风险与报酬”。6 个字段都有效时可按；按下后面板先念页面上实际填的 6 个值，再给方法句（样例“组合预期报酬率 = 50.00% × 10.00% + 50.00% × 18.00% = 14.00%；组合标准差 = √（50.00%² × 12.00%² + 50.00%² × 20.00%² + 2 × 50.00% × 50.00% × 0.20 × 12.00% × 20.00%）= 12.65%；加权平均标准差 = 50.00% × 12.00% + 50.00% × 20.00% = 16.00%。”）与论断（“组合标准差 12.65% 低于加权平均标准差 16.00%，但不低于两种证券中较低的标准差 12.00%，按本页口径组合分散了一部分风险。”）；教学开关开时追加 3 句原理。公司页样例目录的 MA-38 行可直达本页（`?sample=MA-38`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时点名**第一个出问题的字段**（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `portfolio-risk-claim-text.ts` 的同一组句子（规则 31），判定只在 `portfolio-risk-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断只来自字段。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、字段组标题、6 个字段标签、结果表列头与行标签、方法句、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1、w2 英文上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、结果表首行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 b 与 f′ 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/portfolio-risk` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,135 ≤ 1200（余量 65）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 6 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **方法句可读**：组合标准差写成根号内三项相加并填入实际数字（含 ρ 的符号），让读者看到协方差项与相关系数的作用；样例 E2E 步骤 2 断言原文。
7. **文案出处**（回顾行动项）：PR 正文列出本页每个中英标签所在的 `labels.ts` / `-labels-en.ts` 的 `path:line`（`ptf.*` 与 `shell.portfolioRisk`），评审逐条对照本书“输入”“入口、状态与键盘”两节；写死的计数（样例数、目录行数）按 P3 逐条回应，不留旧值。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma38.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化复用已有 bigint 舍入与 `fixed`，百分之一解析导入 `hundredths`，不另写；带符号字段的判定照 `enterpriseValuationFieldSigned` 写法；整数平方根只在契约层写一次；✦ 原因与深链只用 `management/calculator-page.ts` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" <head> -- packages/web/src/portfolio-risk` 为 0 行 |
| 命名 | 标识符前缀 `portfolioRisk`（类型 `PortfolioRisk*`），文件与目录 `portfolio-risk*`；页面文案键前缀 `ptf.`，导航键 `shell.portfolioRisk`；字段键用上表英文业务名，不用 `RA`、`sA`、`w`、`ρ` 缩写 | 组件测试断言 `ptf.*` 中英键集合相同 |
| 常量 | 常量只定义一次，calc 与 claims 共用时从一处导出（如 100.00% 的万分之一数、相关系数的分母，S79 回顾行动项、S80 ③） | 评审在 `core/src/contracts/portfolio-risk*.ts` 中检索同名 `const`，不得在两个文件中都有定义 |
| 精确比较 | 论断只用 bigint 整数平方比较，开方只用整数平方根；不比较显示值、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.sqrt|\*\* 0\.5" <head> -- packages/core/src/contracts/portfolio-risk*` 为 0 行；f、f′ 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/portfolio-risk/`；契约 `core/src/contracts/portfolio-risk*.ts`（照 short-term-financing：主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/portfolio-risk.ts` 与 `ai-interpret-scopes/portfolio-risk.ts`；演示 `infra/src/demo-ai-portfolio-risk.ts`；标签 `web/src/ai-interpret/interpret-labels-portfolio-risk.ts`；样例 `core/src/textbook/ma38-portfolio-risk.ts`、`ma38-portfolio-risk-contrasts.ts`、`portfolio-risk-types.ts`、`figures-ma38.ts`；D990 用例文件 `infra/test/support/demo-answer-cases-portfolio-risk.ts`、E2E `textbook-sample-ma38-gui.slow.test.ts`、走查支持文件 `textbook-walkthrough-ma38.ts`、HTTP `ai-interpret-ma-s80-portfolio-risk.test.ts`、场景 `ma38-portfolio-risk.test.ts` 与页面测试 `packages/web/test/portfolio-risk*.test.tsx`。
- **教材共享面、共用文件**（都只追加，与 FAMA-81 同一批）：见“目录位置与分组”“登记”与“导航”“菜单图标”各条；contracts 子路径三处、`demo-answer-*` 两个支持文件、`textbook-walkthrough-samples.ts` 与 MA 走查慢测、`scripts/test-shard-weights.json` 末尾（D821：新键追加在末尾，不改已有键）。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-81 行（`:104`）之后加“FAMA-83 / MA-38 起样例共 N 个”，在 `:117` 之后加“MA-38 起公司页有 N 行样例目录”一行（N 为合并时实际值），表格在 MA-37 行（`:199`）之后加 MA-38 行；`docs/user/ui-guide.md` 在 FAMA-81 行（`:237`）之后加一行；`docs/user/management-accounting.md` 在 `## 可持续增长率`（`:263`）节之后、`## 债券价值评估`（`:274`）之前加 `## 投资组合的风险与报酬 \`#/management/portfolio-risk\``，写入口、输入（ρ 可带负号）、教学样例与对照（a、b、c、f、f′），并写一句与 MA-23 资本成本（用 β）的区别。**逐行检查句末不被截断**（S76+S77 回顾行动项）。
- **与 S80 ①（FAMA-82，FA-40）并行**：允许。两项导航不在同一子组（① 在“金融工具与长期投资”，本项在“预算与规划”），图标插入点不同（① 在 `/fair-value-investment` 之后，本项在 `/management/sustainable-growth` 之后），走查文件不同（① 改 FA 走查，本项改 MA 走查），都不加迁移。共用文件只有追加冲突：`ai-interpret.ts` 等登记处、目录 ID 顺序表与契约顺序串、`textbook/index.ts`、`demo-textbook.test.ts` 的计数与来源表、`routes.ts`、`lazy-pages.ts`、`App.test.tsx`、`app-route-table-baseline.ts`、`nav-icons.json` 与 UI-23 计数行、用户文档计数行、`scripts/test-shard-weights.json` 末尾。**后合并者 rebase**：保持“登记顺序”与目录顺序 “… MA-37 FA-40 MA-38 FA-37”，并把样例、范围、导航、FA/MA 组数与用户文档中的 N 改为实际值（①② 都合并后 78 / 102 / 98）。
- **与 S80 ③（Backlog 33，短期筹资常量只定义一次）并行**：允许。③ 只改 `short-term-financing*` 文件，本项只照着读、不改；若 ③ 先合并，本书引用的 `short-term-financing-*.ts` 行号在 rebase 时重核。
- **不改**：MA-23、MA-30、MA-31、MA-35 页面与契约；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–g、f′、w1、w2 的结果与论断逐值相符；σp 用整数开方，样例 12.65、c 11.66；随机性质测试（固定种子）断言方差 ≥ 0、σp ≤ σ̄、宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n4、n2′ 照上表；先 trim 再查长度；5 个百分比字段 `-0` 为 `invalid`，ρ 的 `-0` 读作 0 合法、`+0.5` 为 `invalid`；0 与 100、−1.00 与 1.00 合法，100.01、1.01 超出范围；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `portfolio-risk-claims.ts`，用 bigint 整数平方比较，顺序 noReduction → belowLowerAsset → belowWeightedAverage；3 个取值各有固定见证；f、f′ 判定正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单与方法句中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 101 项（①② 都合并后 102）；严格 6 键；字段错误 → 400，模型调用 0 次；白名单 5 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 3 个取值；结构上界精确断言（中 425 / 中 + 原理 574 / 英 704 / 英 + 原理 1,135）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；5 个 `decimal`、ρ 为 `text`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 点名第一个字段，无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 14.00、12.65、16.00，含方法句与 Claim 原文；步骤 4 改变输入后论断与回答随之变化（引用 4.00）；步骤 5、6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、MA-38 为 MA 节新组“价值评估基础”唯一一行、分节计数 `["MA", 38, 21]`、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P3–P6 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在可持续增长率之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-9` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、e、f、f′、g、w1、w2、n1、n3，确认“预期报酬率”“标准差”“相关系数”“加权平均标准差”说法正确，三种论断与教材结论一致；f、f′ 中“显示相同仍判不同”读者能从口径第 4 条理解；与 MA-23（β、资本成本）不混淆；ρ 在手机键盘上可输入负号；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条** | 慢测、组件测试、PR 截图与正文 |
| 17 | **代码可读性**：FAMA-71 表 + 本书四条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次 bigint 运算加一次整数开方（最大 4 × 10^18 量级，牛顿法几十次迭代）；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（照 MA-37 实测通过的预算：读键 run 50960514341 实测首屏 +98、interpret-panel +206、Companies +13、route +44,601、chunk +6,339、CSS +467；带预算 run 50960518735 全部通过）：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +150 B | 导航一项 + 路由登记 + 标签键 + 图标路径（56 字符）。MA-37 图标 50 字符实测 +98 |
  | 新路由 `PortfolioRisk.tsx`（route） | ≤ +47,104 B | 共享入口 + 本页（D1287 通则）。比 MA-37 多 1 个字段、1 行结果、一个整数开方；MA-37 实测 +44,601，余 2,503 |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身；MA-37 chunk +6,339、CSS +467 |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行 |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +150 --route src/portfolio-risk/PortfolioRisk.tsx=+47104 --chunk src/portfolio-risk/PortfolioRisk.tsx=+20480 --chunk assets/PortfolioRisk.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。①② 并行时各自对自己的 base 取证，后合并者 rebase 后重跑。实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。
- **基线命令**（本地，开工与提交前；Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction` 与 `math.isqrt`（百分比为万分之一的整数、相关系数为百分之一的整数）独立复算，只用标准库：

- 脚本与输出：[`FAMA-83-evidence/recompute-fama83.py`](FAMA-83-evidence/recompute-fama83.py) 与 `recompute-fama83.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-83-evidence/` 下运行 `python recompute-fama83.py > recompute-fama83.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(83)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例 a–g、f′、w1、w2 的结果与论断（脚本对每组断言整数开方的上下界、σ̄² − σp² = 2ab(1 − ρ) ≥ 0、方差 ≥ 0、`noReduction` 当且仅当 ρ = 1 或 ab = 0）；f、f′ 的精确平方；整数比较最大值与 2^53 比较；随机段 20,000 组的 3 个取值计数与宽度；D990 结构上界、`NEVER` 清单检查与样例、a、b 的回答长度及全文；图标路径与长度。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 资本资产定价模型（CAPM）与 β 系数；多于两种证券的组合；有效边界、有效集与资本市场线；最优组合与投资建议；
- 卖空与借款（投资比例超出 0%–100%）；从历史数据估计预期报酬率、标准差或相关系数；协方差作为输入；
- MA-23 资本成本、MA-30 债券价值评估、MA-31 股票价值评估、MA-35 期权价值评估（都不改）；
- 读账取数；生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1322 | FAMA-83 MA-38 投资组合的风险与报酬：两种证券组合的预期报酬率、标准差与风险分散（S80 ②）（TL 分配编号；设计 PO 提议，随本书 PR 评审）：<br>① **范围**：两种风险证券、给定预期报酬率、标准差与相关系数，求组合预期报酬率、组合标准差与加权平均标准差；不允许卖空与借款；路由 `/management/portfolio-risk`，文案键前缀 `ptf.`，导航在“预算与规划”子组可持续增长率之后、债券价值评估之前，侧栏名“投资组合的风险与报酬”，图标“两条反向波动叠成平线”（56 字符，D1292 ③）；样例 MA-38（RA 10%、σA 12%、RB 18%、σB 20%、w 50%、ρ 0.20；wB 50.00%、Rp 14.00%、σp 12.65%、σ̄ 16.00%），MA 节新组“价值评估基础”，MA 组 20 → 21；只有本项合并时样例 77、范围 101、导航 97，与 S80 ① 都合并后 78 / 102 / 98；不加迁移；<br>② **字段**：6 个，均必填；5 个百分比 0.00–100.00（不带符号，`-0` 无效）；相关系数 −1.00–1.00（带符号，照 MA-32，`-0` 读作 0，`inputMode="text"`）；无整组规则；<br>③ **计算**：精确整数与分数，每个显示值只舍入一次（半分远离零）；组合标准差用整数开方取到 0.01%，不用浮点；σp ≤ σ̄ 恒成立；<br>④ **论断**：一个 `diversification`，三个取值 `noReduction` / `belowLowerAsset` / `belowWeightedAverage`，按 bigint 整数平方比较、顺序固定判定（最大整数 10^18 > 2^53）；显示值相等不代表相等（f、f′）；<br>⑤ **登记顺序** `shortTermFinancing` → `fairValueMeasurement`（S80 ①）→ `portfolioRisk`；目录顺序 “… MA-37 FA-40 MA-38 FA-37”；后合并者 rebase 并改写计数；<br>⑥ **✦ 阻断顺序** pending → 有结果无原因 → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；结果区标题用 `ptf.results`，`id="ptf-results"`（D1313 ②）；<br>⑦ **D990**：结构上界 中 425 / 中 + 原理 574 / 英 704 / 英 + 原理 1,135，余量 65；开头句同 MA-37；值列最宽 6 字符；<br>⑧ **预算**：首屏 ≤ +150 B；新路由 route ≤ +47,104 B，route chunk 与 `assets/PortfolioRisk.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查新建 `walkthrough-ma-9`（D1134）；权重新键按 D821 追加在末尾；<br>⑩ 不做 CAPM 与 β、多于两种证券、有效边界与资本市场线、卖空与借款、从历史数据估计参数；不改 MA-23、MA-30、MA-31、MA-35 | 场景 | 本书；`FAMA-83-evidence/`；[S80](S80.md) ②；FAMA-81（D1319）；FAMA-73（MA-32）；B25（#1159，D1303）；D1280 ①②③；D1298；D1292 ③；D1313；D990；D1253；D1134；D821 |
