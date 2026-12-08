# FAMA-37 第二十批教学样例：可转换公司债券发行方（FA-19，S54）

- 来源：[FIN-SCOPE](FIN-SCOPE-financial-instruments.md) 第五片 FIN-5（D1054）。本文设计 D1077（PO 提议，待评审）。排入 [S54](S54.md) 第 ① 项，甲线。
- 基线：main `997123a`（S53 全部合并）。“现状”表的计数（样例 33 → 34；范围 48 → 49）是该基线上的实测值。开工时在当时的 main 上重新 grep，与本表不符时以实际为准，并在 PR 正文写明。
- 不加迁移。实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

FA-15..18 都是持有方。发行方最常考也最易错的是可转换公司债券：
- 以为发行价款全是负债——应先按**不附转换权的类似债券的市场利率**折现未来现金流得到负债成分，价款减负债成分才是权益成分（其他权益工具）；
- 以为按票面利率确认利息费用——负债成分按市场利率（实际利率）摊销，利息费用 = 期初摊余成本 × 实际利率，与票面利息的差额摊销利息调整；
- 转股时只结转面值——还要结转尚未摊销的利息调整与权益成分，按股本面值贷记股本，差额计入资本公积—股本溢价。

普通应付债券就是本页的负债成分：去掉转换权（权益成分为 0）后的处理与 FA-15 债权投资互为镜像，本页的教学说明点出这一点，不另设页面（D1077 ①）。

所依教材（只记来源与章名）：CPA《会计》金融工具章（复合金融工具：可转换公司债券）、负债章（应付债券）；中级《中级会计实务》非流动负债章。

## 现状（main `997123a`）

- **样例与路由**：教学样例 33 个，目录 `order` 末项 `"FA-18"`，路由 `/expected-credit-loss`。侧栏“总账与结账”组依次是 …、`/fair-value-investment`、`/expected-credit-loss`（`shell.expectedCreditLoss`，`web/src/app/navigation.ts` 第 73 行）、`/costing-postings`（第 74 行）。
- **解读范围**：48 个（`git grep -c 'kind: z.literal(' -- packages/core/src/contracts/ai-interpret.ts`）。
- **FIN-1 纯函数**（只调用、不改；需改时停下报 PO）：
  - `contracts/effective-interest.ts` 的 `remainingValues`、`presentValue`、`RATE_SCALE`（10^18）、`hundredths`；
  - `contracts/debt-investment-calc.ts` 的 `debtSchedule`（由各期剩余价值、票面利息与期初金额生成逐期表）；票面利息的取整同 `debtInvestmentMeasurement`；
  - `contracts/debt-investment-figures.ts` 的 `money`、`ratePercent` 与 `entryOf` 的写法（金额为 0 的行不出现）；
  - `contracts/exact-decimal.ts` 的 `roundedUnits`（四舍五入，远离零）。
- **契约子路径**：新增子路径要改三处：`packages/core/package.json` 的导出、`scripts/check-boundaries-data.mjs` 的 `applicationContracts`、`packages/core/test/package-exports.test.ts`。
- **首屏**：Linux CI 151,096 B（S53 评审），绝对上限 154,700 B（D1058 ③），余量 3,604 B。
- **全仓写死的样例数与侧栏序列**，按 D1022 ④ 逐处列出（行号为 `997123a` 实测）：

  | 位置 | 现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts` 第 69 行 `later` | `… FA-17 FA-18";` | 末尾追加 ` FA-19` |
  | 同文件 `tail` 末项 `["FA-18", "/expected-credit-loss"],`（第 129 行） | — | 其后追加 `["FA-19", "/bond-payable"],` |
  | 同文件第 136 行 “all thirty-three samples”、第 141 行 `toHaveLength(33)` | 33 | 34（“thirty-four”） |
  | `infra/test/http/companies-textbook-gui.slow.test.ts` 第 139 行标题 “thirty-three samples (… FA-18 from FAMA-11..36)”、第 152 行 `1 + 33`、第 154 行 `/^FA-18 ·/u`、第 156 行 “打开 FA-18”、第 159 行 `"#/expected-credit-loss?sample=FA-18"` | 33 / FA-18 | 34（“thirty-four samples”，标题追加 “, FA-19”，“FAMA-11..37”）/ 末行 FA-19，“打开 FA-19”，`"#/bond-payable?sample=FA-19"` |
  | `web/test/ledger-ratio-analysis-page.test.tsx` 第 40 行注释 “9 + 24 = 33”、第 66 行映射末项 FA-18、第 96 行 `toHaveLength(33)` | 33 | 34（“9 + 25 = 34”，追加 `"FA-19": "#/bond-payable?company=TB01&sample=FA-19",`） |
  | `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts` 第 19 行标题 “… FA-17, FA-18, FA-2”、第 43 行 `walkFa18` | FA-18 | “… FA-18, FA-19, FA-2”；`walkFa18` 之后加 `walkFa19` |
  | `web/test/App.test.tsx` 第 406、466 行两处侧栏序列 | — | 各在 `shell.expectedCreditLoss` 之后插入 `shell.bondPayable` |
  | `web/test/app-route-table-baseline.ts` 第 156–157 行与第 314 行 | — | 在 `/expected-credit-loss` 之后插入 `/bond-payable` 的路由行与导航行 |
  | `docs/user/teaching-samples.md` | 33 | 新增“FAMA-37 起样例共 34 个”一条；目录行数改为 34，括号追加“FAMA-36 时是 33 行”；样例表追加 FA-19 |
  | `docs/user/ui-guide.md` | 33 | 追加一行：“FAMA-37 起目录 34 行，新增 FA-19；‘总账与结账’组在债权投资减值之后新增‘可转换公司债券’” |
  | `docs/user/ledger.md` | — | FA-18 一节之后新增 FA-19 一节 |
  | `docs/user/ai.md` 范围表 | 48 | 追加 `bondPayable` 一行，写合并时的范围总数（49；AI-24 先合并时为 50） |

## 设计（D1077）

- **新页面** `/bond-payable`（`web/src/financial-instruments/BondPayable.tsx`）。
  - 名称：“可转换公司债券（发行方）”（en “Convertible bonds: issuer”）。
  - 导航短键 `shell.bondPayable`，放在“总账与结账”组，债权投资减值之后、成本结转过账之前。
  - `?sample=FA-19` 预填深链，读取一次后从地址中去掉。
  - 边输入边算。页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“发行价款先拆成两部分：按不附转换权的类似债券的市场利率折现得到负债成分，余额是权益成分。负债成分按实际利率摊销，到转股时与权益成分一起结转为股本和资本公积。”
- **假设**（页面注明）：
  - 每期末付息；转股发生在第 c 期末、当期利息已付之后，全部一次转股；
  - 利息费用全部计入财务费用（不资本化）；
  - 不考虑发行费用；
  - 普通应付债券 = 权益成分为 0 的情形，与 FA-15 互为镜像。

### 输入

| 键 | 中文 | 规则 |
| --- | --- | --- |
| `faceValue` | 面值 | 0.01 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
| `couponRatePercent` | 票面利率（每期，%） | 0.00 ≤ x ≤ 20.00，最多 2 位小数 |
| `periods` | 期数 | 整数 1..60 |
| `marketRatePercent` | 市场利率（每期，%，不附转换权的类似债券） | 0.01 ≤ x ≤ 20.00，最多 2 位小数 |
| `proceeds` | 发行价款 | 0.01 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
| `conversionPeriod` | 转股期 c | 整数 1..periods |
| `shareCapital` | 转股的股本面值 | 0.01 ≤ x ≤ 999,999,999.99，最多 2 位小数 |

- 文本长度 ≤ 40，同 FIN-1。字段问题码沿用 FIN-1 的 `invalid_decimal` / `invalid_integer` / `too_small` / `too_large`，不新增码。
- **跨字段**：其余字段合规且 `conversionPeriod` > `periods` 时，报 `{ path: ["conversionPeriod"], code: "too_large" }`，页面写出上限（期数）。`periods` 本身不合规时按 60 判断。

### 计算

纯函数 `calculateBondPayable`，契约 `core/src/contracts/bond-payable.ts`（超 250 行时拆 `-calc`、`-schema`、`-figures`）。全部金额以分为整数运算，不用浮点（D11）。

1. **票面利息** coupon = round(face × 票面利率百分位 / 10000)，取整与 `debtInvestmentMeasurement` 相同。
2. **市场利率分子** k = 市场利率百分位 × 10^14（÷ `RATE_SCALE` 10^18）。
3. **各期剩余价值** `values = remainingValues({ coupon, face, periods: n }, k)`（`values[j]` 为还剩 j 期时未来票面利息与面值的现值）。
4. **负债成分** L = `roundedUnits(values[n])`（发行时的现值）；**权益成分** E = P − L；**初始利息调整** = face − L（> 0 在借方，< 0 在贷方）。
5. **逐期表** = `debtSchedule(values, coupon, L)`，只取第 1..c 行（第 c 行之后不显示，scheduleRows = c）。每行：期初摊余成本、利息费用、票面利息、利息调整摊销、期末摊余成本；**利息费用 = 期末 − 期初 + 票面利息**（即 `debtSchedule` 行的 `interestIncome` 字段，发行方读作利息费用），不做尾差倒挤。
6. **转股**：Bc = 第 c 行期末摊余成本；剩余利息调整 = face − Bc；资本公积 = Bc + E − S。
7. **合计**：至转股的利息费用合计 = Σ 第 1..c 行利息费用。

**拒绝（`invalid`）**，按此顺序检查：
- E ≤ 0：`equity_not_positive`。页面与演示回答按 E 的符号给出不同说明（同一问题码，`invalid` 五键不变）：
  - **E = 0**（用例 5）：价款恰好等于负债成分，转换权没有价值。说明：“没有权益成分：这相当于不附转换权的普通债券，按 FA-15 的镜像处理。”
  - **E < 0**（用例 10）：价款低于按市场利率算出的负债成分，所给价款与市场利率**不支持**这种拆分。按算出的负债成分入账，借贷无法与收到的现金相等，**不能**当作普通债券处理。说明：“价款低于负债成分，拆分不成立：请检查市场利率（是否为不附转换权的类似债券的利率）、票面利率、期数与发行价款。”
- S > Bc + E：`share_capital_exceeds`（资本公积会为负）。
- `invalid` 恰为五键：`status`、`reason`、`liabilityComponent`、`equityComponent`、`carryingAtConversion`（字符串金额，可超出输入上限，见用例 10）。

**不变式**（AC2）：
- L + E = P；Bc + 剩余利息调整 = face；
- 每行 期末 = 期初 + 利息费用 − 票面利息，且第 n 行（c = n 时）期末 = face；
- 至转股的利息费用合计 = Bc − L + c × coupon；
- 转股分录：face + E = 剩余利息调整（带符号）+ S + 资本公积；
- 每笔分录借贷相等、每行 > 0。

### 分录预览（只预览，不记账）

按下列顺序；同一分录内先借后贷；金额为 0 的行不出现；**一笔分录的所有行都为 0 时，整笔不出现**（零息且第 1 期利息费用为 0 时 `firstInterest` 与 `firstCoupon` 都不出现，见用例 12），页面在该步骤位置写“第 1 期利息费用与票面利息都为 0，没有利息分录”：

| 步骤 | 分录 |
| --- | --- |
| `issue` | 借 银行存款 P、应付债券—利息调整（face − L > 0 时）/ 贷 应付债券—面值 face、应付债券—利息调整（L − face > 0 时）、其他权益工具 E |
| `firstInterest` | 借 财务费用 利息费用₁、应付债券—利息调整（摊销 < 0 时）/ 贷 应付利息 coupon、应付债券—利息调整（摊销 > 0 时） |
| `firstCoupon` | 借 应付利息 / 贷 银行存款（coupon = 0 时整笔不出现） |
| `conversion` | 借 应付债券—面值 face、其他权益工具 E、应付债券—利息调整（剩余 < 0 时）/ 贷 应付债券—利息调整（剩余 > 0 时）、股本 S、资本公积—股本溢价（Bc + E − S） |

- 第 2..c 期注明“其余各期利息分录同理，见上表”。
- 科目键：`bank`、`bondFace`、`bondAdjustment`、`otherEquityInstruments`、`financeCosts`、`interestPayable`、`shareCapital`、`capitalReserve`。

### 样例 FA-19（自编）

面值 100,000.00，票面利率每期 2.00%，5 期，市场利率每期 5.00%，发行价款 100,000.00，第 2 期末转股，股本 10,000.00。

- 拆分：票面利息 2,000.00；负债成分 87,011.57；权益成分 12,988.43；初始利息调整 12,988.43（借方）。
- 表（第 3..5 行只为核对，页面只显示到第 c 行）：

  | 期 | 期初摊余成本 | 利息费用 | 票面利息 | 利息调整摊销 | 期末摊余成本 |
  | --- | --- | --- | --- | --- | --- |
  | 1 | 87,011.57 | 4,350.58 | 2,000.00 | 2,350.58 | 89,362.15 |
  | 2 | 89,362.15 | 4,468.11 | 2,000.00 | 2,468.11 | 91,830.26 |
  | （3） | 91,830.26 | 4,591.51 | 2,000.00 | 2,591.51 | 94,421.77 |
  | （4） | 94,421.77 | 4,721.09 | 2,000.00 | 2,721.09 | 97,142.86 |
  | （5） | 97,142.86 | 4,857.14 | 2,000.00 | 2,857.14 | 100,000.00 |

- 转股：Bc 91,830.26；剩余利息调整 8,169.74；资本公积 94,818.69；至转股的利息费用合计 8,818.69。
- 分录：
  - ① 发行：借 银行存款 100,000.00、应付债券—利息调整 12,988.43 / 贷 应付债券—面值 100,000.00、其他权益工具 12,988.43；
  - ② 第 1 期利息：借 财务费用 4,350.58 / 贷 应付利息 2,000.00、应付债券—利息调整 2,350.58；
  - ③ 第 1 期付息：借 应付利息 2,000.00 / 贷 银行存款 2,000.00；
  - ④ 转股：借 应付债券—面值 100,000.00、其他权益工具 12,988.43 / 贷 应付债券—利息调整 8,169.74、股本 10,000.00、资本公积—股本溢价 94,818.69。

### 对照用例（未写明的输入同样例）

1. **到期才转股**（c = 5）：Bc 100,000.00；剩余利息调整 0.00（转股分录无该行）；资本公积 102,988.43；利息费用合计 22,988.43。
2. **票面利率 = 市场利率**（票面 5.00%，价款 105,000.00）：负债成分 100,000.00，初始利息调整 0（发行分录无该行），权益成分 5,000.00；Bc 100,000.00；资本公积 95,000.00；利息费用合计 10,000.00。
3. **零息**（票面 0.00%，价款 90,000.00）：负债成分 78,352.62，权益成分 11,647.38，初始利息调整 21,647.38；各期利息费用 3,917.63、4,113.51（以后 4,319.19、4,535.15、4,761.90）；Bc 86,383.76；剩余利息调整 13,616.24；资本公积 88,031.14；利息费用合计 8,031.14；付息分录整笔不出现。
4. **票面高于市场**（票面 6.00%，价款 106,000.00）：票面利息 6,000.00；负债成分 104,329.48，初始利息调整 −4,329.48（贷方）；权益成分 1,670.52。第 1 行 104,329.48 → 利息费用 5,216.47、摊销 −783.53 → 103,545.95（利息分录借记利息调整 783.53）；第 2 行期末 102,723.25。Bc 102,723.25；剩余利息调整 −2,723.25（转股时借记）；资本公积 94,393.77；利息费用合计 10,393.77。
5. **价款等于负债成分**（价款 87,011.57）：E = 0.00 → `invalid`，`equity_not_positive`；五键为 `liabilityComponent` "87011.57"、`equityComponent` "0.00"、`carryingAtConversion` "91830.26"。
6. **股本过大**（S = 200,000.00）：Bc + E − S = −95,181.31 → `invalid`，`share_capital_exceeds`。
7. **单期**（n = 1，c = 1）：负债成分 97,142.86，权益成分 2,857.14；Bc 100,000.00；资本公积 92,857.14；利息费用合计 4,857.14。
8. **舍入**：面值 1.00、票面 0.00%、14 期、市场 20.00%、价款 0.80、c = 14、S 0.01 → 负债成分 0.08，权益成分 0.72，Bc 1.00，资本公积 1.71，利息费用合计 0.92。逐期利息费用由逐行期末 − 期初得出，演示回答不得由合计推断逐期金额。
9. **全上限**：用于 D990 最长上下文。面值 = 价款 = S = 999,999,999.99，票面 0.00%，60 期，市场 20.00%，c = 60 → 负债成分 17,747.01；权益成分 999,982,252.98；第 1 行 17,747.01 → 利息费用 3,549.40 → 21,296.41；第 60 行期初 833,333,333.33、利息费用 166,666,666.66；Bc 999,999,999.99；资本公积 999,982,252.98；利息费用合计 999,982,252.98。
10. **大额拒绝**：面值与价款为上限，票面 20.00%，60 期，市场 0.01% → 负债成分 12,957,493,783.25（超出输入上限，以字符串金额返回），权益成分 −11,957,493,783.26 → `invalid`，`equity_not_positive`。
11. **跨字段**：期数 5、`conversionPeriod` 6 → `{ path: ["conversionPeriod"], code: "too_large" }`。
12. **零利息整笔省略**：面值 1.00、票面 0.00%、1 期、市场 0.01%、价款 1.01、c = 1、S 0.01 → 负债成分 1.00（1.00 / 1.0001 舍入），权益成分 0.01，初始利息调整 0.00；第 1 行 1.00 → 利息费用 0.00、摊销 0.00 → 1.00；Bc 1.00；剩余利息调整 0.00；资本公积 1.00；利息费用合计 0.00。分录只有两笔：① 发行：借 银行存款 1.01 / 贷 应付债券—面值 1.00、其他权益工具 0.01；④ 转股：借 应付债券—面值 1.00、其他权益工具 0.01 / 贷 股本 0.01、资本公积—股本溢价 1.00。`firstInterest` 与 `firstCoupon` 整笔不出现（不是空分录）。

### 结果 JSON（解读上下文的 `result`）

按 FIN-SCOPE 白名单收窄。逐期表只发第 1、2 行与第 c 行（c ≤ 3 时就是全部行，不重复）。样例：

```json
{
  "status": "ok",
  "liabilityComponent": "87011.57",
  "equityComponent": "12988.43",
  "interestAdjustment": "12988.43",
  "couponCash": "2000.00",
  "marketRatePercent": "5.0000",
  "conversionPeriod": 2,
  "scheduleRows": 2,
  "scheduleExcerpt": [
    { "period": 1, "opening": "87011.57", "interestExpense": "4350.58", "coupon": "2000.00", "amortisation": "2350.58", "closing": "89362.15" },
    { "period": 2, "opening": "89362.15", "interestExpense": "4468.11", "coupon": "2000.00", "amortisation": "2468.11", "closing": "91830.26" }
  ],
  "totalInterestExpense": "8818.69",
  "carryingAtConversion": "91830.26",
  "interestAdjustmentAtConversion": "8169.74",
  "shareCapital": "10000.00",
  "capitalReserve": "94818.69",
  "conversionEntry": [
    { "side": "debit", "account": "bondFace", "amount": "100000.00" },
    { "side": "debit", "account": "otherEquityInstruments", "amount": "12988.43" },
    { "side": "credit", "account": "bondAdjustment", "amount": "8169.74" },
    { "side": "credit", "account": "shareCapital", "amount": "10000.00" },
    { "side": "credit", "account": "capitalReserve", "amount": "94818.69" }
  ]
}
```

- 顶层键与顺序以此为准；摘录行恰六键；`interestAdjustment` 与 `interestAdjustmentAtConversion` 带符号（借方为正）。转股分录是唯一发送的分录。
- `invalid` 时恰为“计算”一节的五键。
- **实际发给 adapter 的上下文**（AC4 按此逐层断言键集）：
  - 顶层恰为 `scope`、`teaching`、`language`、`inputs`、`result`；
  - `inputs` 恰为七个输入键（`faceValue`、`couponRatePercent`、`periods`、`marketRatePercent`、`proceeds`、`conversionPeriod`、`shareCapital`），值为学员输入的原文字符串。**面值与价款经 `inputs` 发送**；
  - `result`（ok）恰为上面样例 JSON 的 15 个键；`scheduleExcerpt` 每行恰为六键；`conversionEntry` 每行恰为 `side`、`account`、`amount` 三键（借方第一行就是面值，金额与 `inputs.faceValue` 相同）；
  - `result`（invalid）恰为五键。
- **不发送**：FIN-SCOPE 公共清单；完整表（摘录以外的行）；发行、利息与付息分录；`result` 中**不另设**面值、价款与实际利率分子的键（面值与价款已在 `inputs` 中）。页面照常显示这些。
- **面板披露**（`bondPayable` 的披露文案，中英）与上面一致：写“发送你填的七项输入、拆分与转股结果、逐期表第 1、2 行与转股期一行、转股分录”；写“不发送完整逐期表和其他分录”。不写“不发送面值或价款”。

### 演示回答（`infra/src/demo-ai-bond-payable.ts`）

- **样例**：引用“87011.57”“12988.43”“4350.58”“91830.26”“8169.74”“94818.69”。说明：
  - 负债成分按市场利率 5% 折现，价款减负债成分即权益成分 12988.43；
  - 利息费用按期初摊余成本 × 市场利率，第 1 期 4350.58，高于票面利息 2000.00，差额摊销利息调整；
  - 转股时结转面值、剩余利息调整 8169.74 与权益成分，股本以外计入资本公积 94818.69。
- **用例 4**：说明票面高于市场时负债成分高于面值，利息调整在贷方，转股时借记剩余 2723.25。
- **用例 5**（E = 0）：说明没有权益成分，相当于不附转换权的普通债券，与 FA-15 互为镜像。
- **用例 10**（E < 0）：说明价款低于负债成分、拆分不成立，请检查市场利率、票面利率、期数与价款；**不说**“按普通债券处理”。
- **用例 12**：说明第 1 期利息费用为 0，所以没有利息分录；不说“每期都没有利息”。
- **用例 8**（舍入）与 **用例 9**（全上限）：只引用 `result` 中的值；摘录只有第 1、2 行与第 c 行时，不说“每期利息费用都 …”之类的全称结论（S54“防止两次打回”第 2 条）。
- **教学模式开启**时说明“不附转换权的普通应付债券就是权益成分为 0 的情形，与 FA-15 互为镜像”（只用于 E = 0 与 ok 的说明，不用于 E < 0）“利息费用按实际利率而不是票面利率”。关时不显示“会计原理”段。中英各一。

### 解读范围 `bondPayable`

- 请求 `{ kind: "bondPayable", inputs }`，`inputs` 严格为七个文本键。服务端用 `bondPayableInputSchema` 严格解析并用同一纯函数重算。夹带 `result`、缺键或多余键、任一字段问题（含跨字段）→ 400，`adapter.calls` 为空。
- 上下文顶层键严格为 `scope` / `teaching` / `language` / `inputs` / `result`。
- 入口文案“✦ 解读这只可转债”（en “✦ Explain this convertible bond”）。字段有问题时按钮禁用并说明原因；`invalid` 时可解读。
- **工具输入边界**（D900）：七个字段各测 N 与 N+1（含 0.00 与 0.01、20.00 与 20.01、1 与 0、60 与 61、上限与上限 + 0.01、2 位与 3 位小数、41 字符）；`conversionPeriod` = periods 与 periods + 1。

### 入口与提示的状态转换（S54“防止两次打回”第 1 条）

| 前一状态 | 事件 | 后一状态 | ✦ 入口 | 拒绝说明 |
| --- | --- | --- | --- | --- |
| 样例已算出（ok） | 把价款改为 87,011.57 | invalid `equity_not_positive`（E = 0） | 可用 | 显示“没有权益成分：相当于普通债券” |
| invalid（E = 0） | 把价款改为 80,000.00 | invalid `equity_not_positive`（E < 0） | 可用 | 改为显示“价款低于负债成分，拆分不成立：请检查…”，不再提普通债券 |
| invalid | 把价款改回 100,000.00 | ok | 可用 | 不显示 |
| ok | 把 `conversionPeriod` 改为 6（期数 5） | 字段问题 | 禁用，说明原因 | 字段旁显示上限 5 |
| 字段问题 | 把期数改为 6 | ok | 可用 | 不显示 |
| ✦ 回答已显示 | 改任一输入 | 新结果 | 可用；旧回答清除（同 PANEL-01） | 依新结果 |

## 冲突域

- **专属文件**：
  - 新 `contracts/bond-payable*.ts`、`application/bond-payable.ts`；
  - `textbook/fa19-bond-payable.ts`（对照用例另拆）、`figures-fa19.ts`；
  - `web/src/financial-instruments/BondPayable.tsx` 及其子模块与标签；
  - `infra/src/demo-ai-bond-payable.ts`；
  - 上述文件的单元与组件测试。新测试文件要在 `scripts/test-shard-weights.json` 中追加权重（D821）。
- **FA 共享面**：同一时刻只有一个修改者（S49 D1041，S54 甲线独占）。清单同 FAMA-36“冲突域”。场景测试为 `infra/test/scenarios/textbook/fa19-bond-payable.test.ts`，解读 HTTP 测试新增 `ai-interpret-fa-s54*.test.ts`，走查支持新增 `textbook-walkthrough-fa19.ts`。
- **只追加**（与丙 AI-24 同碰）：`contracts/ai-interpret.ts` 范围并集、`calculator-instructions.ts`、`demo-ai-interpret.ts` 分派一行、D990 长度表、`docs/user/ai.md`、契约子路径三处、`ui/labels.ts` 中英各一条 `shell.bondPayable`。后合并者把范围总数再加一。
- **不碰**：迁移；`App.tsx`；FIN-1..4 的文件；`interpret-panel.tsx` 与 `_interpret-button`（丙线改面板；本任务只追加面板文案时按 D1052，与丙 rebase 时只解决追加行）；成本过账（乙线）；贸易页面与慢测（丙线）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-19 手算常数：单元测试断言样例正式输出：`result` 每个键、逐期表**恰两行**（c = 2）每格与四笔分录每行；第 3..5 行不在正式输出中，只用 FIN-1 `remainingValues` / `debtSchedule` 直接计算作参考核对（断言第 5 行期末等于面值），以及对照用例 1–12 的每个给出值与分录行（用例 12 断言分录恰为 `issue` 与 `conversion` 两笔）。场景测试只断言样例经 HTTP 往返后的 `liabilityComponent`、`equityComponent`、`carryingAtConversion`、`capitalReserve` | 单元 + 场景 | Linux CI | 新增 `core/test/application/bond-payable.test.ts`、`infra/test/scenarios/textbook/fa19-bond-payable.test.ts` |
| 2 | 不变式（§计算）对全部用例、全上限与固定种子随机输入（≥ 2,000 组，含 n = 1、c = 1、c = n、零息、票面 = 市场、票面 > 市场、两种拒绝）都成立；逐期表与 `debtSchedule` 同输入逐行相等；字段边界各测 N 与 N+1 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：深链预填；结果按“拆分 → 摊销 → 转股”三块排列；显示 87,011.57、12,988.43、4,350.58、91,830.26、94,818.69；利息调整借贷方向用文字“借方 / 贷方”标出，不只靠颜色；用例 4 显示“贷方 4,329.48”；两种拒绝各有说明，`equity_not_positive` 按 E = 0 与 E < 0 显示不同说明（见 §计算），由 `role="alert"` 朗读；用例 12 显示“没有利息分录”且不渲染空分录；“状态转换”表每行一个组件测试；只用键盘可完成；中英、红绿主题；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/bond-payable.test.tsx` |
| 4 | 解读：对 `adapter.calls[0]` 实际收到的上下文按 §结果 JSON“实际发给 adapter 的上下文”逐层断言键集：顶层五键、`inputs` 七键且值为原文、`result` 15 键、摘录行六键、转股分录行三键；`result` 与样例 JSON 逐键逐值相等；用例 7 摘录 1 行、全上限摘录 3 行且 `scheduleRows` 60；用例 5、6、10 的 `result` 恰为五键；面板披露文案与上述键一致（组件测试）；夹带 `result`、多余键、跨字段问题 → 400，且 `adapter.calls` 为空 | HTTP 测试 | Linux CI | 新增 `ai-interpret-fa-s54*.test.ts` |
| 5 | 演示回答：样例中英都引用 §演示回答 的六个金额；用例 4 含 2723.25；用例 5 说明没有权益成分、相当于普通债券；用例 10 说明拆分不成立并列出要检查的输入，且不含“普通债券”（en “ordinary bond”）；用例 12 说明没有利息分录；用例 8、9 的回答不含“每期”“各期都”（en “every period”“each period”）之类全称断言；教学关时无“会计原理”。D990 长度表含样例、用例 4、5、8 与全上限 × 中英 × 教学开 / 关，每条 ≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查：财务会计用例在 FA-18 之后只用键盘打开 FA-19，显示 91,830.26 与 94,818.69；✦ 引用“12988.43”与“94818.69”，并满足 PANEL-01；真实 Chrome 390 px 无横溢，表在自身框内横滚；用例 ≤ 90 s；慢测与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 财务会计走查慢测 |
| 8 | 教材契约：新路由被接受；`GET /api/v1/demo/textbook` 严格解析，34 项，末项 FA-19 | 契约 + HTTP | Linux CI | 既有测试追加 |
| 9 | 写死计数（D1022 ④）：现状表逐处更新；PR 贴命令 A（空）与命令 B（每个测试文件至少一行）在 head 上的输出；合并前本地跑 `companies-textbook-gui.slow`、`textbook-walkthrough-fa-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test`，贴结果 | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：按下文“预期 bundle 增长”；PR 列出首屏新增的全部源码行 | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3，并逐行走查“状态转换”表；回执写 40 位 head、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（main `997123a` 实测：A 现在命中各处旧值，B 现在为空；命令 B 不含 `toHaveLength(34)` 之外的无关命中）：

```sh
# A：旧计数与旧末项应全部消失
git grep -n -F -e "all thirty-three samples" -e "FAMA-09: thirty-three samples" -e "toHaveLength(33);" -e "1 + 33);" -e "9 + 24" -e "FA-17, FA-18, FA-2" -e "FAMA-11..36" -e 'FA-17 FA-18";' -e '"#/expected-credit-loss?sample=FA-18"' -- packages/infra/test/http packages/web/test/ledger-ratio-analysis-page.test.tsx
# B：新计数、末项准确跳转、固定顺序、tail 末项、标题与侧栏
git grep -n -F -e "thirty-four samples" -e "toHaveLength(34)" -e "1 + 34" -e "9 + 25" -e "FA-18, FA-19, FA-2" -e "FAMA-11..37" -e '"#/bond-payable?sample=FA-19"' -e '"#/bond-payable?company=TB01&sample=FA-19"' -e 'FA-18 FA-19";' -e '["FA-19", "/bond-payable"]' -e "shell.bondPayable" -- packages/infra/test packages/web/test
```

- 若命令 A 命中与样例数无关的断言，须保留并在 PR 逐行说明；不得为让命令 A 为空而改无关断言。`docs/user` 不进命令 A。

## 性能考虑

- 计算是一次 `remainingValues`（至多 60 期）加至多 60 行整数运算。组件测试在全上限下断言一次计算 ≤ 50 ms（Linux CI）。超出停下报 PO，不得改用浮点（D11）。
- 表至多 60 行，只渲染到第 c 行。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项 ≤ +130 B（以 FAMA-36 实测 +124 B 为参照；本任务书自身的预算，不援引 D1075）；绝对上限 154,700 B，不调高（D1058 ③）；超出即停下报 TL |
| 受影响路由 | 新路由 `src/financial-instruments/BondPayable.tsx` 合计 ≤ 21,300 B；公司页 ≤ +128 B。FIN-1 旧路由若因复用纯函数增长，按 D1063（每路由 ≤ +500 B，源码 diff 只改 import 路径），附 raw / gzip 拆分；其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 面板 ≤ +450 B（只追加文案，D1052）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册、导航数据、路由表各一项，`ui/labels.ts` 中英各一条导航文案。

## 可读性

- **输入**：一块“债券”（面值、票面利率、期数、发行价款），一块“拆分依据”（市场利率，旁注“不附转换权的类似债券”），一块“转股”（转股期、股本面值）。
- **结果**：三块按因果排列：
  1. **拆分**：负债成分 → 权益成分 → 初始利息调整（文字标“借方 / 贷方”）；
  2. **摊销**：逐期表，列顺序 期 → 期初摊余成本 → 利息费用 → 票面利息 → 利息调整摊销 → 期末摊余成本；表下一句“利息费用按期初摊余成本 × 市场利率，不是票面利率”；
  3. **转股**：转股时摊余成本 → 剩余利息调整 → 股本 → 资本公积，并给出转股分录。
- **教学模式开启时**：说明普通应付债券与 FA-15 互为镜像；说明转股时为什么权益成分也要结转。关时不显示。
- **展示**：数字右对齐、千分位；借贷方向用文字，不只靠颜色；表在自身框内横滚，首列固定；390 px 时输入块上下排列。
- **代码**：
  - 具名函数（拆分、逐期表、转股、拒绝、分录、摘录、展示），每个 ≤ 80 行、嵌套 ≤ 3；
  - 新文件各 ≤ 250 行；
  - PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要（界面）。中、英样例各一张；用例 4、5、11 各一张；AI 面板一张；红、绿主题各一张；390 px 一张。
- **迁移**：不加。

## 不在范围

- 普通应付债券单独成页（权益成分为 0 即是）；发行费用的分摊；分批或部分转股；赎回与回售；转股时应付未付利息。
- 利息资本化；外币可转债。
- 持仓台账与按期过账（FIN-SCOPE“以后再做”）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1077 | FAMA-37 / FIN-5 设计：<br>① 新页面 `/bond-payable`、样例 FA-19、范围 `bondPayable`，导航在债权投资减值之后；FIN-5 收窄为可转换公司债券发行方，普通应付债券作为权益成分为 0 的情形在教学说明中点出，不另设页面；<br>② 七个输入，沿用 FIN-1 字段问题码；`conversionPeriod` 超过期数为跨字段 `too_large`；<br>③ 负债成分 = 按市场利率对票面利息与面值折现（复用 FIN-1 `remainingValues`，不复制代码），权益成分 = 价款 − 负债成分；逐期表复用 `debtSchedule`，只显示到转股期；利息费用 = 期末 − 期初 + 票面利息，不倒挤；<br>④ 权益成分 ≤ 0 或股本 > 转股时摊余成本 + 权益成分时整组 `invalid`，恰五键；E = 0 说明为相当于普通债券，E < 0 说明为拆分不成立并提示检查输入，不当作普通债券；全部行为 0 的分录整笔省略；<br>⑤ ✦ 上下文为七项输入原文与 `result`；`result` 只发白名单字段与转股分录，摘录第 1、2 行与第 c 行，不另设面值、价款键；面板披露与实际发送的键一致；<br>⑥ 首屏 ≤ +130 B，新路由 ≤ 21,300 B；FIN-1 旧路由按 D1063；<br>⑦ 任务书带入口状态转换表；演示回答不得由摘录或合计推断逐期全称结论 | 产品 / 设计（PO 提议） | FIN-SCOPE D1054；FAMA-36 D1070；D1063；S54 D1076 |
