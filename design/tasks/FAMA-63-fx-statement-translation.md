# FAMA-63 外币报表折算（FA-32）

- S70 增补二的第 ⑧ 项（[S70 增补二](S70.md#增补二d1250)，D1250 ②）。设计决定 D1251（PO 提议，TL 授权决定号）。与 ⑨ [UI-18 第 3 步](UI-18-step3-liabilities.md)（D1252）并行。
- 基线：main `0f890d2`（OPS-03 #1063、FAMA-62 #1064 已合并）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。开工与 rebase 时重核；不符时停下报 PO。
- **开工条件**：现在就可以开工。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 追加的 DoD 项 ②③④、D1228（走查金额按十进制精确比较）与 D1230（合并前更新 PR 正文）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-63-fx-statement-translation.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮用统一措辞：“载入教学样例 FA-32” / “Load teaching sample FA-32”。
- **结构照 FAMA-62**：见 [FAMA-62 任务书](FAMA-62-nonmonetary-exchange.md)，下文只写本项与它的不同之处。下面这些做法本文没写，一律照 FAMA-62 的对应小节（它们又照 [FAMA-59](FAMA-59-debt-restructuring.md)）：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞的验收方式、复算脚本的入库方式。论断与宽度的写法照 [FAMA-61](FAMA-61-optimal-cash.md)：取值须随输入变化，宽度用保守上界。
- **与 FAMA-62 的主要不同**：
  - 没有整组规则，也没有跨字段错误，所以没有“HTTP 200 invalid”路径；✦ 只在字段有错时为 `blocked`。
  - 没有分录预览（折算差额是报表项目，不是一笔凭证）。
  - 有乘法和舍入：每行“外币金额 × 汇率”各舍入一次到分，折算差额是倒挤数。乘积超过 2⁵³，**必须用 BigInt**（见“宽度”）。
  - 汇率字段是四位小数，没有现成的解析函数，在本项的字段文件里新写。

## 来由

外币财务报表折算（CAS 19《外币折算》第十二条，境外经营财务报表的折算）是中级《中级会计实务》外币折算章与 CPA《会计》的固定考点，常和合并报表一起出题。

**学员的难点**：
- **各项目用不同的汇率**：
  - 资产、负债按资产负债表日的即期汇率（期末汇率）；
  - 所有者权益项目除“未分配利润”外，按发生时的即期汇率（历史汇率）；
  - 利润表的收入、费用按交易发生日的即期汇率，也可以按与之近似的汇率（本页用平均汇率）。
- **未分配利润不按某一个汇率折算**：期末未分配利润 = 期初未分配利润（上年折算后的人民币金额）+ 本年净利润按平均汇率折算的金额（本页没有利润分配）。
- **折算差额是倒挤数**：资产负债表按上述规则折算后不平衡，差额就是外币报表折算差额，在所有者权益的“其他综合收益”项目下列示，不计入当期损益。
- **与期末汇兑损益不同**：企业自身外币货币性项目的期末调整计入当期损益（财务费用）；境外子公司报表折算的差额计入其他综合收益。两者容易混淆。

**现状缺口**：
- 检索表 P1 在 `0f890d2` 上为 **0 行**：`报表折算`、`statementTranslation`、`statement-translation`、`FA-32`、`fxStatement`、`fx-statement` 都没有出现在 `packages`、`scripts`、`docs` 中。
  - 另用 `-i translat` 查，命中都与本项无关：网页 i18n 的 `Translate` 类型名（如 `packages/web/src/journals/journal-detail.tsx:9`）、`packages/infra/README.md:236` 的 “No currency translation or full closing is claimed.”、汇率重估的说明 `packages/infra/src/demo-ai-tax-fx.ts:86` 与 `packages/web/src/ui/fx-revaluation-labels.ts:9`（都是外币货币性项目按期末汇率重新折算，即期末调汇），以及 `docs/demo/**` 的日志。
  - 用 `fa32` 不加边界地查，命中 2 行，都是摘要里碰巧出现的字母组合（`docs/demo/v0.22.0/logs/capture-attempt1.out.log:62`、`docs/demo/v0.39.0/logs/gate2-rehearsal6-account-receipt.txt:4`），不是占用。
- **已有的外币功能是另一回事**：
  - 汇率页 `/fx-rates`（`packages/web/src/app/routes.ts:15`，导航在“设置”组 `packages/web/src/app/navigation.ts:176`）；
  - 汇率重估页 `/fx-revaluations`（`routes.ts:30`，导航在“期末处理”组 `navigation.ts:50`，菜单别名“汇兑损益”“外币重估”“FX gain”在 `packages/web/src/app/nav-aliases.ts:17`）：对本公司的外币应收应付与现金按期末汇率重估并过账汇兑损益；
  - 用户文档写明“本位币以外的‘报告币种’（FX-09）不在本版”（`docs/user/foreign-currency.md:62`）。
  本项不读账、不改这些页面，也不实现 FX-09；它只是一个教学计算器，折算一家境外子公司的报表摘要。
- “财务会计专题”组的“金融工具与长期投资”子组（`shell.nav.instruments`，`navigation.ts:86–95`；中文名在 `packages/web/src/ui/labels.ts:42`）现有 7 页，末项是合并抵销 `/consolidation-elimination`（`navigation.ts:94`）。外币报表折算是编制合并报表前的一步，所以接在合并抵销之后。

**先例**：
- FA-31 非货币性资产交换（`/nonmonetary-exchange`，FAMA-62，D1240）是本项的结构模板：两位小数金额字段（`packages/core/src/contracts/nonmonetary-exchange-fields.ts:40–71`）、contracts 层的单一论断（`packages/core/src/contracts/nonmonetary-exchange-claims.ts:1–33`，计算函数在 `packages/core/src/contracts/nonmonetary-exchange-calc.ts:135` 调用一次）、页面把 ✦ 设为 `blocked`（`packages/web/src/nonmonetary-exchange/NonmonetaryExchange.tsx:60` 的 `blockedReason`，`:126` 传入）。
- 舍入用现有的 `roundedUnits`（四舍五入，远离零；`packages/core/src/contracts/exact-decimal.ts:4–11`）与 `fixed`（`:13–20`），只导入，不改。
- 四位小数的输入先例是资本预算的比率格式（`packages/core/src/contracts/capital-budgeting.ts:26`），但它不解析为整数；contracts 中没有现成的四位小数解析函数（`git grep -n "padEnd(4" 0f890d2 -- packages/core/src` 为 0 行）。

## 设计

### 口径（页面固定说明）

- 一家**全资**（100%）境外子公司，记账本位币是一种外币，折算为母公司的记账本位币人民币。只折算本年末一期，不做比较期。
- 折算方法按 CAS 19 第十二条：
  - 资产总计、负债合计按**期末汇率**；
  - 实收资本按其**历史汇率**（只有一个实收资本，一个历史汇率）；
  - 净利润按**平均汇率**（与交易发生日即期汇率近似的汇率）；
  - 未分配利润 = 期初未分配利润（人民币，题面给出）+ 折算后的净利润；
  - 资产负债表不平衡的差额是外币报表折算差额，在其他综合收益（外币报表折算差额）项目下列示。
- 本年没有利润分配：不提盈余公积，不分股利。没有其他所有者权益项目（资本公积、其他综合收益的外币余额等）。
- **外币未分配利润不输入**：页面按 A − L − K 推出，只作对照显示。它与“期初外币未分配利润 + 净利润”是否一致，本页不检查；固定说明写明：“本页不检查外币报表的未分配利润与本年净利润是否衔接。”
- 与汇率重估页的区别写进固定说明：“本页折算境外子公司的报表，差额列入其他综合收益；本公司外币货币性项目的期末调整见‘汇率重估’页。”
- 只计算，不读账，不生成凭证，没有分录预览。

### 输入

外币金额与人民币金额都以元输入，最多两位小数，内部按分（BigInt）计算。汇率最多四位小数，内部按万分之一（BigInt）计算。

- 金额的上限、格式与判错顺序照 FA-31：`MAX_AMOUNT = 99_999_999_999n`（`nonmonetary-exchange-fields.ts:40`）；金额格式 `/^-?\d+(?:\.\d{1,2})?$/u`（`:49`，可带负号，`:48` 的注释说明了理由）；判错顺序 `required` → 超过 20 字符或格式不符为 `invalid` → `out_of_range`（`:61–71`）；分的换算用 `hundredths`（`packages/core/src/contracts/job-costing-field-rule.ts:6–11`，保留符号），只导入。
- 汇率格式 `/^-?\d+(?:\.\d{1,4})?$/u`：可带负号，所以 `-7.1` 判为 `out_of_range`，与金额一致；新写 `tenThousandths(text)`，照 `hundredths` 补足四位小数。不复用 `capital-budgeting.ts:26`，因为该格式不接受负号，也限制了整数位。

| 字段 | 键 | 币种 | 范围 / 取值 | 错误码 |
| --- | --- | --- | --- | --- |
| 资产总计 A | `totalAssets` | 外币 | 0.01–999,999,999.99 | `required`、`invalid`、`out_of_range` |
| 负债合计 L | `totalLiabilities` | 外币 | 0.01–999,999,999.99 | 同上 |
| 实收资本 K | `paidInCapital` | 外币 | 0.01–999,999,999.99 | 同上 |
| 本年净利润 NP | `netProfit` | 外币 | −999,999,999.99–999,999,999.99，含 0；负数为净亏损 | 同上 |
| 期初未分配利润 RE0 | `openingRetainedEarnings` | 人民币 | −999,999,999.99–999,999,999.99，含 0 | 同上 |
| 期初外币报表折算差额 OCI0 | `openingTranslationDifference` | 人民币 | −999,999,999.99–999,999,999.99，含 0 | 同上 |
| 期末汇率 rC | `closingRate` | 人民币 / 1 外币 | 0.0001–99.9999 | 同上 |
| 实收资本的历史汇率 rK | `capitalRate` | 同上 | 0.0001–99.9999 | 同上 |
| 平均汇率 rAvg | `averageRate` | 同上 | 0.0001–99.9999 | 同上 |

- **期初两项都要输入**：期初未分配利润与期初折算差额是上年折算报表的人民币余额，不由本年数据推出。输入期初折算差额后，期末余额 = 期初 + 本年差额，这样页面可同时显示资产负债表上的期末余额与本年发生额。首年折算时两项都填 0。
- **`-0` 合法**：有符号字段的 `-0`、`-0.00` 为 0；正数字段与汇率的 `-0` 为 `out_of_range`。
- **汇率上限 99.9999**：
  - 常见外币对人民币的汇率都远低于 100（美元约 7），上限 99.9999 足够教学；
  - 上限取 999.9999 时，最宽的差额由 19 字符变为 21 字符（`-3,001,999,699,969.98`，见“复算”），表格更难排；
  - 两种上限下结果都小于 2⁵³，但乘积都超过 2⁵³，所以上限不改变“必须用 BigInt”的结论。
- **没有跨字段错误，没有整组规则**：每个字段只看自己的值。A ≤ L（净资产为负）、A − L − K 与 NP 不衔接都是合法输入，照常计算（用例 d）。✦ 只在字段有错时为 `blocked`。

### 计算（整数，BigInt；D11）

记 x 为分，r 为万分之一，`t(x, r) = roundedUnits(x × r, 10000)`（分，四舍五入，远离零）：

| 量 | 公式 |
| --- | --- |
| 资产 A′ | t(A, rC) |
| 负债 L′ | t(L, rC) |
| 实收资本 K′ | t(K, rK) |
| 净利润 NP′ | t(NP, rAvg) |
| 期末未分配利润 RE′ | RE0 + NP′ |
| 期末其他综合收益（外币报表折算差额）OCI′ | A′ − L′ − K′ − RE′ |
| 本年外币报表折算差额 Δ | OCI′ − OCI0 |
| 所有者权益合计 | K′ + RE′ + OCI′ = A′ − L′ |

- **只有四次舍入**，各在一行上；其余都是分的加减。OCI′ 是倒挤数，所以折算后的资产负债表**恒等于到分**：A′ = L′ + K′ + RE′ + OCI′（性质测试）。
- **教材公式与舍入**：教材写作“折算差额 = 净资产 × 期末汇率 −（实收资本 × 历史汇率 + 期末未分配利润 + 期初折算差额）”。本页先把 A、L 各自舍入，再相减，所以 Δ 与不舍入的公式最多差**不到 2 分**：四行各有不超过半分的误差；只有余数恰为半分时误差才等于半分，而此时 A′ 与 L′ 都向上舍入（两者为正），对 Δ 的影响相互抵消，所以总差严格小于 2 分。复算的 20,000 组随机输入中最大差 1.8090 分。
- **由此不说的话**：“三个汇率相同、期初为零时差额为 0”在舍入后**不成立**。用例 q1（A 0.03、L 0.01、K 0.01、NP 0.01，三个汇率都是 0.5000，期初为 0）不舍入时差额为 0，页面差额为 −0.01。所以教学文字只说“差额是倒挤数”，不说汇率相同就没有差额。论断只读舍入后的 Δ。
- **外币对照列**（只显示）：外币未分配利润 = A − L − K，外币所有者权益合计 = A − L。

### 样例 FA-32（PO 自编）

甲公司（记账本位币人民币）拥有境外子公司乙公司 100% 的股权，乙公司记账本位币为美元。20×4 年 12 月 31 日乙公司资产总计 2,000,000 美元、负债合计 800,000 美元、实收资本 1,000,000 美元；本年净利润 150,000 美元，没有利润分配。实收资本投入时的汇率为 6.80，本年平均汇率为 7.05，年末汇率为 7.10。上年折算后的报表中，未分配利润为 345,000 元，外币报表折算差额为 152,500 元（贷方）。

| 字段 | 值 |
| --- | --- |
| A / L / K | 2,000,000.00 / 800,000.00 / 1,000,000.00 |
| NP | 150,000.00 |
| RE0 / OCI0 | 345,000.00 / 152,500.00 |
| rC / rK / rAvg | 7.1000 / 6.8000 / 7.0500 |

| 项 | 结果 |
| --- | --- |
| 资产 A′ | 2,000,000 × 7.10 = **14,200,000.00** |
| 负债 L′ | 800,000 × 7.10 = **5,680,000.00** |
| 实收资本 K′ | 1,000,000 × 6.80 = **6,800,000.00** |
| 净利润 NP′ | 150,000 × 7.05 = **1,057,500.00** |
| 期末未分配利润 RE′ | 345,000 + 1,057,500 = **1,402,500.00** |
| 期末其他综合收益 OCI′ | 14,200,000 − 5,680,000 − 6,800,000 − 1,402,500 = **317,500.00** |
| 本年折算差额 Δ | 317,500 − 152,500 = **165,000.00**（贷记其他综合收益） |
| 所有者权益合计 | 8,520,000.00 = 14,200,000 − 5,680,000 |
| 外币对照 | 未分配利润 200,000.00；所有者权益合计 1,200,000.00 |
| 论断 | `differenceSign: gain` |

- **PO 的出题依据**（只用于本样例，不进页面和回答）：期初外币净资产 1,050,000 美元（实收资本 1,000,000 + 期初未分配利润 50,000）按上年末汇率 6.95 折算为 7,297,500 元，减实收资本 6,800,000 元得 497,500 元，其中未分配利润 345,000 元、折算差额 152,500 元。本年差额 = 1,050,000 × (7.10 − 6.95) + 150,000 × (7.10 − 7.05) = 157,500 + 7,500 = 165,000.00，与页面结果相等。这一分解只在期初数衔接时成立，页面不用它。

### 对照用例

未写的字段同样例。金额单位：外币或元。

| 用例 | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | rC 6.9000 | A′ 13,800,000.00；L′ 5,520,000.00；OCI′ 77,500.00；Δ **−75,000.00**；期末余额仍为正 | `loss` |
| b | rC 6.9625 | A′ 13,925,000.00；L′ 5,570,000.00；OCI′ 152,500.00；Δ **0.00** | `none` |
| c | NP −150,000，A 1,700,000（净亏损） | A′ 12,070,000.00；NP′ −1,057,500.00；RE′ −712,500.00；OCI′ 302,500.00；Δ 150,000.00 | `gain` |
| c2 | 同 c，rC 6.9000 | A′ 11,730,000.00；L′ 5,520,000.00；OCI′ 122,500.00；Δ −30,000.00 | `loss` |
| d | A 700,000（净资产为负） | A′ 4,970,000.00；所有者权益合计 −710,000.00；OCI′ −8,912,500.00；Δ −9,065,000.00 | `loss` |
| e | 三个汇率都是 7.1000 | K′ 7,100,000.00；NP′ 1,065,000.00；RE′ 1,410,000.00；OCI′ 10,000.00；Δ −142,500.00（期初两项是按历史汇率折算的） | `loss` |
| e0 | 同 e，RE0 355,000，OCI0 0 | RE′ 1,420,000.00；OCI′ 0.00；Δ 0.00 | `none` |
| f | rC 7.0000（期末汇率**低于**平均汇率） | A′ 14,000,000.00；L′ 5,600,000.00；OCI′ 197,500.00；Δ 45,000.00 | `gain` |
| g | rK 7.2000（期末汇率**高于**平均汇率） | K′ 7,200,000.00；OCI′ −82,500.00；Δ −235,000.00 | `loss` |
| z+ | NP 0，A 1,850,000 | A′ 13,135,000.00；RE′ 345,000.00；OCI′ 310,000.00；Δ 157,500.00 | `gain` |
| z− | 同 z+，rC 6.9000 | A′ 12,765,000.00；L′ 5,520,000.00；OCI′ 100,000.00；Δ −52,500.00 | `loss` |
| z0 | 同 z+，rC 6.9500 | A′ 12,857,500.00；L′ 5,560,000.00；OCI′ 152,500.00；Δ 0.00 | `none` |
| q1 | A 0.03，L、K、NP 0.01，三个汇率 0.5000，RE0 = OCI0 = 0 | A′ 0.02；L′、K′、NP′ 0.01；OCI′ −0.01；Δ **−0.01**（不舍入时为 0） | `loss` |
| q2 | A、L、K 0.01，NP −0.01，三个汇率 0.5000，RE0 = OCI0 = 0 | A′、L′、K′ 0.01；NP′ −0.01；RE′ −0.01；OCI′ 0.00；Δ 0.00 | `none` |
| w1 | A 最大，L、K 0.01，NP、RE0、OCI0 都是 −999,999,999.99，rC、rAvg 99.9999，rK 0.0001 | A′ 99,999,899,999.00；L′ 1.00；K′ 0.00；NP′ −99,999,899,999.00；RE′ −100,999,899,998.99；OCI′ 200,999,799,996.99；Δ **201,999,799,996.98** | `gain`（最宽收益） |
| w2 | A 0.01，L、K、NP、RE0、OCI0 都是 999,999,999.99，三个汇率 99.9999 | A′ 1.00；L′、K′、NP′ 99,999,899,999.00；RE′ 100,999,899,998.99；所有者权益合计 −99,999,899,998.00；OCI′ −300,999,699,995.99；Δ **−301,999,699,995.98** | `loss`（最宽损失） |
| w3 | A、L、K、NP 最大，RE0 = OCI0 = 0，三个汇率 0.0001 | A′、L′、K′、NP′ 都是 100,000.00；OCI′ −200,000.00；Δ −200,000.00；另：0.01 与 49.99 按 0.0001 折算为 0.00，50.00 折算为 0.01 | `loss` |
| w4 | A、L、K、NP、RE0 最大，OCI0 0，rC、rK 0.0001，rAvg 99.9999 | NP′ 99,999,899,999.00；RE′ **100,999,899,998.99**；OCI′ −100,999,999,998.99 | `loss`（最宽正 RE′） |
| n1 | 字段错误：A 留空；rC = `7.10001`；NP = `-1000000000.00` | A `required`；rC `invalid`；NP `out_of_range` | — |
| n2 | 字段错误：rK = `0`；rAvg = `100`；RE0 = `abc`；L = `0` | rK、rAvg、L `out_of_range`；RE0 `invalid` | — |
| n3 | 字段错误：K = `000000000001000000.00`（21 字符）；rC = `-7.1` | K `invalid`；rC `out_of_range`；20 字符的 `00000000001000000.00` 合法 | — |

- 每个合法用例都断言 A′ = L′ + K′ + RE′ + OCI′。
- **f 与 g 的作用**：f 中期末汇率低于平均汇率，差额仍为收益；g 中期末汇率高于平均汇率，差额仍为损失。所以“期末汇率高于平均汇率就产生收益”不成立，见“论断清单”。
- 有字段错误时结果区不显示旧结果。

### 宽度（规则 35 的事实输入；保守上界，不只是顶点见证）

记 M = 99,999,999,999 分（输入上限），T = t(M, 999,999) = 9,999,989,999,900 分（99,999,899,999.00，一行折算后的最大值）。每列的上界都由字段范围推出；w1–w4 只作见证。开发者须按渲染器重算。

| 显示列 | 结构上界 | 字符 | 见证 |
| --- | --- | --- | --- |
| 输入回显 A、L、K | ≤ 999,999,999.99 | 14 | 输入上限 |
| 输入回显 NP、RE0、OCI0（带符号） | \|·\| ≤ 999,999,999.99 | 15 | 输入上限 |
| 汇率 | ≤ 99.9999 | 7 | 输入上限 |
| A′、L′、K′ | 0 ≤ · ≤ T | 17 | w1（A′）、w2（L′、K′） |
| NP′（带符号） | \|·\| ≤ T | 18 | w1、w2 |
| RE′（带符号） | \|·\| ≤ M + T = 100,999,899,998.99 | 19 | w1（负）、w4（正）都取到上界 |
| 所有者权益合计（带符号） | \|A′ − L′\| ≤ T | 18 | w1、w2 |
| OCI′（带符号） | \|·\| ≤ 3T + M = 300,999,699,996.99 | 19 | w2 为 −(3T + M) + 1.00 |
| 本年差额 Δ（带符号） | \|·\| ≤ 3T + 2M = 301,999,699,996.98 | 19 | w2 为 −(3T + 2M) + 1.00 |
| 外币对照：未分配利润 A − L − K（带符号） | −1,999,999,999.97 ≤ · ≤ 999,999,999.97 | 17 | 输入上限 |
| 外币对照：所有者权益合计 A − L（带符号） | \|·\| ≤ 999,999,999.98 | 15 | 输入上限 |

- **为什么是保守上界**：OCI′ = (A′ − L′) − K′ − NP′ − RE0 的上界把 \|A′ − L′\| ≤ T、K′ ≤ T、\|NP′\| ≤ T、\|RE0\| ≤ M 各取最坏值相加，Δ 再加 \|OCI0\| ≤ M；各项能否同时取到不作证明，只用作上界。见证 w1 的 OCI′ 为 2T + M − 1.00，w2 的 OCI′ 为 −(3T + M) + 1.00、Δ 为 −(3T + 2M) + 1.00，与上界同为 19 字符，所以 19 字符不能再收紧。
- **量级与 BigInt**：
  - 除法前最大的乘积是 M × 999,999 = 99,999,899,999,000,001（约 1.0 × 10¹⁷），大于 2⁵³ = 9,007,199,254,740,992（约 9.0 × 10¹⁵）；`roundedUnits` 内部的 2 × 乘积 + 10000 = 199,999,799,998,010,002，也大于 2⁵³。所以乘法与舍入**必须用 BigInt**，不能用 Number。
  - 所有结果都小于 2⁵³：最大的 \|Δ\| ≤ 3T + 2M = 30,199,969,999,698 分（约 3.0 × 10¹³）。但结果仍以 BigInt 计算、以 `fixed(cents, 2)` 格式化，出站 JSON 用字符串，不转成 Number。
  - 汇率按万分之一存，最大 999,999，远小于 2⁵³。
- 走查金额照 D1228 以字符串传入。

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 由精确事实判定 | 见证（正例 / 其余取值） |
| --- | --- | --- | --- |
| 本年折算差额方向 `differenceSign` | `gain` / `loss` / `none` | 舍入后 Δ（分）的符号：> 0 为 `gain`，< 0 为 `loss`，= 0 为 `none` | 样例 / a / b |

- **只有一个论断**。它在合法输入上取 3 个值，所以是论断（照 FAMA-61 的标准）。“资产负债表平衡”对一切结果都成立，取值不变，**不是论断**，只作事实句。
- **不设 `rateTrend`**（期末汇率与平均汇率的高低）：它只是两个输入的比较，用户自己就能看到；它也不决定差额的方向（f、g 是反例），放进回答反而会诱导“期末汇率高就是收益”的错误推理。
- **不设期末余额方向**：OCI′ 的正负只作带符号的事实金额（a 中本年为损失而期末余额仍为正，g 中期末余额为负），不另立论断。
- **D990 分支**：回答对净利润的措辞分三种（“净利润”“净亏损”“本年净利润为 0”，按输入 NP 的符号），与论断的 3 个值相乘共 **9 个分支，全部可达**。每个分支都有不依赖随机的见证：

  | | NP > 0 | NP < 0 | NP = 0 |
  | --- | --- | --- | --- |
  | `gain` | 样例 | c | z+ |
  | `loss` | a | c2 | z− |
  | `none` | b | q2 | z0 |

  q2 中 NP′ 为 −0.01，措辞按 NP 的符号取“净亏损”。
- **三端措辞**（中文；英文同义，演示与出站同取）：

  | 取值 | 说 | 不说 |
  | --- | --- | --- |
  | `gain` | “本年外币报表折算差额 {amount}，贷记其他综合收益” | “计入财务费用”“汇兑收益”“计入当期损益” |
  | `loss` | 同上，“借记” | “计入财务费用”“汇兑损失”“计入当期损益” |
  | `none` | “本年外币报表折算差额为 0” | 任何差额金额、“汇率不变所以没有差额” |

- **不允许的论断**（样例与用例 a、b、c、d、q1 的完整回答中都不得出现）：
  - 少数股东权益或少数股东分担折算差额；
  - 处置境外经营时把折算差额转入当期损益；
  - 汇兑损益、计入财务费用，或任何把本项当作外币货币性项目期末调汇的说法；
  - 恶性通货膨胀经济中的折算；
  - 提取盈余公积、分配股利；多种外币；比较期；
  - “期末汇率高于平均汇率就产生收益”或其同义说法；“汇率相同就没有差额”。
- **单一判定**：`fxStatementTranslationClaims` 放在 contracts 层新子路径 `core/src/contracts/fx-statement-translation-claims.ts`，照 `nonmonetary-exchange-claims.ts:1–33`（符号判定在 `:31–32`）。计算函数返回前**调用一次**，把 `{ differenceSign }` 放进 `result.claims`。页面、服务端、演示回答与 Copilot `claims?(context)` 都只读 `result.claims`。
- **回答顺序**：金额只出现一次，英文从简。
  1. 事实：外币的 A、L、K 与净利润 / 净亏损，人民币的 RE0、OCI0，三个汇率；
  2. 各行折算结果：A′、L′、K′、NP′、RE′；
  3. 差额论断与期末余额 OCI′，并说“资产负债表平衡”；
  4. 教学原则段（教学开关打开时）：各项目的汇率规则；差额在其他综合收益列示；每行先舍入到分，差额是倒挤数。

### 结果 JSON 与 ✦ `fxStatementTranslation`

- **新范围** `fxStatementTranslation`：追加在 `packages/core/src/contracts/ai-interpret.ts` 当前末项 `nonmonetaryExchange`（`:337–341`，数组在 `:342` 结束）之后。基线 `kind: z.literal(` 共 82 项，合并后 83。请求 `{ kind, input }`，服务端用同一个纯函数重算。
- **线上 `input`**：`core/src/contracts/fx-statement-translation-schema.ts`，恰好 9 键的严格对象，值都是字符串：`totalAssets`、`totalLiabilities`、`paidInCapital`、`netProfit`、`openingRetainedEarnings`、`openingTranslationDifference`、`closingRate`、`capitalRate`、`averageRate`。多键、少键 → 400。字段规则同页面；页面与 schema 互相接受；20/21 字符与首尾空白三例用 K 字段做，另用 rC 做一例 4 / 5 位小数。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 8 键：`assets`、`liabilities`、`paidInCapital`、`netProfit`、`closingRetainedEarnings`、`closingTranslationDifference`、`translationDifference`（都是 `fixed(cents, 2)` 的字符串）与 `claims`（恰好 1 键 `differenceSign`）。外币对照列与所有者权益合计不进入上下文。隐私断言照 FAMA-62。
- **D990（规则 33、35、36）**：
  - **登记**：照 `nonmonetaryExchange` 登记在 `packages/infra/test/support/demo-answer-search-scopes.ts`。导入在 `:98–100` 之后，论断函数在 `:193–197` 之后，条目在 `:331–339` 之后（数组在 `:340` 结束）。进哪个拆分清单按规则 37 实测决定，预期进 `slow`（`:367–376`，末项 `"nonmonetaryExchange"` 在 `:375`），并在 `:362–366` 的注释里补本项；该文件因此超过 10 s 时报 TL。
  - **搜索起点**：样例、合法用例 a–g、e0、z+、z−、z0、q1、q2、w1–w4；对实际起点集合断言覆盖 9 个分支。
  - **长度守护**：同一批用例进入 `packages/infra/test/support/demo-answer-cases.ts`（导入在 `:51` 之后，展开在 `:114` 之后），新文件为 `demo-answer-cases-fx-statement-translation.ts`。n1–n3 只走契约测试和 HTTP 测试。
  - **结构上界**：9 个分支，各金额取上表的最宽值，中英 × 教学开关各取最大。PO 按上面的回答顺序起草模板估算：中文 432 / 教学 542，英文 764 / 教学 1025（见“复算”）。这只作设计余量参考，以开发按实际模板的计算为准。四种模式都 ≤ 1200（全局 `aiInterpretLimits.answer` 不变）；英文教学模式余量只有约 175，模板须从简，超过时先删教学段的从句，不改上限。PR 分列结构上界与合法实测最大长度。
- **登记**（都在当前末项 FA-31 `nonmonetaryExchange` 之后追加）：

  | 文件 | 末项所在行 → 本项追加处 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:61`、注释 `:187`、严格范围 `:314`（数组在 `:315` 结束）之后 |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:44`、`:97` 之后 |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:112`、`:311` 之后 |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:128` 之后（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:93` 之后 |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:93`、`:214` 之后（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:141` 之后 |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:73`、分派 `:190` 之后 |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:48`、`:106`、`:163` 之后 |
  | `docs/user/ai.md` | `:94` 之后加一行；范围总数按 `:23` 的约定写合并时的实测值（预期 83） |

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面**：
  - 输入区分三组，按输入表的顺序：“境外子公司报表（外币）”A、L、K、NP；“上年折算后的余额（人民币）”RE0、OCI0；“汇率”rC、rK、rAvg。
  - 结果区是一张表“折算后的资产负债表”：列为“外币”“汇率”“人民币”；行为资产总计、负债合计、实收资本、未分配利润（外币列为 A − L − K，汇率列为“—”）、其他综合收益（外币报表折算差额）（外币列与汇率列为“—”）、所有者权益合计、负债和所有者权益合计。
  - 表下一行“净利润 {NP} × 平均汇率 {rAvg} = {NP′}”，再是差额论断句“本年外币报表折算差额 {Δ}，贷记 / 借记其他综合收益”（或“为 0”），最后是固定说明。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题“外币报表折算”旁；`aria-label` 为“解读外币报表折算” / “Interpret the foreign-currency statement translation”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`；字段有错时为 `blocked`（D1110）。
- **让回答过时的入口**（逐个列出）：
  - 9 个字段中任一值的规范值变化或有效性变化；
  - 切换公司；
  - 按“载入教学样例 FA-32”，或从目录 `?sample=FA-32` 进入（读取一次后从地址里去掉）；
  - 切换语言或教学开关：按 S59 共用表的既有行为。

  除这几项外，不得有别的入口让回答过时。
- **异步事件表**：按 S59 共用表 a–i 逐行验收。业务键 = 公司 + 9 个字段的有效性 + 有效字段的规范值。
  - **a′ 行**：rC 由 `7.1` 改为 `7.10000` → 过时（`invalid`）；改为 `7.1000` 或 `07.1` → 不过时。
  - **合法修改**：rC 改为 6.9（用例 a）→ 论断由 `gain` 变为 `loss`。
  - **第 i 行**：有回答且面板打开时清空 A（`required`）：✦ 仍可关闭，点击与 Esc 各一个测试；关闭后焦点回到 ✦，且为 `blocked`。
- **规则 24、26**：本页没有单选，也没有改变字段集合的状态切换。
- **Tab 顺序**：A、L、K、NP、RE0、OCI0、rC、rK、rAvg、“载入教学样例 FA-32”，由组件测试断言。
- **规则 28 布局**：照 FAMA-62。390 px 面板关闭时用 `expectNoOverflow`，打开时用 `expectOverlay`；1180 px（`YIELD_FROM`）打开面板时，若三列表需要横滚，用 `expectFrameClear`。
- **红绿主题**：负的差额、负的期末余额与字段错误用强调色，同时有文字（“借记”、负号、错误说明），不只靠颜色；“外币”“汇率”两列用次要文字色。
- **菜单搜索别名**：本项**不加别名**。标签“外币报表折算”已能被菜单搜索命中；`nav-aliases.ts` 现有 147 个别名（上限 160，`packages/web/test/nav-search.test.tsx:78`），但加别名会扩大冲突域，S70 增补二只给本项 `navigation.ts` 一行。nav-search 须 ±0（验收 #10）。

### 端到端场景

- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`，`AI_PROVIDER=demo`）：
  - 新增 `infra/test/support/textbook-walkthrough-fa32.ts`，照 `textbook-walkthrough-fa31.ts`（`walkFa31` 定义在 `:172`）。
  - 在 `packages/infra/test/support/textbook-walkthrough-samples.ts:42`（`walkFa31`）之后导出 `walkFa32`。
  - 用例 “walkthrough-fa-5” 的标题 “FA-24, …, FA-30, FA-31, FA-2” 在 `:111–128`（标题 `:113`）。在 `walkFa31`（`:125`）与 `fillFa2`（`:126`）之间调用 `walkFa32`，标题改为 “…, FA-31, FA-32, FA-2”。按文件头 `:5–6` 的约定，新 FA 样例接在末个用例的 FA-2 之前。
  - 在文件头 FAMA-62 说明（`:15`）之后加一行 FAMA-63 说明。
  - 单个用例超过 60 s 时按 D1134 拆分。
  - **步骤**（只用键盘）：
    1. 在公司页样例目录按“打开 FA-32”；页面已填好，地址里已没有 `sample`。
    2. 核对 14,200,000.00、6,800,000.00、1,402,500.00、317,500.00 与差额 165,000.00。
    3. Enter 打开 ✦：演示回答引用 165,000.00，并说“贷记其他综合收益”。Esc 关闭，焦点回到 ✦。
    4. 把 rC 改为 6.9（用例 a）：差额 −75,000.00，句子为“借记”。
    5. 清空 A（n1 的一项）：结果区不显示旧结果，✦ 为 `blocked`。
  - **390 px 运行矩阵**（真实 Chrome，每格一次）：w1 中文 / 红、w1 英文 / 绿、w2 中文 / 红、w2 英文 / 绿。另在 1180 px 用 w2 打开 ✦ 一次，用 `expectFrameClear`。
  - 全程沿用走查的写入监视，不写库。
  - **金额比较**：按 D1228 调用共享 `money()`（`packages/infra/test/support/textbook-walkthrough.ts:25`），金额以字符串传入。本项不改该文件。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s70-fx-statement-translation.test.ts`）：
  - 样例、用例 a、b、c、d、q1 得到完整回答，且只含对应取值的说法；
  - n1–n3 的请求 → 400，模型调用 0 次；
  - 隐私与 400 断言放在同一文件。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `0f890d2` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -I -e "报表折算" -e "statementTranslation" -e "statement-translation" -e "FA-32" -e "fxStatement" -e "fx-statement" <rev> -- packages scripts docs` | 没有已有实现；新标识符未被占用 | 0（另查的 `-i translat` 与 `fa32` 命中见“现状缺口”） |
| P2 | `git grep -n -I -e "折算差额" -e "外币折算" -e "境外经营" -e "平均汇率" -e "历史汇率" -e "即期汇率" <rev> -- packages docs/user` | 已有说法，确认措辞不冲突 | 6 行，都是单据即期汇率与汇率历史（`docs/user/foreign-currency.md:29`、`packages/infra/src/demo-ai-fx-rate.ts:30`、`packages/infra/test/demo-ai-fx-rate.test.ts:27`、`packages/web/src/ui/fx-labels.ts:55`、`:67`、`packages/web/test/fx-entry-invoice.test.tsx:155`），与本项不冲突 |
| P3 | `git grep -n -e "toHaveLength(57)" -e "样例共 57" -e "57 行" -e "目录 57" <rev> -- packages docs/user scripts` | 样例数 57 → 58，逐条分类 | 4 行：`packages/infra/test/http/demo-textbook.test.ts:167`、`docs/user/teaching-samples.md:83`、`:85`、`docs/user/ui-guide.md:205` |
| P4 | `git grep -c -e "consolidation-elimination" -e "nonmonetary-exchange" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录 FA 末项与导航位置 | 17 个文件共 37 行；PR 逐文件回应 |
| P5 | `git grep -c -e "FA-31" <rev> -- packages/infra/test` | 教材契约顺序串与 FA 走查标题 | 7 个文件共 32 行；PR 逐文件回应 |

- 计数命令（在实际 base 上重跑）：
  - ✦ 范围：`git --no-pager grep -c "kind: z.literal(" 0f890d2 -- packages/core/src/contracts/ai-interpret.ts`，结果 82；
  - 导航：`git --no-pager grep -c "{ to: " 0f890d2 -- packages/web/src/app/navigation.ts`，结果 78；
  - 样例：`packages/infra/test/http/demo-textbook.test.ts:167` 为 `toHaveLength(57)`。

  | 计数 | `0f890d2` | 合并后 |
  | --- | --- | --- |
  | 样例 | 57（FA 31 个） | 58（FA 32 个） |
  | ✦ 范围 | 82 | 83 |
  | 导航 | 78 | 79 |
  | 迁移 | 039 | 039 |

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateFxStatementTranslation(" -e "fxStatementTranslationClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`packages/web/src` 中 `fxStatementTranslationClaims(` 为 0 处。

## 冲突域

- **专属文件**：
  - 页面 `web/src/fx-statement-translation/`（照 `packages/web/src/nonmonetary-exchange/`）；
  - 契约 `core/src/contracts/fx-statement-translation*.ts`（含 `-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；
  - 应用层 `core/src/application/fx-statement-translation.ts` 与 `ai-interpret-scopes/fx-statement-translation.ts`；
  - 演示 `infra/src/demo-ai-fx-statement-translation.ts`；
  - 标签 `web/src/ai-interpret/interpret-labels-fx-statement-translation.ts`；
  - 样例 `fa32-fx-statement-translation.ts`、`fa32-fx-statement-translation-contrasts.ts` 与 `figures-fa32.ts`；
  - D990 用例文件、`textbook-walkthrough-fa32.ts`、HTTP 测试与场景测试 `infra/test/scenarios/textbook/fa32-fx-statement-translation.test.ts`。
- **教材共享面**（样例 57 → 58；每处都在 FA-31 之后追加，FA-31 现为 FA 末项）：
  - `packages/core/src/textbook/catalogue.ts`：路由联合 `:105–106` 以 `| "/nonmonetary-exchange";` 结束，在其后加注释 `// FAMA-63 (D1251): FA-32 alone; appended after FA-31.` 与新路由；ID 顺序表末项 `"FA-31"`（`:187`）之后加 `"FA-32"`（表在 `:188` 结束）。
  - `packages/core/src/textbook/catalogue-fa.ts`：`:35`（fa31 导入）、`:58`（`fa31Figures`）、`:214`（条目，数组在 `:215` 结束）之后。
  - `packages/core/src/textbook/index.ts`：FA-31 导出块 `:413–424` 之后。
  - `packages/core/src/contracts/demo-textbook.ts`：`:112–113`（FA-31）之后，枚举在 `:114` 结束。
  - `packages/web/src/app/routes.ts`：`:82`（nonmonetary-exchange）之后、`:83`（costing-postings）之前。`lazy-pages.ts` 在 `:161–163`（NonmonetaryExchange）之后。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/fx-statement-translation" }`，加在合并抵销（`:94`）之后、“金融工具与长期投资”子组结束（`:95`）之前。标签键由路径推出为 `shell.fxStatementTranslation`（`labelOf`，`:20–22`）。
  - `packages/web/src/ui/labels.ts`：`shell.fxStatementTranslation` 加在中文 `:110`、英文 `:252`（`nonmonetaryExchange`）之后，值为“外币报表折算” / “Foreign-currency statement translation”。
  - `packages/infra/test/http/demo-textbook.test.ts`：
    - 顺序串 `:69` 末尾加 “FA-32”；
    - 路由表 FA-31（`:153`）之后加一行；
    - `:167` 改为 58；
    - 来源表 FA-31（`:297`）之后加 `["FA-32", "/fx-statement-translation", "/fx-statement", "FAMA-63"]`。
  - 用户文档：
    - `docs/user/teaching-samples.md`：在 `:83` 后加“FAMA-63 起样例共 58 个”；`:85` 改为 58 行并补历史（“FAMA-62 时是 57 行”）；表格在 `:148`（FA-31）之后加 FA-32 行，入口写“侧栏‘财务会计专题’ → ‘金融工具与长期投资’ → ‘外币报表折算’，排在合并抵销之后”。
    - `docs/user/ui-guide.md`：在 `:205` 之后加一行。
    - `docs/user/ledger.md`：在非货币性资产交换节（`:285–293`）之后、`## 成本结转过账（GL-COST-01，v0.36.0）`（`:295`）之前加 `## 外币报表折算（FA-32，S70）`，并写明与 [外币](../../docs/user/foreign-currency.md) 的汇率重估不同。
    - `docs/user/README.md:12`（总账行，现以“非货币性资产交换计算器（FA-31，v0.46.0 候选）、AI 助手”结尾）：在 FA-31 之后加“外币报表折算计算器（FA-32）”，版本标注按合并时的发布计划写。
- **共用文件**（只追加）：
  - 上节“登记”表中各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、FA 走查慢测、`docs/user/ai.md`；
  - contracts 子路径三处登记，各在末项之后：`packages/core/package.json:153–155`（`./textbook` 在 `:156`）、`scripts/check-boundaries-data.mjs:197–199` 与 `:336–338`、`packages/core/test/package-exports.test.ts:156–158`；新子路径为 `fx-statement-translation`、`fx-statement-translation-claims`、`fx-statement-translation-schema`；
  - 导航与路由基线：
    - `packages/web/test/App.test.tsx`：“金融工具与长期投资”子组 `:441–452` 中，在 `shell.consolidationElimination`（`:450`）之后加一行；
    - `packages/web/test/app-route-table-baseline.ts`：路由表在 FAMA-62 项（`:356–363`）之后、`// GL-COST-01`（`:364`）之前加一项；导航表按导航顺序，在 consolidationElimination 项（`:565–571`）之后、lease-liability 项（`:572`）之前加一项。
- **与 ⑨ UI-18 第 3 步**：并行项的决定号为 D1252。
  - UI-18 第 3 步改“负债”子组 6 页（`navigation.ts:100–105`：租赁负债、预计负债、利润分配、每股收益、股份支付、债务重组）的组件、样式与既有测试，不改 `navigation.ts` 与教材共享面（`S70.md:139`）。本项**不碰**这 6 页的目录、组件、样式与测试，也不改 UI-18 第 3 步任务书列出的任何共用文件。
  - 本项在 `navigation.ts` 的改动是“金融工具与长期投资”子组内的一行（`:94` 之后），与“负债”子组（`:98–106`）不重叠。
  - 唯一的共用文件是 `scripts/test-shard-weights.json`，按键分工：本项只加自己新文件的键，在文件末尾（现末键在 `:973`）另起，不改已有键（FA-31 的键在 `:962–973`）；FA 走查键（`:287`，值 114168）按新的实测更新；后合并者 rebase。
- **与 D1228**：已合并。本项**不改** `textbook-walkthrough.ts`，只调用 `money()`。
- **不改**：
  - `web/src/ai-interpret/` 的共用代码（唯一的例外是追加本页登记）；
  - 已有页面，包括汇率、汇率重估、合并抵销与非货币性资产交换；
  - 已有外币代码 `packages/core/src/contracts/fx.ts`、`fx-revaluation.ts`、`packages/core/src/domain/fx.ts`、`fx-revaluation.ts`，以及 `nav-aliases.ts`；
  - `nonmonetary-exchange-*.ts`、`exact-decimal.ts` 与 `job-costing-field-rule.ts`（只导入）；
  - 仓储、SQL、迁移、`infra/http/errors.ts`、任何 CSS 的已有选择器。新增 CSS 按 D1231 以完整选择器统计，不得新增重复的完整选择器。

  越界时停下，报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与用例 a–g、c2、e0、z+、z−、z0、q1、q2、w1–w4 逐分相等；每行舍入一次、远离零；A′ = L′ + K′ + RE′ + OCI′ 恒成立；BigInt；随机输入下 \|Δ − 不舍入公式\| < 2 分（用 `Fraction` 或等价的有理数比较） | 纯函数单测 + 性质测试 |
| 2 | **字段规则**：n1–n3 各一例；20 / 21 字符；汇率 4 / 5 位小数；`-0` 在有符号字段合法、在正数字段与汇率为 `out_of_range`；有字段错误时结果区不显示旧结果 | 契约单测 + 组件测试 |
| 3 | **论断**：在 `fxStatementTranslationClaims` 一处判定；3 个取值各一个显式见证（样例、a、b），9 个分支都有固定见证（见“论断清单”），不依赖随机；q1 锁定论断读舍入后的 Δ | 纯函数单测 |
| 4 | **服务端重算与隐私**：9 键严格对象；多键、少键或附带 `result` → 400，模型调用 0 次；字段错误 → 400，模型调用 0 次；页面接受的等价写法出站也被接受；20/21 字符与首尾空白三例 | HTTP 测试 |
| 5 | **D990**：已登记；9 个分支 × 中英 × 教学开关都 ≤ 1200；对实际起点集合断言覆盖 9 个分支；样本先过域校验；PR 分列结构上界与合法实测最大长度 | 长度测试 + PR 正文 |
| 6 | **三端措辞**：每个取值的反例下，三端（完整教学回答中英、Copilot 外发指令、页面文案）只出现该取值的说法，不出现“不说”列与不允许的论断；任何回答都不出现汇兑损益、财务费用、少数股东、处置境外经营与恶性通货膨胀 | 演示测试 + 适配器测试 + 组件测试 |
| 7 | **组件测试**：异步事件表 a–i 每行一个（第 i 行点击与 Esc 各一个）；a′ 两种情形；“让回答过时的入口”逐项一个断言；Tab 顺序一次；外币对照列与“—”单元格 | 组件测试 |
| 8 | **宽度**：w1、w2、w4 在 390 px 与 1180 px 下按“宽度”表的上界排版，不溢出；渲染器按本表重算并在 PR 写明 | 组件测试 + 慢测 |
| 9 | **端到端场景**：GUI 走查按上节（金额经共享 `money()` 精确比较）；HTTP 端到端按上节；全仓样例数 58（FA 32 个）、✦ 范围 83、导航 79、迁移 039；PR 附 P3 分类 | 慢测 + HTTP 测试 + 教材契约测试 |
| 10 | **bundle**：首屏 ≤ +130 B；新路由 ≤ 20,480 B；公司页 ≤ +128 B；面板 ≤ +450 B；`src/app/nav-search.tsx` ±0（不加别名）；其余 ±0。用 OPS-03 的 `budgets` 输入取证（见“性能”中的预算串）；base 为 PR 的实际 base；PR 附最终 head 的 Linux bundle 原始数据与 `RESULT` 行（规则 8）。超出或有未列项变化时停下，按规则 17 报 TL，不得为了通过而在预算串里加项 | bundle-measure + PR 正文 |
| 11 | **CI 与 Full**：请求评审前，最终 head 的 CI（含 preflight）与手动触发的 Full 全绿，或在请求中写明仍在跑的项（D1223 ④） | run 链接 |
| 12 | **PR 正文**：第一行任务书行（规则 22）；P1–P5 逐行回应；调用点清单；本文用例的复算命令原样重跑（规则 34）；合并前按 D1230 更新正文 | PR 正文 |
| 13 | **测试耗时**：新增测试文件的设计目标 ≤ 10 s，按 D1179 有效样本判定 ≤ 15 s（规则 37） | PR 正文 |
| 14 | **独立 QA**：在 Demo 窗口外、真实 Windows Chrome 上：(1) 走查样例与用例 a、b、c、d，读中英回答，确认通顺、同义，确认各项目的汇率说法正确、差额说成计入其他综合收益而不是财务费用；(2) ✦ 入口可见，Tab 顺序按上节；(3) 390 px 与红 / 绿主题下用 w2 看三列表与负数；(4) 教学开关开、关各读一次回答；(5) 另验 n1：结果区不显示旧结果，✦ 不发送解读请求 | QA 回执 |
| 15 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230） | PR 正文 |

## 性能、可读性、R3

- **性能**：纯计算，同步重算，只有四次 BigInt 乘除与若干加减；解读请求在服务端 < 50 ms（不含 AI）。
- **预算组成**（规则 9）：
  - 首屏：导航一项 + 路由登记 + 标签键，约 110 B，余量 20 B（FAMA-62 实测首屏 +75 B，见 #1064）；
  - 新路由约 10 KB：计算、字段与汇率解析 1.5 KB、固定说明与教学文字中英 4 KB、9 个输入 1.5 KB、三列表 2 KB、过时提示与隐私 1 KB；余量约 10 KB（FAMA-62 实测新路由 18,861 B）；
  - 公司页目录一行约 64 B（FAMA-62 实测 +13 B）；面板约 390 B（FAMA-62 实测 +237 B）。
- **预算串**（OPS-03 `budgets` 输入，语法见 `scripts/measure/README.md:47–49` 与 `:77–85`；未列出的项一律须 ±0，写了却不存在的键是用法错误，退出码 2）：

  ```text
  --first-screen +130 --route src/fx-statement-translation/<页面>.tsx=+20480 --chunk src/fx-statement-translation/<页面>.tsx=+20480 --chunk assets/<页面 CSS>.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  - `<页面>` 是新页面组件的文件名（照 FA-31 预期为 `FxStatementTranslation`）；`<页面 CSS>` 是构建产出的 CSS 键。开发者先不带预算跑一次，从报告读出两个新键的准确写法，再带预算跑；两次的 run 链接都贴进 PR。
  - 新路由的 JS chunk 与 CSS 各自不超过路由总额，所以都写 `+20480`；判定以 `--route` 一项为准。
  - 命令（照 `scripts/measure/README.md:55–61`）：`gh workflow run bundle-measure.yml --ref main -f base=<合并基> -f head=refs/pull/<PR 号>/head -f budgets="<上面的预算串>"`。
- **可读性**：按 [roadmap §5](../roadmap.md) ①–⑥ 与 D940。
  - 具名函数各 ≤ 80 行，嵌套 ≤ 3 层；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数。
  - 计算与论断分文件：
    - `-fields.ts` 只判字段（含 `tenThousandths`）；
    - `-calc.ts` 只算数，四行折算共用一个 `translated(cents, rate)`，不写四遍；
    - `-claims.ts` 只判 `differenceSign`；
    - 页面结果组件只读 `result`，不在 JSX 里算钱。
  - **热点**：`packages/web/test/App.test.tsx`（基线 873 行，> 800）净增 ≤ 5 行，只追加导航基线。其余共用文件的基线行数：`textbook/index.ts` 424（已超过 400 行，本项只追加，PR 写明，不在本项拆分）、`demo-answer-search-scopes.ts` 393、`ai-interpret.ts` 364、`ai-interpret-request.ts` 329、`labels.ts` 316、`registry.ts` 312、`app-route-table-baseline.ts` 784（测试基线）；`scripts/test-shard-weights.json` 974 行，是数据文件。
  - **命名**：键名与页面文字一一对应：
    - `totalAssets` / `totalLiabilities` = 资产总计 / 负债合计；
    - `paidInCapital` = 实收资本；
    - `netProfit` = 本年净利润；
    - `openingRetainedEarnings` / `openingTranslationDifference` = 期初未分配利润 / 期初外币报表折算差额；
    - `closingRate` / `capitalRate` / `averageRate` = 期末汇率 / 实收资本的历史汇率 / 平均汇率；
    - `translationDifference` = 本年外币报表折算差额。

    不用 `rC`、`oci0` 之类的缩写（本文的简写只用于说明）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分，汇率为万分之一）独立复算，舍入后的差额另用 `fractions.Fraction` 与不舍入的公式比较。脚本与输出已入库，只用标准库：

- 脚本：[`FAMA-63-evidence/recompute-fama63.py`](FAMA-63-evidence/recompute-fama63.py)；
- 输出：[`FAMA-63-evidence/recompute-fama63.out.txt`](FAMA-63-evidence/recompute-fama63.out.txt)（Python 3.14.4 生成，LF 行尾，只含 ASCII）；
- 复跑命令（仓库根目录）：`python design/tasks/FAMA-63-evidence/recompute-fama63.py > out.txt`，再与入库输出逐行比较（如 `git diff --no-index design/tasks/FAMA-63-evidence/recompute-fama63.out.txt out.txt`；Windows 上重定向会写 CRLF，加 `--ignore-cr-at-eol`），应无差异；随机段用固定种子 `random.Random(63)`。
- 开发者在 PR 正文贴同一命令的输出与比较结果（验收 12）。随机段只证明论断组合可达，不作测试依据；测试只用上文固定用例。

要点（输出文件中的原行，略去部分行）：

```text
sample: in A 2,000,000.00 L 800,000.00 K 1,000,000.00 NP 150,000.00 RE0 345,000.00 OCI0 152,500.00 rC 7.1000 rK 6.8000 rAvg 7.0500
    A' 14,200,000.00 L' 5,680,000.00 K' 6,800,000.00 NP' 1,057,500.00 RE_close' 1,402,500.00 OCI_close' 317,500.00 equity 8,520,000.00 delta 165,000.00 {'differenceSign': 'gain'}
a rC 6.9: in A 2,000,000.00 L 800,000.00 K 1,000,000.00 NP 150,000.00 RE0 345,000.00 OCI0 152,500.00 rC 6.9000 rK 6.8000 rAvg 7.0500
    A' 13,800,000.00 L' 5,520,000.00 K' 6,800,000.00 NP' 1,057,500.00 RE_close' 1,402,500.00 OCI_close' 77,500.00 equity 8,280,000.00 delta -75,000.00 {'differenceSign': 'loss'}
b rC 6.9625: in A 2,000,000.00 L 800,000.00 K 1,000,000.00 NP 150,000.00 RE0 345,000.00 OCI0 152,500.00 rC 6.9625 rK 6.8000 rAvg 7.0500
    A' 13,925,000.00 L' 5,570,000.00 K' 6,800,000.00 NP' 1,057,500.00 RE_close' 1,402,500.00 OCI_close' 152,500.00 equity 8,355,000.00 delta 0.00 {'differenceSign': 'none'}
c net loss NP -150,000 A 1,700,000: in A 1,700,000.00 L 800,000.00 K 1,000,000.00 NP -150,000.00 RE0 345,000.00 OCI0 152,500.00 rC 7.1000 rK 6.8000 rAvg 7.0500
    A' 12,070,000.00 L' 5,680,000.00 K' 6,800,000.00 NP' -1,057,500.00 RE_close' -712,500.00 OCI_close' 302,500.00 equity 6,390,000.00 delta 150,000.00 {'differenceSign': 'gain'}
d negative net assets A 700,000: in A 700,000.00 L 800,000.00 K 1,000,000.00 NP 150,000.00 RE0 345,000.00 OCI0 152,500.00 rC 7.1000 rK 6.8000 rAvg 7.0500
    A' 4,970,000.00 L' 5,680,000.00 K' 6,800,000.00 NP' 1,057,500.00 RE_close' 1,402,500.00 OCI_close' -8,912,500.00 equity -710,000.00 delta -9,065,000.00 {'differenceSign': 'loss'}
f rC 7.0 (rC < rAvg, gain): in A 2,000,000.00 L 800,000.00 K 1,000,000.00 NP 150,000.00 RE0 345,000.00 OCI0 152,500.00 rC 7.0000 rK 6.8000 rAvg 7.0500
    A' 14,000,000.00 L' 5,600,000.00 K' 6,800,000.00 NP' 1,057,500.00 RE_close' 1,402,500.00 OCI_close' 197,500.00 equity 8,400,000.00 delta 45,000.00 {'differenceSign': 'gain'}
g rK 7.2 (rC > rAvg, loss): in A 2,000,000.00 L 800,000.00 K 1,000,000.00 NP 150,000.00 RE0 345,000.00 OCI0 152,500.00 rC 7.1000 rK 7.2000 rAvg 7.0500
    A' 14,200,000.00 L' 5,680,000.00 K' 7,200,000.00 NP' 1,057,500.00 RE_close' 1,402,500.00 OCI_close' -82,500.00 equity 8,520,000.00 delta -235,000.00 {'differenceSign': 'loss'}
q1 rounding: equal rates, exact 0: in A 0.03 L 0.01 K 0.01 NP 0.01 RE0 0.00 OCI0 0.00 rC 0.5000 rK 0.5000 rAvg 0.5000
    A' 0.02 L' 0.01 K' 0.01 NP' 0.01 RE_close' 0.01 OCI_close' -0.01 equity 0.01 delta -0.01 {'differenceSign': 'loss'}
    unrounded formula 0.0000 cents; rounded delta -1 cents
w1 widest gain: in A 999,999,999.99 L 0.01 K 0.01 NP -999,999,999.99 RE0 -999,999,999.99 OCI0 -999,999,999.99 rC 99.9999 rK 0.0001 rAvg 99.9999
    A' 99,999,899,999.00 L' 1.00 K' 0.00 NP' -99,999,899,999.00 RE_close' -100,999,899,998.99 OCI_close' 200,999,799,996.99 equity 99,999,899,998.00 delta 201,999,799,996.98 {'differenceSign': 'gain'}
    unrounded formula 20,199,979,999,698.0002 cents; rounded delta 20,199,979,999,698 cents
w2 widest loss: in A 0.01 L 999,999,999.99 K 999,999,999.99 NP 999,999,999.99 RE0 999,999,999.99 OCI0 999,999,999.99 rC 99.9999 rK 99.9999 rAvg 99.9999
    A' 1.00 L' 99,999,899,999.00 K' 99,999,899,999.00 NP' 99,999,899,999.00 RE_close' 100,999,899,998.99 OCI_close' -300,999,699,995.99 equity -99,999,899,998.00 delta -301,999,699,995.98 {'differenceSign': 'loss'}
    unrounded formula -30,199,969,999,598.0004 cents; rounded delta -30,199,969,999,598 cents
w4 widest RE_close': in A 999,999,999.99 L 999,999,999.99 K 999,999,999.99 NP 999,999,999.99 RE0 999,999,999.99 OCI0 0.00 rC 0.0001 rK 0.0001 rAvg 99.9999
    A' 100,000.00 L' 100,000.00 K' 100,000.00 NP' 99,999,899,999.00 RE_close' 100,999,899,998.99 OCI_close' -100,999,999,998.99 equity 0.00 delta -100,999,999,998.99 {'differenceSign': 'loss'}
1,050,000 x (7.10 - 6.95) + 150,000 x (7.10 - 7.05) = 165,000.00 ; page delta 165,000.00
|NP'| <= T: 99,999,899,999.00 -> 17 chars unsigned, 18 signed; < 2^53 True
|equity A'-L'| <= T: 99,999,899,999.00 -> 17 chars unsigned, 18 signed; < 2^53 True
|RE_close'| <= M + T: 100,999,899,998.99 -> 18 chars unsigned, 19 signed; < 2^53 True
|OCI_close'| <= 3T + M: 300,999,699,996.99 -> 18 chars unsigned, 19 signed; < 2^53 True
|delta| <= 3T + 2M: 301,999,699,996.98 -> 18 chars unsigned, 19 signed; < 2^53 True
reached: w1 delta 201,999,799,996.98 = 2T + 2M - 100 True ; w2 delta -301,999,699,995.98 = -(3T + 2M) + 100 True
reached: w1 RE_close' -100,999,899,998.99 = -(M + T) True ; w4 RE_close' 100,999,899,998.99 = M + T True
largest product before division M x 999,999 = 99,999,899,999,000,001 (1.000e+17); 2^53 = 9,007,199,254,740,992; exceeds True; doubled numerator 2 x product + 10000 = 199,999,799,998,010,002
rejected cap 999.9999: product 999,999,899,990,000,001 (1.000e+18); T 999,999,899,990.00 (18); 3T + 2M -3,001,999,699,969.98 (21); < 2^53 True
max |rounded - unrounded| = 1.8090 cents (< 2); sign differs from the unrounded formula in 3573 of 20,000
zh plain 432
zh teaching 542
en plain 764
en teaching 1025
```

- 20,000 组随机输入（seed 63；20% 的组金额不超过 100.00，其余按数量级 10–10⁹ 元分布；5% 的净利润为 0；一半的期末汇率不超过 12.0000；历史汇率、平均汇率在期末汇率 ±0.5 内，各有 10% 等于期末汇率；30% 的期初折算差额取使不舍入差额约为 0 的值）：
  - 9 个分支（差额方向 × 净利润符号）都出现，最少的 `none`、NP = 0 有 164 组；
  - 舍入后与不舍入公式的最大差为 1.8090 分（< 2 分）；舍入后的符号与不舍入公式的符号不同的有 3,573 组（多是有意构造的差额接近 0 的输入），说明论断必须读舍入后的 Δ。
- 开发者的单测须独立实现，不复制脚本。

## 不在范围

- 少数股东权益与少数股东分担的折算差额；非全资子公司。
- 本年利润分配：提取盈余公积、分配股利；资本公积等其他所有者权益项目。
- 处置境外经营时折算差额的转出（重分类进损益）；部分处置。
- 恶性通货膨胀经济中境外经营的报表折算。
- 多种外币、多家境外子公司；比较期报表；现金流量表的折算。
- 本公司外币货币性项目的期末调汇与汇兑损益（已有汇率重估页，不改）；报告币种（FX-09）。
- 读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1251 | FAMA-63 设计：新增 FA-32 外币报表折算计算器 `/fx-statement-translation`（导航“财务会计专题”组“金融工具与长期投资”子组、合并抵销之后；目录 FA 段紧接 FA-31；样例数 57 → 58；✦ 范围 82 → 83；导航 78 → 79；迁移 039 不变）。<br>① 口径：一家全资境外子公司，按 CAS 19 第十二条折算：资产、负债按期末汇率，实收资本按历史汇率，净利润按平均汇率，未分配利润 = 期初（人民币）+ 折算后净利润，差额列入其他综合收益（外币报表折算差额）；本年无利润分配；外币未分配利润由 A − L − K 推出，只作对照，不检查与净利润是否衔接；<br>② 输入：A、L、K 0.01–999,999,999.99；NP、RE0、OCI0 −999,999,999.99–999,999,999.99（含 0）；rC、rK、rAvg 0.0001–99.9999（四位小数，按万分之一）；字段规则照 FA-31，汇率另写四位小数解析；无跨字段错误，无整组规则，净资产为负也照常计算；9 键严格对象，服务端重算，白名单出站；<br>③ 计算：每行 t(x, r) = roundedUnits(x × r, 10000) 舍入一次，远离零；OCI′ = A′ − L′ − K′ − RE′ 为倒挤数，资产负债表恒平衡到分；Δ = OCI′ − OCI0；乘积可达约 1.0 × 10¹⁷，超过 2⁵³，必须用 BigInt；<br>④ 论断：只有 `differenceSign`（gain / loss / none，读舍入后的 Δ），在 contracts 子路径 `fx-statement-translation-claims.ts` 唯一判定；不设 `rateTrend` 与期末余额方向；不说少数股东、处置转出、汇兑损益或财务费用、恶性通货膨胀、利润分配、多种外币、比较期，也不说“期末汇率高就是收益”“汇率相同就没有差额”；<br>⑤ 宽度：A′、L′、K′ ≤ 17 字符，NP′ 与所有者权益合计带符号 ≤ 18，RE′、OCI′、Δ 带符号 ≤ 19，都是由字段范围推出的保守上界；<br>⑥ 预算与并行：首屏 ≤ +130 B，新路由 ≤ 20,480 B，公司页 ≤ +128 B，面板 ≤ +450 B，nav-search ±0（不加别名），其余 ±0，用 OPS-03 的 `budgets` 输入取证；与 UI-18 第 3 步（D1252）并行，不碰“负债”子组 6 页，只共用 `scripts/test-shard-weights.json` 且按键分工；需要独立 QA | 设计（PO 提议，TL 授权决定号） | 本文；CAS 19《外币折算》第十二条；《中级会计实务》外币折算章；D990；D1228；D1240；D1250 |
