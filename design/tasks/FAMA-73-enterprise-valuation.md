# FAMA-73 企业价值评估：现金流量折现（MA-32）

- 来源：[S76](S76.md) 有序 Backlog ①（D1297）；设计决定 **D1299**（TL 分配编号；本书设计由 PO 决定）。
- **排期**：开发位 2，接 ①a [MA 计算器骨架](S76-ma-calculator-skeleton.md)（D1298，Backlog 24）之后，串行。
- 基线：main `85b04d4`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。①a 只改 FA-36、FA-32、MA-30、MA-31 的页面组件与钩子，加 `packages/web/src/management/calculator-page.ts`、`vite.config.ts:13` 一处与一个测试文件，并在 `scripts/test-shard-weights.json` 末尾加一键；本书引用的其余行号预期不变。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 与 ①a 都已合并。本页的 ✦ 原因与样例深链**直接用** ①a 的 `firstFieldReason` 与 `useSampleDeepLink`（`management/calculator-page.ts`），不写第 5 份副本。首屏余量充足（[S76](S76.md)“现状”：距硬上限 22,416 B，本项 ≤ 150 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围、新样例分组）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-73-enterprise-valuation.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-32” / “Load teaching sample MA-32”。
- **结构照 FAMA-72**：见 [FAMA-72 任务书](FAMA-72-stock-valuation.md)（MA-31 股票价值评估）与 `85b04d4` 上它的实现。**凡本文没写的做法，一律照 FAMA-72 的对应小节与实现**：字段规范化、20 字符规则、整组规则（照 MA-29）、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。登记顺序：`stockValuation` 是 `85b04d4` 上各登记处的末项，本项一律追加在它之后。
- **与 FAMA-72 的主要不同**：
  - **6 个字段，其中 3 个可为负**：第 1、2 年实体现金流量与净债务带号（`inputMode="text"`，D1280 ①；写法照 `packages/web/src/consolidation/consolidation-field.tsx:33`，D1289），其余 3 个 `inputMode="decimal"`。
  - **需要幂运算**：折现因子 (1 + w)ᵗ，t ≤ 3，用 bigint 连乘；终值现值由**精确**终值计算、只舍入一次（见“计算”）。
  - **新样例分组**：MA-32 引用《财务成本管理》“企业价值评估”章，不与 MA-30、MA-31 同组，MA 分组 17 → 18。
  - 两个论断 `terminal`（终值主导 / 非主导）× `equity`（为正 / 不为正），**4 格全部可达**，每格都有固定用例。
  - D990 英文 + 原理的结构上界 1,156，**余量只有 44**（见“结果 JSON 与 ✦”）。

## 来由

- **难点**：企业价值评估是 CPA《财务成本管理》“企业价值评估”章的核心计算（现金流量折现模型）。学生常错在五处：
  1. 终值用第 3 年现金流量 F3 本身，而不是 F3 × (1 + g)；
  2. 终值不再折现，直接与预测期现值相加；或按第 4 年折现；
  3. 永续增长率不低于资本成本时照套公式；
  4. 用股权价值与实体价值混算：实体现金流量按加权平均资本成本折现得到的是**实体价值**，减净债务才是股权价值；
  5. 低估终值的分量：教材例题中终值现值通常占企业价值的大部分。
- **现状缺口**（`85b04d4` 上实跑）：
  - P1：`git grep -n -I -e "enterprise-valuation" -e "enterpriseValuation" -e "EnterpriseValuation" -e '"ev\.' -e "/management/enterprise" 85b04d4 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-32" -e "ma32" -e "FAMA-73" 85b04d4 -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - P1′：`git grep -n -I -e "企业价值" -e "现金流量折现" -e "DCF" 85b04d4 -- packages scripts docs/user` 有 7 行，都不是实现：`docs/user/ai.md:99`、`docs/user/management-accounting.md:216`（财务杠杆节的说明）；`packages/core/test/application/financial-leverage-interpret.test.ts:67` 与 `packages/web/test/financial-leverage-claims.test.tsx:75`（财务杠杆页的“不说”正则）；`packages/infra/src/demo-ai-capital-budget.ts:58`；`packages/infra/test/support/demo-answer-cases-financial-leverage.ts:18`（`NEVER` 清单）；`packages/web/src/financial-leverage/financial-leverage-labels.ts:23`。本项**不改**这些正则与清单：它们只检查财务杠杆页与资本预算演示。
  - P2：✦ 范围 92 个（`git --no-pager grep -c "kind: z.literal(" 85b04d4 -- packages/core/src/contracts/ai-interpret.ts`），导航 88 个入口（`git --no-pager grep -c "{ to: " 85b04d4 -- packages/web/src/app/navigation.ts`），样例 67 个（`packages/infra/test/http/demo-textbook.test.ts:183`）。
- **与已有页面的区别**：
  - MA-31 股票价值评估（`/management/stock-valuation`，`navigation.ts:154`）用**股利**折现估一股的价值；本页用**实体现金流量**折现估整个企业，再减净债务得股权价值。两页不共用计算代码。
  - MA-23 加权平均资本成本（`/management/cost-of-capital`，`navigation.ts:146`）**求**资本成本；本页把它当输入 w，不重算。
  - 资本预算（`/management/capital-budgeting`，`navigation.ts:145`）算项目的净现值，折现到第 0 年、有初始投资、无终值；本页没有初始投资，有永续终值。只追加，不改它。

## 设计

### 口径（页面固定说明）

- 本页用**实体现金流量折现模型**估计企业价值：预测期 3 年，第 3 年以后实体现金流量按固定比率 g 永续增长，估值时点为第 1 年初。
- **企业实体价值** E = 第 1 至 3 年实体现金流量与第 3 年末终值，按加权平均资本成本 w 折成的现值之和。终值 TV = F3 × (1 + g) / (w − g)，要求 w > g。
- **股权价值** Q = E − 净债务 ND。净债务为负表示金融资产多于金融负债，股权价值随之高于实体价值。
- 不计算股权现金流量模型、相对价值法；不处理预测期多于 3 年、负增长。

### 输入

| 键 | 中文标签 | 英文标签 | 缩写 | 取值 | `inputMode` |
| --- | --- | --- | --- | --- | --- |
| `fcf1` | 第 1 年实体现金流量 | Free cash flow, year 1 | F1 | −999,999.99–999,999.99 | `text` |
| `fcf2` | 第 2 年实体现金流量 | Free cash flow, year 2 | F2 | −999,999.99–999,999.99 | `text` |
| `fcf3` | 第 3 年实体现金流量 | Free cash flow, year 3 | F3 | 0.01–999,999.99 | `decimal` |
| `wacc` | 加权平均资本成本（%） | Weighted average cost of capital (%) | w | 0.01–100.00 | `decimal` |
| `growthRate` | 永续增长率（%） | Perpetual growth rate (%) | g | 0–50.00 | `decimal` |
| `netDebt` | 净债务 | Net debt | ND | −999,999,999.99–999,999,999.99 | `text` |

- 输入区两组：“现金流量预测”（“Cash flow forecast”：F1、F2、F3）与“折现与债务”（“Discounting and debt”：w、g、ND）。Tab 顺序即上表顺序。
- 字段规则照 MA-31 `packages/core/src/contracts/stock-valuation-fields.ts`（同 MA-30）：20 字符上限，先 `trim` 再查长度，正则 `/^-?\d+(?:\.\d{1,2})?$/u`（`-0` 读作 0），百分之一解析导入 `hundredths`。错误顺序 `required` → `invalid` → `out_of_range`。`10%` 为 `invalid`。带号字段的范围是对称区间，`-1000000` 为 `out_of_range`，`--1` 为 `invalid`。
- **F1、F2 可为负**：成长期企业前几年常有净投资大于经营现金流量；教学上让学生看到负的预测期现金流量仍可得到正的企业价值（用例 e）。
- **F3 下界 0.01**：终值以 F3 为基数；F3 ≤ 0 时永续增长模型的终值无意义（为 0 或负的永续流），不作为教学情形。
- **w** 0.01%–100.00%（同 MA-31 的必要报酬率）；**g** 0–50.00%（本页不处理负增长）。
- **ND 可为负**（金融资产多于金融负债），上下界同已有页面的金额字段。
- **6 个字段始终必填**（照 FAMA-70 D1278 ⑨ 的理由：空白与 0 含义不同）。
- **整组规则** `growth_not_below_wacc`：w ≤ g 时违反（永续增长模型要求资本成本高于增长率）。**只在 6 个字段都有效时判定**；有字段问题时只报字段问题（用例 n4′）。违反时 `{ status: "invalid", issues: [{ path: [], code: "growth_not_below_wacc" }] }`；页面结果区只显示规则文案“永续增长率不低于加权平均资本成本，永续增长模型不适用” / “The growth rate is not below the cost of capital, so the perpetual-growth model does not apply”，不显示旧结果；✦ 为 `blocked`，原因 `ev.outOfScope`；HTTP 解读请求 200 与 `invalid`，模型调用 0 次。全部照 MA-31（`stock-valuation` 的规则码、解读拒绝与页面原因；MA-31 又照 MA-29）。w 恰比 g 高 0.01% 时合法（用例 n4″、w1）。
  - 理由：①这是模型的适用条件；②它使 w − g ≥ 0.01%，从而终值有界（见“宽度”）。

### 计算

以分为单位（整数分），w、g 以万分之一为单位（R = 10,000），全部用 bigint：

```text
PVt  = round(Ft × R^t / (R + w)^t)                          t = 1, 2, 3，各年现值
TV   = round(F3 × (R + g) / (w − g))                        第 3 年末终值
PVTV = round(F3 × (R + g) × R^3 / ((w − g) × (R + w)^3))    终值现值（由精确终值计算，只舍入一次）
PVF  = PV1 + PV2 + PV3                                      预测期现值合计
E    = PVF + PVTV                                           企业实体价值
Q    = E − ND                                               股权价值（带号）
round = 半分远离零（packages/core/src/contracts/exact-decimal.ts:5 的 roundedUnits；格式化用 :14 的 fixed）
```

- **PVTV 不用已舍入的 TV**：照 D1285 ③、D1290 ④“只在最后舍入一次”。用例 t1（F3 0.11、w 10%、g 4%）：精确 TV = 0.11 × 1.04 / 0.06 ≈ 1.9067 → 显示 1.91；PVTV = 1.43；若先把 TV 舍为 1.91 再折现，得 1.44。复算随机段 100,000 组中两种算法结果不同的有 **6,112** 组。
- **E 是已舍入各项之和**：表中 PVF + PVTV 恰等于 E，读者可以核对；与不经舍入的精确值相差不超过 2 分（复算随机段最大 2.0000 分，上界 2）。页面不另写此句。
- **页面固定说明**加一句：“终值现值按精确终值计算；用表中已舍入的终值重算可能有出入。” / “The terminal value's present value uses the exact terminal value; recomputing from the rounded figure in the table may differ.”
- 幂只出现在 (R + w)ᵗ，t ≤ 3，用 bigint 连乘或 bigint `**`；不对 number 用 `**` 或 `Math.pow`。

### 样例 MA-32

甲公司拟评估乙公司的企业价值：预计第 1 至 3 年实体现金流量分别为 600、700、800 万元，第 3 年以后按 5% 永续增长；乙公司加权平均资本成本 10%；净债务 3,000 万元（自编，仿教材例题风格；参考 CPA《财务成本管理》“企业价值评估”章）。

| 项目 | 值 |
| --- | --- |
| F1 / F2 / F3 / w / g / ND | 600.00 / 700.00 / 800.00 / 10.00% / 5.00% / 3,000.00 |
| PV1 / PV2 / PV3 | 545.45 / 578.51 / 601.05 |
| PVF 预测期现值合计 | 1,725.01 |
| TV 终值 | 16,800.00 |
| PVTV 终值现值 | 12,622.09 |
| E 企业实体价值 | 14,347.10 |
| Q 股权价值 | 11,347.10 |
| 论断 | 终值主导；股权价值为正 |

### 对照用例

结果列依次为 PV1 / PV2 / PV3 / PVF / TV / PVTV / E / Q。

| 用例 | 改动（其余同样例） | 结果 | 论断 terminal；equity |
| --- | --- | --- | --- |
| a | w = 30、g = 0 | 461.54 / 414.20 / 364.13 / 1,239.87 / 2,666.67 / 1,213.78 / 2,453.65 / −546.35 | 非主导；不为正 |
| b | ND = 20000 | 同样例，Q −5,652.90 | 主导；不为正 |
| c | w = 30、g = 0、ND = −500 | 同 a，Q 2,953.65 | 非主导；为正 |
| d | ND = 14347.10 | 同样例，Q 0.00 | 主导；不为正（Q = 0 归“不为正”） |
| e | F1 = −500、F2 = 200 | −454.55 / 165.29 / 601.05 / 311.79 / 16,800.00 / 12,622.09 / 12,933.88 / 9,933.88 | 主导；为正 |
| t1 | F3 = 0.11、w = 10、g = 4 | TV 1.91、PVTV 1.43（由已舍入 TV 重算为 1.44） | — |
| t2 | w = 0.16、F1 = 3.13；及 F1 = −3.13 | 精确 PV1 = ±625/2 分 → ±3.13（两个符号都远离零） | — |
| w1 | F1 = F2 = F3 = 999999.99、w = 0.01、g = 0、ND = −999999999.99 | 999,900.00 / 999,800.02 / 999,700.05 / 2,999,400.07 / 9,999,999,900.00 / 9,997,000,499.93 / 9,999,999,900.00 / 10,999,999,899.99 | 主导；为正 |
| w2 | F1 = F2 = −999999.99、F3 = 0.01、w = 0.01、g = 0、ND = 999999999.99 | −999,900.00 / −999,800.02 / 0.01 / −1,999,700.01 / 100.00 / 99.97 / −1,999,600.04 / −1,001,999,600.03 | 主导；不为正 |
| w3 | F1 = F2 = F3 = 999999.99、w = 50.01、g = 50、ND = 0 | 666,622.22 / 444,385.19 / 296,237.04 / 1,407,244.45 / 14,999,999,850.00 / 4,443,555,629.63 / 4,444,962,874.08 / 4,444,962,874.08 | 主导；为正 |
| n1 | F1 清空；或 ND 清空 | `required`，无结果 | — |
| n2 | F1 = −1000000；或 F3 = 0、−1、1000000；或 w = 0、100.01；或 g = −0.01、50.01；或 ND = 1000000000 | `out_of_range`，无结果 | — |
| n2′ | F1 = −999999.99；F2 = 0；g = −0（读作 0）；ND = −999999999.99 | 合法 | — |
| n3 | F1 = 600.001；或 w = `10%`；或 F1 = `--1`；或 21 字符 | `invalid`，无结果 | — |
| n3′ | 线上多一个键、少一个键或附带 `result` | 400，模型调用 0 次 | — |
| n4 | g = 10（w = g）；或 g = 12（w < g） | 整组规则 `growth_not_below_wacc`，无结果；✦ `blocked`（不在本页范围）；HTTP 200 与 `invalid` | — |
| n4′ | g = 12 且 ND 清空 | 只报 `netDebt` 的 `required`，不判整组规则 | — |
| n4″ | w = 50.01、g = 50 | 合法（w 恰比 g 高 0.01%） | — |

- w1、w2 的精确数值见复算输出；表中值逐字取自 [`recompute-fama73.out.txt`](FAMA-73-evidence/recompute-fama73.out.txt)。
- 脚本另有一条“先 trim 再查长度”：前后空格使总长超过 20 字符而去掉后合法（同 MA-31）。

### 宽度

- 字段界 ⇒ |PVt| ≤ |Ft| ≤ 999,999.99；PVF ∈ [−1,999,999.98, 2,999,999.97]（13 字符）；w − g ≥ 0.01% ⇒ 0 ≤ PVTV ≤ TV ≤ 15,000 × F3；E ∈ [−1,999,999.98, 15,002,999,849.97]；Q ∈ [−1,001,999,999.97, 16,002,999,849.96]。
- 结构上界的最宽值 `-1,001,999,999.97`、`15,002,999,849.97` 与 `16,002,999,849.96` 均 **17 字符**；w1、w2、w3 的实测最宽值也是 17 字符（`10,999,999,899.99`、`-1,001,999,600.03`、`14,999,999,850.00`）。与 MA-29 至 MA-31 相同，结果表金额列按 17 字符设计。
- 复算随机段（种子 73，100,000 组，含边界值）所有行都在各自的界内（“rows out of bounds: 0”），没有超过 17 字符的值（“rows wider than 17 characters: 0”）。

### 论断清单（规则 19、23、27、31）

- `terminal`：`dominant`（PVTV > PVF）/ `notDominant`（PVTV ≤ PVF）。PVF 可为负，此时恒为 `dominant`（用例 w2）。
- `equity`：`positive`（Q > 0）/ `nonPositive`（Q ≤ 0）。
- 分支格（复算随机段种子 73 见证 **4 / 4**：29,513 / 29,046 / 21,386 / 20,055；且每格都有固定用例）：

  | terminal \ equity | positive | nonPositive |
  | --- | --- | --- |
  | dominant | 样例、e、w1、w3 | b、d、w2 |
  | notDominant | c | a |

- **三端措辞**（页面 Claim、演示回答、AI 指令同义）：
  - 说：各年实体现金流量与现值；终值与终值现值；企业实体价值等于预测期现值与终值现值之和；终值现值是否高于预测期现值合计；股权价值等于实体价值减净债务，及其是否大于零。
  - 不说：股票价值、股利（MA-31）；股权现金流量模型；市盈率、市净率、市销率等相对价值法；两阶段以外的多阶段增长、负增长；“值得 / 不值得投资”“应当收购”这类投资建议；企业的经营好坏（本页不读账）；“终值主导所以估值不可靠”这类把结构与可靠性因果相连的句子。
- **单一判定**：两个论断只在 contracts 子路径 `enterprise-valuation-claims.ts` 判定；页面、演示、应用层都调用它（规则 31）。`packages/web/src` 中不出现 `enterpriseValuationClaims(`。
- **Claim 渲染清单**（D1253 ②；句子在 `enterprise-valuation-claim-text.ts`，照 `stock-valuation-claim-text.ts`）。下表即复算 D990 段计长度的原文：

  | 分支 | 中文 | 英文 |
  | --- | --- | --- |
  | terminal = dominant | 终值现值 {PVTV} 高于预测期现金流量现值合计 {PVF}，企业价值主要来自预测期以后。 | The terminal value's present value of {PVTV} is above the {PVF} total present value of the forecast years, so most of the value comes after them. |
  | terminal = notDominant | 终值现值 {PVTV} 不高于预测期现金流量现值合计 {PVF}，企业价值主要不是来自预测期以后。 | The terminal value's present value of {PVTV} is not above the {PVF} total present value of the forecast years, so most of the value does not come after them. |
  | equity = positive | 企业实体价值 {E} 减去净债务 {ND}，股权价值为 {Q}。 | The entity value of {E} less net debt of {ND} gives an equity value of {Q}. |
  | equity = nonPositive | 企业实体价值 {E} 减去净债务 {ND}，股权价值为 {Q}，不大于零，按本页口径股权没有价值。 | The entity value of {E} less net debt of {ND} gives an equity value of {Q}; at zero or below, the equity has no value on this page's basis. |

  金额占位都用页面金额格式的**带号值**（PVF、E、ND、Q 可为负，负号照页面）。
- **中英教学段**（教学开关开时追加，3 句，逐句同义）：

  | # | 中文 | 英文 |
  | --- | --- | --- |
  | 1 | 企业实体价值等于预测期各年实体现金流量和预测期末终值按加权平均资本成本折成的现值之和。 | Entity value is the present value, at the weighted average cost of capital, of each forecast year's free cash flow plus the terminal value. |
  | 2 | 预测期以后现金流量按固定比率永续增长且增长率低于资本成本时，终值等于第 3 年现金流量乘以一加增长率，再除以资本成本与增长率之差。 | When later cash flows grow at a constant rate below the cost of capital, the terminal value is the third year's cash flow times one plus the growth rate, divided by the cost of capital less the growth rate. |
  | 3 | 股权价值等于企业实体价值减去净债务。 | Equity value is the entity value less net debt. |

### 结果 JSON 与 ✦ `enterpriseValuation`

- **新范围** `enterpriseValuation`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `stockValuation`（`:387`–`:392`）之后。本项合并后 `kind: z.literal(` **93** 项。回答上限 `:402` 为 1200 字符。
- **线上 `input`**：`core/src/contracts/enterprise-valuation-schema.ts`，恰好 6 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 9 键：`presentValue1`、`presentValue2`、`presentValue3`、`forecastPresentValue`（PVF）、`terminalValue`（TV）、`terminalPresentValue`（PVTV）、`entityValue`（E）、`equityValue`（Q），都为 `fixed(cents, 2)` 字符串；`claims`（恰好 2 键）。F1–F3、w、g、ND 只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-enterprise-valuation.ts`，照 `packages/infra/src/demo-ai-stock-valuation.ts`）：开头句同 MA-31；正文 = 事实句 + 两条 Claim（调用 claim-text，同页面，先 `terminal` 后 `equity`）+ 明细句；教学开关开时由 `demo-ai-interpret.ts` 追加 `"\n\n" + 原理段`。金额用 `demoAmount`；输入原文照 MA-31 的 `typed`，百分比规范到 2 位小数。
  - 事实句：中文“第 1 至 3 年实体现金流量 {F1}、{F2}、{F3}，加权平均资本成本 {w}%，永续增长率 {g}%，净债务 {ND}。”；英文“Free cash flow for years 1 to 3 {F1}, {F2} and {F3}, weighted average cost of capital {w}%, perpetual growth rate {g}%, net debt {ND}.”
  - 明细句：中文“各年现值 {PV1}、{PV2}、{PV3}，终值 {TV}。”；英文“Present values by year {PV1}, {PV2} and {PV3}; terminal value {TV}.”
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”
  - 样例（教学开 · 中文，394 字符；英文 + 原理 999 字符）：全文见复算输出末尾。
- **D990**：
  - 登记照 MA-31：`packages/infra/test/support/demo-answer-search-scopes.ts` 的导入（`:128`–`:130`）、论断函数（`:273`–`:275` 起）、条目（`:482`–`:483`）各自末项之后追加；拆分 `slow` 清单（`:530` 的 `"stockValuation"`）按规则 37 实测决定是否加入。长度守护进入 `packages/infra/test/support/demo-answer-cases.ts`（导入 `:61`、展开 `:134`），新文件 `demo-answer-cases-enterprise-valuation.ts`（照 `demo-answer-cases-stock-valuation.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–e、t1、t2、w1–w3；断言覆盖 4 个分支。
  - **结构上界**：4 个分支 × 中英 × 教学开关，每个占位取最宽合法值（F1、F2 `-999,999.99`；F3 `999,999.99`；PV 各 11 字符；PVF 13 字符；TV、PVTV、E、Q 17 字符；ND `-999,999,999.99`；w `100.00`；g `50.00`）：中文 350 / 中文 + 原理 495 / 英文 707 / **英文 + 原理 1,156**；最宽分支中英都是 `notDominant × nonPositive`；上限 1200，**余量 44**。四个上界写成精确断言（照 FAMA-72 验收 #6）。合法实测最大长度在 PR 中与结构上界分列。
  - **余量紧**：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**（都在 `stockValuation` 的对应行之后追加；开工时在实际 base 上重验）：

  | 文件 | `85b04d4` 上 MA-31 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:71`、注释 `:207`、严格范围 `:350` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:54`、`:117` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:122`、`:331` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:138`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:103` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:103`、`:234`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:151` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:83`、分派 `:210` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:58`、`:126`、`:193` |
  | `docs/user/ai.md` | MA-31 行 `:106` 之后加一行（写明整组规则的 200 与 `invalid`）；范围总数写合并时实测值（预期 93） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/enterprise-valuation/EnterpriseValuation.tsx`（文件拆分照 `web/src/stock-valuation/`：`-form`、`-inputs`、`-result`、`-labels`、`-labels-en`、`use-enterprise-valuation`、`.css`）。结果区一张两列表“企业价值评估”（项目 / 金额），9 行，表头注明“负数带负号”：

  | # | 中文 | 英文 | 值 |
  | --- | --- | --- | --- |
  | 1 | 第 1 年现值 | Present value, year 1 | PV1 |
  | 2 | 第 2 年现值 | Present value, year 2 | PV2 |
  | 3 | 第 3 年现值 | Present value, year 3 | PV3 |
  | 4 | 预测期现值合计 | Total present value of the forecast years | PVF |
  | 5 | 终值 | Terminal value | TV |
  | 6 | 终值现值 | Present value of the terminal value | PVTV |
  | 7 | 企业实体价值 | Entity value | E |
  | 8 | 减：净债务 | Less: net debt | ND |
  | 9 | 股权价值 | Equity value | Q |

  表下论断句（先 `terminal` 后 `equity`），再是固定说明（含“计算”中关于精确终值的一句）。整组规则违反时结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读企业价值评估” / “Interpret the enterprise valuation”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。输入不完整、有误或整组规则不满足时用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序照 MA-31：

  ```text
  ev.pending（解读中） → 有结果则无原因 → 整组规则违反则 ev.outOfScope → firstFieldReason(state, t, "ev")（ev.fixField / ev.missingField）
  ```

  `firstFieldReason` 与样例深链 `useSampleDeepLink` 都从 `../management/calculator-page.ts` 导入（①a，D1298）。文案：

  | 键 | 中文 | 英文 |
  | --- | --- | --- |
  | `ev.pending` | `正在解读。` | `Interpreting.` |
  | `ev.outOfScope` | `不在本页范围，先修改输入` | `Outside this page; change the inputs first` |
  | `ev.fixField` | `先修正“{field}”。` | `Fix “{field}” first.` |
  | `ev.missingField` | `还缺“{field}”，填完全部输入即显示结果。` | `“{field}” is missing; fill in every input to see the result.` |
  | `ev.rule.growth_not_below_wacc` | `永续增长率不低于加权平均资本成本，永续增长模型不适用` | `The growth rate is not below the cost of capital, so the perpetual-growth model does not apply` |

  前 4 行逐字照 MA-31（`stock-valuation-labels.ts:31`–`:34`、`stock-valuation-labels-en.ts:30`–`:33`）。英文用弯引号 U+201C / U+201D。`{field}` 取该字段的标签键 `ev.<字段键>`。
- **换公司重置**：`panel` 与 `opened` 用共享 `useResetOnCompanyChange`（照 MA-31）；自有延迟加载往返用例 `packages/web/test/enterprise-valuation-loading.test.tsx`，照 `stock-valuation-loading.test.tsx`；不在共享矩阵加行。
- **让回答过时的入口**：6 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-32`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 6 个字段的有效性 + 有效字段的规范值（D1280 ③：每次渲染只算一次字段问题）。
  - **a′ 行**：w 由 `10` 改为 `10.001` → 过时（`invalid`）；改为 `10.0` 或 `010` → 不过时；ND 由 `0` 改为 `-0` → 不过时；F1 由 `600` 改为 `600.00` → 不过时。
  - **合法修改**：w 改为 30、g 改为 0（用例 a）→ `terminal` 变为 `notDominant`、`equity` 变为 `nonPositive`；再把 ND 改为 −500（用例 c）→ `equity` 变为 `positive`。
  - **整组规则**：g 改为 10（n4）→ 结果区只显示规则文案，✦ `blocked`、原因 `ev.outOfScope`；面板打开时发生则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 ND：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“净债务”。
- **规则 24、26**：字段集合固定。
- **Tab 顺序**：F1、F2、F3、w、g、ND、“载入教学样例 MA-32”、✦，由组件测试断言。
- **输入方式**：`fcf1`、`fcf2`、`netDebt` 为 `inputMode="text"`（可输入负号，D1280 ①），`fcf3`、`wacc`、`growthRate` 为 `inputMode="decimal"`，由组件测试逐字段断言。
- **规则 28 布局**：照 MA-31；金额列按 17 字符验证。
- **红绿主题**：负数（PV1、PV2、PVF、E、ND、Q）用强调色，同时有负号；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **菜单图标**：按 D1292 ③ 的规则，`packages/web/src/app/icons.tsx` 在 `"/management/stock-valuation"`（`:155`–`:156`）之后加 `"/management/enterprise-valuation"`，路径（“楼房加放大镜”：线条窗的楼房 + 右下放大镜）：

  ```text
  M3 21L11 21M4 21V4.5A1.5 1.5 0 0 1 5.5 3H11.5A1.5 1.5 0 0 1 13 4.5V11M7 7L9 7M7 10.5L9 10.5M7 14L9 14M12.5 16a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0ZM18.5 18.5L21 21
  ```

  `design/tasks/UI-23-evidence/nav-icons.json` 同步加该键（`meaning`：“楼房与放大镜：评估整个企业的价值”），否则 UI-23 的 t1 失败；UI-23 映射表在末尾追加一行并注明“FAMA-73 追加”，不重排编号。与 `/companies`（办公楼、点状窗）区别在线条窗与放大镜。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-72“D1253 自查”的冷路径与已加载路径；清空的字段改为 ND。
- **窄屏**：390 px，中、英各一次，用 w1、w2、n3（w = `10%`）与 n4（g = 10）。最宽合法值 17 字符。量测项照 FAMA-72：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Total present value of the forecast years”，最长字段标签 “Weighted average cost of capital (%)”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“加权平均资本成本（%）”。”、n4 量规则文案与“不在本页范围，先修改输入”在 ✦ `title` 与页面说明中一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma32-gui.slow.test.ts`（照 `textbook-sample-ma31-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节**新组“企业价值评估”**的 MA-32 行（组内唯一一行，在“债券、股票价值评估”组之后）“打开”；落在 `#/management/enterprise-valuation`，6 个字段已填好，地址里已没有 `sample`。
  2. 结果表 9 行与样例逐值相符，论断句为“终值主导；股权价值为正”的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **12,622.09、1,725.01、14,347.10、11,347.10**，含 `dominant` 与 `positive` 两句原文；Esc 关闭，焦点回 ✦。
  4. **可见的阻断**：g 改为 10：结果区只显示规则文案；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。g 改回 5、清空 ND：原因变为“还缺“净债务”……”。
  5. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma32.ts`（照 `textbook-walkthrough-ma31.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa31` 导出（`:61`）之后导出 `walkMa32`；在用例 `walkthrough-ma-4` 中 `walkMa31` 调用（`:212`）之后调用，标题（`:204`）“MA-25 to MA-31” 改为 “MA-25 to MA-32”；文件头 FAMA-72 说明行（`:15`）之后、拆分说明（`:16`）之前加一行 FAMA-73 说明。该用例超过 60 s 时按 D1134 拆分（另起 `walkthrough-ma-5`，在 `:17` 之后补一行拆分说明）。步骤（只用键盘）：打开 MA-32 → 核对 9 个结果 → ✦ 回答 → w 改为 30、g 改为 0（a，非主导、不为正）→ ND 改为 −500（c，为正）→ g 改为 30（n4，规则文案）→ 清空 ND。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红、n4 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s76-enterprise-valuation.test.ts`，照 `ai-interpret-ma-s75-stock-valuation.test.ts`）：样例、a–e、t1、t2 得到完整回答且只含对应取值的说法；n1–n3′ → 400，n4 → 200 与 `invalid`，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma32-enterprise-valuation.test.ts`，照 `ma31-stock-valuation.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `85b04d4` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | 已有命中都不是实现；本项加入实现后逐条分类 | 7（PR 在 head 上重跑并分类） |
| P3 | `git grep -n -I -e "toHaveLength(67)" -e "样例共 67" -e "67 行" -e "目录 67" <rev> -- packages docs/user scripts` | 样例数 67 → 68，逐条分类 | PR 在实际 base 上重跑，逐条回应（预期 `demo-textbook.test.ts:183` 改；`docs/user/teaching-samples.md:94`、`:98` 与 `docs/user/ui-guide.md:227` 是 FAMA-72 的历史行，不改，另加本项新行） |
| P4 | `git grep -n -I -e "stock-valuation" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 MA 末项（MA-31）、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-31" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查标题 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `85b04d4` | 本项合并后 | 位置 / 命令 |
  | --- | --- | --- | --- |
  | 样例 | 67（MA 31） | **68**（MA 32） | `demo-textbook.test.ts:183`；契约上限 `.max(100)` 不触及 |
  | MA 分组数 | 17 | **18**（新组“企业价值评估”） | `demo-textbook.test.ts:256` `["MA", 31, 17]` → `["MA", 32, 18]`；FA `:255` 不变；分组表 `:244` 之后加 `["MA", "企业价值评估", ["MA-32"]]` |
  | ✦ 范围 | 92 | **93** | 见 P2 命令 |
  | 导航 | 88 | **89** | 见 P2 命令 |
  | 迁移 | 039 | 039 | — |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateEnterpriseValuation(" -e "enterpriseValuationClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`enterpriseValuationClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划” → “企业价值评估”页（股票价值评估之后），结果区标题旁一个 ✦“解读企业价值评估”。6 个字段有效且满足 w > g 时可按；按下后面板先念页面上实际填的 6 个数，再给两条论断：价值结构（样例“终值现值 12,622.09 高于预测期现金流量现值合计 1,725.01，企业价值主要来自预测期以后。”）与股权价值（“企业实体价值 14,347.10 减去净债务 3,000.00，股权价值为 11,347.10。”），再念各年现值与终值；教学开关开时追加 3 句原理。公司页样例目录的 MA-32 行可直达本页（`?sample=MA-32`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时，✦ 用共享 `blocked=` 传原因，**点名第一个出问题的字段**（D1280 ②）；增长率不低于资本成本时原因为“不在本页范围，先修改输入”，结果区同时显示规则文案。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 4 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `enterprise-valuation-claim-text.ts` 的同一组句子（规则 31），判定只在 `enterprise-valuation-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；是第一个**直接用共享骨架 helper**（①a）上线的计算器页。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、两个组标题、6 个字段标签、结果表列头与 9 个行标签、阻断说明、规则文案、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w2 英文（17 字符）与 n4 英文规则文案上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、结果表首行用 `expectInView` 断言；样例与 w1 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），附在 PR；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/enterprise-valuation` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,156 ≤ 1200（余量 44）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 6 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma32.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化用 `roundedUnits` / `fixed`；百分之一解析导入 `hundredths`，不另写；✦ 原因与深链只用 `management/calculator-page.ts`，页面内不出现 `useSearchParams` 与本地 `firstFieldReason` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" <head> -- packages/web/src/enterprise-valuation` 为 0 行 |
| 命名 | 标识符前缀 `enterpriseValuation`（类型 `EnterpriseValuation*`），文件与目录 `enterprise-valuation*`；页面文案键前缀 `ev.`，导航键 `shell.enterpriseValuation`（由路径推出，`navigation.ts:5`）；字段键用上表英文业务名，不用 `f1`、`w`、`nd` 缩写；规则码 `growth_not_below_wacc` | 组件测试断言 `ev.*` 中英键集合相同 |
| 精确计算 | 价值计算只在 calc 文件一处，用 bigint，不出现 `Math.pow`、`**` 作用于 number、`toFixed` | 评审检查；PR 附 `git grep -n -E "Math\.pow|toFixed" <head> -- packages/core/src/contracts/enterprise-valuation*` 为 0 行 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/enterprise-valuation/`；契约 `core/src/contracts/enterprise-valuation*.ts`（`enterprise-valuation`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/enterprise-valuation.ts` 与 `ai-interpret-scopes/enterprise-valuation.ts`；演示 `infra/src/demo-ai-enterprise-valuation.ts`；标签 `web/src/ai-interpret/interpret-labels-enterprise-valuation.ts`；样例 `core/src/textbook/ma32-enterprise-valuation.ts`、`ma32-enterprise-valuation-contrasts.ts`、`enterprise-valuation-types.ts`、`figures-ma32.ts`；D990 用例文件、E2E、走查、HTTP、场景与页面测试。
- **教材共享面**：每处都在 MA-31 之后追加：
  - `packages/core/src/textbook/catalogue.ts`：路由联合中 FAMA-72 注释与 `| "/management/stock-valuation"`（`:109`–`:110`）之后加 `// FAMA-73 (D1299): MA-32 alone; appended after MA-31.` 与新路由；ID 顺序表 `"MA-31"`（`:209`）之后加 `"MA-32"`。
  - `packages/core/src/textbook/catalogue-ma.ts`：figures 导入 `:26`、ma31 导入 `:68`、条目 `:213`–`:218`（数组在 `:219` 结束）——各在其后追加。`references` 用 `{ book: "cpa-caiwu-chengben", chapters: ["企业价值评估"] }`，**新建 MA 组**（分组按章名，`packages/core/src/contracts/demo-textbook.ts:204`–`:229`），MA 组数 17 → 18，以 `textbookSampleGroups` 实际输出为准。
  - `packages/core/src/textbook/index.ts`：MA-31 导出块 `:441`–`:454` 之后加 MA-32 块。
  - `packages/core/src/contracts/demo-textbook.ts`：FAMA-72 注释与路由（`:116`–`:117`）之后加 FAMA-73 注释与 `"/management/enterprise-valuation"`。
  - `packages/web/src/app/routes.ts`：`:86`（stock-valuation）之后；`packages/web/src/app/lazy-pages.ts`：StockValuation（`:167`）之后加 `EnterpriseValuation` 一行。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/management/enterprise-valuation" }`，在“预算与规划”子组（`shell.nav.budgeting`，`:140`）的 `/management/stock-valuation`（`:154`）之后、子组链接表结束（`:155`）之前。
  - `packages/web/src/ui/labels.ts`：`shell.enterpriseValuation` 加在中文 `shell.stockValuation`（`:119`）与英文（`:271`）之后，值为“企业价值评估” / “Enterprise valuation”。
  - `packages/web/src/app/icons.tsx` 与 `UI-23-evidence/nav-icons.json`：见“菜单图标”。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 中 “MA-31” 之后加 “MA-32”；路由表 `:161` 之后加 `["MA-32", "/management/enterprise-valuation"]`；样例数 `:183` 改为 68；分组表 `:244` 之后加 `["MA", "企业价值评估", ["MA-32"]]`；分节计数 `:256` 改为 `["MA", 32, 18]`；来源表 `:464` 之后加 `["MA-32", "/management/enterprise-valuation", "/management/enterprise", "FAMA-73"]`（第 3 列照 MA-31 行的写法，开工时核对）。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-72 行（`:94`）之后加“FAMA-73 起样例共 68 个”行（写明 MA-32 新建“企业价值评估”组，MA 组数 18），在 `:98` 之后加“FAMA-73 起公司页有 68 行样例目录”行，表格在 MA-31 行（`:166`）之后加 MA-32 行；`docs/user/ui-guide.md` 在 `:227` 之后加一行；`docs/user/management-accounting.md` 在股票价值评估节（`:251`–`:260`）之后、`## 高低点法`（`:262`）之前加 `## 企业价值评估 \`#/management/enterprise-valuation\``，照股票节写输入、整组规则、教学样例与对照（a、b、e、n4）。
- **共用文件**（只追加）：“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、MA 走查慢测、`docs/user/ai.md`；contracts 子路径三处登记，各在 stock-valuation 之后：`packages/core/package.json`（`:183`–`:185` 之后）、`scripts/check-boundaries-data.mjs`（`:227`–`:229` 与 `:396`–`:398` 之后）、`packages/core/test/package-exports.test.ts`（`:186`–`:188` 之后）；新子路径为 `enterprise-valuation`、`enterprise-valuation-claims`、`enterprise-valuation-schema`。
  - 导航与路由基线：`packages/web/test/App.test.tsx` “预算与规划”子组列表中 `shell.stockValuation`（`:548`）之后加一行；`packages/web/test/app-route-table-baseline.ts` 路由表在 FAMA-72 项（`:390`–`:392` 所在项）之后加一项，导航表在 stockValuation 项（`:845`–`:846` 所在项）之后加一项。
  - `scripts/test-shard-weights.json`：只在文件末尾另起本项新测试文件的键（`85b04d4` 上末键在 `:1103`；①a 合并后再加 1）；MA 走查键只由本项按实测更新。权重取值按 D1282 v6 的口径。
- **与 S76 其他项**：①a 先合并，本项 rebase 后开工；② FA-37 与 B23 / B25（位 1）不碰本项文件，唯一共用的是 `scripts/test-shard-weights.json` 与 `docs/user/teaching-samples.md`、`ui-guide.md`、`ai.md` 的末尾追加，后合并者 rebase。
- **不改**：`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（①a 的接口不够用时停下报 PO，不改签名；唯一例外见 D1302：局部类型改名，仅类型）；已有页面（含 MA-31 股票价值评估、资本预算、加权平均资本成本）；P1′ 列出的财务杠杆“不说”正则与 `NEVER` 清单；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–e、t1、t2、w1–w3 的 8 个结果与 2 个论断逐值相符；恒等式 PVF = PV1 + PV2 + PV3、E = PVF + PVTV、Q = E − ND；PVTV 由精确 TV 计算（t1 为 1.43，不是 1.44）；t2 两个符号都远离零；0 ≤ PVTV ≤ TV、|E − 精确 E| ≤ 2 分、“宽度”中各结构区间（性质测试，固定种子） | 契约单测 |
| 2 | **字段与整组规则**：n1–n4″ 照上表；先 trim 再查长度；`-0` 读作 0；`10%`、`--1` 为 `invalid`；w = g 与 w < g 为 `growth_not_below_wacc`，w 比 g 高 0.01% 合法；有字段错误时不判整组规则；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `enterprise-valuation-claims.ts`；4 个格各有固定见证（见“论断清单”）；PVTV = PVF 归 `notDominant`、Q = 0 归 `nonPositive` 各有边界用例 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单中英逐行对应 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 93 项；严格 6 键；字段错误 → 400、整组规则 → 200 与 `invalid`，模型调用均 0 次；白名单 9 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 4 个分支；结构上界精确断言（中 350 / 中 + 原理 495 / 英 707 / 英 + 原理 1,156）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、整组规则、第 i 行；Tab 顺序；3 个带号字段 `inputMode="text"`、其余 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → `ev.outOfScope` → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**（照 D1285 ⑨ 的 TL 附加条件）：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 12,622.09、1,725.01、14,347.10、11,347.10，含 `dominant` 与 `positive` 两句原文（“教学样例 E2E”步骤 3）；步骤 4 的“不在本页范围”与点名字段两类阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录 68 条、MA-32 新建“企业价值评估”组、`["MA", 32, 18]`、顺序串、来源表、路由表、导航 89、用户文档同步；P1′、P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在股票价值评估之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：MA 走查步骤与 390 px 矩阵在 CI 通过；用例超过 60 s 时已按 D1134 拆分 | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、e、w1、w2、n3、n4，确认“实体现金流量”“终值”“终值现值”“企业实体价值”“股权价值”说法正确；e 中负的第 1 年现金流量仍得到正的企业价值，读者能从表中看出；d 中 Q = 0.00 的论断读作“不大于零”；固定说明中“用已舍入的终值重算可能有出入”可读；n4 规则文案与 ✦ 原因一致；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 5 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充（含“只用共享骨架 helper”） | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次 bigint 乘除；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（首屏组成照 MA-31 实测 UI-23 后的首屏 132,284 B）：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +150 B | 导航一项 + 路由登记 + 标签键 + 图标路径；推导见下 |
  | 新路由 `EnterpriseValuation.tsx`（route） | ≤ +45,056 B | 共享入口 + 本页（D1287 通则）；①a 的 `calculator-page.ts` 经 `copyPerImporter` 打入本路由块，计入此项 |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身 |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行 |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **首屏预算的推导**（#1150 评审 B1）：
  - 不含图标的同类实测：MA-30 +61 B（#1133 正文，126,264 → 126,325）、MA-31 +70 B（#1140 正文）；两者都在 UI-23 之前，没有菜单图标。
  - 图标：本页新增一条约 163 字符的路径（原写约 170，#1150 评审 [6434196320](https://github.com/lingshf/ai-native-erp/pull/1150#pullrequestreview-6434196320) 实测 163），插进 `icons.tsx` 的 105 键对象字面量，zlib-9 估算约 +44 B（#1150 评审）。
  - 合计估 105–115 B，超过旧写法的 +100；取 **+150**，留约 35 B 余量。
  - 本书没有做原型实测：原型就是本页的实现代码，PO 不写业务代码。改为：实现的第一次 Bundle measure（不带预算的那次）即实测，实测超过 +150 即停下报 PO，不压缩路径、不删图标、不调预算。
- **预算串**：

  ```text
  --first-screen +150 --route src/enterprise-valuation/EnterpriseValuation.tsx=+45056 --chunk src/enterprise-valuation/EnterpriseValuation.tsx=+20480 --chunk assets/EnterpriseValuation.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  CSS 键预期为 `assets/EnterpriseValuation.css`；先不带预算跑一次读出准确键，不符时以实际键为准并在 PR 写明，再带预算跑；两次 run 链接贴进 PR。图标路径约 163 字符，若首屏超出 +150 B，停下报 PO（不压缩路径、不删图标）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、利率为万分之一）独立复算，只用标准库：

- 脚本与输出：[`FAMA-73-evidence/recompute-fama73.py`](FAMA-73-evidence/recompute-fama73.py) 与 `recompute-fama73.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-73-evidence/` 下运行 `python recompute-fama73.py > recompute-fama73.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(73)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例（各附 |E − 精确 E|）；t1 用已舍入 TV 的 1.44 对比；t2 两个符号的半分；w1–w3 与结构区间；n 系列字段规则、整组规则与严格键；随机段 100,000 组的界值、4 格见证、“用已舍入 TV 重算会不同”6,112 组；D990 结构上界与样例回答长度（中 + 原理 394、英 + 原理 999）及全文。
- 随机段只证明可达格与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑（余量只有 44，见“D990”）。

## 不在范围

- **股权现金流量模型**、**相对价值法**（市盈率、市净率、市销率）；预测期多于 3 年或可变；两阶段以外的增长模式；**负增长**（g < 0）。
- 从报表推算实体现金流量（税后经营净利润 − 净经营资产增加）；资本成本的计算（MA-23 已有）。
- 期权价值评估（MA-33，本 Sprint 未选，见 [S76](S76.md)“选项的选择”）。
- 读账、生成凭证、过账；迁移；MA-31 股票价值评估、资本预算、加权平均资本成本页（不改）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1299 | FAMA-73 MA-32 企业价值评估（S76 ①）（PO 提议，待评审）：<br>① **范围**：实体现金流量折现模型，预测期 3 年 + 永续增长终值；路由 `/management/enterprise-valuation`，导航在“预算与规划”子组股票价值评估之后，侧栏名“企业价值评估”，图标“楼房加放大镜”（D1292 ③）；样例 MA-32（F 600 / 700 / 800、w 10%、g 5%、ND 3,000；PVF 1,725.01、TV 16,800.00、PVTV 12,622.09、E 14,347.10、Q 11,347.10，终值主导、股权为正），**新建**“企业价值评估”组（MA 组 17 → 18）；样例 67 → 68、范围 92 → 93、导航 88 → 89；不加迁移；<br>② **字段**：6 个，均必填；F1、F2 −999,999.99–999,999.99、ND −999,999,999.99–999,999,999.99 带号（`inputMode="text"`，D1280 ①）；F3 0.01–999,999.99、w 0.01–100.00%、g 0–50.00%（`decimal`）；字段规则照 MA-31；<br>③ **整组规则** `growth_not_below_wacc`（w ≤ g 违反），只在字段都有效时判定，照 MA-31：页面只显示规则文案、✦ `ev.outOfScope`、HTTP 200 与 `invalid`、模型调用 0 次；<br>④ **计算**：bigint；各年现值各舍入一次；PVTV 由精确 TV 只舍入一次（照 D1285 ③、D1290 ④），页面说明“用已舍入的终值重算可能有出入”；E、Q 为已舍入项之和差（与精确值差 ≤ 2 分）；半分远离零；<br>⑤ **论断**：`terminal`（PVTV > PVF 为 dominant）× `equity`（Q > 0 为 positive），4 格全部可达且各有固定用例；<br>⑥ **✦ 阻断顺序** pending → 有结果无原因 → `ev.outOfScope` → 点名第一个字段；`firstFieldReason` 与 `useSampleDeepLink` 只用 ①a 的共享模块（D1298），本项开工以 ①a 合并为前提；<br>⑦ **D990**：结构上界 中 350 / 中 + 原理 495 / 英 707 / 英 + 原理 1,156，余量 44；措辞加长须先重跑复算，超限即停；<br>⑧ **预算**：首屏 ≤ +150 B（MA-30 +61、MA-31 +70 实测，加图标约 +44 B 估算，#1150 评审 B1）；新路由 route ≤ +45,056 B（含 `calculator-page.ts` 副本），route chunk 与 `assets/EnterpriseValuation.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；<br>⑩ 不做股权现金流量模型、相对价值法、多于 3 年的预测期、负增长与期权价值评估 | 场景 | 本书；`FAMA-73-evidence/`；[S76](S76.md) ①；FAMA-72（D1290）；FAMA-71（D1285）；D1298；D1280 ①②；D1292 ③；D990；D1253 |
| D1302 | FAMA-73 实现中的“不改”例外（TL 授权，PO 记录）：#1156 评审 N1 后，`packages/web/src/management/calculator-page.ts` 中局部类型 `FieldCodes<F>` 改名为 `FieldState<F>`。只改类型名，不改导出签名、运行时代码与其他页面行为；本书“不改”清单的其余条目不变 | 实现 | #1156 评审 N1/N4；D1298；D1299 |
