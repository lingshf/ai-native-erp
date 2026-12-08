# FAMA-33 第十六批教学样例：债权投资摊余成本与实际利率法（FA-15，S50）

- 来源：[FIN-SCOPE](FIN-SCOPE-financial-instruments.md) 第一片 FIN-1（D1054），本文设计 D1055。S49 ④ 的产出；排入 S50，具体派发顺序与并行线由 S50 计划定（TL）；首屏绝对上限已由 TL 定为 154,600 B（D1056，见 [S49](S49.md) 决定表）。
- 基线：main `ad5d03c`（#799 GL-COST-01 已合并）。“现状”表的计数（29 → 30）是该基线上的实测值。开工时在当时的 main 上重新 grep，与本表不符时以实际为准，并在 PR 正文写明。
- 不加迁移；实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

以摊余成本计量的债权投资（“持有至到期”类债券）是金融工具一章的入门题型，也是 FIN-2、FIN-4、FIN-5 的计算基础。学员最常错在：
- 交易费用没有计入初始入账金额；
- 把票面利率当作实际利率；
- 利息调整的方向（折价借记、溢价贷记）；
- 教材用取整后的实际利率（如 10%）算表，最后一期要倒挤尾差，学员不知道尾差从哪里来。

本页按精确实际利率计算，并显示到 4 位小数；同时在教学说明里交代教材的近似写法。

所依教材（只记来源与章名）：
- OpenStax《Principles of Accounting, Volume 1》长期负债章（债券溢价、折价与实际利率法摊销）；
- CPA《会计》金融工具章（以摊余成本计量的金融资产）；
- 中级《中级会计实务》金融资产章。

## 现状（main `ad5d03c`）

- 教学样例 29 个，目录 `order` 末项 `"FA-14"`，FA-14 路由 `/lease-liability`；侧栏“总账与结账”组依次是 …、`/consolidation-elimination`、`/lease-liability`（`shell.leaseLiability`）、`/costing-postings`（`shell.costingPostings`，GL-COST-01）。
- 解读范围 42 个（`grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts`），最后两项 `leaseLiability`、`costingPosting`。
- 财务会计走查慢测：`walkFa14` 在 `walkFa13` 之后（第 39 行）；文件 42 行；上限 90 s。
- 先例：FA-14（每行余额按剩余现金流的精确现值舍入，没有倒挤；两层输出；`exact-decimal.ts` 的 `roundedUnits` 与 `fixed`）。
- 全仓写死的样例数与侧栏序列（D1022 ④）：

  | 位置 | 现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts` 固定顺序 `later` | `… FA-12 FA-13 FA-14";` | 末尾追加 ` FA-15`（`… FA-13 FA-14 FA-15";`） |
  | 同文件 `tail` 末项 `["FA-14", "/lease-liability"],` | 18 项 | 其后追加 `["FA-15", "/debt-investment"],`，19 项 |
  | 同文件标题 “twenty-nine”、`toHaveLength(29)` | 29 | 30（“thirty”） |
  | `infra/test/http/companies-textbook-gui.slow.test.ts` 标题 “twenty-nine … FA-14 from FAMA-11..32”、`1 + 29`、末行 `/^FA-14 ·/u`、“打开 FA-14”、`"#/lease-liability?sample=FA-14"` | 29 / FA-14 | 30（“thirty”，标题追加 “, FA-15”，“FAMA-11..33”）/ 末行 FA-15，“打开 FA-15”，`"#/debt-investment?sample=FA-15"` |
  | `web/test/ledger-ratio-analysis-page.test.tsx` 注释 “9 + 20 = 29”、映射末项 FA-14、`toHaveLength(29)` | 29 | 30（“9 + 21 = 30”，追加 `"FA-15": "#/debt-investment?company=TB01&sample=FA-15",`） |
  | `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts` 标题 “… FA-13, FA-14, FA-2” | FA-14 | “… FA-13, FA-14, FA-15, FA-2”；`walkFa14` 之后加 `walkFa15` |
  | `web/test/App.test.tsx` 两处侧栏序列 `shell.leaseLiability` 之后、`shell.costingPostings` 之前 | — | 插入 `shell.debtInvestment` |
  | `web/test/app-route-table-baseline.ts` 路由表与导航行 | — | 各在 lease-liability 之后、costing-postings 之前插入 `/debt-investment` 一项 |
  | `docs/user/teaching-samples.md` | 29 | 新增“FAMA-33 起样例共 30 个”一条；目录行数改为 30，括号追加“FAMA-32 时是 29 行”；样例表追加 FA-15 |
  | `docs/user/ui-guide.md` | 29 | 追加一行：“FAMA-33 起目录 30 行，新增 FA-15；‘总账与结账’组在租赁负债之后新增‘债权投资（摊余成本）’” |
  | `docs/user/ledger.md` | — | FA-14 一节之后新增 FA-15 一节 |
  | `docs/user/ai.md` 范围表 | 42 | 追加 `debtInvestment`，“范围总数 43” |

## 设计（D1055）

- 新页面 `/debt-investment`（`web/src/financial-instruments/DebtInvestment.tsx`）。
  - 名称：“债权投资（摊余成本）”（en “Debt investment (amortised cost)”）。
  - 导航短键 `shell.debtInvestment`，放在“总账与结账”组，租赁负债之后、成本结转过账之前（计算器相邻）。
  - `?sample=FA-15` 预填深链，读取一次后从地址中去掉。
  - 边输入边算；页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“以摊余成本计量的债权投资，按价款加交易费用入账；求出使未来现金流现值等于入账金额的实际利率，每期按期初摊余成本乘以实际利率确认利息收入，它与票面利息的差额就是利息调整的摊销，到期时摊余成本正好等于面值。”
- **假设**（页面注明）：
  - 分期付息、到期一次还本；每期末收息，期数与每期票面利率由用户给出（**每期**利率，不做年 / 月换算，不按日计息）；
  - 购买日即计息起点，不含已到付息期但尚未领取的利息；
  - 分类已确定为以摊余成本计量，本页不做业务模式与 SPPI 测试，不计提减值（FIN-4），不记账。
- **输入**：

  | 键 | 中文 | 规则 |
  | --- | --- | --- |
  | `faceValue` | 面值 | 0.01 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `couponRatePercent` | 每期票面利率（%） | 0.00 ≤ x ≤ 20.00，最多 2 位小数 |
  | `periods` | 期数 | 整数，1 ≤ n ≤ 60 |
  | `price` | 支付价款 | 0.01 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
  | `transactionCosts` | 交易费用 | 0 ≤ x ≤ 999,999,999.99，最多 2 位小数 |

- **整组规则**（字段都合规时检查，返回 HTTP 200 `invalid`，页面在结果区说明，不显示摊销表）。记 C = 初始入账金额：
  - `rate_below_zero`：C > 未折现现金流合计（每期票面利息 × n + 面值），实际利率为负；
  - `rate_above_limit`：C < 按每期 100% 折现的现值，实际利率超过每期 100%。
  - 两者不会同时成立；按上面的顺序检查。
- **计算**（纯函数 `calculateDebtInvestment`，契约 `core/src/contracts/debt-investment.ts`；实际利率法部分放在 `core/src/contracts/effective-interest.ts`，供 FIN-2、FIN-4、FIN-5 复用，D1054）。全部按**精确有理数**运算（BigInt）。
  1. **初始入账金额** `initialAmount` C = `price` + `transactionCosts`；**利息调整** `interestAdjustment` = C − 面值（正数为溢价，负数为折价）。
  2. **每期票面利息** `couponCash` c = round(面值 × 票面利率 / 100)，舍入到分，半分远离零。各期相同。
  3. **实际利率** r̂：设 PV(r) = Σ_{k=1..n} c / (1 + r)^k + 面值 / (1 + r)^n。r̂ 取满足 PV(k / 10^18) ≥ C 的最大 k / 10^18（0 ≤ k ≤ 10^18），用二分查找求，不超过 60 次比较。
     - PV 随 r 递减；r̂ 向下截断，所以 PV(r̂) ≥ C，且两者之差远小于 0.005。
     - 展示与上下文用 `effectiveRatePercent` = r̂ × 100，舍入到 4 位小数，半分远离零。
  4. **摊销表** `schedule`（n 行）：
     - 第 i 行期末 `closing` = round(剩余 n − i 期现金流按 r̂ 的**精确现值**)，舍入到分，半分远离零；最后一行期末 = 面值。
     - 期初 `opening`：第 1 行 = C，之后 = 上一行期末。
     - 票面利息 `coupon` = c；利息收入 `interestIncome` = 期末 − 期初 + c；利息调整摊销 `amortisation` = 利息收入 − c。
     - **这样做的好处**：每行余额锚定在精确现值上，舍入误差不逐期累积，最后一期没有倒挤与尾差。**利息收入恒 ≥ 0**：设 P_i 为剩余现金流按 r̂ 的精确现值，则 P_i = P_{i−1}(1 + r̂) − c，且 P_i ≥ 0、c 为整分。对非负数，舍入到分单调，平移整分不变，所以
       - i ≥ 2 时：期末 = round(P_{i−1}(1 + r̂)) − c ≥ round(P_{i−1}) − c = 期初 − c；
       - i = 1 时：期初 C ≤ P_0，而 C 是整分，所以 C ≤ round(P_0)，同理成立；
       - 最后一行：P_n = 面值，等式同样成立。
     - 实测（PO 用 Python `fractions` 复算）：以下随机输入中，每行 \|利息收入 − round(期初 × r̂)\| ≤ 0.01，没有负利息：
       - 小额穷举 68,187 组；
       - 大额与小额各半的随机输入 2,671 组；
       - 偏向高利率（低价）的随机输入 3,815 组。
  5. **合计** `totalInterestIncome` = 各行利息收入之和，恒等于 c × n + 面值 − C。
  6. **分录预览**（只预览，不记账）。按下列顺序，同一分录内先借后贷；金额为 0 的行不出现，整笔为 0 的分录不出现：
     - `initialRecognition`：借 债权投资—成本（面值），溢价时借 债权投资—利息调整（`interestAdjustment`）/ 折价时贷 债权投资—利息调整（−`interestAdjustment`），贷 银行存款（C）；
     - `firstInterest`：借 应收利息（c），摊销 > 0 时借 债权投资—利息调整（摊销），贷 投资收益（第 1 行利息收入），摊销 < 0 时贷 债权投资—利息调整（−摊销）；
     - `firstCoupon`：借 银行存款 / 贷 应收利息（c）。
  - **两层输出**：精确层 `debtInvestmentExact(inputs)`（r̂ 的分子 k 与各行精确现值）只供单元测试；公开层 `calculateDebtInvestment(inputs)` 是页面、HTTP 与解读上下文唯一使用的结果。
- **样例 FA-15**（自编，仿教材例题）：面值 1,250,000.00，每期票面利率 4.72 %，5 期，支付价款 995,000.00，交易费用 5,000.00。
  - 初始入账金额 1,000,000.00；利息调整 −250,000.00（折价）；每期票面利息 59,000.00；
  - r̂ 的 k = 99,953,186,689,068,726，实际利率 9.9953 %（教材取 10%：按 10% 折现的现值为 999,808.07，与 1,000,000 相差 191.93，所以教材要在最后一期倒挤）；
  - 摊销表：

    | 期 | 期初摊余成本 | 利息收入 | 票面利息 | 利息调整摊销 | 期末摊余成本 |
    | --- | --- | --- | --- | --- | --- |
    | 1 | 1,000,000.00 | 99,953.19 | 59,000.00 | 40,953.19 | 1,040,953.19 |
    | 2 | 1,040,953.19 | 104,046.58 | 59,000.00 | 45,046.58 | 1,085,999.77 |
    | 3 | 1,085,999.77 | 108,549.14 | 59,000.00 | 49,549.14 | 1,135,548.91 |
    | 4 | 1,135,548.91 | 113,501.74 | 59,000.00 | 54,501.74 | 1,190,050.65 |
    | 5 | 1,190,050.65 | 118,949.35 | 59,000.00 | 59,949.35 | 1,250,000.00 |

  - 合计利息收入 545,000.00 = 59,000 × 5 + 1,250,000 − 1,000,000；利息调整摊销合计 250,000.00；
  - 分录三笔：
    1. 借 债权投资—成本 1,250,000.00 / 贷 债权投资—利息调整 250,000.00、银行存款 1,000,000.00；
    2. 借 应收利息 59,000.00、债权投资—利息调整 40,953.19 / 贷 投资收益 99,953.19；
    3. 借 银行存款 59,000.00 / 贷 应收利息 59,000.00。
- **对照用例**（每个都完整给出五个输入）：
  1. **溢价**：面值 100,000.00，票面 6.00，5 期，价款 103,000.00，交易费用 1,000.00。
     - C = 104,000.00，利息调整 4,000.00；k = 50,742,048,471,776,629，实际利率 5.0742 %；
     - 期末依次为 103,277.17、102,517.67、101,719.62、100,881.09、100,000.00；
     - 利息收入依次为 5,277.17、5,240.50、5,201.95、5,161.47、5,118.91，合计 26,000.00；
     - 分录：借 成本 100,000.00、利息调整 4,000.00 / 贷 银行存款 104,000.00；借 应收利息 6,000.00 / 贷 投资收益 5,277.17、利息调整 722.83；借 银行存款 6,000.00 / 贷 应收利息 6,000.00。
  2. **平价**：面值 100,000.00，票面 4.00，5 期，价款 100,000.00，交易费用 0。
     - 实际利率 4.0000 %，每行利息收入 4,000.00，摊销 0.00，期末 100,000.00；
     - 初始分录只有两行，无利息调整；首期计息分录：借 应收利息 4,000.00 / 贷 投资收益 4,000.00。
  3. **零息**：面值 100,000.00，票面 0.00，5 期，价款 80,000.00，交易费用 0。
     - k = 45,639,552,591,273,230，实际利率 4.5640 %；
     - 期末依次为 83,651.16、87,468.97、91,461.01、95,635.25、100,000.00；
     - 利息收入依次为 3,651.16、3,817.81、3,992.04、4,174.24、4,364.75，合计 20,000.00；
     - 分录两笔，无 `firstCoupon`：借 成本 100,000.00 / 贷 利息调整 20,000.00、银行存款 80,000.00；借 利息调整 3,651.16 / 贷 投资收益 3,651.16。
  4. **实际利率为 0**：面值 100,000.00，票面 4.00，5 期，价款 120,000.00，交易费用 0（C 恰等于未折现合计）。
     - k = 0，实际利率 0.0000 %；每行利息收入 0.00，摊销 −4,000.00，期末依次为 116,000.00、112,000.00、108,000.00、104,000.00、100,000.00；合计 0.00；
     - 首期计息分录：借 应收利息 4,000.00 / 贷 利息调整 4,000.00，无投资收益行。
  5. **一期**：面值 100,000.00，票面 4.00，1 期，价款 99,000.00，交易费用 0。
     - k = 50,505,050,505,050,505，实际利率 5.0505 %；一行：期初 99,000.00，利息收入 5,000.00，摊销 1,000.00，期末 100,000.00；
     - 分录：借 成本 100,000.00 / 贷 利息调整 1,000.00、银行存款 99,000.00；借 应收利息 4,000.00、利息调整 1,000.00 / 贷 投资收益 5,000.00；借 银行存款 4,000.00 / 贷 应收利息 4,000.00。
  6. **实际利率为负**：同用例 4，交易费用 0.01。`invalid`，`reason` `rate_below_zero`，C 120,000.01，未折现合计 120,000.00。
  7. **实际利率过高**：面值 100,000.00，票面 4.00，5 期，价款 1.00，交易费用 0。`invalid`，`reason` `rate_above_limit`，C 1.00，未折现合计 120,000.00。
  8. **小额**：面值 0.01，票面 20.00，60 期，价款 0.01，交易费用 0。
     - 票面利息 round(0.002) = 0.00，等同零息，实际利率 0.0000 %；
     - 60 行，每行期初、期末都是 0.01，利息收入 0.00；
     - 只有 `initialRecognition` 一笔（借 成本 0.01 / 贷 银行存款 0.01）。
- **结果 JSON**（解读上下文的 `result`；金额为 2 位小数字符串）。上下文只发摊销表**摘录**：第 1、2 行与最后一行（n ≤ 3 时就是全部行，不重复），另附 `scheduleRows`（= n）。样例：

  ```json
  {
    "status": "ok",
    "initialAmount": "1000000.00", "interestAdjustment": "-250000.00", "couponCash": "59000.00",
    "effectiveRatePercent": "9.9953", "totalInterestIncome": "545000.00", "scheduleRows": 5,
    "scheduleExcerpt": [
      { "period": 1, "opening": "1000000.00", "interestIncome": "99953.19", "coupon": "59000.00", "amortisation": "40953.19", "closing": "1040953.19" },
      { "period": 2, "opening": "1040953.19", "interestIncome": "104046.58", "coupon": "59000.00", "amortisation": "45046.58", "closing": "1085999.77" },
      { "period": 5, "opening": "1190050.65", "interestIncome": "118949.35", "coupon": "59000.00", "amortisation": "59949.35", "closing": "1250000.00" }
    ],
    "entries": [
      { "step": "initialRecognition", "lines": [
        { "side": "debit", "account": "debtInvestmentCost", "amount": "1250000.00" },
        { "side": "credit", "account": "debtInvestmentAdjustment", "amount": "250000.00" },
        { "side": "credit", "account": "bank", "amount": "1000000.00" } ] },
      { "step": "firstInterest", "lines": [
        { "side": "debit", "account": "interestReceivable", "amount": "59000.00" },
        { "side": "debit", "account": "debtInvestmentAdjustment", "amount": "40953.19" },
        { "side": "credit", "account": "investmentIncome", "amount": "99953.19" } ] },
      { "step": "firstCoupon", "lines": [
        { "side": "debit", "account": "bank", "amount": "59000.00" },
        { "side": "credit", "account": "interestReceivable", "amount": "59000.00" } ] }
    ]
  }
  ```

  - `invalid` 时两种 `reason` 的键集相同，恰为 `status`、`reason`、`initialAmount`、`undiscountedCashFlows` 四个，没有其他键。用例 6：`{ "status": "invalid", "reason": "rate_below_zero", "initialAmount": "120000.01", "undiscountedCashFlows": "120000.00" }`；用例 7：`{ "status": "invalid", "reason": "rate_above_limit", "initialAmount": "1.00", "undiscountedCashFlows": "120000.00" }`。
  - 页面显示完整摊销表。
  - 科目键只有 `debtInvestmentCost`、`debtInvestmentAdjustment`、`interestReceivable`、`investmentIncome`、`bank` 五个；结果没有尾差键，也不发 k 或精确分数。
  - 键名与顺序以此为准。
- **演示回答**（`infra/src/demo-ai-debt-investment.ts`）：
  - 样例：引用“1000000.00”“9.9953”“545000.00”，说明入账金额为什么含交易费用、实际利率为什么高于票面利率（折价购入）、利息调整怎样逐期摊完、到期摊余成本等于面值。
  - 用例 1 说明溢价时利息收入低于票面利息；用例 3 说明零息债券没有收息分录；用例 6、7 说明为什么无法求出实际利率，不出现摊销表数字。
  - 教学模式开启时说明“摊余成本”“实际利率法”“教材取整利率与最后一期倒挤，本页按精确实际利率、余额按剩余现金流现值舍入”，并写明“减值、公允价值计量与记账不在本页”。
  - 中英各一。
- **解读范围** `debtInvestment`：
  - 请求 `{ kind: "debtInvestment", inputs }`，服务端用同一纯函数重算；请求夹带 `result`、缺键或多余键、任一字段不合规 → 400。整组 `invalid` 仍返回 200 并照常解读。
  - 上下文顶层键严格为 `scope` / `teaching` / `language` / `inputs`（原样）/ `result`（上面的 JSON）。
  - 不发送：公司名称与编号、科目余额、凭证、任何台账数据、样例编号、完整摊销表、r̂ 的分子与精确分数。`rows` 恒为 1。

**工具输入边界**（D900）：
- 字段规则 `debtInvestmentFieldIssue` 在页面、核心 schema、HTTP 三层共用。
- 每个边界三层各测 N 与 N+1：
  - 面值、价款：0.01 与 0.00，上限与上限加 0.01；
  - 票面利率：0.00 与 −0.01，20.00 与 20.01；
  - 期数：1 与 0，60 与 61，以及 1.5；
  - 交易费用：0 与 −0.01，上限与上限加 0.01；
  - 小数位：2 位与 3 位。
- 整组：
  - 下界：用例 4 与用例 6（相差 0.01）分别为 `ok` 与 `rate_below_zero`。
  - 上界：面值 100.00，票面 0.00，1 期，交易费用 0。价款 50.00 为 `ok`：k = 10^18，实际利率 100.0000 %；一行，期初 50.00，利息收入 50.00，摊销 50.00，期末 100.00；分录两笔，无 `firstCoupon`：借 成本 100.00 / 贷 利息调整 50.00、银行存款 50.00；借 利息调整 50.00 / 贷 投资收益 50.00。价款 49.99 为 `rate_above_limit`，JSON 为 `{ "status": "invalid", "reason": "rate_above_limit", "initialAmount": "49.99", "undiscountedCashFlows": "100.00" }`。
- **全上限**：用作 D990 的最长上下文，三笔分录都出现，初始分录三行。输入为面值 999,999,999.99，票面 20.00，60 期，价款 999,999,999.99，交易费用 999,999,999.99。手算常数：
  - C = 1,999,999,999.98，利息调整 999,999,999.99（溢价），票面利息 200,000,000.00；
  - k = 99,834,017,860,375,982，实际利率 9.9834 %；
  - 第 1 行利息收入 199,668,035.72，摊销 −331,964.28，期末 1,999,668,035.70；第 2 行期末 1,999,302,930.09；
  - 最后一行期初 1,091,073,726.13，利息收入 108,926,273.86，期末 999,999,999.99；
  - 合计利息收入 11,000,000,000.01；
  - 单元测试断言这些值、不溢出，以及 AC2 的不变式。

## 冲突域

- **专属文件**（FA 共享面有其他修改者时可先做）：
  - 新 `contracts/effective-interest.ts`、`contracts/debt-investment.ts`（超 250 行时拆 `-calc`、`-figures`、`-schema`）；
  - `application/debt-investment.ts`、`textbook/fa15-debt-investment.ts`（对照用例另拆）、`figures-fa15.ts`；
  - `web/src/financial-instruments/`、`infra/src/demo-ai-debt-investment.ts`；
  - 上述文件的单元与组件测试。新测试文件要在 `scripts/test-shard-weights.json` 中追加权重（D821）。
- **FA 共享面**：同一时刻只有一个修改者；S49 D1041 的规则在 S50 沿用，以 S50 计划为准。包括：
  - `core/package.json` 子路径与边界数据、`package-exports.test.ts`；
  - 解读登记、范围枚举、`ai-interpret*.ts`、`calculator-instructions.ts`、`contexts.ts`、OpenAPI；
  - `catalogue-fa.ts` / `catalogue.ts` 的 `order`、`index.ts`、教材契约路由；
  - `demo-ai-interpret.ts` 分派一行、D990 长度表；
  - 解读 HTTP 测试（新增 `ai-interpret-fa-s50*.test.ts`）、场景测试 `infra/test/scenarios/textbook/fa15-debt-investment.test.ts`；
  - 走查支持 `textbook-walkthrough-fa15.ts` 与 `textbook-walkthrough-samples.ts`、财务会计走查慢测；
  - `web/src/app/` 的三个数据模块与 `ui/labels.ts`；`App.test.tsx`、`app-route-table-baseline.ts`；
  - 解读文案与 `interpret-labels-calculators.ts`；
  - 现状表所列 `docs/user/` 文件，以及 [FAMA 教学场景](FAMA-teaching-scenarios.md) §1 与 §2.1 的 FA-15 行。
- **不碰**：迁移；`App.tsx`；其他计算器页面与契约（包括 `lease-liability*`，不把 FA-14 改为调用新纯函数）；GL-COST-01 与成本结转过账页；`ai-interpret.css` 与面板组件。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-15 手算常数（公开层）：<br>• 单元测试：样例的每个键、完整摊销表每格与三笔分录每行都等于“设计”；对照用例 1–8 与上下界两组的每个键、每行与分录都等于“设计”（用例 8 逐行断言 60 行）。逐格金额只在这一层断言；<br>• 场景测试：样例经 HTTP 往返后的初始入账金额、实际利率、合计利息收入、行数与三笔分录的步骤名等于“设计”，不重复逐格断言 | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/debt-investment.test.ts`、`infra/test/scenarios/textbook/fa15-debt-investment.test.ts` |
| 2 | 精度与不变式（精确层断言分子 k 与分数，公开层断言字符串，两者分开写）：<br>• 样例、用例 1、3、5 与全上限的 k 等于“设计”，且 PV(k / 10^18) ≥ C > PV((k + 1) / 10^18)；上界组 k = 10^18 且 PV(1) = C（k 已到上限，不再比较 k + 1）；<br>• 对全部 `ok` 用例、边界组合与全上限：`interestAdjustment` = C − 面值；每笔分录借贷相等，每行金额 > 0；第 i 行期末 = round(剩余现金流按 r̂ 的精确现值)；最后一行期末 = 面值；每行期末 = 期初 + 利息收入 − 票面利息；下一行期初 = 上一行期末；每行利息收入 ≥ 0，且 \|利息收入 − round(期初 × r̂)\| ≤ 0.01；k = 0 时每行利息收入 = 0.00；`totalInterestIncome` = 利息收入之和 = c × n + 面值 − C；<br>• 固定种子的随机输入（小额与大额各半，并含偏向高利率的低价输入）同样满足上面各条；<br>• `invalid`：用例 6、7 与上界组价款 49.99 的 JSON 逐键相等（键集恰为四个），且没有摊销表与分录；上下界两组相邻输入的结果分别为 `ok` 与 `invalid`；<br>• 字段边界三层各测 N 与 N+1 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：<br>• 深链 `?sample=FA-15` 预填，显示初始入账金额、利息调整、实际利率（9.9953 %）、完整摊销表、合计利息收入与三笔分录；<br>• 组件测试只断言代表值，不逐格复算：样例显示 1,000,000.00、9.9953 %、545,000.00，第 1 行与最后一行期末，5 行；用例 1 的行数，用例 3 没有收息分录，用例 8 为 60 行；逐格金额由 AC1 单元测试负责；<br>• 用例 6、7 在结果区显示对应的 `invalid` 说明，且无摊销表与分录；<br>• 字段错误显示在该字段，并由 `role="alert"` 朗读；<br>• 只用键盘可完成全部输入；中英、红绿主题；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/debt-investment.test.tsx`（超 250 行时拆 `-keys`） |
| 4 | 解读：<br>• 服务端上下文的 `result` 与样例 JSON 逐键、逐值相等（含摘录只有三行、`scheduleRows` 5）；用例 5 摘录只有一行；用例 6、7 的 `result` 分别等于对应的 `invalid` JSON（键集恰为四个）；<br>• 顶层键集合严格等于 `scope`、`teaching`、`language`、`inputs`、`result`；<br>• 请求夹带 `result`、多余或缺少字段、任一字段越界均返回 400，且 `adapter.calls` 为空 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-fa-s50*.test.ts` |
| 5 | 演示回答：<br>• 引用“1000000.00”“9.9953”“545000.00”（中英各一）；教学模式关闭时，用例 3 不出现“收息”（en “coupon received”），用例 6 不出现“摊销”（en “amortis”）；<br>• 教学模式关闭时没有“会计原理”；<br>• D990 长度表含 `debtInvestment` 的样例、用例 1、3、6 与全上限 × 中英 × 教学开 / 关，每条 ≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查（E2E）：<br>• 财务会计用例在 FA-14 之后只用键盘从公司页清单打开 FA-15，页面显示 1,000,000.00、9.9953 %、545,000.00 与 5 行摊销表；<br>• ✦ 解读引用“1000000.00”，并满足 PANEL-01 统一判据；<br>• 真实 Chrome 390 px：页面无横溢，摊销表与分录表在自身框内横向滚动；<br>• 财务会计用例 ≤ 90 s；慢测文件与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 现有财务会计走查慢测 |
| 8 | 教材契约：新路由被接受、枚举外路由被拒绝；`GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 30 项，最后一项为 FA-15 | 契约测试 + HTTP 测试 | Linux CI | 既有契约与目录测试追加 |
| 9 | **写死的样例数与侧栏序列**（D1022 ④）：<br>• 现状表每一处都按“改为”更新；开工时先在 base 上跑命令 B 的旧值版本（即命令 A）确认现值；<br>• PR 正文贴出命令 A（应为空）与命令 B（每个测试文件至少命中一行）在 head 上的输出；<br>• 合并前在 head 上本地跑以下测试并贴结果：`companies-textbook-gui.slow`、`textbook-walkthrough-fa-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test` | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：<br>• 第一次 bundle-measure 在实际 base 上实测首屏；<br>• 单项按本 PR 的实际 base → head 计算，符合下表；<br>• PR 正文列出首屏新增的全部源码行；<br>• **每个**合并候选 head 的首屏绝对值不超过 154,600 B（D1056） | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3；回执写明 40 位 head、命令或场景原文与原始产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（main `ad5d03c` 上的实测值；开工时据实修正，并在 PR 正文写明修正处）：

```sh
# A：旧计数与旧末项应全部消失
git grep -n -F -e "twenty-nine" -e "toHaveLength(29)" -e "1 + 29" -e "9 + 20" -e "FA-13, FA-14, FA-2" -e "FAMA-11..32" -e 'FA-13 FA-14";' -e '"#/lease-liability?sample=FA-14"' -- packages
# B：新计数、末项准确跳转、固定顺序、tail 末项、标题与侧栏
git grep -n -F -e "thirty" -e "toHaveLength(30)" -e "1 + 30" -e "9 + 21" -e "FA-13, FA-14, FA-15, FA-2" -e '"#/debt-investment?sample=FA-15"' -e '"#/debt-investment?company=TB01&sample=FA-15"' -e 'FA-14 FA-15";' -e '["FA-15", "/debt-investment"]' -e "shell.debtInvestment" -- packages/infra/test packages/web/test
```

- 命令 A 若命中与样例数无关的既有行，PR 正文逐行说明为何保留，由评审确认；不得为让命令 A 为空而改动无关断言。
- `docs/user` 不进命令 A。

## 性能考虑

纯计算。
- 求 r̂：二分查找最多 60 次 PV 比较，每次最多 60 项。
- 摊销表：60 次精确现值。
- 分母为 (10^18 + k)^60，约 1,100 位十进制数；BigInt 无溢出问题，但不能用浮点。
- PO 用 Python `fractions` 复算全上限一次约 0.03 s。
- 组件测试在全上限输入下断言一次计算 ≤ 50 ms（Linux CI）。超出时停下报 PO，可改为把比较化成整数交叉相乘，但不得降低 10^−18 的精度或改用浮点（D11）。
- 走查多一步；财务会计用例超过 90 s 时停下报 PO。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项 ≤ +150 B（按本 PR 实际 base）；绝对值 ≤ 154,600 B（D1056）。开工时先在 main `ad5d03c6` 上重测基线（GL-COST-01 实测 154,418 B）；若不一致，以实测为准并在 PR 正文报告，上限不随之调整。共享 chunk 的变动按 D1036 ④ 举证 |
| 受影响路由 | • 新路由 `src/financial-instruments/DebtInvestment.tsx` 合计 ≤ 20,480 B；<br>• 公司页 ≤ +128 B；<br>• 其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 共用解读面板 ≤ +450 B（只追加文案，参照 D1052）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项、`ui/labels.ts` 中英各一条导航文案。
- 其他路由或共享块出现非零时，按 D1000 先例停下报 TL；只来自静态共享 chunk 的增量按 D1036 ④ 举证。

## 可读性

- **输入**：一块，依次为面值、每期票面利率、期数、支付价款、交易费用；旁边即时显示“初始入账金额 = 价款 + 交易费用”。
- **结果顺序**：
  1. 初始计量：入账金额、利息调整（标明溢价或折价）、每期票面利息、实际利率；
  2. 摊销表，表下注明“每期期末摊余成本按剩余现金流的现值舍入到分，利息收入 = 期末 − 期初 + 票面利息”；
  3. 合计利息收入；
  4. 分录预览，注明“仅预览，不记账”。
- **教学模式开启时**，“会计原理”说明：摊余成本与实际利率法；溢价和折价时利息调整的方向；教材取整利率、在最后一期倒挤与本页写法的区别；并写明“分类判断、减值、公允价值计量与记账不在本页”。
- **展示**：数字右对齐、千分位；390 px 下表格横向滚动、首列固定。
- **代码**：计算拆成具名函数（初始计量、PV 比较、求实际利率、摊销表、分录、展示舍入），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出改动文件中最长的三个文件与三个函数（D940）。

## R3 与迁移

**R3**：需要（界面）。证据：
- 中、英样例结果各一张；
- 用例 1（溢价）一张、用例 3（零息）一张、用例 6（`invalid`）一张；
- AI 解读面板一张；
- 红、绿主题各一张；
- 390 px 一张。

**迁移**：不加。

## 不在范围

- 以下各项见 [FIN-SCOPE](FIN-SCOPE-financial-instruments.md)：
  - 其他债权投资（FIN-2）；
  - 交易性与 FVOCI 权益工具（FIN-3）；
  - 三阶段减值（FIN-4）；
  - 应付债券（FIN-5）；
  - 持仓台账与过账；
  - 非整期与按日计息。
- 购买时已到付息期但尚未领取的利息、到期收回本金的分录、提前处置。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1055 | FAMA-33 FA-15 债权投资摊余成本设计（FIN-1）：<br>• 新页面 `/debt-investment`（“总账与结账”组、租赁负债之后）与 ✦ 范围 `debtInvestment`（服务端重算，上下文顶层严格为 `scope`/`teaching`/`language`/`inputs`/`result`，摊销表只发第 1、2 行与最后一行的摘录与行数，不发 k）；<br>• 五个输入（面值、每期票面利率 0.00–20.00、期数 1–60、价款、交易费用），初始入账金额 = 价款 + 交易费用；<br>• 实际利率 r̂ 取使现值 ≥ 入账金额的最大 k / 10^18，展示 4 位小数；入账金额高于未折现合计为 `rate_below_zero`，低于按每期 100% 折现的现值为 `rate_above_limit`，均为 HTTP 200 `invalid`；<br>• 摊销表每行期末为剩余现金流按 r̂ 的精确现值舍入到分，利息收入 = 期末 − 期初 + 票面利息（不累积误差、最后一期不倒挤，利息收入恒 ≥ 0）；<br>• 三笔分录预览（初始确认、首期计息、首期收息），零行与零笔不出现；<br>• 样例、对照用例 1–8 与全上限为 PO 用精确分数复算的常数；<br>• 实际利率法纯函数放在 `effective-interest.ts` 供后续片复用；<br>• 写死的样例数 29 → 30（main `ad5d03c` 实测，开工时重新 grep）；首屏单项 ≤ +150 B，绝对值上限由 S50 计划定；需要独立 QA | 设计 | 本文；FIN-SCOPE D1054；FAMA-32 D1047 先例 |
