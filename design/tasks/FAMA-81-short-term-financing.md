# FAMA-81 短期筹资：放弃现金折扣的成本与短期借款实际利率（MA-37）

- 来源：[S79](S79.md) 有序 Backlog ⑤（候补，TL 派发）；设计决定 **D1319**（TL 分配编号；本书设计由 PO 决定，随本书 PR 评审）。样例号 MA-37；任务书号 FAMA-81。
- **排期**：一个开发位。S79 ①–④ 都已合并（① #1181、② #1180、③ #1179、④ #1185 → `8d829df4`），本项单独开发，与 S79 其余项无并行冲突。
- 基线：main `8d829df4`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（本项 ≤ 150 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-81-short-term-financing.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-37” / “Load teaching sample MA-37”。
- **结构照 [FAMA-80](FAMA-80-sustainable-growth.md)**（MA-36 可持续增长率，`packages/web/src/sustainable-growth/`，已合并 #1180）；**整数字段照 [FAMA-75](FAMA-75-lessor-lease.md)**（FA-38 的 `lessorLeaseFieldWhole`，`packages/core/src/contracts/lessor-lease-fields.ts:38`–`:40`，`inputMode="numeric"` 见 `packages/web/src/lessor-lease/lessor-lease-inputs.tsx:44`）。**凡本文没写的做法，一律照 FAMA-80 的对应小节与实现**：字段规范化、20 字符规则、整组规则处理、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason` 与 `useSampleDeepLink`（D1298）。
- **登记顺序**：`sustainableGrowth` 是 `8d829df4` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:422`–`:424`）。本项一律追加在 `sustainableGrowth` 之后。
- **与 FAMA-80 的主要不同**：
  - **5 个字段**：3 个百分比（`decimal`），2 个天数（**整数**，照 FA-38）。
  - **整组规则** `credit_not_after_discount`（信用期不晚于折扣期），处理照 MA-36 的 `retained_roe_not_below_one`。
  - **一个论断** `financing`，三个取值 `borrowToTakeDiscount` / `forgoDiscount` / `indifferent`，按**整数交叉相乘**判定（最大积 3.65 × 10^10，在 `Number.MAX_SAFE_INTEGER` 内；用 bigint 亦可）。显示值相等时仍可能判为“借款”（用例 b′）。
  - 加入已有 MA 组“营运资本管理”（与 MA-20、MA-25、MA-26 同组），MA 组数不变。

## 来由

- **难点**：CPA《财务成本管理》“营运资本管理”章短期债务筹资中的商业信用与短期借款。学生常错在五处：
  1. 放弃现金折扣的成本写成折扣率本身，或忘了除以（1 − 折扣率）：正确是 折扣率 ÷（1 − 折扣率）× 360 ÷（信用期 − 折扣期）；
  2. 天数用信用期而不是“信用期 − 折扣期”：放弃折扣多占用的只是两者之差；
  3. 补偿性余额下仍把名义利率当实际利率：可动用的只有（1 − 补偿性余额比例），实际利率 = 名义利率 ÷（1 − 比例）；
  4. 决策方向记反：放弃折扣成本**高于**借款实际利率时应借款享受折扣，低于时才放弃；
  5. 把“显示相等”读成“两种做法成本相同”：用例 b′ 显示都是 18.18%，精确值放弃折扣成本更高。
- **现状缺口**（`8d829df4` 上实跑）：
  - P1：`git grep -n -I -e "short-term-financing" -e "shortTermFinancing" -e "ShortTermFinancing" -e '"stf\.' 8d829df4 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-37" -e "ma37" -e "FAMA-81" 8d829df4 -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - P2：✦ 范围 99 个（`git --no-pager grep -c "kind: z.literal(" 8d829df4 -- packages/core/src/contracts/ai-interpret.ts`）、导航 95 个入口（`git --no-pager grep -c "{ to: " 8d829df4 -- packages/web/src/app/navigation.ts`）、样例 75 个（`packages/infra/test/http/demo-textbook.test.ts:192`）。
- **与已有页面的区别**：
  - MA-25 信用政策决策（`/management/credit-policy`，`docs/user/management-accounting.md` “信用政策决策”节）站在**卖方**，比较给不给客户现金折扣、放宽多少信用期带来的收益与成本；本页站在**买方**，比较放弃供应商给的现金折扣的成本与短期借款的实际利率，回答“借钱提前付款享受折扣，还是放弃折扣到期再付”。两页不共用页面代码，本项不改 MA-25。
  - MA-26 最佳现金持有量（`docs/user/management-accounting.md:212`）求现金持有量；本页不求持有量，也不算借多少钱。

## 设计

### 口径（页面固定说明）

- 本页比较**放弃现金折扣的成本**与**短期借款的实际年利率**，给出按本页口径的选择。
- **教学简化**（固定说明逐条写出）：
  1. 一年按 **360 天**计算；
  2. 只考虑一个折扣档（如“2/10，n/30”）：折扣期内付款享受折扣，否则在信用期末付全款；
  3. 短期借款按**收款法**付息（到期一次还本付息），补偿性余额不计息；不考虑贴现法、加息法与周转信贷承诺费；
  4. 各值按精确数计算后**各自**舍入到 2 位；比较按精确值进行，所以两个结果显示相同时也可能判为“借款享受折扣”；
  5. 不考虑借款手续费、供应商关系与延期付款的信用损失。
- 只计算，不读账，不生成凭证。

### 输入（5 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 | 类型 |
| --- | --- | --- | --- | --- | --- |
| d | `discountRate` | 现金折扣率（%） | Cash discount (%) | 0.01–99.99 | `decimal`，至多 2 位小数 |
| D | `discountDays` | 折扣期（天） | Discount period (days) | 0–365 | 整数 |
| N | `creditDays` | 信用期（天） | Credit period (days) | 1–365 | 整数 |
| r | `loanRate` | 短期借款名义年利率（%） | Nominal loan rate (% a year) | 0.01–100.00 | `decimal`，至多 2 位小数 |
| k | `compensatingBalance` | 补偿性余额比例（%） | Compensating balance (%) | 0–99.99 | `decimal`，至多 2 位小数 |

- 先 trim 再查长度（20 字符规则）；`-0` 为 `invalid`；`d` 上限 99.99（100% 时公式分母为 0）、`k` 上限 99.99（同理）。
- **整数字段**：D、N 照 FA-38 的 `lessorLeaseFieldWhole`：不接受小数点（`30.5`、`30.0` 都为 `invalid`），`inputMode="numeric"`；其余 3 个 `inputMode="decimal"`。
- **整组规则** `credit_not_after_discount`：N ≤ D 时违反（放弃折扣不多占用任何天数，公式不适用）。**只在 5 个字段都有效时判定**；有字段问题时只报字段问题。违反时 `{ status: "invalid", issues: [{ path: [], code: "credit_not_after_discount" }] }`；页面结果区只显示规则文案“信用期不晚于折扣期，先修改输入” / “The credit period is not after the discount period; change the inputs”，不显示旧结果；✦ 为 `blocked`，原因 `stf.outOfScope`；HTTP 解读请求 200 与 `invalid`，模型调用 0 次。全部照 MA-36 的 `retained_roe_not_below_one`。用例 e′（N = D + 1）即合法。

### 计算

百分比以万分之一（即百分之一个百分点，同 FA-38 的 `hundredths`）表示的整数输入，天数为整数；精确分数计算，**舍入一律半分远离零**，每个显示值只舍入一次。

| 符号 | 项目 | 公式（精确） | 显示（百分数 2 位） |
| --- | --- | --- | --- |
| C | 放弃现金折扣的成本 | d ÷ (1 − d) × 360 ÷ (N − D) | round(d × 360 × 10^4 ÷ ((10^4 − d) × (N − D))) 个万分之一 |
| U | 实际可用借款比例 | 1 − k | 10^4 − k 个万分之一（无需舍入） |
| E | 短期借款实际利率 | r ÷ (1 − k) | round(r × 10^4 ÷ (10^4 − k)) 个万分之一 |

- **论断 `financing`**（整数交叉相乘，不用显示值）：记 L = d × 360 × (10^4 − k)，R = r × (10^4 − d) × (N − D)：
  - `borrowToTakeDiscount`：L > R（C > E）；
  - `forgoDiscount`：L < R（C < E）；
  - `indifferent`：L = R（C = E）。
- L、R 最大 3.65 × 10^10（复算输出“交叉相乘最大值”），在 2^53 内；用 `number` 或 bigint 都可，但**不得**用浮点除法后比较。

### 样例 MA-37

供应商信用条件“2/10，n/30”；银行短期借款名义年利率 12%，要求 20% 补偿性余额。输入：d 2%；D 10；N 30；r 12%；k 20%。

| 项目 | 值 |
| --- | --- |
| **放弃现金折扣的成本 C** | **36.73%** |
| 实际可用借款比例 U | 80.00% |
| **短期借款实际利率 E** | **15.00%** |

论断：`financing = borrowToTakeDiscount`。

### 对照用例

除注明外同样例。数字全部来自复算输出。

| # | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | d 1，N 60（“1/10，n/60”） | C 7.27%；E 15.00% | `forgoDiscount` |
| b | d 1，r 10，k 45 | C 18.18%；U 55.00%；E 18.18%（精确都是 2/11） | `indifferent` |
| b′ | d 1，r 18.18，k 0 | C 18.18%；U 100.00%；E 18.18% | `borrowToTakeDiscount`（显示相等，精确 C = 2/11 ≈ 18.1818% 大于 18.18%） |
| c | D 0（“n/30”前付款即折扣） | C 24.49% | `borrowToTakeDiscount` |
| d | k 0 | U 100.00%；E 12.00%（= 名义利率） | `borrowToTakeDiscount` |
| e | N 10（= D） | — | 整组规则 `credit_not_after_discount` |
| e′ | N 11 | C **734.69%** | `borrowToTakeDiscount` |
| w1 | d 99.99，D 0，N 1，r 0.01，k 0 | C **359,964,000.00%**；E 0.01% | `borrowToTakeDiscount` |
| w2 | d 0.01，D 0，N 365，r 100，k 99.99 | C 0.01%；U **0.01%**；E **1,000,000.00%** | `forgoDiscount` |
| n1 | N = `30.5` | `creditDays` 格式错误（整数字段） | — |
| n2 | d = `0` | `discountRate` 超出范围 | — |
| n3 | r = `12%` | `loanRate` 格式错误（✦ 点名“短期借款名义年利率（%）”） | — |
| n4 | k 清空 | `compensatingBalance` 的 `required`（✦ 点名“补偿性余额比例（%）”） | — |

- **3 个取值见证**：样例（`borrowToTakeDiscount`）、a（`forgoDiscount`）、b（`indifferent`）。
- **边界**：b′（显示相等、精确不等）、c（D = 0 合法）、d（k = 0 时 E = r）、e 与 e′（整组规则两侧）各有固定用例。

### 宽度

- C 合法值最宽 **14 字符**（`359,964,000.00`，w1）；E 最宽 12 字符（`1,000,000.00`，w2）；U 最宽 6 字符（`100.00`）。复算随机段 20,000 组（种子 81）：C 宽于 14 或 E 宽于 12 字符 0 行、非正值 0 行。
- 值列不带 `%`，单位写在行标签里。规则 28 布局与窄屏量测按 **14 字符**验证（与 FAMA-78 相同）。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/short-term-financing-claims.ts`） |
| --- | --- | --- |
| `financing` | `borrowToTakeDiscount` / `forgoDiscount` / `indifferent` | 见“计算”节，整数交叉相乘 |

随机段计数：`borrowToTakeDiscount` 6,076；`forgoDiscount` 4,039；`indifferent` 0（由固定用例 b 见证）；整组规则（不计算）9,885。

### 三端措辞

- **说**：本页实际填入的 5 个值；放弃折扣成本与借款实际利率的计算式（方法句）；`financing` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：贴现法、加息法下的实际利率；周转信贷协定的承诺费；具体应借多少钱、何时还款；“最优”“更好”；卖方信用政策（MA-25：应收账款机会成本、坏账、收账费用）；最佳现金持有量（MA-26）。

### Claim 渲染清单

句子在 `core/src/contracts/short-term-financing-claim-text.ts`（照 `core/src/contracts/sustainable-growth-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama81.py` 的 `CHOICE`），实现须逐字一致：

| 取值 | 中文 | 英文 |
| --- | --- | --- |
| borrowToTakeDiscount | 放弃现金折扣的成本 {C}% 高于短期借款实际利率 {E}%，按本页口径应借入短期借款，在折扣期内付款享受折扣。 | The {C}% cost of forgoing the discount is above the {E}% effective loan rate, so on this page's basis the company should borrow and pay within the discount period. |
| forgoDiscount | 放弃现金折扣的成本 {C}% 低于短期借款实际利率 {E}%，按本页口径应放弃折扣，在信用期末付款。 | The {C}% cost of forgoing the discount is below the {E}% effective loan rate, so on this page's basis the company should forgo the discount and pay at the end of the credit period. |
| indifferent | 放弃现金折扣的成本与短期借款实际利率相等，都是 {C}%，按本页口径两种做法成本相同。 | The cost of forgoing the discount equals the effective loan rate at {C}%, so on this page's basis both choices cost the same. |

- **方法句**（页面在结果表下、论断句之前显示；回答中在事实句之后）：中文“放弃现金折扣的成本 = {d}% ÷（1 − {d}%）× 360 ÷（{N} − {D}）= {C}%；短期借款实际利率 = {r}% ÷（1 − {k}%）= {E}%。”；英文“Cost of forgoing the discount = {d}% ÷ (1 − {d}%) × 360 ÷ ({N} − {D}) = {C}%; effective loan rate = {r}% ÷ (1 − {k}%) = {E}%.”
- `indifferent` 只在精确相等时出现，所以句中只引用 {C}；显示相等而精确不等时（b′）用 `borrowToTakeDiscount` 或 `forgoDiscount` 的句子，读者凭口径第 4 条理解。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 放弃现金折扣，等于为多占用（信用期 − 折扣期）天的货款付出折扣金额的代价，折成年利率就是放弃折扣的成本。 | Forgoing a cash discount means paying the discount to keep the money for the extra days between the discount and credit periods; as a yearly rate this is the cost of forgoing it. |
| 2 | 银行要求补偿性余额时，企业只能动用借款的（1 − 补偿性余额比例），实际利率 = 名义利率 ÷（1 − 补偿性余额比例）。 | When the bank requires a compensating balance, the company can use only (1 − that ratio) of the loan, so the effective rate is the nominal rate ÷ (1 − the ratio). |
| 3 | 放弃折扣的成本高于借款实际利率时，借款享受折扣；低于时放弃折扣，在信用期末付款。 | If forgoing costs more than the effective loan rate, borrow and take the discount; if less, forgo it and pay at the end of the credit period. |

### 结果 JSON 与 ✦ `shortTermFinancing`

- **新范围** `shortTermFinancing`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `sustainableGrowth`（`:422`–`:424` 附近）之后。合并后 `kind: z.literal(` **100** 项。回答上限 1200 字符。
- **线上 `input`**：`core/src/contracts/short-term-financing-schema.ts`，恰好 5 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 4 键：`forgoCost`（C）、`usableShare`（U）、`effectiveLoanRate`（E），都为百分数 2 位小数字符串（不带 `%`）；`claims`（恰好 1 键 `financing`）。5 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-short-term-financing.ts`，照 `demo-ai-sustainable-growth.ts`）：开头句同 MA-36；正文 = 事实句 + 方法句 + `financing` Claim；教学开关开时追加 `"\n\n" + 原理段`。百分数规范到 2 位小数、带千分位；天数为整数原样。
  - 事实句：中文“现金折扣率 {d}%，折扣期 {D} 天，信用期 {N} 天，短期借款名义年利率 {r}%，补偿性余额比例 {k}%。”；英文“Cash discount {d}%, discount period {D} days, credit period {N} days, nominal loan rate {r}% a year, compensating balance {k}%.”
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”
  - 样例（教学开 · 中文 **422** 字符；英文 + 原理 **1,053** 字符）；a（414 / 1,068）；b（407 / 1,013）。全文见复算输出末尾。
- **D990**：
  - 登记照 MA-36（同一批文件，都追加在 `sustainableGrowth` 之后）；新文件 `demo-answer-cases-short-term-financing.ts`（照 `demo-answer-cases-sustainable-growth.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–d、e′、w1、w2；断言覆盖 3 个取值。
  - **结构上界**：3 个取值 × 中英 × 教学开关，每个占位取最宽：d、k `99.99`，D `364`，N `365`，r `100.00`，C `359,964,000.00`，E `1,000,000.00`：中文 290 / 中文 + 原理 463 / 英文 573 / **英文 + 原理 1,111**；中文最宽取值为 `borrowToTakeDiscount`、英文为 `forgoDiscount`；上限 1200，**余量 89**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量只有 89：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**：与 [FAMA-80](FAMA-80-sustainable-growth.md)“登记”同一批文件，都追加在 `sustainableGrowth` 之后；`docs/user/ai.md` 在 MA-36 行（`:113`）之后加一行（写明整组规则的 200 与 `invalid`；5 个 `input` 键）。contracts 子路径三处同 FAMA-80，新子路径为 `short-term-financing`、`short-term-financing-claims`、`short-term-financing-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/short-term-financing/ShortTermFinancing.tsx`（文件拆分照 `web/src/sustainable-growth/`）。结果区标题用 `stf.results`“计算结果” / “Results”，`id="stf-results"`（D1313 ②：`stf` 为单个词，`packages/web/test/results-heading.test.ts` 的守护测试会检查其键与文字；照 `packages/web/src/sustainable-growth/SustainableGrowth.tsx:90`–`:92`）。结果区：
  1. 一张两列表“筹资成本比较” / “Financing cost comparison”（项目 / 值），3 行：放弃现金折扣的成本（%） / Cost of forgoing the discount (%)（C）；实际可用借款比例（%） / Usable share of the loan (%)（U）；短期借款实际利率（%） / Effective loan rate (%)（E）。
  2. 表下方法句，再是 `financing` 论断句，再是固定说明（口径 5 条）。整组规则违反时结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读短期筹资决策” / “Interpret the short-term financing choice”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序照 MA-36（`SustainableGrowth.tsx:57`–`:59`）：

  ```text
  stf.pending（解读中） → 有结果则无原因 → 整组规则违反则 stf.outOfScope → firstFieldReason(state, t, "stf")（stf.fixField / stf.missingField）
  ```

  `stf.pending`、`stf.outOfScope`、`stf.fixField`、`stf.missingField` 的中英文逐字照 MA-36 的 `sg.*` 同名键（`packages/web/src/sustainable-growth/sustainable-growth-labels.ts:28`–`:31`、`-labels-en.ts:26`–`:29`）。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/short-term-financing-loading.test.tsx`（照 `sustainable-growth-loading.test.tsx`）。
- **让回答过时的入口**：5 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-37`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 5 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：r 由 `12` 改为 `12.001` → 过时（`invalid`）；改为 `12.0` 或 `012` → 不过时。N 由 `30` 改为 `030` → 不过时；改为 `30.0` → 过时（`invalid`）。
  - **合法修改**：d 改为 1、N 改为 60（a）→ `financing` 变为 `forgoDiscount`。
  - **整组规则**：载入样例后 N 改为 10（e）→ 结果区只显示规则文案，✦ `blocked`、原因 `stf.outOfScope`；面板打开时发生则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 k：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“补偿性余额比例（%）”。
- **Tab 顺序**：d、D、N、r、k、“载入教学样例 MA-37”、✦，由组件测试断言。
- **输入方式**：d、r、k 为 `inputMode="decimal"`，D、N 为 `inputMode="numeric"`，由组件测试逐字段断言。
- **规则 28 布局**：照 MA-36；值列按 14 字符验证。
- **红绿主题**：本页没有负数；三种论断不用颜色区分，只用文字；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **导航**：`packages/web/src/app/navigation.ts` “预算与规划”子组在 `"/management/optimal-cash-balance"`（`:151`）之后、`"/management/financial-leverage"`（`:152`）之前加 `{ to: "/management/short-term-financing" }`，与 MA-25 信用政策、MA-26 最佳现金持有量相邻（同为营运资本管理）。侧栏名 `shell.shortTermFinancing`：“短期筹资决策” / “Short-term financing”（`packages/web/src/ui/labels.ts` 中文 `:111`、英文 `:270` 的 `shell.optimalCashBalance` 之后）。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/optimal-cash-balance"`（`:149`–`:150`）之后加 `"/management/short-term-financing"`，路径（“付款时间轴”：一条时间线上两个付款日——折扣期末与信用期末，向下箭头指向较早的折扣期末）：

  ```text
  M3 16h18M7 13v6M17 13v6M7 4v6M4.5 7.5L7 10l2.5-2.5
  ```

  50 字符。已核对 `icons.tsx` 现有图标注释（`8d829df4`），没有时间轴类；价签（`:21`、`:178`）、百分号（`:34`、`:67`）、信用卡（`:148`）、钱包类都已占用，所以不用。`design/tasks/UI-23-evidence/nav-icons.json` 在 optimal-cash-balance 项（`:340`）之后同步加该键（`meaning`：“付款时间轴上两个付款日，箭头指向折扣期末 = 提前付款享受折扣还是到期再付”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行之后追加一行并注明“FAMA-81 追加”，计数行同步改写。若实现者或 QA 认为它与已有图标不易区分，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-80“D1253 自查”的冷路径与已加载路径；清空的字段改为 k。
- **窄屏**：390 px，中、英各一次，用 w1（C 14 字符）、w2（E 12 字符）与 n3（r = `12%`）。量测项照 FAMA-80：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Cost of forgoing the discount (%)”，最长字段标签 “Nominal loan rate (% a year)”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“短期借款名义年利率（%）”。”在 ✦ `title` 与页面说明中一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma37-gui.slow.test.ts`（照 `textbook-sample-ma36-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节“营运资本管理”组的 MA-37 行（MA-26 之后）“打开”；落在 `#/management/short-term-financing`，5 个字段已填好，地址里已没有 `sample`。
  2. 结果表 3 行与样例逐值相符；方法句与 `borrowToTakeDiscount` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **36.73、15.00**，含方法句与 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：d 改为 1、N 改为 60（a）：C 7.27%，`financing` 变为 `forgoDiscount` 的本语言句子；再开 ✦，回答引用 **7.27**。
  5. **整组规则**：再载入样例，N 改为 10（e）：结果区只显示规则文案；✦ `aria-disabled="true"`，`title` 为本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **可见的阻断**：再载入样例后清空 k：✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“还缺“补偿性余额比例（%）”……”；r 改为 `12%`：原因变为“先修正“短期借款名义年利率（%）”。”（字段顺序在前者优先：k 补回后再改 r）。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts`）与 `expectNoOverflow`。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma37.ts`（照 `textbook-walkthrough-ma36.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa36` 导出（`:68`）之后导出 `walkMa37`；按 D1134 新建用例 `walkthrough-ma-8`，标题 “MA-37”，放在 `walkthrough-ma-7`（`:230`–`:231` 起）之后；文件头 FAMA-80 说明（`:20`）之后加一行 FAMA-81 说明。步骤（只用键盘）：打开 MA-37 → 核对 3 个结果 → ✦ 回答 → d 1、N 60（a）→ 再载入样例并改 N 10（e）→ 再载入样例并清空 k。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红、n3 中英各一次。百分数比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s79-short-term-financing.test.ts`，照 `ai-interpret-ma-s79-sustainable-growth.test.ts`）：样例、a–d、e′ 得到完整回答且只含对应取值的说法；e → 200 与 `invalid`；n1–n4 → 400，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma37-short-term-financing.test.ts`，照 `ma36-sustainable-growth.test.ts`：样例、a、b、b′ 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `8d829df4` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P3 | `git grep -n -I -e "toHaveLength(75)" -e "样例共 75" -e "75 行" -e "目录 75" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "optimal-cash-balance" -e "sustainable-growth" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-26" -e "MA-36" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "现金折扣" -e "cash discount" <rev> -- packages docs/user` | MA-25 卖方现金折扣的已有文案；本项加入后逐条分类，MA-25 的行保持不变 | PR 在 head 上重跑并分类 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `8d829df4` | 本项合并后 | 位置 / 命令 |
  | --- | --- | --- | --- |
  | 样例 | 75（MA 36） | **76**（MA 37） | `demo-textbook.test.ts:192` |
  | MA 分组数 | 20 | 20 | `demo-textbook.test.ts:270` `["MA", 36, 20]` → `["MA", 37, 20]` |
  | ✦ 范围 | 99 | **100** | P2 命令 |
  | 导航 | 95 | **96** | P2 命令 |
  | 迁移 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-37"` 加在 `"MA-36"`（`:238`）之后、`"FA-37"`（`:239`）之前。契约顺序串（`demo-textbook.test.ts:75`）末尾为 “… MA-36 MA-37 FA-37”。
  - `references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] }`，加入 MA-26 所在组：分组表 `demo-textbook.test.ts:249` 改为 `["MA", "营运资本管理", ["MA-20", "MA-25", "MA-26", "MA-37"]]`。组名以 `textbookSampleGroups` 实际输出为准；不符时停下报 PO。
  - 路由表在 MA-36 行（`demo-textbook.test.ts:176`）之后加 `["MA-37", "/management/short-term-financing"]`；来源表在 MA-36 行（`:493`）之后加 `["MA-37", "/management/short-term-financing", "/management/short", "FAMA-81"]`（第三列照相邻行写法，以实际 base 为准）。
  - 路由联合 `catalogue.ts` 在 `"/management/optimal-cash-balance"`（`:100` 附近）之后；`contracts/demo-textbook.ts` 在 `:109` optimal-cash 之后（注释 `// FAMA-81 (D1319): MA-37's page, in MA-26's group; after MA-26's page.`）；`catalogue-ma.ts`：导入在 ma36（`:31`、`:78`）之后，条目在 MA-36 条目（`:254`–`:257`）之后；`textbook/index.ts`：在 MA-36 块（`:517`–`:530`）之后。
  - `routes.ts`（`:82` optimal-cash 之后）、`lazy-pages.ts`（`:185` 之后）、`packages/web/test/App.test.tsx`（`:545` 之后）、`packages/web/test/app-route-table-baseline.ts`（`:358`–`:364` 与 `:874`–`:875` 附近 optimal-cash 之后，注释 `// FAMA-81 (D1319): appended after optimal-cash-balance.`）；以实际 base 为准。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateShortTermFinancing(" -e "shortTermFinancingClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`shortTermFinancingClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “短期筹资决策”页（最佳现金持有量之后、财务杠杆与无差别点之前），结果区标题“计算结果”旁一个 ✦“解读短期筹资决策”。5 个字段都有效且不违反整组规则时可按；按下后面板先念页面上实际填的 5 个值，再给方法句（样例“放弃现金折扣的成本 = 2.00% ÷（1 − 2.00%）× 360 ÷（30 − 10）= 36.73%；短期借款实际利率 = 12.00% ÷（1 − 20.00%）= 15.00%。”）与论断（“放弃现金折扣的成本 36.73% 高于短期借款实际利率 15.00%，按本页口径应借入短期借款，在折扣期内付款享受折扣。”）；教学开关开时追加 3 句原理。公司页样例目录的 MA-37 行可直达本页（`?sample=MA-37`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时点名**第一个出问题的字段**（D1280 ②）；违反整组规则时为“不在本页范围，先修改输入”。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `short-term-financing-claim-text.ts` 的同一组句子（规则 31），判定只在 `short-term-financing-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断只来自字段与整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、字段组标题、5 个字段标签、结果表列头与行标签、方法句、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 英文（C 14 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、结果表首行用 `expectInView` 断言；样例与 a 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 a 与 e 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/short-term-financing` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,111 ≤ 1200（余量 89）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 5 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **方法句可读**：方法句中的天数差写成“（{N} − {D}）”而不是先算出差值，让读者看到是“信用期 − 折扣期”；样例 E2E 步骤 2 断言原文。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma37.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化复用已有 bigint 舍入与 `fixed`，百分之一解析导入 `hundredths`，不另写；整数字段的判定照 `lessorLeaseFieldWhole` 写法；✦ 原因与深链只用 `management/calculator-page.ts` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" <head> -- packages/web/src/short-term-financing` 为 0 行 |
| 命名 | 标识符前缀 `shortTermFinancing`（类型 `ShortTermFinancing*`），文件与目录 `short-term-financing*`；页面文案键前缀 `stf.`，导航键 `shell.shortTermFinancing`；字段键用上表英文业务名，不用 `d`、`D`、`N`、`r`、`k` 缩写 | 组件测试断言 `stf.*` 中英键集合相同 |
| 精确比较 | 论断只用整数交叉相乘，不比较显示值、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round" <head> -- packages/core/src/contracts/short-term-financing*` 为 0 行；b、b′ 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/short-term-financing/`；契约 `core/src/contracts/short-term-financing*.ts`（照 sustainable-growth：主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/short-term-financing.ts` 与 `ai-interpret-scopes/short-term-financing.ts`；演示 `infra/src/demo-ai-short-term-financing.ts`；标签 `web/src/ai-interpret/interpret-labels-short-term-financing.ts`；样例 `core/src/textbook/ma37-short-term-financing.ts`、`ma37-short-term-financing-contrasts.ts`、`short-term-financing-types.ts`、`figures-ma37.ts`；D990 用例文件、E2E、走查支持文件、HTTP、场景与页面测试。
- **教材共享面、共用文件**（都只追加）：见“目录位置与分组”与“导航”“菜单图标”各条；FAMA-80“登记”同批文件、contracts 子路径三处、`demo-answer-*` 两个支持文件、走查支持文件与 MA 走查慢测、`scripts/test-shard-weights.json` 末尾（D821：新键追加在末尾，不改已有键）。
  - 用户文档：`docs/user/teaching-samples.md` 在 MA-36 行（`:102`）与 FA-39 行（`:103`）之后加“FAMA-81 / MA-37 起样例共 N 个”，在 `:114` 之后加“MA-37 起公司页有 N 行样例目录”一行（N 为合并时实际值），表格在 MA-36 行（`:196`）之后加 MA-37 行；`docs/user/ui-guide.md` 在 FAMA-80 行（`:236`）之后加一行；`docs/user/management-accounting.md` 在 `## 最佳现金持有量`（`:212`）节之后、`## 财务杠杆与每股收益无差别点`（`:222`）之前加 `## 短期筹资决策 \`#/management/short-term-financing\``，写入口、输入、整组规则、教学样例与对照（a、b、b′、e），并写一句与 MA-25 信用政策（卖方）的区别。**逐行检查句末不被截断**（S76+S77 回顾行动项）。
- **与 S79 其余项**：①–④ 都已合并，无并行。S79 收尾（v0.52.0 候选版 → Demo）若与本项同时进行，本项不改 `docs/demo/**`；Demo 若读取样例数或导航数，由版本管理在本项合并后同步。
- **不改**：MA-25、MA-26 页面与契约；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–e′、w1、w2 的结果与论断逐值相符；b 判为 `indifferent`、b′ 判为 `borrowToTakeDiscount`；随机性质测试（固定种子）断言宽度在界内、C 与 E 为正 | 契约单测 |
| 2 | **字段与整组规则**：n1–n4 照上表；先 trim 再查长度；`-0` 为 `invalid`；D 可为 0、k 可为 0；D、N 不接受小数点；d、k 的 99.99 合法、100 超出范围；e 违反、e′ 合法；有字段问题时只报字段问题；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `short-term-financing-claims.ts`，用整数交叉相乘；3 个取值各有固定见证 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单与方法句中英逐行对应，与复算脚本逐字一致；MA-25 的现金折扣文案不变且其测试仍通过 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 100 项；严格 5 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 4 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 3 个取值；结构上界精确断言（中 290 / 中 + 原理 463 / 英 573 / 英 + 原理 1,111）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、整组规则、第 i 行；Tab 顺序；3 个 `decimal`、2 个 `numeric`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → outOfScope → 点名第一个字段，无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 36.73、15.00，含方法句与 Claim 原文；步骤 4 改变输入后论断与回答随之变化（引用 7.27）；步骤 5 整组规则与步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、MA-37 在“营运资本管理”组中位于 MA-26 之后、分节计数、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P3–P6 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在最佳现金持有量之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-8` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、b′、c、d、e、e′、w1、w2、n1、n3，确认“放弃现金折扣的成本”“补偿性余额”“实际利率”说法正确、决策方向正确；b′ 中“显示相同仍判借款”读者能从口径第 4 条理解；与 MA-25（卖方）不混淆；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 6 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次整数运算；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（照 MA-36 实测通过的预算：读键 run 50878491725、带预算 run 50878499388）：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +150 B | 导航一项 + 路由登记 + 标签键 + 图标路径（50 字符）。FA-39 图标 61 字符在同额内通过 |
  | 新路由 `ShortTermFinancing.tsx`（route） | ≤ +47,104 B | 共享入口 + 本页（D1287 通则）。与 MA-36 同为 5 字段、3 行结果表、无下拉框 |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身 |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行 |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +150 --route src/short-term-financing/ShortTermFinancing.tsx=+47104 --chunk src/short-term-financing/ShortTermFinancing.tsx=+20480 --chunk assets/ShortTermFinancing.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。
- **基线命令**（本地，开工与提交前；Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（百分比为万分之一的整数、天数为整数）独立复算，只用标准库：

- 脚本与输出：[`FAMA-81-evidence/recompute-fama81.py`](FAMA-81-evidence/recompute-fama81.py) 与 `recompute-fama81.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-81-evidence/` 下运行 `python recompute-fama81.py > recompute-fama81.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(81)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例 a–e′、w1、w2 的结果与论断（脚本断言精确分数与交叉相乘一致）；交叉相乘最大值与 2^53 比较；随机段 20,000 组的 3 个取值计数、整组规则数与宽度；D990 结构上界与样例、a、b 的回答长度及全文；图标路径与长度。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 贴现法、加息法的实际利率；周转信贷协定与承诺费；多档现金折扣；
- 借款金额、还款计划；卖方信用政策（MA-25，不改）；最佳现金持有量（MA-26，不改）；
- 读账取数；生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1319 | FAMA-81 MA-37 短期筹资：放弃现金折扣的成本与短期借款实际利率（S79 ⑤）（TL 分配编号；设计 PO 提议，随本书 PR 评审）：<br>① **范围**：买方视角比较放弃现金折扣的成本与短期借款实际利率（收款法、补偿性余额），一年 360 天；路由 `/management/short-term-financing`，文案键前缀 `stf.`，导航在“预算与规划”子组最佳现金持有量之后，侧栏名“短期筹资决策”，图标“付款时间轴”（50 字符，D1292 ③）；样例 MA-37（d 2%、D 10、N 30、r 12%、k 20%；C 36.73%、U 80.00%、E 15.00%），加入 MA 组“营运资本管理”（MA-26 之后）；合并后样例 76、范围 100、导航 96、MA 组仍 20；不加迁移；<br>② **字段**：5 个，均必填；d 0.01–99.99%，D 0–365 天、N 1–365 天（整数，照 FA-38），r 0.01–100.00%，k 0–99.99%；<br>③ **整组规则** `credit_not_after_discount`（N ≤ D），处理照 MA-36 `retained_roe_not_below_one`；<br>④ **计算**：精确分数，每个显示值只舍入一次（半分远离零）；<br>⑤ **论断**：一个 `financing`，三个取值 `borrowToTakeDiscount` / `forgoDiscount` / `indifferent`，按整数交叉相乘判定（最大积 3.65 × 10^10），显示值相等不代表相等（b′）；<br>⑥ **✦ 阻断顺序** pending → 有结果无原因 → outOfScope → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；结果区标题用 `stf.results`，`id="stf-results"`（D1313 ②）；<br>⑦ **D990**：结构上界 中 290 / 中 + 原理 463 / 英 573 / 英 + 原理 1,111，余量 89；值列按 14 字符验证；<br>⑧ **预算**：首屏 ≤ +150 B；新路由 route ≤ +47,104 B，route chunk 与 `assets/ShortTermFinancing.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查新建 `walkthrough-ma-8`（D1134）；权重新键按 D821 追加在末尾；<br>⑩ 不做贴现法、加息法、周转信贷与借款金额；不改 MA-25、MA-26 | 场景 | 本书；`FAMA-81-evidence/`；[S79](S79.md) ⑤；D1314；FAMA-80（D1316）；FAMA-75（D1309）；D1298；D1280 ②；D1292 ③；D1313；D990；D1253；D1134；D821 |
