# FAMA-35 第十八批教学样例：交易性金融资产与 FVOCI 权益工具对照（FA-17，S52）

- 来源：[FIN-SCOPE](FIN-SCOPE-financial-instruments.md) 第三片 FIN-3（D1054），本文设计 D1068（PO 提议，待评审）。排入 [S52](S52.md) 第 ③ 项，丙线；**须在 REFAC-47 合并后才能合并**（首屏余量，见 S52 D1065 ②）。
- 基线：main `2d59c71`（S51 全部合并）。“现状”表的计数（31 → 32；范围 44 → 45）是该基线上的实测值。AI-22 也新增一个范围，两项谁后合并，谁在 rebase 时把范围总数再加一（见“冲突域”）。开工时在当时的 main 上重新 grep，与本表不符时以实际为准，并在 PR 正文写明。
- 不加迁移；实现中发现需要迁移或索引，停下报 PO 与 TL（D685）。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名。
- 独立 QA：**需要**（新增界面，D1010 ②）。

## 来由

同一笔股票投资，可以分类为交易性金融资产（FVTPL），也可以在初始确认时不可撤销地指定为以公允价值计量且其变动计入其他综合收益的非交易性权益工具投资（FVOCI 权益）。学员常错在：
- 把 FVTPL 的交易费用计入成本——FVTPL 的交易费用计入投资收益，FVOCI 权益的才计入成本；
- 把 FVOCI 权益的公允价值变动记进当期损益——它进其他综合收益；
- 处置 FVOCI 权益时把累计其他综合收益转入投资收益——权益工具转入留存收益，不转损益（与 FIN-2 债务工具相反）；
- 以为两种分类的“总收益”不同——两边的“损益 + 直接计入留存收益”在全程上相等，差别只在去向。

本页把两种处理并排放在同一组输入上，学员能逐行看到每一笔钱去了哪里。

所依教材（只记来源与章名）：CPA《会计》金融工具章（交易性金融资产；指定为以公允价值计量且其变动计入其他综合收益的非交易性权益工具投资）；中级《中级会计实务》金融资产章。

## 现状（main `2d59c71`）

- 教学样例 31 个，目录 `order` 末项 `"FA-16"`，路由 `/fvoci-debt`；侧栏“总账与结账”组依次是 …、`/debt-investment`、`/fvoci-debt`（`shell.fvociDebt`，`web/src/app/navigation.ts` 第 71 行）、`/costing-postings`（第 72 行）。
- 解读范围 44 个（`git grep -c 'kind: z.literal(' -- packages/core/src/contracts/ai-interpret.ts`），最后一项 `fvociDebt`（第 148 行，`inputs` 为 `z.record(z.string(), z.unknown())`）。
- 本页**不用**实际利率法，不调用、不改 FIN-1 / FIN-2 的纯函数（`debt-investment*.ts`、`effective-interest.ts`、`fvoci-debt*.ts`）。
- 首屏：main `2d59c71` 本地 Windows 实测 154,617 B（屏蔽哈希 gzip-9），绝对上限 154,700 B（D1058 ②，S52 起不再调高，D1058 ③）；余量约 83 B，**不够本项的 +120 B**，所以本项须在 REFAC-47 合并后再合并（S52 D1065 ②）。
- 全仓写死的样例数与侧栏序列（D1022 ④）：

  | 位置 | 现值 | 改为 |
  | --- | --- | --- |
  | `infra/test/http/demo-textbook.test.ts` 第 69 行 `later` | `… FA-15 FA-16";` | 末尾追加 ` FA-17` |
  | 同文件 `tail` 末项 `["FA-16", "/fvoci-debt"],`（第 127 行） | — | 其后追加 `["FA-17", "/fair-value-investment"],` |
  | 同文件第 134 行 “all thirty-one samples”、第 139 行 `toHaveLength(31)` | 31 | 32（“thirty-two”） |
  | `infra/test/http/companies-textbook-gui.slow.test.ts` 第 139 行标题 “thirty-one samples (… FA-16 from FAMA-11..34)”、第 152 行 `1 + 31`、第 154 行 `/^FA-16 ·/u`、第 156 行 “打开 FA-16”、第 159 行 `"#/fvoci-debt?sample=FA-16"` | 31 / FA-16 | 32（“thirty-two samples”，标题追加 “, FA-17”，“FAMA-11..35”）/ 末行 FA-17，“打开 FA-17”，`"#/fair-value-investment?sample=FA-17"` |
  | `web/test/ledger-ratio-analysis-page.test.tsx` 第 39 行注释 “9 + 22 = 31”、第 64 行映射末项 FA-16、第 94 行 `toHaveLength(31)` | 31 | 32（“9 + 23 = 32”，追加 `"FA-17": "#/fair-value-investment?company=TB01&sample=FA-17",`） |
  | `infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts` 第 19 行标题 “… FA-15, FA-16, FA-2” | FA-16 | “… FA-16, FA-17, FA-2”；`walkFa16` 之后加 `walkFa17` |
  | `web/test/App.test.tsx` 第 404、462 行两处侧栏序列 | — | 各在 `shell.fvociDebt` 之后插入 `shell.fairValueInvestment` |
  | `web/test/app-route-table-baseline.ts` 第 140–141 行与第 296 行 | — | 在 `/fvoci-debt` 之后、`/costing-postings` 之前插入 `/fair-value-investment` 的路由行与导航行 |
  | `docs/user/teaching-samples.md` | 31 | 新增“FAMA-35 起样例共 32 个”一条；目录行数改为 32，括号追加“FAMA-34 时是 31 行”；样例表追加 FA-17 |
  | `docs/user/ui-guide.md` | 31 | 追加一行：“FAMA-35 起目录 32 行，新增 FA-17；‘总账与结账’组在其他债权投资之后新增‘交易性金融资产与 FVOCI 权益’” |
  | `docs/user/ledger.md` | — | FA-16 一节之后新增 FA-17 一节 |
  | `docs/user/ai.md` 范围表 | 44 | 追加 `fairValueInvestment`，范围总数为合并时的 main 值 + 1（AI-22 先合并则为 46） |

## 设计（D1068）

- 新页面 `/fair-value-investment`（`web/src/financial-instruments/FairValueInvestment.tsx`）。
  - 名称：“交易性金融资产与 FVOCI 权益”（en “Equity investments: FVTPL vs FVOCI”）。
  - 导航短键 `shell.fairValueInvestment`，放在“总账与结账”组，其他债权投资之后、成本结转过账之前。
  - `?sample=FA-17` 预填深链，读取一次后从地址中去掉。
  - 边输入边算；页面顶部写明“只在浏览器里计算，不读公司账簿，不生成凭证”。
- **页面一句话**：“同一笔股票投资，两种分类的公允价值都一样，差别只在钱记到哪里：交易性金融资产的交易费用和公允价值变动都进当期损益；指定为 FVOCI 的权益工具，交易费用进成本、公允价值变动进其他综合收益，出售时累计额转入留存收益，永远不进损益。”
- **假设**（页面注明）：
  - 一次买入、一次全部卖出，期间每期末按用户给出的公允价值计量，本页不估值；
  - 现金股利只输入持有期间的合计，宣告与收到合并为一笔；
  - 处置不计卖出费用；
  - FVTPL 处置时，售价与账面价值之差计入投资收益，不再把累计公允价值变动损益转入投资收益（按现行准则）；
  - 留存收益不拆盈余公积与未分配利润（教学简化，页面注明）；
  - 不考虑所得税与减值（权益工具不计提减值）。

### 输入

| 键 | 中文 | 规则 |
| --- | --- | --- |
| `purchasePrice` | 买价（不含交易费用） | 0.01 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
| `transactionCosts` | 交易费用 | 0.00 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
| `fairValues` | 处置前各期末公允价值 | 数组，0..59 项；每项 0.00 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
| `dividends` | 持有期间现金股利合计 | 0.00 ≤ x ≤ 999,999,999.99，最多 2 位小数 |
| `disposalPrice` | 出售价款 | 0.00 ≤ x ≤ 999,999,999.99，最多 2 位小数 |

- 公允价值项数 m 决定期数：处置在第 m + 1 期。m = 0 表示买入后当期即卖出。
- **字段问题**（页面显示在字段旁；解读请求 400）：
  - 码集沿用 FIN-1 的 `DebtInvestmentFieldCode`（`invalid_decimal` / `too_small` / `too_large`）与 FIN-2 的 `count_mismatch`，不新增码；
  - `purchasePrice` 为 0.00 报 `too_small`；
  - `fairValues` 不是数组或超过 59 项：`{ path: ["fairValues"], code: "count_mismatch" }`；某项不合规：`{ path: ["fairValues", i], code }`（i 从 0 起）。
- **没有整组 `invalid`**：任何字段都合规的输入都能计算，所以结果不设 `status` 键（与 FIN-1 / FIN-2 不同，在此写明）。
- 页面：公允价值块有“添加一期”“删除最后一期”两个按钮，删到 0 项时块内显示“买入当期即出售，没有期末公允价值”。

### 计算

纯函数 `calculateFairValueInvestment`，契约 `core/src/contracts/fair-value-investment.ts`（超 250 行时拆 `-calc`、`-schema`）。全部金额以分为整数运算（最大和 ≤ 61 × 10^11 分，在安全整数内）。记买价 P₀、交易费用 T、公允价值 FV₁..FVₘ、股利合计 Div、出售价款 P。

1. **FVTPL 列**：
   - 初始入账金额 = P₀；交易费用 T 计入投资收益（借方）。
   - 第 i 期（1 ≤ i ≤ m）公允价值变动 Δᵀᵢ = FVᵢ − FVᵢ₋₁（FV₀ = P₀），计入公允价值变动损益。
   - 处置前账面价值 Kᵀ = FVₘ（m = 0 时为 P₀）；处置收益 = P − Kᵀ，计入投资收益。
   - 投资收益合计 = −T + Div + 处置收益；损益合计 = Σ Δᵀ + 投资收益合计。
2. **FVOCI 权益列**：
   - 初始入账金额 C = P₀ + T。
   - 第 i 期变动 Δᴼᵢ = FVᵢ − FVᵢ₋₁（FV₀ = C），计入其他综合收益；累计 Aᵢ = Σ Δᴼ₁..ᵢ = FVᵢ − C（A₀ = 0）。
   - 处置前账面价值 Kᴼ = FVₘ（m = 0 时为 C）；处置差额 = P − Kᴼ，直接计入留存收益；同时把累计其他综合收益 Aₘ 转入留存收益。
   - 留存收益合计 = 处置差额 + Aₘ；损益合计 = Div。
   - 不采用 FIN-2 的“处置日先重估”：权益工具的处置差额与转出都进留存收益，两种写法结果相同，本页按教材写法，处置分录直接含留存收益行。
3. **两列之差** `profitOrLossDifference` = FVTPL 损益合计 − FVOCI 损益合计。
4. **不变式**（AC2）：
   - FVTPL 损益合计 = P − P₀ − T + Div；
   - FVOCI 留存收益合计 = P − P₀ − T；
   - 两列之差 = FVOCI 留存收益合计；
   - m ≥ 1 时 Δᵀ₁ − Δᴼ₁ = T，i ≥ 2 时 Δᵀᵢ = Δᴼᵢ；
   - 每笔分录借贷相等、每行 > 0。

### 分录预览（只预览，不记账）

两列各自一组，按下列顺序；同一分录内先借后贷；金额为 0 的行不出现，整笔为 0 的分录不出现：

| 步骤 | FVTPL | FVOCI 权益 |
| --- | --- | --- |
| `initialRecognition` | 借 交易性金融资产—成本 P₀、投资收益 T / 贷 银行存款 P₀ + T | 借 其他权益工具投资—成本 C / 贷 银行存款 C |
| `firstFairValueChange`（仅 m ≥ 1 且 Δ₁ ≠ 0） | Δᵀ₁ > 0：借 交易性金融资产—公允价值变动 / 贷 公允价值变动损益；< 0 相反 | Δᴼ₁ > 0：借 其他权益工具投资—公允价值变动 / 贷 其他综合收益；< 0 相反 |
| `dividends`（仅 Div > 0） | 借 银行存款 / 贷 投资收益 | 同左 |
| `disposal` | 借 银行存款 P；贷 成本 P₀；公允价值变动余额 Kᵀ − P₀（> 0 贷、< 0 借）；投资收益 P − Kᵀ（> 0 贷、< 0 借） | 借 银行存款 P；贷 成本 C；公允价值变动余额 Aₘ（> 0 贷、< 0 借）；留存收益 P − Kᴼ（> 0 贷、< 0 借） |
| `ociTransfer`（仅 FVOCI 且 Aₘ ≠ 0） | — | Aₘ > 0：借 其他综合收益 / 贷 留存收益；< 0 相反 |

- 第 2..m 期的公允价值变动分录不预览，页面注明“其余各期分录同理，见上表”。
- 处置分录内借方按 银行存款、公允价值变动、投资收益 / 留存收益 的顺序，贷方按 成本、公允价值变动、投资收益 / 留存收益 的顺序。
- 科目键：FVTPL 五个 `tradingAssetCost`、`tradingAssetFairValueChange`、`fairValueChangeGain`、`investmentIncome`、`bank`；FVOCI 六个 `fvociEquityCost`、`fvociEquityFairValueChange`、`otherComprehensiveIncome`、`retainedEarnings`、`investmentIncome`、`bank`。

### 样例 FA-17（自编）

买价 500,000.00，交易费用 2,000.00；第 1、2 期末公允价值 530,000.00、515,000.00；持有期间现金股利 12,000.00；第 3 期出售，价款 560,000.00。

- 表：

  | 期 | 公允价值 | FVTPL 本期变动（损益） | FVOCI 本期变动（其他综合收益） | FVOCI 累计其他综合收益 |
  | --- | --- | --- | --- | --- |
  | 1 | 530,000.00 | 30,000.00 | 28,000.00 | 28,000.00 |
  | 2 | 515,000.00 | −15,000.00 | −15,000.00 | 13,000.00 |

  第 1 期两列相差 2,000.00，正是交易费用：FVOCI 把它放进了成本。
- FVTPL：初始入账 500,000.00；公允价值变动损益合计 15,000.00；处置收益 45,000.00；投资收益合计 −2,000.00 + 12,000.00 + 45,000.00 = 55,000.00；**损益合计 70,000.00**。
- FVOCI 权益：初始入账 502,000.00；累计其他综合收益 13,000.00；处置差额 45,000.00；**留存收益合计 58,000.00**（= 560,000.00 − 502,000.00）；**损益合计 12,000.00**（只有股利）。
- 两列之差 70,000.00 − 12,000.00 = 58,000.00 = FVOCI 留存收益合计。
- 分录：
  - FVTPL：① 借 成本 500,000.00、投资收益 2,000.00 / 贷 银行存款 502,000.00；② 借 公允价值变动 30,000.00 / 贷 公允价值变动损益 30,000.00；③ 借 银行存款 12,000.00 / 贷 投资收益 12,000.00；④ 借 银行存款 560,000.00 / 贷 成本 500,000.00、公允价值变动 15,000.00、投资收益 45,000.00。
  - FVOCI：① 借 成本 502,000.00 / 贷 银行存款 502,000.00；② 借 公允价值变动 28,000.00 / 贷 其他综合收益 28,000.00；③ 借 银行存款 12,000.00 / 贷 投资收益 12,000.00；④ 借 银行存款 560,000.00 / 贷 成本 502,000.00、公允价值变动 13,000.00、留存收益 45,000.00；⑤ 借 其他综合收益 13,000.00 / 贷 留存收益 13,000.00。

### 对照用例（未写明的输入同样例）

1. **一路下跌**：公允价值 480,000.00、470,000.00；股利 0.00；价款 465,000.00。
   - FVTPL：Δ −20,000.00、−10,000.00；处置收益 −5,000.00；投资收益合计 −7,000.00；损益合计 −37,000.00。处置：借 银行存款 465,000.00、公允价值变动 30,000.00、投资收益 5,000.00 / 贷 成本 500,000.00。
   - FVOCI：Δ −22,000.00、−10,000.00，A₂ −32,000.00；处置：借 银行存款 465,000.00、公允价值变动 32,000.00、留存收益 5,000.00 / 贷 成本 502,000.00；转出：借 留存收益 32,000.00 / 贷 其他综合收益 32,000.00；留存收益合计 −37,000.00；损益合计 0.00；无股利分录。
2. **当期即卖出**：`fairValues` 为空；股利 0.00；价款 510,000.00。
   - FVTPL：处置收益 10,000.00；投资收益合计 8,000.00；损益合计 8,000.00；处置：借 银行存款 510,000.00 / 贷 成本 500,000.00、投资收益 10,000.00。
   - FVOCI：处置差额 8,000.00（= 510,000.00 − 502,000.00）；无公允价值变动与转出分录；留存收益合计 8,000.00；损益合计 0.00。
   - 本例两列的处置差额不同（10,000.00 与 8,000.00），因为处置前账面价值不同。
3. **无交易费用、无股利**：交易费用 0.00；股利 0.00；其余同样例。
   - 两列每期变动相同（30,000.00、−15,000.00）；FVTPL 初始分录无投资收益行，损益合计 60,000.00；FVOCI 留存收益合计 60,000.00，损益合计 0.00；两列都无股利分录。
4. **按账面价值出售**：价款 515,000.00，其余同样例。
   - FVTPL 处置收益 0.00，处置分录无投资收益行（借 银行存款 515,000.00 / 贷 成本 500,000.00、公允价值变动 15,000.00）；投资收益合计 10,000.00；损益合计 25,000.00。
   - FVOCI 处置分录无留存收益行（借 银行存款 515,000.00 / 贷 成本 502,000.00、公允价值变动 13,000.00）；转出 13,000.00；留存收益合计 13,000.00；损益合计 12,000.00；两列之差 13,000.00。
5. **公允价值与价款为零**：公允价值 0.00；股利 0.00；价款 0.00。
   - FVTPL：Δ₁ −500,000.00；处置收益 0.00；投资收益合计 −2,000.00；损益合计 −502,000.00；处置分录无银行存款行：借 公允价值变动 500,000.00 / 贷 成本 500,000.00。
   - FVOCI：Δ₁ = A₁ = −502,000.00；处置：借 公允价值变动 502,000.00 / 贷 成本 502,000.00；转出：借 留存收益 502,000.00 / 贷 其他综合收益 502,000.00；留存收益合计 −502,000.00；损益合计 0.00。
6. **全上限**，即 D990 最长上下文：买价、交易费用、股利、价款与 59 个公允价值都为 999,999,999.99。
   - FVTPL：每期变动 0.00（无 `firstFairValueChange`）；处置收益 0.00；投资收益合计 0.00；损益合计 0.00。
   - FVOCI：C 1,999,999,999.98；Δ₁ = −999,999,999.99，之后各期 0.00；A₅₉ −999,999,999.99；处置差额 0.00；留存收益合计 −999,999,999.99；损益合计 999,999,999.99；两列之差 −999,999,999.99。

### 结果 JSON（解读上下文的 `result`）

符合 FIN-SCOPE 第 61 行白名单（只收窄）：两列各自的初始入账金额、各期公允价值变动与去向、现金股利、处置损益或转入留存收益的金额、两列的损益差。逐期表只发第 1、2 行与第 m 行（m ≤ 3 时就是全部行，不重复；m = 0 时为空数组），`fairValueRows` = m。样例：

```json
{
  "fairValueRows": 2,
  "excerpt": [
    { "period": 1, "fairValue": "530000.00", "fvtplChange": "30000.00", "fvociChange": "28000.00", "accumulatedOci": "28000.00" },
    { "period": 2, "fairValue": "515000.00", "fvtplChange": "-15000.00", "fvociChange": "-15000.00", "accumulatedOci": "13000.00" }
  ],
  "fvtpl": {
    "initialAmount": "500000.00", "transactionCostExpense": "2000.00", "fairValueChangeTotal": "15000.00",
    "dividendIncome": "12000.00", "disposalGain": "45000.00", "investmentIncomeTotal": "55000.00",
    "profitOrLoss": "70000.00"
  },
  "fvoci": {
    "initialAmount": "502000.00", "ociTotal": "13000.00", "dividendIncome": "12000.00",
    "disposalDifference": "45000.00", "ociTransferred": "13000.00", "retainedEarnings": "58000.00",
    "profitOrLoss": "12000.00"
  },
  "profitOrLossDifference": "58000.00"
}
```

- `fvtpl` 恰七键，`fvoci` 恰七键，键名与顺序以此为准。
- 结果**不发分录**：两列分录全由上面的金额决定，发分录只会让上下文变长（D990）；页面照常显示。
- 页面显示完整逐期表与两列分录。

### 演示回答（`infra/src/demo-ai-fair-value-investment.ts`）

- 样例：引用“2000.00”“70000.00”“12000.00”“58000.00”，说明交易费用去向不同、公允价值变动去向不同、股利两边都进投资收益、FVOCI 出售时累计额转入留存收益不进损益，并指出两列之差正等于 FVOCI 转入留存收益的金额。
- 用例 1 说明下跌时两边的方向；用例 2 说明当期即卖出时两列处置差额不同的原因；用例 5 说明价款为零时没有银行存款行；用例 6（全上限）只引用合计，不逐行复述。
- 教学模式开启时说明“FVOCI 权益是初始确认时不可撤销的指定”“权益工具不计提减值”“与 FIN-2 债务工具相反：债务工具的累计额转入投资收益”；关时不显示“会计原理”段。中英各一。

### 解读范围 `fairValueInvestment`

- 请求 `{ kind: "fairValueInvestment", inputs }`，`inputs` 为 `z.record(z.string(), z.unknown())`（含数组，先例 `fvociDebt`），服务端用 `fairValueInvestmentInputSchema` 严格解析并用同一纯函数重算；夹带 `result`、缺键或多余键、任一字段问题 → 400，`adapter.calls` 为空。
- 上下文顶层键严格为 `scope` / `teaching` / `language` / `inputs`（原样，`fairValues` 至多 59 项）/ `result`。
- 入口文案“✦ 解读这两种处理”（en “✦ Explain both treatments”）；字段有问题时按钮禁用并说明原因。
- 不发送：同 FIN-SCOPE 的公共清单；完整表；分录。

**工具输入边界**（D900）：
- `purchasePrice`：0.00 与 0.01，999,999,999.99 与 1,000,000,000.00，2 位与 3 位小数；
- `transactionCosts`、`dividends`、`disposalPrice`、`fairValues` 单项：0.00 与 −0.01，999,999,999.99 与 1,000,000,000.00，2 位与 3 位小数；
- `fairValues` 项数：59 与 60；非数组。

## 冲突域

- **专属文件**：新 `contracts/fair-value-investment*.ts`、`application/fair-value-investment.ts`、`textbook/fa17-fair-value-investment.ts`（对照用例另拆）、`figures-fa17.ts`；`web/src/financial-instruments/FairValueInvestment.tsx` 及其子模块与标签；`infra/src/demo-ai-fair-value-investment.ts`；上述文件的单元与组件测试。新测试文件要在 `scripts/test-shard-weights.json` 中追加权重（D821）。
- **FA 共享面**：同一时刻只有一个修改者（S49 D1041，S52 丙线独占）。清单同 FAMA-34“冲突域”，场景测试为 `infra/test/scenarios/textbook/fa17-fair-value-investment.test.ts`，解读 HTTP 测试新增 `ai-interpret-fa-s52*.test.ts`，走查支持新增 `textbook-walkthrough-fa17.ts`。
- **与 AI-22 同碰（只追加）**：`contracts/ai-interpret.ts` 范围并集、`calculator-instructions.ts` 或范围注册表、`demo-ai-interpret.ts` 分派一行、D990 长度表、`docs/user/ai.md` 范围总数、`scripts/test-shard-weights.json`。后合并者 rebase 后只解决追加行冲突并把范围总数再加一；有冲突解决的 rebase 不走 D1010 ③ 简化复审（D1027 / D1041）。
- **与 REFAC-47 同碰**：`ui/labels.ts` 中英各一条 `shell.fairValueInvestment`。REFAC-47 先合并；本项 rebase 后只加这两行。
- **不碰**：迁移；`App.tsx`；FIN-1 / FIN-2 的文件（需改时停下报 PO）；成本结转过账（乙线）；`ai-interpret.css` 与面板组件。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-17 手算常数：单元测试断言样例 `result` 每个键、两行表每格与两列九笔分录每行，对照用例 1–6 的每个给出值与分录行；场景测试只断言样例经 HTTP 往返后的两列损益合计、FVOCI 留存收益合计、两列之差与 `fairValueRows` | 单元 + 场景 | Linux CI | 新增 `core/test/application/fair-value-investment.test.ts`、`infra/test/scenarios/textbook/fa17-fair-value-investment.test.ts` |
| 2 | 不变式（§计算 4）对全部用例、全上限与固定种子随机输入（≥ 2,000 组，含 m = 0、m = 59、公允价值 0 与上限、交易费用 0）成立；字段边界各测 N 与 N+1 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：深链预填，两列并排显示 500,000.00 / 502,000.00、70,000.00 / 12,000.00、58,000.00、2 行表与两列分录；“添加一期 / 删除最后一期”增删尾行且保留已填值；m = 0 显示说明；用例 4 两列处置分录分别无投资收益行、无留存收益行；字段错误在字段旁并由 `role="alert"` 朗读；只用键盘可完成；中英、红绿主题；缺键测试。组件测试只断言代表值与行数 | 组件测试 | Linux CI | 新增 `web/test/fair-value-investment.test.tsx` |
| 4 | 解读：`result` 与样例 JSON 逐键逐值相等；用例 2 的 `excerpt` 为空、`fairValueRows` 0；全上限摘录三行、`fairValueRows` 59；顶层键集严格为五个；夹带 `result`、多余键、60 项、越界 → 400 且 `adapter.calls` 为空 | HTTP 测试 | Linux CI | 新增 `ai-interpret-fa-s52*.test.ts` |
| 5 | 演示回答：样例引用“2000.00”“70000.00”“12000.00”“58000.00”（中英）；教学关时无“会计原理”；D990 长度表含样例、用例 1、2、5 与全上限 × 中英 × 教学开 / 关，每条 ≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 走查：财务会计用例在 FA-16 之后只用键盘打开 FA-17，显示 70,000.00 与 58,000.00；✦ 引用“58000.00”并满足 PANEL-01；真实 Chrome 390 px 无横溢、两列在窄屏上下排列、表在自身框内横滚；用例 ≤ 90 s；慢测与新支持文件各 ≤ 250 行 | 走查慢测 | Linux CI | 财务会计走查慢测 |
| 8 | 教材契约：新路由被接受；`GET /api/v1/demo/textbook` 严格解析，32 项，末项 FA-17 | 契约 + HTTP | Linux CI | 既有测试追加 |
| 9 | 写死计数（D1022 ④）：现状表逐处更新；PR 贴命令 A（空）与命令 B（每个测试文件至少一行）在 head 上的输出；合并前本地跑 `companies-textbook-gui.slow`、`textbook-walkthrough-fa-gui.slow`、`ledger-ratio-analysis-page`、`demo-textbook`、`App.test` 并贴结果 | 测试输出 | Linux CI + 本地 | PR |
| 10 | 打包：按下“预期 bundle 增长”；PR 列出首屏新增全部源码行；合并前在当时的 main（已含 REFAC-47）上实测首屏 ≤ 154,700 B | bundle-measure | Linux CI | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 3、7 与 R3；回执写 40 位 head、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

AC9 的命令（main `2d59c71` 实测）：

```sh
# A：旧计数与旧末项应全部消失
git grep -n -F -e "all thirty-one samples" -e "FAMA-09: thirty-one samples" -e "toHaveLength(31);" -e "1 + 31);" -e "9 + 22" -e "FA-15, FA-16, FA-2" -e "FAMA-11..34" -e 'FA-15 FA-16";' -e '"#/fvoci-debt?sample=FA-16"' -- packages/infra/test/http packages/web/test/ledger-ratio-analysis-page.test.tsx
# B：新计数、末项准确跳转、固定顺序、tail 末项、标题与侧栏
git grep -n -F -e "thirty-two samples" -e "toHaveLength(32)" -e "1 + 32" -e "9 + 23" -e "FA-16, FA-17, FA-2" -e "FAMA-11..35" -e '"#/fair-value-investment?sample=FA-17"' -e '"#/fair-value-investment?company=TB01&sample=FA-17"' -e 'FA-16 FA-17";' -e '["FA-17", "/fair-value-investment"]' -e "shell.fairValueInvestment" -- packages/infra/test packages/web/test
```

- 命令 A 若命中与样例数无关的既有行，PR 正文逐行说明为何保留，由评审确认；不得为让命令 A 为空而改无关断言。`docs/user` 不进命令 A。

## 性能考虑

- 计算量至多 59 次整数加减；组件测试在全上限下断言一次计算 ≤ 50 ms（Linux CI）；超出停下报 PO，不得改用浮点（D11）。
- 公允价值行至多 59 个输入框；增删只动尾部行，不重建整块。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | 单项 ≤ +120 B（按本 PR 实际 base，须已含 REFAC-47）；绝对上限 154,700 B，不再调高（D1058 ③）；超出即停下报 TL |
| 受影响路由 | 新路由 `src/financial-instruments/FairValueInvestment.tsx` 合计 ≤ 20,480 B；公司页 ≤ +128 B；其余路由 ±0；不抽取 FIN-1 / FIN-2 的代码，所以不适用 D1063 |
| 共用解读面板与 `_interpret-button.js` | 面板 ≤ +450 B（只追加文案，D1052）；`_interpret-button.js` ±0 |

- 首屏只新增四样：懒加载注册一项、导航数据一项、路由表一项、`ui/labels.ts` 中英各一条导航文案（FAMA-34 实测这四样合计约 +88 B）。

## 可读性

- **输入**：一块“买入”（买价、交易费用），一块“持有”（各期末公允价值、股利合计），一块“出售”（价款）。
- **结果布局**：两列并排，左 FVTPL、右 FVOCI 权益，行标题相同（初始入账 → 各期公允价值变动及去向 → 股利 → 处置 → 合计），同一行的两格就是同一个问题的两种答案；去向用文字标注（“计入损益”“计入其他综合收益”“计入留存收益”），**不只靠颜色区分**。390 px 时两列改为上下排列，行标题不变。
- **对照一句话**：合计行下方写明“两列之差 = FVOCI 转入留存收益的金额：钱一样多，只是一边进了损益，一边绕过损益进了留存收益”。
- **教学模式开启时**：说明 FVOCI 权益是初始确认时不可撤销的指定、权益工具不计提减值、与 FIN-2 债务工具“累计额转入投资收益”的对比；关时不显示。
- **展示**：数字右对齐、千分位；负数带负号；表在自身框内横滚、首列固定。
- **代码**：具名函数（FVTPL 列、FVOCI 列、逐期表、分录、摘录、展示），每个 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要（界面）。中、英样例各一张；用例 1、2、5 各一张；AI 面板一张；红、绿主题各一张；390 px 一张（两列上下排列）。
- **迁移**：不加。

## 不在范围

- 减值与债务工具（FIN-2、FIN-4）；部分处置与分批买入；卖出费用；宣告与收到分在两期的股利；所得税；持仓台账与过账（FIN-SCOPE“以后再做”）。
- 第 2..m 期逐期分录的完整预览。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1068 | FAMA-35 / FIN-3 设计：<br>① 新页面 `/fair-value-investment`、样例 FA-17、范围 `fairValueInvestment`，导航在其他债权投资之后；<br>② 输入为买价、交易费用、0..59 个期末公允价值、股利合计与出售价款；项数超限与字段越界是字段问题（400），沿用既有码集；没有整组 `invalid`，结果不设 `status`；<br>③ FVTPL：交易费用进投资收益，变动进公允价值变动损益，处置差额进投资收益，不转累计变动损益；FVOCI 权益：交易费用进成本，变动进其他综合收益，处置差额与累计其他综合收益都转入留存收益（不拆盈余公积，教学简化），不进损益；<br>④ 不变式：两列之差 = FVOCI 留存收益合计 = P − P₀ − T；<br>⑤ ✦ `result` 为摘录 + 两列各七键 + 两列之差，不发分录，符合 FIN-SCOPE 白名单；<br>⑥ 首屏单项 ≤ +120 B，须在 REFAC-47 合并后合并（S52 D1065 ②） | 产品 / 设计（PO 提议） | FIN-SCOPE D1054；FAMA-34 D1059；S52 D1065 |
