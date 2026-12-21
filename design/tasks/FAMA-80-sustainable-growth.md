# FAMA-80 可持续增长率：期末权益口径与计划增长的差距（MA-36）

- 来源：[S79](S79.md) 有序 Backlog ②；设计决定 **D1316**（TL 分配编号；本书设计由 PO 决定）。样例号 MA-36；任务书号 FAMA-80（FAMA-79 为 S79 ① FA-39）。
- **排期**：一个开发位，与 ① [FAMA-79 企业合并](FAMA-79-business-combination.md)（FA-39）、③ B31（见 [S79](S79.md)）并行，冲突域见下。
- 基线：main `c21eced`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（本项 ≤ 150 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-80-sustainable-growth.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-36” / “Load teaching sample MA-36”。
- **结构照 [FAMA-78](FAMA-78-option-valuation.md)**（MA-35 期权价值评估，`packages/web/src/option-valuation/`），**整组规则照 [FAMA-75](FAMA-75-lessor-lease.md)**（FA-38 的 `term_exceeds_life` 与 `ll.outOfScope`）。**凡本文没写的做法，一律照 FAMA-78 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason` 与 `useSampleDeepLink`（D1298）。
- **登记顺序**：`optionValuation` 是 `c21eced` 上各登记处的末项。本项追加在 ① 的 `businessCombination` 之后；① 未合并时追加在 `optionValuation` 之后，① 后合并时由 ① 插在两者之间。最终顺序固定为 `optionValuation`、`businessCombination`、`sustainableGrowth`。
- **与 FAMA-78 的主要不同**：
  - **5 个字段**，全部 `decimal`，都是比率：3 个百分比、2 个倍数。
  - **有整组规则** `retained_roe_not_below_one`（权益净利率 × 利润留存率 ≥ 100%），处理全部照 FA-38 的 `term_exceeds_life`。
  - 计算用**精确分数**（bigint），每个显示值只舍入一次；**论断按精确值判断**，所以显示值相等时仍可能判为“超过”（用例 c′），页面固定说明写明。
  - **只有一个论断** `gap`，**三个取值**：`within`（不超过）、`retentionCloses`（只提高留存可以达到）、`retentionCannotClose`（只提高留存达不到）。第四种组合（不超过却需要更高留存率）数学上不可达，复算输出附证明。
  - 加入已有 MA 组“财务报表分析和财务预测”（与 MA-29 同组），MA 组数不变。

## 来由

- **难点**：CPA《财务成本管理》“财务报表分析和财务预测”章的可持续增长率。学生常错在五处：
  1. 混用期初与期末口径：期初权益口径是 ROE × b，期末权益口径是 ROE × b ÷（1 − ROE × b），两者不能混用；
  2. 把权益净利率当成销售净利率：ROE = 销售净利率 × 总资产周转次数 × 权益乘数；
  3. 只会算增长率，不会反推：计划增长率超过可持续增长率时，其他比率不变，所需利润留存率 = g′ ÷ [(1 + g′) × ROE]；
  4. 反推出的留存率超过 100% 时仍说“提高留存即可”：留存率最高 100%，此时只能提高经营效率、财务杠杆或增发新股；
  5. 把“显示相等”读成“不超过”：可持续增长率显示 8.70% 时，计划增长率 8.70% 仍略高于精确值。
- **现状缺口**（`c21eced` 上实跑）：
  - P1：`git grep -n -I -e "sustainable-growth" -e "sustainableGrowth" -e "SustainableGrowth" -e '"sg\.' c21eced -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-36" -e "ma36" -e "FAMA-80" c21eced -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - P1′：`git grep -n -I -e "可持续增长" -e "sustainable growth" c21eced -- packages scripts docs/user` 为 4 行，都是 MA-29 资金需要量预测的**禁用说法清单**（`packages/core/test/application/funding-need-forecast-interpret.test.ts:71`–`:72`、`packages/infra/test/support/demo-answer-cases-funding-need-forecast.ts:18`、`packages/web/test/funding-need-forecast-claims.test.tsx:67`）：MA-29 页面与回答不谈可持续增长。本项另立范围，**不改 MA-29 的禁用清单**，MA-29 的回答仍不得谈可持续增长。
  - P2：✦ 范围 97 个、导航 93 个入口、样例 73 个（命令同 [FAMA-79](FAMA-79-business-combination.md) P2）。
- **与已有页面的区别**：
  - FA-5 比率分析的杜邦块（`docs/user/ledger.md:52`）把**账上实际**的净资产收益率拆成三个因子；本页以用户填的比率为前提，往前推增长能力，不读账。
  - MA-29 资金需要量预测（`/management/funding-need-forecast`，`docs/user/management-accounting.md:242`）按销售百分比法算给定增长下的外部融资需要；本页算不增发新股时最大能增长多少，以及要达到计划增长需要多高的留存率。两页不共用页面代码，本项不改 MA-29。

## 设计

### 口径（页面固定说明）

- 本页按**期末权益口径**计算可持续增长率，并与计划增长率比较。
- **教学简化**（固定说明逐条写出）：
  1. 可持续增长的假设：不增发新股、不回购股票；销售净利率、总资产周转次数、权益乘数（财务政策）与利润留存率不变；
  2. 总资产周转次数与权益乘数都按**期末**余额计算；
  3. 反推的“所需利润留存率”只改留存率，其他三个比率不变；
  4. 各值按精确数计算后**各自**舍入到 2 位；比较按精确值进行，所以可持续增长率与计划增长率显示相同时，也可能判为“超过”；
  5. 权益净利率很小时可能显示 0.00%，精确值仍大于 0。
- 只计算，不读账，不生成凭证。

### 输入（5 个字段，都必填，都为 `decimal`）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| PM | `profitMargin` | 销售净利率（%） | Net profit margin (%) | 0.01–100.00 |
| AT | `assetTurnover` | 期末总资产周转次数 | Asset turnover (closing) | 0.01–100.00 |
| EM | `equityMultiplier` | 期末权益乘数 | Equity multiplier (closing) | 1.00–100.00 |
| b | `retentionRatio` | 利润留存率（%） | Retention ratio (%) | 0–100.00 |
| gp | `plannedGrowth` | 计划增长率（%） | Planned growth (%) | 0–100.00 |

- 最多 2 位小数；先 trim 再查长度（20 字符规则）；`-0` 为 `invalid`；字段规范化照 FAMA-78。
- **整组规则** `retained_roe_not_below_one`：PM × AT × EM × b ≥ 100% 时违反（期末口径的分母 1 − ROE × b 不为正，公式不适用）。**只在 5 个字段都有效时判定**；有字段问题时只报字段问题。违反时 `{ status: "invalid", issues: [{ path: [], code: "retained_roe_not_below_one" }] }`；页面结果区只显示规则文案“权益净利率 × 利润留存率不低于 100%，先修改输入” / “Return on equity × retention is at least 100%; change the inputs”，不显示旧结果；✦ 为 `blocked`，原因 `sg.outOfScope`；HTTP 解读请求 200 与 `invalid`，模型调用 0 次。全部照 FA-38 的 `term_exceeds_life`。用例 f′（b 99.99%）低一点即合法。

### 计算

百分比以万分之一、倍数以百分之一表示的整数输入；用 **bigint** 精确计算（中间积可到 10^16，超过 `Number.MAX_SAFE_INTEGER`），**舍入一律半分远离零**，每个显示值只舍入一次。记 R = PM × AT × EM（单位 10^-8），N = R × b（单位 10^-12）。

| 符号 | 项目 | 公式（精确） | 显示（百分数 2 位） |
| --- | --- | --- | --- |
| ROE | 权益净利率 | R ÷ 10^8 | round(R ÷ 10^4) 个万分之一 |
| g | 可持续增长率 | x ÷ (1 − x)，x = N ÷ 10^12 | round(N × 10^4 ÷ (10^12 − N)) |
| breq | 所需利润留存率 | gp ÷ [(1 + gp) × ROE] | round(gp × 10^12 ÷ ((10^4 + gp) × R))（gp 以万分之一计） |

- **论断 `gap`**（整数交叉相乘，不用显示值）：
  - `within`：gp × (10^12 − N) ≤ 10^4 × N（即 gp ≤ g，含相等）；
  - 否则 `retentionCloses`：gp × 10^8 ≤ (10^4 + gp) × R（即 breq ≤ 100%，含相等）；
  - 否则 `retentionCannotClose`。
- **不可达格**：gp ≤ g ⇒ gp ÷ (1 + gp) ≤ g ÷ (1 + g) = x ⇒ breq ≤ x ÷ ROE = b ≤ 100%；所以 `within` 时 breq ≤ b 必成立。复算随机段“不超过却需要更高留存率”0 行。
- `breq` 在三种取值下都显示：`within` 时它不超过当前留存率。

### 样例 MA-36

输入：PM 10%；AT 1.00；EM 2.00；b 40%；gp 12%。

| 项目 | 值 |
| --- | --- |
| 权益净利率 ROE | 20.00% |
| **可持续增长率 g** | **8.70%** |
| 所需利润留存率 breq | 53.57% |

论断：`gap = retentionCloses`。

### 对照用例

除注明外同样例。数字全部来自复算输出。

| # | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | gp 8 | g 8.70%；breq 37.04% | `within` |
| b | gp 50 | g 8.70%；breq **166.67%** | `retentionCannotClose` |
| c | b 100，gp 25 | ROE 20.00%；g 25.00%；breq 100.00% | `within`（gp = g，相等归不超过） |
| c′ | gp 8.70 | g 8.70%；breq 40.02% | `retentionCloses`（显示相等，精确 g = 2/23 ≈ 8.6957% 小于 8.70%） |
| d | gp 25 | g 8.70%；breq **100.00%** | `retentionCloses`（breq = 100% 归可以达到） |
| e | b 0，gp 0 | g 0.00%；breq 0.00% | `within` |
| f | PM 50，b 100 | ROE 100.00%；ROE × b = 100% | 整组规则 `retained_roe_not_below_one` |
| f′ | PM 50，b 99.99 | ROE 100.00%；g **999,900.00%**；breq 10.71% | `within` |
| w1 | PM 99.01，AT 37.37，EM 3.51，b 0.77，gp 100 | ROE 12,987.01%；g 99,999,999,999,900.00%；breq 0.39% | `within`（x = 1 − 10^-12） |
| w2 | PM 0.01，AT 0.01，EM 1.00，b 100，gp 100 | ROE 0.00%；g 0.00%；breq 50,000,000.00% | `retentionCannotClose` |
| n1 | EM = `0.99` | `equityMultiplier` 超出范围 | — |
| n2 | PM = `0` | `profitMargin` 超出范围 | — |
| n3 | b = `40%` | `retentionRatio` 格式错误（✦ 点名“利润留存率（%）”） | — |
| n4 | b 清空 | `retentionRatio` 的 `required`（✦ 点名“利润留存率（%）”） | — |

- **3 个取值见证**：a（`within`）、样例（`retentionCloses`）、b（`retentionCannotClose`）。
- **边界**：c（gp = g）、c′（显示相等、精确超过）、d（breq = 100%）、f 与 f′（整组规则两侧）各有固定用例。

### 宽度

- g 合法值最宽 **21 字符**（`99,999,999,999,900.00`，w1）；breq 最宽 13 字符（`50,000,000.00`，w2）；ROE 最宽 `12,987.01` 一类（合法输入下 ROE × b < 1，b 很小时 ROE 可很大）。复算随机段 20,000 组（种子 80）：g 宽于 21 或 breq 宽于 13 字符 0 行、g 为负 0 行。
- 值列不带 `%`，单位写在行标签里。规则 28 布局与窄屏量测按 **21 字符**验证（比 FAMA-78 的 14 字符宽，窄屏须实测）。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/sustainable-growth-claims.ts`） |
| --- | --- | --- |
| `gap` | `within` / `retentionCloses` / `retentionCannotClose` | 见“计算”节，整数交叉相乘 |

随机段计数：`within` 3,905；`retentionCloses` 3,678；`retentionCannotClose` 4,002；整组规则（不计算）8,415。

### 三端措辞

- **说**：本页实际填入的 5 个比率；权益净利率与可持续增长率的计算式（方法句）；`gap` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：期初权益口径的公式与数值；内含增长率；外部融资销售增长比与外部融资额（MA-29）；具体增发多少股或借多少钱；“应当 / 不应当增长”的建议；“最优”“更好”。

### Claim 渲染清单

句子在 `core/src/contracts/sustainable-growth-claim-text.ts`（照 `core/src/contracts/option-valuation-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama80.py` 的 `GAP`），实现须逐字一致：

| 取值 | 中文 | 英文 |
| --- | --- | --- |
| within | 计划增长率 {gp}% 不超过可持续增长率 {g}%，不必增发新股或改变经营效率、财务政策。 | Planned growth of {gp}% does not exceed the {g}% sustainable rate, so no new shares or change in efficiency or financial policy is needed. |
| retentionCloses | 计划增长率 {gp}% 超过可持续增长率 {g}%；其他比率不变时，利润留存率需提高到 {breq}%。 | Planned growth of {gp}% exceeds the {g}% sustainable rate; with the other ratios unchanged, retention must rise to {breq}%. |
| retentionCannotClose | 计划增长率 {gp}% 超过可持续增长率 {g}%；其他比率不变时所需利润留存率 {breq}% 超过 100%，只提高留存做不到，需提高经营效率、财务杠杆或增发新股。 | Planned growth of {gp}% exceeds the {g}% sustainable rate; with the other ratios unchanged it needs retention of {breq}%, above 100%, so the company must improve efficiency, raise leverage or issue shares. |

- **方法句**（页面在结果表下、论断句之前显示；回答中在事实句之后）：中文“权益净利率为 {ROE}%，可持续增长率 = {ROE}% × {b}% ÷（1 − {ROE}% × {b}%）= {g}%。”；英文“Return on equity is {ROE}%, so the sustainable growth rate is {ROE}% × {b}% ÷ (1 − {ROE}% × {b}%) = {g}%.”

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 可持续增长率是不增发新股、不回购股票，经营效率和财务政策不变时，销售所能达到的最大增长率。 | The sustainable growth rate is the highest sales growth a company can reach without issuing or buying back shares while its efficiency and financial policy stay unchanged. |
| 2 | 按期末权益计算，可持续增长率 = 权益净利率 × 利润留存率 ÷（1 − 权益净利率 × 利润留存率）。 | On closing balances it equals return on equity × retention ÷ (1 − return on equity × retention). |
| 3 | 计划增长率超过它时，需要提高销售净利率、资产周转率、权益乘数或利润留存率，或者增发新股，否则资金不足。 | Growth above it needs a higher margin, turnover, equity multiplier or retention, or new shares; otherwise funds run short. |

### 结果 JSON 与 ✦ `sustainableGrowth`

- **新范围** `sustainableGrowth`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `businessCombination` 之后（① 未合并则在末项 `optionValuation`（`:414` 附近）之后）。本项单独合并后 `kind: z.literal(` **98** 项，①② 都合并后 99。回答上限 1200 字符。
- **线上 `input`**：`core/src/contracts/sustainable-growth-schema.ts`，恰好 5 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 4 键：`returnOnEquity`（ROE）、`sustainableGrowth`（g）、`requiredRetention`（breq），都为百分数 2 位小数字符串（不带 `%`）；`claims`（恰好 1 键 `gap`）。5 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-sustainable-growth.ts`，照 `demo-ai-option-valuation.ts`）：开头句同 MA-35；正文 = 事实句 + 方法句 + `gap` Claim；教学开关开时追加 `"\n\n" + 原理段`。百分数与倍数规范到 2 位小数、带千分位。
  - 事实句：中文“销售净利率 {PM}%，期末总资产周转次数 {AT}，期末权益乘数 {EM}，利润留存率 {b}%，计划增长率 {gp}%。”；英文“Net profit margin {PM}%, asset turnover {AT}, equity multiplier {EM} (closing balances), retention ratio {b}%, planned growth {gp}%.”
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”
  - 样例（教学开 · 中文 **387** 字符；英文 + 原理 **901** 字符）；a（380 / 915）；b（420 / 984）。全文见复算输出末尾。
- **D990**：
  - 登记照 MA-35（文件与行号见下“登记”）；新文件 `demo-answer-cases-sustainable-growth.ts`（照 `demo-answer-cases-option-valuation.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–e、f′、w1、w2；断言覆盖 3 个取值。
  - **结构上界**：3 个取值 × 中英 × 教学开关，每个占位取最宽：比率输入 `100.00`，ROE `100,000,000.00`（三个倍数都取上限的保守放宽），g `99,999,999,999,900.00`，breq `50,000,000.00`：中文 331 / 中文 + 原理 498 / 英文 616 / **英文 + 原理 1,062**；最宽取值都是 `retentionCannotClose`；上限 1200，**余量 138**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**：与 [FAMA-79](FAMA-79-business-combination.md)“登记”表同一批文件与行号，都追加在 `businessCombination` 之后（① 未合并则在 `optionValuation` 之后）；`docs/user/ai.md` 加一行（写明整组规则的 200 与 `invalid`；5 个 `input` 键）。contracts 子路径三处同 FAMA-79，新子路径为 `sustainable-growth`、`sustainable-growth-claims`、`sustainable-growth-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/sustainable-growth/SustainableGrowth.tsx`（文件拆分照 `web/src/option-valuation/`）。结果区标题用 `sg.results`“计算结果” / “Results”，`id="sg-results"`（D1313 ②：`sg` 为单个词，`packages/web/test/results-heading.test.ts:28`–`:29` 的守护测试会检查其键与文字）。结果区：
  1. 一张两列表“增长能力” / “Growth capacity”（项目 / 值），3 行：权益净利率（%） / Return on equity (%)（ROE）；可持续增长率（%） / Sustainable growth rate (%)（g）；所需利润留存率（%） / Required retention ratio (%)（breq）。
  2. 表下方法句，再是 `gap` 论断句，再是固定说明（口径 5 条）。整组规则违反时结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读可持续增长率” / “Interpret the sustainable growth rate”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序照 FA-38：

  ```text
  sg.pending（解读中） → 有结果则无原因 → 整组规则违反则 sg.outOfScope → firstFieldReason(state, t, "sg")（sg.fixField / sg.missingField）
  ```

  `sg.pending`、`sg.outOfScope`、`sg.fixField`、`sg.missingField` 的中英文逐字照 FA-38 的 `ll.*` 同名键（`packages/web/src/lessor-lease/lessor-lease-labels.ts:37`、`-labels-en.ts:34` 等）。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/sustainable-growth-loading.test.tsx`（照 `option-valuation-loading.test.tsx`）。
- **让回答过时的入口**：5 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-36`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 5 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：gp 由 `12` 改为 `12.001` → 过时（`invalid`）；改为 `12.0` 或 `012` → 不过时。
  - **合法修改**：gp 改为 8（a）→ `gap` 变为 `within`；再改为 50（b）→ `retentionCannotClose`。
  - **整组规则**：载入样例后 PM 改为 50、b 改为 100（f）→ 结果区只显示规则文案，✦ `blocked`、原因 `sg.outOfScope`；面板打开时发生则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 b：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“利润留存率（%）”。
- **Tab 顺序**：PM、AT、EM、b、gp、“载入教学样例 MA-36”、✦，由组件测试断言。
- **输入方式**：5 个字段都为 `inputMode="decimal"`，由组件测试逐字段断言。
- **规则 28 布局**：照 MA-35；值列按 21 字符验证。
- **红绿主题**：本页没有负数；三种论断不用颜色区分，只用文字；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/funding-need-forecast"`（`:153`）之后加 `"/management/sustainable-growth"`，路径（“稳步上升”：底线上一条折线向右上走，末端箭头）：

  ```text
  M4 20h16M6 16l4-4 3 3 6-7M15 8h4v4
  ```

  34 字符。`design/tasks/UI-23-evidence/nav-icons.json` 在 funding-need-forecast 项（`:348`）之后同步加该键（`meaning`：“稳步上升的折线 = 不增发新股时能维持的增长”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行之后追加一行并注明“FAMA-80 追加”，计数行同步改写（与 ① 都追加时后合并者 rebase）。若实现者或 QA 认为它与已有趋势类图标不易区分，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-78“D1253 自查”的冷路径与已加载路径；清空的字段改为 b。
- **窄屏**：390 px，中、英各一次，用 w1（g 21 字符）、w2（breq 13 字符）与 n3（b = `40%`）。量测项照 FAMA-78：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Required retention ratio (%)”，最长字段标签 “Equity multiplier (closing)”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“利润留存率（%）”。”在 ✦ `title` 与页面说明中一致。21 字符的值在 390 px 下放不进一个矩形时停下报 PO，不缩字号、不截断。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma36-gui.slow.test.ts`（照 `textbook-sample-ma35-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节“财务报表分析和财务预测”组的 MA-36 行（MA-29 之后）“打开”；落在 `#/management/sustainable-growth`，5 个字段已填好，地址里已没有 `sample`。
  2. 结果表 3 行与样例逐值相符；方法句与 `retentionCloses` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **20.00、8.70、53.57**，含方法句与 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：gp 改为 8（a）：breq 37.04%，`gap` 变为 `within` 的本语言句子；再改为 50（b）：breq 166.67%，`retentionCannotClose`；再开 ✦，回答引用 **166.67**。
  5. **整组规则**：再载入样例，PM 改为 50、b 改为 100（f）：结果区只显示规则文案；✦ `aria-disabled="true"`，`title` 为本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **可见的阻断**：再载入样例后清空 b：✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“还缺“利润留存率（%）”……”；b 改为 `40%`：原因变为“先修正“利润留存率（%）”。”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma36.ts`（照 `textbook-walkthrough-ma35.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa35` 导出（`:66`）之后导出 `walkMa36`；按 D1134 新建用例 `walkthrough-ma-7`，标题 “MA-36”，放在 `walkthrough-ma-6`（`:225`–`:227`）之后；文件头 FAMA-78 说明（`:19`）之后加一行 FAMA-80 说明。步骤（只用键盘）：打开 MA-36 → 核对 3 个结果 → ✦ 回答 → gp 改为 8（a）→ 改为 50（b）→ 再载入样例并改 PM 50、b 100（f）→ 再载入样例并清空 b。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红、n3 中英各一次。百分数比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s79-sustainable-growth.test.ts`，照 `ai-interpret-ma-s78-option-valuation.test.ts`）：样例、a–e、f′ 得到完整回答且只含对应取值的说法；f → 200 与 `invalid`；n1–n4 → 400，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma36-sustainable-growth.test.ts`，照 `ma35-option-valuation.test.ts`：样例、a、b、c′ 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `c21eced` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | MA-29 禁用清单；本项加入后逐条分类（MA-29 的 4 行保持不变） | 4（PR 在 head 上重跑并分类） |
| P3 | `git grep -n -I -e "toHaveLength(73)" -e "样例共 73" -e "73 行" -e "目录 73" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "funding-need-forecast" -e "option-valuation" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-29" -e "MA-35" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `c21eced` | 本项单独合并后 | ①② 都合并后 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 73（MA 35） | 74（MA 36） | **75** | `demo-textbook.test.ts:190` |
  | MA 分组数 | 20 | 20 | 20 | `demo-textbook.test.ts:267` `["MA", 35, 20]` → `["MA", 36, 20]` |
  | ✦ 范围 | 97 | 98 | **99** | FAMA-79 P2 命令 |
  | 导航 | 93 | 94 | **95** | FAMA-79 P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-36"` 加在 ① 的 `"FA-39"` 之后（① 未合并则在 `"MA-35"`（`:232`）之后）、`"FA-37"`（`:233`）之前。契约顺序串（`demo-textbook.test.ts:75`）末尾为 “… MA-35 FA-39 MA-36 FA-37”。
  - `references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["财务报表分析和财务预测"] }`，加入 MA-29 所在组：分组表 `demo-textbook.test.ts:251` 改为 `["MA", "财务报表分析和财务预测", ["MA-29", "MA-36"]]`。组名以 `textbookSampleGroups` 实际输出为准；不符时停下报 PO。
  - 路由表在 MA-35 行（`demo-textbook.test.ts:174`）之后（① 先合并则在 FA-39 行之后）加 `["MA-36", "/management/sustainable-growth"]`；来源表在 MA-35 行（`:488`）之后（同上）加 `["MA-36", "/management/sustainable-growth", "/management/sustainable", "FAMA-80"]`（第三列照相邻行写法，以实际 base 为准）。
  - `catalogue-ma.ts`：导入在 ma35（`:30`、`:76`）之后，条目在 MA-35 条目（`:245`–`:250`）之后；`textbook/index.ts`：在 MA-35 块（`:501`–`:516`）之后。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateSustainableGrowth(" -e "sustainableGrowthClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`sustainableGrowthClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “可持续增长率”页（资金需要量预测之后、债券价值评估之前），结果区标题“计算结果”旁一个 ✦“解读可持续增长率”。5 个字段都有效且不违反整组规则时可按；按下后面板先念页面上实际填的 5 个比率，再给方法句（样例“权益净利率为 20.00%，可持续增长率 = 20.00% × 40.00% ÷（1 − 20.00% × 40.00%）= 8.70%。”）与论断（“计划增长率 12.00% 超过可持续增长率 8.70%；其他比率不变时，利润留存率需提高到 53.57%。”）；教学开关开时追加 3 句原理。公司页样例目录的 MA-36 行可直达本页（`?sample=MA-36`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时点名**第一个出问题的字段**（D1280 ②）；违反整组规则时为“不在本页范围，先修改输入”。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `sustainable-growth-claim-text.ts` 的同一组句子（规则 31），判定只在 `sustainable-growth-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断只来自字段与整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、字段组标题、5 个字段标签、结果表列头与行标签、方法句、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 英文（g 21 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、结果表首行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 b 与 f 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/sustainable-growth` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,062 ≤ 1200（余量 138）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 5 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma36.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化复用已有 bigint 舍入与 `fixed`（期权价值评估同类 helper），百分之一解析导入 `hundredths`，不另写；✦ 原因与深链只用 `management/calculator-page.ts` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" <head> -- packages/web/src/sustainable-growth` 为 0 行 |
| 命名 | 标识符前缀 `sustainableGrowth`（类型 `SustainableGrowth*`），文件与目录 `sustainable-growth*`；页面文案键前缀 `sg.`，导航键 `shell.sustainableGrowth`；字段键用上表英文业务名，不用 `PM`、`b`、`gp` 缩写 | 组件测试断言 `sg.*` 中英键集合相同 |
| 精确比较 | 论断只用 bigint 交叉相乘，不比较显示值、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round" <head> -- packages/core/src/contracts/sustainable-growth*` 为 0 行；c′ 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/sustainable-growth/`；契约 `core/src/contracts/sustainable-growth*.ts`（照 option-valuation：主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/sustainable-growth.ts` 与 `ai-interpret-scopes/sustainable-growth.ts`；演示 `infra/src/demo-ai-sustainable-growth.ts`；标签 `web/src/ai-interpret/interpret-labels-sustainable-growth.ts`；样例 `core/src/textbook/ma36-sustainable-growth.ts`、`ma36-sustainable-growth-contrasts.ts`、`sustainable-growth-types.ts`、`figures-ma36.ts`；D990 用例文件、E2E、走查支持文件、HTTP、场景与页面测试。
- **教材共享面、共用文件**（都只追加）：`catalogue.ts` 路由联合（`:106` funding 之后）与 ID 顺序表、`catalogue-ma.ts`、`textbook/index.ts`、`contracts/demo-textbook.ts`（`:113` funding 之后）、`routes.ts`（`:84` 之后）、`lazy-pages.ts`、`navigation.ts`（“预算与规划”子组 `:153` 之后）、`packages/web/src/ui/labels.ts`（`shell.sustainableGrowth`：“可持续增长率” / “Sustainable growth rate”，中文 `:121`、英文 `:278` 之后）、`icons.tsx`、`nav-icons.json`、UI-23 映射表、`demo-textbook.test.ts`（顺序串 `:75`、路由表、样例数 `:190`、分组表 `:251`、分节计数 `:267`、来源表）、`packages/web/test/App.test.tsx`（`:547` 之后）、`packages/web/test/app-route-table-baseline.ts`（`:375` 与 `:873` 附近，注释 `// FAMA-80 (D1316): appended after funding-need-forecast.`）、FAMA-79“登记”表各文件、contracts 子路径三处、`demo-answer-*` 两个支持文件、走查支持文件与 MA 走查慢测、`scripts/test-shard-weights.json` 末尾（D821）。
  - 用户文档：`docs/user/teaching-samples.md` 在 MA-35 两行（`:101`、`:111`）之后各加“FAMA-80 / MA-36 起样例共 N 个”与“MA-36 起公司页有 N 行样例目录”一行（N 为合并时实际值），表格在 MA-35 行（`:190`）之后（① 先合并则在 FA-39 行之后）加 MA-36 行；`docs/user/ui-guide.md` 在 FAMA-78 行（`:235`）之后（同上）加一行；`docs/user/management-accounting.md` 在资金需要量预测节（`:242`）之后、`## 债券价值评估`（`:252`）之前加 `## 可持续增长率 \`#/management/sustainable-growth\``，写入口、输入、整组规则、教学样例与对照（a、b、c′、d），并写一句与 MA-29、FA-5 杜邦块的区别。
- **与 ① FA-39**：同一批共享文件**都是追加**；登记处顺序固定为 `optionValuation`、`businessCombination`、`sustainableGrowth`，目录顺序 FA-39 在 MA-36 之前。导航（本项在“预算与规划”，① 在“金融工具与长期投资”）与图标位置不相邻。后合并者 rebase，把计数改为实际值。
- **与 ③ B31**：B31 只改债券价值评估与企业价值评估两页；本项导航项在债券价值评估之前、文档节也在它之前，但不碰其文件。
- **与 ④ 权重重标定**：④ 在 ①② 合并后才开工，本项新键按 D821 追加在 `scripts/test-shard-weights.json` 末尾。
- **不改**：MA-29 页面、契约与其禁用清单；FA-5 比率分析；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–f′、w1、w2 的结果与论断逐值相符；c′ 判为 `retentionCloses`；c 与 d 的相等边界；随机性质测试（固定种子）断言 `within` 时 breq ≤ b、宽度在界内 | 契约单测 |
| 2 | **字段与整组规则**：n1–n4 照上表；先 trim 再查长度；`-0` 为 `invalid`；EM 1.00 合法、0.99 超出范围；b、gp 可为 0；f 违反、f′ 合法；有字段问题时只报字段问题；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `sustainable-growth-claims.ts`，用 bigint 交叉相乘；3 个取值各有固定见证 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单与方法句中英逐行对应，与复算脚本逐字一致；MA-29 禁用清单不变且其测试仍通过 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 98 项（① 先合并则 99）；严格 5 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 4 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 3 个取值；结构上界精确断言（中 331 / 中 + 原理 498 / 英 616 / 英 + 原理 1,062）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、整组规则、第 i 行；Tab 顺序；5 个字段 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → outOfScope → 点名第一个字段，无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 20.00、8.70、53.57，含方法句与 Claim 原文；步骤 4 改变计划增长率后论断与回答随之变化（引用 166.67）；步骤 5 整组规则与步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、MA-36 在“财务报表分析和财务预测”组中位于 MA-29 之后、分节计数、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P1′、P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在资金需要量预测之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-7` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文（含 21 字符的 g） | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、c′、d、f、f′、w1、w2、n3，确认“权益净利率”“可持续增长率”“期末权益口径”“利润留存率”“所需利润留存率”说法正确；c′ 中“显示相同仍判超过”读者能从口径第 4 条理解；b 中“只提高留存做不到”的结论正确；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 5 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次 bigint 运算；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +150 B | 导航一项 + 路由登记 + 标签键 + 图标路径（34 字符）。与 FA-39 同额 |
  | 新路由 `SustainableGrowth.tsx`（route） | ≤ +47,104 B | 共享入口 + 本页（D1287 通则）。FA-38 实测 +46,673；本页只有一张结果表、没有下拉框，取 +47,104 |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身 |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行 |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +150 --route src/sustainable-growth/SustainableGrowth.tsx=+47104 --chunk src/sustainable-growth/SustainableGrowth.tsx=+20480 --chunk assets/SustainableGrowth.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。① 或 ③ 先合并时首屏基线随之变化，仍按 +150 计本项增量。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（百分比为万分之一、倍数为百分之一的整数输入）独立复算，只用标准库：

- 脚本与输出：[`FAMA-80-evidence/recompute-fama80.py`](FAMA-80-evidence/recompute-fama80.py) 与 `recompute-fama80.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-80-evidence/` 下运行 `python recompute-fama80.py > recompute-fama80.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(80)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例 a–f′、w1、w2 的结果与论断；不可达格的证明；随机段 20,000 组的 3 个取值计数、整组规则数、“不超过却需要更高留存率”行数与宽度；D990 结构上界与样例、a、b 的回答长度及全文；图标路径与长度。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 期初权益口径；内含增长率；外部融资销售增长比（MA-29，不改）；
- 增发新股或回购后的增长计算；多年预测；
- 读账取比率（FA-5 杜邦块，不改）；生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1316 | FAMA-80 MA-36 可持续增长率：期末权益口径与计划增长的差距（S79 ②）（TL 已批准）：<br>① **范围**：期末权益口径的可持续增长率与反推所需利润留存率；路由 `/management/sustainable-growth`，文案键前缀 `sg.`，导航在“预算与规划”子组资金需要量预测之后，侧栏名“可持续增长率”，图标“稳步上升”（34 字符，D1292 ③）；样例 MA-36（PM 10%、AT 1.00、EM 2.00、b 40%、gp 12%；ROE 20.00%、g 8.70%、所需留存率 53.57%），加入 MA 组“财务报表分析和财务预测”（MA-29 之后）；①② 都合并后样例 75、范围 99、导航 95、MA 组仍 20；不加迁移；<br>② **字段**：5 个，均必填；PM 0.01–100.00%，AT 0.01–100.00，EM 1.00–100.00，b、gp 0–100.00%；<br>③ **整组规则** `retained_roe_not_below_one`（PM × AT × EM × b ≥ 100%），处理照 FA-38 `term_exceeds_life`；<br>④ **计算**：bigint 精确分数，每个显示值只舍入一次（半分远离零）；<br>⑤ **论断**：一个 `gap`，三个取值 `within` / `retentionCloses` / `retentionCannotClose`，按精确值交叉相乘判定（相等分别归 within 与 closes），显示值相等不代表不超过（c′）；第四种组合不可达，复算附证明；<br>⑥ **✦ 阻断顺序** pending → 有结果无原因 → outOfScope → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；结果区标题用 `sg.results`，`id="sg-results"`（D1313 ②）；<br>⑦ **D990**：结构上界 中 331 / 中 + 原理 498 / 英 616 / 英 + 原理 1,062，余量 138；值列按 21 字符验证；<br>⑧ **预算**：首屏 ≤ +150 B；新路由 route ≤ +47,104 B，route chunk 与 `assets/SustainableGrowth.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查新建 `walkthrough-ma-7`（D1134）；权重新键按 D821 追加在末尾；与 ① 同批文件都追加，登记顺序 `optionValuation`、`businessCombination`、`sustainableGrowth`，后合并者 rebase；<br>⑩ 不做期初口径、内含增长率与多年预测；不改 MA-29 及其禁用清单、FA-5 | 场景 | 本书；`FAMA-80-evidence/`；[S79](S79.md) ②；D1314；FAMA-78（D1312）；FAMA-75（D1309）；D1298；D1280 ②；D1292 ③；D1313；D990；D1253；D1134；D821 |
