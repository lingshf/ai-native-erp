# FAMA-62 非货币性资产交换（FA-31）

- S70 增补的第 ⑦ 项（[S70 增补](S70.md#增补d1238)，D1238 ②），原是 S71 财务会计缺口的首选，提前到本 Sprint。设计决定 D1240（PO 提议，TL 授权决定号）。与 ⑥ OPS-03（D1239）并行。
- 基线：main `f1b29d5`（FAMA-60 #1052、FAMA-61 #1059 已合并）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。开工与 rebase 时重核；不符时停下报 PO。
- **开工条件**：现在就可以开工。v0.45.0 已在应用树 `f1b29d5` 切出（D1237）。该版本的证据 PR 合并前，应用改动不合入 main，所以本项先在分支上开发，冻结解除后再合并（D1238 ⓪）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 DoD 项 ②③④、D1228（走查金额按十进制精确比较）与 D1230（合并前更新 PR 正文）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-62-nonmonetary-exchange.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮用统一措辞：“载入教学样例 FA-31” / “Load teaching sample FA-31”。
- **结构照 FAMA-59**：见 [FAMA-59 任务书](FAMA-59-debt-restructuring.md)，下文只写本项与它的不同之处。下面这些做法本文没写，一律照 FAMA-59 的对应小节：字段规范化、20 字符规则、方式切换时隐藏字段的处理、分录预览、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式。论断与宽度的写法照 [FAMA-61](FAMA-61-optimal-cash.md)：取值须随输入变化，宽度用保守上界。

## 来由

非货币性资产交换（CAS 7，2019 年修订）是中级《中级会计实务》与 CPA《会计》的独立一章。题型固定：先用补价比例判断是不是非货币性资产交换，再判断计量基础，最后算换入资产成本与换出资产损益。

**学员的难点**：
- **25% 的分母不对称**：
  - 支付补价方的比例 = 支付的补价 ÷（支付的补价 + 换出资产公允价值）；
  - 收到补价方的比例 = 收到的补价 ÷ 换出资产公允价值；
  - 比例恰好等于 25% 时**不属于**非货币性资产交换。
- **两种计量基础**：
  - 具有商业实质且公允价值能够可靠计量时，以公允价值为基础，确认换出资产的损益；
  - 否则以账面价值为基础，**不确认损益**。
- **补价调整成本**：支付的补价加入换入资产成本，收到的补价从中减去；相关税费计入成本。
- **损益的去向**：换出固定资产、无形资产时，差额计入资产处置损益，不是营业外收支。

**现状缺口**：
- 检索表 P1 在 `f1b29d5` 上为 **0 行**：`非货币性资产交换`、`nonmonetaryExchange`、`nonmonetary-exchange`、`FA-31` 都没有出现在 `packages`、`scripts`、`docs` 中。
  - 另用 `-i` 查 `nonmonetary` / `non-monetary`，命中 3 行，都是成本结转上下文的注释“non-monetary key / metadata”（`packages/core/src/application/ai-interpret-scopes/costing-context-parts.ts:25`、同目录的 `costing-posting.ts:57`、`packages/infra/test/http/ai-interpret-costing-posting.test.ts:118`），与本项无关。
  - 用 `fa31` 不加边界地查，命中 3 行，都是 SHA-256 摘要里碰巧出现的字母组合（`docs/demo/v0.38.0/evidence-sha256.txt:64` 等），不是占用。
- “财务会计专题”组的“资产”子组（`shell.nav.assets`，`packages/web/src/app/navigation.ts:72–82`）现有 8 页：固定资产折旧、无形资产、投资性房地产、资产组减值、存货计价、存货跌价、借款费用、政府补助（末项在 `:81`）。还没有资产交换。

**先例**：
- FA-30 债务重组（`/debt-restructuring`，FAMA-59，D1225）是本项的结构模板：两位小数金额字段、分录预览、contracts 层的单一论断。
- “整组规则不通过”的先例是 **FA-12 权益法**，不是 FA-30。FA-30 只有跨字段错误。
  - 契约在 `packages/core/src/contracts/equity-method.ts:85–89` 定义 `{ status: "invalid", issues: [{ path: [], code: "negative_before_income" }] }`，并在 `:92–96` 先判字段、后判整组。
  - HTTP 在 `packages/infra/test/http/ai-interpret-fa-s49.test.ts:92–101` 断言：状态 200、该 body、`adapter.calls` 为空。
  - 页面在整组规则不通过时把 ✦ 设为 `blocked`（`packages/web/src/long-term-investment/EquityMethod.tsx:54–58` 的说明）。
  - 多个整组错误码按固定顺序同时报出的先例是 FA-13（`packages/core/src/contracts/consolidation-elimination.ts:127–132`）。

## 设计

### 口径（页面固定说明）

- 一项换出资产换一项换入资产，只有一个交易对方。换出资产是固定资产或无形资产，所以差额计入**资产处置损益**。下列情形不在本项（见“不在范围”）：
  - 换出存货（按收入准则）；
  - 换出长期股权投资（计入投资收益）；
  - 多项资产交换。
- **不考虑增值税**，固定说明写明。相关税费只有一个输入：为换入资产支付的相关税费 T，计入换入资产成本。
- 换入资产成本以**换出资产**的公允价值为基础。“换入资产公允价值更可靠”的情形不在本项。
- 本页总要输入换出资产的公允价值 F：**补价比例总用 F 判断**，两种计量基础都一样；账面价值基础下，F 只用于比例判断和对照列。固定说明写明：“选‘否’表示交换不具有商业实质或公允价值不能可靠计量；本页仍用输入的公允价值判断补价比例。”
- 分录只是预览。固定资产换出时，实务中经“固定资产清理”过渡；本页把它合并为一行“贷 换出资产（账面价值）”，固定说明写明这一点。只计算，不读账，不生成凭证。

### 输入

金额以元输入，最多两位小数，内部按分（BigInt）计算。上下限与写法照 FA-30：
- `MAX_AMOUNT = 99_999_999_999n`（`packages/core/src/contracts/debt-restructuring-fields.ts:59`）；
- 税费上限 `9_999_999_999n`（`:65`）；
- 金额格式 `/^-?\d+(?:\.\d{1,2})?$/u`（`:79`）；
- 判错顺序 `required` → 超过 20 字符或格式不符为 `invalid` → `out_of_range`（`:89–96`）；
- 分的换算用 `hundredths`（`packages/core/src/contracts/job-costing-field-rule.ts:6`），只导入，不改 FA-30 的文件。

| 字段 | 键 | 显示 | 范围 / 取值 | 错误码 |
| --- | --- | --- | --- | --- |
| 具有商业实质且公允价值能够可靠计量 | `fairValueBasis` | 总是 | `yes` / `no`（单选，默认 `yes`） | — |
| 换出资产账面价值 C | `carryingAmount` | 总是 | 0.01–999,999,999.99 | `required`、`invalid`、`out_of_range` |
| 换出资产公允价值 F | `fairValue` | 总是 | 0.01–999,999,999.99 | 同上 |
| 补价方向 | `bootDirection` | 总是 | `none` / `paid` / `received`（单选，默认 `none`） | — |
| 补价 P 或 R | `boot` | `paid`、`received` | 0.01–999,999,999.99 | 同上 |
| 相关税费 T | `fees` | 总是 | 0.00–99,999,999.99（页面初值 `0.00`，清空 → `required`） | 同上 |

- **补价方向切换**照 FA-30 的方式切换：`none` 时补价字段隐藏，保留页面内的值，但不判错，也不进入计算和出站请求。
- **没有跨字段错误**：每个字段只看自己的值。
- **整组规则**只在全部字段合法时判定，按下表顺序同时报出，`{ status: "invalid", issues: [{ path: [], code }, …] }`。请求返回 HTTP 200，不调用 AI；页面结果区显示规则说明，不显示旧结果，✦ 为 `blocked`（照 FA-12，见“先例”）。

  | 顺序 | 码 | 条件（整数，分） | 中文 |
  | --- | --- | --- | --- |
  | 1 | `boot_ratio_at_least_25` | `paid` 且 3P ≥ F；或 `received` 且 4R ≥ F | “补价比例不低于 25%，不属于非货币性资产交换，不在本页范围” |
  | 2 | `carrying_cost_not_positive` | `no` 且 C + P − R + T ≤ 0 | “按账面价值计量的换入资产成本不为正，不在本页范围” |

  - **精确判定**：P/(P + F) < 1/4 等价于 3P < F，R/F < 1/4 等价于 4R < F。只做整数比较，不用浮点数，也不用显示出来的比例。
  - **条件不重叠**：`yes` 时规则 2 不适用；规则 2 不通过的情形改为对照列显示“不适用”（见“计算”）。

### 计算（整数，BigInt；D11）

金额只有分的加减，**不做除法，不舍入**。唯一的除法是补价比例的显示。

| 量 | 公允价值基础（`yes`） | 账面价值基础（`no`） |
| --- | --- | --- |
| 换入资产成本 | F + P − R + T | C + P − R + T |
| 换出资产损益 G | F − C（正为收益，负为损失） | 0 |

（`none` 时 P = R = 0；`paid` 时 R = 0；`received` 时 P = 0。）

- **两栏对照**：结果表的两列都按上式计算。选中的计量基础那一列标“本例”，另一列标“对照”。
  - `yes` 时，若对照列（账面价值基础）的成本 ≤ 0，该列显示“不适用”，`alternative` 为 `null`。这种情形只可能在收到补价且有收益时出现：C + T ≤ R < F/4 可推出 C < F。
  - `no` 时，对照列（公允价值基础）的成本总为正：F − R > 3F/4 > 0。
- **补价比例的显示**：
  - 按基点向下截取：`paid` 取 ⌊10000·P/(P + F)⌋，`received` 取 ⌊10000·R/F⌋，`none` 取 0；
  - 显示为“x.xx%”，例如 625 基点显示“6.25%”；
  - 由 3P < F 或 4R < F 可推出基点 ≤ 2499，所以合法结果**最多显示 24.99%**，不会出现显示“25.00%”却判为合法的情况；
  - 页面文字只写“补价比例 {x}%，低于 25%”。截取规则写在固定说明里；判定不依赖显示值。
- **分录预览**（只按选中的计量基础；照 FA-30 的 `entry()`，`packages/core/src/contracts/debt-restructuring-calc.ts:66–78`：金额为 0 的行不显示，负数换到另一方；金额由 `fixed(cents, 2)` 格式化，`:63`）：
  - 借方：换入资产（成本）、银行存款（收到补价 R）；
  - 贷方：换出资产（账面价值 C）、银行存款（支付补价 P）、银行存款（相关税费 T）、资产处置损益 G（G 为负时到借方）。
  - 科目名用“资产处置损益”。理由：这是总账科目名，利润表项目才叫“资产处置收益”，收益与损失都记这一个科目，所以不用“资产处置收益 / 损失”两个名字。账户枚举为 `assetReceived`、`bankBootReceived`、`assetGivenUp`、`bankBootPaid`、`bankFees`、`disposalGainLoss`。
- **借贷平衡**（性质测试）：
  - 公允价值基础：合计 = max(F, C) + P + T；
  - 账面价值基础：合计 = C + P + T。

### 样例 FA-31（PO 自编）

甲公司以一台生产设备换入乙公司的一项专利权。设备原价 1,000,000 元，已计提折旧 400,000 元，未计提减值，公允价值 750,000 元。甲公司另向乙公司支付银行存款 50,000 元，并为取得专利权支付登记等相关税费 10,000 元。该交换具有商业实质，公允价值能够可靠计量。不考虑增值税。

| 字段 | 值 |
| --- | --- |
| 计量基础 | `yes` |
| C / F | 600,000.00 / 750,000.00（C = 原价 − 累计折旧，题面给出，页面只输入账面价值） |
| 补价 | `paid`，50,000.00 |
| T | 10,000.00 |

| 项 | 结果 |
| --- | --- |
| 补价比例 | 50,000 ÷ 800,000 = **6.25%** < 25%（3P = 150,000 < 750,000） |
| 本例（公允价值） | 换入资产成本 750,000 + 50,000 + 10,000 = **810,000.00**；资产处置损益 **150,000.00**（收益） |
| 对照（账面价值） | 换入资产成本 600,000 + 50,000 + 10,000 = **660,000.00**；损益 0 |
| 分录 | 借 换入资产 810,000.00；贷 换出资产（账面价值）600,000.00；贷 银行存款（支付补价）50,000.00；贷 银行存款（相关税费）10,000.00；贷 资产处置损益 150,000.00（合计 810,000.00） |
| 论断 | `basis: fairValue`、`gainLoss: gain` |

### 对照用例

未写的字段同样例。

| 用例 | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | 收到补价 50,000 | 比例 6.66%（666.67 基点向下截取）；成本 710,000.00；收益 150,000.00；对照 560,000.00；分录有“借 银行存款（收到补价）50,000.00”，合计 760,000.00 | `fairValue`、`gain` |
| b | F 550,000 | 比例 8.33%；成本 610,000.00；**借**记资产处置损益 50,000.00；对照 660,000.00；合计 660,000.00 | `fairValue`、`loss` |
| c | 计量基础 `no` | 成本 660,000.00；无损益行；对照（公允价值）810,000.00 | `carryingAmount`、`none`（**核心教学点**） |
| d | 补价 `none` | 比例 0.00%；成本 760,000.00；对照 610,000.00；无补价行 | `fairValue`、`gain` |
| e | T 0 | 成本 800,000.00；对照 650,000.00；无税费行 | `fairValue`、`gain` |
| f | F 600,000 | 比例 7.69%；成本 660,000.00；损益 0，无损益行；两列都是 660,000.00 | `fairValue`、`none` |
| g | `no`，收到补价 50,000 | 成本 560,000.00；对照 710,000.00；合计 610,000.00 | `carryingAmount`、`none` |
| r− | 支付 249,999.99 | 比例 24.99%；成本 1,009,999.99 | `fairValue`、`gain` |
| r= | 支付 250,000.00 | `boot_ratio_at_least_25`（3P = F） | — |
| s− | 收到 187,499.99 | 比例 24.99%；成本 572,500.01；对照 422,500.01 | `fairValue`、`gain` |
| s= | 收到 187,500.00 | `boot_ratio_at_least_25`（4R = F） | — |
| k | C 100,000，收到 150,000 | 比例 20.00%；成本 610,000.00；收益 650,000.00；对照**不适用**（−40,000） | `fairValue`、`gain` |
| k0 | C 140,000，收到 150,000 | 对照恰为 0，**不适用**；收益 610,000.00 | `fairValue`、`gain` |
| k1 | 同 k0，`no` | `carrying_cost_not_positive`（成本恰为 0） | — |
| k2 | 同 k1，C 140,000.01 | 成本 **0.01**；对照 610,000.00 | `carryingAmount`、`none` |
| k3 | `no`，C 100,000，收到 187,500 | 两码按序：`boot_ratio_at_least_25`、`carrying_cost_not_positive` | — |
| w1 | F 999,999,999.99，C 0.01，支付 333,333,333.32，T 99,999,999.99 | 比例 24.99%；成本 **1,433,333,333.30**；收益 999,999,999.98；对照 433,333,333.32 | `fairValue`、`gain`（成本最宽） |
| w2 | F 0.01，C 999,999,999.99，`none`，T 99,999,999.99 | 成本 100,000,000.00；**借**记 999,999,999.98；对照 1,099,999,999.98 | `fairValue`、`loss`（损益最宽） |
| w3 | `no`，C = F = 999,999,999.99，支付 333,333,333.32，T 最大 | 成本 1,433,333,333.30；对照同 | `carryingAmount`、`none` |
| w4 | F 最大，C 0.01，收到 249,999,999.99，T 最大 | 成本 849,999,999.99；对照不适用；合计 1,099,999,999.98 | `fairValue`、`gain`（收到补价最宽） |
| n1 | 字段错误：C 留空；F = `750000.001`；T 100,000,000.00 | C `required`；F `invalid`；T `out_of_range` | — |
| n2 | 字段错误：`paid` 且补价留空；F 0；C 1,000,000,000.00 | 补价 `required`；F、C `out_of_range` | — |
| n3 | 字段错误：`received` 且补价 0；T = `abc`；F = `000000000000750000.00`（21 字符） | 补价 `out_of_range`；T、F `invalid`；20 字符的 `00000000000750000.00` 合法 | — |

- 有字段错误时不判整组规则，结果区不显示旧结果。把 n2 改为 `none` 后，补价字段的错误不再显示。

### 宽度（规则 35 的事实输入；保守上界，不只是顶点见证）

每一列的上界都由字段范围和整组规则推出，再用 w1–w4 验证上界可达或接近可达。开发者须按渲染器重算。

| 显示列 | 结构上界 | 字符 | 见证 |
| --- | --- | --- | --- |
| 输入回显 C、F、补价 | ≤ 999,999,999.99 | 14 | 输入上限 |
| T | ≤ 99,999,999.99 | 13 | 输入上限 |
| 补价比例 | 0.00%–24.99%（基点 ≤ 2499，见“计算”） | ≤ 6 | r−、s−、w1、w4 |
| 换入资产成本（两列） | > 0；≤ max(F, C) + P + T，其中 3P < F 给出 P ≤ ⌊(MAX − 1)/3⌋ = 333,333,333.32，所以 ≤ 999,999,999.99 + 333,333,333.32 + 99,999,999.99 = 1,433,333,333.30 | 16 | w1、w3 取到上界 |
| 损益 G（带符号） | \|G\| = \|F − C\| ≤ 999,999,999.98 | 15（含负号） | w1、w2 |
| 分录金额（不带符号） | 成本 ≤ 16；C、P、G ≤ 14；R ≤ ⌊(MAX − 1)/4⌋ = 249,999,999.99，14；T ≤ 13 | ≤ 16 | w1、w4 |
| 分录合计 | ≤ max(F, C) + P + T ≤ 1,433,333,333.30 | 16 | w1 |

- 金额的最大值约 1.4 × 10¹¹ 分（1,433,333,333.30）；比例按基点截取时，分子 `10000 × P` 先于除法，最大可达 10000 × 33,333,333,332 = 333,333,333,320,000（约 3.3 × 10¹⁴），收到补价时 `10000 × R` ≤ 249,999,999,990,000；都小于 2⁵³ ≈ 9.0 × 10¹⁵；仍照 FA-30 用 BigInt（`packages/core/src/contracts/debt-restructuring-calc.ts:12` 的注释）。走查金额照 D1228 以字符串传入。

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 由精确事实判定 | 见证（正例 / 其余取值） |
| --- | --- | --- | --- |
| 计量基础 `basis` | `fairValue` / `carryingAmount` | 输入 `fairValueBasis` | 样例 / c |
| 换出资产损益 `gainLoss` | `gain` / `loss` / `none` | `fairValue` 时 F − C 的符号（精确到分）；`carryingAmount` 时恒为 `none` | 样例 / b / f、c |

- `gainLoss` 在账面价值基础下恒为 `none`，但它在全部合法输入上取 3 个值，所以仍是论断（照 FAMA-61 的标准：取值须随输入变化）。“补价比例低于 25%”对一切合法结果都成立，取值不变，所以**不是论断**，只作事实句与教学文字。
- **可达组合**：`fairValue` × 3 种 + `carryingAmount` × `none` = **4 种，全部可达**，显式见证为样例、b、f、c。D990 的分支再乘上补价方向 3 种，并加上“对照不适用”1 种，共 13 个分支：
  - `fairValue` × 3 × 3 = 9；
  - 对照不适用，只出现在 `gain` 与 `received` 同时成立时，1；
  - `carryingAmount` × 3 = 3。
  每个分支都有不依赖随机的见证：样例、a、b、c、d、f、g、k，再加小网格（C ∈ {600,000, 750,000, 800,000} × 三种方向 × 两种基础）。
- **三端措辞**（中文；英文同义，演示与出站同取）：

  | 取值 | 说 | 不说 |
  | --- | --- | --- |
  | `fairValue` | “具有商业实质且公允价值能够可靠计量，以公允价值为基础计量：换入资产成本 = 换出资产公允价值 + 支付的补价 − 收到的补价 + 相关税费” | “以换入资产公允价值为基础” |
  | `carryingAmount` | “以账面价值为基础计量，换入资产成本 = 换出资产账面价值 + 支付的补价 − 收到的补价 + 相关税费，不确认损益” | 任何确认损益的说法 |
  | `gain` | “公允价值高于账面价值，差额 {amount} 贷记资产处置损益” | “计入营业外收入”“计入投资收益” |
  | `loss` | 同上，“低于”“借记” | “计入营业外支出”“计入投资收益” |
  | `none` | `fairValue`：“公允价值等于账面价值，不确认损益”；`carryingAmount`：已由基础一句说明 | 任何损益金额 |

- **不允许的论断**（样例与用例 a、b、c、k 的完整回答中都不得出现）：
  - 任何关于增值税、销项或进项税额的结论；
  - 多项资产交换或按公允价值比例分配成本；
  - 债务重组的说法；
  - “补价比例 ≥ 25% 也按非货币性资产交换处理”或其同义说法；
  - “账面价值计量也确认损益”；
  - 对照列的损益判断：回答只说对照列的成本，不说按另一种基础“会确认收益 / 损失”。
- **单一判定**：`nonmonetaryExchangeClaims` 放在 contracts 层新子路径 `core/src/contracts/nonmonetary-exchange-claims.ts`，照 `packages/core/src/contracts/debt-restructuring-claims.ts:1–37`（符号判定在 `:26–29`）。计算函数返回前**调用一次**，把 `{ basis, gainLoss }` 放进 `result.claims`。页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`。
- **回答顺序**：金额只出现一次，英文从简。
  1. 事实：C、F、补价方向与金额、T、补价比例（“低于 25%，属于非货币性资产交换”）；
  2. 基础论断与成本；
  3. 损益论断（只在 `fairValue` 时）；
  4. 对照一句：只说对照列的成本，或说“不适用”；
  5. 教学原则段（教学开关打开时）：25% 两种分母；两种基础；补价调整成本；不含增值税。
  - ✦ 回答**不复述分录**。

### 结果 JSON 与 ✦ `nonmonetaryExchange`

- **新范围** `nonmonetaryExchange`：追加在 `packages/core/src/contracts/ai-interpret.ts` 当前末项 `optimalCashBalance`（`:332–336`，数组在 `:337` 结束）之后。基线 `kind: z.literal(` 共 81 项，合并后 82。请求 `{ kind, input }`，服务端用同一个纯函数重算。
- **线上 `input`**：`core/src/contracts/nonmonetary-exchange-schema.ts`，按 `bootDirection` 区分的严格联合：
  - `none`：恰好 5 键 `fairValueBasis`、`carryingAmount`、`fairValue`、`bootDirection`、`fees`；
  - `paid` / `received`：恰好 6 键，即上面 5 键加 `boot`；
  - `none` 带 `boot`，或 `paid` / `received` 缺 `boot` → 400。字段规则同页面；页面与 schema 互相接受；20/21 字符与首尾空白三例用 F 字段做。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 6 键：
  - `basis`、`bootRatio`（显示串，如 `"6.25%"`）、`cost`、`gain`；
  - `alternative`：为 `null`，或恰好 2 键 `cost`、`gain`；
  - `claims`：恰好 2 键 `basis`、`gainLoss`。
  分录不进入上下文。隐私断言照 FAMA-59。
- **D990（规则 33、35、36）**：
  - **登记**：照 `optimalCashBalance` 登记在 `packages/infra/test/support/demo-answer-search-scopes.ts`。导入在 `:95–97` 之后，论断函数在 `:185–189` 之后，条目在 `:316–322` 之后。进哪个拆分清单按规则 37 实测决定，预期进 `slow`（`:350–358`，末项 `:357`）；该文件因此超过 10 s 时报 TL。
  - **搜索起点**：样例、合法用例 a–g、r−、s−、k、k0、k2、w1–w4 与小网格；对实际起点集合断言覆盖 13 个分支。
  - **长度守护**：同一批用例进入 `packages/infra/test/support/demo-answer-cases.ts`（导入在 `:50` 之后，展开在 `:112` 之后），新文件为 `demo-answer-cases-nonmonetary-exchange.ts`。r=、s=、k1、k3 与 n1–n3 只走契约测试和 HTTP 测试。
  - **结构上界**：13 个分支，各金额取上表的最宽值，中英 × 教学开关各取最大。PO 按上面的回答顺序起草模板估算：中文 301 / 教学 405，英文 583 / 教学 714（见“复算”）。这只作设计余量参考，以开发按实际模板的计算为准。四种模式都 ≤ 1200（全局 `aiInterpretLimits.answer` 不变）。PR 分列结构上界与合法实测最大长度。
- **登记**（都在当前末项 FAMA-61 `optimalCashBalance` 之后追加；FA-30 一列只作对照）：

  | 文件 | FA-30 所在行 | 末项所在行 → 本项追加处 |
  | --- | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | `:58` 导入、`:183` 注释、`:309` | `:60`、`:185`、`:311` 之后 |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:41`、`:93` | `:43`、`:95` 之后 |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:109`、`:307` | `:111`、`:309` 之后 |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:125` | `:127` 之后（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:90` | `:92` 之后 |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:90`、`:210` | `:92`、`:212` 之后（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:138` | `:140` 之后 |
  | `packages/infra/src/demo-ai-interpret.ts` | `:70` 导入、`:186` 分派 | `:72`、`:188` 之后 |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:45`、`:102`、`:158` | `:47`、`:104`、`:160` 之后 |
  | `docs/user/ai.md` | `:91` | `:93` 之后加一行；范围总数按 `:23` 的约定写合并时的实测值（预期 82） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面**：
  - 输入区按输入表的顺序排列，补价字段只在 `paid` / `received` 时出现在方向单选之后。
  - 结果区先是一行“补价比例 {x}%，低于 25%，属于非货币性资产交换”。
  - 然后是一张表“换入资产成本与损益”：行为换入资产成本、换出资产损益（正为收益）；列为“公允价值基础”“账面价值基础”，选中列标“本例”并加粗，另一列标“对照”。
  - 表下依次是损益论断句、分录预览（借贷合计一行）与固定说明。
  - 整组规则不通过时，结果区只显示规则说明。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题“非货币性资产交换”旁；`aria-label` 为“解读非货币性资产交换” / “Interpret the non-monetary asset exchange”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`；字段有错或整组规则不通过时为 `blocked`（D1110）。
- **让回答过时的入口**（逐个列出）：
  - 出站键中任一值的规范值变化或有效性变化（补价只在显示时算出站键）；
  - 切换计量基础或补价方向；
  - 切换公司；
  - 按“载入教学样例 FA-31”，或从目录 `?sample=FA-31` 进入（读取一次后从地址里去掉）；
  - 切换语言或教学开关：按 S59 共用表的既有行为。

  除这几项外，不得有别的入口让回答过时。`none` 时修改隐藏的补价值不让回答过时。
- **异步事件表**：按 S59 共用表 a–i 逐行验收。业务键 = 公司 + 两个单选 + 出站字段的有效性 + 有效字段的规范值。
  - **a′ 行**：F 由 `750000` 改为 `750000.000` → 过时（`invalid`）；改为 `750000.00` 或 `0750000` → 不过时。
  - **合法修改**：基础改为 `no`（用例 c）→ 论断由 `fairValue`、`gain` 变为 `carryingAmount`、`none`。
  - **不合法修改**：补价改为 250,000（r=）→ 整组规则，✦ `blocked`。
  - **第 i 行**：有回答且面板打开时清空 C（`required`）：✦ 仍可关闭，点击与 Esc 各一个测试；关闭后焦点回到 ✦，且为 `blocked`。
- **规则 24、26**：补价方向切换改变字段集合，照 FA-30 方式切换的测试，焦点留在单选上。不新增别的状态切换。
- **Tab 顺序**：计量基础单选、C、F、补价方向单选、补价（显示时）、T、“载入教学样例 FA-31”，由组件测试断言。单选内用方向键切换。
- **规则 28 布局**：照 FAMA-59（`infra/test/support/ai-interpret-layout.ts`）。390 px 面板关闭时用 `expectNoOverflow`，打开时用 `expectOverlay`；1180 px（`YIELD_FROM`）打开面板时，若两栏表需要横滚，用 `expectFrameClear`。
- **红绿主题**：损失金额与字段错误用强调色，同时有文字，不只靠颜色；“对照”列用次要文字色；整组规则说明用警示色，同时有文字。
- **菜单搜索别名**：可在 `packages/web/src/app/nav-aliases.ts` 政府补助的别名（`:34`）之后，为新路由加 `["以物易物", "资产交换", "CAS 7"]` 中的 ≤ 3 个，以实测的 nav-search 增量为准（验收 #10）。

### 端到端场景

- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`，`AI_PROVIDER=demo`）：
  - 新增 `infra/test/support/textbook-walkthrough-fa31.ts`，照 `textbook-walkthrough-fa30.ts`（`walkFa30` 定义在 `:175`）。
  - 在 `packages/infra/test/support/textbook-walkthrough-samples.ts:41`（`walkFa30`）之后导出 `walkFa31`。
  - 用例 “walkthrough-fa-5” 的标题 “FA-24, …, FA-30, FA-2” 在 `:110–126`。在 `walkFa30`（`:123`）与 `fillFa2`（`:124`）之间调用 `walkFa31`，标题改为 “…, FA-30, FA-31, FA-2”。按文件头 `:5–6` 的约定，新 FA 样例接在末个用例的 FA-2 之前。
  - 在文件头 FAMA-59 说明（`:14`）之后加一行 FAMA-62 说明。
  - 单个用例超过 60 s 时按 D1134 拆分。
  - **步骤**（只用键盘）：
    1. 在公司页样例目录按“打开 FA-31”；页面已填好，地址里已没有 `sample`。
    2. 核对 6.25%、810,000.00、150,000.00 与对照 660,000.00。
    3. Enter 打开 ✦：演示回答引用 810,000.00，并说“贷记资产处置损益”。Esc 关闭，焦点回到 ✦。
    4. 把基础切为“否”（用例 c）：成本 660,000.00，分录无损益行。
    5. 把补价改为 250,000（r=）：结果区显示整组规则说明，✦ 为 `blocked`。
  - **390 px 运行矩阵**（真实 Chrome，每格一次）：w1 中文 / 红、w1 英文 / 绿、w2 中文 / 红、w2 英文 / 绿。另在 1180 px 用 w1 打开 ✦ 一次，用 `expectFrameClear`。
  - 全程沿用走查的写入监视，不写库。
  - **金额比较**：按 D1228 调用共享 `money()`（`packages/infra/test/support/textbook-walkthrough.ts:25`），金额以字符串传入。本项不改该文件。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s70-nonmonetary-exchange.test.ts`）：
  - 样例、用例 b、c、f、k 得到完整回答，且只含对应取值的说法；
  - r=、k1、k3 得到 HTTP 200 与 invalid body（k3 两码按序），模型调用 0 次（照 `ai-interpret-fa-s49.test.ts:92–101`）；
  - 隐私与 400 断言放在同一文件。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `f1b29d5` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -I -e "非货币性资产交换" -e "nonmonetaryExchange" -e "nonmonetary-exchange" -e "FA-31" <rev> -- packages scripts docs` | 没有已有实现；新标识符未被占用 | 0（另查的 `-i nonmonetary` 与 `fa31` 命中见“现状缺口”） |
| P2 | `git grep -n -I -e "补价" -e "资产处置损益" -e "资产处置收益" -e "商业实质" <rev> -- packages docs/user` | 已有说法，确认措辞不冲突 | 3 行，都是“交易性金融资产处置收益”（`packages/infra/src/demo-ai-fair-value-investment.ts:56–57`、`packages/infra/test/demo-ai-fair-value-investment.test.ts:69`），与本项不冲突 |
| P3 | `git grep -n -e "toHaveLength(56)" -e "样例共 56" -e "56 行" -e "目录 56" <rev> -- packages docs/user scripts` | 样例数 56 → 57，逐条分类 | `packages/infra/test/http/demo-textbook.test.ts:166`、`docs/user/teaching-samples.md:82`、`:84`、`docs/user/ui-guide.md:202`；开工时在实际 base 上实测 |
| P4 | `git grep -n -e "debt-restructuring" -e "government-grants" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 FA 末项与导航位置 | 开工时实测 |
| P5 | `git grep -n -e "FA-30" <rev> -- packages/infra/test` | 教材契约顺序串与 FA 走查标题 | 开工时实测 |

- 计数命令：
  - ✦ 范围：`git --no-pager grep -c "kind: z.literal(" f1b29d5 -- packages/core/src/contracts/ai-interpret.ts`，结果 81；
  - 导航：`git --no-pager grep -c "{ to: " f1b29d5 -- packages/web/src/app/navigation.ts`，结果 77；
  - 样例：`demo-textbook.test.ts:166` 为 `toHaveLength(56)`。
  合并后应为 82、78、57（FA 30 → 31）。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateNonmonetaryExchange(" -e "nonmonetaryExchangeClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `nonmonetaryExchangeClaims(` 为 0 处。

## 冲突域

- **专属文件**：
  - 页面 `web/src/nonmonetary-exchange/`（照 `packages/web/src/debt-restructuring/`）；
  - 契约 `core/src/contracts/nonmonetary-exchange*.ts`；
  - 应用层 `core/src/application/nonmonetary-exchange.ts` 与 `ai-interpret-scopes/nonmonetary-exchange.ts`；
  - 演示 `infra/src/demo-ai-nonmonetary-exchange.ts`；
  - 标签 `web/src/ai-interpret/interpret-labels-nonmonetary-exchange.ts`；
  - 样例 `fa31-nonmonetary-exchange.ts`、`fa31-nonmonetary-exchange-contrasts.ts` 与 `figures-fa31.ts`；
  - D990 用例文件、`textbook-walkthrough-fa31.ts`、HTTP 测试与场景测试 `infra/test/scenarios/textbook/fa31-nonmonetary-exchange.test.ts`。
- **教材共享面**（样例 56 → 57；每处都在 FA-30 之后追加，照目录排序约定；FA-30 现为 FA 末项）：
  - `packages/core/src/textbook/catalogue.ts`：路由联合 `:103–104` 以 `| "/debt-restructuring";` 结束，在其后加注释 `// FAMA-62 (D1240): FA-31 alone; appended after FA-30.` 与新路由；ID 顺序表末项 `"FA-30"`（`:184`）之后加 `"FA-31"`。MA-25、MA-26 排在 FA-29 之前，不受影响。
  - `packages/core/src/textbook/catalogue-fa.ts`：`:34`（fa30 导入）、`:56`（`fa30Figures`）、`:211`（条目，数组在 `:212` 结束）之后。
  - `packages/core/src/textbook/index.ts`：FA-30 导出块 `:400–412` 之后。
  - `packages/core/src/contracts/demo-textbook.ts`：`:110–111`（FA-30）之后，枚举在 `:112` 结束。
  - `packages/web/src/app/routes.ts`：当前末个计算器 `:81`（`optimal-cash-balance`）之后、`:82`（costing-postings）之前。`lazy-pages.ts` 在 `:158–160`（OptimalCashBalance）之后。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/nonmonetary-exchange" }`，加在政府补助（`:81`）之后、“资产”子组结束之前。
  - `packages/web/src/ui/labels.ts`：`shell.nonmonetaryExchange` 加在中文 `:109`、英文 `:250`（`optimalCashBalance`）之后，值为“非货币性资产交换” / “Non-monetary asset exchange”。
  - `packages/infra/test/http/demo-textbook.test.ts`：
    - 顺序串 `:69` 末尾加 “FA-31”；
    - 路由表 FA-30（`:152`）之后加一行；
    - `:166` 改为 57；
    - 来源表 FA-30（`:295`）之后加 `["FA-31", "/nonmonetary-exchange", "/nonmonetary", "FAMA-62"]`。
  - 用户文档：
    - `docs/user/teaching-samples.md`：在 `:82` 前加“FAMA-62 起样例共 57 个”；`:84` 改为 57 行并补历史；表格在 `:146`（MA-26）之后加 FA-31 行，入口写“侧栏‘财务会计专题’ → ‘资产’ → ‘非货币性资产交换’，排在政府补助之后”。
    - `docs/user/ui-guide.md`：在 `:202` 之后加一行。
    - `docs/user/ledger.md`：在债务重组节（`:275–283`）之后、`:285` 之前加 `## 非货币性资产交换（FA-31，S70）`。
    - `docs/user/README.md:12`（总账行，现写“债务重组计算器（FA-30，v0.45.0 候选）”）：其后加“非货币性资产交换计算器（FA-31）”，版本标注按合并时的发布计划写。
- **共用文件**（只追加）：
  - 上节“登记”表中各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、FA 走查慢测、`docs/user/ai.md`；
  - contracts 子路径三处登记，各在末项之后：`packages/core/package.json:150–152`、`scripts/check-boundaries-data.mjs:194–196` 与 `:330–332`、`packages/core/test/package-exports.test.ts:153–155`；
  - 导航与路由基线：
    - `packages/web/test/App.test.tsx`：“资产”子组 `:428–438` 中，在 `shell.governmentGrants`（`:437`）之后加一行；
    - `packages/web/test/app-route-table-baseline.ts`：路由表在末项（`:348–355`）之后加一项；导航表按导航顺序，在 governmentGrants 项（`:531` 起）之后加一项；
    - `nav-search.test.tsx`：按实测。
- **与 ⑥ OPS-03**：OPS-03（D1239）只改 `.github/workflows/bundle-measure.yml`、`scripts/measure/**`、`packages/infra/test/tooling/bundle-compare.test.ts`（或新的工具测试）与 `scripts/measure/README.md`，与本项不相交。唯一的共用文件是 `scripts/test-shard-weights.json`，按键分工：
  - 本项只加自己新文件的键，在文件末尾另起，不改已有键（FA-30 的键在 `:900–922`，MA-26 的在 `:924–946`）；
  - FA 走查键（`:287`，值 14245）按新的实测更新；
  - 后合并者 rebase。
- **与 D1228**：已合并。本项**不改** `textbook-walkthrough.ts`，只调用 `money()`。
- **不改**：
  - `web/src/ai-interpret/` 的共用代码（唯一的例外是追加本页登记）；
  - 已有页面，包括债务重组、政府补助与权益法；
  - `debt-restructuring-*.ts` 与 `job-costing-field-rule.ts`（只导入）；
  - 仓储、SQL、迁移、`infra/http/errors.ts`、任何 CSS 的已有选择器。新增 CSS 按 D1231 以完整选择器统计，不得新增重复的完整选择器。

  越界时停下，报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与用例 a–g、r−、s−、k、k0、k2、w1–w4 逐分相等；两列公式各自成立；借贷合计为 max(F, C) + P + T（公允价值基础）或 C + P + T（账面价值基础）；BigInt；比例显示向下截取（a 为 6.66%，r−、s− 为 24.99%） | 纯函数单测 + 性质测试 |
| 2 | **整组规则**：r=、s= 锁定恰好 25% 时不通过（3P = F、4R = F），r−、s− 锁定相差一分时通过；k1 锁定成本恰为 0 时不通过，k2 锁定 0.01 时通过；k3 两码按序；k、k0 的对照列为 `null`；随机输入下判定与 `Fraction` 比较一致 | 契约单测 + 性质测试 |
| 3 | **论断**：在 `nonmonetaryExchangeClaims` 一处判定；4 种组合各一个显式见证（样例、b、f、c），13 个分支都有固定见证，不依赖随机 | 纯函数单测 |
| 4 | **字段规则**：n1–n3 各一例；有字段错误时不判整组规则，结果区不显示旧结果；`none` 时隐藏的补价不判错 | 契约单测 + 组件测试 |
| 5 | **服务端重算与隐私**：5 / 6 键严格联合；多键、少键或附带 `result` → 400，模型调用 0 次；整组规则 → 200 invalid，模型调用 0 次；页面接受的等价写法出站也被接受；20/21 字符与首尾空白三例 | HTTP 测试 |
| 6 | **D990**：已登记；13 个分支 × 中英 × 教学开关都 ≤ 1200；对实际起点集合断言覆盖 13 个分支；样本先过域校验；PR 分列结构上界与合法实测最大长度 | 长度测试 + PR 正文 |
| 7 | **三端措辞**：每个取值的反例下，三端（完整教学回答中英、Copilot 外发指令、页面文案）只出现该取值的说法，不出现“不说”列与不允许的论断；c 不出现确认损益的说法；任何回答都不出现增值税、债务重组、多项资产交换与对照列的损益判断 | 演示测试 + 适配器测试 + 组件测试 |
| 8 | **组件测试**：异步事件表 a–i 每行一个（第 i 行点击与 Esc 各一个）；a′ 两种情形；“让回答过时的入口”逐项一个断言，另有“修改隐藏补价不过时”一个；Tab 顺序在 `none` 与 `paid` 下各一次；选中列标“本例” | 组件测试 |
| 9 | **端到端场景**：GUI 走查按上节（金额经共享 `money()` 精确比较）；HTTP 端到端按上节；全仓样例数 57（FA 31 个）、✦ 范围 82、导航 78、迁移 039；PR 附 P3 分类 | 慢测 + HTTP 测试 + 教材契约测试 |
| 10 | **bundle**：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；`src/app/nav-search.tsx` 路由 / chunk 不加别名时 ±0，加别名时 ≤ +40 B 且绝对值 ≤ 3,072 B；其余 ±0。base 为 PR 的实际 base；PR 附最终 head 的 Linux bundle 原始数据（规则 8）。超出时停下，按规则 17 报 TL | bundle-measure + PR 正文 |
| 11 | **CI 与 Full**：请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④）；冻结期间只在分支上请求评审，冻结解除后再合并 | run 链接 |
| 12 | **PR 正文**：第一行任务书行（规则 22）；P1–P5 逐行回应；调用点清单；本文用例的复算命令原样重跑（规则 34）；合并前按 D1230 更新正文 | PR 正文 |
| 13 | **测试耗时**：新增测试文件的设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s（规则 37） | PR 正文 |
| 14 | **独立 QA**：在 Demo 窗口外、真实 Windows Chrome 上：(1) 走查样例与用例 a、b、c、k，读中英回答，确认通顺、同义，确认 25% 的两种分母说法正确、c 不说确认损益、k 的对照列显示“不适用”；(2) 另验 r=：结果区显示整组规则说明，✦ 不发送解读请求；(3) 另验 n1：结果区不显示旧结果 | QA 回执 |
| 15 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230） | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，同步重算，只有整数加减和一次比例除法；解读请求在服务端 < 50 ms（不含 AI）。
- **预算组成**（规则 9）：
  - 首屏：导航一项 + 路由登记 + 标签键，约 110 B，余量 20 B（S70 D1227 ③ 用满后的余量约 1,645 B）；
  - 新路由约 10 KB：计算与规则 1 KB、固定说明与教学文字中英 4 KB、输入与两个单选 1.5 KB、两栏表与分录 2 KB、过时提示与隐私 1 KB；余量约 10 KB；
  - 公司页目录一行约 64 B；面板约 390 B。
- **可读性**：按 [roadmap §5](../roadmap.md) ①–⑥ 与 D940。
  - 具名函数各 ≤ 80 行，嵌套 ≤ 3 层；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数。
  - 计算、规则与论断分文件：
    - `-fields.ts` 只判字段；
    - `-calc.ts` 只算数与整组规则，两列共用同一个 `measuredAt(basis, input)`，不复制两套；
    - `-claims.ts` 只判 `basis` 与 `gainLoss`；
    - 页面结果组件只读 `result`，不在 JSX 里算钱。
  - **热点**：`packages/web/test/App.test.tsx`（基线 872 行，> 800）净增 ≤ 5 行，只追加导航基线。其余共用文件的基线行数：`textbook/index.ts` 412（已超过 400 行，本项只追加，PR 写明，不在本项拆分）、`demo-answer-search-scopes.ts` 375、`ai-interpret.ts` 359、`ai-interpret-request.ts` 326、`labels.ts` 314、`registry.ts` 310、`app-route-table-baseline.ts` 769（测试基线）；`scripts/test-shard-weights.json` 962 行，是数据文件。
  - **命名**：键名与页面文字一一对应：
    - `carryingAmount` = 换出资产账面价值；
    - `fairValue` = 换出资产公允价值；
    - `bootDirection` / `boot` = 补价方向 / 补价；
    - `fees` = 相关税费；
    - `fairValueBasis` = 具有商业实质且公允价值能够可靠计量。

    不用 `x1`、`amt2` 之类的缩写。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（分）独立复算，比例判定另用 `fractions.Fraction` 交叉核对。脚本与输出已入库，只用标准库：

- 脚本：[`FAMA-62-evidence/recompute-fama62.py`](FAMA-62-evidence/recompute-fama62.py)；
- 输出：[`FAMA-62-evidence/recompute-fama62.out.txt`](FAMA-62-evidence/recompute-fama62.out.txt)（Python 3.14.4 生成）；
- 复跑命令（仓库根目录）：`python design/tasks/FAMA-62-evidence/recompute-fama62.py > out.txt`，再与入库输出逐行比较（如 `git diff --no-index design/tasks/FAMA-62-evidence/recompute-fama62.out.txt out.txt`），应无差异；随机段用固定种子 `random.Random(62)`。
- 开发者在 PR 正文贴同一命令的输出与比较结果（验收 12）。随机段只证明论断组合可达，不作测试依据；测试只用下文固定用例。

要点：

```text
sample: ratio 6.25% cost 810,000.00 gain 150,000.00 alt[carryingAmount] cost 660,000.00 claims {basis: fairValue, gainLoss: gain}
    借 换入资产 810,000.00；贷 换出资产（账面价值） 600,000.00；贷 银行存款（支付补价） 50,000.00；贷 银行存款（相关税费） 10,000.00；贷 资产处置损益 150,000.00（合计 810,000.00）
a: ratio 6.66% cost 710,000.00 … 合计 760,000.00      b: ratio 8.33% cost 610,000.00 gain -50,000.00 … 合计 660,000.00
r- 支付 249,999.99: 24.99% cost 1,009,999.99         r= 支付 250,000.00: invalid [boot_ratio_at_least_25]
s- 收到 187,499.99: 24.99% cost 572,500.01 alt 422,500.01   s=: invalid [boot_ratio_at_least_25]
k: 20.00% cost 610,000.00 gain 650,000.00 alt 不适用   k1: invalid [carrying_cost_not_positive]   k2: cost 0.01
k3: invalid [boot_ratio_at_least_25, carrying_cost_not_positive]
w1: cost 1,433,333,333.30 gain 999,999,999.98   w2: gain -999,999,999.98 合计 1,099,999,999.98   w4: 合计 1,099,999,999.98
p_max 333,333,333.32  r_max 249,999,999.99  cost bound 1,433,333,333.30 (16)  loss -999,999,999.98 (15)  ratio max 24.99%
answer estimate: zh 301 / teaching 405; en 583 / teaching 714
```

- 每个合法用例都断言借方合计等于贷方合计。
- 20,000 组随机输入（seed 62；C 按对数分布，F = C × U(0.5, 1.5)，另有 5% 取 F = C，补价为 F × U(0, 0.4)）：
  - 合法的 12 个分支（基础 × 损益 × 方向，对照列都存在）都出现，最少的 `fairValue`、`none`、`received` 有 121 组；
  - `boot_ratio_at_least_25` 3,776 组，两码同时出现 33 组；
  - “对照不适用”与“只有 `carrying_cost_not_positive`”两类情形随机输入未命中，由固定见证 k、k0、k1 覆盖。所以测试不依赖随机。
- 开发者的单测须独立实现，不复制脚本。

## 不在范围

- 多项资产交换与成本的分配；换入资产公允价值更可靠的情形；涉及多个交易对方的交换。
- 换出存货（按收入准则确认收入与成本）与换出长期股权投资（投资收益）；换出资产的减值、累计折旧明细的分拆输入。
- 增值税（销项、进项与“收到或支付的增值税差额计入补价”）；所得税。
- 补价比例 ≥ 25% 时按货币性交易的处理（本页只报整组规则）；债务重组（已有 FA-30，不改）。
- 分录的生成与过账（含“固定资产清理”过渡分录）；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1240 | FAMA-62 设计：新增 FA-31 非货币性资产交换计算器 `/nonmonetary-exchange`（导航“财务会计专题”组“资产”子组、政府补助之后；目录 FA 段紧接 FA-30；样例数 56 → 57；✦ 范围 81 → 82；导航 77 → 78；迁移 039 不变）；v0.45.0 冻结期间（D1237）只在分支开发。<br>① 口径：一项换出（固定资产或无形资产）换一项换入，单一交易对方；不考虑增值税；成本以换出资产的公允价值或账面价值为基础；损益计入资产处置损益；<br>② 输入：`fairValueBasis` yes / no；C、F 0.01–999,999,999.99；`bootDirection` none / paid / received，补价 0.01–999,999,999.99 只在 paid / received 时出站；T 0.00–99,999,999.99；字段规则照 FA-30，无跨字段错误；按方向区分的 5 / 6 键严格联合，服务端重算，白名单出站；<br>③ 整组规则：`boot_ratio_at_least_25`（支付 3P ≥ F、收到 4R ≥ F，整数精确比较，恰好 25% 不通过）与 `carrying_cost_not_positive`（账面价值基础下 C + P − R + T ≤ 0），按序报出，HTTP 200 invalid，不调 AI，✦ blocked（照 FA-12）；比例总用输入的 F；<br>④ 计算：公允价值基础成本 F + P − R + T、损益 F − C；账面价值基础成本 C + P − R + T、损益 0；两列并列，选中列为“本例”，对照列成本不为正时显示“不适用”；只有加减，BigInt；比例按基点向下截取显示，合法结果最多 24.99%；<br>⑤ 分录预览：借 换入资产、借 银行存款（收到补价），贷 换出资产（账面价值）、贷 银行存款（支付补价、相关税费），资产处置损益按符号借贷；零行不显示；借贷合计相等；<br>⑥ 论断：`basis`（fairValue / carryingAmount）与 `gainLoss`（gain / loss / none，账面价值基础恒为 none），在 contracts 子路径 `nonmonetary-exchange-claims.ts` 唯一判定；“比例低于 25%”不是论断；不说增值税、多项资产交换、债务重组、“补价比例 ≥ 25% 也按非货币性资产交换处理”、账面价值基础确认损益，也不判断对照列的损益；<br>⑦ 宽度：成本 ≤ 1,433,333,333.30（16 字符）、损益带符号 ≤ 15 字符、比例 ≤ 6 字符，都是由字段范围与整组规则推出的保守上界；<br>⑧ 预算与并行：首屏 ≤ +130 B，新路由 ≤ 20,480 B；与 OPS-03（D1239）并行，只共用 `scripts/test-shard-weights.json` 且按键分工；需要独立 QA | 设计（PO 提议，TL 授权决定号） | 本文；CAS 7（2019 年修订）；《中级会计实务》非货币性资产交换章；D990；D1225；D1227；D1228；D1233；D1237；D1238 |
