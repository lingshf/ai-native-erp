# FAMA-36 第十九批教学样例：债权投资三阶段减值（FA-18，S53）

- 来源：[FIN-SCOPE](FIN-SCOPE-financial-instruments.md) 第四片 FIN-4（D1054）。本文设计 D1070（PO 提议，待评审）。排入 [S53](S53.md) 第 ① 项，甲线。
- 基线：main `2eb1285`（S52 全部合并）。“现状”表的计数（样例 32 → 33；范围 46 → 47）是该基线上的实测值。开工时在当时的 main 上重新 grep，与本表不符时以实际为准，并在 PR 正文写明。
- 不加迁移。实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

FA-15 讲了债权投资按实际利率法计息，但没有讲减值。学员在预期信用损失上常错四处：
- 以为三个阶段的差别只是准备多少——其实阶段 1 计提未来 12 个月的预期信用损失，阶段 2、3 计提整个存续期的；**阶段 3 还改变计息基础**。
- 阶段 3 的利息收入按账面余额算——应按摊余成本（账面余额 − 损失准备）算。
- 以为本期判定为阶段 3，本期利息就改按摊余成本算——计息基础看**上期末**的阶段，本期判定只影响下一期。
- 以为预期信用损失不变就没有减值分录——阶段 3 少确认的利息计入损失准备，若预期信用损失不变，要转回同额。

本页在 FA-15 的同一只债券上，由学员逐期给出阶段与预期信用损失，算出每期的利息收入、信用减值损失与摊余成本。

所依教材（只记来源与章名）：CPA《会计》金融工具章（金融工具减值：预期信用损失三阶段）；中级《中级会计实务》金融资产章。

## 现状（main `2eb1285`）

- **样例与路由**：教学样例 32 个，目录 `order` 末项 `"FA-17"`，路由 `/fair-value-investment`。侧栏“总账与结账”组依次是 …、`/debt-investment`、`/fvoci-debt`、`/fair-value-investment`（`shell.fairValueInvestment`，`web/src/app/navigation.ts` 第 72 行）、`/costing-postings`（第 73 行）。
- **解读范围**：46 个（`git grep -c 'kind: z.literal(' -- packages/core/src/contracts/ai-interpret.ts`），最后一项 `costingRun`（第 155 行）。
- **FIN-1 纯函数**（只调用、不改）：
  - `contracts/debt-investment-calc.ts` 的 `debtInvestmentExact`，返回实际利率分子 k（÷ 10^18）、逐期表与拒绝原因；
  - `contracts/debt-investment.ts` 的字段规则（`DebtInvestmentFieldCode`）；
  - `contracts/debt-investment-figures.ts` 的 `money`、`ratePercent`；
  - `contracts/exact-decimal.ts` 的 `roundedUnits`（四舍五入，远离零）。
- **契约子路径**：FAMA-35 的先例，新增子路径要改三处：`packages/core/package.json` 的导出、`scripts/check-boundaries-data.mjs` 的 `applicationContracts`、`packages/core/test/package-exports.test.ts`。
- **首屏**：Linux CI 150,972 B（S52 评审），绝对上限 154,700 B（D1058 ③），余量 3,728 B。
- **全仓写死的样例数与侧栏序列**，按 D1022 ④ 逐处列出：

  | 位置 | 现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts` 第 69 行 `later` | `… FA-16 FA-17";` | 末尾追加 ` FA-18` |
  | 同文件 `tail` 末项 `["FA-17", "/fair-value-investment"],`（第 128 行） | — | 其后追加 `["FA-18", "/expected-credit-loss"],` |
  | 同文件第 135 行 “all thirty-two samples”、第 140 行 `toHaveLength(32)` | 32 | 33（“thirty-three”） |
  | `infra/test/http/companies-textbook-gui.slow.test.ts` 第 139 行标题 “thirty-two samples (… FA-17 from FAMA-11..35)”、第 152 行 `1 + 32`、第 154 行 `/^FA-17 ·/u`、第 156 行 “打开 FA-17”、第 159 行 `"#/fair-value-investment?sample=FA-17"` | 32 / FA-17 | 33（“thirty-three samples”，标题追加 “, FA-18”，“FAMA-11..36”）/ 末行 FA-18，“打开 FA-18”，`"#/expected-credit-loss?sample=FA-18"` |
  | `web/test/ledger-ratio-analysis-page.test.tsx` 第 40 行注释 “9 + 23 = 32”、第 65 行映射末项 FA-17、第 95 行 `toHaveLength(32)` | 32 | 33（“9 + 24 = 33”，追加 `"FA-18": "#/expected-credit-loss?company=TB01&sample=FA-18",`） |
  | `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts` 第 19 行标题 “… FA-16, FA-17, FA-2” | FA-17 | “… FA-17, FA-18, FA-2”；`walkFa17` 之后加 `walkFa18` |
  | `web/test/App.test.tsx` 第 405、464 行两处侧栏序列 | — | 各在 `shell.fairValueInvestment` 之后插入 `shell.expectedCreditLoss` |
  | `web/test/app-route-table-baseline.ts` 第 148–149 行与第 305 行 | — | 在 `/fair-value-investment` 之后插入 `/expected-credit-loss` 的路由行与导航行 |
  | `docs/user/teaching-samples.md` | 32 | 新增“FAMA-36 起样例共 33 个”一条；目录行数改为 33，括号追加“FAMA-35 时是 32 行”；样例表追加 FA-18 |
  | `docs/user/ui-guide.md` | 32 | 追加一行：“FAMA-36 起目录 33 行，新增 FA-18；‘总账与结账’组在交易性金融资产与 FVOCI 权益之后新增‘债权投资减值’” |
  | `docs/user/ledger.md` | — | FA-17 一节之后新增 FA-18 一节 |
  | `docs/user/ai.md` 范围表 | 46 | 追加 `expectedCreditLoss` 一行，写“范围总数 47”；表前加一句“各行的范围总数是该项合并时的值”（S52 评审已知缺口） |

## 设计（D1070）

- **新页面** `/expected-credit-loss`（`web/src/financial-instruments/ExpectedCreditLoss.tsx`）。
  - 名称：“债权投资减值（三阶段）”（en “Debt investment impairment: three stages”）。
  - 导航短键 `shell.expectedCreditLoss`，放在“总账与结账”组，交易性金融资产与 FVOCI 权益之后、成本结转过账之前。
  - `?sample=FA-18` 预填深链，读取一次后从地址中去掉。
  - 边输入边算。页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“账面余额照 FA-15 的摊余成本表走，减值不改变它。阶段决定两件事：损失准备按 12 个月还是整个存续期计量（由你给出），以及下一期按什么计息：阶段 1、2 按账面余额，阶段 3 按摊余成本。”
- **假设**（页面注明）：
  - 初始确认时不是已发生信用减值的资产（购入或源生的已发生信用减值的金融资产不在范围内），所以第 1 期按账面余额计息；
  - 各期票面利息照常收到；违约、核销、展期与终止确认不在范围内；
  - 预期信用损失由用户给出，本页不估计违约概率与违约损失率；
  - 只算到到期前一期，不处理到期收回。

### 输入

FA-15 的五个字段原样沿用：`faceValue`、`couponRatePercent`、`periods`、`price`、`transactionCosts`，规则与字段问题码同 FIN-1。另加：

| 键 | 中文 | 规则 |
| --- | --- | --- |
| `assessments` | 各期末评估 | 数组，1..n − 1 项（n 为期数，最多 59 项）；每项恰有 `stage`、`expectedLoss` 两键 |
| `assessments[i].stage` | 第 i + 1 期末阶段 | 整数 1..3 |
| `assessments[i].expectedLoss` | 第 i + 1 期末预期信用损失（损失准备期末余额） | 0.00 ≤ x ≤ 999,999,999.99，最多 2 位小数；且不超过该期末账面余额 |

- **评估期数 m** = 数组项数，表示第 1..m 期期末各有一次评估。
- **字段问题**（页面显示在字段旁；解读请求 400）。码集沿用 FIN-1 的 `invalid_decimal` / `invalid_integer` / `too_small` / `too_large` 与 FIN-2 的 `count_mismatch`，不新增码：
  - `assessments` 不是数组、0 项，或多于 n − 1 项（n 本身不合规时按 59 项判断）：`{ path: ["assessments"], code: "count_mismatch" }`。n = 1 时任何项数都是这个问题，页面说明“期数至少为 2，才能在到期前评估”。
  - `stage` 不是整数、小于 1 或大于 3：`{ path: ["assessments", i, "stage"], code }`。
  - `expectedLoss` 格式或范围不合规：`{ path: ["assessments", i, "expectedLoss"], code }`。
  - **账面余额上限**：其余字段都合规、实际利率存在时，再逐项检查 `expectedLoss` ≤ 第 i + 1 期末账面余额，超出报 `too_large`；页面在字段旁写出该期末账面余额。
  - 数组项不是对象，或键不恰为两个：服务端按 schema 返回 400；页面不会产生这种输入。
- **整组 `invalid`**：FIN-1 求不出实际利率时，结果为 `{ status: "invalid", reason }`，`reason` 与 FIN-1 相同；页面显示 FIN-1 的拒绝说明，不检查账面余额上限。

### 计算

纯函数 `calculateExpectedCreditLoss`，契约 `core/src/contracts/expected-credit-loss.ts`（超 250 行时拆 `-calc`、`-schema`、`-figures`）。先用 `debtInvestmentExact` 得出 k 与逐期表（第 i 行：期初账面余额 Gᵢ₋₁、按账面余额的利息 Rᵢ、票面利息、利息调整摊销、期末账面余额 Gᵢ），不复制其代码。全部金额以分为整数运算。记第 i 期末阶段 Sᵢ、预期信用损失 Eᵢ（E₀ = 0，S₀ = 1）。E₀ = 0 是样例的简化：第一次评估在第 1 期末录入。它不表示非购入或源生已发生信用减值的资产在初始确认时无须确认预期信用损失；按准则，初始确认时就应确认 12 个月的预期信用损失。

对 i = 1..m：
1. **计息基础**看上期末阶段 Sᵢ₋₁：
   - Sᵢ₋₁ ∈ {1, 2}：按账面余额，基础金额 Bᵢ = Gᵢ₋₁，利息收入 Iᵢ = Rᵢ（与 FA-15 同一行相同）；
   - Sᵢ₋₁ = 3：按摊余成本，Bᵢ = Gᵢ₋₁ − Eᵢ₋₁，Iᵢ = min(round(Bᵢ × k / 10^18), Rᵢ)。round 用 `roundedUnits`；取 min 只为排除到分取整后 Iᵢ 超过 Rᵢ 一分的情形，保证下一步的差额不为负。
2. **计入准备的利息差额** Uᵢ = Rᵢ − Iᵢ（≥ 0；按账面余额计息时为 0）。账面余额仍按 Rᵢ 推进，少确认的利息计入损失准备。
3. **本期信用减值损失** Lᵢ = Eᵢ − Eᵢ₋₁ − Uᵢ：> 0 为计提，< 0 为转回。
4. **期末摊余成本** = Gᵢ − Eᵢ（≥ 0，由上限保证）。
5. **合计**：利息收入 ΣI、信用减值损失 ΣL、损益 = ΣI − ΣL、期末账面余额 Gₘ、期末损失准备 Eₘ、期末摊余成本 Gₘ − Eₘ。

**不变式**（AC2）：
- 每期 Iᵢ − Lᵢ = Rᵢ − (Eᵢ − Eᵢ₋₁)：**给定相同的损失准备变动 Eᵢ − Eᵢ₋₁，计息基础的切换只改变利息收入与信用减值损失之间的划分，不改变当期损益**。阶段变化本身可以改变损益：例如由阶段 1 转为阶段 2，计量由 12 个月改为整个存续期，Eᵢ 通常增大，损益随之减少；
- ΣI − ΣL = ΣR − Eₘ；
- Uᵢ ≥ 0，Sᵢ₋₁ ≠ 3 时 Uᵢ = 0 且 Iᵢ = Rᵢ；
- Gᵢ 与 FA-15 同输入的逐期表逐行相等；
- 每笔分录借贷相等、每行 > 0。

### 分录预览（只预览，不记账）

按下列顺序预览第 1 期与第 m 期（m = 1 时只有第 1 期，不重复）；同一分录内先借后贷；金额为 0 的行不出现，整笔为 0 的分录不出现：

| 步骤 | 分录 |
| --- | --- |
| `firstInterest` / `lastInterest` | 借 应收利息（票面利息）、债权投资—利息调整（摊销 > 0 时）/ 贷 投资收益 Iᵢ、债权投资减值准备 Uᵢ、债权投资—利息调整（摊销 < 0 时） |
| `firstImpairment` / `lastImpairment` | Lᵢ > 0：借 信用减值损失 / 贷 债权投资减值准备；Lᵢ < 0：借 债权投资减值准备 / 贷 信用减值损失 |

- 初始确认与收到利息的分录同 FA-15，本页不重复，页面注明“见 FA-15”；第 2..m − 1 期注明“其余各期分录同理，见上表”。
- 科目键：`interestReceivable`、`debtInvestmentAdjustment`、`investmentIncome`、`lossAllowance`、`creditImpairmentLoss`。

### 样例 FA-18（自编）

FA-15 的同一只债券：面值 1,250,000.00，票面利率每期 4.72%，5 期，价款 995,000.00，交易费用 5,000.00，实际利率每期 9.9953%（FIN-1）。各期末评估：

| 期 | 期末阶段 | 期末预期信用损失 |
| --- | --- | --- |
| 1 | 1 | 8,000.00 |
| 2 | 2 | 45,000.00 |
| 3 | 3 | 200,000.00 |
| 4 | 3 | 230,000.00 |

- 表：

  | 期 | 期末阶段 | 计息基础 | 基础金额 | 按账面余额的利息 R | 利息收入 I | 计入准备的差额 U | 期末准备 E | 信用减值损失 L | 期末账面余额 | 期末摊余成本 |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | 1 | 1 | 账面余额 | 1,000,000.00 | 99,953.19 | 99,953.19 | 0.00 | 8,000.00 | 8,000.00 | 1,040,953.19 | 1,032,953.19 |
  | 2 | 2 | 账面余额 | 1,040,953.19 | 104,046.58 | 104,046.58 | 0.00 | 45,000.00 | 37,000.00 | 1,085,999.77 | 1,040,999.77 |
  | 3 | 3 | 账面余额 | 1,085,999.77 | 108,549.14 | 108,549.14 | 0.00 | 200,000.00 | 155,000.00 | 1,135,548.91 | 935,548.91 |
  | 4 | 3 | 摊余成本 | 935,548.91 | 113,501.74 | 93,511.09 | 19,990.65 | 230,000.00 | 10,009.35 | 1,190,050.65 | 960,050.65 |

  第 3 期末已判定为阶段 3，但第 3 期仍按账面余额计息；从第 4 期起才按摊余成本 935,548.91 计息。第 4 期少确认的 19,990.65 计入损失准备，所以本期只需计提 10,009.35，准备就从 200,000.00 到 230,000.00（200,000.00 + 19,990.65 + 10,009.35）。
- 合计：利息收入 406,060.00；信用减值损失 210,009.35；损益 196,050.65（= 按账面余额的利息合计 426,050.65 − 期末准备 230,000.00）。
- 分录：
  - ① 第 1 期利息：借 应收利息 59,000.00、利息调整 40,953.19 / 贷 投资收益 99,953.19；
  - ② 第 1 期减值：借 信用减值损失 8,000.00 / 贷 债权投资减值准备 8,000.00；
  - ③ 第 4 期利息：借 应收利息 59,000.00、利息调整 54,501.74 / 贷 投资收益 93,511.09、债权投资减值准备 19,990.65；
  - ④ 第 4 期减值：借 信用减值损失 10,009.35 / 贷 债权投资减值准备 10,009.35。

### 对照用例（未写明的输入同样例）

1. **回到阶段 2**：第 4 期末阶段 2、预期信用损失 60,000.00。
   - 第 4 期仍按摊余成本 935,548.91 计息（看第 3 期末阶段），利息收入 93,511.09、差额 19,990.65；信用减值损失 −159,990.65（转回）。
   - 第 4 期减值分录：借 债权投资减值准备 159,990.65 / 贷 信用减值损失 159,990.65。
   - 合计：利息收入 406,060.00；信用减值损失 40,009.35；损益 366,050.65；期末摊余成本 1,130,050.65。
2. **一直阶段 1**：四期都是阶段 1，预期信用损失 8,000.00、6,000.00、6,000.00、0.00。
   - 利息收入逐期与 FA-15 第 1..4 行相同，合计 426,050.65；差额都为 0.00。
   - 信用减值损失 8,000.00、−2,000.00、0.00、−6,000.00，合计 0.00；第 4 期减值分录：借 债权投资减值准备 6,000.00 / 贷 信用减值损失 6,000.00。
   - 期末准备 0.00；期末摊余成本 1,190,050.65；损益 426,050.65。
3. **首期即阶段 3**（m = 1）：第 1 期末阶段 3、预期信用损失 300,000.00。
   - 第 1 期仍按账面余额 1,000,000.00 计息，利息收入 99,953.19；信用减值损失 300,000.00；期末摊余成本 740,953.19；损益 −200,046.81。
   - 只预览 ①②；摘录只有 1 行。
4. **准备不变**（m = 2）：两期都是阶段 3，预期信用损失都为 300,000.00。
   - 第 2 期按摊余成本 740,953.19 计息，利息收入 74,060.63、差额 29,985.95；信用减值损失 −29,985.95（转回同额）。
   - 合计：利息收入 174,013.82；信用减值损失 270,014.05；损益 −96,000.23。
   - 第 2 期减值分录：借 债权投资减值准备 29,985.95 / 贷 信用减值损失 29,985.95。
5. **账面余额上限**（m = 1，阶段 1）：
   - 预期信用损失 1,040,953.19：期末摊余成本 0.00，信用减值损失 1,040,953.19，损益 −941,000.00；
   - 1,040,953.20：字段问题 `{ path: ["assessments", 0, "expectedLoss"], code: "too_large" }`，页面写出上限 1,040,953.19，不出结果。
6. **无实际利率**：面值 100,000.00、票面利率 4.00、5 期、价款 1.00、交易费用 0；一项评估（阶段 1、0.00）。结果为 `{ status: "invalid", reason }`，`reason` 与 FIN-1 同输入相同。
7. **期数为 1**：期数 1，一项评估 → `{ path: ["assessments"], code: "count_mismatch" }`。
8. **全上限**，即 D990 最长上下文：面值、价款都为 999,999,999.99，票面利率 20.00，60 期，交易费用 0.00；59 项都是阶段 3、预期信用损失 999,999,999.99。
   - 实际利率 20.0000%；第 1 期按账面余额计息，利息收入 200,000,000.00，信用减值损失 999,999,999.99。
   - 第 2..59 期按摊余成本 0.00 计息，利息收入 0.00、差额 200,000,000.00、信用减值损失 −200,000,000.00。
   - 合计：利息收入 200,000,000.00；信用减值损失 −10,600,000,000.01；期末准备 999,999,999.99；期末摊余成本 0.00。
   - 票面利息照常收到的假设使转回逐期出现；演示回答提示“实际收到利息时，应重新评估预期信用损失”。

### 结果 JSON（解读上下文的 `result`）

按 FIN-SCOPE 第 62 行白名单收窄：各期阶段、预期信用损失、损失准备余额与本期计提 / 转回、计息基础与利息收入的摘录。逐期表只发第 1、2 行与第 m 行（m ≤ 3 时就是全部行，不重复）。样例：

```json
{
  "status": "ok",
  "assessmentRows": 4,
  "excerpt": [
    { "period": 1, "stage": 1, "interestBasis": "grossCarrying", "interestBasisAmount": "1000000.00", "interestIncome": "99953.19", "allowanceUnwinding": "0.00", "expectedLoss": "8000.00", "impairment": "8000.00" },
    { "period": 2, "stage": 2, "interestBasis": "grossCarrying", "interestBasisAmount": "1040953.19", "interestIncome": "104046.58", "allowanceUnwinding": "0.00", "expectedLoss": "45000.00", "impairment": "37000.00" },
    { "period": 4, "stage": 3, "interestBasis": "amortisedCost", "interestBasisAmount": "935548.91", "interestIncome": "93511.09", "allowanceUnwinding": "19990.65", "expectedLoss": "230000.00", "impairment": "10009.35" }
  ],
  "totalInterestIncome": "406060.00",
  "totalImpairment": "210009.35",
  "closingLossAllowance": "230000.00"
}
```

- 摘录行恰八键，键名与顺序以此为准。`allowanceUnwinding` 是损失准备的本期变动之一，与 `impairment` 一起解释准备余额的变化（Eᵢ = Eᵢ₋₁ + Uᵢ + Lᵢ）。两项合计是白名单中“利息收入”“本期计提 / 转回”的逐期加总。
- `invalid` 时恰为 `status`、`reason` 两键，比 FIN-1 的四键更窄。
- **不发送**：FIN-SCOPE 公共清单；完整表；分录；票面利息、利息调整、实际利率、初始入账金额、期末账面余额、损益合计。页面照常显示这些。

### 演示回答（`infra/src/demo-ai-expected-credit-loss.ts`）

- **样例**：引用“8000.00”“935548.91”“93511.09”“19990.65”“10009.35”“230000.00”。说明：
  - 阶段 1 计提 12 个月的预期信用损失，阶段 2、3 计提整个存续期的；
  - 第 3 期末判定为阶段 3，第 4 期才按摊余成本 935548.91 计息；
  - 少确认的 19990.65 计入损失准备，所以本期只计提 10009.35，准备就达到 230000.00。这句的三个金额分别取自 `allowanceUnwinding`、`impairment`、`expectedLoss`，不倒推。
- **用例 1**：说明阶段回到 2 后，第 4 期仍按摊余成本计息（下一期才恢复），并说明转回 159990.65。
- **用例 4**：说明预期信用损失不变也有转回 29985.95，它抵消计入准备的差额。
- **用例 8**（全上限）：只引用合计，不逐行复述。
- **教学模式开启**时说明“给定相同的损失准备变动，计息基础的切换只改变利息收入与信用减值损失的划分，不改变当期损益；阶段变化改变计量期间时，准备变动和损益会随之变化”“E₀ = 0 是样例简化，初始确认时就应确认 12 个月的预期信用损失”“购入或源生的已发生信用减值的资产不在本页”。关时不显示“会计原理”段。中英各一。

### 解读范围 `expectedCreditLoss`

- 请求 `{ kind: "expectedCreditLoss", inputs }`，`inputs` 为 `z.record(z.string(), z.unknown())`（含数组，先例 `fairValueInvestment`）。服务端用 `expectedCreditLossInputSchema` 严格解析，并用同一纯函数重算。夹带 `result`、缺键或多余键、任一字段问题（含账面余额上限）→ 400，`adapter.calls` 为空。
- 上下文顶层键严格为 `scope` / `teaching` / `language` / `inputs`（原样，`assessments` 至多 59 项）/ `result`。
- 入口文案“✦ 解读这项减值”（en “✦ Explain this impairment”）。字段有问题时按钮禁用并说明原因；整组 `invalid` 时可解读。
- **工具输入边界**（D900）：
  - FIN-1 五个字段的边界同 FAMA-33；
  - `assessments` 项数 1 与 0、n − 1 与 n、59 与 60；
  - `stage` 1、3 与 0、4、`1.5`；
  - `expectedLoss` 0.00 与 −0.01、2 位与 3 位小数、999,999,999.99 与 1,000,000,000.00、期末账面余额与其 + 0.01。

## 冲突域

- **专属文件**：
  - 新 `contracts/expected-credit-loss*.ts`、`application/expected-credit-loss.ts`；
  - `textbook/fa18-expected-credit-loss.ts`（对照用例另拆）、`figures-fa18.ts`；
  - `web/src/financial-instruments/ExpectedCreditLoss.tsx` 及其子模块与标签；
  - `infra/src/demo-ai-expected-credit-loss.ts`；
  - 上述文件的单元与组件测试。新测试文件要在 `scripts/test-shard-weights.json` 中追加权重（D821）。
- **FA 共享面**：同一时刻只有一个修改者（S49 D1041，S53 甲线独占）。清单同 FAMA-35“冲突域”。场景测试为 `infra/test/scenarios/textbook/fa18-expected-credit-loss.test.ts`，解读 HTTP 测试新增 `ai-interpret-fa-s53*.test.ts`，走查支持新增 `textbook-walkthrough-fa18.ts`。
- **只追加**：`contracts/ai-interpret.ts` 范围并集、`calculator-instructions.ts`、`demo-ai-interpret.ts` 分派一行、D990 长度表、`docs/user/ai.md`、契约子路径三处、`ui/labels.ts` 中英各一条 `shell.expectedCreditLoss`。S53 没有其他新增范围的项。
- **不碰**：迁移；`App.tsx`；FIN-1..3 的文件（需改时停下报 PO）；贸易 GUI 测试（乙线 FLAKE-19）；`ai-interpret.css` 与面板组件。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-18 手算常数：单元测试断言样例 `result` 每个键、四行表每格与四笔分录每行，以及对照用例 1–8 的每个给出值与分录行。场景测试只断言样例经 HTTP 往返后的 `totalInterestIncome`、`totalImpairment`、`closingLossAllowance` 与 `assessmentRows` | 单元 + 场景 | Linux CI | 新增 `core/test/application/expected-credit-loss.test.ts`、`infra/test/scenarios/textbook/fa18-expected-credit-loss.test.ts` |
| 2 | 不变式（§计算）对全部用例、全上限与固定种子随机输入（≥ 2,000 组，含 m = 1、m = n − 1 = 59、阶段 1→3→1 往返、准备为 0 与等于账面余额、溢价与折价购入）都成立；账面余额逐行等于 `debtInvestmentExact` 同输入的表；字段边界各测 N 与 N+1 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：深链预填；表头写明“计息基础按上期末阶段”；第 4 行显示“摊余成本 935,548.91”、93,511.09、19,990.65、10,009.35，第 3 行显示“账面余额”；计息基础用文字标出，不只靠颜色；“添加一期 / 删除最后一期”增删尾行并保留已填值，项数到 n − 1 时“添加”禁用并说明；账面余额上限的错误在字段旁写出上限，由 `role="alert"` 朗读；只用键盘可完成；中英、红绿主题；缺键测试。组件测试只断言代表值与行数 | 组件测试 | Linux CI | 新增 `web/test/expected-credit-loss.test.tsx` |
| 4 | 解读：`result` 与样例 JSON 逐键逐值相等；用例 3 的 `excerpt` 1 行；全上限摘录 3 行、`assessmentRows` 59；用例 6 恰为两键；顶层键集严格为五个；夹带 `result`、多余键、60 项、超过账面余额上限 → 400，且 `adapter.calls` 为空 | HTTP 测试 | Linux CI | 新增 `ai-interpret-fa-s53*.test.ts` |
| 5 | 演示回答：样例中英都引用 §演示回答 的六个金额，并含“19990.65 + 10009.35”使准备由 200000.00 到 230000.00 的句子；用例 1 说明第 4 期仍按摊余成本；用例 4 含 29985.95；教学关时无“会计原理”。D990 长度表含样例、用例 1、3、4 与全上限 × 中英 × 教学开 / 关，每条 ≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查：财务会计用例在 FA-17 之后只用键盘打开 FA-18，显示 93,511.09 与 230,000.00；✦ 引用“935548.91”与“19990.65”，并满足 PANEL-01；真实 Chrome 390 px 无横溢，表在自身框内横滚；用例 ≤ 90 s；慢测与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 财务会计走查慢测 |
| 8 | 教材契约：新路由被接受；`GET /api/v1/demo/textbook` 严格解析，33 项，末项 FA-18 | 契约 + HTTP | Linux CI | 既有测试追加 |
| 9 | 写死计数（D1022 ④）：现状表逐处更新；PR 贴命令 A（空）与命令 B（每个测试文件至少一行）在 head 上的输出；合并前本地跑 `companies-textbook-gui.slow`、`textbook-walkthrough-fa-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test`，贴结果 | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：按下文“预期 bundle 增长”；PR 列出首屏新增的全部源码行 | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3；回执写 40 位 head、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（main `2eb1285` 实测）：

```sh
# A：旧计数与旧末项应全部消失
git grep -n -F -e "all thirty-two samples" -e "FAMA-09: thirty-two samples" -e "toHaveLength(32);" -e "1 + 32);" -e "9 + 23" -e "FA-16, FA-17, FA-2" -e "FAMA-11..35" -e 'FA-16 FA-17";' -e '"#/fair-value-investment?sample=FA-17"' -- packages/infra/test/http packages/web/test/ledger-ratio-analysis-page.test.tsx
# B：新计数、末项准确跳转、固定顺序、tail 末项、标题与侧栏
git grep -n -F -e "thirty-three samples" -e "toHaveLength(33)" -e "1 + 33" -e "9 + 24" -e "FA-17, FA-18, FA-2" -e "FAMA-11..36" -e '"#/expected-credit-loss?sample=FA-18"' -e '"#/expected-credit-loss?company=TB01&sample=FA-18"' -e 'FA-17 FA-18";' -e '["FA-18", "/expected-credit-loss"]' -e "shell.expectedCreditLoss" -- packages/infra/test packages/web/test
```

- main `2eb1285` 上，命令 A 还命中 `infra/test/http/journals.test.ts:231` 的 `toHaveLength(32)`（维度键数，与样例数无关）。须保留，PR 逐行说明。不得为让命令 A 为空而改无关断言。`docs/user` 不进命令 A。

## 性能考虑

- 计算是一次 `debtInvestmentExact`（FIN-1 的既有开销），加至多 59 次整数乘除。组件测试在全上限下断言一次计算 ≤ 50 ms（Linux CI）。超出停下报 PO，不得改用浮点（D11）。
- 评估行至多 59 行、118 个输入框；增删只动尾部行，不重建整块。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项 ≤ +120 B；按 TL 专项例外 D1075 放宽为 ≤ +130 B；绝对上限 154,700 B，不调高（D1058 ③）；超出即停下报 TL |
| 受影响路由 | 新路由 `src/financial-instruments/ExpectedCreditLoss.tsx` 合计 ≤ 20,480 B，按 D1075 放宽为 ≤ 21,300 B；公司页 ≤ +128 B。FIN-1 纯函数若因复用被抽成共享 chunk，`/debt-investment` 等旧路由按 D1063（每路由 ≤ +500 B，源码 diff 只改 import 路径），附 raw / gzip 拆分；其余路由 ±0 |
| 共用解读面板与 `_interpret-button.js` | 面板 ≤ +450 B（只追加文案，D1052）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册、导航数据、路由表各一项，`ui/labels.ts` 中英各一条导航文案。FAMA-35 实测这四样合计 +108 B。

## 可读性

- **输入**：一块“债券”（FA-15 五个字段，页面提示“与 FA-15 相同”），一块“各期末评估”（每行：期次、阶段下拉 1 / 2 / 3、预期信用损失）。
- **阶段的说明**：阶段下拉旁写明“1：信用风险未显著增加，12 个月预期信用损失”“2：显著增加，整个存续期”“3：已发生信用减值，整个存续期，下一期起按摊余成本计息”。
- **结果表**：列顺序按因果：期 → 期末阶段 → 计息基础（文字）→ 基础金额 → 按账面余额的利息 → 利息收入 → 计入准备的差额 → 期末准备 → 信用减值损失 → 期末账面余额 → 期末摊余成本。计息基础切换为“摊余成本”的行，用文字标签“按摊余成本”标出，**不只靠颜色**。
- **合计下的一句话**：“损益 = 按账面余额的利息合计 − 期末损失准备。给定相同的损失准备变动，计息基础的切换只改变利息收入与信用减值损失之间的划分。”
- **样例的简化**（教学模式开关都显示，在“各期末评估”块下）：“期初损失准备按 0 处理，第一次评估在第 1 期末录入；这是样例的简化，初始确认时就应确认 12 个月的预期信用损失。”
- **教学模式开启时**：说明计息基础看上期末阶段的原因，以及购入或源生的已发生信用减值资产不在本页。关时不显示。
- **展示**：数字右对齐、千分位；转回显示为带负号的信用减值损失，并在分录中借记减值准备；表在自身框内横滚，首列固定；390 px 时输入块上下排列。
- **代码**：
  - 具名函数（计息基础、单期计算、逐期表、合计、分录、摘录、展示），每个 ≤ 80 行、嵌套 ≤ 3；
  - 新文件各 ≤ 250 行；
  - PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要（界面）。中、英样例各一张；用例 1、4、5（上限错误）各一张；AI 面板一张；红、绿主题各一张；390 px 一张。
- **迁移**：不加。

## 不在范围

- 购入或源生的已发生信用减值资产（经信用调整的实际利率）；违约、核销、展期、修改与终止确认；到期收回。
- 违约概率与违约损失率模型；简化方法（FA-7 已覆盖应收款项）；FVOCI 债务工具的减值（准备计入其他综合收益）。
- 持仓台账与按期过账（FIN-SCOPE“以后再做”）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1070 | FAMA-36 / FIN-4 设计：<br>① 新页面 `/expected-credit-loss`、样例 FA-18、范围 `expectedCreditLoss`，导航在交易性金融资产与 FVOCI 权益之后；样例用 FA-15 的同一只债券；<br>② 输入为 FA-15 的五个字段加 1..n − 1 项期末评估（阶段 1..3、预期信用损失），预期信用损失不超过该期末账面余额；沿用既有字段问题码；无实际利率时整组 `invalid`，只含 `status`、`reason`；<br>③ 账面余额照 `debtInvestmentExact` 的表推进，不复制代码；计息基础看上期末阶段（第 1 期按账面余额）；阶段 3 的利息收入 = min(round(摊余成本 × k), 按账面余额的利息)，差额计入损失准备；信用减值损失 = 准备变动 − 该差额；<br>④ 不变式：每期利息收入 − 信用减值损失 = 按账面余额的利息 − 准备变动；给定相同的准备变动，计息基础切换只改变列报，不改变当期损益；阶段变化改变计量期间时损益可变；E₀ = 0 是样例简化，页面注明初始确认时就应确认 12 个月的预期信用损失；<br>⑤ ✦ `result` 为摘录八键 + 行数 + 利息收入与信用减值损失合计 + 期末准备，不发分录、实际利率与账面余额，收窄 FIN-SCOPE 白名单；<br>⑥ 首屏单项 ≤ +120 B；旧路由若因共享 FIN-1 纯函数而增长，按 D1063 | 产品 / 设计（PO 提议） | FIN-SCOPE D1054；FAMA-33 D1055；FAMA-35 D1068；D1063 |
