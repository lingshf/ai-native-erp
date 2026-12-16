# FAMA-64 持有待售资产（FA-33）

- 来源：[S71](S71.md) 有序 Backlog ②（D1254 ①）；设计决定 D1256（PO 提议，TL 授权决定号）。与 ① [UI-19 换公司往返重置](UI-19-company-round-trip-reset.md)（D1255）并行，冲突域见下文。
- 基线：main `58b6e4a`（S70 评审与 S71 计划 #1070 已合并）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。开工与 rebase 时重核；不符时停下报 PO。
- **开工条件**：现在就可以开工。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 DoD 项 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**，见“D1253 自查”）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-64-held-for-sale.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮用统一措辞：“载入教学样例 FA-33” / “Load teaching sample FA-33”。
- **结构照 FAMA-63 与 FAMA-62**：见 [FAMA-63 任务书](FAMA-63-fx-statement-translation.md) 与 [FAMA-62 任务书](FAMA-62-nonmonetary-exchange.md)，下文只写本项与它们的不同之处。下面这些做法本文没写，一律照 FAMA-63 的对应小节：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞的验收方式、复算脚本的入库方式、bundle 取证方式。**整组规则**（`status: "invalid"`、HTTP 200、不调用 AI、✦ 以“不在本页范围”阻断）照 FAMA-62。论断与宽度的写法照 [FAMA-61](FAMA-61-optimal-cash.md)：取值须随输入变化，宽度用保守上界。
- **与 FAMA-63 的主要不同**：
  - 只有两位小数金额字段，没有汇率，没有乘法和舍入；全部是整数分的加减与比较，金额不超过 999,999,999.99（见“宽度”）。
  - 有整组规则（3 条），照 FAMA-62。
  - 两个论断（划分时、资产负债表日），7 个可达分支。
  - 换公司重置用**页面内带重置**的 hook（见“换公司重置”），不用旧 `usePerCompany`。

## 来由

持有待售的非流动资产（CAS 42《持有待售的非流动资产、处置组和终止经营》）是《中级会计实务》与 CPA《会计》的固定考点，常与固定资产、资产减值一起出题。

**学员的难点**：
- **划分时孰低计量**：划分为持有待售前先按原准则确定账面价值（原值 − 累计折旧 − 已计提减值）；划分时按账面价值与“公允价值减去出售费用后的净额”孰低计量，差额确认资产减值损失。
- **持有待售期间不计提折旧**。
- **后续资产负债表日**：净额下降，继续减记；净额上升，在**划分为持有待售类别后确认的减值**金额内转回，**划分前确认的减值不转回**。转回后的账面价值不超过划分时的账面价值。
- 学员常犯的错：把划分前的减值一并转回；把转回上限当成原值；继续计提折旧。

**现状缺口**（检索命令见“检索表”）：
- P1 在 `58b6e4a` 上为 **0 行**：`持有待售`、`heldForSale`、`held-for-sale`、`HeldForSale`、`FA-33`、`held for sale` 都没有出现在 `packages`、`scripts`、`docs` 中（与 S71 现状 `S71.md:32` 一致）。另用 `-i -w fa33` 查也是 0 行；不加边界的 `-i fa33` 命中 2 行，是 `docs/demo/v0.34.0/evidence-sha256.txt:16`、`:19` 中哈希值碰巧出现的字母组合，不是占用。
- P2（`划分为持有`、`出售费用`、`公允价值减去处置费用`、`costs to sell`、`costsToSell`、`CAS 42`）在 `packages`、`docs/user` 中也是 0 行，没有可冲突的既有措辞。
- 已有的资产减值计算器是资产组减值（`/asset-group-impairment`，FAMA-56），讲的是 CAS 8 的可收回金额，不涉及持有待售；本项不改它。
- “财务会计专题”组的“资产”子组（`shell.nav.assets`，标题在 `packages/web/src/app/navigation.ts:72`，链接在 `:74–82`）现有 9 页，末项是非货币性资产交换 `/nonmonetary-exchange`（`:82`）。持有待售是非流动资产的后续去向，接在它之后。

**先例**：
- FA-31 非货币性资产交换（FAMA-62，D1240）：两位小数金额字段（`packages/core/src/contracts/nonmonetary-exchange-fields.ts`：20 字符上限 `:36`、`trim` `:38`、上限 `MAX_AMOUNT` `:40`、金额正则 `:49`、字段错误判定 `:61–71`；解析用 `hundredths`，`packages/core/src/contracts/job-costing-field-rule.ts:6–11`）；整组规则（`packages/core/src/contracts/nonmonetary-exchange-calc.ts:60–71` 按顺序收集规则码，`packages/core/src/contracts/nonmonetary-exchange.ts:39` 返回 `{ status: "invalid", issues: [{ path: [], code }] }`；HTTP 断言 `packages/infra/test/http/ai-interpret-fa-s70-nonmonetary-exchange.test.ts:152–154` 为 200 与 `invalid`）；页面以“不在本页范围”阻断 ✦（`packages/web/src/nonmonetary-exchange/NonmonetaryExchange.tsx:68`，文案 `nonmonetary-exchange-labels.ts:45`、`nonmonetary-exchange-labels-en.ts:41`）。
- FA-32 外币报表折算（FAMA-63，D1251）：contracts 层单一论断、D990 登记与 GUI 走查的最新写法；换公司重置的本地 hook `packages/web/src/fx-statement-translation/FxStatementTranslation.tsx:84–89`（重置在 `:86`，调用在 `:102–103`）。

## 设计

### 口径（页面固定说明）

- 一项**单项非流动资产**（如一台设备），不是处置组；不涉及终止经营。
- 划分前的账面价值由题面给出：原值 C、累计折旧 AD、划分前已计提的减值 I0。本页不计算划分前的折旧。
- **划分时**：账面价值 BV 与“公允价值减去出售费用后的净额”NRV0 孰低计量，BV 高于 NRV0 的差额确认资产减值损失 L0。
- **持有待售期间不计提折旧**。
- **资产负债表日**（只算划分后的第一个资产负债表日）：按新的净额 NRV1 重新计量：
  - NRV1 低于当前账面价值 CA0：继续减记 L1；
  - NRV1 高于 CA0：在划分后确认的减值 L0 内转回 R；超出部分 U 不确认；
  - 划分前的减值 I0 **不转回**。
- 只计算，不读账，不生成凭证，没有分录预览。
- 固定说明写明：“本页只算一项资产划分为持有待售及其后的第一个资产负债表日；不含处置组、终止经营、出售与不再划分为持有待售。”

### 输入

7 个字段，都是两位小数金额，严格对象，键名如下（页面文字与键名一一对应）：

| 键 | 页面标签（中 / 英） | 简写 | 范围 |
| --- | --- | --- | --- |
| `cost` | 原值 / Cost | C | 0.01–999,999,999.99 |
| `accumulatedDepreciation` | 累计折旧 / Accumulated depreciation | AD | 0–999,999,999.99 |
| `priorImpairment` | 划分前已计提的减值 / Impairment before classification | I0 | 0–999,999,999.99 |
| `classificationFairValue` | 划分时公允价值 / Fair value at classification | FV0 | 0–999,999,999.99 |
| `classificationCostsToSell` | 划分时出售费用 / Costs to sell at classification | CS0 | 0–999,999,999.99 |
| `closingFairValue` | 资产负债表日公允价值 / Fair value at the reporting date | FV1 | 0–999,999,999.99 |
| `closingCostsToSell` | 资产负债表日出售费用 / Costs to sell at the reporting date | CS1 | 0–999,999,999.99 |

- 字段规则照 FA-31（先 `trim`，20 字符上限，金额正则，`hundredths` 解析，错误顺序 `required` → `invalid` → `out_of_range`）。`-0` 读作 0：在允许 0 的字段合法，在 C 为 `out_of_range`。
- 简写只用于本文说明，代码中不用。

### 整组规则（照 FAMA-62）

按下列顺序全部收集，返回 `{ status: "invalid", issues: [{ path: [], code }, …] }`；有字段错误时不判整组规则。

| 顺序 | 码 | 条件 | 页面文案（中 / 英） |
| --- | --- | --- | --- |
| 1 | `book_value_negative` | AD + I0 > C | “累计折旧与划分前减值之和超过原值” / “Depreciation and earlier impairment exceed the cost” |
| 2 | `classification_net_negative` | CS0 > FV0 | “划分时出售费用超过公允价值” / “Costs to sell exceed the fair value at classification” |
| 3 | `closing_net_negative` | CS1 > FV1 | “资产负债表日出售费用超过公允价值” / “Costs to sell exceed the fair value at the reporting date” |

- 等号合法：AD + I0 = C 时 BV = 0（rb=）；CS0 = FV0 时 NRV0 = 0；CS1 = FV1 时 NRV1 = 0（k）。
- 违反时：结果区显示规则文案，不显示旧结果；✦ 为 `blocked`，原因照 `ne.outOfScope`（“不在本页范围，先修改输入” / “Outside this page; change the inputs first”）；HTTP 解读请求返回 200 与 `invalid`，不调用 AI。

### 计算

全部用 BigInt 分（或安全整数；所有中间值都在 [−M, M] 内，M = 99,999,999,999 分 < 2⁵³，两者都可以，PR 写明所选）：

```text
BV   = C − AD − I0                 账面价值（划分前）
NRV0 = FV0 − CS0                   划分时净额
L0   = max(BV − NRV0, 0)           划分时减值
CA0  = min(BV, NRV0)               划分后账面价值
NRV1 = FV1 − CS1                   资产负债表日净额
D1   = NRV1 − CA0
D1 < 0：L1 = −D1，R = 0，U = 0，CA1 = NRV1
D1 > 0：L1 = 0，R = min(D1, L0)，U = D1 − R，CA1 = CA0 + R
D1 = 0：L1 = R = U = 0，CA1 = CA0
net  = L0 + L1 − R = BV − CA1      持有待售资产减值准备期末余额
```

- 恒等式：CA1 ≤ BV（转回不超过划分时的账面价值）；net ≥ 0；net = BV − CA1。由单测与性质测试断言。
- I0 只进入 BV，不参与转回。

### 样例 FA-33

自编，仿教材例题风格（参考《中级会计实务》持有待售章）：甲公司一台设备原值 1,000,000.00，累计折旧 400,000.00，划分前已计提减值 50,000.00；划分为持有待售时公允价值 520,000.00，出售费用 20,000.00；资产负债表日公允价值 540,000.00，出售费用 15,000.00。

| 项目 | 金额 |
| --- | --- |
| 账面价值 BV | 550,000.00 |
| 划分时净额 NRV0 | 500,000.00 |
| 划分时减值 L0 | 50,000.00 |
| 划分后账面价值 CA0 | 500,000.00 |
| 资产负债表日净额 NRV1 | 525,000.00 |
| 转回 R | 25,000.00 |
| 期末账面价值 CA1 | 525,000.00 |
| 减值准备期末余额 net | 25,000.00 |

论断：`classification = impaired`，`remeasurement = reversal`。

### 对照用例

除列出的字段外都取样例输入（输出原行见“复算”）：

| 用例 | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | FV1 600,000 | NRV1 585,000、D1 85,000、R 50,000、U 35,000、CA1 550,000、net 0 | impaired / capped |
| b | FV1 480,000 | NRV1 465,000、L1 35,000、CA1 465,000、net 85,000 | impaired / impairment |
| c | FV1 520,000、CS1 20,000 | NRV1 500,000、D1 0、net 50,000 | impaired / none |
| d | FV0 600,000 | NRV0 580,000、L0 0、CA0 550,000；L1 25,000、CA1 525,000 | none / impairment |
| e | d + FV1 600,000 | U 35,000、R 0、CA1 550,000 | none / capped |
| f | d + FV1 565,000 | NRV1 550,000、D1 0 | none / none |
| g | FV0 570,000 | NRV0 = BV = 550,000、L0 0、L1 25,000 | none / impairment |
| r= | FV1 565,000.00 | NRV1 550,000、R 50,000 = L0、U 0、CA1 550,000 | impaired / reversal |
| r+ | FV1 565,000.01 | R 50,000、U 0.01 | impaired / capped |
| z0 | C 100,000、AD 100,000、I0 0 | BV 0、U 525,000、CA1 0 | none / capped |
| rb= | I0 600,000.00 | BV 0、U 525,000、CA1 0 | none / capped |
| k | FV1 15,000 = CS1 | NRV1 0、L1 500,000、CA1 0、net 550,000 | impaired / impairment |
| w1 | C 999,999,999.99、FV1 999,999,999.99，其余 0 | L0 = R = M、CA1 M | impaired / reversal |
| w2 | C 999,999,999.99、FV0 999,999,999.99，其余 0 | L1 = M、net M | none / impairment |
| w3 | C 0.01、AD 0.01、FV1 999,999,999.99，其余 0 | U = M | none / capped |

- **r= / r+** 钉住转回上限的边界：NRV1 恰好回到 BV 时全额转回、不产生 U；多 0.01 即为 `capped`。
- **字段错误**：
  - n1：C 空 → `required`；AD `abc` → `invalid`；CS0 `-0.01` → `out_of_range`；
  - n2：C `-0` → `out_of_range`；FV1 `1000000000.00` → `out_of_range`；同时 I0 `-0` 合法；
  - n3：C `000000000001000000.00`（21 字符）→ `invalid`；CS1 `1.001` → `invalid`；
  - n3′：C `00000000001000000.00`（20 字符）合法，结果同样例。
- **整组规则**：rb（I0 600,000.01）→ `book_value_negative`；rc0（CS0 520,000.01）→ `classification_net_negative`；rc1（CS1 540,000.01）→ `closing_net_negative`；rall（三项同时）→ 三个码按上表顺序。

### 宽度

- 上界 M = 999,999,999.99，14 字符（含千分位与小数点）。所有显示金额（BV、NRV0、L0、CA0、NRV1、L1、R、U、CA1、net）都在 [0, M] 内，**没有负数显示**：BV ≥ 0 由规则 1 保证，NRV0、NRV1 ≥ 0 由规则 2、3 保证，其余由定义推出。D1 不显示。
- 上界可达：w1 的 L0、R，w2 的 L1，w3 的 U 都等于 M。所以每个金额单元格按 14 字符排版。
- 390 px 用 w1、w2、w3 做（见验收 #8 与“D1253 自查”）。

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 由精确事实判定 | 见证（各取值） |
| --- | --- | --- | --- |
| 划分时 `classification` | `impaired` / `none` | L0 > 0 为 `impaired`，否则 `none` | 样例 / d |
| 资产负债表日 `remeasurement` | `impairment` / `reversal` / `capped` / `none` | D1 < 0 为 `impairment`；D1 > 0 且 U = 0 为 `reversal`；U > 0 为 `capped`；D1 = 0 为 `none` | b / 样例 / a / c |

- 两个论断在合法输入上都取多个值，所以都是论断（照 FAMA-61 的标准）。“CA1 不超过 BV”“net = BV − CA1”对一切结果都成立，**不是论断**，只作事实句。
- **分支**：2 × 4 = 8 个组合，其中 (`none`, `reversal`) **不可达**：L0 = 0 时 R = 0，D1 > 0 必有 U = D1 > 0，即 `capped`。其余 **7 个分支全部可达**，各有不依赖随机的固定见证：

  | | `impairment` | `reversal` | `capped` | `none` |
  | --- | --- | --- | --- | --- |
  | `impaired` | b | 样例 | a | c |
  | `none` | d | 不可达 | e | f |

  复算脚本另用 seed 64 的 20,000 组随机输入验证：7 个分支都出现（最少的 `none`/`none` 189 组），不可达组合 0 组（见“复算”）。D990 的搜索起点与长度守护按 7 个分支设计。
- **三端措辞**（中文；英文同义，演示与出站同取）：

  | 论断 = 取值 | 说 | 不说 |
  | --- | --- | --- |
  | `classification` = `impaired` | “划分为持有待售时减记 {L0}，确认资产减值损失” | “划分前的减值一并调整” |
  | `classification` = `none` | “划分时账面价值不高于公允价值减去出售费用后的净额，不减记” | 任何划分时的减值金额 |
  | `remeasurement` = `impairment` | “资产负债表日继续减记 {L1}，确认资产减值损失” | “转回” |
  | `remeasurement` = `reversal` | “在划分后确认的减值内转回 {R}，计入当期损益” | “转回划分前的减值”“超过划分时的账面价值” |
  | `remeasurement` = `capped` | “账面价值以划分时的 {BV} 为限，净额增加中 {U} 不确认”；R > 0 时（只在 `impaired` 下）先说“转回 {R}” | “全额转回”“恢复到原值”“转回划分前的减值” |
  | `remeasurement` = `none` | “资产负债表日净额等于账面价值，不调整” | 任何减记或转回金额 |

- **不允许的论断**（样例与用例 a–f 的完整回答中都不得出现）：
  - 处置组、终止经营及其列报；
  - 出售、出售利得或损失；不再划分为持有待售（终止划分）的计量；
  - 持有待售期间计提折旧或摊销；
  - 转回划分前已计提的减值；
  - 递延所得税；
  - “转回不超过原值”或其同义说法（上限是划分时的账面价值 BV，不是原值 C）。
- **单一判定**：`heldForSaleClaims` 放在 contracts 层新子路径 `core/src/contracts/held-for-sale-claims.ts`，照 `packages/core/src/contracts/nonmonetary-exchange-claims.ts:1–33`。计算函数返回前**调用一次**，把 `{ classification, remeasurement }` 放进 `result.claims`。页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`。
- **回答顺序**（金额只出现一次，英文从简）：
  1. 事实：C、AD、I0 与 BV；FV0、CS0 与 NRV0；FV1、CS1 与 NRV1；
  2. 划分时论断（L0 或不减记）与 CA0；
  3. 资产负债表日论断（L1 / R / U / 不调整）与 CA1；
  4. 减值准备期末余额 net；
  5. 教学原则段（教学开关打开时）：见下表。

### Claim 渲染清单（D1253 ②）

| 论断 = 取值 | 页面渲染位置 | 组件测试断言 |
| --- | --- | --- |
| `classification` = `impaired` | 结果表下第一句（划分时） | 样例：句中含“减记 50,000.00” |
| `classification` = `none` | 同上 | d：句为“不减记”，不含金额 |
| `remeasurement` = `impairment` | 结果表下第二句（资产负债表日） | b：含“继续减记 35,000.00” |
| `remeasurement` = `reversal` | 同上 | 样例：含“转回 25,000.00”，不含“不确认” |
| `remeasurement` = `capped` | 同上 | a：含“转回 50,000.00”与“35,000.00 不确认”；e：只含“35,000.00 不确认”，不含“转回” |
| `remeasurement` = `none` | 同上 | c：句为“不调整”，不含金额 |

演示回答与 Copilot 外发指令中的同一论断用同一措辞，由演示测试与适配器测试断言（验收 #6）。

### 中英教学段对照（D1253 ②）

教学开关打开时，在回答末尾按此顺序逐句输出；评审按表核对：

| 序 | 中文 | English |
| --- | --- | --- |
| 1 | 划分为持有待售时，按账面价值与公允价值减去出售费用后的净额孰低计量。 | At classification, the asset is measured at the lower of its carrying amount and fair value less costs to sell. |
| 2 | 持有待售期间不计提折旧。 | It is not depreciated while held for sale. |
| 3 | 资产负债表日净额增加的，在划分后确认的减值金额内转回；划分前确认的减值不转回。 | A later increase is reversed only up to the impairment recognised since classification; impairment recognised before classification is not reversed. |

### 结果 JSON 与 ✦ `heldForSale`

- **新范围** `heldForSale`：追加在 `packages/core/src/contracts/ai-interpret.ts` 当前末项 `fxStatementTranslation`（注释 `:342`，严格对象 `:343–346`，数组在 `:347` 结束）之后。基线 `kind: z.literal(` 共 83 项，合并后 84。请求 `{ kind, input }`，服务端用同一个纯函数重算。
- **线上 `input`**：`core/src/contracts/held-for-sale-schema.ts`，恰好 7 键的严格对象，值都是字符串（键名见“输入”）。多键、少键 → 400；字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次。页面与 schema 互相接受；20/21 字符与首尾空白三例用 C 字段做。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 11 键：`bookValue`、`classificationNet`、`classificationImpairment`、`carryingAmountAfterClassification`、`closingNet`、`closingImpairment`、`reversal`、`unrecognisedIncrease`、`closingCarryingAmount`、`impairmentAllowance`（都是 `fixed(cents, 2)` 的字符串）与 `claims`（恰好 2 键）。D1 不进入上下文。隐私断言照 FAMA-63。
- **D990（规则 33、35、36）**：
  - **登记**：照 `fxStatementTranslation` 登记在 `packages/infra/test/support/demo-answer-search-scopes.ts`：导入在 `:101–104` 之后，论断函数在 `:201–205` 之后，条目在 `:348–356` 之后（数组在 `:357` 结束）。进哪个拆分清单按规则 37 实测决定；进 `slow`（`:384–394`，末项 `"fxStatementTranslation"` 在 `:393`）时在 `:380–383` 的注释里补本项；该文件因此超过 10 s 时报 TL。
  - **搜索起点**：样例、合法用例 a–g、r=、r+、z0、rb=、k、w1–w3；对实际起点集合断言覆盖 7 个分支。
  - **长度守护**：同一批用例进入 `packages/infra/test/support/demo-answer-cases.ts`（导入在 `:52` 之后，展开在 `:116` 之后），新文件为 `demo-answer-cases-held-for-sale.ts`。n1–n3 与整组规则只走契约测试和 HTTP 测试。
  - **结构上界**：7 个分支，各金额取 14 字符，中英 × 教学开关各取最大。本文**不给 PO 估算**：金额最宽 14 字符（FA-32 为 19），教学段 3 句，预期余量大于 FAMA-63，但以开发按实际模板的计算为准。四种模式都须 ≤ 1200（全局 `aiInterpretLimits.answer` 不变）；超过时先删教学段从句，不改上限，并报 PO。PR 分列结构上界与合法实测最大长度。
- **登记**（都在当前末项 FA-32 `fxStatementTranslation` 之后追加）：

  | 文件 | 末项所在行 → 本项追加处 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:62`、注释 `:189`、严格范围 `:317–320`（数组在 `:321` 结束）之后 |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:45`、`:99` 之后（对象在 `:100` 结束） |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:113`、`:313` 之后（对象在 `:314` 结束） |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:129` 之后（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:94` 之后 |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:94`、`:216` 之后（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:142` 之后 |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:74`、分派 `:192` 之后 |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:49`、`:108`、`:166` 之后 |
  | `docs/user/ai.md` | `:95` 之后加一行；范围总数按 `:23` 的约定写合并时的实测值（预期 84） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/held-for-sale/HeldForSale.tsx`：
  - 输入区分三组：“划分前”C、AD、I0；“划分时”FV0、CS0；“资产负债表日”FV1、CS1。
  - 结果区是一张两列表“持有待售资产的计量”（项目 / 金额），行按“样例”表的顺序，另加 L1 与 U 两行（为 0 时也显示 0.00）。表下两句论断（见“Claim 渲染清单”），再是固定说明。
  - 整组规则违反时，结果区只显示规则文案（多条时按顺序列出）。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题“持有待售资产”旁；`aria-label` 为“解读持有待售资产” / “Interpret the asset held for sale”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`；字段有错或输入不完整时为 `blocked`（D1110），整组规则违反时以 `outOfScope` 原因阻断。
- **换公司重置**：`panel` 与 `opened` 用页面内**带重置**的 `useResetOnCompanyChange`，照 `FxStatementTranslation.tsx:84–89`（重置在 `:86`）原样复制，**不用**旧的 `usePerCompany`（`NonmonetaryExchange.tsx:81–85` 那种不重置的写法，正是 UI-19 要收敛的问题）。与 UI-19 的收敛规则：
  - UI-19 先合并：本项 rebase 后改为导入共享 hook `src/ui/use-reset-on-company-change.ts`，删掉本地副本；
  - 本项先合并：由 UI-19 把 HeldForSale 的 hook 迁移为共享 hook，保留并重跑本项自有的延迟加载往返用例（含 UI-19 的变异检验），**不在**共享往返矩阵里加行（见 UI-19 任务书“冲突域”）。无论先后，该场景只有本项这一份测试。
  - 无论先后，本项都加一条延迟加载往返测试，照 `packages/web/test/fx-statement-translation-loading.test.tsx`（`openHeld` 在 `:36–51`，③′ 在 `:101–116`）：按 ✦ 后扣住面板模块、**不收起** ✦，清空 C → 换 B → 回 A → 放开模块；回到 A 时与放开后 ✦ 都为 `blocked`、`aria-expanded="false"`，点击与 Enter 都不打开面板，也不发送请求。（先收起会把 `opened` 复位，旧实现也能通过，不能作证据。）
- **让回答过时的入口**（逐个列出）：
  - 7 个字段中任一值的规范值变化或有效性变化；
  - 切换公司；
  - 按“载入教学样例 FA-33”，或从目录 `?sample=FA-33` 进入（读取一次后从地址里去掉）；
  - 切换语言或教学开关：按 S59 共用表的既有行为。

  除这几项外，不得有别的入口让回答过时。
- **异步事件表**：按 S59 共用表 a–i 逐行验收。业务键 = 公司 + 7 个字段的有效性 + 有效字段的规范值。
  - **a′ 行**：FV1 由 `540000` 改为 `540000.001` → 过时（`invalid`）；改为 `540000.0` 或 `0540000` → 不过时。
  - **合法修改**：FV1 改为 480,000（用例 b）→ `remeasurement` 由 `reversal` 变为 `impairment`。
  - **整组规则**：有回答时把 I0 改为 600,000.01（rb）→ 过时；✦ 以 `outOfScope` 阻断。
  - **第 i 行**：有回答且面板打开时清空 C（`required`）：✦ 仍可关闭，点击与 Esc 各一个测试；关闭后焦点回到 ✦，且为 `blocked`。
- **规则 24、26**：本页没有单选，也没有改变字段集合的状态切换。
- **Tab 顺序**：C、AD、I0、FV0、CS0、FV1、CS1、“载入教学样例 FA-33”，由组件测试断言。
- **规则 28 布局**：照 FAMA-63。390 px 面板关闭时用 `expectNoOverflow`，打开时用 `expectOverlay`；1180 px 打开面板时若表格需要横滚，用 `expectFrameClear`。项目列标签不得在词中断开（#1069 的教训，D1253 ①）：照 FA-32 `fx-statement-translation.css:56–64`——金额与表头单元格 `white-space: nowrap`；项目列（`tbody th`）`min-inline-size: 8rem`、`white-space: normal`、`overflow-wrap: normal`；表格在自身的滚动容器里横滚，页面本身不溢出。可验阈值见“D1253 自查”的窄屏项。
- **红绿主题**：减值金额（L0、L1）与字段错误、整组规则文案用强调色，同时有文字（“减记”“不确认”、错误说明），不只靠颜色。
- **菜单搜索别名**：本项**不加别名**。标签“持有待售资产”已能被菜单搜索命中；nav-search 须 ±0（验收 #10）。

### D1253 自查（两项都适用）

请求评审前，开发在真实 Chrome 做并在 PR 正文附结果（截图或录屏链接 + 一句结论）：
- **往返**：适用（本页涉及公司切换与懒加载 ✦）。按 D1253 ① 原样做 A→B→A，方法与各步前置照 [UI-19 任务书](UI-19-company-round-trip-reset.md)“第一步”：
  - **冷路径**（必做）：新的页面文档（模块未加载），A 公司载入样例，用 Network 节流扣住面板 chunk（不用断点）；按 ✦，确认 `aria-expanded="true"` 且面板未出现，**不收起**；清空 C（结果区无结果）→ 换到 B（B 已渲染）→ 回到 A（C 仍为空、无结果，chunk 仍挂起）。放开前后各记录 `aria-expanded`、`aria-disabled`、`title`；放开后点击与 Enter 各一次：都不打开面板，Network 中无 `/ai/interpret` 请求。任一步前置未达到时记“未测”并重做，不得记为通过。
  - **已加载路径**（另测）：同一文档中先让面板加载并得到回答，再清空 C → 换 B → 回 A：✦ 为 `aria-disabled`，点击与 Enter 不打开面板、不发请求。
- **窄屏**：适用（本页有结果表与标签列）。视口 390 px，中、英各一次，用 w1、w2、w3。**最宽合法值**为 M = 999,999,999.99（14 字符，见“宽度”），由 w1 的 L0 与 R、w2 的 L1、w3 的 U 达到。量测（DevTools 或慢测中读取）：
  - **项目列最小宽度**：每个项目列单元格的渲染宽度 ≥ 8rem（根字号 16 px 时 ≥ 128 px），计算样式 `overflow-wrap` 为 `normal`；
  - **不在词中断开**：英文标签的每个单词、以及字母数字记号（如 NRV1），用 `Range.getClientRects()` 量得恰为 1 个矩形；中文标签只允许在字之间换行；
  - **金额完整**：值为 M 的单元格文本为 1 个矩形，`scrollWidth ≤ clientWidth`；
  - **页面不溢出**：`document.documentElement.scrollWidth ≤ 390`（表格只在自身滚动容器内横滚）。
  - PR 正文附每个 w × 语言的量测值（项目列最窄宽度、M 单元格矩形数）。

QA 抽查这两项（验收 #14）。

### 端到端场景

- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`，`AI_PROVIDER=demo`）：
  - 新增 `infra/test/support/textbook-walkthrough-fa33.ts`，照 `packages/infra/test/support/textbook-walkthrough-fa32.ts`（`walkFa32` 定义在 `:165`）。
  - 在 `packages/infra/test/support/textbook-walkthrough-samples.ts:43`（`walkFa32`）之后导出 `walkFa33`。
  - 用例 “walkthrough-fa-5” 在 `:112–130`（标题 `:114`）。在 `walkFa32`（`:127`）与 `fillFa2`（`:128`）之间调用 `walkFa33`，标题改为 “…, FA-32, FA-33, FA-2”。按文件头 `:5–6` 的约定，新 FA 样例接在末个用例的 FA-2 之前。
  - 在文件头 FAMA-63 说明（`:16`）之后加一行 FAMA-64 说明。
  - 单个用例超过 60 s 时按 D1134 拆分。
  - **步骤**（只用键盘）：
    1. 在公司页样例目录按“打开 FA-33”；页面已填好，地址里已没有 `sample`。
    2. 核对 550,000.00、50,000.00、500,000.00、525,000.00 与转回 25,000.00。
    3. Enter 打开 ✦：演示回答引用 50,000.00 与 25,000.00，并说“转回”。Esc 关闭，焦点回到 ✦。
    4. 把 FV1 改为 600,000（用例 a）：转回 50,000.00、不确认 35,000.00。
    5. 把 I0 改为 600,000.01（rb）：结果区只显示规则文案，✦ 为 `blocked`。
    6. 清空 C（n1 的一项）：结果区不显示旧结果，✦ 为 `blocked`。
  - **390 px 运行矩阵**（真实 Chrome，每格一次）：w1 中文 / 红、w2 英文 / 绿、w3 中文 / 绿。
  - 全程沿用走查的写入监视，不写库。
  - **金额比较**：按 D1228 调用共享 `money()`（`packages/infra/test/support/textbook-walkthrough.ts:25`），金额以字符串传入。本项不改该文件。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s71-held-for-sale.test.ts`）：
  - 样例、用例 a–f 得到完整回答，且只含对应取值的说法；
  - n1–n3 的请求 → 400，模型调用 0 次；rb、rc0、rc1、rall → 200 与 `invalid`（码按顺序），模型调用 0 次；
  - 隐私与 400 断言放在同一文件。
- **场景测试**：`infra/test/scenarios/textbook/fa33-held-for-sale.test.ts`，照 `fa32-fx-statement-translation.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `58b6e4a` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -I -i -e "持有待售" -e "heldForSale" -e "held-for-sale" -e "HeldForSale" -e "FA-33" -e "held for sale" <rev> -- packages scripts docs` | 没有已有实现；新标识符未被占用 | 0（另查 `-i -w fa33` 为 0；`-i fa33` 的 2 行见“现状缺口”） |
| P2 | `git grep -n -I -e "划分为持有" -e "出售费用" -e "公允价值减去处置费用" -e "costs to sell" -e "costsToSell" -e "CAS 42" <rev> -- packages docs/user` | 已有说法，确认措辞不冲突 | 0 |
| P3 | `git grep -n -e "toHaveLength(58)" -e "样例共 58" -e "58 行" -e "目录 58" <rev> -- packages docs/user scripts` | 样例数 58 → 59，逐条分类 | 4 行：`packages/infra/test/http/demo-textbook.test.ts:168`、`docs/user/teaching-samples.md:84`、`:86`、`docs/user/ui-guide.md:206` |
| P4 | `git grep -c -e "fx-statement-translation" -e "nonmonetary-exchange" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 FA 末项（FA-32）与导航位置（资产子组末项） | 16 个文件共 36 行；PR 逐文件回应 |
| P5 | `git grep -c -e "FA-32" <rev> -- packages/infra/test` | 教材契约顺序串与 FA 走查标题 | 7 个文件共 27 行；PR 逐文件回应 |

- 计数命令（在实际 base 上重跑）：
  - ✦ 范围：`git --no-pager grep -c "kind: z.literal(" 58b6e4a -- packages/core/src/contracts/ai-interpret.ts`，结果 83；
  - 导航：`git --no-pager grep -c "{ to: " 58b6e4a -- packages/web/src/app/navigation.ts`，结果 79；
  - 样例：`packages/infra/test/http/demo-textbook.test.ts:168` 为 `toHaveLength(58)`；契约上限 `packages/core/src/contracts/demo-textbook.ts:134` `.max(60)`，59 个仍在上限内。

  | 计数 | `58b6e4a` | 合并后 |
  | --- | --- | --- |
  | 样例 | 58（FA 32 个） | 59（FA 33 个） |
  | ✦ 范围 | 83 | 84 |
  | 导航 | 79 | 80 |
  | 迁移 | 039 | 039 |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateHeldForSale(" -e "heldForSaleClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `heldForSaleClaims(` 为 0 处。

## 冲突域

- **专属文件**：
  - 页面 `web/src/held-for-sale/`（照 `packages/web/src/fx-statement-translation/`）；
  - 契约 `core/src/contracts/held-for-sale*.ts`（含 `-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；
  - 应用层 `core/src/application/held-for-sale.ts` 与 `ai-interpret-scopes/held-for-sale.ts`；
  - 演示 `infra/src/demo-ai-held-for-sale.ts`；
  - 标签 `web/src/ai-interpret/interpret-labels-held-for-sale.ts`；
  - 样例 `core/src/textbook/fa33-held-for-sale.ts`、`fa33-held-for-sale-contrasts.ts` 与 `figures-fa33.ts`；
  - D990 用例文件、`textbook-walkthrough-fa33.ts`、HTTP 测试、场景测试与页面测试（含延迟加载往返测试）。
- **教材共享面**（样例 58 → 59；每处都在 FA-32 之后追加，FA-32 现为 FA 末项）：
  - `packages/core/src/textbook/catalogue.ts`：路由联合 `:107–108` 以 `| "/fx-statement-translation";` 结束，在其后加注释 `// FAMA-64 (D1256): FA-33 alone; appended after FA-32.` 与新路由；ID 顺序表末项 `"FA-32"`（`:190`）之后加 `"FA-33"`（表在 `:191` 结束）。
  - `packages/core/src/textbook/catalogue-fa.ts`：`:36`（fa32 导入）、`:60`（`fa32Figures`）、`:217–222`（条目，数组在 `:223` 结束）之后。
  - `packages/core/src/textbook/index.ts`：FA-32 导出块 `:425–437` 之后。
  - `packages/core/src/contracts/demo-textbook.ts`：`:114–115`（FA-32）之后，枚举在 `:116` 结束。
  - `packages/web/src/app/routes.ts`：`:83`（fx-statement-translation）之后、`:84`（costing-postings）之前。`packages/web/src/app/lazy-pages.ts` 在 `:164–166`（FxStatementTranslation）之后。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/held-for-sale" }`，加在“资产”子组末项 `/nonmonetary-exchange`（`:82`）之后、子组链接表结束（`:83`）之前。标签键由路径推出为 `shell.heldForSale`。
  - `packages/web/src/ui/labels.ts`：`shell.heldForSale` 加在中文 `:110`、英文 `:253`（`shell.nonmonetaryExchange`）之后，值为“持有待售资产” / “Assets held for sale”。
  - `packages/infra/test/http/demo-textbook.test.ts`：
    - 顺序串 `:69` 末尾加 “FA-33”；
    - 路由表 FA-32（`:154`）之后加一行（表在 `:155` 结束）；
    - `:168` 改为 59；
    - 来源表 FA-32（`:299`）之后加 `["FA-33", "/held-for-sale", "/held", "FAMA-64"]`（第三列是必须被拒绝的路由前缀，`:306`）。
  - 用户文档：
    - `docs/user/teaching-samples.md`：在 `:84` 后加“FAMA-64 起样例共 59 个”；`:86` 改为 59 行并补历史（“FAMA-63 时是 58 行”）；表格在 `:150`（FA-32）之后加 FA-33 行，入口写“侧栏‘财务会计专题’ → ‘资产’ → ‘持有待售资产’，排在非货币性资产交换之后”。
    - `docs/user/ui-guide.md`：在 `:206` 之后加一行。
    - `docs/user/ledger.md`：在外币报表折算节（`:295–303`）之后、`## 成本结转过账（GL-COST-01，v0.36.0）`（`:304`）之前加 `## 持有待售资产（FA-33，S71）`。
    - `docs/user/README.md:12`（总账行，现以“外币报表折算计算器（FA-32，v0.46.0 候选）、AI 助手”结尾）：在 FA-32 之后加“持有待售资产计算器（FA-33）”，版本标注按合并时的发布计划写。
- **共用文件**（只追加）：
  - 上节“登记”表中各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、FA 走查慢测、`docs/user/ai.md`；
  - contracts 子路径三处登记，各在末项之后：`packages/core/package.json:156–158`（`./textbook` 在 `:159`）、`scripts/check-boundaries-data.mjs:200–202`（`:203` 结束）与 `:342–344`（`:345` 结束）、`packages/core/test/package-exports.test.ts:159–161`（`:162` 结束）；新子路径为 `held-for-sale`、`held-for-sale-claims`、`held-for-sale-schema`；
  - 导航与路由基线：
    - `packages/web/test/App.test.tsx`：“资产”子组列表（`"shell.nav.assets"` 在 `:428`）中，在 `shell.nonmonetaryExchange`（`:438`）之后加一行（列表在 `:439` 结束）；
    - `packages/web/test/app-route-table-baseline.ts`：路由表在 FAMA-63 项（`:364–371`）之后、`// GL-COST-01`（`:372`）之前加一项；导航表在 nonmonetaryExchange 项（`:548–554`）之后、instruments 子组的 debtInvestment 项（`:555`）之前加一项。
- **与 ① UI-19**（并行，D1255）：
  - UI-19 改 20 个既有页面文件中的 hook 定义与调用点、新增 `src/ui/use-reset-on-company-change.ts` 与测试；不改 `navigation.ts`、教材共享面与 `ai-interpret/**`。本项**不碰**那 20 个页面与 UI-19 的新文件。
  - hook 的收敛按上文“换公司重置”：后合并者负责。
  - 唯一的共用文件是 `scripts/test-shard-weights.json`，按键分工：两项都只加自己新文件的键，在文件末尾另起（现末键在 `:985`，文件在 `:986` 结束），不改已有键；FA 走查键（`:287`，值 122000）只由本项按新的实测更新；后合并者 rebase。
- **与 D1228**：已合并。本项**不改** `textbook-walkthrough.ts`，只调用 `money()`。
- **不改**：
  - `web/src/ai-interpret/` 的共用代码（唯一的例外是追加本页登记）；
  - 已有页面，包括资产组减值、非货币性资产交换与外币报表折算；
  - `nonmonetary-exchange-*.ts`、`fx-statement-translation-*.ts`、`exact-decimal.ts` 与 `job-costing-field-rule.ts`（只导入）；`nav-aliases.ts`；
  - 仓储、SQL、迁移、`infra/http/errors.ts`、任何 CSS 的已有选择器。新增 CSS 按 D1231 以完整选择器统计，不得新增重复的完整选择器。

  越界时停下，报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与用例 a–g、r=、r+、z0、rb=、k、w1–w3、n3′ 逐分相等；CA1 ≤ BV、net ≥ 0、net = BV − CA1 恒成立（性质测试）；I0 不参与转回 | 纯函数单测 + 性质测试 |
| 2 | **字段规则**：n1–n3、n3′ 各一例；20 / 21 字符；`-0` 在允许 0 的字段合法、在 C 为 `out_of_range`；有字段错误时结果区不显示旧结果 | 契约单测 + 组件测试 |
| 3 | **整组规则**：rb、rc0、rc1 各一例，rall 三码按顺序；rb=、k 的等号合法；有字段错误时不判整组规则；页面只显示规则文案，✦ 以 `outOfScope` 阻断 | 契约单测 + 组件测试 |
| 4 | **论断**：在 `heldForSaleClaims` 一处判定；6 个取值各有显式见证，7 个可达分支都有固定见证（见“论断清单”），不依赖随机；(`none`, `reversal`) 不可达由性质测试断言；r= / r+ 钉住 `reversal` / `capped` 的边界 | 纯函数单测 |
| 5 | **服务端重算与隐私**：7 键严格对象；多键、少键或附带 `result` → 400，模型调用 0 次；字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次；页面接受的等价写法出站也被接受；20/21 字符与首尾空白三例；`result` 白名单恰好 11 键 | HTTP 测试 |
| 6 | **D990 与三端措辞**：已登记；7 个分支 × 中英 × 教学开关都 ≤ 1200；对实际起点集合断言覆盖 7 个分支；PR 分列结构上界与合法实测最大长度。每个取值的反例下，三端（完整教学回答中英、Copilot 外发指令、页面文案）只出现该取值的说法，不出现“不说”列与不允许的论断 | 长度测试 + 演示测试 + 适配器测试 + 组件测试 + PR 正文 |
| 7 | **Claim 渲染清单与中英对照**（D1253 ②）：渲染清单每行一条组件断言；教学段三句中英按表输出，演示测试逐句断言；PR 正文附两表的逐行勾选 | 组件测试 + 演示测试 + PR 正文 |
| 8 | **组件测试**：异步事件表 a–i 每行一个（第 i 行点击与 Esc 各一个）；a′ 两种情形；整组规则让回答过时一例；“让回答过时的入口”逐项一个断言；Tab 顺序一次；延迟加载往返测试（按 ✦ 后不收起、扣住模块，A→B→A 后 ✦ 仍阻断，点击与 Enter 都不发请求） | 组件测试 |
| 9 | **宽度与布局**：w1、w2、w3 在 390 px 与 1180 px 下按 14 字符排版，不溢出；390 px 下项目列每格 ≥ 8rem、单词与记号各 1 个矩形、M 单元格 1 个矩形（阈值见“D1253 自查”） | 组件测试 + 慢测 |
| 10 | **bundle**：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；`src/app/nav-search.tsx` ±0（不加别名）；其余 ±0。用 OPS-03 的 `budgets` 输入取证（见“性能”中的预算串）；base 为 PR 的实际 base；PR 附最终 head 的 Linux bundle 原始数据与 `RESULT` 行（规则 8）。超出或有未列项变化时停下，按规则 17 报 TL，不得为了通过而在预算串里加项 | bundle-measure + PR 正文 |
| 11 | **端到端场景**：GUI 走查按上节（金额经共享 `money()` 精确比较）；HTTP 端到端按上节；全仓样例数 59（FA 33 个）、✦ 范围 84、导航 80、迁移 039；PR 附 P1–P5 逐行回应与 P3 分类 | 慢测 + HTTP 测试 + 教材契约测试 |
| 12 | **D1253 自查**：往返与窄屏两项按“D1253 自查”在真实 Chrome 做完，结果附在 PR 正文；请求评审前最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | PR 正文 + run 链接 |
| 13 | **PR 正文与耗时**：第一行任务书行（规则 22）；调用点清单；本文用例的复算命令原样重跑（规则 34）；新增测试文件设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s（规则 37）；合并前按 D1230 更新正文 | PR 正文 |
| 14 | **独立 QA**：在 Demo 窗口外、真实 Windows Chrome 上：(1) 走查样例与用例 a、b、c、d、e，读中英回答，确认通顺、同义，确认“划分前的减值不转回”“转回以划分后确认的减值为限”“持有待售期间不计提折旧”说法正确；(2) ✦ 入口可见，Tab 顺序按上节；(3) 抽查 D1253 两项自查：往返做冷路径（新页面文档、扣住模块、按 ✦ 后不收起，各步前置同 UI-19 第一步）；390 px 与红 / 绿主题下用 w1–w3，按“D1253 自查”的阈值量测；(4) 教学开关开、关各读一次回答；(5) 另验 n1 与 rb：结果区不显示旧结果，✦ 不发送解读请求 | QA 回执 |
| 15 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，同步重算，只有加减与比较；解读请求在服务端 < 50 ms（不含 AI）。
- **预算组成**（规则 9）：首屏：导航一项 + 路由登记 + 标签键，约 100 B，余量约 30 B（FAMA-63 实测首屏 +96 B，见 #1069）；新路由约 10 KB，余量约 10 KB（FAMA-63 实测新路由总增量 +17,535 B）；公司页目录一行约 64 B（FAMA-63 实测 +13 B）；面板约 400 B（FAMA-63 实测 +427 B）。
- **预算串**（OPS-03 `budgets` 输入，语法见 `scripts/measure/README.md`；未列出的项一律须 ±0）：

  ```text
  --first-screen +130 --route src/held-for-sale/HeldForSale.tsx=+20480 --chunk src/held-for-sale/HeldForSale.tsx=+20480 --chunk assets/<页面 CSS>.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  - `<页面 CSS>` 是构建产出的 CSS 键（照 FA-32 预期为 `HeldForSale`）。开发者先不带预算跑一次，从报告读出新键的准确写法，再带预算跑；两次的 run 链接都贴进 PR。
  - 命令：`gh workflow run bundle-measure.yml --ref main -f base=<合并基> -f head=refs/pull/<PR 号>/head -f budgets="<上面的预算串>"`。
- **可读性**：按 [roadmap §5](../roadmap.md) ①–⑥ 与 D940。
  - 具名函数各 ≤ 80 行，嵌套 ≤ 3 层；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数。
  - 计算与论断分文件：`-fields.ts` 只判字段；`-calc.ts` 只算数并收集整组规则码；`-claims.ts` 只判两个论断；页面结果组件只读 `result`，不在 JSX 里算钱。
  - **热点**：`packages/web/test/App.test.tsx`（基线 874 行，> 800）净增 ≤ 5 行，只追加导航基线。`packages/core/src/textbook/index.ts`（437 行，> 400）只追加，PR 写明，不在本项拆分。`demo-answer-search-scopes.ts` 411 行、`ai-interpret.ts` 369 行、`ai-interpret-request.ts` 335 行、`app-route-table-baseline.ts` 799 行（测试基线）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分）独立复算。脚本与输出已入库，只用标准库：

- 脚本：[`FAMA-64-evidence/recompute-fama64.py`](FAMA-64-evidence/recompute-fama64.py)；
- 输出：[`FAMA-64-evidence/recompute-fama64.out.txt`](FAMA-64-evidence/recompute-fama64.out.txt)（Python 3.14.4 生成，65 行，LF 行尾，只含 ASCII）；
- 复跑命令（仓库根目录）：`python design/tasks/FAMA-64-evidence/recompute-fama64.py > out.txt`，再与入库输出逐行比较（如 `git diff --no-index design/tasks/FAMA-64-evidence/recompute-fama64.out.txt out.txt`；Windows 上重定向会写 CRLF，加 `--ignore-cr-at-eol`），应无差异；随机段用固定种子 `random.Random(64)`。
- 开发者在 PR 正文贴同一命令的输出与比较结果（验收 13）。随机段只证明分支可达与不可达，不作测试依据；测试只用上文固定用例。

要点（输出文件中的原行，略去部分行）：

```text
sample: in C 1000000.00 AD 400000.00 I0 50000.00 FV0 520000.00 CS0 20000.00 FV1 540000.00 CS1 15000.00
    BV 550,000.00 NRV0 500,000.00 L0 50,000.00 CA0 500,000.00 NRV1 525,000.00 D1 25,000.00 L1 0.00 R 25,000.00 U 0.00 CA1 525,000.00 net 25,000.00 {'classification': 'impaired', 'remeasurement': 'reversal'}
a capped FV1 600,000: in C 1000000.00 AD 400000.00 I0 50000.00 FV0 520000.00 CS0 20000.00 FV1 600000.00 CS1 15000.00
    BV 550,000.00 NRV0 500,000.00 L0 50,000.00 CA0 500,000.00 NRV1 585,000.00 D1 85,000.00 L1 0.00 R 50,000.00 U 35,000.00 CA1 550,000.00 net 0.00 {'classification': 'impaired', 'remeasurement': 'capped'}
r+ NRV1 550,000.01: in C 1000000.00 AD 400000.00 I0 50000.00 FV0 520000.00 CS0 20000.00 FV1 565000.01 CS1 15000.00
    BV 550,000.00 NRV0 500,000.00 L0 50,000.00 CA0 500,000.00 NRV1 550,000.01 D1 50,000.01 L1 0.00 R 50,000.00 U 0.01 CA1 550,000.00 net 0.00 {'classification': 'impaired', 'remeasurement': 'capped'}
rall three rules: in C 1000000.00 AD 400000.00 I0 600000.01 FV0 520000.00 CS0 520000.01 FV1 540000.00 CS1 540000.01
    invalid book_value_negative classification_net_negative closing_net_negative
cap M 999,999,999.99 -> 14 chars; every shown amount lies in [0, M]
reached: w1 L0 = M True ; w1 R = M True ; w2 L1 = M True ; w3 U = M True
random seed 64 ('none', 'none') 189
unreachable ('none', 'reversal') seen: False
```

- 开发者的单测须独立实现，不复制脚本。

## 不在范围

- 处置组（含负债、商誉分摊与按比例分摊减值）；终止经营及其列报。
- 出售、出售利得或损失；不再划分为持有待售的计量；持有待售期间超过一年的情形。
- 划分前的折旧计算；划分后第二个及以后的资产负债表日。
- 分录预览（后续可另立项）；递延所得税。
- 读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1256 | FAMA-64 设计：新增 FA-33 持有待售资产计算器 `/held-for-sale`（导航“财务会计专题”组“资产”子组、非货币性资产交换之后；目录 FA 段紧接 FA-32；样例数 58 → 59；✦ 范围 83 → 84；导航 79 → 80；迁移 039 不变）。<br>① 口径：一项单项非流动资产，按 CAS 42 划分时以账面价值与公允价值减去出售费用后的净额孰低计量；持有待售期间不计提折旧；第一个资产负债表日净额下降继续减记、上升在划分后确认的减值内转回，划分前的减值不转回；不含处置组、终止经营、出售与终止划分；<br>② 输入：7 个两位小数金额字段（C 0.01–999,999,999.99，其余 0–999,999,999.99），字段规则照 FA-31；3 条整组规则（AD + I0 > C、CS0 > FV0、CS1 > FV1，等号合法）照 FAMA-62 返回 200 与 `invalid`、不调用 AI；7 键严格对象，服务端重算，白名单出站 11 键；<br>③ 计算：整数分加减与比较，CA1 ≤ BV、net = BV − CA1 恒成立；<br>④ 论断：`classification`（impaired / none）与 `remeasurement`（impairment / reversal / capped / none），在 contracts 子路径 `held-for-sale-claims.ts` 唯一判定；7 个可达分支各有固定见证，(none, reversal) 不可达；不说处置组、终止经营、出售损益、终止划分、持有期间折旧、转回划分前减值、递延所得税，也不说“转回不超过原值”；<br>⑤ 宽度：所有显示金额在 [0, 999,999,999.99] 内，14 字符，上界可达；<br>⑥ 换公司重置与并行：页面内带重置的 `useResetOnCompanyChange`（照 FA-32），不用旧 `usePerCompany`，与 UI-19 后合并者收敛到共享 hook；加延迟加载往返测试；D1253 两项真实 Chrome 自查都适用；预算首屏 ≤ +130 B、新路由 ≤ 20,480 B、公司页 ≤ +128 B、面板 ≤ +450 B、nav-search ±0，其余 ±0；与 UI-19（D1255）只共用 `scripts/test-shard-weights.json` 且按键分工；需要独立 QA | 设计（PO 提议，TL 已裁定，照提议通过） | 本文；CAS 42《持有待售的非流动资产、处置组和终止经营》；《中级会计实务》持有待售章；D990；D1228；D1240；D1251；D1253；D1254 |
