# FAMA-34 第十七批教学样例：其他债权投资（FVOCI 债务工具，FA-16，S51）

- 来源：[FIN-SCOPE](FIN-SCOPE-financial-instruments.md) 第二片 FIN-2（D1054），本文设计 D1059（PO 提议，待评审）。排入 [S51](S51.md) 第 ① 项，甲线；首屏预算见 S51 D1058（TL 已裁定）。
- 基线：main `51f014c`（FAMA-33 #803、GL-COST-02 #805 已合并）。“现状”表的计数（30 → 31、43 → 44）是该基线上的实测值。开工时在当时的 main 上重新 grep，与本表不符时以实际为准，并在 PR 正文写明。
- 不加迁移；实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

同一只债券，若业务模式是“既收取合同现金流又出售”，就分类为以公允价值计量且其变动计入其他综合收益的金融资产（其他债权投资）。学员常错在：
- 以为分类变了利息收入也变——其实利息收入仍按摊余成本 × 实际利率，与 FIN-1 完全相同；
- 把公允价值变动记进当期损益；
- 每期按“公允价值 − 上期公允价值”算变动，而忘了摊余成本本身也在变：正确做法是先算累计其他综合收益 = 公允价值 − 摊余成本，本期变动 = 本期累计 − 上期累计；
- 处置时忘了把累计其他综合收益转入投资收益（债务工具要转，权益工具不转，FIN-3 对照）。

本页与 FAMA-33 用同一只债券（FA-15 的输入），学员能并排看到“同一债券、两种分类”只差公允价值这一层。

所依教材（只记来源与章名）：CPA《会计》金融工具章（以公允价值计量且其变动计入其他综合收益的金融资产）；中级《中级会计实务》金融资产章。

## 现状（main `51f014c`）

- 教学样例 30 个，目录 `order` 末项 `"FA-15"`，路由 `/debt-investment`；侧栏“总账与结账”组依次是 …、`/lease-liability`、`/debt-investment`（`shell.debtInvestment`，`web/src/app/navigation.ts` 第 70 行）、`/costing-postings`。
- 解读范围 43 个（`grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts`），最后一项 `debtInvestment`（第 146 行，`inputs` 为 `z.record(z.string(), z.string())`）。
- FIN-1 纯函数：`core/src/contracts/debt-investment-calc.ts` 的 `debtInvestmentExact`（r̂ 的分子 k 与各行精确现值）与公开层 `calculateDebtInvestment`；字段规则 `debtInvestmentFieldIssue`；`effective-interest.ts` 的 `hundredths` 与求实际利率函数。**本项只调用，不复制、不改它们**。
- 财务会计走查慢测 43 行，`walkFa15` 在 `walkFa14` 之后，上限 90 s。
- 全仓写死的样例数与侧栏序列（D1022 ④）：

  | 位置 | 现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts` 第 68 行 `later` | `… FA-14 FA-15";` | 末尾追加 ` FA-16` |
  | 同文件 `tail` 末项 `["FA-15", "/debt-investment"],`（第 125 行） | — | 其后追加 `["FA-16", "/fvoci-debt"],` |
  | 同文件第 132 行 “all thirty samples”、第 137 行 `toHaveLength(30)` | 30 | 31（“thirty-one”） |
  | `infra/test/http/companies-textbook-gui.slow.test.ts` 第 139 行标题 “thirty samples (… FA-15 from FAMA-11..33)”、第 152 行 `1 + 30`、第 154 行 `/^FA-15 ·/u`、第 156 行 “打开 FA-15”、第 159 行 `"#/debt-investment?sample=FA-15"` | 30 / FA-15 | 31（“thirty-one samples”，标题追加 “, FA-16”，“FAMA-11..34”）/ 末行 FA-16，“打开 FA-16”，`"#/fvoci-debt?sample=FA-16"` |
  | `web/test/ledger-ratio-analysis-page.test.tsx` 第 39 行注释 “9 + 21 = 30”、第 62 行映射末项 FA-15、第 92 行 `toHaveLength(30)` | 30 | 31（“9 + 22 = 31”，追加 `"FA-16": "#/fvoci-debt?company=TB01&sample=FA-16",`） |
  | `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts` 第 19 行标题 “… FA-14, FA-15, FA-2” | FA-15 | “… FA-15, FA-16, FA-2”；`walkFa15` 之后加 `walkFa16` |
  | `web/test/App.test.tsx` 第 403、460 行两处侧栏序列 | — | 各在 `shell.debtInvestment` 之后插入 `shell.fvociDebt` |
  | `web/test/app-route-table-baseline.ts` 第 287 行之后 | — | 在 `/debt-investment` 之后、`/costing-postings` 之前插入 `/fvoci-debt` 的路由行与导航行 |
  | `docs/user/teaching-samples.md` | 30 | 新增“FAMA-34 起样例共 31 个”一条；目录行数改为 31，括号追加“FAMA-33 时是 30 行”；样例表追加 FA-16 |
  | `docs/user/ui-guide.md` | 30 | 追加一行：“FAMA-34 起目录 31 行，新增 FA-16；‘总账与结账’组在债权投资之后新增‘其他债权投资（FVOCI）’” |
  | `docs/user/ledger.md` | — | FA-15 一节之后新增 FA-16 一节 |
  | `docs/user/ai.md` 范围表 | 43 | 追加 `fvociDebt`，“范围总数 44” |

## 设计（D1059）

- 新页面 `/fvoci-debt`（`web/src/financial-instruments/FvociDebt.tsx`）。
  - 名称：“其他债权投资（FVOCI）”（en “Debt investment at FVOCI”）。
  - 导航短键 `shell.fvociDebt`，放在“总账与结账”组，债权投资之后、成本结转过账之前。
  - `?sample=FA-16` 预填深链，读取一次后从地址中去掉。
  - 边输入边算；页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“其他债权投资的利息收入与摊余成本和债权投资完全相同；每期末把账面价值调到公允价值，公允价值与摊余成本之差累计在其他综合收益里；出售时，这笔累计额转入投资收益。”
- **假设**（页面注明）：FIN-1 的全部假设（分期付息、到期还本、每期利率、整期、购买日即计息起点）；公允价值由用户给出，本页不估值；处置发生在第 d 期期末、当期收息之后，处置日公允价值取出售价款，先重估再终止确认；不计提减值（FIN-4）。

### 输入

| 键 | 中文 | 规则 |
| --- | --- | --- |
| `faceValue`、`couponRatePercent`、`periods`、`price`、`transactionCosts` | 同 FAMA-33 | 同 FAMA-33，用 `debtInvestmentFieldIssue` 判定，不复制规则 |
| `disposalPeriod` | 处置期（第几期期末出售） | 整数，1 ≤ d ≤ `periods` |
| `fairValues` | 第 1..d−1 期期末公允价值 | 数组，恰 d − 1 项；每项 0.00 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
| `disposalPrice` | 出售价款 | 0.00 ≤ x ≤ 999,999,999.99，最多 2 位小数 |

- **字段问题**（页面显示在字段旁；解读请求 400）：
  - 码集沿用 FIN-1 的 `DebtInvestmentFieldCode`（`invalid_decimal` / `invalid_integer` / `too_small` / `too_large`），只新增 `count_mismatch`；
  - `disposalPeriod`：非整数 `invalid_integer`，< 1 `too_small`，> `periods` `too_large`；`periods` 本身不合规时只报 `periods`，不判 `disposalPeriod`；
  - `fairValues` 不是数组或项数 ≠ d − 1：`{ path: ["fairValues"], code: "count_mismatch" }`（d 不合规时不判项数）；
  - 某项不合规：`{ path: ["fairValues", i], code }`（i 从 0 起），`code` 为 `invalid_decimal` / `too_small`（< 0）/ `too_large`；`disposalPrice` 同。
- **持有至到期**用 d = n、出售价款 = 面值表达，走同一规则，不设模式开关。
- 页面：选定处置期后，公允价值块显示 d − 1 行（“第 i 期期末公允价值”）；改小 d 时截去尾部，改大时追加空行，已填的保留。d = 1 时块内显示“处置前没有期末公允价值”。

### 整组规则

只有 FIN-1 的两条：`rate_below_zero`、`rate_above_limit`，由 `calculateDebtInvestment` 判定。`invalid` 的键集与 FAMA-33 **完全相同**，恰为 `status`、`reason`、`initialAmount`、`undiscountedCashFlows` 四个（#800 评审定的统一键集），不加公允价值或处置相关键。

### 计算

纯函数 `calculateFvociDebt`，契约 `core/src/contracts/fvoci-debt.ts`（超 250 行时拆 `-calc`、`-schema`）。全部金额以分为整数运算。

1. 调用 `calculateDebtInvestment` 取 FIN-1 的公开结果；`invalid` 时原样返回。取摊销表第 1..d 行，记第 i 行期末摊余成本为 AC_i。利息收入、票面利息、摊销与 FIN-1 **逐格相同**。
2. 第 i 期（i < d）：公允价值 FV_i；累计其他综合收益 A_i = FV_i − AC_i（A_0 = 0）；本期公允价值变动 Δ_i = A_i − A_{i−1}。
3. 处置（第 d 期期末，当期计息与收息之后），**先重估、后终止确认**：
   - 处置日公允价值取出售价款：FV_d = P；A_d = P − AC_d；Δ_d = A_d − A_{d−1}，与前几期一样记入其他综合收益；
   - 处置时账面价值 `carryingAmount` = AC_d + A_d = P，因而不会为负；终止确认没有处置差额（不设该键）；
   - 转出其他综合收益 `ociReclassified` = A_d，转入投资收益；
   - 处置总收益 `totalGain` = 转出 = P − AC_d。
   - 理由：本页承诺“每期末把账面价值调到公允价值”，处置日也不例外；不采用“以上期公允价值加本期摊销作为账面价值、差额计投资收益”的简化，因为它在上期公允价值很低的溢价债券上会得到负的资产账面价值（评审反例，见用例 10）。
4. `totalInterestIncome` = 第 1..d 行利息收入之和（d = n 时等于 FIN-1 的合计）。
5. 不变式（AC2）：对 1 ≤ i ≤ d，A_i = FV_i − AC_i，期末账面价值 AC_i + A_i = FV_i ≥ 0；Σ Δ_1..d = A_d；`carryingAmount` = P；`totalGain` = `ociReclassified` = P − AC_d；每笔分录借贷相等、每行 > 0；第 1..d 行的六个 FIN-1 键与 FIN-1 同一输入的对应行逐键相等；全程损益合计（利息收入 + 总收益）= 票面利息 × d + P − C。

### 分录预览（只预览，不记账）

按下列顺序；同一分录内先借后贷；金额为 0 的行不出现，整笔为 0 的分录不出现：

1. `initialRecognition`、`firstInterest`、`firstCoupon`：与 FAMA-33 相同，只是科目键换为 `fvociDebtCost`、`fvociDebtAdjustment`（其余 `interestReceivable`、`investmentIncome`、`bank` 不变）。
2. `firstFairValueChange`（仅 d ≥ 2 且 Δ_1 ≠ 0）：Δ_1 > 0 时借 其他债权投资—公允价值变动 / 贷 其他综合收益；< 0 时相反。
3. `disposalFairValueChange`（仅 Δ_d ≠ 0）：处置日重估，方向规则同上，金额 |Δ_d|。d = 1 时这是唯一一笔公允价值变动分录。
4. `disposal`：借 银行存款 P；贷 其他债权投资—成本（面值）；利息调整余额 J = AC_d − 面值，J > 0 贷、J < 0 借（|J|）；公允价值变动余额 A_d，> 0 贷、< 0 借（|A_d|）。因 P = 面值 + J + A_d，本笔无投资收益行。
5. `ociReclassification`（仅 A_d ≠ 0）：A_d > 0 时借 其他综合收益 / 贷 投资收益；< 0 时相反。

- 第 2..d 期的计息、收息与第 2..d−1 期的公允价值变动分录不预览，页面注明“其余各期分录同理，见上表”。
- 步骤名恰为七个，顺序 `initialRecognition`、`firstInterest`、`firstCoupon`、`firstFairValueChange`、`disposalFairValueChange`、`disposal`、`ociReclassification`。
- 科目键恰为七个：`fvociDebtCost`、`fvociDebtAdjustment`、`fvociDebtFairValueChange`、`interestReceivable`、`investmentIncome`、`bank`、`otherComprehensiveIncome`。

### 样例 FA-16（自编，与 FA-15 同一只债券）

面值 1,250,000.00，每期票面利率 4.72 %，5 期，价款 995,000.00，交易费用 5,000.00；处置期 d = 3；第 1、2 期末公允价值 1,050,000.00、1,100,000.00；出售价款 1,150,000.00。

- 初始入账金额 C 1,000,000.00；k = 99,953,186,689,068,726，实际利率 9.9953 %；票面利息 59,000.00。
- 表：

  | 期 | 期初摊余成本 | 利息收入 | 摊销 | 期末摊余成本 | 公允价值 | 本期变动 | 累计其他综合收益 |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | 1 | 1,000,000.00 | 99,953.19 | 40,953.19 | 1,040,953.19 | 1,050,000.00 | 9,046.81 | 9,046.81 |
  | 2 | 1,040,953.19 | 104,046.58 | 45,046.58 | 1,085,999.77 | 1,100,000.00 | 4,953.42 | 14,000.23 |
  | 3 | 1,085,999.77 | 108,549.14 | 49,549.14 | 1,135,548.91 | 1,150,000.00 | 450.86 | 14,451.09 |

  第 3 行（处置期）的公允价值取出售价款，先按它重估，再终止确认。
- 合计利息收入 312,548.91；利息调整余额 J = −114,451.09；处置时账面价值 1,150,000.00；转出 14,451.09；处置总收益 14,451.09（= 1,150,000.00 − 1,135,548.91）。
- 损益合计 312,548.91 + 14,451.09 = 327,000.00 = 59,000 × 3 + 1,150,000 − 1,000,000。
- 分录七笔：
  1. 借 成本 1,250,000.00 / 贷 利息调整 250,000.00、银行存款 1,000,000.00；
  2. 借 应收利息 59,000.00、利息调整 40,953.19 / 贷 投资收益 99,953.19；
  3. 借 银行存款 59,000.00 / 贷 应收利息 59,000.00；
  4. 借 公允价值变动 9,046.81 / 贷 其他综合收益 9,046.81；
  5. 处置日重估：借 公允价值变动 450.86 / 贷 其他综合收益 450.86；
  6. 借 银行存款 1,150,000.00、利息调整 114,451.09 / 贷 成本 1,250,000.00、公允价值变动 14,451.09；
  7. 借 其他综合收益 14,451.09 / 贷 投资收益 14,451.09。

### 对照用例（未写明的输入同样例）

1. **中途累计为负**：第 2 期末公允价值 1,080,000.00。
   - Δ 依次 9,046.81、−15,046.58、20,450.86；A 依次 9,046.81、−5,999.77、14,451.09。
   - 处置分录、转出与总收益 14,451.09 都与样例相同：总收益只取决于出售价款与摊余成本，与中间各期的公允价值无关。
2. **第 1 期末即出售**：d = 1，`fairValues` 为空，出售价款 1,045,000.00。
   - 合计利息收入 99,953.19；Δ_1 = A_1 = 4,046.81；J = −209,046.81；转出与总收益 4,046.81。无 `firstFairValueChange`。
   - 分录：重估 借 公允价值变动 4,046.81 / 贷 其他综合收益 4,046.81；处置 借 银行存款 1,045,000.00、利息调整 209,046.81 / 贷 成本 1,250,000.00、公允价值变动 4,046.81；转出 借 其他综合收益 4,046.81 / 贷 投资收益 4,046.81。
3. **持有至到期**：d = 5；公允价值 1,050,000.00、1,100,000.00、1,120,000.00、1,240,000.00；出售价款 1,250,000.00。
   - Δ 依次 9,046.81、4,953.42、−29,549.14、65,498.26、−49,949.35；A 依次 9,046.81、14,000.23、−15,548.91、49,949.35、0.00；
   - 合计利息收入 545,000.00（= FA-15）；J = 0.00；转出与总收益 0.00。
   - 分录：重估 借 其他综合收益 49,949.35 / 贷 公允价值变动 49,949.35；处置 借 银行存款 1,250,000.00 / 贷 成本 1,250,000.00；无转出分录。
4. **公允价值恰等于摊余成本**：d = 3；公允价值 1,040,953.19、1,085,999.77；出售价款 1,135,548.91。
   - 每个 Δ 与 A 为 0；只有分录 1、2、3 与处置分录（借 银行存款 1,135,548.91、利息调整 114,451.09 / 贷 成本 1,250,000.00），无公允价值变动分录、无转出分录。
5. **公允价值为零**：d = 2；第 1 期末公允价值 0.00；出售价款 0.00。
   - Δ 依次 −1,040,953.19、−45,046.58；A_2 = −1,085,999.77；合计利息收入 203,999.77；J = −164,000.23；每期末账面价值 0.00；转出与总收益 −1,085,999.77。
   - 处置分录无银行存款行：借 利息调整 164,000.23、公允价值变动 1,085,999.77 / 贷 成本 1,250,000.00；转出 借 投资收益 1,085,999.77 / 贷 其他综合收益 1,085,999.77。
6. **溢价，处置时累计为负**：面值 100,000.00，票面 6.00，5 期，价款 103,000.00，交易费用 1,000.00；d = 2；第 1 期末公允价值 102,000.00；出售价款 101,500.00。
   - C 104,000.00；k = 50,742,048,471,776,629；AC_1 103,277.17，Δ_1 −1,277.17；第 2 行利息收入 5,240.50，AC_2 102,517.67；Δ_2 259.50，A_2 −1,017.67；
   - 合计利息收入 10,517.67；J = 2,517.67；转出与总收益 −1,017.67。
   - 处置分录：借 银行存款 101,500.00、公允价值变动 1,017.67 / 贷 成本 100,000.00、利息调整 2,517.67；转出 借 投资收益 1,017.67 / 贷 其他综合收益 1,017.67（方向与样例相反）。
7. **实际利率上界**：面值 100.00，票面 0.00，1 期，价款 50.00，交易费用 0；d = 1；出售价款 60.00。
   - k = 10^18；利息收入 50.00；AC_1 100.00；Δ_1 = A_1 = −40.00；总收益 −40.00。
   - 分录：重估 借 其他综合收益 40.00 / 贷 公允价值变动 40.00；处置 借 银行存款 60.00、公允价值变动 40.00 / 贷 成本 100.00；转出 借 投资收益 40.00 / 贷 其他综合收益 40.00。
8. **实际利率为负**：FAMA-33 用例 6 的五个输入（面值 100,000.00，票面 4.00，5 期，价款 120,000.00，交易费用 0.01），d = 1，出售价款 100,000.00。`{ "status": "invalid", "reason": "rate_below_zero", "initialAmount": "120000.01", "undiscountedCashFlows": "120000.00" }`。
9. **全上限**，即 D990 最长上下文：面值、价款、交易费用 999,999,999.99，票面 20.00，60 期；d = 60；59 个公允价值与出售价款都为 999,999,999.99。
   - C 1,999,999,999.98；k = 99,834,017,860,375,982；
   - Δ_1 = −999,668,035.71；Δ_2 = 365,105.61，A_2 = −999,302,930.10；第 60 行期初 1,091,073,726.13，利息收入 108,926,273.86，期末 999,999,999.99；A_59 = −91,073,726.14；Δ_60 = 91,073,726.14，A_60 = 0.00；
   - 合计利息收入 11,000,000,000.01；J = 0.00；转出与总收益 0.00。
10. **溢价、上期公允价值为零（评审反例）**：同用例 6，只把第 1 期末公允价值改为 0.00。
    - Δ_1 = A_1 = −103,277.17，第 1 期末账面价值 0.00；Δ_2 = 102,259.50，A_2 = −1,017.67；处置时账面价值 101,500.00。
    - 处置、转出分录与总收益 −1,017.67 都与用例 6 相同。任何一期的账面价值都不为负；若按旧简化“AC_2 + A_1”会得到 −759.50，本设计不采用。
### 结果 JSON（解读上下文的 `result`）

在 FIN-1 结果上加公允价值与处置，符合 FIN-SCOPE 白名单（只收窄）。摊销表摘录取第 1..d 行中的第 1、2 行与第 d 行（d ≤ 3 时就是全部行，不重复），`scheduleRows` = d。每行在 FIN-1 的六键后加 `fairValue`、`fairValueChange`、`accumulatedOci`；第 d 行（处置行）的 `fairValue` 为出售价款，三键都有值，无 `null`。样例：

```json
{
  "status": "ok",
  "initialAmount": "1000000.00", "interestAdjustment": "-250000.00", "couponCash": "59000.00",
  "effectiveRatePercent": "9.9953", "totalInterestIncome": "312548.91", "scheduleRows": 3,
  "scheduleExcerpt": [
    { "period": 1, "opening": "1000000.00", "interestIncome": "99953.19", "coupon": "59000.00", "amortisation": "40953.19", "closing": "1040953.19", "fairValue": "1050000.00", "fairValueChange": "9046.81", "accumulatedOci": "9046.81" },
    { "period": 2, "opening": "1040953.19", "interestIncome": "104046.58", "coupon": "59000.00", "amortisation": "45046.58", "closing": "1085999.77", "fairValue": "1100000.00", "fairValueChange": "4953.42", "accumulatedOci": "14000.23" },
    { "period": 3, "opening": "1085999.77", "interestIncome": "108549.14", "coupon": "59000.00", "amortisation": "49549.14", "closing": "1135548.91", "fairValue": "1150000.00", "fairValueChange": "450.86", "accumulatedOci": "14451.09" }
  ],
  "disposal": {
    "period": 3, "price": "1150000.00", "amortisedCost": "1135548.91", "carryingAmount": "1150000.00",
    "ociReclassified": "14451.09", "totalGain": "14451.09"
  },
  "entries": [
    { "step": "initialRecognition", "lines": [
      { "side": "debit", "account": "fvociDebtCost", "amount": "1250000.00" },
      { "side": "credit", "account": "fvociDebtAdjustment", "amount": "250000.00" },
      { "side": "credit", "account": "bank", "amount": "1000000.00" } ] },
    { "step": "firstInterest", "lines": [
      { "side": "debit", "account": "interestReceivable", "amount": "59000.00" },
      { "side": "debit", "account": "fvociDebtAdjustment", "amount": "40953.19" },
      { "side": "credit", "account": "investmentIncome", "amount": "99953.19" } ] },
    { "step": "firstCoupon", "lines": [
      { "side": "debit", "account": "bank", "amount": "59000.00" },
      { "side": "credit", "account": "interestReceivable", "amount": "59000.00" } ] },
    { "step": "firstFairValueChange", "lines": [
      { "side": "debit", "account": "fvociDebtFairValueChange", "amount": "9046.81" },
      { "side": "credit", "account": "otherComprehensiveIncome", "amount": "9046.81" } ] },
    { "step": "disposalFairValueChange", "lines": [
      { "side": "debit", "account": "fvociDebtFairValueChange", "amount": "450.86" },
      { "side": "credit", "account": "otherComprehensiveIncome", "amount": "450.86" } ] },
    { "step": "disposal", "lines": [
      { "side": "debit", "account": "bank", "amount": "1150000.00" },
      { "side": "debit", "account": "fvociDebtAdjustment", "amount": "114451.09" },
      { "side": "credit", "account": "fvociDebtCost", "amount": "1250000.00" },
      { "side": "credit", "account": "fvociDebtFairValueChange", "amount": "14451.09" } ] },
    { "step": "ociReclassification", "lines": [
      { "side": "debit", "account": "otherComprehensiveIncome", "amount": "14451.09" },
      { "side": "credit", "account": "investmentIncome", "amount": "14451.09" } ] }
  ]
}
```

- `disposal` 恰有六键：`period`、`price`、`amortisedCost`、`carryingAmount`、`ociReclassified`、`totalGain`；不设处置差额键（恒为 0）。
- 处置分录内先借后贷，借方按 银行存款、利息调整、公允价值变动，贷方按 成本、利息调整、公允价值变动 的顺序；处置分录不含投资收益行。
- `invalid` 同 FAMA-33 的四键。结果不发 k、精确分数与完整表。键名与顺序以此为准。
- 页面显示第 1..d 行完整表与至多七笔分录。

### 演示回答（`infra/src/demo-ai-fvoci-debt.ts`）

- 样例：引用“312548.91”“450.86”“14451.09”，说明利息收入与债权投资相同、公允价值变动进其他综合收益、处置日先按价款重估再把累计额转入投资收益、总收益等于价款减摊余成本。
- 用例 1 说明中途累计为负不影响总收益；用例 6 说明处置时累计为负则转出方向相反；用例 3 说明持有至到期时总收益为 0；用例 8 说明无法求出实际利率，不出现表中数字。
- 教学模式开启时说明“其他债权投资与债权投资只差公允价值一层”“累计法：先算公允价值 − 摊余成本”，并写明“减值与权益工具（FIN-3、FIN-4）不在本页”。中英各一。

### 解读范围 `fvociDebt`

- 请求 `{ kind: "fvociDebt", inputs }`，`inputs` 为 `z.record(z.string(), z.unknown())`（含数组，先例 `costingPosting`），服务端用 `fvociDebtInputSchema` 严格解析并用同一纯函数重算；夹带 `result`、缺键或多余键、任一字段问题 → 400，`adapter.calls` 为空。整组 `invalid` 返回 200 并照常解读。
- 上下文顶层键严格为 `scope` / `teaching` / `language` / `inputs`（原样，`fairValues` 至多 59 项）/ `result`。
- 不发送：同 FIN-SCOPE 的公共清单；完整表；k 与精确分数。

**工具输入边界**（D900）：
- 五个 FIN-1 字段沿用 FAMA-33 的边界测试，不重复写组件层；本页只测 `disposalPeriod`、`fairValues`、`disposalPrice` 三层：
  - `disposalPeriod`：1 与 0，n 与 n + 1，1.5；
  - `fairValues`：项数 d − 1 与 d − 2、d；单项 0.00 与 −0.01，999,999,999.99 与 1,000,000,000.00，2 位与 3 位小数；
  - `disposalPrice`：同单项公允价值。
- 整组：用例 7 与“价款 49.99”（`rate_above_limit`，四键 JSON 同 FAMA-33）相邻；FAMA-33 用例 4 + d = 1 + 出售价款 100,000.00 为 `ok` 与用例 8 相邻。

## 冲突域

- **专属文件**：新 `contracts/fvoci-debt*.ts`、`application/fvoci-debt.ts`、`textbook/fa16-fvoci-debt.ts`（对照用例另拆）、`figures-fa16.ts`；`web/src/financial-instruments/FvociDebt.tsx` 及其子模块与标签；`infra/src/demo-ai-fvoci-debt.ts`；上述文件的单元与组件测试。新测试文件要在 `scripts/test-shard-weights.json` 中追加权重（D821）。
- **FA 共享面**：同一时刻只有一个修改者（S49 D1041，S51 甲线独占）。清单同 FAMA-33“冲突域”，场景测试为 `infra/test/scenarios/textbook/fa16-fvoci-debt.test.ts`，解读 HTTP 测试新增 `ai-interpret-fa-s51*.test.ts`，走查支持新增 `textbook-walkthrough-fa16.ts`。
- **共享但与乙线同碰**：`calculator-instructions.ts`（只追加 `fvociDebt` 一条）、`demo-ai-interpret.ts` 分派一行、D990 长度表、`scripts/test-shard-weights.json`。规则同 D1027 / D1041：后合并者 rebase 后只解决追加行冲突，有冲突解决的 rebase 不走 D1010 ③ 简化复审。
- **不碰**：迁移；`App.tsx`；`debt-investment*.ts`、`effective-interest.ts` 与 `DebtInvestment.tsx`（需改时停下报 PO）；成本结转过账（乙线）；`ai-interpret.css` 与面板组件。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-16 手算常数：单元测试断言样例每个键、第 1..3 行每格与七笔分录每行，对照用例 1–10 的每个给出值与分录行；场景测试只断言样例经 HTTP 往返后的合计利息收入、转出、总收益、行数与七个步骤名 | 单元 + 场景 | Linux CI | 新增 `core/test/application/fvoci-debt.test.ts`、`infra/test/scenarios/textbook/fa16-fvoci-debt.test.ts` |
| 2 | 不变式（§计算 5）对全部 `ok` 用例、全上限与固定种子随机输入（≥ 2,000 组，含 d = 1、d = n、公允价值 0 与上限）成立；第 1..d 行的六个 FIN-1 键与 `calculateDebtInvestment` 同输入逐键相等；用例 10 无负账面价值；`invalid` 的键集恰为四个且无表与分录；字段边界三层各测 N 与 N+1 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：深链预填，显示 1,000,000.00、9.9953 %、312,548.91、14,451.09、3 行表与七笔分录；改处置期时公允价值行数随之变化且保留已填值；d = 1 显示说明；用例 4 无转出分录；用例 8 显示 `invalid` 说明且无表；字段错误在字段旁并由 `role="alert"` 朗读；只用键盘可完成；中英、红绿主题；缺键测试。组件测试只断言代表值与行数 | 组件测试 | Linux CI | 新增 `web/test/fvoci-debt.test.tsx` |
| 4 | 解读：`result` 与样例 JSON 逐键逐值相等；用例 2 摘录一行、`disposal.period` 1；用例 8 为四键 `invalid`；顶层键集严格为五个；夹带 `result`、项数不符、越界 → 400 且 `adapter.calls` 为空 | HTTP 测试 | Linux CI | 新增 `ai-interpret-fa-s51*.test.ts` |
| 5 | 演示回答：引用“312548.91”“450.86”“14451.09”（中英）；教学关时无“会计原理”；D990 长度表含样例、用例 1、3、6、8 与全上限 × 中英 × 教学开 / 关，每条 ≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查：财务会计用例在 FA-15 之后只用键盘打开 FA-16，显示 312,548.91 与 14,451.09；✦ 引用“14451.09”并满足 PANEL-01；真实 Chrome 390 px 无横溢、表在自身框内横滚；用例 ≤ 90 s；慢测与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 财务会计走查慢测 |
| 8 | 教材契约：新路由被接受；`GET /api/v1/demo/textbook` 严格解析，31 项，末项 FA-16 | 契约 + HTTP | Linux CI | 既有测试追加 |
| 9 | 写死计数（D1022 ④）：现状表逐处更新；PR 贴命令 A（空）与命令 B（每个测试文件至少一行）在 head 上的输出；合并前本地跑 `companies-textbook-gui.slow`、`textbook-walkthrough-fa-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test` 并贴结果 | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：按 S51 D1058（见下“预期 bundle 增长”）；PR 列出首屏新增全部源码行 | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3；回执写 40 位 head、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（main `51f014c` 实测；`thirty` 单词在 `capital-budgeting` 测试中另有无关用法，故命令用整句）：

```sh
# A：旧计数与旧末项应全部消失
git grep -n -F -e "all thirty samples" -e "FAMA-09: thirty samples" -e "toHaveLength(30);" -e "1 + 30);" -e "9 + 21" -e "FA-14, FA-15, FA-2" -e "FAMA-11..33" -e 'FA-14 FA-15";' -e '"#/debt-investment?sample=FA-15"' -- packages/infra/test/http packages/web/test/ledger-ratio-analysis-page.test.tsx
# B：新计数、末项准确跳转、固定顺序、tail 末项、标题与侧栏
git grep -n -F -e "thirty-one samples" -e "toHaveLength(31)" -e "1 + 31" -e "9 + 22" -e "FA-15, FA-16, FA-2" -e "FAMA-11..34" -e '"#/fvoci-debt?sample=FA-16"' -e '"#/fvoci-debt?company=TB01&sample=FA-16"' -e 'FA-15 FA-16";' -e '["FA-16", "/fvoci-debt"]' -e "shell.fvociDebt" -- packages/infra/test packages/web/test
```

- 命令 A 若命中与样例数无关的既有行，PR 正文逐行说明为何保留，由评审确认；不得为让命令 A 为空而改无关断言。`docs/user` 不进命令 A。

## 性能考虑

- 计算量 = FIN-1 一次（二分 ≤ 60 次、60 次精确现值）+ 至多 59 次整数加减。组件测试在全上限下断言一次计算 ≤ 50 ms（Linux CI）；超出停下报 PO，不得改用浮点或降低精度（D11）。
- 公允价值行至多 59 个输入框；改处置期只增删尾部行，不重建整块。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项 ≤ +120 B（按本 PR 实际 base）；绝对上限 154,700 B（S51 D1058 ②，TL 已裁定；超出即停下报 TL）。开工时在当时的 main 上重测基线（GL-COST-02 合并后 154,520 B）。共享 chunk 变动按 D1036 ④ 举证 |
| 受影响路由 | 新路由 `src/financial-instruments/FvociDebt.tsx` 合计 ≤ 20,480 B；FIN-1 纯函数若被抽成与 `/debt-investment` 共享的 chunk，`DebtInvestment` 路由的变化按 D1036 ④ 举证，不复制代码；公司页 ≤ +128 B；其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 面板 ≤ +450 B（只追加文案，D1052）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项、`ui/labels.ts` 中英各一条导航文案（FAMA-33 实测这四样合计约 +88 B）。

## 可读性

- **输入**：两块。“债券”块同 FAMA-33 的五个字段；“公允价值与处置”块依次为处置期、各期末公允价值、出售价款。
- **结果顺序**：初始计量 → 第 1..d 行表（八列，表下注明“累计其他综合收益 = 公允价值 − 摊余成本；本期变动 = 本期累计 − 上期累计”）→ 处置（处置日重估、账面价值 = 价款、转出、总收益，注明“处置日先按价款重估再终止确认；总收益 = 价款 − 摊余成本，与中间各期公允价值无关”）→ 分录预览（注明“仅预览，不记账”）。
- **教学模式开启时**：说明 FVOCI 债务工具与摊余成本计量的异同、累计法、处置转出，以及与 FIN-3 权益工具“不转损益”的对比；关时不显示。
- **展示**：数字右对齐、千分位；390 px 下表横向滚动、首列固定。
- **代码**：具名函数（取 FIN-1 行、累计与变动、处置、分录、展示），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要（界面）。中、英样例各一张；用例 1、3、8 各一张；AI 面板一张；红、绿主题各一张；390 px 一张。
- **迁移**：不加。

## 不在范围

- 减值（FIN-4）；FVOCI 权益工具与 FVTPL（FIN-3）；重分类；期中处置与部分处置；处置日的应计利息；持仓台账与过账（FIN-SCOPE“以后再做”）。
- 第 2..d 期逐期分录的完整预览。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1059 | FAMA-34 / FIN-2 设计：<br>① 新页面 `/fvoci-debt`、样例 FA-16、范围 `fvociDebt`，导航在债权投资之后；<br>② 输入为 FIN-1 五字段 + 处置期 d（1..n）+ d − 1 个期末公允价值 + 出售价款；项数不符与 d 越界是字段问题（400），整组 `invalid` 只有 FIN-1 两种、键集恰为四个；持有至到期用 d = n 表达，无模式开关；<br>③ 调用 `calculateDebtInvestment`，第 1..d 行与 FIN-1 逐格相同，不复制实际利率法；累计法 A_i = FV_i − AC_i，Δ_i = A_i − A_{i−1}；处置在第 d 期期末收息后，先以出售价款为处置日公允价值重估（Δ_d 记入其他综合收益），再终止确认：账面价值 = P、无处置差额，转出 A_d = P − AC_d = 总收益；任何一期账面价值都不为负（#806 评审反例）；<br>④ 分录七步（三笔公允价值相关分录视金额出现），科目键七个；<br>⑤ ✦ `result` 在 FIN-1 结果上加三列摘录（第 d 行同样有值）与 `disposal` 六键，符合 FIN-SCOPE 白名单；`inputs` 为 `z.record(z.string(), z.unknown())`；<br>⑥ 首屏单项 ≤ +120 B，绝对上限按 S51 D1058 | 产品 / 设计（PO 提议） | FIN-SCOPE D1054；FAMA-33 D1055；#800 评审（`invalid` 键集）；S51 |
