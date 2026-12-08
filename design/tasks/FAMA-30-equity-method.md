# FAMA-30 第十三批教学样例：长期股权投资（权益法，FA-12，S49）

- Sprint：[S49](S49.md) 第 ⓪ 项（D1040）。设计见本文 D1042，并行与首屏规则见 S49 D1041。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的范围（本项把“长期股权投资”以计算器形态从“以后再做”中提出，账簿接入仍留在“以后再做”）与 §2.1 的样例表。
- 基线：main `4dadfee`（FAMA-29 #783 已合并）。
- 打包基线：首屏 **推算** 153,954 B（#783 正文实测 FAMA-29 head），不是在 `4dadfee` 上重新测量。**本项第一次 bundle-measure 须在实际 base 上实测首屏**：
  - 不等于推算值时，在 PR 正文写出差额与来由；
  - 差额不能由已合并的 D454 项解释时，停下报 TL，不按推算计算。
- 依赖：无。本项是 S49 第一个改 FA 共享面的项，到合并前是唯一修改者（D1041）。
- 不加迁移；实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

财务会计样例已走到所得税费用（FA-11），但对外投资只有交易性金融资产的影子，学员看不到“对联营、合营企业的投资怎样随被投资单位的净资产变动而变动”。权益法是长期股权投资章的核心，也是合并报表（S49 ② FAMA-31）把成本法调整为权益法的前置知识。S49 D1040 把它排为第 ⓪ 项。

所依教材（只记来源与章名）：
- OpenStax《Principles of Accounting, Volume 1》投资相关节（权益法概念）；
- CPA《会计》长期股权投资章（初始计量、权益法下的投资收益、其他综合收益与现金股利、超额亏损）；
- 中级《中级会计实务》长期股权投资章。

样例与对照用例的数字全部自编。

## 现状（main `4dadfee`）

- 教学样例 26 个（FA-1..FA-11、MA-1..MA-15）。财务会计走查慢测 `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`（39 行），用例 “financial accounting with the keyboard only: FA-1, FA-3, FA-4, FA-5, FA-6, FA-7, FA-8, FA-9, FA-10, FA-11, FA-2 (zh, red)”，上限 90 s，第 36 行 `samples.walkFa11(page, writes, { address, host: hosts["FA-2"] })` 之后是 `fillFa2(...)`；`infra/test/support/textbook-walkthrough-samples.ts`（20 行）导出 `walkFa11`。
- 财务会计目录 `core/src/textbook/catalogue-fa.ts` 最后一项为 FA-11（第 114 行，`route: "/deferred-tax"`）；`core/src/textbook/catalogue.ts` 的 `order` 数组末尾为 `"FA-11"`、`"MA-15"`（第 93–94 行）。教材契约路由枚举在两处：`core/src/contracts/demo-textbook.ts` 的 `textbookSampleSchema.route` 与 `catalogue.ts` 的 `TextbookRoute`。
- 侧栏“总账与结账”组（`web/src/app/navigation.ts`）最后一项 `/deferred-tax`（`shell.deferredTax`，第 66 行）。
- 解读范围 38 个（`core/src/contracts/ai-interpret.ts`，S48 最后追加 `jobCosting`）。
- 页面与计算器先例：FA-11（同组、带分录预览与整组规则 `invalid`）：`contracts/deferred-tax.ts`、`textbook/fa11-*.ts`、`web/src/income-tax/DeferredTax.tsx` 与 `deferred-tax-*.ts(x)`、`infra/src/demo-ai-deferred-tax.ts`、`infra/test/support/textbook-walkthrough-fa11.ts`；拆分方式照 MA-15（`-calc.ts`、`-figures.ts`、`-schema.ts`）。
- 共用工具：`core/src/contracts/exact-decimal.ts` 的 `roundedUnits`（半分远离零）与 `fixed`（零不带负号）；新计算直接复用，不另写舍入。
- **全仓写死的样例数与侧栏序列**（行号以开工时 grep 为准）：见验收 9，依据 D1022 ④。

  | 位置 | 现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts:128`（标题 “twenty-six”）、`:133` `toHaveLength(26)` | 26 | 27（“twenty-seven”） |
  | `infra/test/http/demo-textbook.test.ts:68` 固定顺序字符串 `later`（`"MA-10 FA-9 MA-11 MA-12 FA-10 MA-13 MA-14 FA-11 MA-15";`） | 末项 MA-15 | 末尾追加 ` FA-12`（`… FA-11 MA-15 FA-12";`）；`order` 不变 |
  | `infra/test/http/demo-textbook.test.ts:80` `samples.at(-17)` 断言 MA-6 | 负索引 −17 | 改为按稳定 ID 取：`samples.find((listed: { id: string }) => listed.id === "MA-6")`，断言内容不变（追加 FA-12 后 −17 会指向 FA-5） |
  | `infra/test/http/demo-textbook.test.ts:109–125` `tail` 数组（末项 `["MA-15", "/management/job-costing"]`，按 `-tail.length` 起的负索引逐项断言） | 15 项，末项 MA-15 | 末尾追加 `["FA-12", "/equity-method"]`，16 项；断言循环不改 |
  | `infra/test/http/companies-textbook-gui.slow.test.ts:139`（标题 “twenty-six … MA-15 from FAMA-11..29”）、`:152` `1 + 26`、`:159` 最后一行 `"#/management/job-costing?sample=MA-15"` | 26 / MA-15 | 27（标题追加 FA-12，“FAMA-11..30”）/ 最后一行 FA-12，href 固定字符串 `"#/equity-method?sample=FA-12"` |
  | `web/test/ledger-ratio-analysis-page.test.tsx:38`（注释 “9 + 17 = 26 links”）、`changed` 映射（`:57` 末项 `"MA-15": "#/management/job-costing?company=TB01&sample=MA-15"`）、`:87` `toHaveLength(26)` | 26 | 27（注释 “9 + 18 = 27”，映射末尾追加 `"FA-12": "#/equity-method?company=TB01&sample=FA-12",`；`unchanged` 的 9 不变） |
  | `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts:19` 标题 “… FA-10, FA-11, FA-2” | FA-11 | “… FA-10, FA-11, FA-12, FA-2” |
  | `web/test/App.test.tsx:399`、`:451` 侧栏序列（`shell.deferredTax` 之后） | — | 追加 `shell.equityMethod` |
  | `web/test/app-route-table-baseline.ts:105`（路由表 deferred-tax 一项）、`:239`（导航行） | — | 各在 deferred-tax 之后追加 `/equity-method` 一项 |
  | `docs/user/teaching-samples.md`（FAMA-29 新增的“样例共 26 个”） | 26 | 不改（历史口径）；其后新增“FAMA-30 起样例共 27 个”一条 |
  | `docs/user/teaching-samples.md`（“公司页有 26 行样例目录（…）”）与样例表 | 26 | 27（括号内追加“FAMA-29 时是 26 行”）；样例表追加 FA-12 行 |
  | `docs/user/ui-guide.md` | — | 新增 S49 段：“教学样例目录 27 行，新增 FA-12；‘总账与结账’组在递延所得税之后新增‘长期股权投资’” |
  | `docs/user/` 财务会计说明（FA-11 一节所在文件） | — | 在 FA-11 一节之后新增 FA-12 一节 |

  `packages/infra/bench/` 中出现的 26、27 与样例无关，不改。

## 设计（D1042）

- 新页面 `/equity-method`（`web/src/long-term-investment/EquityMethod.tsx`）。
  - 名称：“长期股权投资（权益法）”（en “Equity method investment”）。
  - 导航短键 `shell.equityMethod`，放“总账与结账”组、递延所得税之后（追加在组末）。
  - `?sample=FA-12` 预填深链；预填只作初始状态，读取一次后从地址去掉（同 FA-11）。
  - 边输入边算，没有“计算”按钮。页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“权益法下，投资的账面价值跟着被投资单位的净资产走：按持股比例确认对方的净损益和其他综合收益，收到现金股利时冲减账面价值，而不是确认收益。”
- **假设**（页面注明）：
  - 投资方对被投资单位有重大影响或共同控制，持股 20 %–50 %（本页不判断是否有重大影响）；
  - 取得时被投资单位可辨认资产、负债的公允价值等于账面价值（不做公允价值调整，不调整净利润）；
  - 没有内部交易（不抵销顺流、逆流交易的未实现损益）；不计提减值；不涉及增资、减资、处置与核算方法转换；
  - 一个会计年度：先取得，再按“其他综合收益 → 现金股利 → 净损益”的顺序确认（见“计算”第 4 条的理由）；
  - 被投资单位发生净亏损时，以长期股权投资的账面价值减记至零为限，没有其他实质上构成净投资的长期权益，超出部分只在备查簿登记。
- **输入**：

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `cost` | 初始投资成本（支付的价款） | 0.01 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `investeeFairNetAssets` | 取得时被投资单位可辨认净资产公允价值 | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `ownershipPercent` | 持股比例（%） | 20.00 ≤ x ≤ 50.00，最多 2 位小数 |
  | `investeeNetIncome` | 被投资单位本年净利润（亏损为负） | −999,999,999.99 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `investeeOci` | 被投资单位本年其他综合收益变动（减少为负） | 同上 |
  | `investeeDividends` | 被投资单位本年宣告分派的现金股利 | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |

  整组规则只有一条：确认净损益之前的账面价值（第 4 条的 `carryingBeforeIncome`）< 0 → 计算器返回 `{ "status": "invalid", "issues": [{ "path": [], "code": "negative_before_income" }] }`（同 FA-11 `calculateDeferredTax` 的 `invalid` 形状），页面写“现金股利与其他综合收益份额已超过投资账面价值，不在本页范围”，不显示结果与分录。同 FA-10 / FA-11 的整组规则写法（D912）：每个字段合规而整组规则不满足时，解读返回 HTTP 200 与 `status: "invalid"`，不调用 AI；HTTP 响应体就是上面的协议形状（`path` 为空数组，因为是整组规则，不指向某个字段），没有其他键；字段规则不合规才是 400。
- **计算**（纯函数 `calculateEquityMethod`，与 schema 同在新 `core/src/contracts/equity-method.ts`）：全部按**精确有理数**运算（BigInt，不用浮点）。记 p = 持股比例 / 100。每个“份额”各自**舍入到分**（半分远离零），后续加减都用舍入后的分值，不对合计重新按 p 计算。
  1. 应享有可辨认净资产公允价值份额 S = 公允价值 × p（舍入到分）。
  2. 初始投资成本与 S 比较：
     - 成本 < S：`goodwillEffect = "bargain"`，负商誉 `bargainGain = S − 成本` 计入营业外收入，初始账面价值调为 S；
     - 成本 > S：`"implicit"`，差额 `implicitGoodwill = 成本 − S` 是含在投资成本里的商誉，不调整，初始账面价值 = 成本；
     - 相等：`"none"`，两者都为 0。
  3. 份额：其他综合收益份额 `ociShare` = 其他综合收益变动 × p；现金股利份额 `dividendShare` = 现金股利 × p；净损益份额 `incomeShare` = 净利润 × p（各自舍入到分，带符号）。
  4. 确认净损益之前的账面价值 `carryingBeforeIncome` = 初始账面价值 + `ociShare` − `dividendShare`；< 0 即整组规则 `invalid`。净损益放在最后确认，是为了按“账面价值减记至零为限”算出超额亏损；没有超额亏损时，顺序不影响任何结果。
  5. 确认的投资收益 `recognizedIncome`：`incomeShare` ≥ 0 时等于它；为负时取 max(`incomeShare`, −`carryingBeforeIncome`)；未确认的超额亏损 `unrecognizedLoss` = `recognizedIncome` − `incomeShare`（≥ 0）。
  6. 期末账面价值 `endingCarrying` = `carryingBeforeIncome` + `recognizedIncome`（≥ 0）；明细：投资成本 = 初始账面价值，损益调整 = `recognizedIncome` − `dividendShare`，其他综合收益 = `ociShare`；三项之和恒等于期末账面价值。
  7. 本年损益影响 `profitImpact` = `bargainGain` + `recognizedIncome`。
  8. 成本法对照（只对照，不是本页的口径）：账面价值 = 成本，投资收益 = `dividendShare`。页面注明“成本法用于对子公司（控制）的投资；FA-13 合并报表会在工作底稿上把成本法调整为权益法”。
  9. **分录预览**（只预览，不记账）：按下列顺序，金额为 0 的分录不出现，负数时借贷对调：
     - 取得：借 长期股权投资—投资成本 / 贷 银行存款（成本）；
     - 负商誉：借 长期股权投资—投资成本 / 贷 营业外收入（`bargainGain`）；
     - 其他综合收益：借 长期股权投资—其他综合收益 / 贷 其他综合收益（`ociShare`）；
     - 现金股利：借 应收股利 / 贷 长期股权投资—损益调整（`dividendShare`）；
     - 净损益：借 长期股权投资—损益调整 / 贷 投资收益（`recognizedIncome`）。
     - 未确认的超额亏损不入分录，页面写“备查登记”。
  - **两层输出**（同 MA-15）：精确层 `equityMethodExact(inputs)` 只供单元测试与格式化；公开层 `calculateEquityMethod(inputs)` 是页面、HTTP 与解读上下文唯一使用的结果。
- **样例 FA-12**（自编）：成本 3,000,000.00，公允价值 12,000,000.00，持股 30.00 %，净利润 2,000,000.00，其他综合收益 500,000.00，现金股利 800,000.00。
  - S = 3,600,000.00 > 成本 → `"bargain"`，负商誉 600,000.00，初始账面价值 3,600,000.00；
  - 其他综合收益份额 150,000.00，现金股利份额 240,000.00，确认净损益之前 3,510,000.00；
  - 净损益份额 600,000.00 = 确认的投资收益，未确认 0.00；
  - 期末账面价值 4,110,000.00 = 投资成本 3,600,000.00 + 损益调整 360,000.00 + 其他综合收益 150,000.00；
  - 本年损益影响 1,200,000.00；成本法对照：账面 3,000,000.00，投资收益 240,000.00；
  - 分录五笔：3,000,000.00；600,000.00；150,000.00；240,000.00；600,000.00。
- **对照用例**（单元测试与场景测试的常数；除注明外与样例相同）：
  1. **含商誉**：成本 4,000,000.00。`"implicit"`，`implicitGoodwill` 400,000.00，负商誉 0.00，初始 4,000,000.00，确认净损益之前 3,910,000.00，期末 4,510,000.00（投资成本 4,000,000.00 + 损益调整 360,000.00 + 其他综合收益 150,000.00），本年损益影响 600,000.00；成本法对照账面 4,000,000.00、投资收益 240,000.00；分录四笔（无负商誉）。
  2. **亏损**：净利润 −1,000,000.00。净损益份额 −300,000.00 = 确认的投资收益，期末 3,210,000.00（损益调整 −540,000.00），本年损益影响 300,000.00；净损益分录为借 投资收益、贷 长期股权投资—损益调整 300,000.00。
  3. **超额亏损**：净利润 −15,000,000.00。净损益份额 −4,500,000.00；确认的投资收益 −3,510,000.00，未确认 990,000.00；期末 0.00（投资成本 3,600,000.00 + 损益调整 −3,750,000.00 + 其他综合收益 150,000.00）；本年损益影响 −2,910,000.00；页面显示“备查登记 990,000.00”。
  4. **半分舍入**：成本 0.05，公允价值 0.15，持股 50.00 %，净利润 0.01，其他综合收益 −0.01，现金股利 0.03。
     - 精确层 S 3/40、净损益份额 1/200、其他综合收益份额 −1/200、现金股利份额 3/200；
     - 公开层 S 0.08（不是 0.07），负商誉 0.03，初始 0.08，其他综合收益份额 −0.01（远离零），现金股利份额 0.02，确认净损益之前 0.05，投资收益 0.01，期末 0.06（投资成本 0.08 + 损益调整 −0.01 + 其他综合收益 −0.01），本年损益影响 0.04；其他综合收益分录借贷对调（借 其他综合收益、贷 长期股权投资—其他综合收益 0.01）。
  5. **超出范围**：现金股利 20,000,000.00。现金股利份额 6,000,000.00，确认净损益之前 −2,250,000.00 → `invalid`（`negative_before_income`）。
  6. **恰好相等**：成本 3,600,000.00。`"none"`，负商誉与 `implicitGoodwill` 都为 0.00，期末 4,110,000.00，本年损益影响 600,000.00；分录四笔。
- **五笔大额**：用作解读长度表的最长上下文，结果为 `ok`，五笔分录都出现，金额位数最多。成本 100,000,000.00，公允价值 999,999,999.99，持股 50.00 %，净利润 999,999,999.99，其他综合收益 999,999,999.99，现金股利 999,999,999.99。
  - S = 499,999,999.995 → 500,000,000.00 > 成本 → `"bargain"`，负商誉 400,000,000.00，初始 500,000,000.00；
  - 三项份额各 500,000,000.00（半分进位），确认净损益之前 500,000,000.00，确认的投资收益 500,000,000.00，未确认 0.00；
  - 期末 1,000,000,000.00 = 投资成本 500,000,000.00 + 损益调整 0.00 + 其他综合收益 500,000,000.00；本年损益影响 900,000,000.00；成本法对照 100,000,000.00 / 500,000,000.00；
  - 分录五笔：100,000,000.00；400,000,000.00；500,000,000.00；500,000,000.00；500,000,000.00。
  - 全上限输入（AC2）只有四笔分录，不用作长度表的最长上下文。
- **结果 JSON**（解读上下文 `result`；金额为 2 位小数字符串）。样例：

  ```json
  {
    "status": "ok",
    "shareOfFairValue": "3600000.00",
    "goodwillEffect": "bargain", "bargainGain": "600000.00", "implicitGoodwill": "0.00",
    "initialCarrying": "3600000.00",
    "ociShare": "150000.00", "dividendShare": "240000.00",
    "carryingBeforeIncome": "3510000.00",
    "incomeShare": "600000.00", "recognizedIncome": "600000.00", "unrecognizedLoss": "0.00",
    "endingCarrying": "4110000.00",
    "components": { "cost": "3600000.00", "incomeAdjustment": "360000.00", "oci": "150000.00" },
    "profitImpact": "1200000.00",
    "costMethod": { "carrying": "3000000.00", "investmentIncome": "240000.00" },
    "entries": [
      { "step": "acquisition", "debit": "ltiCost", "credit": "bank", "amount": "3000000.00" },
      { "step": "bargainGain", "debit": "ltiCost", "credit": "nonOperatingIncome", "amount": "600000.00" },
      { "step": "oci", "debit": "ltiOci", "credit": "oci", "amount": "150000.00" },
      { "step": "dividends", "debit": "dividendsReceivable", "credit": "ltiIncomeAdjustment", "amount": "240000.00" },
      { "step": "netIncome", "debit": "ltiIncomeAdjustment", "credit": "investmentIncome", "amount": "600000.00" }
    ]
  }
  ```

  - `entries[].amount` 恒为正数，负数份额以借贷对调表示；科目键只有上面出现的八个，中英名称由页面给出。
  - `invalid` 时计算器与 HTTP 都为 `{ "status": "invalid", "issues": [{ "path": [], "code": "negative_before_income" }] }`，没有其他键（不含 `carryingBeforeIncome`、期末、明细或分录）；上面的结果 JSON 与下面 AC2 的不变式只适用于 `status: "ok"`。
  - 键名与顺序以此为准。
- **演示回答**（`infra/src/demo-ai-equity-method.ts`）：
  - 样例：引用“3600000.00”“600000.00”“4110000.00”“1200000.00”，说明负商誉计入营业外收入、现金股利冲减账面价值而不是确认收益，并与成本法的 240000.00 对照。
  - `"implicit"`（用例 1）说明商誉含在投资成本中、不单独确认；用例 3 说明账面价值减记至零为限、990000.00 只备查登记；`"none"` 分支不提商誉调整。
  - 教学模式开启时说明“重大影响”“权益法与成本法的区别”“为什么现金股利冲减账面价值”“超额亏损”，并预告 FA-13 合并报表的调整。
  - 中英各一。
- **解读范围** `equityMethod`：
  - 请求 `{ kind: "equityMethod", inputs }`，服务端用同一纯函数重算；请求夹带 `result`、缺键或多余键、任一字段不合规 → 400；整组规则不满足 → HTTP 200 与 `status: "invalid"`，不调用 AI。
  - 上下文顶层键严格为协议键 `scope` / `teaching` / `language` 加业务键 `inputs`（原样）与 `result`（上面的 JSON）。
  - 不发送：公司名称与编号、科目余额、凭证、任何台账数据、样例编号。
  - `rows` 恒为 1。指令文本只陈述计算所示内容，同 `deferredTaxInstructions` 的写法；写明“各份额按持股比例逐项舍入到分，期末账面价值由舍入后的分值相加”。

**工具输入边界**（D900）：
- 字段规则 `equityMethodFieldIssue`（逐字段）在页面、核心 schema、HTTP 三层共用；整组规则由 `calculateEquityMethod` 判定。
- 每个边界三层各测 N 与 N+1：成本 0.01 与 0.00；公允价值与现金股利 0 与 −0.01；净利润、其他综合收益 −999,999,999.99 与 −1,000,000,000.00；各金额上限与上限加 0.01；持股 20.00 与 19.99、50.00 与 50.01；2 与 3 位小数。
- 全部金额取上限、持股 50.00 时不溢出、不丢精度，明细三项之和仍等于期末账面价值（单元测试）。

## 冲突域

- core：
  - 新 `contracts/equity-method.ts`（如超 250 行，展示部分拆 `equity-method-figures.ts`、精确计算拆 `equity-method-calc.ts`、schema 拆 `equity-method-schema.ts`，同 MA-15）；
  - `core/package.json` 子路径 `@erp/core/contracts/equity-method` 与边界数据模块（只追加 `coreEntries` 与 `applicationContracts` 两行），`core/test/package-exports.test.ts` 追加一项；
  - 新 `application/ai-interpret-scopes/equity-method.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `equityMethod`）、OpenAPI（只追加）；
  - `textbook/`：新 `fa12-equity-method.ts`（对照用例多时另拆 `-contrasts.ts`）、`figures-fa12.ts`；`catalogue-fa.ts` 末尾追加 FA-12，`catalogue.ts` 的 `order` 数组末尾追加 `"FA-12"`（在 `"MA-15"` 之后；§2.1 表同样追加在最后），`index.ts` 追加一项；
  - **教材契约**：`demo-textbook.ts` 路由枚举与 `TextbookRoute` 各追加 `/equity-method`。到本项合并前唯一修改者（D1041）。
- infra：
  - 新演示模板 `demo-ai-equity-method.ts`，`demo-ai-interpret.ts` 分派只追加一行；D990 长度表追加用例；
  - 新 `infra/test/http/ai-interpret-fa-s49.test.ts`；新 `infra/test/scenarios/textbook/fa12-equity-method.test.ts`；
  - 新 `infra/test/support/textbook-walkthrough-fa12.ts`，`textbook-walkthrough-samples.ts` 追加一行 `walkFa12`；
  - 财务会计走查慢测：在 `walkFa11` 之后加一次 `samples.walkFa12(page, writes, { address, host: hosts["FA-2"] })`，标题按现状表改。到本项合并前唯一修改者；管理会计走查慢测不碰。
  - 现状表列出的写死样例数所在测试文件（只改计数、标题与最后一行断言）。
- web：
  - 新 `web/src/long-term-investment/EquityMethod.tsx`、`equity-method-*.ts(x)`、`use-equity-method.ts`、`equity-method.css`；
  - `web/src/app/` 三个数据模块（`navigation.ts`、`routes.ts`、`lazy-pages.ts`）与 `ui/labels.ts`（只按“首屏”条款改）；到本项合并前唯一修改者；
  - `web/test/App.test.tsx` 侧栏序列与 `app-route-table-baseline.ts`（在 deferred-tax 之后追加）；解读文案（只追加）。
- docs：现状表所列 `docs/user/` 文件；[FAMA 教学场景](FAMA-teaching-scenarios.md) §2.1 的 FA-12 行“系统现状”改为已交付（实现 PR 内）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（只追加，D821）。
- **不碰**：迁移；`App.tsx`；其他计算器页面与其契约（含 `deferred-tax*`、`job-costing*`）；`ai-interpret.css` 与面板组件；GL-COST-01（S49 ①）的专属文件（迁移、运行表与过账页）。
- S49 ② ③ 若提前开工，只做专属文件，本项合并前不改上述共享面（D1041 ②）；本项不为它们预留任何改动。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-12 手算常数（公开层 `calculateEquityMethod`）：样例的 S、`goodwillEffect`、负商誉 / 商誉、初始账面价值、三项份额、确认净损益之前、确认与未确认、期末与明细三项、本年损益影响、成本法对照与五笔分录逐键等于“设计”；对照用例 1–4、6 每个键；用例 5 严格等于 `{ status: "invalid", issues: [{ path: [], code: "negative_before_income" }] }` | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/equity-method.test.ts`、`infra/test/scenarios/textbook/fa12-equity-method.test.ts` |
| 2 | 精度与不变式（精确层断言分数，公开层断言字符串，分别写）：<br>• 用例 4：精确层 S 3/40、三项份额 1/200、−1/200、3/200；公开层 S “0.08”、其他综合收益份额 “-0.01”、现金股利份额 “0.02”、期末 “0.06”、本年损益影响 “0.04”；<br>• 对全部 `status: "ok"` 的用例与边界组合（用例 5 及其他 `invalid` 结果不适用，只断言其协议形状）：明细三项之和 = 期末账面价值；期末 = 确认净损益之前 + 确认的投资收益；期末 ≥ 0；`incomeShare` = `recognizedIncome` − `unrecognizedLoss`；`unrecognizedLoss` > 0 时期末为 0；每笔分录金额 > 0；<br>• 全部金额取上限（成本、公允价值、净利润、其他综合收益、现金股利各取 999,999,999.99，持股 50.00）不溢出、不丢精度（此时 S 为 500,000,000.00 < 成本，只有四笔分录）；<br>• 字段边界 N / N+1 三层 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=FA-12` 预填，显示初始计量（S、与成本的比较、负商誉或商誉）、三项份额、账面价值滚动（初始 → 其他综合收益 → 现金股利 → 净损益 → 期末）与明细三项、本年损益影响、成本法对照与分录预览；<br>• 样例与用例 1、2、3、4、5 的每格等于 AC1、AC2 公开层的同一组手算值（组件测试逐格断言，不经 HTTP）；<br>• 负商誉 / 商誉 / 无差额、超额亏损用文字加图标，不只靠颜色；用例 3 显示“备查登记 990,000.00”；用例 5 显示“不在本页范围”且不显示结果与分录；<br>• 字段错误显示在该格并由 `role="alert"` 朗读；<br>• 只用键盘可完成全部输入；<br>• 中英、红绿；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/equity-method.test.tsx`（如超 250 行，按 MA-15 拆 `-keys`） |
| 4 | 解读：服务端上下文 `result` 与样例 JSON 逐键、逐值相等；上下文顶层键集合严格等于 `scope`、`teaching`、`language`、`inputs`、`result`；用例 5 为 HTTP 200，响应体严格等于 `{ status: "invalid", issues: [{ path: [], code: "negative_before_income" }] }`，且 `adapter.calls` 为空（同 `ai-interpret-fa-s48.test.ts` 的 `tax_loss` 断言）；请求夹带 `result`、多余或缺少字段、任一字段越界均 400 且适配器未被调用 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-fa-s49.test.ts` |
| 5 | 演示回答引用“3600000.00”“600000.00”“4110000.00”“1200000.00”（中英各一）；用例 1 说明商誉含在投资成本中；用例 3 引用“990000.00”并说明减记至零为限；用例 6 不出现“负商誉”“商誉”字样；教学模式关闭时无“会计原理”；D990 长度表含 `equityMethod` 的样例、用例 1、3、6 与最长上下文“五笔大额”（见下）× 中英 × 教学开 / 关，≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：财务会计用例在 FA-11 之后只用键盘从公司页清单打开 FA-12，页面显示 3,600,000.00、4,110,000.00、1,200,000.00 与分录预览；✦ 解读引用“4110000.00”并满足 PANEL-01 统一判据；真实 Chrome 390 px：页面无横溢，账面价值滚动表在自身框内横向滚动、首列固定；财务会计用例 ≤ 90 s；慢测文件与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 现有财务会计走查慢测 |
| 8 | 教材契约：新路由被接受、枚举外路由被拒绝；`GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 27 项，最后一项为 FA-12 | 契约测试 + HTTP 测试 | Linux CI | 既有契约与目录测试追加 |
| 9 | **写死的样例数与侧栏序列**（D1022 ④）：<br>• 现状表每一处按“改为”更新；<br>• 反向：PR 正文贴出命令 A 在 head 上的输出，应为空；<br>• 正向：贴出命令 B 的输出，现状表的每个测试文件至少命中一行：目录总数 27（`demo-textbook`、`companies-textbook-gui.slow`、`ledger-ratio-analysis-page`）、末项 FA-12 的准确跳转——无 `company` 的 `"#/equity-method?sample=FA-12"`（`companies-textbook-gui.slow`）与带 `company` 的 `"#/equity-method?company=TB01&sample=FA-12"`（`ledger-ratio-analysis-page`）、`demo-textbook` 的固定顺序 `MA-15 FA-12";`、`tail` 末项 `["FA-12", "/equity-method"]` 与 MA-6 按 ID 取 `listed.id === "MA-6"`、标题 “FA-10, FA-11, FA-12, FA-2”（走查慢测）、`shell.equityMethod`（`App.test`、`app-route-table-baseline`）；<br>• verify 不跑慢测，因此合并前在 head 上本地跑并贴结果：`companies-textbook-gui.slow`、`textbook-walkthrough-fa-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test` | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：<br>• 第一次 bundle-measure 实测 base 首屏，按“基线”条款处置；<br>• 单项按本 PR 实际 base → head，按下表；<br>• PR 正文列出首屏新增的全部源码行；<br>• **每个**合并候选 head（含每次 rebase）首屏绝对值 ≤ 154,104 B（D1041） | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（在开工时的 base 上先跑一次确认现值，再在 head 上运行；可直接复制；固定字符串，不用正则交替）：

```sh
# A：旧计数应全部消失
git grep -n -F -e "twenty-six" -e "toHaveLength(26)" -e "1 + 26" -e "9 + 17" -e "FA-10, FA-11, FA-2" -e "FAMA-11..29" -e 'FA-11 MA-15";' -e "samples.at(-17)" -- packages
# B：新计数、末项准确跳转、标题与侧栏
git grep -n -F -e "twenty-seven" -e "toHaveLength(27)" -e "1 + 27" -e "9 + 18" -e "FA-10, FA-11, FA-12, FA-2" -e '"#/equity-method?sample=FA-12"' -e '"#/equity-method?company=TB01&sample=FA-12"' -e 'MA-15 FA-12";' -e '["FA-12", "/equity-method"]' -e 'listed.id === "MA-6"' -e "shell.equityMethod" -- packages/infra/test packages/web/test
```

- 命令 A 若命中与样例数无关的既有行（例如其他测试恰好断言 26 个元素），PR 正文逐行说明为何保留，并由评审确认；不得为让命令 A 为空而改动无关断言。
- `docs/user` 不进命令 A：其中按版本保留的历史计数（现状表标“不改”的行）是有意保留的。

## 性能考虑

纯计算，6 个字段，常数次 BigInt 运算；无数据库读取。解读沿用通用 Bench，不另设。走查多一步；若财务会计用例超过 90 s，停下报 PO，不拆用例、不放宽（D11）。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏（推算 base 见“基线”） | ≤ +150 B（按本 PR 实际 base）；绝对值 ≤ 154,104 B（D1041） |
| 受影响路由 | • 新路由 `src/long-term-investment/EquityMethod.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +128 B（教材契约一个新路由）；<br>• 其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板 ≤ +400 B（本 PR 单项额度，只追加文案）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项、`ui/labels.ts` 中英各一条导航文案。首屏不得新增其他 import，不得引用 `core` 契约的值。
- 其他路由或共享块出现非零时，按 D1000 先例停下报 TL；只来自静态共享 chunk 的增量按 D1036 ④ 举证。
- 不得为凑预算缩短可见文案或删除无障碍属性；超出即停下报 TL。

## 可读性

- 页面上方一句话（见“设计”）；输入分两块：“取得”（成本、公允价值、持股比例，旁边即时显示 S 与比较结果）与“本年被投资单位”（净利润、其他综合收益、现金股利）。
- 结果按顺序排：初始计量 → 账面价值滚动表（每行：步骤、份额、账面价值）→ 明细三项 → 本年损益影响 → 成本法对照 → 分录预览（带“仅预览，不记账”标记）。
- 超额亏损时滚动表最后一行写“减记至零，备查登记 990,000.00”。
- 教学模式开启时，“会计原理”说明重大影响与权益法、负商誉为何计入营业外收入、现金股利为何冲减账面价值、超额亏损的处理，并预告 FA-13 合并报表的成本法 → 权益法调整。
- 数字右对齐、千分位；390 px 下滚动表横向滚动、首列固定。
- 代码：计算拆成具名函数（初始计量、份额、确认净损益前、净损益与超额亏损、期末与明细、成本法对照、分录、展示舍入），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。

## R3 与迁移

**R3**：需要（界面）。证据：中、英各一张样例结果；用例 1 含商誉一张；用例 3 超额亏损一张；用例 5 超出范围一张；字段错误一张；AI 解读面板一张；红绿主题各一张；390 px 一张。

**迁移**：不加。

## 不在范围

- 取得时公允价值与账面价值不等的调整（按公允价值调整被投资单位净利润）、顺流与逆流内部交易未实现损益的抵销、其他实质上构成净投资的长期权益、减值、增资与减资、处置、成本法与权益法之间的转换：后续练习，另立候选。
- 从总账自动取数、生成并过账凭证：本页是计算器；长期股权投资的账簿接入仍在 FAMA §1 “以后再做”。
- 对子公司的成本法核算与合并报表：S49 ② FAMA-31。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1042 | FAMA-30 FA-12 长期股权投资（权益法）设计：新页面 `/equity-method`（“总账与结账”组、递延所得税之后）与 ✦ 范围 `equityMethod`（服务端重算，上下文顶层严格为 `scope`/`teaching`/`language`/`inputs`/`result`，不发公司、科目与台账）；输入成本、可辨认净资产公允价值、持股 20 %–50 %、被投资单位净利润、其他综合收益变动与现金股利；取得时公允价值等于账面价值、无内部交易、无减值；各份额按持股比例逐项舍入到分（半分远离零），后续用分值相加；成本 < 份额时负商誉计入营业外收入并调增投资成本，成本 > 份额时商誉含在成本中不调整；按“其他综合收益 → 现金股利 → 净损益”确认，净亏损以账面价值减记至零为限，超出部分备查登记；确认净损益之前账面价值 < 0 为整组规则 `invalid`，计算器与 HTTP 都为 `{ status: "invalid", issues: [{ path: [], code: "negative_before_income" }] }`（HTTP 200，不调用 AI），结果不变式只对 `ok` 检查；D990 最长上下文用“五笔大额”用例；明细投资成本 / 损益调整 / 其他综合收益三项之和恒等于期末账面价值；附成本法对照与最多五笔分录预览（负数借贷对调，零额不出现）；样例与对照用例 1–6 为手算常数；目录追加在最后（FA-12 在 MA-15 之后），全仓写死的样例数 26 → 27 逐处列出，合并前本地跑慢测；本项到合并前独占 FA 共享面；首屏单项 ≤ +150 B、绝对值 ≤ 154,104 B；需要独立 QA | 设计 | 本文；S49 D1040、D1041；FAMA-28 D1025、FAMA-29 D1031 先例 |
