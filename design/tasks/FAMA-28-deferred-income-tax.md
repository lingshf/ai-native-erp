# FAMA-28 第十一批教学样例：所得税费用与递延所得税（FA-11，S48）

- Sprint：[S48](S48.md) 第 ⓪ 项（D1024）。设计见本文 D1025，并行与首屏规则见 S48 D1027。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的范围（本项把“递延所得税”从“以后再做”中提出）与 §2.1 的样例表。
- 基线：main `704535a`（FAMA-27 #761、AI-18 #762 已合并；AI-19 可能并行）。
- 打包基线：首屏 **推算** 153,794 B（#762 正文实测其 base 为 153,794 B，AI-18 满足 D454），不是在 `704535a` 上重新测量。**本项第一次 bundle-measure 须在实际 base 上实测首屏**：
  - 不等于 153,794 B 时，在 PR 正文写出差额与来由；
  - 差额不能由已合并的 D454 项（AI-19，≤ ±10 B）解释时，停下报 TL，不按推算计算。
- 依赖：FAMA-27（已合并）。不加迁移；实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

FA-1..FA-10 已经从会计循环一路走到利润分配，但利润表上“利润总额 → 所得税费用 → 净利润”这一步没有样例：学员看不到会计利润与应纳税所得额为什么不同，也看不到“所得税费用 ≠ 应交所得税”的原因。递延所得税是 CPA《会计》所得税章的核心，用纯计算即可跑通（S48 D1024 的建议）。

所依教材（只记来源与章名）：
- OpenStax《Principles of Accounting, Volume 1》所得税相关节（会计与税法差异、递延所得税）；
- CPA《会计》所得税章（资产负债表债务法：计税基础、暂时性差异、递延所得税资产与负债、所得税费用）；
- 初级《初级会计实务》利润章（所得税费用 = 当期所得税 + 递延所得税）。

样例与对照用例的数字全部自编。

## 现状（main `704535a`）

- 教学样例 24 个（FA-1..FA-10、MA-1..MA-14）。财务会计走查慢测 `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`（38 行），用例 “financial accounting with the keyboard only: FA-1, FA-3, FA-4, FA-5, FA-6, FA-7, FA-8, FA-9, FA-10, FA-2 (zh, red)”，上限 90 s，`samples.walkFa10(...)` 之后是 `fillFa2(...)`。
- 财务会计目录 `core/src/textbook/catalogue-fa.ts` 最后一项为 FA-10（`route: "/profit-appropriation"`）；`core/src/textbook/catalogue.ts` 的 `order` 数组末尾为 `"FA-10"`、`"MA-13"`、`"MA-14"`。教材契约路由枚举在两处：`core/src/contracts/demo-textbook.ts` 的 `textbookSampleSchema.route` 与 `catalogue.ts` 的 `TextbookRoute`。
- 侧栏“总账与结账”组（`web/src/app/navigation.ts`）8 个链接，最后一项 `/profit-appropriation`（`shell.profitAppropriation`）。
- 解读范围 33 个（`core/src/contracts/ai-interpret.ts`，S47 最后追加 `tradeInvoiceList`）。
- 页面与计算器先例：FA-10（同为总账与结账组的计算器，带分录预览）。
  - core：`contracts/profit-appropriation.ts`、`contracts/profit-appropriation-figures.ts`、`textbook/fa10-profit-appropriation.ts`（+`-contrasts.ts`）、`textbook/figures-fa10.ts`；
  - web：`equity/ProfitAppropriation.tsx`、`profit-appropriation-*.ts(x)`、`use-profit-appropriation.ts`、`profit-appropriation.css`；
  - infra：`demo-ai-profit-appropriation.ts`、`test/support/textbook-walkthrough-fa10.ts`。
  - 精确运算先例：MA-14 `contracts/transfer-pricing.ts`（BigInt 精确有理数，只在输出时舍入）。
- 共用工具：`core/src/contracts/exact-decimal.ts` 的 `roundedUnits`（半分远离零）与 `fixed`（零不带负号）；新计算直接复用，不另写舍入。
- **全仓写死的样例数与侧栏序列**：见验收 9，依据 D1022 ④。

  | 位置 | 现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts:126`（标题 “twenty-four”）、`:131` `toHaveLength(24)` | 24 | 25（“twenty-five”） |
  | `infra/test/http/companies-textbook-gui.slow.test.ts:139`（标题 “twenty-four … MA-14 from FAMA-11..27”）、`:152` `1 + 24`、`:154–159` 最后一行为 MA-14 及其 href | 24 / MA-14 | 25（标题追加 FA-11，“FAMA-11..28”）/ 最后一行 FA-11，href `#/deferred-tax?sample=FA-11` |
  | `web/test/ledger-ratio-analysis-page.test.tsx:37–38`（注释 “… MA-14 … 9 + 15 = 24 links”）、`:40–56` `changed` 映射、`:85` `toHaveLength(24)` | 24 | 25（注释 “9 + 16 = 25”，映射追加 `"FA-11": "#/deferred-tax?company=TB01&sample=FA-11"`；`unchanged` 的 9 不变） |
  | `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts:19` 标题 “… FA-10, FA-2” | FA-10 | “… FA-10, FA-11, FA-2” |
  | `web/test/App.test.tsx:398`、`:448` 侧栏序列（`shell.profitAppropriation` 之后） | — | 追加 `shell.deferredTax` |
  | `web/test/app-route-table-baseline.ts:90–91`（路由表）、`:227`（导航行） | — | 在 `/profit-appropriation` 之后各追加 `/deferred-tax` 一项 |
  | `docs/user/teaching-samples.md:50`（“S47 起样例共 24 个”） | 24 | 不改（历史口径）；其后新增“S48 起样例共 25 个”一条 |
  | `docs/user/teaching-samples.md:52`（“公司页有 24 行样例目录（FAMA-26 时是 23 行…）”）与样例表 | 24 | 25（括号内追加“FAMA-27 时是 24 行”）；样例表追加 FA-11 行 |
  | `docs/user/ui-guide.md:165`（S47 段“教学样例目录 24 行”） | 24 | 不改（历史口径）；新增 S48 段“教学样例目录 25 行，新增 FA-11；‘总账与结账’组新增‘所得税费用与递延所得税’” |
  | `docs/user/ledger.md` | — | 在“利润分配与留存收益（FA-10）”节之后新增 FA-11 一节 |

  `packages/infra/bench/` 中出现的 24、25 与样例无关，不改。

## 设计（D1025）

- 新页面 `/deferred-tax`（`web/src/income-tax/DeferredTax.tsx`）。
  - 名称：“所得税费用与递延所得税”（en “Income tax expense and deferred tax”）。
  - 导航短键 `shell.deferredTax`，放“总账与结账”组、利润分配与留存收益之后（该组变为 9 个链接）。
  - `?sample=FA-11` 预填深链；预填只作初始状态，读取一次后从地址去掉（同 FA-10）。
  - 边输入边算，没有“计算”按钮。页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“所得税费用 = 当期应交所得税 + 递延所得税；会计与税法对同一资产或负债的金额不同，差额在以后年度转回，所以先按税率确认为递延所得税资产或负债。”
- **假设**（页面注明）：
  - 资产负债表债务法；全年单一税率，期初与期末相同（税率变动不在范围）；
  - 可抵扣暂时性差异全部确认递延所得税资产（假定未来有足够的应纳税所得额）；
  - 递延所得税资产与负债按项目分别列示，不相互抵销；
  - 暂时性差异全部计入损益（不涉及计入所有者权益或企业合并的情形）；
  - 应纳税所得额为负（可抵扣亏损）时只提示，不计算亏损结转。
- **输入**：

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `taxRate` | 所得税税率（%） | 0.01 ≤ x ≤ 50.00，最多 2 位小数 |
  | `accountingProfit` | 利润总额（会计利润，亏损为负） | −999,999,999.99 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `nonDeductibleExpenses` | 不可扣除的费用（永久性差异，调增） | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `exemptIncome` | 免税收入（永久性差异，调减） | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `items` | 暂时性差异项目 | 1–5 行；每行 `item` 取枚举 `receivable`（应收账款）、`inventory`（存货）、`fixedAsset`（固定资产）、`tradingFinancialAsset`（交易性金融资产）为资产，`provision`（预计负债）为负债，行间 `item` 不得重复；`openingCarrying`、`openingTaxBase`、`closingCarrying`、`closingTaxBase` 各 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |

  整组规则只有一条：`item` 不重复（`duplicate_item`，显示在重复的那一行）。同 FA-10 的整组规则（D912）：每个字段合规而整组规则不满足时，解读返回 HTTP 200 与 `status: "invalid"`，不调用 AI；字段规则（含行数 1–5、未知 `item`）不合规才是 400。
- **计算**（纯函数 `calculateDeferredTax`，与 schema 同在新 `core/src/contracts/deferred-tax.ts`）：全部按**精确有理数**运算（BigInt，不用浮点），只在下面规定的位置舍入。记 r = 税率 / 100。
  - 每个项目期初、期末的**带符号应纳税暂时性差异** T：资产 T = 账面价值 − 计税基础；负债 T = 计税基础 − 账面价值。T > 0 为应纳税暂时性差异，T < 0 为可抵扣暂时性差异。
  - 每个项目期初、期末的余额：T > 0 时递延所得税负债 DTL = T × r；T < 0 时递延所得税资产 DTA = −T × r；T = 0 两者都为 0。**每个余额独立舍入到分**（半分远离零），之后一律用分值。项目之间不抵销。
  - 合计：期初 / 期末 DTA = 各项目 DTA 分值之和；DTL 同理；本期变动 ΔDTA、ΔDTL = 期末 − 期初。
  - 应纳税所得额 = 利润总额 + 不可扣除费用 − 免税收入 − Σ（期末 T − 期初 T）（精确，2 位小数）。
  - 应纳税所得额 < 0：`status: "taxLoss"`，只给各项目差异与应纳税所得额，不给税额与分录（见“结果 JSON”）。
  - 当期所得税 = 应纳税所得额 × r，**舍入到分**。
  - 递延所得税 = ΔDTL − ΔDTA（分值相减，不再舍入）；> 0 为 `"expense"`，< 0 为 `"benefit"`，= 0 为 `"zero"`。
  - 所得税费用 = 当期所得税 + 递延所得税（分值相加）；净利润 = 利润总额 − 所得税费用。
  - **税率核对**：理论所得税费用 = (利润总额 + 不可扣除费用 − 免税收入) × r，**精确保留**（至多 6 位小数）；舍入差 = 所得税费用 − 理论值。没有舍入时舍入差为 0，因为暂时性差异只影响“当期”与“递延”的划分，不影响合计。单元测试在精确层断言“未舍入的当期 + 未舍入的递延 = 理论值”恒成立。
  - 实际税负率 = 所得税费用 / 利润总额，百分数舍入到 2 位；利润总额 ≤ 0 时为 `null`（页面写“不适用”）。
  - **分录预览**（只预览，不记账）：金额非零的科目才出现，借贷方向按符号：
    - 所得税费用：> 0 借，< 0 贷；
    - 应交税费—应交所得税：当期所得税 > 0 贷；
    - 递延所得税资产：ΔDTA > 0 借，< 0 贷；
    - 递延所得税负债：ΔDTL > 0 贷，< 0 借。
    - 因为所得税费用由当期与递延的分值相加得出，借贷合计总是相等；单元测试对全部用例与边界组合断言。
  - **两层输出**（同 MA-14）：精确层 `deferredTaxExact(inputs)` 只供单元测试与格式化；公开层 `calculateDeferredTax(inputs)` 是页面、HTTP 与解读上下文唯一使用的结果。
- **样例 FA-11**（自编）：税率 25.00 %，利润总额 1,000,000.00，不可扣除费用 20,000.00（如税收滞纳金），免税收入 10,000.00（如国债利息）。

  | 项目 | 期初 账面 / 计税基础 / T | 期末 账面 / 计税基础 / T | 期末余额 | 本期变动 |
  | --- | --- | --- | --- | --- |
  | 应收账款（计提坏账准备） | 380,000.00 / 400,000.00 / −20,000.00 | 450,000.00 / 500,000.00 / −50,000.00 | DTA 12,500.00 | DTA +7,500.00 |
  | 固定资产（会计折旧慢于税法） | 800,000.00 / 760,000.00 / +40,000.00 | 700,000.00 / 600,000.00 / +100,000.00 | DTL 25,000.00 | DTL +15,000.00 |
  | 预计负债（产品质量保证） | 0.00 / 0.00 / 0.00 | 80,000.00 / 0.00 / −80,000.00 | DTA 20,000.00 | DTA +20,000.00 |
  | 交易性金融资产（公允价值上升） | 200,000.00 / 200,000.00 / 0.00 | 240,000.00 / 200,000.00 / +40,000.00 | DTL 10,000.00 | DTL +10,000.00 |

  - Σ（期末 T − 期初 T）= +10,000.00 − (+20,000.00) = −10,000.00；应纳税所得额 = 1,000,000.00 + 20,000.00 − 10,000.00 + 10,000.00 = 1,020,000.00；当期所得税 255,000.00。
  - DTA 5,000.00 → 32,500.00（+27,500.00）；DTL 10,000.00 → 35,000.00（+25,000.00）；递延所得税 25,000.00 − 27,500.00 = −2,500.00（`"benefit"`）。
  - 所得税费用 255,000.00 − 2,500.00 = 252,500.00；理论值 (1,000,000.00 + 20,000.00 − 10,000.00) × 25 % = 252,500.00，舍入差 0；实际税负率 25.25 %；净利润 747,500.00。
  - 分录预览：借 所得税费用 252,500.00、借 递延所得税资产 27,500.00；贷 应交税费—应交所得税 255,000.00、贷 递延所得税负债 25,000.00（借贷各 280,000.00）。
- **对照用例**（单元测试与场景测试的常数；除注明外与样例相同）：
  1. **无暂时性差异**：四个项目期初、期末账面都等于计税基础。应纳税所得额 1,010,000.00，当期 252,500.00，递延 0.00（`"zero"`），所得税费用 252,500.00；分录只有借 所得税费用、贷 应交所得税各 252,500.00。
  2. **符号翻转**：只有一行 `fixedAsset`，期初 100,000.00 / 110,000.00（T −10,000.00），期末 120,000.00 / 100,000.00（T +20,000.00）；利润总额 100,000.00，其余 0。应纳税所得额 70,000.00，当期 17,500.00；DTA 2,500.00 → 0.00，DTL 0.00 → 5,000.00；递延 +7,500.00（`"expense"`），所得税费用 25,000.00。分录：借 所得税费用 25,000.00；贷 应交所得税 17,500.00、贷 递延所得税资产 2,500.00、贷 递延所得税负债 5,000.00。
  3. **可抵扣亏损**：只有一行 `fixedAsset`，期初 0 / 0，期末 50,000.00 / 0.00（T +50,000.00）；利润总额 10,000.00，不可扣除费用 0.00、免税收入 0.00（显式置零，不继承样例）。应纳税所得额 10,000.00 − 50,000.00 = −40,000.00 → `status: "taxLoss"`；页面写“应纳税所得额为负（−40,000.00），可抵扣亏损的结转不在本页范围”，不显示税额与分录；解读返回 `invalid`（`tax_loss`），不调用 AI。
  4. **税率 15 %**（样例其余不变）：当期 153,000.00；DTA 3,000.00 → 19,500.00（+16,500.00）；DTL 6,000.00 → 21,000.00（+15,000.00）；递延 −1,500.00；所得税费用 151,500.00 = 1,010,000.00 × 15 %；实际税负率 15.15 %。
  5. **舍入**：税率 25.00 %，利润总额 100.01，其余 0；一行 `receivable`，期初 0 / 0，期末账面 0.00 / 计税基础 0.06（T −0.06）。
     - DTA 精确 0.015 → 0.02；应纳税所得额 100.07，当期精确 25.0175 → 25.02；
     - 递延 −0.02（`"benefit"`），所得税费用 25.00；理论值精确 25.0025，舍入差 −0.0025；
     - 分录：借 所得税费用 25.00、借 递延所得税资产 0.02；贷 应交所得税 25.02（借贷各 25.02）。
  6. **会计亏损、应税盈利**：利润总额 −10,000.00，不可扣除费用 30,000.00，免税收入 0，一行 `receivable` 期初、期末账面都等于计税基础。应纳税所得额 20,000.00，当期 5,000.00，递延 0，所得税费用 5,000.00，净利润 −15,000.00，实际税负率 `null`（“不适用”）。
- **结果 JSON**（解读上下文 `result`；金额为 2 位小数字符串，`theoreticalExpense` 与 `roundingDifference` 为去掉 2 位之后多余尾零的精确值，至多 6 位小数）。样例：

  ```json
  {
    "status": "ok",
    "items": [
      { "item": "receivable", "kind": "asset",
        "openingDifference": "-20000.00", "closingDifference": "-50000.00",
        "openingAsset": "5000.00", "openingLiability": "0.00",
        "closingAsset": "12500.00", "closingLiability": "0.00" }
    ],
    "taxableIncome": "1020000.00",
    "currentTax": "255000.00",
    "deferredTaxAsset": { "opening": "5000.00", "closing": "32500.00", "movement": "27500.00" },
    "deferredTaxLiability": { "opening": "10000.00", "closing": "35000.00", "movement": "25000.00" },
    "deferredTax": "-2500.00", "deferredEffect": "benefit",
    "incomeTaxExpense": "252500.00", "netProfit": "747500.00", "effectiveRate": "25.25",
    "reconciliation": { "theoreticalExpense": "252500.00", "roundingDifference": "0.00" },
    "journal": [
      { "account": "incomeTaxExpense", "debit": "252500.00", "credit": "0.00" },
      { "account": "deferredTaxAsset", "debit": "27500.00", "credit": "0.00" },
      { "account": "incomeTaxPayable", "debit": "0.00", "credit": "255000.00" },
      { "account": "deferredTaxLiability", "debit": "0.00", "credit": "25000.00" }
    ]
  }
  ```

  - `items` 按输入顺序，每行键集合相同（上面只写出第一行）；`journal` 行序固定为 所得税费用、递延所得税资产、应交所得税、递延所得税负债，金额为 0 的行省略；`account` 是键，中英科目名由页面与演示按语言给出。
  - `taxLoss` 时为 `{ "status": "taxLoss", "items": [...], "taxableIncome": "-40000.00" }`，没有其他键。
  - 键名与顺序以此为准。
- **演示回答**（`infra/src/demo-ai-deferred-tax.ts`）：
  - 样例：引用“1020000.00”“255000.00”“-2500.00”“252500.00”，说明为什么所得税费用小于应交所得税（本期可抵扣差异增加多于应纳税差异增加），并说明理论值等于所得税费用。
  - `deferredEffect` 为 `"zero"`（用例 1）时只写“递延所得税净额为零，所得税费用等于当期所得税”，不说差异没有变动（DTA 与 DTL 可能同额变动，或小额分别舍入后为零）；`zero` 分支的文字对任何输入都相同；`"expense"`（用例 2）时说明递延所得税负债增加或资产转回使费用大于应交。
  - 舍入差非零（用例 5）时说明“各项目余额与当期所得税分别舍入到分，所以与按税率计算的理论值差 −0.0025”。
  - 教学模式开启时说明“计税基础”“应纳税 / 可抵扣暂时性差异”“永久性差异不产生递延所得税”“资产负债表债务法”，并与 FA-10 利润分配对照（净利润是利润分配的起点）。
  - 中英各一。
- **解读范围** `deferredTax`：
  - 请求 `{ kind: "deferredTax", inputs }`，服务端用同一纯函数重算；请求夹带 `result`、缺键或多余键、任一字段不合规（含行数与未知 `item`）→ 400。
  - `item` 重复 → HTTP 200 与 `status: "invalid"`（`duplicate_item`）；`taxLoss` → HTTP 200 与 `status: "invalid"`（`tax_loss`）。两者都不调用 AI（同 FA-10 `dividends_exceed_distributable` 的写法，D912）。
  - 上下文顶层键严格为协议键 `scope` / `teaching` / `language` 加业务键 `inputs`（原样）与 `result`（上面的 JSON）。
  - 不发送：公司名称与编号、科目余额、凭证、任何台账数据、样例编号。
  - `rows` 恒为 1。指令文本只陈述计算所示内容，同 `profitAppropriationInstructions` 的写法；写明“各余额与当期所得税分别舍入到分，不用展示值相乘或相减”。

**工具输入边界**（D900）：
- 字段规则 `deferredTaxFieldIssue`（逐字段）在页面、核心 schema、HTTP 三层共用；`item` 重复由整组规则判定。
- 每个边界三层各测 N 与 N+1：
  - 税率 0.01 与 0、50.00 与 50.01；
  - 利润总额 −999,999,999.99 与 −1,000,000,000.00、上限与上限加 0.01；
  - 不可扣除费用、免税收入、各项目四个金额 0 与 −0.01、上限与上限加 0.01；
  - 项目 1 行与 0 行、5 行与 6 行（6 行由行数上限拒绝，先于重复判定），未知 `item`；
  - 2 与 3 位小数。
- 全部字段取上限（5 行、税率 50 %）时不溢出、不丢精度，借贷仍相等（单元测试）。

## 冲突域

- core：
  - 新 `contracts/deferred-tax.ts`（如超 250 行，展示部分拆 `deferred-tax-figures.ts`，同 FA-10）；
  - `core/package.json` 子路径 `@erp/core/contracts/deferred-tax` 与边界数据模块（只追加 `coreEntries` 与 `applicationContracts` 两行），`core/test/package-exports.test.ts` 追加一项；
  - 新 `application/ai-interpret-scopes/deferred-tax.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `deferredTax`）、OpenAPI（只追加）；
  - `textbook/`：新 `fa11-deferred-tax.ts`（对照用例多时另拆 `-contrasts.ts`）、`figures-fa11.ts`；`catalogue-fa.ts` 末尾追加 FA-11，`catalogue.ts` 的 `order` 数组末尾追加 `"FA-11"`（在 `"MA-14"` 之后，即目录最后一项；§2.1 表同样追加在最后），`index.ts` 追加一项；
  - **教材契约**：`demo-textbook.ts` 路由枚举与 `TextbookRoute` 各追加 `/deferred-tax`。本 Sprint 在本项合并前唯一修改者。
- infra：
  - 新演示模板 `demo-ai-deferred-tax.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；
  - 新 `infra/test/http/ai-interpret-fa-s48.test.ts`；新 `infra/test/scenarios/textbook/fa11-deferred-tax.test.ts`；
  - 新 `infra/test/support/textbook-walkthrough-fa11.ts`，`textbook-walkthrough-samples.ts` 追加一行 `walkFa11`；
  - 财务会计走查慢测：在 `walkFa10` 之后加一次 `samples.walkFa11(page, writes, { address, host: hosts["FA-2"] })`，标题按现状表改。本 Sprint 唯一修改者；管理会计走查慢测不碰。
  - 现状表列出的写死样例数所在测试文件（只改计数、标题与最后一行断言）。
- web：
  - 新目录 `web/src/income-tax/`：`DeferredTax.tsx`、`deferred-tax-*.ts(x)`、`use-deferred-tax.ts`、`deferred-tax.css`；
  - `web/src/app/` 三个数据模块（`navigation.ts`、`routes.ts`、`lazy-pages.ts`）与 `ui/labels.ts`（只按“首屏”条款追加）；本 Sprint 在本项合并前唯一修改者；
  - `web/test/App.test.tsx` 侧栏序列与 `app-route-table-baseline.ts`（只追加）；解读文案（只追加）。
- docs：现状表所列 `docs/user/` 三个文件；[FAMA 教学场景](FAMA-teaching-scenarios.md) §2.1 的 FA-11 行“系统现状”改为已交付（实现 PR 内）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- **不碰**：
  - AI-19 的专属文件：`web/src/trade-orders/`、`infra/src/storage/trade-document-order-page.ts` 及其抽出的文件、`tradeOrderList` 范围、订单 Bench 与夹具；
  - `App.tsx`、其他计算器页面与其契约（含 `profit-appropriation*`、`transfer-pricing*`）、`ai-interpret.css` 与面板组件、迁移。
- **与 AI-19 共同的只追加文件**：见 S48 D1027。后合并者 rebase 后只解决追加行冲突；有冲突解决的 rebase 不走 D1010 ③ 简化复审。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-11 手算常数（公开层 `calculateDeferredTax`）：样例每个项目的 T 与期初 / 期末余额、合计与变动、应纳税所得额、当期、递延与 `deferredEffect`、所得税费用、净利润、实际税负率、核对与分录逐键等于“设计”；对照用例 1、2、4、6 每个键；用例 3 为 `taxLoss` 且只有所列三个键 | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/deferred-tax.test.ts`、`infra/test/scenarios/textbook/fa11-deferred-tax.test.ts` |
| 2 | 精度与不变式（精确层断言分数，公开层断言字符串，分别写）：<br>• 用例 5：精确层 DTA 0.015、当期 25.0175、理论值 25.0025；公开层 DTA 0.02、当期 25.02、递延 −0.02、所得税费用 25.00、舍入差 “-0.0025”、分录借贷各 25.02；<br>• 对全部用例与边界组合：精确层“未舍入的当期 + 未舍入的递延 = 理论值”；公开层分录借贷合计相等、所得税费用 = 当期 + 递延；<br>• 全部字段取上限不溢出、不丢精度；<br>• 字段边界 N / N+1 三层，`item` 重复 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=FA-11` 预填，显示暂时性差异表（每行：项目、期初与期末的账面价值 / 计税基础 / 差异及类型、期末 DTA 或 DTL、本期变动）、应纳税所得额的调整过程、当期 / 递延 / 所得税费用、税率核对与分录预览；<br>• 样例与用例 1、2、3、5、6 的每格等于 AC1、AC2 公开层的同一组手算值（组件测试逐格断言，不经 HTTP）；<br>• 差异类型用文字（“应纳税” / “可抵扣”）加图标，不只靠颜色；用例 3 显示“可抵扣亏损的结转不在本页范围”且不显示税额与分录；用例 5 显示舍入差与说明；用例 6 实际税负率显示“不适用”；<br>• 可增删项目行（1–5 行），`item` 重复时错误显示在该行，由 `role="alert"` 朗读；<br>• 只用键盘可完成全部输入与增删行；<br>• 中英、红绿；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/deferred-tax.test.tsx`（如超 250 行，按 FA-10 拆 `-keys`） |
| 4 | 解读：服务端上下文 `result` 与样例 JSON 逐键、逐值相等；上下文顶层键集合严格等于 `scope`、`teaching`、`language`、`inputs`、`result`；用例 3 为 HTTP 200 与 `invalid`（`tax_loss`）且适配器未被调用；`item` 重复同样为 200 与 `invalid`（`duplicate_item`）且适配器未被调用；请求夹带 `result`、多余或缺少字段、0 行或 6 行、未知 `item` 均 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-fa-s48.test.ts` |
| 5 | 演示回答引用“1020000.00”“255000.00”“-2500.00”“252500.00”（中英各一）；用例 1 写“递延所得税净额为零，所得税费用等于当期所得税”，且不含“没有暂时性差异变动”；另加一例净额为零而 DTA、DTL 同额变动（税率 25 %，`receivable` 期末 T −100.00、`fixedAsset` 期末 T +100.00，期初均 0，ΔDTA = ΔDTL = +25.00），断言同一文字；用例 2 说明费用大于应交；用例 5 说明舍入差；教学模式关闭时无“会计原理”；D990 长度表含 `deferredTax` 的样例、用例 1、2、5 与最坏上下文（5 行、金额取上限、分录 4 行）× 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：财务会计用例在 FA-10 之后只用键盘从公司页清单打开 FA-11，页面显示 1,020,000.00、255,000.00、252,500.00 与分录预览；✦ 解读引用“252500.00”并满足 PANEL-01 统一判据；真实 Chrome 390 px：页面无横溢，差异表在自身框内横向滚动、首列固定；财务会计用例 ≤ 90 s；慢测文件与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 现有财务会计走查慢测 |
| 8 | 教材契约：新路由被接受、枚举外路由被拒绝；`GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 25 项，最后一项为 FA-11 | 契约测试 + HTTP 测试 | Linux CI | 既有契约与目录测试追加 |
| 9 | **写死的样例数与侧栏序列**（D1022 ④）：<br>• 现状表每一处按“改为”更新；<br>• 反向：PR 正文贴出命令 A 在 head 上的输出，应为空；<br>• 正向：贴出命令 B 的输出，现状表的每个测试文件至少命中一行：目录总数 25（`demo-textbook`、`companies-textbook-gui.slow`、`ledger-ratio-analysis-page`）、末项 FA-11 的准确跳转 `#/deferred-tax?…sample=FA-11`（`companies-textbook-gui.slow`、`ledger-ratio-analysis-page`）、标题 “FA-10, FA-11, FA-2”（走查慢测）、`shell.deferredTax`（`App.test`、`app-route-table-baseline`）；<br>• verify 不跑慢测，因此合并前在 head 上本地跑并贴结果：`companies-textbook-gui.slow`、`textbook-walkthrough-fa-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test` | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：<br>• 第一次 bundle-measure 实测 base 首屏，按“基线”条款处置；<br>• 单项按本 PR 实际 base → head，按下表；<br>• PR 正文列出首屏新增的全部源码行；<br>• 每个待合并 head（含每次 rebase）首屏绝对值 ≤ 153,954 B（D1027） | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（可直接复制；固定字符串，不用正则交替）：

```sh
# A：旧计数应全部消失
git grep -n -F -e "twenty-four" -e "toHaveLength(24)" -e "1 + 24" -e "9 + 15" -e "FA-10, FA-2" -e "FAMA-11..27" -- packages
# B：新计数、末项准确跳转、标题与侧栏
git grep -n -F -e "twenty-five" -e "toHaveLength(25)" -e "1 + 25" -e "9 + 16" -e "FA-10, FA-11, FA-2" -e "deferred-tax?" -e "shell.deferredTax" -- packages/infra/test packages/web/test
```

- 命令 A 若命中与样例数无关的既有行（例如其他测试恰好断言 24 个元素），PR 正文逐行说明为何保留，并由评审确认；不得为让命令 A 为空而改动无关断言。
- `docs/user` 不进命令 A：其中按版本保留的历史计数（现状表标“不改”的行）是有意保留的。

## 性能考虑

纯计算，至多 5 个项目，常数次 BigInt 运算；无数据库读取。解读沿用通用 Bench，不另设。走查多一步；若财务会计用例超过 90 s，停下报 PO，不拆用例、不放宽（D11）。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏（推算 base 153,794 B） | ≤ +150 B（按本 PR 实际 base）；绝对值 ≤ 153,954 B（D1027） |
| 受影响路由 | • 新路由 `src/income-tax/DeferredTax.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +128 B（教材契约一个新路由）；<br>• 其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板 ≤ +400 B（本 PR 单项额度，D1027）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项、`ui/labels.ts` 中英各一条导航文案。首屏不得新增其他 import，不得引用 `core` 契约的值。
- 其他路由或共享块出现非零时，按 D1000 先例停下报 TL。
- 不得为凑预算缩短可见文案或删除无障碍属性；超出即停下报 TL。

## 可读性

- 页面上方一句话（见“设计”）；输入分三块：“税率与利润”（税率、利润总额）、“永久性差异”（不可扣除费用、免税收入，字段旁写“只影响当期，不产生递延所得税”）、“暂时性差异项目”（表格，每行一个项目）。
- 差异表每行写出类型与方向：“资产：账面 450,000.00 < 计税基础 500,000.00 → 可抵扣暂时性差异 50,000.00 → 递延所得税资产 12,500.00”；负债行写“负债：账面 80,000.00 > 计税基础 0.00 → 可抵扣”。
- 应纳税所得额按步骤列出：利润总额 → + 不可扣除费用 → − 免税收入 → − 应纳税暂时性差异增加（或 + 可抵扣暂时性差异增加）→ 应纳税所得额；每步一行带符号。
- 所得税费用块三行：当期所得税、递延所得税（写“收益”或“费用”，按 `deferredEffect`；`"zero"` 写“无”）、所得税费用；其下“税率核对：(利润总额 + 不可扣除 − 免税) × 税率 = 理论值”，舍入差非零时写“各余额与当期所得税分别舍入到分，差 −0.0025”。
- 分录预览带“仅预览，不记账”标记，科目中英名称由页面给出。
- 教学模式开启时，“会计原理”说明计税基础、两类暂时性差异与永久性差异、资产负债表债务法，以及“所得税费用 ≠ 应交所得税”的原因；并说明净利润是 FA-10 利润分配的起点。
- 数字右对齐、千分位；390 px 下差异表横向滚动、首列固定。
- 代码：计算拆成具名函数（逐项差异与余额、合计与变动、应纳税所得额、当期与递延、核对、分录、展示舍入），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张样例结果；用例 2 符号翻转一张；用例 3 可抵扣亏损一张；用例 5 舍入差一张；`item` 重复错误一张；AI 解读面板一张；红绿主题各一张；390 px 一张。

**迁移**：不加。

## 不在范围

- 税率变动（期初、期末税率不同）、可抵扣亏损结转与相应的递延所得税资产、递延所得税资产减值（未来应纳税所得额不足）：后续练习，另立候选。
- 计入所有者权益（如其他债权投资公允价值变动）或企业合并产生的递延所得税。
- 递延所得税资产与负债的抵销列示。
- 从总账或固定资产、存货台账自动取数、生成并过账凭证：本页是计算器。
- 中国税法的具体纳税调整项目清单：本页只用“不可扣除费用”“免税收入”两个合计数。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1025 | FAMA-28 FA-11 所得税费用与递延所得税设计：新页面 `/deferred-tax`（“总账与结账”组、利润分配之后）与 ✦ 范围 `deferredTax`（服务端重算，上下文顶层严格为 `scope`/`teaching`/`language`/`inputs`/`result`，不发公司、科目与台账）；资产负债表债务法、单一税率、按项目（应收账款、存货、固定资产、交易性金融资产、预计负债，1–5 行不重复）计算带符号暂时性差异，资产 T = 账面 − 计税基础、负债 T = 计税基础 − 账面，T > 0 确认 DTL、T < 0 确认 DTA，项目间不抵销；每个项目期初 / 期末余额与当期所得税各自舍入到分（半分远离零），递延 = ΔDTL − ΔDTA、所得税费用 = 当期 + 递延都用分值，所以分录借贷恒等；税率核对保留精确理论值并显示舍入差；应纳税所得额为负时 `taxLoss`，只提示、不算税额与分录；`item` 重复与 `taxLoss` 的解读都返回 HTTP 200 `invalid`（`duplicate_item` / `tax_loss`）不调用 AI，字段不合规为 400（D912）；样例与对照用例 1–6 为手算常数；目录追加在最后（FA-11 在 MA-14 之后），全仓写死的样例数 24 → 25 逐处列出，合并前本地跑慢测；教材契约、`web/src/app/` 数据模块与财务会计走查慢测在本项合并前归本项独占；首屏单项 ≤ +150 B，绝对值 ≤ 153,954 B（D1027）；需要独立 QA | 设计 | 本文；S48 D1024、D1027；FAMA-25 D992、FAMA-27 D1017 先例 |
