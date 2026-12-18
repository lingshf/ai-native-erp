# FAMA-72 股票价值评估：零增长与固定增长（MA-31）

- 来源：[S75](S75.md) 有序 Backlog ③（D1283）；设计决定 **D1290**（TL 指定编号；本书设计由 PO 决定）。
- **排期**：开发位 2（be70d5a7），接 ② MA-30（#1133 已合并为 `5dea266`）之后，串行（`S75.md:52`）。
- 基线：main `5dea266`（S75 ①② 已合并）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。本书写作时 main 已到 `e3c8386`（#1136，S75 ④）：它只改 FAMA-70 文件，并在 `scripts/test-shard-weights.json` 中加一行（末键 `:1088` → `:1089`）；本书引用的其余行号在 `e3c8386` 上不变。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（S75.md“现状”：距硬上限 28,436 B，② 用去 ≤ 100 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-72-stock-valuation.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-31” / “Load teaching sample MA-31”。
- **结构照 FAMA-71**：见 [FAMA-71 任务书](FAMA-71-bond-valuation.md)（MA-30 债券价值评估，同章、同组、同子组）与 `5dea266` 上它的实现。**凡本文没写的做法，一律照 FAMA-71 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。登记顺序：`bondValuation` 是 `5dea266` 上各登记处的末项，本项一律追加在它之后。
- **与 FAMA-71 的主要不同**：
  - **4 个字段**：最近一期每股股利、股利增长率、必要报酬率、市场价格；都是金额或百分比，没有整数字段（全部 `inputMode="decimal"`）。
  - **有整组规则** `growth_not_below_return`（必要报酬率须高于增长率，固定增长模型的适用条件），照 FAMA-70（MA-29）的整组规则：HTTP 200 与 `invalid`、✦ 以“不在本页范围”阻断（见“输入”）。字段阻断仍按 D1280 ② 点名第一个字段（照 FA-36 与 MA-30）。
  - 计算只有一个分数，不需要幂运算；V 由**精确的** D1 计算、只舍入一次（见“计算”）。
  - 两个论断 `growth`（零增长 / 固定增长）× `decision`（值得 / 不值得 / 无差别），**6 格全部可达**，每格都有固定用例。

## 来由

- **难点**：股票价值评估是 CPA《财务成本管理》“债券、股票价值评估”章的第二个计算。学生常错在四处：
  1. 固定增长模型的分子用本期股利 D0，而不是下一年股利 D1 = D0 × (1 + g)；
  2. 分母用必要报酬率本身，而不是必要报酬率与增长率之差；
  3. 在增长率不低于必要报酬率时照套公式，得到负数或无穷大的“价值”；
  4. 不知道零增长是固定增长在 g = 0 时的特例（V = D / rs）。
- **现状缺口**（`5dea266` 上实跑）：
  - P1：`git grep -n -I -e "stock-valuation" -e "stockValuation" -e "StockValuation" -e '"sv\.' -e "/management/stock" 5dea266 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-31" -e "ma31" -e "FAMA-72" 5dea266 -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - P1′：`git grep -n -I -e "股票价值" 5dea266 -- packages scripts docs/user` 有 9 行，都不是实现：8 行是 MA-30 的章名“债券、股票价值评估”（`ma30-bond-valuation.ts:70`、`demo-textbook.test.ts:243`、`textbook-sample-ma30-gui.slow.test.ts:3`、`:43`、`:47`、`docs/user/teaching-samples.md:93`、`:163`、`docs/user/ui-guide.md:226`）；1 行是债券页的“不说”正则 `packages/web/test/bond-valuation-claims.test.tsx:60`（债券页不得说“股票价值”）。本项**不改**该正则：它只检查债券页的显示文字。
  - P2：✦ 范围 91 个（`git --no-pager grep -c "kind: z.literal(" 5dea266 -- packages/core/src/contracts/ai-interpret.ts`），导航 87 个入口（`git --no-pager grep -c "{ to: " 5dea266 -- packages/web/src/app/navigation.ts`），样例 66 个（`packages/infra/test/http/demo-textbook.test.ts:182`）。
- **与已有页面的区别**：
  - MA-28 股利政策（`/management/dividend-policy`，`navigation.ts:151`）决定公司**发多少**股利；本页站在**投资者**一方，用股利估算股票值多少钱。两页不共用计算代码。
  - MA-30 债券价值评估（`/management/bond-valuation`，`navigation.ts:153`）同章同组，估的是债券；本页只追加，不改它。
  - MA-23 加权平均资本成本（`/management/cost-of-capital`）用股利增长模型**反推**股权资本成本（D1 / P0 + g，`docs/user/management-accounting.md:276`）；本页是**正向**估值，给定 rs 求 V，不算资本成本，也不算预期报酬率。

## 设计

### 口径（页面固定说明）

- 本页只评估**股利零增长或每年按固定比率增长**、永续持有的普通股，估值时点为刚发放完最近一期股利之后。
- **股票价值** V = 未来各年股利按必要报酬率折成的现值之和。股利每年按 g 固定增长且 rs > g 时，V = D1 / (rs − g)，其中 D1 = D0 × (1 + g)；g = 0 时 V = D0 / rs（零增长，同一公式的特例）。
- **必要报酬率** rs 是投资者要求的报酬率；**值不值得购买**比较 V 与市场价格 P。
- 不考虑交易费用与税收；不计算预期报酬率；不处理负增长与两阶段增长。

### 输入

| 键 | 中文标签 | 英文标签 | 缩写 | 取值 |
| --- | --- | --- | --- | --- |
| `dividend` | 最近一期每股股利 | Latest dividend per share | D0 | 0.01–999,999.99 |
| `growthRate` | 股利增长率（%） | Dividend growth rate (%) | g | 0–50.00 |
| `requiredReturn` | 必要报酬率（%） | Required return (%) | rs | 0.01–100.00 |
| `price` | 市场价格 | Market price | P | 0.01–999,999,999.99 |

- 字段规则照 MA-30 `packages/core/src/contracts/bond-valuation-fields.ts`：20 字符上限（`:37`），先 `trim` 再查长度（`:39`），正则 `NUMBER`（`:42`，`/^-?\d+(?:\.\d{1,2})?$/u`，`-0` 读作 0、`-0.01` 为 `out_of_range`），百分之一解析导入 `hundredths`（`:2`，来自 `job-costing-field-rule.ts`）。错误顺序 `required` → `invalid` → `out_of_range`。`5%` 为 `invalid`（百分号不是数字的一部分）。
- **每股股利**下界 0.01：股利为 0 时股利模型无意义（价值为 0），不作为教学情形；上界 999,999.99 远高于教材取值，同时使 V 有界（见“宽度”）。
- **增长率**下界 0（本页不处理负增长，见“不在范围”），上界 50.00%：覆盖教材常见的 0–10% 并留余量。
- **必要报酬率**下界 0.01%（为 0 时零增长公式除以 0），上界 100.00%（同 MA-30 的折现率）。
- **市场价格**下界 0.01，上界同 MA-30 的金额字段。
- **4 个字段始终必填**（照 FAMA-70 D1278 ⑨ 的理由：空白与 0 含义不同）。
- **整组规则** `growth_not_below_return`：rs ≤ g 时违反（固定增长模型要求 rs > g）。**只在 4 个字段都有效时判定**；有字段问题时只报字段问题（用例 n4′）。违反时 `{ status: "invalid", issues: [{ path: [], code: "growth_not_below_return" }] }`；页面结果区只显示规则文案“股利增长率不低于必要报酬率，固定增长模型不适用” / “The growth rate is not below the required return, so the constant-growth model does not apply”，不显示旧结果；✦ 为 `blocked`，原因 `sv.outOfScope`；HTTP 解读请求 200 与 `invalid`，模型调用 0 次。全部照 MA-29：规则码类型与规则函数 `packages/core/src/contracts/funding-need-forecast-calc.ts:13`、`:45`–`:48`，解读拒绝 `packages/core/src/application/ai-interpret-scopes/funding-need-forecast.ts:56`，页面原因 `packages/web/src/funding-need-forecast/FundingNeedForecast.tsx:65`–`:74`。rs 恰比 g 高 0.01% 时合法（用例 f、t1、w1、n4″）。
  - 理由：①这是模型的适用条件，教材原文即要求 rs > g；②它使 rs − g ≥ 0.01%，从而 V 有界（见“宽度”）。

### 计算

以分为单位（整数分），g、rs 以万分之一为单位（R = 10,000），全部用 bigint：

```text
D1 = round(D0 × (R + g) / R)                      预计下一年每股股利
V  = round(D0 × (R + g) / (rs − g))               每股价值（由精确的 D1 计算，只舍入一次）
D  = V − P                                        价值减价格（带号）
round = 半分远离零（packages/core/src/contracts/exact-decimal.ts:5 的 roundedUnits；格式化用 :14 的 fixed）
```

- **V 不用已舍入的 D₁**：照 D1285 ③“只在最后舍入一次”。用例 t1（D0 0.01、g 50%、rs 50.01%）：精确 D1 = 0.015，V = 150.00；若先把 D1 舍为 0.02 再除，得 200.00。复算随机段 100,000 组中两种算法结果不同的有 **45,245** 组（g = 0 时 D1 = D0，从不不同；rs 与 g 越接近，出入越大）。
- **页面固定说明**加一句：“每股价值按精确的下一年股利计算；用表中已舍入的股利重算可能有出入。” / “The value per share uses the exact next-year dividend; recomputing from the rounded dividend in the table may differ.”
- **零增长**：g = 0 时 D1 = D0，V = round(D0 × R / rs)，即 D0 / rs，不另写分支。

### 样例 MA-31

甲公司拟购买乙公司股票：乙公司最近一期每股股利 2.00 元，预计以后每年按 5% 固定增长；甲公司要求的必要报酬率 10%；股票当前市场价格每股 40.00 元（自编，仿教材例题风格；参考 CPA《财务成本管理》“债券、股票价值评估”章）。

| 项目 | 值 |
| --- | --- |
| D0 / g / rs / P | 2.00 / 5.00% / 10.00% / 40.00 |
| D₁ 预计下一年每股股利 | 2.10 |
| V 每股价值 | 42.00 |
| D 价值减价格 | 2.00 |
| 论断 | 固定增长；值得购买 |

### 对照用例

| 用例 | 改动（其余同样例） | D1 / V / D | 论断 growth；decision |
| --- | --- | --- | --- |
| a | g = 0 | 2.00 / 20.00 / −20.00 | 零增长；不值得 |
| b | P = 42 | 2.10 / 42.00 / 0.00 | 固定增长；无差别 |
| c | g = 0、P = 20 | 2.00 / 20.00 / 0.00 | 零增长；无差别 |
| d | g = 0、P = 15 | 2.00 / 20.00 / 5.00 | 零增长；值得 |
| e | rs = 12 | 2.10 / 30.00 / −10.00 | 固定增长；不值得 |
| f | g = 9.99（rs − g = 0.01%） | 2.20 / 21,998.00 / 21,958.00 | 固定增长；值得 |
| t1 | D0 = 0.01、g = 50、rs = 50.01、P = 0.01 | 0.02 / 150.00 / 149.99 | 固定增长；值得（D1 恰为半分，进位；V 用精确 D1，不是 200.00） |
| t2 | D0 = 0.01、g = 0、rs = 40、P = 0.03 | 0.01 / 0.03 / 0.00 | 零增长；无差别（V 恰为 2.5 分，进位） |
| w1 | D0 = 999,999.99、g = 50、rs = 50.01、P = 0.01 | 1,499,999.99 / 14,999,999,850.00 / 14,999,999,849.99 | 固定增长；值得 |
| w2 | D0 = 0.01、g = 0、rs = 100、P = 999,999,999.99 | 0.01 / 0.01 / −999,999,999.98 | 零增长；不值得 |
| n1 | D0 清空 | `required`，无结果 | — |
| n2 | D0 = 0；或 D0 = 1000000；或 g = −0.01；或 g = 50.01；或 rs = 0；或 rs = 100.01；或 P = 0 | `out_of_range`，无结果 | — |
| n2′ | g = −0 | 合法，读作 0（同用例 a） | — |
| n3 | D0 = 2.001；或 g = `5%`；或 21 字符 | `invalid`，无结果 | — |
| n3′ | 线上多一个键、少一个键或附带 `result` | 400，模型调用 0 次 | — |
| n4 | g = 10（rs = g）；或 g = 12（rs < g） | 整组规则 `growth_not_below_return`，无结果；✦ `blocked`（不在本页范围）；HTTP 200 与 `invalid` | — |
| n4′ | g = 12 且 P 清空 | 只报 `price` 的 `required`，不判整组规则 | — |
| n4″ | g = 50、rs = 50.01 | 合法（rs 恰比 g 高 0.01%） | 同 t1 的格 |

- 半分规则：t1 证 D1 的半分进位，t2 证 V 的半分进位。
- 脚本另有一条“先 trim 再查长度”：P 为前 5 个空格、`40`、后 15 个空格（共 22 字符）合法（同 MA-30 `bond-valuation-fields.ts:39` 的 `trim`）。

### 宽度

- 字段界 ⇒ D0 ≤ D1 ≤ 1.5 × D0；rs − g ≥ 0.01% ⇒ V ≤ D0 × 1.5 / 0.0001 = 15,000 × D0；V ≥ D0（rs − g ≤ 100%，(1 + g) ≥ 1）。
- 最宽值：V `14,999,999,850.00` 与 D `14,999,999,849.99`（w1），均 **17 字符**；D 的下界 `-999,999,999.98`（w2）15 字符；D1 至多 `1,499,999.99`（12 字符）。与 MA-29、MA-30 相同，结果表金额列按 17 字符设计。
- 复算随机段（种子 72，100,000 组，含边界值）所有行都在各自的界内（“rows out of bounds: 0”），V 从不低于 D0（“V below D0: 0”）。

### 论断清单（规则 19、23、27、31）

- `growth`：`zero`（g = 0）/ `constant`（g > 0）。`-0` 读作 0，因此为 `zero`。
- `decision`：`worth`（V > P）/ `notWorth`（V < P）/ `equal`（V = P）。
- 分支格（复算随机段种子 72 见证 **6 / 6**，且每格都有固定用例）：

  | growth \ decision | worth | notWorth | equal |
  | --- | --- | --- | --- |
  | zero | d | a、w2 | c、t2 |
  | constant | 样例、f、t1、w1 | e | b |

- **三端措辞**（页面 Claim、演示回答、AI 指令同义）：
  - 说：最近一期股利与预计下一年股利；零增长或固定增长模型；股票价值等于下一年股利除以必要报酬率与增长率之差（零增长时为股利除以必要报酬率）；与市场价格比较的值不值得购买及差额。
  - 不说：债券价值（MA-30）；两阶段增长、非固定增长、负增长；预期报酬率、期望报酬率、内部收益率；优先股；市盈率；“增长率高所以值得买”这类把增长与投资决策因果相连的句子；交易费用与税收。
- **单一判定**：两个论断只在 contracts 子路径 `stock-valuation-claims.ts` 判定；页面、演示、应用层都调用它（规则 31）。`packages/web/src` 中不出现 `stockValuationClaims(`。
- **Claim 渲染清单**（D1253 ②；句子在 `stock-valuation-claim-text.ts`，照 `bond-valuation-claim-text.ts`）。下表即复算 D990 段计长度的原文：

  | 分支 | 中文 | 英文 |
  | --- | --- | --- |
  | growth = zero | 股利不增长，按零增长模型，股票价值 {V} 等于每年股利除以必要报酬率 {rs}%。 | Dividends do not grow, so under the zero-growth model the share's value of {V} is the yearly dividend divided by the required return of {rs}%. |
  | growth = constant | 股利每年按 {g}% 固定增长，按固定增长模型，股票价值 {V} 等于下一年股利除以必要报酬率 {rs}% 与增长率之差。 | Dividends grow at {g}% a year, so under the constant-growth model the share's value of {V} is next year's dividend divided by the required return of {rs}% less the growth rate. |
  | decision = worth | 股票价值比市场价格 {P} 高 {D}，按本页口径值得购买。 | The value is {D} above the market price of {P}, so on this page's basis the share is worth buying. |
  | decision = notWorth | 股票价值比市场价格 {P} 低 {D}，按本页口径不值得购买。 | The value is {D} below the market price of {P}, so on this page's basis the share is not worth buying. |
  | decision = equal | 股票价值等于市场价格 {P}，按本页口径买与不买无差别。 | The value equals the market price of {P}, so on this page's basis buying makes no difference. |

  {D} 用页面金额格式的**绝对值**（方向由“高 / 低”表达）；{g}、{rs} 为规范到 2 位小数的百分数；其余占位恒非负。
- **中英教学段**（教学开关开时追加，3 句，逐句同义）：

  | # | 中文 | 英文 |
  | --- | --- | --- |
  | 1 | 股票价值等于未来各年股利按必要报酬率折成的现值之和。 | A share's value is the present value, at the required return, of all its future dividends. |
  | 2 | 股利每年按固定比率增长且增长率低于必要报酬率时，股票价值等于下一年股利除以两者之差；增长率为零时，等于每年股利除以必要报酬率。 | When dividends grow at a constant rate below the required return, the value is next year's dividend divided by the difference; with zero growth it is the yearly dividend divided by the required return. |
  | 3 | 股票价值高于市场价格时值得购买，低于市场价格时不值得购买。 | The share is worth buying when its value is above the market price, and not when it is below. |

### 结果 JSON 与 ✦ `stockValuation`

- **新范围** `stockValuation`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `bondValuation`（`:382`–`:386`，`kind` 在 `:384`，数组在 `:387` 结束）之后。本项合并后 `kind: z.literal(` **92** 项。回答上限 `:397` 为 1200 字符。
- **线上 `input`**：`core/src/contracts/stock-valuation-schema.ts`，恰好 4 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次（照 MA-29，见“输入”）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 4 键：`nextDividend`（D1）、`shareValue`（V）、`valueLessPrice`（D，带号），都为 `fixed(cents, 2)` 字符串；`claims`（恰好 2 键）。D0、g、rs、P 只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-stock-valuation.ts`，照 `packages/infra/src/demo-ai-bond-valuation.ts`）：开头句同 MA-30（该文件 `:16`–`:19`）；正文 = 事实句 + 两条 Claim（调用 claim-text，同页面）+ 明细句；教学开关开时由 `demo-ai-interpret.ts` 追加 `"\n\n" + 原理段`。金额用 `demoAmount`；输入原文照 MA-30 的 `typed`（`demo-ai-bond-valuation.ts:22`–`:23`），百分比规范到 2 位小数。
  - 事实句：中文“最近一期每股股利 {D0}，股利增长率 {g}%，必要报酬率 {rs}%，市场价格 {P}。”；英文“Latest dividend per share {D0}, dividend growth rate {g}%, required return {rs}%, market price {P}.”
  - 明细句：中文“预计下一年每股股利 {D1}。”；英文“Expected dividend per share next year {D1}.”
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”
  - 样例（教学开 · 中文，332 字符）：`演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。最近一期每股股利 2.00，股利增长率 5.00%，必要报酬率 10.00%，市场价格 40.00。股利每年按 5.00% 固定增长，按固定增长模型，股票价值 42.00 等于下一年股利除以必要报酬率 10.00% 与增长率之差。股票价值比市场价格 40.00 高 2.00，按本页口径值得购买。预计下一年每股股利 2.10。` + `\n\n` + 原理段。英文 + 原理 954 字符。
- **D990**：
  - 登记照 MA-30：`packages/infra/test/support/demo-answer-search-scopes.ts` 的导入（`:125`–`:127`）、论断函数（`:265` 起）、条目（`:469`–`:472`，数组在 `:473` 结束）各自末项之后追加；拆分 `slow` 清单（`:517` 的 `"bondValuation"`，清单在 `:518` 结束）按规则 37 实测决定是否加入。长度守护进入 `packages/infra/test/support/demo-answer-cases.ts`（导入 `:60`、展开 `:132`，数组在 `:142` 结束），新文件 `demo-answer-cases-stock-valuation.ts`（照 `demo-answer-cases-bond-valuation.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–f、t1、t2、w1、w2；断言覆盖 6 个分支。
  - **结构上界**：6 个分支 × 中英 × 教学开关，每个占位取最宽合法值（V、|D| 17 字符；D0 `999,999.99`；D1 `1,499,999.99`；P `999,999,999.99`；g `50.00`；rs `100.00`）：中文 257 / 中文 + 原理 394 / 英文 578 / **英文 + 原理 1,019**；最宽分支中英都是 `constant × notWorth`；上限 1200，余量 181。四个上界写成精确断言（照 FAMA-71 验收 #6）。合法实测最大长度在 PR 中与结构上界分列。
- **登记**（都在 `bondValuation` 的对应行之后追加；开工时在实际 base 上重验）：

  | 文件 | `5dea266` 上 MA-30 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:70`、注释 `:205`、严格范围 `:347`（数组 `:348` 结束） |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:53`、`:115` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:121`、`:329` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:137`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:102` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:102`、`:232`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:150` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:82`、分派 `:208` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:57`、`:124`、`:190` |
  | `docs/user/ai.md` | MA-30 行 `:105` 之后加一行（写明整组规则的 200 与 `invalid`）；范围总数写合并时实测值（预期 92） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/stock-valuation/StockValuation.tsx`（文件拆分照 `web/src/bond-valuation/`：`-form`、`-inputs`、`-result`、`-labels`、`-labels-en`、`use-stock-valuation`、`.css`）：输入区一组“股利与市场”（“Dividends and market”），字段顺序 D0、g、rs、P。结果区一张两列表“股票价值评估”（项目 / 金额），4 行，表头注明“负数表示价值低于价格”：

  | # | 中文 | 英文 | 值 |
  | --- | --- | --- | --- |
  | 1 | 预计下一年每股股利 | Expected dividend next year | D1 |
  | 2 | 每股价值 | Value per share | V |
  | 3 | 减：市场价格 | Less: market price | P |
  | 4 | 价值减价格 | Value less price | D |

  表下论断句（先 `growth` 后 `decision`），再是固定说明（含“计算”中关于精确股利的一句）。整组规则违反时结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读股票价值评估” / “Interpret the stock valuation”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。输入不完整、有误或整组规则不满足时用共享 `blocked=` 传原因，**不手写 `disabled`**。原因函数合并两个先例：

  ```text
  sv.pending（解读中） → 有结果则无原因 → 整组规则违反则 sv.outOfScope → firstFieldReason（sv.fixField / sv.missingField）
  ```

  前两步与第 4 步照 MA-30（`packages/web/src/bond-valuation/BondValuation.tsx:51`–`:54`、`:61` 起），第 3 步照 MA-29（`FundingNeedForecast.tsx:72`）。文案：

  | 键 | 中文 | 英文 |
  | --- | --- | --- |
  | `sv.pending` | `正在解读。` | `Interpreting.` |
  | `sv.outOfScope` | `不在本页范围，先修改输入` | `Outside this page; change the inputs first` |
  | `sv.fixField` | `先修正“{field}”。` | `Fix “{field}” first.` |
  | `sv.missingField` | `还缺“{field}”，填完全部输入即显示结果。` | `“{field}” is missing; fill in every input to see the result.` |
  | `sv.rule.growth_not_below_return` | `股利增长率不低于必要报酬率，固定增长模型不适用` | `The growth rate is not below the required return, so the constant-growth model does not apply` |

  `sv.pending`、`sv.fixField`、`sv.missingField` 逐字照 MA-30（`bond-valuation-labels.ts:31`–`:33`、`bond-valuation-labels-en.ts:29`–`:31`）；`sv.outOfScope` 逐字照 MA-29（`funding-need-forecast-labels.ts:39`、`-en.ts:34`）。英文用弯引号 U+201C / U+201D。`{field}` 取该字段的标签键 `sv.<字段键>`。
- **`firstFieldReason`**：`5dea266` 上已有 3 份逐字副本（FA-36、外币报表折算、MA-30），抽取为共享 helper 已记为 Backlog 24（#1133 评审 N2，TL 分配）。开工时 base 上若已有共享 helper，本页直接用；否则写第 4 份副本，PR 写明计入 Backlog 24，**不阻塞**。
- **换公司重置**：`panel` 与 `opened` 用共享 `useResetOnCompanyChange`（`packages/web/src/ui/use-reset-on-company-change.ts:9`，MA-30 用法见 `BondValuation.tsx:87`）；自有延迟加载往返用例 `packages/web/test/stock-valuation-loading.test.tsx`，照 `bond-valuation-loading.test.tsx`；不在共享矩阵加行。
- **让回答过时的入口**：4 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-31`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 4 个字段的有效性 + 有效字段的规范值（D1280 ③：每次渲染只算一次字段问题）。
  - **a′ 行**：g 由 `5` 改为 `5.001` → 过时（`invalid`）；改为 `5.0` 或 `05` → 不过时；g 由 `0` 改为 `-0` → 不过时。
  - **合法修改**：g 改为 0（用例 a）→ `growth` 由 `constant` 变为 `zero`、`decision` 变为 `notWorth`；P 改为 42（用例 b）→ `decision` 变为 `equal`。
  - **整组规则**：g 改为 10（n4）→ 结果区只显示规则文案，✦ `blocked`、原因 `sv.outOfScope`；面板打开时发生则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 D0：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“最近一期每股股利”。
- **规则 24、26**：字段集合固定。
- **Tab 顺序**：D0、g、rs、P、“载入教学样例 MA-31”、✦，由组件测试断言。
- **输入方式**：4 个字段都不可为负，全部 `inputMode="decimal"`（D1280 ①；对照 `bond-valuation-inputs.tsx:38`）。
- **规则 28 布局**：照 MA-30；金额列按 17 字符验证。
- **红绿主题**：负数 D 用强调色，同时有负号；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-71“D1253 自查”的冷路径与已加载路径；清空的字段改为 D0。
- **窄屏**：390 px，中、英各一次，用 w1、w2、n3（g = `5%`）与 n4（g = 10）。最宽合法值 `14,999,999,850.00`（17 字符）。量测项照 FAMA-71：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Expected dividend next year”，最长字段标签 “Latest dividend per share”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“股利增长率（%）”。”、n4 量规则文案与“不在本页范围，先修改输入”在 ✦ `title` 与页面说明中一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma31-gui.slow.test.ts`（照 `textbook-sample-ma30-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节“债券、股票价值评估”组的 MA-31 行（同组第 2 行，在 MA-30 之后）“打开”；落在 `#/management/stock-valuation`，4 个字段已填好，地址里已没有 `sample`。
  2. 结果表 4 行与样例逐值相符，论断句为“固定增长；值得购买”的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **42.00、2.00、2.10**，含 `constant` 与 `worth` 两句原文；Esc 关闭，焦点回 ✦。
  4. **可见的阻断**：g 改为 10：结果区只显示规则文案；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。g 改回 5、清空 D0：原因变为“还缺“最近一期每股股利”……”。
  5. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma31.ts`（照 `textbook-walkthrough-ma30.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa30` 导出（`:60`）之后导出 `walkMa31`；在用例 `walkthrough-ma-4` 中 `walkMa30` 调用（`:210`）之后调用，标题（`:203`）“MA-25 to MA-30” 改为 “MA-25 to MA-31”；文件头 FAMA-71 说明行（`:14`）之后、拆分说明（`:15`）之前加一行 FAMA-72 说明。该用例超过 60 s 时按 D1134 拆分（在 MA-29 / MA-30 之间另起 `walkthrough-ma-5`，并在 `:16` 之后补一行拆分说明）。步骤（只用键盘）：打开 MA-31 → 核对 4 个结果 → ✦ 回答 → g 改为 0（a，零增长、不值得）→ P 改为 20（c，无差别）→ g 改为 12（n4，规则文案）→ 清空 D0。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红、n4 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s75-stock-valuation.test.ts`，照 `ai-interpret-ma-s75-bond-valuation.test.ts`）：样例、a–f、t1、t2 得到完整回答且只含对应取值的说法；n1–n3′ → 400，n4 → 200 与 `invalid`，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma31-stock-valuation.test.ts`，照 `ma30-bond-valuation.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `5dea266` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | “股票价值”的已有命中都不是实现；本项加入实现后逐条分类 | 9（PR 在 head 上重跑并分类） |
| P3 | `git grep -n -I -e "toHaveLength(66)" -e "样例共 66" -e "66 行" -e "目录 66" <rev> -- packages docs/user scripts` | 样例数 66 → 67，逐条分类 | PR 在实际 base 上重跑，逐条回应（预期 `demo-textbook.test.ts:182` 改；`docs/user/teaching-samples.md:93`、`:96` 与 `docs/user/ui-guide.md:226` 是 FAMA-71 的历史行，不改，另加本项新行） |
| P4 | `git grep -n -I -e "bond-valuation" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 MA 末项（MA-30）与导航位置 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-30" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查标题 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `5dea266` | 本项合并后 | 位置 / 命令 |
  | --- | --- | --- | --- |
  | 样例 | 66（MA 30） | **67**（MA 31） | `demo-textbook.test.ts:182`；契约上限 `.max(100)` 不触及 |
  | MA 分组数 | 17 | 17（并入“债券、股票价值评估”组） | `demo-textbook.test.ts:255` `["MA", 30, 17]` → `["MA", 31, 17]`；FA `:254` 不变；分组表 `:243` 改为 `["MA", "债券、股票价值评估", ["MA-30", "MA-31"]]` |
  | ✦ 范围 | 91 | **92** | 见 P2 命令 |
  | 导航 | 87 | **88** | 见 P2 命令 |
  | 迁移 | 039 | 039 | — |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateStockValuation(" -e "stockValuationClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`stockValuationClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划” → “股票价值评估”页（债券价值评估之后），结果区标题旁一个 ✦“解读股票价值评估”。4 个字段有效且满足 rs > g 时可按；按下后面板先念页面上实际填的 4 个数，再给两条论断：估值模型（样例“股利每年按 5.00% 固定增长，按固定增长模型，股票价值 42.00 等于……”）与投资决策（“股票价值比市场价格 40.00 高 2.00，按本页口径值得购买”），再念预计下一年每股股利 2.10；教学开关开时追加 3 句原理。公司页样例目录的 MA-31 行可直达本页（`?sample=MA-31`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时，✦ 用共享 `blocked=` 传原因，**点名第一个出问题的字段**（D1280 ②）；增长率不低于必要报酬率时原因为“不在本页范围，先修改输入”，结果区同时显示规则文案。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 4 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `stock-valuation-claim-text.ts` 的同一组句子（规则 31），判定只在 `stock-valuation-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；`blocked=` 页面多 1 个，且是第一个同时带“点名字段”与“不在本页范围”两类阻断进 E2E 的教学样例。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、组标题、4 个字段标签、结果表列头与 4 个行标签、阻断说明、规则文案、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 英文（17 字符）与 n4 英文规则文案上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、结果表首行用 `expectInView` 断言；样例与 w1 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），附在 PR；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/stock-valuation` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,019 ≤ 1200（余量 181）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 4 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma31.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化用 `roundedUnits` / `fixed`；百分之一解析导入 `hundredths`（`job-costing-field-rule.ts:6`），不另写；字段文件只写本页的范围表与整组规则；`firstFieldReason` 见“入口、状态与键盘”（Backlog 24，不阻塞） | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" <head> -- packages` 前后对比（不增加） |
| 命名 | 标识符前缀 `stockValuation`（类型 `StockValuation*`），文件与目录 `stock-valuation*`；页面文案键前缀 `sv.`，导航键 `shell.stockValuation`（由路径推出，`navigation.ts:5`）；字段键用上表英文业务名，不用 `d0`、`g`、`rs` 缩写；规则码 `growth_not_below_return` | 组件测试断言 `sv.*` 中英键集合相同 |
| 精确计算 | 价值计算只在 calc 文件一处，用 bigint，不出现 `Math.pow`、`**` 作用于 number、`toFixed` | 评审检查；PR 附 `git grep -n -E "Math\.pow|toFixed" <head> -- packages/core/src/contracts/stock-valuation*` 为 0 行 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/stock-valuation/`；契约 `core/src/contracts/stock-valuation*.ts`（`stock-valuation`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/stock-valuation.ts` 与 `ai-interpret-scopes/stock-valuation.ts`；演示 `infra/src/demo-ai-stock-valuation.ts`；标签 `web/src/ai-interpret/interpret-labels-stock-valuation.ts`；样例 `core/src/textbook/ma31-stock-valuation.ts`、`ma31-stock-valuation-contrasts.ts`、`stock-valuation-types.ts`、`figures-ma31.ts`；D990 用例文件、E2E、走查、HTTP、场景与页面测试。
- **教材共享面**：每处都在 MA-30 之后追加：
  - `packages/core/src/textbook/catalogue.ts`：路由联合中 FAMA-71 注释与 `| "/management/bond-valuation"`（`:107`–`:108`）之后加 `// FAMA-72 (D1290): MA-31 alone; appended after MA-30.` 与新路由；ID 顺序表 `"MA-30"`（`:206`）之后、`"FA-29"`（`:207`）之前加 `"MA-31"`。
  - `packages/core/src/textbook/catalogue-ma.ts`：figures 导入 `:25`、ma30 导入 `:66`、条目 `:205`–`:210`（数组在 `:211` 结束）——各在其后追加。`references` 用 `{ book: "cpa-caiwu-chengben", chapters: ["债券、股票价值评估"] }`（与 `ma30-bond-valuation.ts:70` 逐字相同），**并入 MA-30 所在组**，MA 组数仍为 17，以 `textbookSampleGroups` 实际输出为准。
  - `packages/core/src/textbook/index.ts`：MA-30 导出块 `:428`–`:440` 之后加 MA-31 块。
  - `packages/core/src/contracts/demo-textbook.ts`：FAMA-71 注释与路由（`:114`–`:115`）之后加 FAMA-72 注释与 `"/management/stock-valuation"`。
  - `packages/web/src/app/routes.ts`：`:85`（bond-valuation）之后；`packages/web/src/app/lazy-pages.ts`：BondValuation（`:166`）之后加 `StockValuation` 一行。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/management/stock-valuation" }`，在“预算与规划”子组（`shell.nav.budgeting`，`:140`）的 `/management/bond-valuation`（`:153`）之后、子组链接表结束（`:154`）之前。
  - `packages/web/src/ui/labels.ts`：`shell.stockValuation` 加在中文 `shell.bondValuation`（`:118`）与英文（`:269`）之后，值为“股票价值评估” / “Stock valuation”。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 中 “MA-30” 之后加 “MA-31”；路由表 `:160` 之后加 `["MA-31", "/management/stock-valuation"]`；样例数 `:182` 改为 67；分组表 `:243` 改为 `["MA", "债券、股票价值评估", ["MA-30", "MA-31"]]`；分节计数 `:255` 改为 `["MA", 31, 17]`；来源表 `:462` 之后加 `["MA-31", "/management/stock-valuation", "/management/stock", "FAMA-72"]`（第 3 列照 MA-30 行的写法，开工时核对）。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-71 行（`:93`）之后加“FAMA-72 起样例共 67 个”行（写明 MA-31 并入“债券、股票价值评估”组，MA 组数仍为 17），在 `:96` 之后加“FAMA-72 起公司页有 67 行样例目录”行，表格在 MA-30 行（`:163`）之后加 MA-31 行；`docs/user/ui-guide.md` 在 `:226` 之后加一行；`docs/user/management-accounting.md` 在债券价值评估节（`:241` 起）之后、`## 高低点法`（`:251`）之前加 `## 股票价值评估 \`#/management/stock-valuation\``，照债券节写输入、整组规则、教学样例与对照（a、b、n4）。
- **共用文件**（只追加）：“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、MA 走查慢测、`docs/user/ai.md`；contracts 子路径三处登记，各在 bond-valuation 之后：`packages/core/package.json`（`:180`–`:182`，`./textbook` 在 `:183`，之前追加）、`scripts/check-boundaries-data.mjs`（`:224`–`:226` 与 `:390`–`:392` 之后）、`packages/core/test/package-exports.test.ts`（`:183`–`:185` 之后，数组在 `:186` 结束）；新子路径为 `stock-valuation`、`stock-valuation-claims`、`stock-valuation-schema`。
  - 导航与路由基线：`packages/web/test/App.test.tsx` “预算与规划”子组列表中 `shell.bondValuation`（`:541`）之后加一行（列表在 `:542` 结束）；`packages/web/test/app-route-table-baseline.ts` 路由表在 FAMA-71 项（`:380`–`:387`）之后加一项，导航表在 bondValuation 项（`:827`–`:833`）之后、`shell.cvp`（`:834`）之前加一项。
  - `scripts/test-shard-weights.json`：只在文件末尾另起本项新测试文件的键（`5dea266` 上末键在 `:1088`，文件在 `:1089` 结束；`e3c8386` 上各加 1）；MA 走查键只由本项按实测更新。权重取值按 D1282 v6 的口径（`vitest.json` 中该 suite 的 endTime − startTime 取整，与 `fileWeights` 相同）。
- **与 S75 ④⑤**：④ 已合并（`e3c8386`）；⑤（D1289）只改已有页面的 `inputMode`，不碰本项文件，唯一共用的是 `scripts/test-shard-weights.json`，后合并者 rebase。本页字段都不可为负，不进 ⑤ 的清单，也不进 Backlog 25。
- **不改**：`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；已有页面（含 MA-28 股利政策、MA-30 债券价值评估、加权平均资本成本）；`bond-valuation-claims.test.tsx:60` 的“不说”正则；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–f、t1、t2、w1、w2 的 3 个结果与 2 个论断逐值相符；恒等式 D = V − P；V 由精确 D1 计算（t1 为 150.00，不是 200.00）；D0 ≤ D1 ≤ 1.5 × D0（勘误，#1140 评审 N1：此为精确 D₁，见 :116；显示的 D₁ 是精确 D0 ×（1 + g）四舍五入到分，D0 的分数为奇数时 1.5 × D0 不是整分，所以显示值最多为 1.5 × D0 + ½ 分，例 D0 0.27，精确 0.405，显示 0.41；V 的两个界都是整分，不需要余量）、D0 ≤ V ≤ 15,000 × D0（性质测试，固定种子） | 契约单测 |
| 2 | **字段与整组规则**：n1–n4″ 照上表；先 trim 再查长度；g = `-0` 读作 0；`5%` 为 `invalid`；rs = g 与 rs < g 为 `growth_not_below_return`，rs 比 g 高 0.01% 合法；有字段错误时不判整组规则；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `stock-valuation-claims.ts`；6 个格各有固定见证（见“论断清单”） | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单中英逐行对应 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 92 项；严格 4 键；字段错误 → 400、整组规则 → 200 与 `invalid`，模型调用均 0 次；白名单 4 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 6 个分支；结构上界精确断言（中 257 / 中 + 原理 394 / 英 578 / 英 + 原理 1,019）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、整组规则、第 i 行；Tab 顺序；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → `sv.outOfScope` → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**（照 D1285 ⑨ 的 TL 附加条件）：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 42.00、2.00、2.10，含 `constant` 与 `worth` 两句原文（“教学样例 E2E”步骤 3）；步骤 4 的“不在本页范围”与点名字段两类阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录 67 条、MA-31 并入“债券、股票价值评估”组、`["MA", 31, 17]`、顺序串、来源表、路由表、导航 88、用户文档同步；P1′、P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航与搜索**：“预算与规划”子组在债券价值评估之后新增一项；nav-search ±0 | App 测试、bundle 报告 |
| 12 | **走查慢测**：MA 走查步骤与 390 px 矩阵在 CI 通过；用例超过 60 s 时已按 D1134 拆分 | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、e、f、w1、n3、n4，确认“预计下一年每股股利”“每股价值”“零增长 / 固定增长”“值得购买”说法正确；f（g 9.99%、rs 10.00%）的每股价值 21,998.00 与样例 42.00 并列时，读者能从数值看出 g 接近 rs 时价值很大（页面不另写此句）；固定说明中“用已舍入股利重算可能有出入”可读；n4 规则文案与 ✦ 原因一致 | QA 回执 |
| 16 | **界面可读性 5 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；一次 bigint 乘除；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（首屏组成照 MA-30 实测）：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +100 B | 导航一项 + 路由登记 + 标签键 |
  | 新路由 `StockValuation.tsx`（route） | ≤ +45,056 B | 共享入口 shell-contract-entry 27,101 B + 本页 ≈ 17 KB；写法照 D1285 ⑪ 对 BondValuation 的修订与 D1287 通则（TL 已定，随 S74 评审与回顾的 docs PR 入库；该 PR 合并前以本行为准） |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身 |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行 |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +100 --route src/stock-valuation/StockValuation.tsx=+45056 --chunk src/stock-valuation/StockValuation.tsx=+20480 --chunk assets/StockValuation.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  CSS 键预期为 `assets/StockValuation.css`（同 MA-30 的 `assets/BondValuation.css`）；先不带预算跑一次读出准确键，不符时以实际键为准并在 PR 写明，再带预算跑；两次 run 链接贴进 PR。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、利率为万分之一）独立复算，只用标准库：

- 脚本与输出：[`FAMA-72-evidence/recompute-fama72.py`](FAMA-72-evidence/recompute-fama72.py) 与 `recompute-fama72.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-72-evidence/` 下运行 `python recompute-fama72.py > recompute-fama72.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(72)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例（含 t1 用已舍入 D1 的 200.00 对比）；n 系列字段规则、整组规则与严格键；随机段 100,000 组（rs > g）的界值、V ≥ D0、6 格见证、“用已舍入 D1 重算会不同”45,245 组；D990 结构上界与样例回答长度（中 + 原理 332、英 + 原理 954）。
- 随机段只证明可达格与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- **负增长**（g < 0）、**两阶段增长与非固定增长**（同章后续考点，若排期另立任务书）。
- 预期报酬率 rs = D1 / P + g 与股票的内部收益率；加权平均资本成本页已用该式反推资本成本，本页不重复。
- 优先股估值；市盈率等相对估值法；交易费用与税收。
- 读账、生成凭证、过账；迁移；MA-28 股利政策、MA-30 债券价值评估、加权平均资本成本页（不改）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1290 | FAMA-72 MA-31 股票价值评估（S75 ③）：<br>① **范围**：股利零增长或固定增长、永续持有的普通股；路由 `/management/stock-valuation`，导航在“预算与规划”子组债券价值评估之后，侧栏名“股票价值评估”；样例 MA-31（D0 2.00、g 5%、rs 10%、P 40.00；D₁ 2.10、V 42.00、D 2.00，固定增长、值得购买），并入 D1285 建的“债券、股票价值评估”组（MA 组数仍 17）；样例 66 → 67、范围 91 → 92、导航 87 → 88；不加迁移；<br>② **字段**：4 个，均必填，均不可为负（`inputMode="decimal"`）；D0 0.01–999,999.99，g 0–50.00%，rs 0.01–100.00%，P 0.01–999,999,999.99；字段规则照 MA-30（先 trim 再查 20 字符）；<br>③ **整组规则** `growth_not_below_return`（rs ≤ g 违反），只在字段都有效时判定，照 MA-29：页面只显示规则文案、✦ `sv.outOfScope`、HTTP 200 与 `invalid`、模型调用 0 次；<br>④ **计算**：bigint；D₁ = round(D0 × (1 + g))；V = round(D0 × (1 + g) / (rs − g)) 由精确 D₁ 只舍入一次（照 D1285 ③），页面说明“用已舍入股利重算可能有出入”；半分远离零；<br>⑤ **论断**：`growth`（zero / constant）× `decision`（worth / notWorth / equal），6 格全部可达且各有固定用例；<br>⑥ **✦ 阻断顺序**：pending → 有结果无原因 → `sv.outOfScope` → 点名第一个字段（D1280 ②，`sv.fixField` / `sv.missingField` 文案照 MA-30）；`firstFieldReason` 若无共享 helper 则写第 4 份副本，计入 Backlog 24，不阻塞；<br>⑦ **D990**：结构上界 中 257 / 中 + 原理 394 / 英 578 / 英 + 原理 1,019，余量 181；<br>⑧ **预算**：首屏 ≤ +100 B；新路由 route ≤ +45,056 B（共享入口 + 页面，照 D1285 ⑪ 与 D1287），route chunk 与 `assets/StockValuation.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；照 D1285 ⑨ 的 TL 附加条件，可见 ✦ 入口与 AI 解读写入验收（#9：E2E 打开 ✦ 得到引用 42.00、2.00、2.10 的回答）；<br>⑩ 不做负增长、两阶段增长、预期报酬率、优先股、市盈率 | 场景 | 本书；`FAMA-72-evidence/`；[S75](S75.md) ③；FAMA-71（D1285）；FAMA-70（D1278）；D1280 ②；D990；D1253 |
