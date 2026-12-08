# FAMA-27 第十批教学样例：转移定价（MA-14，S47）

- Sprint：[S47](S47.md) 第 ② 项（D1011）。设计与并行规则见本文 D1017。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的基础章范围与 §2.1 的样例表。
- 基线：main `d05e2d6`（FAMA-26 #749/#750、AI-16 #747、WALK-SPLIT-01 #753 已合并；AI-17、SPLIT-INV-01 在途）。
- 打包基线：首屏 **假定** 153,672 B。这是 v0.33.0 发布说明由各 PR 正文推算的数（153,549 + 123，#747 ±0），不是重新测量。**本项第一次 bundle-measure 须在实际 base 上实测首屏**：
  - 不等于 153,672 B 时，在 PR 正文写出差额与来由；
  - 差额不能由已合并的 D454 项（AI-17，≤ ±10 B）解释时，停下报 TL，不按假定计算。
- 依赖：FAMA-26、WALK-SPLIT-01（均已合并）。不加迁移；实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

MA-13 讲了投资中心的考核口径会让经理拒绝对公司有利的项目。业绩评价章的下一步是**转移定价**：公司内两个利润中心之间互供产品，内部价格怎么定，决定各自报告的利润；价格定得不当，部门经理会拒绝一笔对公司整体有利的内部交易（目标不一致）。这一节用纯计算即可跑通，不需要用户决定。

所依教材（只记来源与章名）：
- OpenStax《Principles of Accounting, Volume 2》Ch. 9.4 “Describe the Effects of Various Decisions on Performance Evaluation of Responsibility Centers”（转移定价：市价、成本基础与协商价）；
- 人大《管理会计学》责任会计章（内部转移价格）；
- CPA《财务成本管理》责任会计 / 业绩评价章（内部转移价格的类型：市场价格、以成本为基础、协商价格）。

样例与对照用例的数字全部自编。

## 现状（main `d05e2d6`）

- 教学样例 23 个（FA-1..FA-10、MA-1..MA-13）。管理会计走查慢测已拆出：`infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`（173 行）。用例 “management accounting with the mouse: MA-1 to MA-13 (en, green)”，上限 90 s，最后一步是 `samples.walkMa13(page, writes, list)`。
- 管理会计目录 `core/src/textbook/catalogue-ma.ts` 最后一项为 MA-13。教材契约路由枚举在两处：`core/src/contracts/demo-textbook.ts` 的 `textbookSampleSchema.route` 与 `core/src/textbook/catalogue.ts` 的 `TextbookRoute`。
- 路由与导航数据在 `web/src/app/`。MA-13 的位置：`navigation.ts:87`（`shell.investmentCenter`）、`routes.ts`、`lazy-pages.ts`。
- 解读范围：S46 合并后 30 个（`core/src/contracts/ai-interpret.ts`，最后追加 `investmentCenter`）；AI-17 在途追加 `tradeQuote`。
- 页面与计算器先例：MA-13。
  - core：`contracts/investment-center.ts`、`contracts/investment-center-figures.ts`、`application/ai-interpret-scopes/investment-center.ts`、`textbook/ma13-investment-center.ts`、`textbook/figures-ma13.ts`；
  - web：`management/InvestmentCenter.tsx` 与 `investment-center-*.ts(x)`；
  - infra：`demo-ai-investment-center.ts`。
- 共用工具：`core/src/contracts/exact-decimal.ts` 的 `roundedUnits`（半分远离零）与 `fixed`（零不带负号）；新计算直接复用，不另写舍入。
- **全仓写死的样例数**（见验收 9；#750 的教训：PR 的 verify 不跑慢测，合并后 Full 才暴露）：

  | 位置 | 现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts:125`（标题 “twenty-three”）、`:130` `toHaveLength(23)` | 23 | 24 |
  | `infra/test/http/companies-textbook-gui.slow.test.ts:139`（标题列出样例）、`:152` `1 + 23`、`:154–156` 最后一行为 MA-13 | 23 / MA-13 | 24 / MA-14 |
  | `web/test/ledger-ratio-analysis-page.test.tsx:37`（注释 “9 + 14 = 23 links”）、`:83` `toHaveLength(23)` | 23 | 24 |
  | `infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts:140` 标题 “MA-1 to MA-13” | MA-13 | MA-14 |
  | `web/test/App.test.tsx:417`、`:461` 侧栏序列（`shell.investmentCenter` 之后） | — | 追加 `shell.transferPricing` |
  | `docs/user/teaching-samples.md:49`、`:51`（目录行数与“打开”列表）及样例表 | 23 | 24 |
  | `docs/user/management-accounting.md:104`、`docs/user/ui-guide.md:163`（“该组现有 / 共 13 个链接”） | 13 | 14（新增一段，旧段保留其版本口径） |
  | `docs/user/ui-guide.md:165`（v0.33 段“教学样例目录 23 行”） | 23 | 不改（历史口径）；在 S47 段新增“教学样例目录 24 行，新增 MA-14” |
  | `docs/user/teaching-samples.md:49`（“S46 起样例共 23 个”） | 23 | 不改（历史口径）；其后新增“S47 起样例共 24 个”一条 |

  `packages/infra/bench/trade-http.test.ts` 中的 23 与样例无关，不改。

## 设计（D1017）

- 新页面 `/management/transfer-pricing`（`web/src/management/TransferPricing.tsx`）。
  - 名称：“转移定价：市价、成本加成与协商区间”（en “Transfer pricing: market, cost-plus and negotiated range”）。
  - 导航短键 `shell.transferPricing`，放“管理会计”组、投资中心业绩评价之后。
  - `?sample=MA-14` 预填深链；预填只作初始状态，读取一次后从地址去掉（同 MA-13）。
- **页面一句话**：“转移价格只在两个部门之间分配利润，不改变公司整体利润；价格落在最低价与最高价之间，双方才都愿意交易。”
- **假设**（页面注明）：
  - 卖方部门（供货方）有外部市场，可按市价对外销售；
  - 买方部门可按“外购价”从外部买入同样的产品；
  - 固定成本短期不变，不计入增量；
  - 内部转移的数量为固定的 `quantity`，全部或全不转移；
  - 卖方在剩余产能内供货不影响对外销售；超出剩余产能的部分须让出等量对外销售。
- **输入**（全部为整组字段，无行）：

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `quantity` | 内部转移数量 | 整数 1 ≤ x ≤ 1,000,000,000 |
  | `idleCapacity` | 卖方剩余产能 | 整数 0 ≤ x ≤ 1,000,000,000（可大于转移数量） |
  | `marketPrice` | 卖方对外市价（单价） | 0 < x ≤ 1,000,000,000，最多 2 位小数 |
  | `variableCost` | 卖方单位变动成本 | 0 ≤ x ≤ 1,000,000,000，最多 2 位小数 |
  | `fixedCostPerUnit` | 卖方单位固定成本（只用于成本加成） | 0 ≤ x ≤ 1,000,000,000，最多 2 位小数 |
  | `markupRate` | 成本加成率（%） | 0 ≤ x ≤ 1,000，最多 2 位小数 |
  | `buyerOutsidePrice` | 买方外购价（单价） | 0 < x ≤ 1,000,000,000，最多 2 位小数 |

  无整组规则：每个字段合规即可计算，结果总是有效。
- **计算**（纯函数 `calculateTransferPricing`，与 schema 同在新 `core/src/contracts/transfer-pricing.ts`）：全部按**精确有理数**运算（BigInt 分子分母，不用浮点），只在输出时舍入。记 Q = 数量，MP = 市价，VC = 变动成本，F = 单位固定成本，m = 加成率，P = 买方外购价。
  - 让出的对外销量 `displacedUnits` = max(0, Q − 剩余产能)；
  - 单位机会成本 `opportunityCostPerUnit` = max(0, MP − VC) × displacedUnits / Q（只有 MP > VC 时让出外销才有损失）；
  - **最低价**（卖方）`minimumPrice` = VC + 单位机会成本；**最高价**（买方）`maximumPrice` = P；
  - 区间存在 `rangeExists` 当且仅当 最低价 ≤ 最高价（相等也存在）；
  - **公司整体利润变化** `companyGain` = Q × (最高价 − 最低价)。它与转移价无关（买方省下的外购支出 Q × P，减卖方增加的变动成本 Q × VC 与让出外销的边际贡献）。
  - **两层输出**：
    - **精确层**：`transferPricingExact(inputs)` 返回全部量的精确有理数（BigInt 分子 / 分母）和布尔决定，从 `transfer-pricing.ts` 导出，只供单元测试和格式化使用；
    - **公开层**：`calculateTransferPricing(inputs)` 把精确层格式化为下面的“结果 JSON”（2 位字符串、`effect`、决定），是页面、HTTP 与解读上下文唯一使用的结果；
    - 解读上下文不因单元测试增加任何字段（不发分数、不发未舍入值）。
  - 三种口径的转移价 TP：
    - 市价 `market` = MP；
    - 成本加成 `costPlus` = (VC + F) × (1 + m / 100)，即全部成本加成；
    - 协商价 `negotiated` = (最低价 + 最高价) / 2，精确保留，只在区间存在时有，否则整项为 `null`。
  - 对每种口径：
    - 卖方利润变化 `sellerGain` = Q × TP − Q × VC − displacedUnits × max(0, MP − VC)；
    - 买方利润变化 `buyerGain` = Q × (P − TP)；
    - 恒等式 sellerGain + buyerGain = companyGain：单元测试在**精确层**对每个用例、每种口径断言分数相等；公开层的 2 位字符串不要求满足（用例 8 即不满足）。
  - **决定**（一律用精确值，不用展示值）：
    - 卖方接受 `sellerAccepts` ⇔ TP ≥ 最低价（相等接受，利润不变）；
    - 买方接受 `buyerAccepts` ⇔ TP ≤ 最高价（相等接受，利润不变）；
    - 发生转移 `transfers` ⇔ 双方都接受；
    - 目标不一致 `goalConflict` ⇔（companyGain > 0 且不转移）或（companyGain < 0 且转移）。companyGain 恰为 0 时一律不算冲突。
    - 按上面规则，转移要求 最低价 ≤ TP ≤ 最高价，因此 companyGain ≥ 0，“对公司不利却转移”不可能出现；单元测试把它作为不变式断言（对全部用例和边界组合），页面与演示不为它写文案。
  - **效果**：每个利润变化另给 `effect`：精确值 > 0 为 `"gain"`，= 0 为 `"zero"`，< 0 为 `"loss"`。页面与演示的措辞按 `effect`，不按展示值。
  - **展示舍入**：每个输出值由精确值独立舍入到 2 位，恰在半分时远离零（复用 `roundedUnits` / `fixed`：15.015 → 15.02，−0.015 → −0.02）；零不显示负号（−0.004 → “0.00”）。因此展示的卖方 + 买方可能与展示的公司整体差 0.01（用例 8）；页面与演示不得用展示值相乘或相减（用例 6、8）。
- **样例 MA-14**（自编）：数量 10,000，卖方剩余产能 6,000，市价 50.00，单位变动成本 30.00，单位固定成本 12.00，加成率 25.00 %，买方外购价 50.00。
  - 区间：让出外销 4,000 件；单位机会成本 (50.00 − 30.00) × 4,000 / 10,000 = 8.00；最低价 38.00，最高价 50.00，区间存在；公司整体 +120,000.00。

  | 口径 | 转移价 | 卖方利润 | 买方利润 | 卖方 | 买方 | 转移 | 目标不一致 |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | 市价 | 50.00 | +120,000.00 | 0.00（不变） | 接受 | 接受（等于最高价，利润不变） | 是 | 否 |
  | 成本加成 | 52.50 | +145,000.00 | −25,000.00 | 接受 | **拒绝** | 否 | **是** |
  | 协商价 | 44.00 | +60,000.00 | +60,000.00 | 接受 | 接受 | 是 | 否 |

  - 成本加成价 (30.00 + 12.00) × 1.25 = 52.50 高于买方外购价 50.00，买方经理会拒绝；而这笔转移让公司整体多赚 120,000.00，所以目标不一致。
  - 三种口径下卖方 + 买方均等于 120,000.00；转移价只决定利润在两个部门之间怎么分。
- **对照用例**（单元测试与场景测试的常数；除注明外与样例相同）：

  | 用例 | 改动 | 区间（最低 / 最高 / 协商 / 公司整体） | 市价 卖方 / 买方 / 转移 | 成本加成 卖方 / 买方 / 转移 | 协商 卖方 / 买方 | 冲突 |
  | --- | --- | --- | --- | --- | --- | --- |
  | 1 | 剩余产能 10,000 | 30.00 / 50.00 / 40.00 / +200,000.00 | +200,000.00 / 0.00 / 是 | +225,000.00 / −25,000.00 / 否 | +100,000.00 / +100,000.00 | 成本加成：是 |
  | 2 | 剩余产能 0 | 50.00 / 50.00 / 50.00 / 0.00 | 0.00 / 0.00 / 是（两方相等接受） | +25,000.00 / −25,000.00 / 否 | 0.00 / 0.00 | 否（公司整体为 0） |
  | 3 | 剩余产能 0，外购价 45.00 | 50.00 / 45.00 / —（无区间）/ −50,000.00 | 0.00 / −50,000.00 / 否 | +25,000.00 / −75,000.00 / 否 | `null` | 否 |
  | 4 | 加成率 10.00 % | 38.00 / 50.00 / 44.00 / +120,000.00 | 同样例 | 46.20：+82,000.00 / +38,000.00 / 是 | 同样例 | 否 |
  | 5 | 变动成本 55.00，剩余产能 0 | 55.00 / 50.00 / —（无区间）/ −50,000.00 | −50,000.00 / 0.00 / 否（卖方拒绝） | 83.75：+287,500.00 / −337,500.00 / 否 | `null` | 否 |

  - 用例 2：最低价与最高价相等，区间只有一个点；市价与协商价下卖方、买方与公司整体都为 0，页面写“不变”，不写“增加”。成本加成 52.50 下卖方 +25,000.00、买方 −25,000.00、公司整体 0.00，买方拒绝、不转移，但公司整体为 0，不算冲突。
  - 用例 3、5：无区间，公司整体为负；没有口径转移，不算冲突；协商价整项为 `null`，页面写“没有双方都能接受的价格”。用例 5 中 MP < VC，单位机会成本为 0（不是负数）。
  6. **精度（三分之一）**：数量 3，剩余产能 2，其余同样例。让出外销 1 件，单位机会成本精确 20/3，最低价精确 110/3，展示 36.67；协商价精确 130/3，展示 43.33；公司整体精确 40.00。协商价下卖方、买方各精确 20.00。若用展示的 43.33 × 3 = 129.99 算，会得到 19.99，单元测试断言精确值，页面不得用展示单价乘数量。成本加成 52.50：卖方 +47.50，买方 −7.50，不转移，冲突。
  7. **舍入掩盖差异，买方略减**：数量 1，剩余产能 1，市价 50.00，变动成本 30.00，固定成本 10.00，加成率 25.01 %，外购价 50.00。成本加成价精确 50.004，展示 50.00；买方利润精确 −0.004，展示 “0.00”（不带负号），`effect` 为 `"loss"`，**拒绝**；卖方精确 20.004，展示 20.00。公司整体 +20.00，成本加成不转移 → **冲突**。市价 50.00：卖方 +20.00，买方 0.00（`"zero"`，相等接受），转移。协商价 40.00：+10.00 / +10.00。
  7b. **舍入掩盖差异，买方略增**：同 7 但加成率 24.99 %。成本加成价精确 49.996，展示 50.00；买方精确 +0.004，展示 0.00，`effect` 为 `"gain"`，接受；卖方精确 19.996，展示 20.00；转移，无冲突。
  8. **半分与展示差 0.01**：数量 1，剩余产能 1，市价 20.00，变动成本 10.01，固定成本 0.00，加成率 50.00 %，外购价 15.00。
     - 最低价 10.01，最高价 15.00，公司整体 +4.99。
     - 成本加成价精确 15.015，展示 15.02（远离零）；买方精确 −0.015，展示 −0.02，拒绝；卖方精确 5.005，展示 5.01；不转移 → 冲突。
     - 协商价精确 12.505，展示 12.51；卖方、买方各精确 2.495，各展示 2.50；两者展示之和 5.00 比展示的公司整体 4.99 多 0.01（独立舍入的结果，页面三格各显示各自舍入值）。
     - 市价 20.00：卖方 +9.99 接受，买方 −5.00 拒绝，不转移 → 冲突。
- **结果 JSON**（解读上下文 `result`；金额、价格为 2 位小数字符串，`displacedUnits` 为整数字符串）：

  ```json
  {
    "range": { "displacedUnits": "4000", "opportunityCostPerUnit": "8.00",
               "minimumPrice": "38.00", "maximumPrice": "50.00", "exists": true,
               "companyGain": "120000.00", "companyEffect": "gain" },
    "market": { "price": "50.00", "sellerGain": "120000.00", "sellerEffect": "gain",
                "buyerGain": "0.00", "buyerEffect": "zero", "sellerAccepts": true,
                "buyerAccepts": true, "transfers": true, "goalConflict": false },
    "costPlus": { "price": "52.50", "sellerGain": "145000.00", "sellerEffect": "gain",
                  "buyerGain": "-25000.00", "buyerEffect": "loss", "sellerAccepts": true,
                  "buyerAccepts": false, "transfers": false, "goalConflict": true },
    "negotiated": { "price": "44.00", "sellerGain": "60000.00", "sellerEffect": "gain",
                    "buyerGain": "60000.00", "buyerEffect": "gain", "sellerAccepts": true,
                    "buyerAccepts": true, "transfers": true, "goalConflict": false }
  }
  ```

  无区间时 `negotiated` 为 `null`，其余键不变。键名与顺序以此为准，三种口径对象的键集合相同。
- **演示回答**（`infra/src/demo-ai-transfer-pricing.ts`）：
  - 样例：引用“38.00”“50.00”“120000.00”“52.50”，说明买方拒绝成本加成价、目标不一致，以及转移价只分配利润、不改变公司整体。
  - 无区间（用例 3、5）：说明没有双方都能接受的价格，不转移对公司有利。
  - 公司整体为 0（用例 2）：说明公司整体利润不变。
  - 措辞按 `effect`：`"zero"` 写“不变”；展示为 0.00 而 `effect` 非 `"zero"` 时写“按未舍入值略增 / 略减”。
  - 教学模式开启时说明“利润中心”“转移价格”“最低价 = 单位变动成本 + 单位机会成本”“最高价 = 买方外购价”，以及全部成本加成可能定在区间之外的原因；并与 MA-13 的目标不一致对照。
- **解读范围** `transferPricing`：
  - 请求 `{ kind: "transferPricing", inputs }`，服务端用同一纯函数重算；请求夹带 `result`、缺键或多余键、任一字段不合规 → 400。
  - 上下文顶层键严格为协议键 `scope` / `teaching` / `language` 加业务键 `inputs`（7 个键，原样）与 `result`（上面的 JSON）。
  - 不发送：公司名称与编号、科目、凭证、任何台账数据、样例编号。
  - 无整组规则，`refusal` 恒为 `undefined`；`rows` 恒为 1。
  - 指令文本只陈述计算所示内容，同 `investmentCenterInstructions` 的写法；写明“展示值不必相加到分，不用展示值相减”。

**工具输入边界**（D900）：
- 字段规则 `transferPricingFieldIssue`（逐字段）在页面、核心 schema、HTTP 三层共用。请求体为固定字段，多余字段 → 400。
- 每个边界三层各测 N 与 N+1：
  - 数量 1 与 0、上限与上限加 1、整数与 1.5；
  - 剩余产能 0 与 −1、上限与上限加 1；
  - 市价、外购价 0.01 与 0、上限与上限加 0.01；
  - 变动成本、固定成本 0 与 −0.01、上限与上限加 0.01；
  - 加成率 0 与 −0.01、1,000 与 1,000.01；
  - 2 与 3 位小数。
- 全部字段取上限时不溢出、不丢精度（单元测试）。

## 冲突域

- core：
  - 新 `contracts/transfer-pricing.ts`（如超 250 行，展示部分拆 `transfer-pricing-figures.ts`，同 MA-13）；
  - `core/package.json` 子路径与边界数据模块（只追加 `@erp/core/contracts/transfer-pricing` 的 `coreEntries` 与 `applicationContracts` 两行），`core/test/package-exports.test.ts` 追加一项；
  - 新 `application/ai-interpret-scopes/transfer-pricing.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `transferPricing`）、OpenAPI（只追加）；
  - `textbook/`：新 `ma14-transfer-pricing.ts`、`figures-ma14.ts`，`catalogue-ma.ts`、`index.ts` 各追加一项；
  - **教材契约**：`demo-textbook.ts` 路由枚举与 `TextbookRoute` 各追加 `/management/transfer-pricing`。本 Sprint 唯一修改者。
- infra：
  - 新演示模板 `demo-ai-transfer-pricing.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；
  - 新 `infra/test/http/ai-interpret-ma-s47.test.ts`；
  - 新 `infra/test/support/textbook-walkthrough-ma14.ts`，`textbook-walkthrough-samples.ts` 追加一行 `walkMa14`；
  - 管理会计走查慢测：在 `walkMa13` 之后加一次 `samples.walkMa14(page, writes, list)`，标题改为 “MA-1 to MA-14”。本 Sprint 唯一修改者；财务会计走查慢测不碰。
  - 现状表列出的写死样例数所在测试文件（只改计数、标题与最后一行断言）。
- web：
  - 新 `management/TransferPricing.tsx`、`transfer-pricing-*.ts(x)`、`use-transfer-pricing.ts`、`transfer-pricing.css`；
  - `web/src/app/` 三个数据模块与 `ui/labels.ts`（只按“首屏”条款追加）；本 Sprint 唯一修改者；
  - `web/test/App.test.tsx` 侧栏序列（只追加一项）；解读文案（只追加）。
- docs：`docs/user/teaching-samples.md`、`management-accounting.md`、`ui-guide.md` 按现状表更新；[FAMA 教学场景](FAMA-teaching-scenarios.md) §2.1 的 MA-14 行“系统现状”改为已交付（实现 PR 内）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- **不碰**：
  - AI-17 的专属文件与它列入冲突域的共用非追加位置：`web/src/trade-quotes/`、`tradeQuote` 范围、`AiContextService` 时钟注入、`ScopeEntry.read` 签名、`readInterpretContext`、`services.ts`、`aiHttpFixture`。本项的 `read(_repo, input)` 不用时钟，与 AI-17 的可选第三参数兼容；
  - SPLIT-INV-01：`web/src/trade-invoices/`；
  - `App.tsx`、其他计算器页面与其契约（含 `investment-center*`）、`ai-interpret.css` 与面板组件、迁移；
  - AI-16 的订单文件：`web/src/trade-orders/`、`tradeOrder` 范围与其解读模板、`web/src/ai-handoff.ts` 及 trade-documents 相关代码。与本项共用的只有下一条列出的只追加文件。
- 与 AI-17 共同的只追加文件：范围枚举、解读登记、`ai-interpret-instructions.ts`、`contracts/ai-interpret.ts`、`contracts/ai-interpret-request.ts`、OpenAPI、演示分派、D990 长度表、解读文案、`test-shard-weights.json`、边界数据模块。后合并者 rebase 后只解决追加行冲突；按 D1010 ③，有冲突解决的 rebase 不走简化复审。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | MA-14 手算常数（公开层 `calculateTransferPricing` 的 2 位字符串、`effect` 与决定）：样例三种口径每格与区间；对照用例 1–5 每个键（含用例 2 区间为一点、市价与协商价三方为 0、成本加成卖 +25,000.00 / 买 −25,000.00 / 公司 0.00 且不冲突，用例 3、5 `negotiated` 为 `null`，用例 5 机会成本为 0）；精确层 `transferPricingExact`：每个用例、每种口径 sellerGain + buyerGain 与 companyGain 分数相等；“companyGain < 0 且转移”在全部用例与边界组合中不出现 | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/transfer-pricing.test.ts`、`infra/test/scenarios/textbook/ma14-transfer-pricing.test.ts` |
| 2 | 精度与边界（精确层断言分数，公开层断言 2 位字符串与 `effect`，分别写）：<br>• 用例 6：精确层最低价 110/3、协商价 130/3、协商价下卖方与买方各 20；公开层 36.67、43.33、20.00 / 20.00；<br>• 用例 7：精确层买方 −1/250；公开层 “0.00”（无负号）、`effect` 为 `"loss"`、拒绝、冲突；<br>• 用例 7b：精确层 +1/250；公开层 “0.00”、`effect` 为 `"gain"`、接受；<br>• 用例 8：精确层 15.015、−0.015、2.495 且恒等式成立；公开层 15.02、−0.02、2.50，两方公开值之和比公开的公司整体多 0.01；<br>• 全部字段取上限不溢出、不丢精度；<br>• 字段边界 N / N+1 三层 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=MA-14` 预填，显示区间（最低价、最高价、公司整体）与三种口径对照表（转移价、卖方、买方、决定）；<br>• 决定用文字加图标（接受 / 拒绝 / 转移 / 目标不一致），不只靠颜色；<br>• 样例与用例 3、6、7、7b、8 的每格等于 AC1、AC2 公开层的同一组手算值（组件测试逐格断言，不经 HTTP）；<br>• 措辞按“可读性”的判据：样例市价行买方写“不变”且不含“增加”；用例 7 成本加成行不出现 “50.00 > 50.00”，而写“按未舍入值高于”；用例 7b 写“按未舍入值略增”且不含“不变”；用例 2 市价与协商价行三方写“不变”，成本加成行卖方写“增加”、买方写“减少”、公司整体写“不变”且不显示冲突说明；用例 3 协商价行写“没有双方都能接受的价格”；<br>• 冲突说明只在 `goalConflict` 为真的口径下显示；<br>• 字段错误显示在字段旁，由 `role="alert"` 朗读；<br>• 只用键盘可完成全部输入；<br>• 中英、红绿；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/transfer-pricing.test.tsx`（如超 250 行，按 MA-13 拆 `-ties`、`-keys`） |
| 4 | 解读：服务端上下文 `result` 与样例 JSON 逐键、逐值相等；上下文顶层键集合严格等于 `scope`、`teaching`、`language`、`inputs`、`result`，`inputs` 严格为 7 个键；用例 3 时 `negotiated` 为 `null`；请求夹带 `result` 400；多余或缺少字段 400。本项只验证服务端序列化结果；页面每格由 AC3 组件测试按同一组手算值验证 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-ma-s47.test.ts` |
| 5 | 演示回答引用“38.00”“50.00”“120000.00”“52.50”并说明买方拒绝与目标不一致（中英各一）；用例 2 说明公司整体不变；用例 3 说明无可接受价格；用例 7b 写“略增”、不写“不变”；教学模式关闭时无“会计原理”；D990 长度表含 `transferPricing` 的样例、全部对照用例与最坏上下文（全部字段取上下限、市价与成本加成都冲突的分支，如用例 8；协商价按定义不会冲突）× 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：管理会计用例在 MA-13 之后从公司页清单用鼠标打开 MA-14，页面显示 38.00、52.50、120,000.00 与成本加成行“目标不一致”；✦ 解读引用“52.50”并满足 PANEL-01 统一判据；真实 Chrome 390 px：页面无横溢，对照表在自身框内横向滚动、首列固定；管理会计用例 ≤ 90 s；慢测文件与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 现有管理会计走查慢测 |
| 8 | 教材契约：新路由被接受、枚举外路由被拒绝；`GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 24 项，最后一项为 MA-14 | 契约测试 + HTTP 测试 | Linux CI | 既有契约与目录测试追加 |
| 9 | **写死的样例数**：<br>• 现状表每一处按“改为”更新；<br>• 反向：PR 正文贴出表下命令 A 在 head 上的输出，应为空；<br>• 正向：贴出命令 B 的输出，现状表的每个测试文件至少命中一行：目录总数 24（`demo-textbook`、`companies-textbook-gui.slow`、`ledger-ratio-analysis-page`）、末项 MA-14 的准确跳转 `#/management/transfer-pricing?…sample=MA-14`（`companies-textbook-gui.slow`、`ledger-ratio-analysis-page`）、标题 “MA-1 to MA-14”（走查慢测）、侧栏序列中的 `shell.transferPricing`（`App.test`）；<br>• verify 不跑慢测，因此合并前在 head 上本地跑并贴结果：`companies-textbook-gui.slow`、`textbook-walkthrough-ma-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test` | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：<br>• 第一次 bundle-measure 实测 base 首屏，按“基线”条款处置；<br>• 单项按本 PR 实际 base → head，按下表；<br>• PR 正文列出首屏新增的全部源码行；<br>• 每个待合并 head（含每次 rebase）首屏绝对值 ≤ 153,832 B（D1017） | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（可直接复制；固定字符串，不用正则交替）：

```sh
# A：旧计数应全部消失
git grep -n -F -e "twenty-three" -e "toHaveLength(23)" -e "1 + 23" -e "MA-1 to MA-13" -e "9 + 14" -- packages
# B：新计数、末项准确跳转与标题
git grep -n -F -e "twenty-four" -e "toHaveLength(24)" -e "1 + 24" -e "MA-1 to MA-14" -e "transfer-pricing?" -e "shell.transferPricing" -- packages/infra/test packages/web/test
```

`docs/user` 不进命令 A：其中按版本保留的历史计数（现状表标“不改”的两行）是有意保留的。

## 性能考虑

纯计算，固定 7 个输入，常数次 BigInt 运算；无数据库读取。解读沿用通用 Bench，不另设。走查多一步；管理会计用例 MA-1..13 在 QA 实测约 7.8 s，离 90 s 上限远。若超过 90 s，停下报 PO，不拆用例、不放宽（D11）。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏（假定 base 153,672 B） | ≤ +150 B（按本 PR 实际 base）；绝对值 ≤ 153,832 B（D1017） |
| 受影响路由 | • 新路由 `src/management/TransferPricing.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +128 B（教材契约一个新路由）；<br>• 其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板 ≤ +400 B（本 PR 单项额度，D1013）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项、`ui/labels.ts` 中英各一条导航文案。首屏不得新增其他 import，不得引用 `core` 契约的值。
- 其他路由或共享块出现非零时，按 D1000 先例停下报 TL。
- 不得为凑预算缩短可见文案或删除无障碍属性；超出即停下报 TL。

## 可读性

- 页面上方一句话（见“设计”）；输入分“卖方部门”（数量、剩余产能、市价、变动成本、固定成本、加成率）与“买方部门”（外购价）两组，字段旁写口径（如“剩余产能：不影响对外销售即可多生产的数量”）。
- 区间块三行：最低价（“单位变动成本 30.00 + 单位机会成本 8.00”）、最高价（“买方外购价”）、公司整体利润变化。无区间时写“最低价 55.00 高于最高价 50.00，没有双方都能接受的价格”。
- 对照表行序固定：市价、成本加成、协商价；列：转移价、卖方利润变化、买方利润变化、卖方、买方、结果。
- **比较措辞判据**（吸取 #749；英文同构）：
  1. 决定用精确值。
  2. 两边展示值不同：写展示值与比较符号，如“52.50 > 最高价 50.00，拒绝”。
  3. 两边精确相等：写“等于最低价 / 最高价，利润不变，接受”，不写“增加”或比较符号。
  4. 两边精确不等但展示值相同：写“按未舍入值高于 / 低于最高价 50.00，拒绝 / 接受”，不显示比较符号，不显示假不等式（如 “50.00 > 50.00”）。
- **利润变化措辞判据**（按 `effect`）：
  - `"gain"` 写“增加”；`"loss"` 写“减少”；`"zero"` 写“不变”。
  - 展示为 0.00 但 `effect` 不是 `"zero"` 时，写“按未舍入值略增 / 略减”。
  - 零不带负号；正数带 “+”。
- **冲突说明**（只在该口径 `goalConflict` 为真时显示，⚠ 加文字）：“目标不一致：这笔转移让公司整体利润增加 120,000.00，但按成本加成价 52.50，买方利润减少 25,000.00，买方经理会拒绝。”卖方拒绝时同构替换主语与数字。句中利润变化同样按 `effect` 措辞：用例 7 写“买方利润按未舍入值略减”，不写“减少 0.00”。
- 教学模式开启时，“会计原理”说明最低价与最高价的来历、三种口径的优缺点（市价客观但未必存在；全部成本加成可能高于外购价；协商价需要双方信息），并与 MA-13 对照。
- 数字右对齐、千分位；390 px 下对照表横向滚动、首列固定。
- 代码：计算拆成具名函数（区间、单个口径、决定、效果、展示舍入），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张样例结果；用例 3 无区间一张；用例 7 舍入掩盖差异一张；字段错误一张；AI 解读面板一张；红绿主题各一张；390 px 一张。

**迁移**：不加。

## 不在范围

- 双重定价、以标准成本为基础的转移价、跨国转移定价与税务影响：后续练习，另立候选。
- 部分转移（数量可变、按价格选择最优数量）：本页数量固定，全部或全不转移。
- 从总账或库存自动取数、生成内部往来凭证：本页是计算器。
- 经济增加值（EVA）、平衡计分卡：业绩评价章的其他练习。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1017 | FAMA-27 MA-14 转移定价设计与 S47 首屏口径：新页面 `/management/transfer-pricing` 与 ✦ 范围 `transferPricing`（7 个输入，服务端重算，上下文顶层严格为 `scope`/`teaching`/`language`/`inputs`/`result`，不发公司、科目与台账）；最低价 = 单位变动成本 + 单位机会成本（让出外销的边际贡献按转移数量分摊），最高价 = 买方外购价，公司整体 = 数量 × (最高价 − 最低价) 与转移价无关；市价、全部成本加成、协商价（区间中点，无区间为 `null`）；卖方 TP ≥ 最低价、买方 TP ≤ 最高价即接受（相等接受且写“不变”），双方接受才转移，公司整体 > 0 而不转移即目标不一致，公司整体为 0 不算冲突，“对公司不利却转移”不可能并作不变式断言；决定与措辞一律按精确值与 `effect`，舍入掩盖差异时写“按未舍入值”且不显示比较符号；样例与对照用例 1–8 为手算常数；全仓写死的样例数 23 → 24 逐处列出，合并前本地跑慢测；教材契约、`web/src/app/` 数据模块与管理会计走查慢测本 Sprint 归本项独占；首屏单项 ≤ +150 B，绝对值 ≤ 153,832 B（= v0.33.0 推算值 153,672 + AI-17 的 D454 余量 10 + 本项 150），第一次实测 base 与假定不符且不能由 D454 项解释时停下报 TL；需要独立 QA | 设计 | 本文；FAMA-26 D1007 先例；S47 D1011、D1013；#749、#750 评审 |
