# FAMA-78 期权价值评估：单期二叉树（MA-35）

- 来源：[S78](S78.md) 有序 Backlog ②；设计决定 **D1312**（TL 分配编号；本书设计由 PO 决定）。样例号 MA-35；任务书号 FAMA-78（FAMA-77 为 S78 ① MA-34）。期权价值评估原在 S76 暂定 MA-33 号（[S76](S76.md):57，未选），D1310 已把 MA-33 给了产品定价，本项另定 MA-35。
- **排期**：一个开发位，与 ① [FAMA-77 租赁或购买决策](FAMA-77-lease-or-buy.md)（MA-34）、③ [B30 结果区标题](B30-results-heading.md)并行，冲突域见下。
- 基线：main `4a01f68`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（本项 ≤ 170 B，推导见“性能·预算”），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-78-option-valuation.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-35” / “Load teaching sample MA-35”。
- **结构照 [FAMA-76](FAMA-76-product-pricing.md)**（MA-33 产品定价），**整组规则照 [FAMA-75](FAMA-75-lessor-lease.md)**（FA-38 的 `term_exceeds_life` 与 `ll.outOfScope`）。**凡本文没写的做法，一律照 FAMA-76 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason` 与 `useSampleDeepLink`（D1298）。登记顺序：`lessorLease` 是 `4a01f68` 上各登记处的末项；本项追加在 ① 的 `leaseOrBuy` 之后，① 未合并时追加在 `lessorLease` 之后。
- **与 FAMA-76 的主要不同**：
  - **5 个字段**，全部 `decimal`。
  - **有整组规则** `rate_not_below_up_move`（r ≥ u），处理全部照 FA-38 的 `term_exceeds_life`。
  - 计算用**精确分数**，每个显示值只舍入一次；表内值不保证能用已舍入的值互相算出（见“计算”），页面固定说明写明。
  - 结果值全部非负，没有负数。
  - 新开 MA 组“期权价值评估”，MA 组数 +1。
  - 两个论断 `moneyness`（实值 / 不处于实值）× `timeValue`（有时间价值 / 没有），**4 格全部可达**。

## 来由

- **难点**：CPA《财务成本管理》“期权价值评估”章的单期二叉树。学生常错在五处：
  1. 套期保值比率算反：H = 期权到期价值之差 ÷ 股价之差，不是股价之差 ÷ 期权价值之差；
  2. 借款额忘了折现：B = (H × 下行股价 − 下行期权价值) ÷ (1 + r)；
  3. 风险中性概率用了真实概率，或把下行幅度的符号弄错：p = (r + d) ÷ (u + d)；
  4. 看跌期权价值另起一棵树算错，不会用平价关系：看跌 = 看涨 − 股价 + 执行价格现值；
  5. 把“不处于实值”读成“没有价值”：虚值或平值的期权仍有时间价值。
- **现状缺口**（`4a01f68` 上实跑）：
  - P1：`git grep -n -I -e "option-valuation" -e "optionValuation" -e "OptionValuation" -e '"ov\.' -e "/management/option-v" 4a01f68 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-35" -e "ma35" -e "FAMA-78" 4a01f68 -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - P1′：`git grep -n -I -e "二叉树" -e "套期保值比率" -e "风险中性" -e "看涨期权" -e "binomial" -e "hedge ratio" -e "call option" 4a01f68 -- packages scripts docs/user` 为 0 行。没有相近功能需要区分。
  - P2：✦ 范围 95 个、导航 91 个入口、样例 71 个（命令同 [FAMA-77](FAMA-77-lease-or-buy.md) P2）。
- **与已有页面的区别**：MA 股票价值评估（`/management/stock-valuation`）与企业价值评估（`/management/enterprise-valuation`）按现金流折现估股票或企业价值；本页在给定股价的前提下估**以股票为标的的期权**价值。FA 股份支付（`/share-based-payment`）用授予日期权公允价值做会计计量，但公允价值是输入，本页不与它共用代码，也不改它。

## 设计

### 口径（页面固定说明）

- 本页用**单期二叉树**为一份欧式看涨期权估值，并用平价关系得到同一执行价格、同一到期日的欧式看跌期权价值。
- **教学简化**（固定说明逐条写出）：
  1. 只有一期：到期时股价要么上行 u%，要么下行 d%；
  2. 期内不发放股利，没有交易成本与税；
  3. 无风险利率 r 是**一期**的利率（不是年利率），可按该利率借入或贷出；
  4. 期权只能在到期日行权（欧式）；
  5. 各值按精确数计算后**各自**舍入到 2 位（H 与 p 到 4 位）；用表中已舍入的数相乘相减，结果可能差几分；
  6. 上行概率显示到 4 位小数；它非常小时会显示 0.0000，精确值仍大于 0。
- 只计算，不读账，不生成凭证。

### 输入（5 个字段，都必填，都为 `decimal`）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| S0 | `stockPrice` | 股票现价 | Current stock price | 0.01–9,999,999.99 |
| u | `upMove` | 上行幅度（%） | Up move (%) | 0.01–1,000.00 |
| d | `downMove` | 下行幅度（%） | Down move (%) | 0.01–99.99 |
| K | `strikePrice` | 执行价格 | Strike price | 0.01–9,999,999.99 |
| r | `riskFreeRate` | 一期无风险利率（%） | Risk-free rate per period (%) | 0–100.00 |

- 最多 2 位小数；先 trim 再查长度（20 字符规则）；`-0` 为 `invalid`；字段规范化照 FAMA-76。下行幅度填正数（“下行 20%”填 20）。
- **整组规则** `rate_not_below_up_move`：r ≥ u 时违反（无风险利率不低于上行幅度时存在套利，风险中性概率不在 0 与 1 之间）。**只在 5 个字段都有效时判定**；有字段问题时只报字段问题。违反时 `{ status: "invalid", issues: [{ path: [], code: "rate_not_below_up_move" }] }`；页面结果区只显示规则文案“无风险利率不低于上行幅度，先修改输入” / “The risk-free rate is not below the up move; change the inputs”，不显示旧结果；✦ 为 `blocked`，原因 `ov.outOfScope`；HTTP 解读请求 200 与 `invalid`，模型调用 0 次。全部照 FA-38 的 `term_exceeds_life`。r 比 u 低 0.01 即合法。
- 由于 d < 100 且 r ≥ 0，−d < r 恒成立；整组规则只需检查 r < u。

### 计算

金额以分、百分比以万分之一表示，用 bigint 精确分数；**舍入一律半分远离零**；下表每个值由精确数算出，显示时只舍入一次。

| 符号 | 项目 | 公式（精确） | 显示 |
| --- | --- | --- | --- |
| Su | 上行股价 | S0 × (1 + u) | 2 位 |
| Sd | 下行股价 | S0 × (1 − d) | 2 位 |
| Cu | 上行时看涨期权到期价值 | max(Su − K, 0) | 2 位 |
| Cd | 下行时看涨期权到期价值 | max(Sd − K, 0) | 2 位 |
| H | 套期保值比率 | (Cu − Cd) ÷ (Su − Sd) | 4 位 |
| B | 借款 | (H × Sd − Cd) ÷ (1 + r) | 2 位 |
| C | 看涨期权价值 | H × S0 − B | 2 位 |
| p | 风险中性上行概率 | (r + d) ÷ (u + d) | 4 位 |
| P | 看跌期权价值 | C − S0 + K ÷ (1 + r) | 2 位 |
| IV | 内在价值 | max(S0 − K, 0) | 2 位（精确） |
| TV | 时间价值 | **已舍入的 C** − IV | 2 位（精确） |

- **两种原理一致**：精确 C 等于 [p × Cu + (1 − p) × Cd] ÷ (1 + r)；精确 P 等于 [p × Pu + (1 − p) × Pd] ÷ (1 + r)（Pu、Pd 为看跌到期价值）。契约单测须对样例、a–f 与性质测试逐组断言这两个等式在**精确值**上成立，且 0 < p < 1。
- **表内成立的等式**：TV = C − IV 逐分成立（C 已舍入、IV 精确）；TV ≥ 0（复算随机段 0 行越界）。H × S0 − B、平价关系在**已舍入**的值上不保证逐分成立，由口径第 5 条说明。
- Su、Sd 为整分数以下的精确值（S0 分 × 万分之一），可能需要舍入；Cu、Cd 由精确 Su、Sd 算出后舍入。

### 样例 MA-35

输入：S0 60；u 25%；d 20%；K 62；r 3%。

| 项目 | 值 |
| --- | --- |
| 上行股价 Su | 75.00 |
| 下行股价 Sd | 48.00 |
| 上行时到期价值 Cu | 13.00 |
| 下行时到期价值 Cd | 0.00 |
| 套期保值比率 H | 0.4815 |
| 借款 B | 22.44 |
| **看涨期权价值 C** | **6.45** |
| 风险中性上行概率 p | 0.5111 |
| 看跌期权价值 P | 6.65 |
| 内在价值 IV | 0.00 |
| 时间价值 TV | 6.45 |

论断：`moneyness = notInTheMoney`，`timeValue = hasTimeValue`。

### 对照用例

除注明外同样例。列：H / p；Su / Sd / Cu / Cd / B / C / P / IV / TV；论断。数字全部来自复算输出。

| # | 改动 | H / p | 金额 | 论断 |
| --- | --- | --- | --- | --- |
| a | K 40（两种状态都行权） | 1.0000 / 0.5111 | 75.00 / 48.00 / 35.00 / 8.00 / 38.83 / **21.17** / 0.00 / 20.00 / 1.17 | inTheMoney；hasTimeValue |
| b | K 40、r 0 | 1.0000 / 0.4444 | 75.00 / 48.00 / 35.00 / 8.00 / 40.00 / **20.00** / 0.00 / 20.00 / 0.00 | inTheMoney；noTimeValue |
| c | K 80（上行也不行权） | 0.0000 / 0.5111 | 75.00 / 48.00 / 0.00 / 0.00 / 0.00 / **0.00** / 17.67 / 0.00 / 0.00 | notInTheMoney；noTimeValue |
| d | K 60（平值） | 0.5556 / 0.5111 | 75.00 / 48.00 / 15.00 / 0.00 / 25.89 / **7.44** / 5.70 / 0.00 / 7.44 | notInTheMoney（S0 = K 归“不处于实值”）；hasTimeValue |
| e | r 0 | 0.4815 / 0.4444 | 75.00 / 48.00 / 13.00 / 0.00 / 23.11 / **5.78** / 7.78 / 0.00 / 5.78 | notInTheMoney；hasTimeValue |
| f | K 75（恰等于上行股价） | 0.0000 / 0.5111 | 75.00 / 48.00 / 0.00 / 0.00 / 0.00 / **0.00** / 12.82 / 0.00 / 0.00 | notInTheMoney；noTimeValue |
| w1 | S0 9,999,999.99、u 1,000、d 99.99、K 0.01、r 0 | 1.0000 / 0.0909 | 109,999,999.89 / 1,000.00 / 109,999,999.88 / 999.99 / 0.01 / **9,999,999.98** / 0.00 / 9,999,999.98 / 0.00 | inTheMoney；noTimeValue |
| w2 | 同 w1，K 9,999,999.99、r 99.99 | 0.9091 / 0.1818 | 109,999,999.89 / 1,000.00 / 99,999,999.90 / 0.00 / 454.57 / **9,090,537.15** / 4,090,787.17 / 0.00 / 9,090,537.15 | notInTheMoney；hasTimeValue |
| x | r 25（= u） | — | 整组规则 `rate_not_below_up_move`，无结果；✦ `blocked`（`ov.outOfScope`）；HTTP 200 与 `invalid` | — |
| x′ | r 25 且 K 清空 | — | 只报 `strikePrice` 的 `required`，不判整组规则 | — |
| n1 | u = `0` | — | `upMove` 超出范围 | — |
| n2 | d = `100` | — | `downMove` 超出范围 | — |
| n3 | K = `62%` | — | `strikePrice` 格式错误（✦ 点名“执行价格”） | — |

- **4 格见证**：a（ITM × has）、b（ITM × no）、样例（notITM × has）、c（notITM × no）。
- **边界**：d（S0 = K 归 `notInTheMoney`）、b（TV = 0 归 `noTimeValue`）、f（K = Su 时 Cu = 0、H = 0）各有固定用例。

### 宽度

- 合法值最宽 **14 字符**：w1、w2 的 Su `109,999,999.89`。复算随机段 100,000 组（种子 78）：越界 0 行、宽于 14 字符 0 行；显示 p 为 0.0000 的 277 行（口径第 6 条）。
- 规则 28 布局与窄屏量测按 14 字符验证。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `option-valuation-claims.ts`） |
| --- | --- | --- |
| `moneyness` | `inTheMoney` / `notInTheMoney` | S0 > K 为 `inTheMoney`；S0 ≤ K 为 `notInTheMoney` |
| `timeValue` | `hasTimeValue` / `noTimeValue` | TV > 0 为 `hasTimeValue`；TV = 0 为 `noTimeValue`（TV 由已舍入的 C 算出） |

随机段 4 格计数：ITM × has 30,017；ITM × no 5,685；notITM × has 20,743；notITM × no 17,559；阻断 25,996 行。

### 三端措辞

- **说**：本页实际填入的 5 个数；两条论断（Claim 原文）；明细句；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：布莱克—斯科尔斯模型、多期二叉树、美式期权提前行权、股利调整、实物期权；“应当买入 / 卖出 / 行权”的投资建议；隐含波动率；期权的会计处理（股份支付）。

### Claim 渲染清单

句子在 `option-valuation-claim-text.ts`（照 `product-pricing-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama78.py:134`–`:145`），实现须逐字一致：

| 分支 | 中文 | 英文 |
| --- | --- | --- |
| moneyness = inTheMoney | 现价 {S0} 高于执行价格 {K}，看涨期权处于实值，内在价值 {IV}。 | The stock price {S0} is above the strike {K}, so the call is in the money with intrinsic value {IV}. |
| moneyness = notInTheMoney | 现价 {S0} 不高于执行价格 {K}，看涨期权不处于实值，内在价值 {IV}。 | The stock price {S0} is not above the strike {K}, so the call is not in the money; intrinsic value is {IV}. |
| timeValue = hasTimeValue | 看涨期权价值 {C} 高于内在价值，时间价值 {TV}。 | The call is worth {C}, above its intrinsic value; time value is {TV}. |
| timeValue = noTimeValue | 看涨期权价值 {C} 不高于内在价值，没有时间价值。 | The call is worth {C}, no more than its intrinsic value, so it has no time value. |

明细句（总是追加）：中文“上行股价 {Su}、下行股价 {Sd}，到期价值 {Cu} / {Cd}；套期保值比率 {H}，借款 {B}；风险中性上行概率 {p}；看跌期权价值 {P}。”；英文“Up price {Su}, down price {Sd}; call payoffs {Cu} / {Cd}; hedge ratio {H}, borrowing {B}; risk-neutral up probability {p}; put value {P}.”

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 复制原理：买入 H 股股票并借入 B，组合到期价值与期权相同，期权价值 = H × 股价 − 借款，H = 期权价值差 ÷ 股价差。 | Replication: buy H shares and borrow B so the portfolio pays what the option pays; option value = H × price − borrowing, with H = payoff spread ÷ price spread. |
| 2 | 风险中性原理：上行概率 p =（无风险利率 + 下行幅度）÷（上行幅度 + 下行幅度），到期价值的期望值按无风险利率折现，与复制原理结果相同。 | Risk neutrality: the up probability is p = (risk-free rate + down move) ÷ (up move + down move); discounting the expected payoff at the risk-free rate gives the same value. |
| 3 | 看跌期权价值由平价关系得到：看跌 = 看涨 − 股价 + 执行价格现值；期权价值 = 内在价值 + 时间价值。 | Put-call parity gives the put: put = call − stock price + PV of strike; option value = intrinsic value + time value. |

### 结果 JSON 与 ✦ `optionValuation`

- **新范围** `optionValuation`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `leaseOrBuy` 之后（① 未合并则在末项 `lessorLease`（`:404` 附近）之后）。本项单独合并后 `kind: z.literal(` **96** 项，①② 都合并后 97。回答上限 1200 字符。
- **线上 `input`**：`core/src/contracts/option-valuation-schema.ts`，恰好 5 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 12 键：`upPrice`（Su）、`downPrice`（Sd）、`upPayoff`（Cu）、`downPayoff`（Cd）、`borrowing`（B）、`callValue`（C）、`putValue`（P）、`intrinsicValue`（IV）、`timeValue`（TV）（都为 2 位小数字符串）、`hedgeRatio`（H）、`upProbability`（p）（4 位小数字符串）；`claims`（恰好 2 键）。5 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-option-valuation.ts`，照 `demo-ai-product-pricing.ts`）：开头句同 MA-33；正文 = 事实句 + 两条 Claim（先 `moneyness` 后 `timeValue`）+ 明细句；教学开关开时追加 `"\n\n" + 原理段`。金额用 `demoAmount`；百分比规范到 2 位小数（u 不加千分位）。
  - 事实句（`recompute-fama78.py:130`–`:133`）：中文“股票现价 {S0}，一期后上行 {u}% 或下行 {d}%，执行价格 {K}，一期无风险利率 {r}%。”；英文“Stock price {S0}; over one period it rises {u}% or falls {d}%; strike {K}; one-period risk-free rate {r}%.”
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”
  - 样例（教学开 · 中文 **466** 字符；英文 + 原理 **1,033** 字符）：全文见复算输出末尾。
- **D990**：
  - 登记照 MA-33（文件与行号见 FAMA-77“结果 JSON 与 ✦ `leaseOrBuy`”节，追加在 ① 之后）；新文件 `demo-answer-cases-option-valuation.ts`（含本页 `NEVER` 清单）。搜索起点：样例、a–f、w1、w2；断言覆盖 4 个分支。
  - **结构上界**：4 个分支 × 中英 × 教学开关，每个占位取最宽合法值：中文 359 / 中文 + 原理 570 / 英文 637 / **英文 + 原理 1,141**；最宽分支中文 `notInTheMoney × hasTimeValue`、英文 `notInTheMoney × noTimeValue`；上限 1200，**余量 59**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**：与 [FAMA-77](FAMA-77-lease-or-buy.md)“登记”表同一批文件与行号，都追加在 `leaseOrBuy` 之后（① 未合并则在 `lessorLease` 之后）；`docs/user/ai.md` 加一行（写明整组规则的 200 与 `invalid`）。contracts 子路径三处同 FAMA-77，新子路径为 `option-valuation`、`option-valuation-claims`、`option-valuation-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/option-valuation/OptionValuation.tsx`（文件拆分照 `web/src/product-pricing/`）。结果区三张两列表（项目 / 值）：
  1. “到期股价与期权价值” / “Prices and payoffs at expiry”，4 行：上行股价 / Up price（Su）；下行股价 / Down price（Sd）；上行时看涨期权到期价值 / Call payoff if up（Cu）；下行时看涨期权到期价值 / Call payoff if down（Cd）。
  2. “复制组合” / “Replicating portfolio”，3 行：套期保值比率（股） / Hedge ratio (shares)（H）；借款 / Borrowing（B）；看涨期权价值（套期保值比率 × 现价 − 借款） / Call value (hedge ratio × price − borrowing)（C）。
  3. “风险中性与看跌期权” / “Risk neutrality and the put”，4 行：风险中性上行概率 / Risk-neutral up probability（p）；看跌期权价值 / Put value（P）；看涨期权内在价值 / Call intrinsic value（IV）；看涨期权时间价值 / Call time value（TV）。
  4. 表下论断句（先 `moneyness` 后 `timeValue`，再明细句），再是固定说明（口径 6 条）。整组规则违反时结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读期权价值评估” / “Interpret the option valuation”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序照 FA-38：

  ```text
  ov.pending（解读中） → 有结果则无原因 → 整组规则违反则 ov.outOfScope → firstFieldReason(state, t, "ov")（ov.fixField / ov.missingField）
  ```

  `ov.pending`、`ov.outOfScope`、`ov.fixField`、`ov.missingField` 的中英文逐字照 FA-38 的 `ll.*` 同名键（与 FAMA-77 的 `lb.*` 相同）。
- **结果区标题**：用 `ov.results`“计算结果” / “Results”（D1313）。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/option-valuation-loading.test.tsx`。
- **让回答过时的入口**：5 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-35`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 5 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：r 由 `3` 改为 `3.001` → 过时（`invalid`）；改为 `3.0` 或 `03` → 不过时。
  - **合法修改**：K 改为 40（a）→ `moneyness` 变为 `inTheMoney`；再把 r 改为 0（b）→ `timeValue` 变为 `noTimeValue`。
  - **整组规则**：r 改为 25（x）→ 结果区只显示规则文案，✦ `blocked`、原因 `ov.outOfScope`；面板打开时发生则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 K：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“执行价格”。
- **Tab 顺序**：S0、u、d、K、r、“载入教学样例 MA-35”、✦，由组件测试断言。
- **输入方式**：5 个字段都为 `inputMode="decimal"`，由组件测试逐字段断言。
- **规则 28 布局**：照 MA-33；值列按 14 字符验证。
- **红绿主题**：本页没有负数；颜色只取主题变量，不新增强调色规则。
- **菜单搜索别名**：不加；nav-search ±0。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/lease-or-buy"` 之后（① 未合并则在 `"/management/enterprise-valuation"`（`:159`–`:160`）之后）加 `"/management/option-valuation"`，路径（“单期二叉树”：一个节点分出上、下两个节点）：

  ```text
  M3 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M17 19a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6.8 11.1L17.2 5.9M6.8 12.9L17.2 18.1
  ```

  137 字符。`design/tasks/UI-23-evidence/nav-icons.json` 在 lease-or-buy 项之后（① 未合并则在 enterprise-valuation 项 `:360` 之后）同步加该键（`meaning`：“单期二叉树 = 一期后股价上行或下行”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行之后追加一行并注明“FAMA-78 追加”，计数行同步改写（与 ① 都追加时后合并者 rebase）。与“自制或外购”的分叉图标（`icons.tsx:167`）区别在三个圆形节点；若实现者或 QA 认为不易区分，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-76“D1253 自查”的冷路径与已加载路径；清空的字段改为 K。
- **窄屏**：390 px，中、英各一次，用 w1、w2、n3（K = `62%`）。最宽合法值 14 字符。量测项照 FAMA-76：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Call value (hedge ratio × price − borrowing)”，最长字段标签 “Risk-free rate per period (%)”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“执行价格”。”在 ✦ `title` 与页面说明中一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma35-gui.slow.test.ts`（照 `textbook-sample-ma33-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节“期权价值评估”组的 MA-35 行“打开”；落在 `#/management/option-valuation`，5 个字段已填好，地址里已没有 `sample`。
  2. 三张结果表 11 行与样例逐值相符，论断句为 `notInTheMoney` 与 `hasTimeValue` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **6.45、22.44、0.4815、0.5111、6.65**，含两句 Claim 原文与明细句；Esc 关闭，焦点回 ✦。
  4. **改变论断**：K 改为 40（a）：C 21.17，`moneyness` 变为 `inTheMoney` 的本语言句子；再把 r 改为 0（b）：TV 0.00，`timeValue` 变为 `noTimeValue`。
  5. **整组规则**：r 改为 25（x）：结果区只显示规则文案；✦ `aria-disabled="true"`，`title` 为本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **可见的阻断**：r 改回 3 后清空 K：✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“还缺“执行价格”……”；K 改为 `62%`：原因变为“先修正“执行价格”。”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**：新增 `infra/test/support/textbook-walkthrough-ma35.ts`，在 `textbook-walkthrough-samples.ts` 中 `walkMa34` 之后（① 未合并则在 `walkMa33`（`:64`）之后）导出 `walkMa35`；在 `walkthrough-ma-5` 中 `walkMa34` 之后调用（① 未合并则由本项新建 `walkthrough-ma-5`，标题 “MA-35”；两项都合并后标题为 “MA-34 to MA-35”）；文件头加一行 FAMA-78 说明。用例超过 60 s 时按 D1134 再拆。步骤（只用键盘）：打开 MA-35 → 核对 11 个结果 → ✦ 回答 → K 改为 40（a）→ r 改为 0（b）→ r 改为 25（x）→ r 改回 3 后清空 K。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红、n3 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s78-option-valuation.test.ts`）：样例、a–f 得到完整回答且只含对应取值的说法；x → 200 与 `invalid`；n1–n3 → 400，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma35-option-valuation.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `4a01f68` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | 没有相近功能；本项加入实现后逐条分类 | 0 行（PR 在 head 上重跑并分类） |
| P3 | 同 FAMA-77 P3（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应 |
| P4 | `git grep -n -I -e "enterprise-valuation" -e "lease-or-buy" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录末项、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-33" -e "MA-34" -e "FA-38" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `4a01f68` | 本项单独合并后 | ①② 都合并后 |
  | --- | --- | --- | --- |
  | 样例 | 71（MA 33） | 72（MA 34） | **73**（MA 35） |
  | MA 分组数 | 18 | 19 | **20**（新组“期权价值评估”在“长期筹资”之后） |
  | ✦ 范围 | 95 | 96 | **97** |
  | 导航 | 91 | 92 | **93** |
  | 迁移 | 039 | 039 | 039 |

  `demo-textbook.test.ts` 分节计数（`:263`）两项都合并后为 `["MA", 35, 20]`；分组表追加 `["MA", "期权价值评估", ["MA-35"]]`。
- **组名**：“期权价值评估”取自 CPA《财务成本管理》同名章（`references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["期权价值评估"] }`）。这是 **PO 的假设**：以 `textbookSampleGroups` 实际输出为准；不符时停下报 PO。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateOptionValuation(" -e "optionValuationClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`optionValuationClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “期权价值评估”页（租赁或购买决策之后），结果区标题旁一个 ✦“解读期权价值评估”。5 个字段都有效且无风险利率低于上行幅度时可按；按下后面板先念页面上实际填的 5 个数，再给两条论断：实值判断（样例“现价 60.00 不高于执行价格 62.00，看涨期权不处于实值，内在价值 0.00。”）与时间价值（“看涨期权价值 6.45 高于内在价值，时间价值 6.45。”），再念两种股价、到期价值、套期保值比率、借款、上行概率与看跌期权价值；教学开关开时追加 3 句原理。公司页样例目录的 MA-35 行可直达本页（`?sample=MA-35`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时点名**第一个出问题的字段**（D1280 ②）；无风险利率不低于上行幅度时原因为“不在本页范围，先修改输入”。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `option-valuation-claim-text.ts` 的同一组句子（规则 31），判定只在 `option-valuation-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、字段组标题、5 个字段标签、三张结果表的列头与 11 个行标签、规则文案、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 英文（14 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、结果表首行用 `expectInView` 断言；样例与 w1 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 a（实值）一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/option-valuation` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,141 ≤ 1200（余量 59）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 5 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma35.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化用 `roundedUnits` / `fixed`；百分之一解析导入已有的 `hundredths`（如 `packages/core/src/contracts/deferred-tax-exact.ts:9`），不另写；精确分数若已有共享 bigint 有理数实现则复用，没有则只在本页 calc 文件内写一处；✦ 原因与深链只用 `management/calculator-page.ts` | 同 FAMA-77 的命令，目录换为 `packages/web/src/option-valuation` |
| 命名 | 标识符前缀 `optionValuation`（类型 `OptionValuation*`），文件与目录 `option-valuation*`；页面文案键前缀 `ov.`，导航键 `shell.optionValuation`；字段键用上表英文业务名，不用 `S0`、`u`、`K` 缩写 | 组件测试断言 `ov.*` 中英键集合相同 |
| 精确计算 | 计算只在 calc 文件一处，用 bigint 精确分数，不出现 `Math.pow`、`toFixed`、浮点除法 | PR 附 `git grep -n -E "Math\.pow|toFixed" <head> -- packages/core/src/contracts/option-valuation*` 为 0 行 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/option-valuation/`；契约 `core/src/contracts/option-valuation*.ts`（`option-valuation`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/option-valuation.ts` 与 `ai-interpret-scopes/option-valuation.ts`；演示 `infra/src/demo-ai-option-valuation.ts`；标签 `web/src/ai-interpret/interpret-labels-option-valuation.ts`；样例 `core/src/textbook/ma35-option-valuation.ts`、`ma35-option-valuation-contrasts.ts`、`option-valuation-types.ts`、`figures-ma35.ts`；D990 用例文件、E2E、走查支持文件、HTTP、场景与页面测试。
- **教材共享面、共用文件**：与 [FAMA-77](FAMA-77-lease-or-buy.md)“冲突域”同一批文件与位置，本项**都追加在 MA-34 之后**（① 未合并则追加在 FAMA-77 写的同一位置）：`catalogue.ts` 路由联合与 ID 顺序表（`"MA-35"` 在 `"MA-34"` 之后、`"FA-37"` 之前）、`catalogue-ma.ts`、`textbook/index.ts`、`contracts/demo-textbook.ts`、`routes.ts`、`lazy-pages.ts`、`navigation.ts`（“预算与规划”子组）、`labels.ts`（`shell.optionValuation`：“期权价值评估” / “Option valuation”）、`icons.tsx`、`nav-icons.json`、UI-23 映射表、`demo-textbook.test.ts`（顺序串、路由表、样例数、分组表、分节计数、来源表加 `["MA-35", "/management/option-valuation", "/management/option", "FAMA-78"]`）、`App.test.tsx`、`app-route-table-baseline.ts`（注释 `// FAMA-78 (D1312): appended after lease-or-buy.`）、“登记”表各文件、contracts 子路径三处、`demo-answer-*` 两个支持文件、走查支持文件与 MA 走查慢测、`scripts/test-shard-weights.json` 末尾（D821）。
  - 用户文档：`docs/user/teaching-samples.md` 加“FAMA-78 / MA-35 起样例共 N 个”与“MA-35 起公司页有 N 行样例目录”两行（N 为合并时实际值）、表格在 MA-34 行之后加 MA-35 行；`docs/user/ui-guide.md` 加一行；`docs/user/management-accounting.md` 在租赁或购买决策节之后（① 未合并则在企业价值评估节之后）、`## 多产品本量利` 之前加 `## 期权价值评估 \`#/management/option-valuation\``，写入口、输入、整组规则、教学样例与对照（a、b、c、d、x），并写一句与股票价值评估页的区别。
- **与 ① MA-34**：同一批文件**都是追加**，相邻（MA-34 在前）。后合并者 rebase，把计数改为实际值、把 `walkthrough-ma-5` 标题改为 “MA-34 to MA-35”。
- **与 ③ B30**：B30 只改 26 个已有页面与其测试；本项不改那些页面文件，仅在登记处追加。本页新建时结果区标题直接用 `ov.results`。
- **不改**：股票价值评估页、股份支付页；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–f、w1、w2 的 11 个结果与 2 个论断逐值相符；复制原理与风险中性原理的 C、P 在精确值上相等，0 < p < 1；TV = C − IV 逐分成立且 TV ≥ 0；各值在“宽度”的界内（性质测试，固定种子） | 契约单测 |
| 2 | **字段与整组规则**：n1–n3、x、x′ 照上表；先 trim 再查长度；`-0` 为 `invalid`；r ≥ u 为 `rate_not_below_up_move`，r 比 u 低 0.01 合法；有字段错误时不判整组规则；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `option-valuation-claims.ts`；4 个格各有固定见证；d（S0 = K）归 `notInTheMoney`、b（TV = 0）归 `noTimeValue` 各有边界用例 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 与明细句渲染清单中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 96 项（① 先合并则 97）；严格 5 键；字段错误 → 400、整组规则 → 200 与 `invalid`，模型调用均 0 次；白名单 12 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 4 个分支；结构上界精确断言（中 359 / 中 + 原理 570 / 英 637 / 英 + 原理 1,141）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、整组规则、第 i 行；Tab 顺序；5 个字段 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → outOfScope → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 6.45、22.44、0.4815、0.5111、6.65，含两句 Claim 原文与明细句；步骤 4 论断随输入变化；步骤 5 整组规则与步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、MA-35 为新组“期权价值评估”唯一一行、分节计数、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P1′、P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在租赁或购买决策（或企业价值评估）之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-5` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、f、w1、w2、x、n3，确认“套期保值比率”“借款”“风险中性上行概率”“内在价值”“时间价值”“实值”说法正确；d 中平值期权“不处于实值”但有时间价值；c、f 中上行也不行权时期权价值为 0；口径第 5、6 条（各自舍入、p 可显示 0.0000）读者能理解；侧栏新图标在浅色与深色下可辨、且与“自制或外购”的分叉图标可区分 | QA 回执 |
| 16 | **界面可读性 5 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次 bigint 有理数运算；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +170 B | 导航一项 + 路由登记 + 标签键 + 图标路径（137 字符）。推导：FA-38 的 110 字符路径实测 +118 B；本项多 27 字符，未压缩最多再加 27 B，约 +145 B，取 +170 留余量 |
  | 新路由 `OptionValuation.tsx`（route） | ≤ +47,104 B | 共享入口 + 本页（D1287 通则）；三张表 11 行，与 FA-38 相当，取 FA-38 的预算（MA-33 实测 +44,663，FA-38 实测 +46,673） |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身 |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行 |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +170 --route src/option-valuation/OptionValuation.tsx=+47104 --chunk src/option-valuation/OptionValuation.tsx=+20480 --chunk assets/OptionValuation.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。若复用共享计算模块使 Vite 拆出共享 chunk、导致别的路由变化，停下报 PO。① 或 ③ 先合并时首屏基线随之变化，仍按 +170 计本项增量。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 精确分数（金额为分、百分比为万分之一）独立复算，只用标准库：

- 脚本与输出：[`FAMA-78-evidence/recompute-fama78.py`](FAMA-78-evidence/recompute-fama78.py) 与 `recompute-fama78.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-78-evidence/` 下运行 `python recompute-fama78.py > recompute-fama78.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(78)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例 a–f、w1、w2、x；每组断言复制原理与风险中性原理在精确值上相等、0 < p < 1；随机段 100,000 组的界值、宽度、4 格计数与 p 显示 0.0000 的行数；D990 结构上界与样例回答长度（中 + 原理 466、英 + 原理 1,033）及全文。
- 随机段只证明可达格与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 多期二叉树、布莱克—斯科尔斯模型、美式期权、股利调整、实物期权；
- 期权组合策略（保护性看跌、抛补看涨、对敲）；隐含波动率与由波动率推出 u、d；
- 股份支付的期权公允价值计量（FA，不改）；
- 读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1312 | FAMA-78 MA-35 期权价值评估：单期二叉树（S78 ②）（TL 已批准；已合并 #1174 `45dab9c`）：<br>① **范围**：欧式看涨期权的单期二叉树估值（复制原理与风险中性原理），看跌期权由平价关系得到；路由 `/management/option-valuation`，导航在“预算与规划”子组租赁或购买决策之后，侧栏名“期权价值评估”，图标“单期二叉树”（137 字符，D1292 ③）；样例 MA-35（S0 60、u 25%、d 20%、K 62、r 3%；Su 75、Sd 48、Cu 13、Cd 0、H 0.4815、B 22.44、C 6.45、p 0.5111、P 6.65、IV 0、TV 6.45），新开 MA 组“期权价值评估”（组名为 PO 假设，以 `textbookSampleGroups` 为准）；样例号 MA-35（原 S76 暂定的 MA-33 已给产品定价）；①② 都合并后样例 73、范围 97、导航 93、MA 组 20；不加迁移；<br>② **字段**：5 个，均必填；S0、K 0.01–9,999,999.99；u 0.01–1,000.00%；d 0.01–99.99%；r 0–100.00%（一期利率）；<br>③ **整组规则** `rate_not_below_up_move`（r ≥ u），处理照 FA-38 `term_exceeds_life`，✦ 原因 `ov.outOfScope`；<br>④ **计算**：bigint 精确分数，每个显示值只舍入一次（H、p 4 位，其余 2 位），半分远离零；TV = 已舍入 C − IV；表内其他关系在已舍入值上不保证逐分成立，固定说明写明；p 可显示 0.0000（精确值仍大于 0），固定说明写明；<br>⑤ **论断**：`moneyness`（S0 > K 为 inTheMoney）× `timeValue`（TV > 0 为 hasTimeValue），4 格全部可达且各有固定用例；相等归“不”；<br>⑥ **✦ 阻断顺序** pending → 有结果无原因 → outOfScope → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；结果区标题用 `ov.results`（D1313）；<br>⑦ **D990**：结构上界 中 359 / 中 + 原理 570 / 英 637 / 英 + 原理 1,141，余量 59；<br>⑧ **预算**：首屏 ≤ +170 B（图标路径 137 字符，按 FA-38 实测推导）；新路由 route ≤ +47,104 B，route chunk 与 `assets/OptionValuation.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查进 `walkthrough-ma-5`（D1134）；权重新键按 D821 追加在末尾；与 ① 同批文件都追加、MA-35 在 MA-34 之后，后合并者 rebase；<br>⑩ 不做多期树、布莱克—斯科尔斯、美式期权与股利调整；不改股票价值评估与股份支付页 | 场景 | 本书；`FAMA-78-evidence/`；[S78](S78.md) ②；FAMA-77（D1311）；FAMA-76（D1310）；FAMA-75（D1309）；D1298；D1280 ②；D1292 ③；D1313；D990；D1253；D1134；D821 |
