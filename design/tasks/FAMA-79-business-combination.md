# FAMA-79 企业合并：合并成本、商誉与同一控制下的初始投资成本（FA-39）

- 来源：[S79](S79.md) 有序 Backlog ①；设计决定 **D1315**（TL 分配编号；本书设计由 PO 决定）。样例号 FA-39；任务书号 FAMA-79（FAMA-78 为 S78 ② MA-35）。
- **排期**：一个开发位，与 ② [FAMA-80 可持续增长率](FAMA-80-sustainable-growth.md)（MA-36）、③ B31（见 [S79](S79.md)）并行，冲突域见下。
- 基线：main `c21eced`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（本项 ≤ 150 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-79-business-combination.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 FA-39” / “Load teaching sample FA-39”。
- **结构照 [FAMA-75](FAMA-75-lessor-lease.md)**（FA-38 出租人租赁，`packages/web/src/lessor-lease/`），**写法照 [FAMA-78](FAMA-78-option-valuation.md)**（MA-35，最近一本）。**凡本文没写的做法，一律照 FAMA-75 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason` 与 `useSampleDeepLink`（D1298）。下拉框照 FA-36（`packages/web/src/accounting-policy-change/accounting-policy-change-inputs.tsx:66`）。
- **登记顺序**：`optionValuation` 是 `c21eced` 上各登记处的末项；本项一律追加在它之后。② MA-36 追加在本项之后（本项未合并时在 `optionValuation` 之后）；② 先合并时，本项 rebase 后插在 `optionValuation` 与 `sustainableGrowth` 之间，使最终顺序固定为 `optionValuation`、`businessCombination`、`sustainableGrowth`。
- **与已有计算器的主要不同**：
  - **6 个字段**：5 个 `decimal` 金额或比例，加 1 个下拉框“合并类型”（非同一控制 / 同一控制）。
  - **两种类型、两种结果形态**：非同一控制显示合并成本、公允价值份额、商誉或营业外收入、少数股东权益；同一控制显示初始投资成本、差额及其冲减或增加资本公积。
  - 结果区另有一张**只显示的合并日分录表**（借 / 贷、科目、金额），不过账。
  - **没有整组规则**：所有合法输入都能算出结果；阻断只来自字段。
  - 两个论断 `controlType`（非同一控制 / 同一控制）× `consideration`（对价超过 / 不超过份额），**4 格全部可达**。
  - 新开 FA 组“企业合并”，FA 组数 +1。

## 来由

- **难点**：CPA《会计》“企业合并”章的初始计量。学生常错在五处：
  1. 不先判断合并类型：同一控制与非同一控制的计量基础完全不同；
  2. 同一控制下也去确认商誉：同一控制按被合并方**账面**净资产的份额入账，不按公允价值，不确认商誉；
  3. 同一控制下的差额冲错顺序：先冲资本公积（股本溢价），**不足部分**才冲留存收益；
  4. 非同一控制下把商誉记进个别报表：个别报表按合并成本记长期股权投资，商誉只在合并财务报表中体现；
  5. 合并成本低于公允价值份额时仍记负数商誉：差额经复核后计入当期损益（营业外收入）。
- **现状缺口**（`c21eced` 上实跑）：
  - P1：`git grep -n -I -e "business-combination" -e "businessCombination" -e "BusinessCombination" -e '"bcm\.' c21eced -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "FA-39" -e "fa39" -e "FAMA-79" c21eced -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - **前缀用 `bcm.` 而不用 `bc.`**：`git grep -n -I -e '"bc\.' c21eced -- packages` 有 262 行，都属 FA-25 借款费用（如 `packages/infra/test/support/textbook-walkthrough-fa25.ts:59`）。
  - P1′：`git grep -n -I -e "企业合并" -e "同一控制" -e "商誉" -e "goodwill" -e "business combination" c21eced -- packages scripts docs/user` 有命中，都属别的功能：FA-12 权益法的负商誉（`docs/user/ledger.md:102`）；FA-13 合并抵销假定非同一控制、公允价值等于账面价值（`docs/user/ledger.md:110`、`:112`）；FA-28 资产组商誉减值（`docs/user/ledger.md:255`–`:261`、`docs/user/ai.md:79`）。没有合并日初始计量的计算器。
  - P2：✦ 范围 97 个（`git --no-pager grep -c "kind: z.literal(" c21eced -- packages/core/src/contracts/ai-interpret.ts`），导航 93 个入口（`git --no-pager grep -c "{ to: " c21eced -- packages/web/src/app/navigation.ts`），样例 73 个（`packages/infra/test/http/demo-textbook.test.ts:190`）。
- **与已有页面的区别**：
  - FA-12 长期股权投资（权益法，`/equity-method`）算**重大影响**下的后续计量；本页算**取得控制**当日的初始计量。
  - FA-13 合并抵销（`/consolidation-elimination`）编合并工作底稿，第一组“取得”也显示购买日的应享份额、商誉与少数股东权益，但假定非同一控制、购买日公允价值等于账面价值（`docs/user/ledger.md:110`、`:112`），重点在其后的成本法与权益法对照和抵销分录；本页只算合并日，区分同一控制与非同一控制，公允价值可以不等于账面价值，并给出个别报表的合并日分录。两页不共用页面代码，本项不改 FA-13。
  - FA-28 资产减值的资产组商誉减值以商誉为输入；本页算出商誉，不做减值。

## 设计

### 口径（页面固定说明）

- 本页计算**控股合并**在合并日的初始计量：合并方或购买方以银行存款一次支付对价，取得被合并方 50% 以上的股权。
- **教学简化**（固定说明逐条写出）：
  1. 对价只有银行存款，不考虑发行股票或债券、直接相关费用与或有对价；
  2. 一次交易取得控制，不处理分步合并；
  3. 同一控制下“账面净资产”指被合并方在最终控制方合并财务报表中的账面价值，本页直接输入；
  4. 非同一控制下的商誉与营业外收入只在合并财务报表中体现，个别报表的长期股权投资按合并成本入账；
  5. 少数股东权益按可辨认净资产公允价值的份额计量；
  6. 两种类型都要填全部 5 个数，便于切换对照：同一控制不用公允价值，非同一控制不用资本公积；
  7. 不考虑所得税。
- 只计算，不读账，不生成凭证；分录表只显示。

### 输入（6 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| controlType | `controlType` | 合并类型 | Combination type | 下拉框：“非同一控制下” `nonCommon`（默认）/ “同一控制下” `common`；英文 “Not under common control” / “Under common control” |
| C | `consideration` | 支付的对价（银行存款） | Consideration paid in cash | 0.01–999,999,999.99 |
| p | `sharePercent` | 取得的股权比例（%） | Share acquired (%) | 50.01–100.00 |
| B | `bookNetAssets` | 被合并方账面净资产 | Acquiree's book net assets | 0–999,999,999.99 |
| V | `fairNetAssets` | 可辨认净资产公允价值 | Identifiable net assets at fair value | 0–999,999,999.99 |
| K | `sharePremium` | 合并方资本公积（股本溢价） | Acquirer's share premium | 0–999,999,999.99 |

- 下拉框照 FA-36（`accounting-policy-change-inputs.tsx:66`），在 5 个数字字段之前；默认 `nonCommon`，不会为空，但线上 `input` 中缺失或取其他值 → 400。
- 5 个数字字段最多 2 位小数；先 trim 再查长度（20 字符规则）；`-0` 为 `invalid`；字段规范化照 FAMA-75。p 的下限 50.01 表示取得控制。
- **没有整组规则**：任何 5 个合法数字与任一类型都能计算。

### 计算

金额以分、比例以万分之一表示，整数运算；**舍入一律半分远离零**，只在两个份额上各舍入一次，其余由已舍入的份额相减，逐分成立。

| 符号 | 项目 | 公式 | 适用 |
| --- | --- | --- | --- |
| SF | 可辨认净资产公允价值份额 | round(V × p) | 非同一控制 |
| GW | 商誉 | max(C − SF, 0) | 非同一控制 |
| BG | 计入营业外收入 | max(SF − C, 0) | 非同一控制 |
| NCI | 少数股东权益 | V − SF | 非同一控制 |
| SB | 初始投资成本 | round(B × p) | 同一控制 |
| D | 差额 | \|C − SB\| | 同一控制 |
| KR | 冲减资本公积（股本溢价） | C > SB 时 min(D, K)，否则 0 | 同一控制 |
| RE | 冲减留存收益 | C > SB 时 D − KR，否则 0 | 同一控制 |
| KA | 计入资本公积（股本溢价） | C ≤ SB 时 D，否则 0 | 同一控制 |

- **表内成立的等式**（契约单测与性质测试逐分断言）：非同一控制 GW − BG = C − SF，SF + NCI = V，SF ≤ V；同一控制 C > SB 时 KR ≤ K、SB + KR + RE = C、KA = 0；C ≤ SB 时 SB = C + KA、KR = RE = 0。所有值非负。
- **合并日分录**（只显示，不过账；金额为 0 的附加行不显示，前两行总显示）：

  | 类型 | 分录 |
  | --- | --- |
  | 非同一控制 | 借：长期股权投资 C；贷：银行存款 C |
  | 同一控制，C > SB | 借：长期股权投资 SB；借：资本公积——股本溢价 KR；借：盈余公积、利润分配——未分配利润 RE；贷：银行存款 C |
  | 同一控制，C ≤ SB | 借：长期股权投资 SB；贷：银行存款 C；贷：资本公积——股本溢价 KA |

  借贷合计逐分相等（复算随机段 0 行不平）。英文科目名：Long-term equity investment / Cash at bank / Share premium / Surplus reserve and retained earnings。

### 样例 FA-39

输入：非同一控制；C 9,000,000；p 80%；B 8,000,000；V 10,000,000；K 500,000。

| 项目 | 值 |
| --- | --- |
| 可辨认净资产公允价值份额 SF | 8,000,000.00 |
| **商誉 GW** | **1,000,000.00** |
| 计入营业外收入 BG | 0.00 |
| 少数股东权益 NCI | 2,000,000.00 |

分录：借：长期股权投资 9,000,000.00；贷：银行存款 9,000,000.00。论断：`controlType = nonCommon`，`consideration = exceeds`。

### 对照用例

除注明外同样例。数字全部来自复算输出。

| # | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | 改为同一控制 | SB 6,400,000.00；D 2,600,000.00；KR 500,000.00；RE **2,100,000.00**；KA 0.00；分录 4 行 | common；exceeds |
| b | 非同一控制，C 7,000,000 | SF 8,000,000.00；GW 0.00；BG **1,000,000.00**；NCI 2,000,000.00 | nonCommon；notExceeds |
| c | 同一控制，C 6,000,000 | SB 6,400,000.00；D 400,000.00；KA **400,000.00**；分录 3 行（贷方两行） | common；notExceeds |
| d | 非同一控制，C 8,000,000 | GW 0.00；BG 0.00 | nonCommon；notExceeds（C = SF 归“不超过”） |
| d′ | 同一控制，C 6,400,000 | D 0.00；KA 0.00；分录 2 行 | common；notExceeds（C = SB 归“不超过”） |
| e | 同一控制，K 3,000,000 | KR 2,600,000.00；RE 0.00；分录 3 行 | common；exceeds |
| e′ | 同一控制，K 2,600,000 | KR 2,600,000.00；RE 0.00（恰好冲完） | common；exceeds |
| f | 非同一控制，p 100% | SF 10,000,000.00；GW 0.00；BG 1,000,000.00；NCI **0.00** | nonCommon；notExceeds |
| g | 非同一控制，p 50.01%，B = V = 1,234,567.89 | SF 617,407.40；GW 8,382,592.60；NCI 617,160.49 | nonCommon；exceeds |
| g′ | 同 g，同一控制 | SB 617,407.40；KR 500,000.00；RE 7,882,592.60 | common；exceeds |
| h | 非同一控制，V 0 | SF 0.00；GW 9,000,000.00；NCI 0.00 | nonCommon；exceeds |
| w1 | 非同一控制，C = B = V = K = 999,999,999.99，p 50.01% | SF 500,099,999.99；GW 499,900,000.00；NCI 499,900,000.00 | nonCommon；exceeds |
| w2 | 同一控制，C = V = 999,999,999.99，p 50.01%，B = K = 0 | SB 0.00；RE 999,999,999.99 | common；exceeds |
| n1 | p = `50` | `sharePercent` 超出范围 | — |
| n2 | C = `0` | `consideration` 超出范围 | — |
| n3 | V = `10%` | `fairNetAssets` 格式错误（✦ 点名“可辨认净资产公允价值”） | — |
| n4 | V 清空 | `fairNetAssets` 的 `required`（✦ 点名“可辨认净资产公允价值”） | — |

- **4 格见证**：样例（nonCommon × exceeds）、b（nonCommon × notExceeds）、a（common × exceeds）、c（common × notExceeds）。
- **边界**：d（C = SF）、d′（C = SB）、e′（K 恰好冲完）、f（p = 100%，NCI = 0）、g 与 g′（份额舍入）各有固定用例。

### 宽度

- 合法值最宽 **14 字符**（`999,999,999.99`）：w1、w2。复算随机段 20,000 组（种子 79）：负值或宽于 14 字符 0 行、分录不平 0 行、越界 0 行。
- 规则 28 布局与窄屏量测按 14 字符验证。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `business-combination-claims.ts`） |
| --- | --- | --- |
| `controlType` | `nonCommon` / `common` | 取下拉框的值 |
| `consideration` | `exceeds` / `notExceeds` | 非同一控制：C > SF 为 `exceeds`；同一控制：C > SB 为 `exceeds`；相等归 `notExceeds` |

随机段 4 格计数：nonCommon × exceeds 5,471；nonCommon × notExceeds 4,520；common × exceeds 5,384；common × notExceeds 4,625。

### 三端措辞

- **说**：本页实际填入的 5 个数与合并类型；两条论断（Claim 原文）；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：商誉减值；合并日后的抵销分录与合并报表编制；分步合并；反向购买；递延所得税；直接相关费用与或有对价；“应当 / 不应当合并”的建议；判断某个具体交易属于哪种类型（类型由用户选择）。

### Claim 渲染清单

句子在 `business-combination-claim-text.ts`（照 `lessor-lease-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama79.py` 的 `CLAIM`），实现须逐字一致：

| 分支 | 中文 | 英文 |
| --- | --- | --- |
| controlType = nonCommon | 非同一控制：长期股权投资按合并成本 {C} 入账，可辨认净资产公允价值份额 {SF}，少数股东权益 {NCI}。 | Not under common control: the investment is carried at the {C} cost; the share of net assets at fair value is {SF} and the non-controlling interest {NCI}. |
| controlType = common | 同一控制：长期股权投资按被合并方账面净资产的 {p}% 入账，初始投资成本 {SB}，不确认商誉。 | Under common control: the investment is carried at {p}% of book net assets, {SB}, with no goodwill. |
| nonCommon × exceeds | 合并成本 {C} 超过所取得份额 {SF}，差额 {GW} 在合并财务报表中确认为商誉。 | The {C} cost exceeds the {SF} share, so the {GW} difference is goodwill in the consolidated statements. |
| nonCommon × notExceeds | 合并成本 {C} 不超过所取得份额 {SF}，差额 {BG} 计入当期营业外收入。 | The {C} cost does not exceed the {SF} share, so the {BG} difference is non-operating income of the period. |
| common × exceeds | 支付的对价 {C} 超过初始投资成本 {SB}，差额 {D} 先冲减资本公积（股本溢价）{KR}，不足部分冲减留存收益 {RE}。 | The {C} paid exceeds the {SB} initial cost, so the {D} difference reduces share premium by {KR}, then retained earnings by {RE}. |
| common × notExceeds | 支付的对价 {C} 不超过初始投资成本 {SB}，差额 {KA} 计入资本公积（股本溢价）。 | The {C} paid does not exceed the {SB} initial cost, so the {KA} difference is added to share premium. |

- 第二条论断的句子按 `controlType` 与 `consideration` 两个值选取；没有另外的明细句。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 参与合并的企业在合并前后均受同一方最终控制且非暂时性的，为同一控制下的企业合并：合并方按被合并方账面净资产的份额确认长期股权投资，与支付对价的差额调整资本公积（股本溢价），不足冲减的调整留存收益。 | Under common control (the same party ultimately controls both entities before and after, not transitorily) the acquirer carries the investment at its share of book net assets, and the difference from the price goes to share premium, then retained earnings. |
| 2 | 其余为非同一控制下的企业合并：购买方按合并成本确认长期股权投资，合并成本超过所取得可辨认净资产公允价值份额的差额，在合并财务报表中确认为商誉。 | Otherwise it is carried at cost, and any excess over the share of identifiable net assets at fair value is consolidated goodwill. |
| 3 | 合并成本小于该份额的差额，经复核后计入当期损益。 | A shortfall below that share is, after reassessment, recognised in profit or loss. |

### 结果 JSON 与 ✦ `businessCombination`

- **新范围** `businessCombination`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `optionValuation`（`:414` 附近）之后。本项单独合并后 `kind: z.literal(` **98** 项，①② 都合并后 99。回答上限 1200 字符。
- **线上 `input`**：`core/src/contracts/business-combination-schema.ts`，恰好 6 键的严格对象，值都是字符串（`controlType` 只能是 `nonCommon` 或 `common`）。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次。没有整组规则，因此没有 200 与 `invalid` 的情形。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 10 键：`fairShare`（SF）、`goodwill`（GW）、`bargainGain`（BG）、`nonControllingInterest`（NCI）、`bookShare`（SB）、`difference`（D）、`premiumReduced`（KR）、`retainedReduced`（RE）、`premiumAdded`（KA），金额都为 `fixed(cents, 2)` 字符串，不适用的类型为 `null`（非同一控制时后 5 个为 `null`，同一控制时前 4 个为 `null`）；`claims`（恰好 2 键）。**分录表不进 AI 上下文**。6 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-business-combination.ts`，照 `demo-ai-lessor-lease.ts`）：开头句同 FA-38；正文 = 事实句 + 两条 Claim（先 `controlType` 后 `consideration`）；教学开关开时追加 `"\n\n" + 原理段`。金额用 `demoAmount`；比例规范到 2 位小数。
  - 事实句：中文“以银行存款 {C} 取得被合并方 {p}% 的股权：被合并方账面净资产 {B}，可辨认净资产公允价值 {V}，合并方资本公积（股本溢价）{K}。”；英文“Paid {C} in cash for {p}% of the acquiree: book net assets {B}, identifiable net assets at fair value {V}, acquirer's share premium {K}.”
  - 原理段：“会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句 + “ Nothing is posted.”（FA 页照 FA-38 用“会计原理”。）
  - 样例（教学开 · 中文 **500** 字符；英文 + 原理 **1,077** 字符）；a（中文 + 原理 515；英文 + 原理 1,048）。全文见复算输出末尾。
- **D990**：
  - 登记照 FA-38（文件与行号见下“登记”表）；新文件 `demo-answer-cases-business-combination.ts`（照 `demo-answer-cases-lessor-lease.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–h、w1、w2；断言覆盖 4 个分支。
  - **结构上界**：4 个分支 × 中英 × 教学开关，每个金额占位取 `999,999,999.99`、比例取 `100.00`：中文 330 / 中文 + 原理 540 / 英文 589 / **英文 + 原理 1,102**；最宽分支中文 `common × exceeds`、英文 `nonCommon × notExceeds`；上限 1200，**余量 98**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**（都在 `optionValuation` 的对应行之后追加；开工时在实际 base 上重验）：

  | 文件 | `c21eced` 上 `optionValuation` 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | `:75`、`:217`、`:365` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:58`、`:127` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:126`、`:341` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:143`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:108` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:108`、`:244`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:156` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:87`、分派 `:220` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:63`、`:136`、`:208` |
  | `packages/infra/test/support/demo-answer-cases.ts` | 导入 `:65`、展开 `:144` |
  | `packages/infra/test/support/demo-answer-search-scopes.ts` | 导入 `:145`、论断函数 `:319` 起、条目 `:552`–`:553`；`slow` 清单 `:605` 按规则 37 实测决定 |
  | `docs/user/ai.md` | 期权价值评估行 `:111` 之后加一行（写明没有整组规则；6 个 `input` 键）；范围总数写合并时实测值 |

  contracts 子路径三处登记，各在 option-valuation 之后：`packages/core/package.json`（`:198`–`:200`）、`scripts/check-boundaries-data.mjs`（`:242`–`:244` 与 `:426`–`:428`）、`packages/core/test/package-exports.test.ts`（`:201`–`:203`）；新子路径为 `business-combination`、`business-combination-claims`、`business-combination-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/business-combination/BusinessCombination.tsx`（文件拆分照 `web/src/lessor-lease/`：`-form`、`-inputs`、`-result`、`-labels`、`-labels-en`、`use-business-combination`、`.css`；分录表另立 `business-combination-entries.tsx`）。结果区标题用 `bcm.results`“计算结果” / “Results”，`id="bcm-results"`（D1313 ②：`-results` 之前的部分 `bcm` 是单个词、不含连字符，`packages/web/test/results-heading.test.ts:28`–`:29` 的守护测试才会检查其键与文字）。结果区：
  1. **非同一控制**：表“合并成本与商誉” / “Cost and goodwill”（项目 / 值），5 行：合并成本 / Combination cost（C）；可辨认净资产公允价值份额 / Share of identifiable net assets at fair value（SF）；商誉 / Goodwill（GW）；计入营业外收入 / Non-operating income（BG）；少数股东权益 / Non-controlling interest（NCI）。
  2. **同一控制**：表“初始投资成本与差额” / “Initial cost and difference”，6 行：初始投资成本 / Initial investment cost（SB）；支付的对价 / Consideration paid（C）；差额 / Difference（D）；冲减资本公积（股本溢价） / Reduces share premium（KR）；冲减留存收益 / Reduces retained earnings（RE）；计入资本公积（股本溢价） / Added to share premium（KA）。
  3. 表“合并日分录（只显示，不过账）” / “Entry on the combination date (display only, not posted)”，3 列：借 / 贷（Dr / Cr）、科目 / Account、金额 / Amount；行按“计算”节分录表。
  4. 表下论断句（先 `controlType` 后 `consideration`），再是固定说明（口径 7 条）。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读企业合并” / “Interpret the business combination”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序（没有整组规则，故无 `outOfScope`）：

  ```text
  bcm.pending（解读中） → 有结果则无原因 → firstFieldReason(state, t, "bcm")（bcm.fixField / bcm.missingField）
  ```

  `bcm.pending`、`bcm.fixField`、`bcm.missingField` 的中英文逐字照 FA-38 的 `ll.*` 同名键（`packages/web/src/lessor-lease/lessor-lease-labels.ts`、`-labels-en.ts`）。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/business-combination-loading.test.tsx`（照 `lessor-lease-loading.test.tsx`）。
- **让回答过时的入口**：合并类型改变；5 个数字字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=FA-39`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 合并类型 + 5 个数字字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：p 由 `80` 改为 `80.001` → 过时（`invalid`）；改为 `80.0` 或 `080` → 不过时。
  - **合法修改**：合并类型改为同一控制（a）→ 结果区换成“初始投资成本与差额”表，`controlType` 与 `consideration` 句换成同一控制的本语言句子；改回非同一控制、C 改为 7000000（b）→ `consideration` 变为 `notExceeds`。
  - **第 i 行**：有回答且面板打开时清空 V：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“可辨认净资产公允价值”。面板打开时输入变无效，面板随即关闭（D1273 ②），焦点回 ✦。
- **Tab 顺序**：合并类型、C、p、B、V、K、“载入教学样例 FA-39”、✦，由组件测试断言；下拉框用方向键切换。
- **输入方式**：5 个数字字段都为 `inputMode="decimal"`，由组件测试逐字段断言。
- **规则 28 布局**：照 FA-38；值列与金额列按 14 字符验证。
- **红绿主题**：本页金额都不为负；商誉与营业外收入不用颜色区分，只用文字；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/equity-method"`（`:86`）之后加 `"/business-combination"`，路径（“两家并入一家”：左侧两个小方块各连一线到右侧大方块）：

  ```text
  M3 4h5v5H3ZM3 15h5v5H3ZM14 8h7v8h-7ZM8 6.5L14 10M8 17.5L14 14
  ```

  61 字符。`design/tasks/UI-23-evidence/nav-icons.json` 在 `"/equity-method"`（`:196`–`:199`）之后同步加该键（`meaning`：“两家并入一家 = 企业合并取得控制”），否则 UI-23 的 t1 失败；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行之后追加一行并注明“FAMA-79 追加”，计数行同步改写（与 ② 都追加时后合并者 rebase）。与 `/consolidation-elimination`（`icons.tsx:87`–`:88`，上一下二的母子公司结构）区别在左二右一、方块直角；若实现者或 QA 认为两者不易区分，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-75“D1253 自查”的冷路径与已加载路径；清空的字段改为 V。
- **窄屏**：390 px，中、英各一次，用 w1（非同一控制）、w2（同一控制，分录 3 行）与 n3（V = `10%`）。量测项照 FAMA-75：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Share of identifiable net assets at fair value”，最长字段标签 “Identifiable net assets at fair value”，最长科目 “Surplus reserve and retained earnings”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“可辨认净资产公允价值”。”在 ✦ `title` 与页面说明中一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-fa39-gui.slow.test.ts`（照 `textbook-sample-fa38-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 FA 节新组“企业合并”的 FA-39 行“打开”；落在 `#/business-combination`，6 个字段已填好（合并类型为非同一控制），地址里已没有 `sample`。
  2. “合并成本与商誉”表 5 行与样例逐值相符；分录表 2 行；论断句为 `nonCommon` 与 `nonCommon × exceeds` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **9,000,000.00、8,000,000.00、1,000,000.00、2,000,000.00**，含两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：合并类型改为同一控制（a）：“初始投资成本与差额”表 SB 6,400,000.00、KR 500,000.00、RE 2,100,000.00，分录 4 行，两句论断换成同一控制的本语言句子；再开 ✦，回答引用 **6,400,000.00、2,600,000.00、500,000.00、2,100,000.00**。改回非同一控制、C 改为 7000000（b）：BG 1,000,000.00，`consideration` 变为 `notExceeds` 的本语言句子。
  5. **可见的阻断**：清空 V：✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“还缺“可辨认净资产公允价值”……”；点击与 Enter 都不发 `/ai/interpret` 请求。V 改为 `10%`：原因变为“先修正“可辨认净资产公允价值”。”。
  6. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-fa39.ts`（照 `textbook-walkthrough-fa38.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa38` 导出（`:48`）之后导出 `walkFa39`；按文件头规则（`:5`–`:6`），在用例 `walkthrough-fa-6`（`:137`）中 `walkFa38` 调用（`:149`）之后、FA-2 之前调用；文件头 FAMA-75 说明（`:21`–`:24`）之后加一行 FAMA-79 说明。该用例超过 60 s（看最近一次 Full 的实测）时按 D1134 拆分并补一行拆分说明。步骤（只用键盘）：打开 FA-39 → 核对结果与分录 → ✦ 回答 → 改为同一控制（a）→ 改回非同一控制并把 C 改为 7000000（b）→ 清空 V。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红、n3 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s79-business-combination.test.ts`，照 `ai-interpret-fa-s77-lessor-lease.test.ts`）：样例、a–h 得到完整回答且只含对应取值的说法；n1–n4 与 `controlType` 取其他值 → 400，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa39-business-combination.test.ts`，照 `fa38-lessor-lease.test.ts`：样例、a、c 的完整计算与分录借贷相等。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `c21eced` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | 相近功能（FA-12、FA-13、FA-28）；本项加入实现后逐条分类 | PR 在 head 上重跑并分类 |
| P3 | `git grep -n -I -e "toHaveLength(73)" -e "样例共 73" -e "73 行" -e "目录 73" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "equity-method" -e "option-valuation" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-38" -e "MA-35" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 FA 走查 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `c21eced` | 本项单独合并后 | ①② 都合并后 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 73（FA 38） | 74（FA 39） | **75** | `demo-textbook.test.ts:190`；契约上限 `.max(100)` 不触及 |
  | FA 分组数 | 27 | **28** | 28 | `demo-textbook.test.ts:266` `["FA", 38, 27]` → `["FA", 39, 28]` |
  | ✦ 范围 | 97 | 98 | **99** | 见 P2 命令 |
  | 导航 | 93 | 94 | **95** | 见 P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"FA-39"` 加在 `"MA-35"`（`:232`）之后、`"FA-37"`（`:233`）之前；② 的 `"MA-36"` 在 `"FA-39"` 之后。契约顺序串（`demo-textbook.test.ts:75`）末尾因此为 “… FA-38 MA-34 MA-35 FA-39 MA-36 FA-37”。
  - `references` 写 `{ book: "cpa-kuaiji", chapters: ["企业合并"] }`。FA 节分组取 `preferredBooks` 中的 CPA《会计》章名（`packages/core/src/contracts/demo-textbook.ts:193`、`:209`–`:216`），得新组“企业合并”；组按目录中首次出现排序，故位于“会计政策、会计估计变更和差错更正”（`demo-textbook.test.ts:234`）之后、“职工薪酬”（`:235`）之前，分组表在两行之间加 `["FA", "企业合并", ["FA-39"]]`。组名以 `textbookSampleGroups` 实际输出为准；不符时停下报 PO。
  - 来源表在 MA-35 行（`demo-textbook.test.ts:488`）之后加 `["FA-39", "/business-combination", "/business", "FAMA-79"]`（第三列照相邻行的前缀写法，以实际 base 为准）。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateBusinessCombination(" -e "businessCombinationClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`businessCombinationClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“金融工具与长期投资”子组 → “企业合并”页（长期股权投资（权益法）之后、合并抵销之前），结果区标题“计算结果”旁一个 ✦“解读企业合并”。6 个字段都有效时可按；按下后面板先念页面上实际填的 5 个数，再给两条论断：合并类型与计量基础（样例“非同一控制：长期股权投资按合并成本 9,000,000.00 入账，可辨认净资产公允价值份额 8,000,000.00，少数股东权益 2,000,000.00。”）与差额去向（“合并成本 9,000,000.00 超过所取得份额 8,000,000.00，差额 1,000,000.00 在合并财务报表中确认为商誉。”）；教学开关开时追加 3 句原理。公司页样例目录的 FA-39 行可直达本页（`?sample=FA-39`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时点名**第一个出问题的字段**（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `business-combination-claim-text.ts` 的同一组句子（规则 31），判定只在 `business-combination-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断只来自字段。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、字段组标题、6 个字段标签与下拉选项、三张结果表的列头与行标签、分录表科目、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 与 w2 英文（14 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、第一张结果表首行用 `expectInView` 断言；样例与 a 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 a（同一控制）一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/business-combination` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,102 ≤ 1200（余量 98）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达合并类型、5 个数字字段、样例按钮、✦；Esc 收起后焦点回到 ✦。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-fa39.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化用 `roundedUnits` / `fixed`；百分之一解析导入 `hundredths`，不另写；✦ 原因与深链只用 `management/calculator-page.ts`；下拉框写法照 FA-36，不另造组件 | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" <head> -- packages/web/src/business-combination` 为 0 行 |
| 命名 | 标识符前缀 `businessCombination`（类型 `BusinessCombination*`），文件与目录 `business-combination*`；页面文案键前缀 `bcm.`，导航键 `shell.businessCombination`；字段键用上表英文业务名，不用 `C`、`p`、`K` 缩写 | 组件测试断言 `bcm.*` 中英键集合相同 |
| 整数计算 | 计算只在 calc 文件一处，金额为分、比例为万分之一的整数运算，不出现 `toFixed`、浮点乘除 | PR 附 `git grep -n -E "toFixed|parseFloat" <head> -- packages/core/src/contracts/business-combination*` 为 0 行 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/business-combination/`；契约 `core/src/contracts/business-combination*.ts`（`business-combination`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/business-combination.ts` 与 `ai-interpret-scopes/business-combination.ts`；演示 `infra/src/demo-ai-business-combination.ts`；标签 `web/src/ai-interpret/interpret-labels-business-combination.ts`；样例 `core/src/textbook/fa39-business-combination.ts`、`fa39-business-combination-contrasts.ts`、`business-combination-types.ts`、`figures-fa39.ts`；D990 用例文件、E2E、走查支持文件、HTTP、场景与页面测试。
- **教材共享面、共用文件**（都只追加）：`catalogue.ts` 路由联合与 ID 顺序表、`catalogue-fa.ts`（FA-38 导入 `:41`、figures `:71`、条目 `:258`–`:263` 之后）、`textbook/index.ts`（FA-38 块 `:616`–`:631` 之后）、`contracts/demo-textbook.ts`（路由表 `:53` `/equity-method` 附近）、`routes.ts`（`:50` 之后）、`lazy-pages.ts`、`navigation.ts`（“金融工具与长期投资”子组 `:95` 之后）、`labels.ts`（`shell.businessCombination`：“企业合并” / “Business combination”，中文 `:75`、英文 `:232` 之后）、`icons.tsx`、`nav-icons.json`、UI-23 映射表、`demo-textbook.test.ts`（顺序串 `:75`、路由表 MA-35 行 `:174` 之后、样例数 `:190`、分组表、分节计数 `:266`、来源表 `:488` 之后）、`App.test.tsx`（`:493` 之后）、`app-route-table-baseline.ts`（`:109` 与 `:686` 附近，注释 `// FAMA-79 (D1315): appended after equity-method.`）、“登记”表各文件、contracts 子路径三处、`demo-answer-*` 两个支持文件、走查支持文件与 FA 走查慢测、`scripts/test-shard-weights.json` 末尾（D821）。
  - 用户文档：`docs/user/teaching-samples.md` 加“FAMA-79 / FA-39 起样例共 N 个”与“FA-39 起公司页有 N 行样例目录”两行（N 为合并时实际值），表格在 MA-35 行（`:190`）之后加 FA-39 行；`docs/user/ui-guide.md` 在 FAMA-78 行（`:235`）之后加一行；`docs/user/ledger.md` 在出租人租赁节（`:344`–`:353`）之后、`## 成本结转过账`（`:355`）之前加 `## 企业合并（FA-39，S79）`，写入口、输入、两种类型、教学样例与对照（a、b、c、d），并写一句与 FA-12、FA-13 的区别。
- **与 ② MA-36**：同一批共享文件**都是追加**；登记处顺序固定为 `optionValuation`、`businessCombination`、`sustainableGrowth`，目录顺序 FA-39 在 MA-36 之前。导航（本项在“金融工具与长期投资”，② 在“预算与规划”）与图标位置不相邻。后合并者 rebase，把计数改为实际值。
- **与 ③ B31**：B31 只改债券价值评估与企业价值评估两页及其测试支持；本项不碰。
- **与 ④ 权重重标定**：④ 在 ①② 合并后才开工，本项新键按 D821 追加在 `scripts/test-shard-weights.json` 末尾。
- **不改**：FA-12、FA-13、FA-28 页面与契约；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–h、w1、w2 的结果与 2 个论断逐值相符；“计算”节的等式逐分成立、所有值非负、分录借贷相等；各值在“宽度”的界内（性质测试，固定种子） | 契约单测 |
| 2 | **字段**：n1–n4 照上表；先 trim 再查长度；`-0` 为 `invalid`；p 50.01 合法、50 超出范围；B、V、K 可为 0；下拉框默认非同一控制；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `business-combination-claims.ts`；4 个格各有固定见证；d（C = SF）与 d′（C = SB）归 `notExceeds` 各有边界用例 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 98 项（② 先合并则 99）；严格 6 键；字段错误与 `controlType` 非法 → 400，模型调用 0 次；白名单 10 键，不适用的为 `null`；分录不进上下文；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 4 个分支；结构上界精确断言（中 330 / 中 + 原理 540 / 英 589 / 英 + 原理 1,102）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；5 个数字字段 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 9,000,000.00、8,000,000.00、1,000,000.00、2,000,000.00，含两句 Claim 原文；步骤 4 切换类型后回答引用 6,400,000.00、2,600,000.00、500,000.00、2,100,000.00，论断随输入变化；步骤 5 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、FA-39 为新组“企业合并”唯一一行且位于“会计政策……”组之后、“职工薪酬”组之前、分节计数、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P1′、P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“金融工具与长期投资”子组在长期股权投资（权益法）之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-fa-6` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、d′、e′、f、g、w1、w2、n3，确认“同一控制”“非同一控制”“合并成本”“初始投资成本”“商誉”“少数股东权益”“股本溢价”“留存收益”说法正确；a 中先冲资本公积、不足再冲留存收益；b 中负差额计入营业外收入而不是负商誉；口径第 4、6 条读者能理解；侧栏新图标在浅色与深色下可辨、且与合并抵销图标可区分 | QA 回执 |
| 16 | **界面可读性 5 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次整数运算；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +150 B | 导航一项 + 路由登记 + 标签键 + 图标路径（61 字符）。FA-38 的 110 字符路径实测 +118 B，本项路径短 49 字符，取 FA-38 同额 +150 |
  | 新路由 `BusinessCombination.tsx`（route） | ≤ +48,128 B | 共享入口 + 本页（D1287 通则）。FA-38 实测 +46,673；本页多一个下拉框与一张分录表，两种结果形态，取 +48,128 |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身 |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行（新组标题由数据生成） |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +150 --route src/business-combination/BusinessCombination.tsx=+48128 --chunk src/business-combination/BusinessCombination.tsx=+20480 --chunk assets/BusinessCombination.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。② 或 ③ 先合并时首屏基线随之变化，仍按 +150 计本项增量。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、比例为万分之一）独立复算，只用标准库：

- 脚本与输出：[`FAMA-79-evidence/recompute-fama79.py`](FAMA-79-evidence/recompute-fama79.py) 与 `recompute-fama79.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-79-evidence/` 下运行 `python recompute-fama79.py > recompute-fama79.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(79)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例 a–h、w1–w3 的结果与分录；随机段 20,000 组的 4 格计数、分录不平行数、越界行数（两种类型分别检查“计算”节的等式）与宽度；D990 结构上界与样例、a 的回答长度及全文；图标路径与长度。
- 随机段只证明可达格与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 吸收合并与新设合并；分步合并；反向购买；
- 以发行股票、债券或非现金资产作为对价；直接相关费用；或有对价；
- 合并日后的抵销分录与合并报表编制（FA-13，不改）；商誉减值（FA-28，不改）；
- 被合并方原有商誉、递延所得税；
- 读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1315 | FAMA-79 FA-39 企业合并：合并成本、商誉与同一控制下的初始投资成本（S79 ①）（TL 已批准）：<br>① **范围**：控股合并在合并日的初始计量，区分同一控制与非同一控制；路由 `/business-combination`，文案键前缀 `bcm.`（`bc.` 已被 FA-25 借款费用占用），导航在“金融工具与长期投资”子组长期股权投资（权益法）之后，侧栏名“企业合并”，图标“两家并入一家”（61 字符，D1292 ③）；样例 FA-39（非同一控制，C 9,000,000、p 80%、B 8,000,000、V 10,000,000、K 500,000；SF 8,000,000、商誉 1,000,000、少数股东权益 2,000,000），新开 FA 组“企业合并”（在“会计政策……”组之后、“职工薪酬”组之前；组名以 `textbookSampleGroups` 为准）；①② 都合并后样例 75、范围 99、导航 95、FA 组 28；不加迁移；<br>② **字段**：6 个，均必填；合并类型下拉框（默认非同一控制）；C 0.01–999,999,999.99；p 50.01–100.00%；B、V、K 0–999,999,999.99；两种类型都填全部字段；<br>③ **没有整组规则**；<br>④ **计算**：分与万分之一的整数运算，只在 SF 与 SB 两个份额上各舍入一次（半分远离零），其余逐分相减；结果区另有只显示的合并日分录表，0 金额附加行不显示；<br>⑤ **论断**：`controlType`（取下拉框）× `consideration`（对价大于份额为 exceeds，相等归 notExceeds），4 格全部可达且各有固定用例；<br>⑥ **✦ 阻断顺序** pending → 有结果无原因 → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；结果区标题用 `bcm.results`，`id="bcm-results"`（D1313 ②）；<br>⑦ **D990**：结构上界 中 330 / 中 + 原理 540 / 英 589 / 英 + 原理 1,102，余量 98；<br>⑧ **预算**：首屏 ≤ +150 B；新路由 route ≤ +48,128 B，route chunk 与 `assets/BusinessCombination.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查进 `walkthrough-fa-6`（D1134）；权重新键按 D821 追加在末尾；与 ② 同批文件都追加，登记顺序 `optionValuation`、`businessCombination`、`sustainableGrowth`，后合并者 rebase；<br>⑩ 不做吸收 / 新设 / 分步合并、反向购买、非现金对价与或有对价；不改 FA-12、FA-13、FA-28 | 场景 | 本书；`FAMA-79-evidence/`；[S79](S79.md) ①；D1314；FAMA-75（D1309）；FAMA-78（D1312）；D1298；D1280 ②；D1292 ③；D1313；D990；D1253；D1134；D821 |
