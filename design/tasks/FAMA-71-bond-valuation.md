# FAMA-71 债券价值评估：每年付息、到期还本（MA-30）

- 来源：[S75](S75.md) 有序 Backlog ②（D1283）；设计决定 **D1285**（TL 授予 D1283 起的编号；本书设计由 PO 决定）。
- **排期**：开发位 2，与 ① 滚动定位（[D1284](S75-scroll-padding.md)）**并行**，冲突域不相交（`S75.md` “冲突域”）。
- 基线：main `7314448`（S74 ①–④、⑥ 已合并；⑤ 的实现 #1128 未合并）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。⑤ 先合并会移动 `scripts/test-shard-weights.json` 的行号，**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（126,264 B，距 154,700 B 硬上限 28,436 B，Bundle measure run [50203787218](https://github.com/lingshf/ai-native-erp/actions/runs/50203787218)，main `7314448`），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-71-bond-valuation.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-30” / “Load teaching sample MA-30”。
- **结构照 FAMA-70**：见 [FAMA-70 任务书](FAMA-70-funding-need-forecast.md)（MA-29 资金需要量预测，最近的 MA 计算器，同在“预算与规划”子组）。**凡本文没写的做法，一律照 FAMA-70 的对应小节**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法。登记顺序：`fundingNeedForecast` 是 `7314448` 上各登记处的末项，本项一律追加在它之后。
- **与 FAMA-70 的主要不同**：
  - **5 个字段**：面值、票面利率、折现率、期限（**整数年**）、市场价格。期限是第一个整数字段的 MA 计算器，字段规则用 WHOLE 式整数正则（见“输入”，D1285 ⑩）。
  - **没有整组规则**：5 个字段各自合法即可计算；✦ 阻断只有“输入不完整”与“字段有误”两类，按 **D1280 ② 点名第一个字段**（S74 ③ 已在 FA-36 落地），不用 FAMA-70 的泛化原因。
  - 计算含 (1 + r)^n，**须用 bigint 精确分数**，只在最后舍入一次（见“计算”）。
  - 两个论断 `pricing`（溢价 / 平价 / 折价）× `decision`（值得 / 不值得 / 无差别），**9 格全部可达**。

## 来由

- **难点**：债券价值评估是 CPA《财务成本管理》“债券、股票价值评估”章的第一个计算。学生常错在四处：
  1. 用票面利率而不是折现率（市场利率、必要报酬率）折现；
  2. 把面值也按年金折现，或漏掉到期本金的现值；
  3. 把“溢价 / 折价”（价值与面值比）和“值不值得买”（价值与价格比）混为一谈；
  4. 以为票面利率等于折现率时价值“约等于”面值，实际恰好等于面值。
- **现状缺口**（`7314448` 上实跑）：
  - P1：`git grep -n -I -e "债券价值" -e "bondValuation" -e "bond-valuation" 7314448 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-30" -e "ma30" -e "FAMA-71" 7314448 -- packages scripts docs/user` 为 0 行（`-w` 排除 “FAMA-30” 的子串命中）。没有已有实现，新标识符、路由与样例号未被占用。
  - P2：✦ 范围 90 个（`git --no-pager grep -c "kind: z.literal(" 7314448 -- packages/core/src/contracts/ai-interpret.ts`），导航 86 个入口（`git --no-pager grep -c "{ to: " 7314448 -- packages/web/src/app/navigation.ts`），样例 65 个（`packages/infra/test/http/demo-textbook.test.ts:181`）。
- **与已有页面的区别**：
  - FA 债权投资（`/debt-investment`，`packages/web/src/app/navigation.ts:89`）按实际利率法算**已持有**投资的摊余成本与利息收入，是会计计量；本页是**买入前**的估值与投资决策，不记账。两页不共用计算代码，也不共用字段规则：本页期限用 WHOLE 式正则 `^-?\d+$`（D1285 ⑩，见“输入”），不用 `packages/core/src/contracts/debt-investment.ts:48` 的 `INTEGER`（拒绝前导零）。
  - FA 应付债券（`/bond-payable`，`navigation.ts:93`）是发行方会计，同样不涉及。

## 设计

### 口径（页面固定说明）

- 本页只评估**每年付息一次、到期一次还本**的固定利率债券，估值时点为发行日或刚付过息的付息日（剩余期限为整数年）。
- **债券价值** V = 各年利息的现值之和 + 到期本金的现值 = Σ(t = 1..n) M × c / (1 + r)^t + M / (1 + r)^n。
- **折现率** r 是投资者要求的必要报酬率（市场利率）；票面利率 c 只决定每年利息 I = M × c。
- **溢价 / 平价 / 折价**比较 V 与面值 M；**值不值得购买**比较 V 与市场价格 P。两组判断互相独立：折价估值的债券也可能值得购买（样例）。
- 不考虑交易费用与税收；不计算到期收益率。

### 输入

| 键 | 中文标签 | 英文标签 | 缩写 | 取值 |
| --- | --- | --- | --- | --- |
| `faceValue` | 面值 | Face value | M | 0.01–999,999,999.99 |
| `couponRate` | 票面利率（%） | Coupon rate (%) | c | 0–100.00 |
| `discountRate` | 折现率（%） | Discount rate (%) | r | 0–100.00 |
| `years` | 期限（年） | Term (years) | n | 整数 1–30 |
| `price` | 市场价格 | Market price | P | 0.01–999,999,999.99 |

- 金额与百分比字段照 MA-29 `funding-need-forecast` 的字段规则（FAMA-70“输入”：20 字符、`trim`、`NUMBER` 正则、`-0` 读作 0、`-0.01` 为 `out_of_range`、`hundredths` 从 `job-costing-field-rule.ts` 导入）。错误顺序 `required` → `invalid` → `out_of_range`。
- **期限**用 WHOLE 式整数正则 `^-?\d+$`，与 `FAMA-71-evidence/recompute-fama71.py:22` 的 `WHOLE`（`:68` 用于 `years`）一致；先 `trim`，再查 20 字符上限（同金额字段），然后匹配：照实现 `packages/core/src/contracts/bond-valuation-fields.ts:39`（`trim`）与 `:53`，也照 MA-29 先例（`funding-need-forecast-fields.ts:42`；#1133 评审 N1）。规则只接受整数：`5.0`、`5.5` 为 `invalid`；`05` 读作 5，合法；`0`、`31` 为 `out_of_range`；`-0` 读作 0，因此也是 `out_of_range`。**不复用** `debt-investment.ts` 的 `INTEGER`（`:48`，`/^-?(?:0|[1-9]\d{0,11})$/u`）：它拒绝前导零，会把 `05` 判为 `invalid`，与 a′“改为 `05` 不过时”矛盾（D1285 ⑩，TL 裁定）。上限 30 年：覆盖教材常见的 3–20 年并留余量，同时使 (1 + r)^n 的分母有界（r ≤ 100% 时 ≤ 2^30 × 10^120 量级，bigint 无溢出）。
- **市场价格**下界 0.01（正数字段，照 FAMA-70 的 S0、S1）；可高于面值（溢价发行），上界同金额。
- 票面利率与折现率允许为 0（零息债券、教学上的极端对照），上界 100.00%。
- **5 个字段始终必填**（照 FAMA-70 D1278 ⑨ 的理由：空白与 0 含义不同）。

### 计算

以分为单位（整数分），c、r 以万分之一为单位（R = 10,000），全部用 bigint：

```text
I   = round(M × c / R)                                         每年利息
V   = round( (M × c × Σ_{t=1..n} R^t × (R + r)^(n − t) + M × R × R^n) / (R × (R + r)^n) )
                                                               债券价值（一个精确分数，只舍入一次）
PVM = round(M × R^n / (R + r)^n)                               本金现值
PVI = V − PVM                                                  利息现值（差额，三行恒相加）
D   = V − P                                                    价值减价格（带号）
round = 半分远离零（packages/core/src/contracts/exact-decimal.ts:5 的 roundedUnits；格式化用 :14 的 fixed）
```

- **V 只舍入一次**：利息 I 不先舍入再折现；PVI 不独立舍入，取 V − PVM。理由：分别舍入 PVI 与 PVM 再相加，在 c = r 时会出现 V = M ± 0.01，页面就会把“票面利率等于折现率”说成溢价或折价，与教材结论矛盾（PO 复算时实际遇到，见“复算”）。按本规则 c = r 时 V 恰为 M（用例 a、h、t3）。
- **教材用查表系数**（4 位小数的复利现值系数与年金现值系数）时，样例得 924.16；本页用精确系数得 **924.18**。页面固定说明写一句“本页按精确折现计算，与查表结果可差几分”，不显示系数。
- **取整与平价**：c ≠ r 但 |V 精确值 − M| < 0.005 时，V 舍入后等于 M，页面判为平价（`pricing` 只比较舍入后的 V 与 M，单一规则）。复算随机段 100,000 组中这种情形有 1,860 组，面值都 ≤ 41.63；从未出现方向相反（c > r 却判折价，或 c < r 却判溢价）。用例 t2 是见证。

### 样例 MA-30

甲公司拟购买乙公司当日发行的债券：面值 1,000.00，票面利率 8%，每年末付息一次，期限 5 年，到期还本；甲公司要求的必要报酬率（折现率）10%；债券市场价格 920.00（自编，仿教材例题风格；参考 CPA《财务成本管理》“债券、股票价值评估”章）。

| 项目 | 值 |
| --- | --- |
| M / c / r / n / P | 1,000.00 / 8.00% / 10.00% / 5 / 920.00 |
| I 每年利息 | 80.00 |
| PVI 利息现值 | 303.26 |
| PVM 本金现值 | 620.92 |
| V 债券价值 | 924.18（查表法 924.16） |
| D 价值减价格 | 4.18 |
| 论断 | 折价估值；值得购买 |

### 对照用例

| 用例 | 改动（其余同样例） | I / PVI / PVM / V / D | 论断 pricing；decision |
| --- | --- | --- | --- |
| a | r = 8 | 80.00 / 319.42 / 680.58 / 1,000.00 / 80.00 | 平价；值得 |
| b | r = 6、P = 1,100 | 80.00 / 336.99 / 747.26 / 1,084.25 / −15.75 | 溢价；不值得 |
| c | P = 924.18 | 80.00 / 303.26 / 620.92 / 924.18 / 0.00 | 折价；无差别 |
| d | r = 0 | 80.00 / 400.00 / 1,000.00 / 1,400.00 / 480.00 | 溢价；值得 |
| e | c = 0 | 0.00 / 0.00 / 620.92 / 620.92 / −299.08 | 折价；不值得 |
| f | n = 1 | 80.00 / 72.73 / 909.09 / 981.82 / 61.82 | 折价；值得 |
| g | n = 30 | 80.00 / 754.15 / 57.31 / 811.46 / −108.54 | 折价；不值得 |
| h | r = 8、P = 1,000 | 80.00 / 319.42 / 680.58 / 1,000.00 / 0.00 | 平价；无差别 |
| t1 | M = 0.01、c = 50、r = 0、n = 1、P = 0.01 | 0.01 / 0.01 / 0.01 / 0.02 / 0.01 | 溢价；值得（I 恰为半分，进位） |
| t2 | M = 0.01、c = 1、r = 0.5、n = 1、P = 0.01 | 0.00 / 0.00 / 0.01 / 0.01 / 0.00 | 平价；无差别（c > r 但取整后为平价） |
| t3 | M = 0.01、c = r = 100、n = 30、P = 0.01 | 0.01 / 0.01 / 0.00 / 0.01 / 0.00 | 平价；无差别（PVM 舍为 0，PVI 取差额） |
| w1 | M = 999,999,999.99、c = 100、r = 0、n = 30、P = 0.01 | 999,999,999.99 / 29,999,999,999.70 / 999,999,999.99 / 30,999,999,999.69 / 30,999,999,999.68 | 溢价；值得 |
| w2 | M = 0.01、c = 0、r = 100、n = 30、P = 999,999,999.99 | 0.00 / 0.00 / 0.00 / 0.00 / −999,999,999.99 | 折价；不值得 |
| n1 | M 清空 | `required`，无结果 | — |
| n2 | M = 0；或 M = 1000000000；或 c = 100.01；或 r = −0.01；或 n = 0、n = 31；或 P = 0 | `out_of_range`，无结果 | — |
| n2′ | r = −0 | 合法，读作 0（同用例 d） | — |
| n3 | n = 5.5；或 n = 5.0；或 P = 920.001；或 21 字符 | `invalid`，无结果 | — |
| n3′ | 线上多一个键、少一个键或附带 `result` | 400，模型调用 0 次 | — |
| p1 | P = 1,200（高于面值） | 合法；D = −275.82 | 折价；不值得 |

- 半分规则：t1 证 I 的半分进位；PVM、V 的舍入规则由 t3 与随机段覆盖。
- p1 不在脚本的对照段，只为说明“价格可高于面值”：V 同样例 924.18，D = 924.18 − 1,200.00 = −275.82（开发者的单测须断言）。

### 宽度

- 字段界 ⇒ I ≤ M、PVM ≤ M（(1 + r)^n ≥ 1）；V ≤ M × (1 + n × c) ≤ 31 × M（r = 0、c = 100%、n = 30 时取到，w1）。
- 最宽值：V `30,999,999,999.69`、PVI `29,999,999,999.70`、D `30,999,999,999.68`，均 **17 字符**；D 的下界 `-999,999,999.99`（w2）15 字符。与 MA-29 相同，结果表金额列按 17 字符设计。
- 复算随机段（种子 71，100,000 组，含边界值）所有行都在各自的界内（“rows out of bounds: 0”）。

### 论断清单（规则 19、23、27、31）

- `pricing`：`premium`（V > M）/ `par`（V = M）/ `discount`（V < M）。
- `decision`：`worth`（V > P）/ `notWorth`（V < P）/ `equal`（V = P）。
- 分支格（复算随机段种子 71 见证 **9 / 9**）：

  | pricing \ decision | worth | notWorth | equal |
  | --- | --- | --- | --- |
  | premium | d、t1、w1 | b | 随机段见证（4,638 组）；单测固定一组：M = 1,000、c = 8、r = 6、n = 5、P = 1,084.25 |
  | par | a | 随机段（7,992 组）；单测固定：同 a、P = 1,100 | h、t2、t3 |
  | discount | 样例、f | e、g、w2、p1 | c |

- **三端措辞**（页面 Claim、演示回答、AI 指令同义）：
  - 说：每年利息；利息现值与本金现值；债券价值是两者之和；与面值比较的溢价 / 平价 / 折价；与市场价格比较的值不值得购买及差额；票面利率与折现率的大小关系决定溢价或折价（教学段）。
  - 不说：到期收益率；半年付息、到期一次还本付息；股票价值（MA-31）；利率风险、久期、信用评级；“折价所以不值得买”“溢价所以不值得买”这类把两组判断混为一谈的句子；交易费用与税收。
- **单一判定**：两个论断只在 contracts 子路径 `bond-valuation-claims.ts` 判定；页面、演示、应用层都调用它（规则 31）。`packages/web/src` 中不出现 `bondValuationClaims(`。
- **Claim 渲染清单**（D1253 ②；句子在 `bond-valuation-claim-text.ts`，照 `funding-need-forecast-claim-text.ts`）。下表即复算 D990 段计长度的原文：

  | 分支 | 中文 | 英文 |
  | --- | --- | --- |
  | pricing = premium | 债券价值 {V} 高于面值 {M}，按溢价估值。 | The bond's value of {V} is above its face value of {M}, so it is valued at a premium. |
  | pricing = par | 债券价值 {V} 等于面值 {M}，按平价估值。 | The bond's value of {V} equals its face value of {M}, so it is valued at par. |
  | pricing = discount | 债券价值 {V} 低于面值 {M}，按折价估值。 | The bond's value of {V} is below its face value of {M}, so it is valued at a discount. |
  | decision = worth | 债券价值比市场价格 {P} 高 {D}，按本页口径值得购买。 | The value is {D} above the market price of {P}, so on this page's basis the bond is worth buying. |
  | decision = notWorth | 债券价值比市场价格 {P} 低 {D}，按本页口径不值得购买。 | The value is {D} below the market price of {P}, so on this page's basis the bond is not worth buying. |
  | decision = equal | 债券价值等于市场价格 {P}，按本页口径买与不买无差别。 | The value equals the market price of {P}, so on this page's basis buying makes no difference. |

  {D} 用页面金额格式的**绝对值**（方向由“高 / 低”表达）；其余占位恒非负。
- **中英教学段**（教学开关开时追加，3 句，逐句同义）：

  | # | 中文 | 英文 |
  | --- | --- | --- |
  | 1 | 债券价值等于未来各年利息和到期本金按折现率折成的现值之和。 | A bond's value is the present value, at the discount rate, of its yearly interest and of the principal repaid at maturity. |
  | 2 | 票面利率高于折现率时，债券价值高于面值（溢价）；两者相等时等于面值（平价）；票面利率较低时低于面值（折价）。 | A coupon rate above the discount rate puts the value above face value (a premium); equal rates give par; a lower coupon rate gives a discount. |
  | 3 | 债券价值高于市场价格时值得购买，低于市场价格时不值得购买。 | The bond is worth buying when its value is above the market price, and not when it is below. |

  第 2 句是教材结论；页面论断按舍入后的 V 判定，极小面值时可能与之不一致（“取整与平价”，t2），QA 与评审知悉即可，不另加文字。

### 结果 JSON 与 ✦ `bondValuation`

- **新范围** `bondValuation`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `fundingNeedForecast`（`:377`–`:381`，`kind` 在 `:379`，数组在 `:382` 结束）之后。本项合并后 `kind: z.literal(` **91** 项。回答上限 `:392` 为 1200 字符。
- **线上 `input`**：`core/src/contracts/bond-valuation-schema.ts`，恰好 5 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次（无整组规则，因此没有 200 与 `invalid` 的拒绝路径）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 6 键：`annualInterest`（I）、`interestPresentValue`（PVI）、`principalPresentValue`（PVM）、`bondValue`（V）、`valueLessPrice`（D，带号），都为 `fixed(cents, 2)` 字符串；`claims`（恰好 2 键）。M、c、r、n、P 只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-bond-valuation.ts`，照 `packages/infra/src/demo-ai-funding-need-forecast.ts`）：开头句同 MA-29（该文件 `:16`–`:19`）；正文 = 事实句 + 两条 Claim（调用 claim-text，同页面）+ 明细句；教学开关开时由 `demo-ai-interpret.ts` 追加 `"\n\n" + 原理段`。金额用 `demoAmount`；输入原文照 MA-29 的 `typed`（`demo-ai-funding-need-forecast.ts:22`），百分比规范到 2 位小数，期限显示规范整数（`05` → `5`）。
  - 事实句：中文“面值 {M}，票面利率 {c}%，每年付息一次，期限 {n} 年，折现率 {r}%，市场价格 {P}。”；英文“Face value {M}, coupon rate {c}% paid once a year, term {n} years, discount rate {r}%, market price {P}.”
  - 明细句：中文“每年利息 {I}，利息现值 {PVI}，本金现值 {PVM}。”；英文“Annual interest {I}; present value of interest {PVI}; present value of principal {PVM}.”
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”
  - 样例（教学开 · 中文，324 字符）：`演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。面值 1,000.00，票面利率 8.00%，每年付息一次，期限 5 年，折现率 10.00%，市场价格 920.00。债券价值 924.18 低于面值 1,000.00，按折价估值。债券价值比市场价格 920.00 高 4.18，按本页口径值得购买。每年利息 80.00，利息现值 303.26，本金现值 620.92。` + `\n\n` + 原理段。英文 + 原理 898 字符。
- **D990**：
  - 登记照 MA-29：`packages/infra/test/support/demo-answer-search-scopes.ts` 的导入（`:124`）、论断函数（`:258`）、条目（`:454`–`:459`）各自末项之后追加；拆分 `slow` 清单（`:504` 一带）按规则 37 实测决定是否加入。长度守护进入 `packages/infra/test/support/demo-answer-cases.ts`（导入 `:59`、展开约 `:130`，数组在 `:140` 结束），新文件 `demo-answer-cases-bond-valuation.ts`（照 `demo-answer-cases-funding-need-forecast.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–h、t1–t3、w1、w2、p1；断言覆盖 9 个分支。
  - **结构上界**：9 个分支 × 中英 × 教学开关，每个占位取最宽合法值（V、PVI、|D| 17 字符；M、I、PVM、P 14 字符；百分比 `100.00`；期限 `30`）：中文 278 / 中文 + 原理 409 / 英文 573 / **英文 + 原理 986**；最宽中文为 `premium × notWorth`，最宽英文为 `discount × notWorth`；上限 1200，余量 214。四个上界写成精确断言（照 FAMA-70 验收 #6）。合法实测最大长度在 PR 中与结构上界分列。
- **登记**（都在 `fundingNeedForecast` 的对应行之后追加；开工时在实际 base 上重验）：

  | 文件 | `7314448` 上 MA-29 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:69`、注释 `:203`、严格范围 `:344`（数组 `:345` 结束） |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:52`、`:113` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:120`、`:327` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:136`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:101` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:101`、`:230` |
  | `packages/core/src/application/index.ts` | `:149` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:81`、分派 `:206` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:56`、`:122`、`:187` |
  | `docs/user/ai.md` | MA-29 行 `:104` 之后加一行；范围总数写合并时实测值（预期 91） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/bond-valuation/BondValuation.tsx`：输入区一组“债券条款与市场”，字段顺序 M、c、r、n、P。结果区一张两列表“债券价值评估”（项目 / 金额），6 行，表头注明“负数表示价值低于价格”：

  | # | 中文 | 英文 | 值 |
  | --- | --- | --- | --- |
  | 1 | 每年利息 | Annual interest | I |
  | 2 | 利息现值 | Present value of interest | PVI |
  | 3 | 本金现值 | Present value of principal | PVM |
  | 4 | 债券价值 | Bond value | V |
  | 5 | 减：市场价格 | Less: market price | P |
  | 6 | 价值减价格 | Value less price | D |

  表下论断句，再是固定说明（含“按精确折现计算，与查表结果可差几分”一句）。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读债券价值评估” / “Interpret the bond valuation”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。输入不完整或有误时用共享 `blocked=` 传原因，**不手写 `disabled`**。原因函数照 FA-36（D1280 ②，`packages/web/src/accounting-policy-change/AccountingPolicyChange.tsx:61`–`:83`）：`bv.pending` → 有结果则无原因 → 按 Tab 顺序点名第一个有误的字段 `bv.fixField`，否则第一个空字段 `bv.missingField`。文案照 FA-36 的字面量（`accounting-policy-change-labels.ts:43`–`:44`、`accounting-policy-change-labels-en.ts:38`–`:39`）：

  | 键 | 中文 | 英文 |
  | --- | --- | --- |
  | `bv.fixField` | `先修正“{field}”。` | `Fix “{field}” first.` |
  | `bv.missingField` | `还缺“{field}”，填完全部输入即显示结果。` | `“{field}” is missing; fill in every input to see the result.` |

  英文用弯引号 U+201C / U+201D。`{field}` 取该字段的标签键 `bv.<字段键>`。
- **换公司重置**：`panel` 与 `opened` 用共享 `useResetOnCompanyChange`（`packages/web/src/ui/use-reset-on-company-change.ts:9`）；自有延迟加载往返用例 `packages/web/test/bond-valuation-loading.test.tsx`，照 `funding-need-forecast-loading.test.tsx`；不在共享矩阵加行。
- **让回答过时的入口**：5 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-30`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 5 个字段的有效性 + 有效字段的规范值（D1280 ③：每次渲染只算一次字段问题）。
  - **a′ 行**：n 由 `5` 改为 `5.0` → 过时（`invalid`）；改为 `05` → 不过时；r 由 `0` 改为 `-0` → 不过时。
  - **合法修改**：r 改为 8（用例 a）→ `pricing` 由 `discount` 变为 `par`；P 改为 924.18（用例 c）→ `decision` 变为 `equal`。
  - **第 i 行**：有回答且面板打开时清空 M：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“面值”。
- **规则 24、26**：字段集合固定。
- **Tab 顺序**：M、c、r、n、P、“载入教学样例 MA-30”、✦，由组件测试断言。
- **期限的输入方式**：`inputMode="numeric"`（只有非负整数）；金额与百分比照 D1280 ①（本页没有可为负的字段，用 `decimal`）。
- **规则 28 布局**：照 FAMA-70；金额列按 17 字符验证。
- **红绿主题**：负数 D 用强调色，同时有负号；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-70“D1253 自查”的冷路径与已加载路径；清空的字段改为 M。
- **窄屏**：390 px，中、英各一次，用 w1、w2 与 n3（n = 5.5）。最宽合法值 `30,999,999,999.69`（17 字符）。量测项照 FAMA-70：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Present value of principal”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“期限（年）”。”在 ✦ `title` 与页面说明中一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma30-gui.slow.test.ts`（照 `textbook-sample-ma29-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节“债券、股票价值评估”组的 MA-30 行“打开”；落在 `#/management/bond-valuation`，5 个字段已填好，地址里已没有 `sample`。
  2. 结果表 6 行与样例逐值相符，论断句为“折价估值；值得购买”的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 924.18、4.18、620.92，含 `discount` 与 `worth` 两句原文；Esc 关闭，焦点回 ✦。
  4. **可见的阻断**：n 改为 5.5：✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“先修正“期限（年）”。” / “Fix “Term (years)” first.”；点击与 Enter 都不发 `/ai/interpret` 请求。再清空 M（n 恢复 5）：原因变为“还缺“面值”……”。
  5. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma30.ts`（照 `textbook-walkthrough-ma29.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa29` 导出（`:59`）之后导出 `walkMa30`；在用例 `walkthrough-ma-3` 中 `walkMa29` 调用（`:203`）之后调用，标题（`:192`）“MA-20 to MA-29” 改为 “MA-20 to MA-30”；文件头 FAMA-70 说明行（`:13`）之后、拆分说明（`:14`）之前加一行 FAMA-71 说明。该用例超过 60 s 时按 D1134 拆分。步骤（只用键盘）：打开 MA-30 → 核对 6 个结果 → ✦ 回答 → r 改为 8（a，平价）→ r 改为 6、P 改为 1,100（b，溢价、不值得）→ 清空 M。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s75-bond-valuation.test.ts`，照 `ai-interpret-ma-s74-funding-need-forecast.test.ts`）：样例、a–h、t2 得到完整回答且只含对应取值的说法；n1–n3′ → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma30-bond-valuation.test.ts`，照 `ma29-funding-need-forecast.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `7314448` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P3 | `git grep -n -I -e "toHaveLength(65)" -e "样例共 65" -e "65 行" -e "目录 65" <rev> -- packages docs/user scripts` | 样例数 65 → 66，逐条分类 | PR 在实际 base 上重跑，逐条回应（预期 `demo-textbook.test.ts:181` 改；`docs/user/teaching-samples.md:92`、`:94` 与 `docs/user/ui-guide.md:222` 是 FAMA-70 的历史行，不改，另加本项新行） |
| P4 | `git grep -n -I -e "funding-need-forecast" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 MA 末项（MA-29）与导航位置 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-29" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查标题 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `7314448` | 本项合并后 | 位置 / 命令 |
  | --- | --- | --- | --- |
  | 样例 | 65（MA 29） | **66**（MA 30） | `demo-textbook.test.ts:181`；契约上限 `packages/core/src/contracts/demo-textbook.ts:148` `.max(100)` 不触及 |
  | MA 分组数 | 16 | 17（新组“债券、股票价值评估”） | `demo-textbook.test.ts:253` `["MA", 29, 16]` → `["MA", 30, 17]`；FA `:252` 不变 |
  | ✦ 范围 | 90 | **91** | 见 P2 命令 |
  | 导航 | 86 | **87** | 见 P2 命令 |
  | 迁移 | 039 | 039 | — |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateBondValuation(" -e "bondValuationClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`bondValuationClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划” → “债券价值评估”页，结果区标题旁一个 ✦“解读债券价值评估”。5 个字段有效时可按；按下后面板先念页面上实际填的 5 个数，再给两条论断：与面值比较（样例“债券价值 924.18 低于面值 1,000.00，按折价估值”）与投资决策（“比市场价格 920.00 高 4.18，按本页口径值得购买”），再念每年利息、利息现值与本金现值；教学开关开时追加 3 句原理。公司页样例目录的 MA-30 行可直达本页（`?sample=MA-30`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时，✦ 用共享 `blocked=` 传原因，**点名第一个出问题的字段**（D1280 ②），按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 4 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `bond-valuation-claim-text.ts` 的同一组句子（规则 31），判定只在 `bond-valuation-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；`blocked=` 页面多 1 个。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、组标题、5 个字段标签、结果表列头与 6 个行标签、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 英文（17 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、结果表首行用 `expectInView` 断言；样例与 w1 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），附在 PR；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/bond-valuation` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 986 ≤ 1200（余量 214）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 5 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。

### 代码可读性（进入验收 #17）

照 FAMA-70“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma30.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化用 `roundedUnits` / `fixed`；百分之一解析导入 `hundredths`（`job-costing-field-rule.ts:6`），不另写；整数期限的正则是 WHOLE 式 `^-?\d+$`（D1285 ⑩），与 `debt-investment.ts` 的 `INTEGER` 规则不同（后者拒绝前导零），不导入也不改它；本页字段文件只写本页的 WHOLE 正则与 1–30 界值，PR 用一句话说明不共用的原因；`firstFieldReason` 若与 FA-36 逐字相同，PR 写明是否抽到共用模块（评审裁定，不阻塞） | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" <head> -- packages` 前后对比（不增加） |
| 命名 | 标识符前缀 `bondValuation`（类型 `BondValuation*`），文件与目录 `bond-valuation*`；页面文案键前缀 `bv.`，导航键 `shell.bondValuation`（由路径推出，`navigation.ts:5`）；字段键用上表英文业务名，不用 `m`、`c`、`r` 缩写 | 组件测试断言 `bv.*` 中英键集合相同 |
| 精确计算 | 现值计算只在 calc 文件一处，用 bigint，不出现 `Math.pow`、`**` 作用于 number、`toFixed` | 评审检查；PR 附 `git grep -n -E "Math\.pow|toFixed" <head> -- packages/core/src/contracts/bond-valuation*` 为 0 行 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/bond-valuation/`；契约 `core/src/contracts/bond-valuation*.ts`（`bond-valuation`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/bond-valuation.ts` 与 `ai-interpret-scopes/bond-valuation.ts`；演示 `infra/src/demo-ai-bond-valuation.ts`；标签 `web/src/ai-interpret/interpret-labels-bond-valuation.ts`；样例 `core/src/textbook/ma30-bond-valuation.ts`、`ma30-bond-valuation-contrasts.ts`、`figures-ma30.ts`；D990 用例文件、E2E、走查、HTTP、场景与页面测试。
- **教材共享面**：每处都在 MA-29 之后追加：
  - `packages/core/src/textbook/catalogue.ts`：路由联合中 FAMA-70 注释与 `| "/management/funding-need-forecast"`（`:105`–`:106`）之后加 `// FAMA-71 (D1285): MA-30 alone; appended after MA-29.` 与新路由；ID 顺序表 `"MA-29"`（`:203`）之后、`"FA-29"`（`:204`）之前加 `"MA-30"`。
  - `packages/core/src/textbook/catalogue-ma.ts`：figures 导入 `:24`、ma29 导入 `:64`、条目 `:197`–`:202`（数组在 `:203` 结束）——各在其后追加。`references` 用 `{ book: "cpa-caiwu-chengben", chapters: ["债券、股票价值评估"] }`（写法同 `packages/core/src/textbook/ma29-funding-need-forecast.ts:74`），落在**新组**，MA 组数 16 → 17，以 `textbookSampleGroups` 实际输出为准。S75 ③ MA-31 股票价值评估用同一章名，将并入同组。
  - `packages/core/src/textbook/index.ts`：MA-29 导出块 `:414`–`:427` 之后加 MA-30 块。
  - `packages/core/src/contracts/demo-textbook.ts`：FAMA-70 注释与路由（`:112`–`:113`）之后加 FAMA-71 注释与 `"/management/bond-valuation"`。
  - `packages/web/src/app/routes.ts`：`:84`（funding-need-forecast）之后；`packages/web/src/app/lazy-pages.ts`：FundingNeedForecast（`:163`–`:165`）之后。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/management/bond-valuation" }`，在“预算与规划”子组（`shell.nav.budgeting`，`:140`）的 `/management/funding-need-forecast`（`:152`）之后、子组链接表结束之前。
  - `packages/web/src/ui/labels.ts`：`shell.bondValuation` 加在中文 `shell.fundingNeedForecast`（`:117`）与英文（`:267`）之后，值为“债券价值评估” / “Bond valuation”。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 中 “MA-29” 之后加 “MA-30”；路由表 `:159` 之后加 `["MA-30", "/management/bond-valuation"]`；样例数 `:181` 改为 66；分组表 `:241` 之后加 `["MA", "债券、股票价值评估", ["MA-30"]]`（位置以实际输出为准）；分节计数 `:253` 改为 `["MA", 30, 17]`；来源表 `:459` 之后加 `["MA-30", "/management/bond-valuation", "/management/funding", "FAMA-71"]`（第 3 列照 MA-29 行取实际所属侧栏组路径，开工时核对）。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-70 行（`:92`）之后加“FAMA-71 起样例共 66 个”行，目录行（`:94`）同样追加，表格在 MA-29 行（`:160`）之后加 MA-30 行；`docs/user/ui-guide.md` 在 `:222` 之后加一行；`docs/user/management-accounting.md` 在资金需要量预测节（末行 `:239`）之后、`## 高低点法`（`:241`）之前加 `## 债券价值评估 \`#/management/bond-valuation\``。
- **共用文件**（只追加）：“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、MA 走查慢测、`docs/user/ai.md`；contracts 子路径三处登记，各在 funding-need-forecast 之后：`packages/core/package.json`（`:177`–`:179`，`./textbook` 在 `:180`，之前追加）、`scripts/check-boundaries-data.mjs`（`:221`–`:223` 与 `:384`–`:386` 之后）、`packages/core/test/package-exports.test.ts`（`:180`–`:182` 之后，数组在 `:183` 结束）；新子路径为 `bond-valuation`、`bond-valuation-claims`、`bond-valuation-schema`。
  - 导航与路由基线：`packages/web/test/App.test.tsx` “预算与规划”子组列表中 `shell.fundingNeedForecast`（`:540`）之后加一行；`packages/web/test/app-route-table-baseline.ts` 路由表在 FAMA-70 项（`:372`–`:379`）之后加一项，导航表在 fundingNeedForecast 项（`:812`–`:818`）之后、`shell.cvp`（`:819`）之前加一项。
  - `scripts/test-shard-weights.json`：只在文件末尾另起本项新测试文件的键（`7314448` 上末键在 `:1073`，文件在 `:1074` 结束）；MA 走查键只由本项按实测更新。**S74 ⑤（#1128）也改此文件**，后合并者 rebase；权重取值按 D1282 v6 的口径（`vitest.json` 中该 suite 的 endTime − startTime 取整，与 `fileWeights` 相同）。
- **与 S75 ①**：不相交（① 只改 `theme/base.css` 与一个新 GUI 测试文件）。本项新增的 GUI 测试不得依赖“滚动后目标被顶栏遮住”的现状。
- **不改**：`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；已有页面（含 FA 债权投资、应付债券、MA-29）；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–h、t1–t3、w1、w2、p1 的 5 个结果与 2 个论断逐值相符；恒等式 PVI = V − PVM、D = V − P；c = r 时 V = M（性质测试，固定种子）；I ≤ M、PVM ≤ M、V ≤ 31 × M | 契约单测 |
| 2 | **字段**：n1–n3、n2′ 照上表；期限只接受整数（`5.0`、`5.5` 为 `invalid`）；P 可高于面值；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `bond-valuation-claims.ts`；9 个格各有固定见证（含“论断清单”中为两格补的固定组）；“取整与平价” t2 断言为 `par` | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单中英逐行对应 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 91 项；严格 5 键；字段错误 → 400，模型调用 0 次；白名单 6 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 9 个分支；结构上界精确断言（中 278 / 中 + 原理 409 / 英 573 / 英 + 原理 986）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；Esc 回焦点；✦ 阻断用共享 `blocked=`，原因点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**（TL 裁定附加条件）：页面结果区有可见的 ✦ 入口（“入口、状态与键盘”的 `InterpretButton`，Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 924.18、4.18、620.92，含 `discount` 与 `worth` 两句原文（“教学样例 E2E”步骤 3）；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录 66 条、新组“债券、股票价值评估”、`["MA", 30, 17]`、顺序串、来源表、路由表、导航 87、用户文档同步；P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航与搜索**：“预算与规划”子组在资金需要量预测之后新增一项；nav-search ±0 | App 测试、bundle 报告 |
| 12 | **走查慢测**：MA 走查步骤与 390 px 矩阵在 CI 通过 | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、e、g、w1、n3，确认“债券价值”“利息现值”“本金现值”“溢价 / 平价 / 折价”“值得购买”说法正确；样例的“折价但值得购买”读来不矛盾；查表差异说明可读；n3 阻断原因点名“期限（年）” | QA 回执 |
| 16 | **界面可读性 5 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-70 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；n ≤ 30 时 bigint 运算量为常数级（≤ 31 项求和）；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（首屏组成照 FAMA-70 实测；基线 126,264 B，main `7314448`）：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +100 B | 导航一项 + 路由登记 + 标签键 |
  | 新路由 `BondValuation.tsx` | route ≤ 45,056 B；chunk ≤ 20,480 B | route 含共享入口 shell-contract-entry（27,101 B，#1120 / D1276 起每个懒加载路由都计入）+ 页面约 17 KB（D1285 ⑪、D1287）；页面 CSS chunk `assets/BondValuation.css` ≤ 20,480 B |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行 |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +100 --route src/bond-valuation/BondValuation.tsx=+45056 --chunk src/bond-valuation/BondValuation.tsx=+20480 --chunk assets/BondValuation.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  `<页面 CSS>` 先不带预算跑一次读出准确键，再带预算跑；两次 run 链接贴进 PR。S75 ① 若先合并改了 `assets/index.css`，本项不受影响（未列出的 chunk 按 ±0 比较的是本项 PR 的 base 与 head）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、利率为万分之一）独立复算，只用标准库：

- 脚本与输出：[`FAMA-71-evidence/recompute-fama71.py`](FAMA-71-evidence/recompute-fama71.py) 与 `recompute-fama71.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-71-evidence/` 下运行 `python recompute-fama71.py > recompute-fama71.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(71)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例（含查表法 924.16 的对比）；n 系列字段规则；随机段 100,000 组的界值、9 格见证、“取整与平价”1,860 组（面值 ≤ 41.63、方向相反 0 组）；D990 结构上界与样例回答长度。
- **复算中修正过的设计**：初稿把 PVI、PVM 各自舍入后相加得 V，c = r 时出现 V = M ± 0.01 的错误溢价 / 折价；改为 V 一次舍入、PVI 取差额（见“计算”）。
- 随机段只证明可达格与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- **到期收益率**（同章后续考点）；半年付息、到期一次还本付息、纯贴现债券的专门说明（c = 0 可算，但不另设口径）；流通债券在两个付息日之间的估值（非整数期）。
- **股票价值评估**（S75 ③ MA-31，另立任务书）。
- 利率风险、久期、可赎回与可转换条款；交易费用与税收。
- 读账、生成凭证、过账；迁移；FA 债权投资与应付债券页（不改）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1285 | FAMA-71 MA-30 债券价值评估（S75 ②）：<br>① **范围**：每年付息、到期还本的固定利率债券，整数年期限；路由 `/management/bond-valuation`，导航在“预算与规划”子组资金需要量预测之后；样例 MA-30（M 1,000、c 8%、r 10%、n 5、P 920；V 924.18，折价、值得购买），教材章“债券、股票价值评估”成 MA 新组（16 → 17），MA-31 并入；样例 65 → 66、范围 90 → 91、导航 86 → 87；不加迁移；<br>② **字段**：5 个，均必填；期限为整数 1–30（`5.0`、`5.5` 为 `invalid`）；利率 0–100.00%；价格 0.01 起，可高于面值；无整组规则；<br>③ **计算**：bigint 精确分数，V 只舍入一次（利息不先舍入），PVM 单独舍入，PVI = V − PVM；半分远离零；页面说明与查表法可差几分（样例 924.18 对 924.16）；<br>④ **论断**：`pricing` 比较舍入后的 V 与面值，`decision` 比较 V 与价格，9 格全部可达；取整导致的平价（面值 ≤ 41.63）按平价说，不加例外；<br>⑤ **✦ 阻断原因**按 D1280 ② 点名第一个字段（`bv.fixField` / `bv.missingField`，文案照 FA-36）；<br>⑥ **D990**：结构上界 中 278 / 中 + 原理 409 / 英 573 / 英 + 原理 986，余量 214；<br>⑦ **预算**：首屏 ≤ +100 B，新路由 ≤ 45,056 B、chunk ≤ 20,480 B（经 ⑪ 修订），Companies ≤ +128 B，interpret-panel ≤ +450 B，其余 ±0；<br>⑧ 独立 QA 需要；D1253 ①② 都适用；<br>⑨ **TL 已裁定通过**，附加条件：页面须有可见的 ✦ AI 入口，且 AI 解读写入验收（#9：E2E 中打开 ✦ 得到引用样例取值的回答）；<br>⑩ **追加（TL 裁定）**：期限用 WHOLE 式正则 `^-?\d+$` 加 20 字符上限，与 `recompute-fama71.py` 一致；不复用 `debt-investment.ts` 的 `INTEGER`，因为它拒绝前导零。`05` 读作 5，因此 a′“`05` 不过时”成立；<br>⑪ **修订（TL 裁定）**：BondValuation 路由预算改为 +45,056 B，另加 `--chunk assets/BondValuation.css=+20480`。原因：自 #1120 / D1276 起每个懒加载路由的合计都含共享入口 shell-contract-entry（27,101 B），页面本身约 17 KB；通则见 D1287 | 场景 | 本书；`FAMA-71-evidence/`；[S75](S75.md) ②；FAMA-70（D1278）；D1280 ②；D990；D1253 |
