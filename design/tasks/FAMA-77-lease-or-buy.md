# FAMA-77 租赁或购买决策（MA-34）

- 来源：[S78](S78.md) 有序 Backlog ①；设计决定 **D1311**（TL 分配编号；本书设计由 PO 决定）。样例号 MA-34；任务书号 FAMA-77（FAMA-76 为 S77 ② MA-33）。
- **排期**：一个开发位，与 ② [FAMA-78 期权价值评估](FAMA-78-option-valuation.md)（MA-35）、③ [B30 结果区标题](B30-results-heading.md)并行，冲突域见下。
- 基线：main `4a01f68`。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏余量充足（本项 ≤ 150 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-77-lease-or-buy.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-34” / “Load teaching sample MA-34”。
- **结构照 [FAMA-76](FAMA-76-product-pricing.md)**（MA-33 产品定价，`packages/web/src/product-pricing/`），**整组规则照 [FAMA-75](FAMA-75-lessor-lease.md)**（FA-38 出租人租赁的 `term_exceeds_life` 与 `ll.outOfScope`）。**凡本文没写的做法，一律照 FAMA-76 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason` 与 `useSampleDeepLink`（D1298）。登记顺序：`lessorLease` 是 `4a01f68` 上各登记处的末项，本项一律追加在它之后；若 ② MA-35 先合并，则追加在 `optionValuation` 之后。
- **与 FAMA-76 的主要不同**：
  - **8 个字段**；两个年限为整数（`inputMode="numeric"`），其余 `decimal`。
  - **有整组规则** `lease_exceeds_tax_life`（n > T），处理全部照 FA-38 的 `term_exceeds_life`。
  - 结果有 3 张表（折现参数、购买方案、租赁方案），含 3 个 4 位小数的系数。
  - 新开 MA 组“长期筹资”，MA 组数 +1。
  - 两个论断 `decision`（租赁更划算 / 不更划算）× `residualTax`（残值利得要交税 / 不交），**4 格全部可达**。

## 来由

- **难点**：CPA《财务成本管理》“长期筹资”章的租赁决策（承租人的租赁或购买分析）。学生常错在五处：
  1. 折现率混用：租金与折旧抵税要用**税后**借款利率，期末残值要用风险更高的项目报酬率；
  2. 把租金全额当现金流出，忘了租金可以抵税（本页教学简化：租金可税前扣除）；
  3. 购买方案只算购置成本，漏掉折旧抵税与期末残值的现值；
  4. 残值税务处理：变现收入高于**租期末账面价值**的利得要交税，低于时损失可抵税；
  5. 净租赁优势的符号读反：NAL = 购买的净成本现值 − 税后租金现值，**为正时租赁更划算**。
- **现状缺口**（`4a01f68` 上实跑）：
  - P1：`git grep -n -I -e "lease-or-buy" -e "leaseOrBuy" -e "LeaseOrBuy" -e '"lb\.' -e "/management/lease-or" 4a01f68 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "MA-34" -e "ma34" -e "FAMA-77" 4a01f68 -- packages scripts docs/user` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - P1′：`git grep -n -I -e "租赁或购买" -e "lease or buy" -e "lease-or-buy" -e "净租赁优势" -e "net advantage of leasing" 4a01f68 -- packages scripts docs/user` 有 1 行：`packages/core/src/application/ai-interpret-scopes/lessor-lease.ts:85`。那是 FA-38 出租人租赁 AI 指令中的“不说”条目，把租赁或购买决策排除在出租人范围之外。本项**不改**它，PR 在 head 上重跑后逐条分类。
  - P2：✦ 范围 95 个（`git --no-pager grep -c "kind: z.literal(" 4a01f68 -- packages/core/src/contracts/ai-interpret.ts`）、导航 91 个入口（`git --no-pager grep -c "{ to: " 4a01f68 -- packages/web/src/app/navigation.ts`）、样例 71 个（`packages/infra/test/http/demo-textbook.test.ts:188`）。
- **与已有页面的区别**：
  - FA-14 承租人租赁负债（`/lease-liability`）与 FA-38 出租人租赁（`/lessor-lease`）是**会计**计量；本页是**财务管理**的筹资决策，不确认负债、不分类、不记账。两页不共用计算代码。
  - MA 资本预算（`/management/capital-budgeting`）评价项目本身值不值得投资；本页假定已决定使用设备，只比较“租”与“借钱买”两种筹资方式。

## 设计

### 口径（页面固定说明）

- 本页从**承租人**角度比较两种取得设备使用权的方式：**借款购买**与**租赁**，只比较两者不同的现金流。
- **教学简化**（固定说明逐条写出）：
  1. 租金每年**年末**支付，可在税前全额扣除；
  2. 购买方按**税法折旧年限**直线计提折旧，税法残值为 0；
  3. 租期末设备按“期末残值变现收入”出售，变现收入与租期末账面价值之差按所得税税率交税或抵税；
  4. 维修、保险等由购买方与租赁方同样承担时不计入（两方案相同，不影响决策）；
  5. 租金与折旧抵税按**税后借款利率**折现；期末残值现金流按**残值折现率**（项目要求的报酬率）折现；
  6. 系数（年金现值系数、复利现值系数）照教材附表**四舍五入到 4 位小数**后再参与计算。
- 只计算，不读账，不生成凭证。

### 输入（8 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 | 输入方式 |
| --- | --- | --- | --- | --- | --- |
| P | `purchaseCost` | 设备购置成本 | Purchase cost | 0.01–99,999,999.99 | `decimal` |
| T | `taxLife` | 税法折旧年限（年） | Tax depreciation life (years) | 1–50 整数 | `numeric` |
| n | `leaseTerm` | 租期（年） | Lease term (years) | 1–50 整数 | `numeric` |
| L | `annualRent` | 每年年末租金 | Annual rent (paid at year end) | 0.01–9,999,999.99 | `decimal` |
| R | `residualProceeds` | 期末残值变现收入 | Residual proceeds at lease end | 0–99,999,999.99 | `decimal` |
| t | `taxRate` | 所得税税率（%） | Income tax rate (%) | 0–99.99 | `decimal` |
| rd | `borrowingRate` | 税前借款利率（%） | Pre-tax borrowing rate (%) | 0–100.00 | `decimal` |
| rp | `residualRate` | 残值折现率（%） | Residual discount rate (%) | 0–100.00 | `decimal` |

- 金额与百分比最多 2 位小数；年限不接受小数点；先 trim 再查长度（20 字符规则）；`-0` 为 `invalid`；字段规范化照 FAMA-76。
- **整组规则** `lease_exceeds_tax_life`：n > T 时违反（租期长于税法折旧年限，期末账面价值会为负）。**只在 8 个字段都有效时判定**；有字段问题时只报字段问题。违反时 `{ status: "invalid", issues: [{ path: [], code: "lease_exceeds_tax_life" }] }`；页面结果区只显示规则文案“租期长于税法折旧年限，先修改输入” / “The lease term is longer than the tax depreciation life; change the inputs”，不显示旧结果；✦ 为 `blocked`，原因 `lb.outOfScope`；HTTP 解读请求 200 与 `invalid`，模型调用 0 次。全部照 FA-38 的 `term_exceeds_life`。n = T 合法（用例 e）。

### 计算

金额以分、百分比以万分之一表示，用 bigint 与精确分数；**舍入一律半分远离零**；只在下表标“舍入”的位置舍入一次，其余为精确和差。

| 符号 | 项目 | 公式 | 舍入 |
| --- | --- | --- | --- |
| D | 每年折旧 | P ÷ T | 到分 |
| S | 每年折旧抵税 | D × t | 到分 |
| r | 税后借款利率 | rd × (1 − t)（精确值参与 AF；页面显示到 0.01%） | 只在显示时 |
| AF | 年金现值系数 | [1 − (1 + r)^−n] ÷ r；r = 0 时为 n | 到 0.0001 |
| DF | 复利现值系数 | (1 + rp)^−n | 到 0.0001 |
| PVS | 折旧抵税现值 | S × AF | 到分 |
| BV | 租期末账面价值 | P × (T − n) ÷ T | 到分 |
| G | 残值变现利得 | R − BV（可为负） | — |
| TG | 利得所得税 | G × t（可为负，即抵税） | 到分 |
| RC | 税后残值现金流 | R − TG | — |
| PVR | 残值现值 | RC × DF | 到分 |
| PC | 购买的净成本现值 | P − PVS − PVR | — |
| LA | 税后租金 | L × (1 − t) | 到分 |
| PVL | 税后租金现值 | LA × AF | 到分 |
| NAL | 净租赁优势 | PC − PVL | — |

- BV 直接由 P 算出，不用 P − n × D（避免累计舍入）；表内恒等式 G = R − BV、RC = R − TG、PC = P − PVS − PVR、NAL = PC − PVL **逐分成立**。
- PVS 与 PVL 以**已舍入**的 4 位系数为乘数（与教材查表步骤一致、可从表核对）。

### 样例 MA-34

输入：P 1,200,000；T 8 年；n 6 年；L 230,000；R 200,000；t 25%；rd 8%；rp 12%。

| 项目 | 值 |
| --- | --- |
| 税后借款利率 r | 6.00% |
| 年金现值系数 AF（6%，6 年） | 4.9173 |
| 复利现值系数 DF（12%，6 年） | 0.5066 |
| 每年折旧 D | 150,000.00 |
| 每年折旧抵税 S | 37,500.00 |
| 折旧抵税现值 PVS | 184,398.75 |
| 租期末账面价值 BV | 300,000.00 |
| 残值变现利得 G | −100,000.00 |
| 利得所得税 TG | −25,000.00 |
| 税后残值现金流 RC | 225,000.00 |
| 残值现值 PVR | 113,985.00 |
| 购买的净成本现值 PC | 901,616.25 |
| 税后租金 LA | 172,500.00 |
| 税后租金现值 PVL | 848,234.25 |
| **净租赁优势 NAL** | **53,382.00** |

论断：`decision = leaseBetter`，`residualTax = noGainTax`。

### 对照用例

除注明外同样例。列：r / AF / DF；D / S / PVS / BV / G / TG / RC / PVR / PC / LA / PVL / NAL；论断。数字全部来自复算输出。

| # | 改动 | 系数 | 金额 | 论断 |
| --- | --- | --- | --- | --- |
| a | L 245,000 | 6.00% / 4.9173 / 0.5066 | 150,000.00 / 37,500.00 / 184,398.75 / 300,000.00 / −100,000.00 / −25,000.00 / 225,000.00 / 113,985.00 / 901,616.25 / 183,750.00 / 903,553.88 / **−1,937.63** | leaseNotBetter；noGainTax |
| b | R 300,000（恰为账面价值） | 同样例 | 150,000.00 / 37,500.00 / 184,398.75 / 300,000.00 / 0.00 / 0.00 / 300,000.00 / 151,980.00 / 863,621.25 / 172,500.00 / 848,234.25 / **15,387.00** | leaseBetter；noGainTax |
| c | R 400,000、L 220,000 | 同样例 | 150,000.00 / 37,500.00 / 184,398.75 / 300,000.00 / 100,000.00 / 25,000.00 / 375,000.00 / 189,975.00 / 825,626.25 / 165,000.00 / 811,354.50 / **14,271.75** | leaseBetter；gainTaxed |
| d | R 400,000 | 同样例 | 150,000.00 / 37,500.00 / 184,398.75 / 300,000.00 / 100,000.00 / 25,000.00 / 375,000.00 / 189,975.00 / 825,626.25 / 172,500.00 / 848,234.25 / **−22,608.00** | leaseNotBetter；gainTaxed |
| e | n = T = 8 | 6.00% / 6.2098 / 0.4039 | 150,000.00 / 37,500.00 / 232,867.50 / 0.00 / 200,000.00 / 50,000.00 / 150,000.00 / 60,585.00 / 906,547.50 / 172,500.00 / 1,071,190.50 / **−164,643.00** | leaseNotBetter；gainTaxed |
| f | t = 0 | 8.00% / 4.6229 / 0.5066 | 150,000.00 / 0.00 / 0.00 / 300,000.00 / −100,000.00 / 0.00 / 200,000.00 / 101,320.00 / 1,098,680.00 / 230,000.00 / 1,063,267.00 / **35,413.00** | leaseBetter；noGainTax |
| g | rd = 0 | 0.00% / 6.0000 / 0.5066 | 150,000.00 / 37,500.00 / 225,000.00 / 300,000.00 / −100,000.00 / −25,000.00 / 225,000.00 / 113,985.00 / 861,015.00 / 172,500.00 / 1,035,000.00 / **−173,985.00** | leaseNotBetter；noGainTax |
| h | t = rd = rp = 0、R = 0、L 200,000 | 0.00% / 6.0000 / 1.0000 | 150,000.00 / 0.00 / 0.00 / 300,000.00 / −300,000.00 / 0.00 / 0.00 / 0.00 / 1,200,000.00 / 200,000.00 / 1,200,000.00 / **0.00** | leaseNotBetter（NAL = 0 归“不更划算”）；noGainTax |
| t1 | P 0.03、T 2、n 1、R 0、L 0.01 | 6.00% / 0.9434 / 0.8929 | **0.02**（0.015 半分远离零）/ 0.01 / 0.01 / 0.02 / −0.02 / −0.01 / 0.01 / 0.01 / 0.01 / 0.01 / 0.01 / 0.00 | leaseNotBetter；noGainTax |
| w1 | P 0.01、T = n = 50、L 9,999,999.99、R 99,999,999.99、t = rd = rp = 0 | 0.00% / 50.0000 / 1.0000 | 0.00 / 0.00 / 0.00 / 0.00 / 99,999,999.99 / 0.00 / 99,999,999.99 / 99,999,999.99 / −99,999,999.98 / 9,999,999.99 / 499,999,999.50 / **−599,999,999.48** | leaseNotBetter；gainTaxed |
| w2 | P 99,999,999.99、T = n = 50、L 0.01、R 0、t = rd = rp = 0 | 0.00% / 50.0000 / 1.0000 | 2,000,000.00 / 0.00 / 0.00 / 0.00 / 0.00 / 0.00 / 0.00 / 0.00 / 99,999,999.99 / 0.01 / 0.50 / **99,999,999.49** | leaseBetter；noGainTax |
| w3 | rd = rp = 100、n = T = 50 | 75.00% / 1.3333 / 0.0000 | 24,000.00 / 6,000.00 / 7,999.80 / 0.00 / 200,000.00 / 50,000.00 / 150,000.00 / 0.00 / 1,192,000.20 / 172,500.00 / 229,994.25 / **962,005.95** | leaseBetter；gainTaxed |
| x | n = 9（T = 8） | — | 整组规则 `lease_exceeds_tax_life`，无结果；✦ `blocked`（`lb.outOfScope`）；HTTP 200 与 `invalid` | — |
| x′ | n = 9 且 L 清空 | — | 只报 `annualRent` 的 `required`，不判整组规则 | — |
| n1 | T = `8.0` | — | `taxLife` 字段错误（年限不接受小数点） | — |
| n2 | t = `100` | — | `taxRate` 超出范围 | — |
| n3 | rd = `8%` | — | `borrowingRate` 格式错误（✦ 点名“税前借款利率（%）”） | — |

- **4 格见证**：样例（Better × noGain）、c（Better × gain）、d（NotBetter × gain）、a（NotBetter × noGain）。
- **边界**：b（G = 0 归 `noGainTax`）、h（NAL = 0 归 `leaseNotBetter`）各有固定用例；w3 演示 DF 显示 0.0000 时 PVR 为 0。

### 宽度

- 合法值最宽 **15 字符**：w1 的 NAL `−599,999,999.48`；PVL 最大 `499,999,999.50`（14 字符）。复算随机段 20,000 组（种子 77）：越界 0 行、宽于 15 字符 0 行。
- 规则 28 布局与窄屏量测按 15 字符验证。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `lease-or-buy-claims.ts`） |
| --- | --- | --- |
| `decision` | `leaseBetter` / `leaseNotBetter` | NAL > 0 为 `leaseBetter`；NAL ≤ 0 为 `leaseNotBetter` |
| `residualTax` | `gainTaxed` / `noGainTax` | G > 0 为 `gainTaxed`；G ≤ 0 为 `noGainTax` |

随机段 4 格计数：Better × gain 3,484；Better × noGain 5,191；NotBetter × gain 7,757；NotBetter × noGain 1,616；阻断 1,952 行。

### 三端措辞

- **说**：本页实际填入的 8 个数；两条论断（Claim 原文）；明细句；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：融资租赁与经营租赁的会计分类、使用权资产或租赁负债；“应当购买 / 应当租赁”之外的经营建议；租金是否含增值税；加速折旧或税法残值；出租人的报酬率或内含利率；具体的会计分录。

### Claim 渲染清单

句子在 `lease-or-buy-claim-text.ts`（照 `product-pricing-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama77.py:155`–`:166`），实现须逐字一致：

| 分支 | 中文 | 英文 |
| --- | --- | --- |
| decision = leaseBetter | 净租赁优势 {NAL} 为正：税后租金现值 {PVL} 低于购买的净成本现值 {PC}，租赁更划算。 | Net advantage of leasing {NAL} is positive: after-tax rent costs {PVL} in present value, less than the {PC} net cost of buying. |
| decision = leaseNotBetter | 净租赁优势 {NAL} 不为正：税后租金现值 {PVL} 不低于购买的净成本现值 {PC}，租赁不比购买划算。 | Net advantage of leasing {NAL} is not positive: after-tax rent costs {PVL} in present value, not less than the {PC} net cost of buying. |
| residualTax = gainTaxed | 期末残值变现 {R} 高于账面价值 {BV}，利得 {G} 要交所得税 {TG}，税后残值现金流 {RC}。 | Residual proceeds {R} exceed book value {BV}; the {G} gain is taxed {TG}, leaving {RC} after tax. |
| residualTax = noGainTax | 期末残值变现 {R} 不高于账面价值 {BV}，没有利得要交税（损失可抵税），税后残值现金流 {RC}。 | Residual proceeds {R} do not exceed book value {BV}, so no gain is taxed (a loss saves tax); after tax the residual brings {RC}. |

明细句（总是追加）：中文“折旧抵税现值 {PVS}，残值现值 {PVR}；税后借款利率 {r}%，年金现值系数 {AF}，复利现值系数 {DF}。”；英文“PV of tax shields {PVS}; PV of residual {PVR}; after-tax borrowing rate {r}%, annuity factor {AF}, discount factor {DF}.”

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 租赁或购买决策比较两种方式税后现金流出的现值：净租赁优势 = 购买的净成本现值 − 税后租金现值，为正时租赁更划算。 | Lease or buy compares the present value of after-tax outflows: net advantage of leasing = net cost of buying − PV of after-tax rent; lease if it is positive. |
| 2 | 租金和折旧抵税的风险与借款相当，用税后借款利率折现；期末残值风险较大，用项目要求的报酬率折现。 | Rent and tax shields are as risky as debt and use the after-tax borrowing rate; the residual is riskier and uses the project's required return. |
| 3 | 残值变现高于账面价值的利得要交所得税，低于账面价值的损失可以抵税。 | A gain over book value on disposal is taxed; a loss saves tax. |

### 结果 JSON 与 ✦ `leaseOrBuy`

- **新范围** `leaseOrBuy`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `lessorLease`（`:404` 附近）之后（② 先合并则在 `optionValuation` 之后）。本项单独合并后 `kind: z.literal(` **96** 项，①② 都合并后 97。回答上限 1200 字符。
- **线上 `input`**：`core/src/contracts/lease-or-buy-schema.ts`，恰好 8 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 16 键：`afterTaxBorrowingRate`（r，`fixed(…, 2)`）、`annuityFactor`（AF）、`discountFactor`（DF）（两者 4 位小数字符串）、`annualDepreciation`（D）、`depreciationTaxShield`（S）、`pvTaxShields`（PVS）、`bookValueAtEnd`（BV）、`disposalGain`（G）、`gainTax`（TG）、`afterTaxResidual`（RC）、`pvResidual`（PVR）、`netCostOfBuying`（PC）、`afterTaxRent`（LA）、`pvAfterTaxRent`（PVL）、`netAdvantageOfLeasing`（NAL）（金额都为 `fixed(cents, 2)`）；`claims`（恰好 2 键）。8 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-lease-or-buy.ts`，照 `demo-ai-product-pricing.ts`）：开头句同 MA-33；正文 = 事实句 + 两条 Claim（先 `decision` 后 `residualTax`）+ 明细句；教学开关开时追加 `"\n\n" + 原理段`。金额用 `demoAmount`；年限为整数；百分比规范到 2 位小数。
  - 事实句（`recompute-fama77.py:149`–`:154`）：中文“设备购置成本 {P}，税法折旧年限 {T} 年，租期 {n} 年，期末残值变现 {R}，每年年末租金 {L}；所得税税率 {t}%，税前借款利率 {rd}%，残值折现率 {rp}%。”；英文“Cost {P}, tax life {T} years, lease term {n} years, residual proceeds {R}, year-end rent {L}; tax rate {t}%, pre-tax borrowing rate {rd}%, residual discount rate {rp}%.”
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”
  - 样例（教学开 · 中文 **513** 字符；英文 + 原理 **1,119** 字符）：全文见复算输出末尾。
- **D990**：
  - 登记照 MA-33：`packages/infra/test/support/demo-answer-search-scopes.ts`（导入 `:137`–`:139`、论断函数 `:301` 起、条目 `:526`–`:527`、拆分 `slow` 清单 `:577` 按规则 37 实测决定）与 `demo-answer-cases.ts`（`:63`、`:140`）各自末项之后追加；新文件 `demo-answer-cases-lease-or-buy.ts`（含本页 `NEVER` 清单）。搜索起点：样例、a–h、t1、w1–w3；断言覆盖 4 个分支。
  - **结构上界**：4 个分支 × 中英 × 教学开关，每个占位取最宽合法值：中文 428 / 中文 + 原理 585 / 英文 752 / **英文 + 原理 1,171**；最宽分支中文 `leaseNotBetter × gainTaxed`、英文 `leaseNotBetter × noGainTax`；上限 1200，**余量 29**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量只有 29：措辞、开头句、事实句或原理段**任何加长**都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答、不得放宽上限、不得自行删句。
- **登记**（都在 `lessorLease` 的对应行之后追加；② 先合并则在 `optionValuation` 之后；开工时在实际 base 上重验）：

  | 文件 | `4a01f68` 上 `lessorLease` 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret.ts` | `:404` |
  | `packages/core/src/contracts/ai-interpret-request.ts` | `:73`、`:213`、`:359` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:56`、`:123` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:124`、`:337` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:141`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:106` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:106`、`:240`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:154` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:85`、分派 `:216` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:61`、`:132`、`:202` |
  | `docs/user/ai.md` | FA-38 行 `:109` 之后加一行（写明整组规则的 200 与 `invalid`）；范围总数写合并时实测值 |

  contracts 子路径三处登记，各在 lessor-lease 之后：`packages/core/package.json`（`:192`–`:194`）、`scripts/check-boundaries-data.mjs`（`:236`–`:238` 与 `:414`–`:416`）、`packages/core/test/package-exports.test.ts`（`:195`–`:197`）；新子路径为 `lease-or-buy`、`lease-or-buy-claims`、`lease-or-buy-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/lease-or-buy/LeaseOrBuy.tsx`（文件拆分照 `web/src/product-pricing/`：`-form`、`-inputs`、`-result`、`-labels`、`-labels-en`、`use-lease-or-buy`、`.css`）。结果区三张两列表（项目 / 值）：
  1. “折现参数” / “Discount factors”，3 行：税后借款利率（%） / After-tax borrowing rate (%)（r）；年金现值系数（税后借款利率，租期） / Annuity factor (after-tax rate, lease term)（AF）；复利现值系数（残值折现率，租期） / Discount factor (residual rate, lease term)（DF）。
  2. “购买方案” / “Buying”，9 行：每年折旧 / Annual depreciation（D）；每年折旧抵税 / Annual depreciation tax shield（S）；折旧抵税现值 / PV of tax shields（PVS）；租期末账面价值 / Book value at lease end（BV）；残值变现利得 / Gain on disposal（G）；利得所得税（负数为抵税） / Tax on gain (negative = tax saved)（TG）；税后残值现金流 / After-tax residual cash flow（RC）；残值现值 / PV of residual（PVR）；购买的净成本现值 / Net cost of buying (PV)（PC）。表头注明“负数带负号”。
  3. “租赁方案” / “Leasing”，3 行：每年税后租金 / Annual after-tax rent（LA）；税后租金现值 / PV of after-tax rent（PVL）；净租赁优势（购买的净成本现值 − 税后租金现值） / Net advantage of leasing (net cost of buying − PV of rent)（NAL）。
  4. 表下论断句（先 `decision` 后 `residualTax`，再明细句），再是固定说明（口径 6 条）。整组规则违反时结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读租赁或购买决策” / “Interpret the lease-or-buy decision”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。输入不完整、有误或整组规则不满足时用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序照 FA-38：

  ```text
  lb.pending（解读中） → 有结果则无原因 → 整组规则违反则 lb.outOfScope → firstFieldReason(state, t, "lb")（lb.fixField / lb.missingField）
  ```

  | 键 | 中文 | 英文 |
  | --- | --- | --- |
  | `lb.pending` | `正在解读。` | `Interpreting.` |
  | `lb.outOfScope` | `不在本页范围，先修改输入` | `Outside this page; change the inputs first` |
  | `lb.fixField` | `先修正“{field}”。` | `Fix “{field}” first.` |
  | `lb.missingField` | `还缺“{field}”，填完全部输入即显示结果。` | `“{field}” is missing; fill in every input to see the result.` |

  逐字照 FA-38 的 `ll.*` 同名键。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/lease-or-buy-loading.test.tsx`，照 `product-pricing-loading.test.tsx`。
- **让回答过时的入口**：8 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-34`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 8 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：t 由 `25` 改为 `25.001` → 过时（`invalid`）；改为 `25.0` 或 `025` → 不过时；T 由 `8` 改为 `08` → 不过时。
  - **合法修改**：L 改为 245000（a）→ `decision` 变为 `leaseNotBetter`；再把 R 改为 400000、L 改为 220000（c）→ `decision` 回到 `leaseBetter`、`residualTax` 变为 `gainTaxed`。
  - **整组规则**：n 改为 9（x）→ 结果区只显示规则文案，✦ `blocked`、原因 `lb.outOfScope`；面板打开时发生则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 L：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“每年年末租金”。
- **Tab 顺序**：P、T、n、L、R、t、rd、rp、“载入教学样例 MA-34”、✦，由组件测试断言。
- **输入方式**：`taxLife`、`leaseTerm` 为 `inputMode="numeric"`，其余 6 个为 `decimal`，由组件测试逐字段断言。
- **规则 28 布局**：照 MA-33；值列按 15 字符验证。
- **红绿主题**：负的 G、TG、NAL 用强调色，同时有负号；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/enterprise-valuation"`（`:159`–`:160`）之后加 `"/management/lease-or-buy"`，路径（“钥匙对购物车”：租用还是买下）：

  ```text
  M3 8a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M8 8h4.5M11 8v2.5M12 13h2l1.5 6h5l1-4h-6.7M16 21.5h.01M20 21.5h.01
  ```

  106 字符。左上是一把小钥匙（租用），右下是一辆购物车（买下）。`design/tasks/UI-23-evidence/nav-icons.json` 在 enterprise-valuation 项（`:360`）之后同步加该键（`meaning`：“钥匙对购物车 = 租赁还是购买”），否则 UI-23 的 t1 失败；[UI-23](UI-23-site-and-nav-icons.md) 映射表在末行（`:157`，编号 108）之后追加一行并注明“FAMA-77 追加”，`:159` 的计数同步改写，不重排编号（与 ② 都追加时后合并者 rebase）。与 `/lessor-lease`（`icons.tsx`，钥匙加向外箭头）和购物车类图标的区别在“钥匙 + 购物车”同时出现；若实现者或 QA 认为不易区分，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-76“D1253 自查”的冷路径与已加载路径；清空的字段改为 L。
- **窄屏**：390 px，中、英各一次，用 w1、w3、n3（rd = `8%`）。最宽合法值 15 字符。量测项照 FAMA-76：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Net advantage of leasing (net cost of buying − PV of rent)”，最长字段标签 “Tax depreciation life (years)”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“税前借款利率（%）”。”在 ✦ `title` 与页面说明中一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma34-gui.slow.test.ts`（照 `textbook-sample-ma33-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节“长期筹资”组的 MA-34 行“打开”；落在 `#/management/lease-or-buy`，8 个字段已填好，地址里已没有 `sample`。
  2. 三张结果表 15 行与样例逐值相符，论断句为 `leaseBetter` 与 `noGainTax` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **53,382.00、848,234.25、901,616.25、225,000.00、4.9173**，含两句 Claim 原文与明细句；Esc 关闭，焦点回 ✦。
  4. **改变论断**：R 改为 400000（d）：NAL −22,608.00，两条论断都变为 `leaseNotBetter` 与 `gainTaxed` 的本语言句子。
  5. **整组规则**：n 改为 9（x）：结果区只显示规则文案；✦ `aria-disabled="true"`，`title` 为本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **可见的阻断**：n 改回 6 后清空 L：✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“还缺“每年年末租金”……”；L 改为 `230000%`：原因变为“先修正“每年年末租金”。”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma34.ts`（照 `textbook-walkthrough-ma33.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa33` 导出（`:64`）之后导出 `walkMa34`。按 **D1134** 另起用例 `walkthrough-ma-5`（标题 “MA-34 to MA-35”；本项先合并时标题为 “MA-34”，② 合并时改写），文件头说明（`:13`–`:17`）之后加一行 FAMA-77 说明，不改 `walkthrough-ma-4`（`:206`）。步骤（只用键盘）：打开 MA-34 → 核对 15 个结果 → ✦ 回答 → L 改为 245000（a）→ R 改为 400000、L 改为 220000（c）→ n 改为 9（x）→ n 改回 6 后清空 L。390 px 矩阵：w1 中文 / 绿、w3 英文 / 红、n3 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s78-lease-or-buy.test.ts`，照 `ai-interpret-ma-s77-product-pricing.test.ts`）：样例、a–h、t1 得到完整回答且只含对应取值的说法；x → 200 与 `invalid`；n1–n3 → 400，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma34-lease-or-buy.test.ts`，照 `ma33-product-pricing.test.ts`。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `4a01f68` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现 | 0 / 0 |
| P1′ | 见“现状缺口”P1′ | 唯一命中是 FA-38 指令的“不说”条目；本项加入实现后逐条分类 | 1 行 / 1 文件（PR 在 head 上重跑并分类） |
| P3 | `git grep -n -I -e "toHaveLength(71)" -e "样例共 71" -e "71 行" -e "目录 71" <rev> -- packages docs/user scripts` | 样例数 71 → 72，逐条分类 | PR 在实际 base 上重跑，逐条回应（`demo-textbook.test.ts:188` 改；历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "enterprise-valuation" -e "lessor-lease" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录末项、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-32" -e "MA-33" -e "FA-38" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `4a01f68` | 本项单独合并后 | 位置 / 命令 |
  | --- | --- | --- | --- |
  | 样例 | 71（MA 33） | **72**（MA 34） | `demo-textbook.test.ts:188`；契约上限 `.max(100)` 不触及 |
  | MA 分组数 | 18 | **19**（新组“长期筹资”） | `demo-textbook.test.ts:263` `["MA", 33, 18]` → `["MA", 34, 19]`；分组表在 `:251`（MA“企业价值评估”组）之后加 `["MA", "长期筹资", ["MA-34"]]` |
  | ✦ 范围 | 95 | **96** | 见 P2 命令 |
  | 导航 | 91 | **92** | 见 P2 命令 |
  | 迁移 | 039 | 039 | — |

  ② MA-35 也合并后：样例 73、MA 35 / 20、范围 97、导航 93；后合并者 rebase 后按实际值改。
- **组名**：“长期筹资”取自 CPA《财务成本管理》租赁所在章的章名（`references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["长期筹资"] }`，格式照 `ma32-enterprise-valuation.ts:86`）。这是 **PO 的假设**：以 `textbookSampleGroups` 实际输出为准；若引用书的章名与此不符，停下报 PO，不自行改组名。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateLeaseOrBuy(" -e "leaseOrBuyClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`leaseOrBuyClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “租赁或购买决策”页（企业价值评估之后），结果区标题旁一个 ✦“解读租赁或购买决策”。8 个字段都有效且租期不长于税法折旧年限时可按；按下后面板先念页面上实际填的 8 个数，再给两条论断：决策（样例“净租赁优势 53,382.00 为正：税后租金现值 848,234.25 低于购买的净成本现值 901,616.25，租赁更划算。”）与残值税务（“期末残值变现 200,000.00 不高于账面价值 300,000.00，没有利得要交税（损失可抵税），税后残值现金流 225,000.00。”），再念折旧抵税现值、残值现值与三个折现参数；教学开关开时追加 3 句原理。公司页样例目录的 MA-34 行可直达本页（`?sample=MA-34`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时点名**第一个出问题的字段**（D1280 ②）；租期长于税法折旧年限时原因为“不在本页范围，先修改输入”。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `lease-or-buy-claim-text.ts` 的同一组句子（规则 31），判定只在 `lease-or-buy-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、字段组标题、8 个字段标签、三张结果表的列头与 15 个行标签、规则文案、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 英文（15 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、结果表首行用 `expectInView` 断言；样例与 w1 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 d（负的残值利得转正、NAL 为负）一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/lease-or-buy` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,171 ≤ 1200（余量 29）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 8 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma34.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 舍入与格式化用 `roundedUnits` / `fixed`；百分之一解析导入 `hundredths`，不另写；年金现值系数与复利现值系数若已有共享 bigint 实现则复用，没有则在本页 calc 文件内各写一处，不复制到别处；✦ 原因与深链只用 `management/calculator-page.ts`，页面内不出现 `useSearchParams` 与本地 `firstFieldReason` | PR 附 `git grep -c -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" <head> -- packages/web/src/lease-or-buy` 为 0 行 |
| 命名 | 标识符前缀 `leaseOrBuy`（类型 `LeaseOrBuy*`），文件与目录 `lease-or-buy*`；页面文案键前缀 `lb.`，导航键 `shell.leaseOrBuy`（由路径推出，`navigation.ts:5`）；字段键用上表英文业务名，不用 `P`、`rd`、`rp` 缩写 | 组件测试断言 `lb.*` 中英键集合相同 |
| 精确计算 | 计算只在 calc 文件一处，用 bigint 与精确分数，不出现 `Math.pow`、`toFixed`、浮点 `**` | PR 附 `git grep -n -E "Math\.pow|toFixed" <head> -- packages/core/src/contracts/lease-or-buy*` 为 0 行 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/lease-or-buy/`；契约 `core/src/contracts/lease-or-buy*.ts`（`lease-or-buy`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/lease-or-buy.ts` 与 `ai-interpret-scopes/lease-or-buy.ts`；演示 `infra/src/demo-ai-lease-or-buy.ts`；标签 `web/src/ai-interpret/interpret-labels-lease-or-buy.ts`；样例 `core/src/textbook/ma34-lease-or-buy.ts`、`ma34-lease-or-buy-contrasts.ts`、`lease-or-buy-types.ts`、`figures-ma34.ts`；D990 用例文件、E2E、走查支持文件、HTTP、场景与页面测试。
- **教材共享面**：
  - `packages/core/src/textbook/catalogue.ts`：路由联合末项 `| "/lessor-lease";`（`:131`–`:132`）之后加 `// FAMA-77 (D1311): MA-34 opens the long-term financing group.` 与新路由（`;` 移到新行）；ID 顺序表 `"FA-38"`（`:226`）之后、`"FA-37"`（`:227`）之前加 `"MA-34"`（FA-37 是账套样例，须保持末位）。
  - `packages/core/src/textbook/catalogue-ma.ts`：figures 导入（`:28`）、ma33 导入（`:72`）、条目（`:230`–`:233`，数组在 `:235` 结束）——各在其后追加。
  - `packages/core/src/textbook/index.ts`：MA-33 导出块（`:475`–`:483`）之后加 MA-34 块。
  - `packages/core/src/contracts/demo-textbook.ts`：FAMA-75 注释与 `"/lessor-lease"`（`:138`–`:139`）之后加 FAMA-77 注释与 `"/management/lease-or-buy"`。
  - `packages/web/src/app/routes.ts`：`:92`（lessor-lease）之后；`packages/web/src/app/lazy-pages.ts`：LessorLease（`:179`）之后加 `LeaseOrBuy` 一行。
  - `packages/web/src/app/navigation.ts`：**只加一行** `{ to: "/management/lease-or-buy" }`，在“预算与规划”子组（`shell.nav.budgeting`，`:141`）的 `/management/enterprise-valuation`（`:156`）之后、子组链接表结束（`:157`）之前。
  - `packages/web/src/ui/labels.ts`：`shell.leaseOrBuy` 加在中文 `shell.lessorLease`（`:114`）与英文（`:269`）之后，值为“租赁或购买决策” / “Lease or buy”。
  - `packages/web/src/app/icons.tsx` 与 `UI-23-evidence/nav-icons.json`：见“菜单图标”。
  - `packages/infra/test/http/demo-textbook.test.ts`：顺序串 `:75` 中 “FA-38” 之后、“FA-37” 之前加 “MA-34”；路由表 `:172` 之后加 `["MA-34", "/management/lease-or-buy"]`；样例数 `:188` 改为 72；分组表见“计数”；分节计数 `:263`；来源表 `:482` 之后加 `["MA-34", "/management/lease-or-buy", "/management/lease", "FAMA-77"]`（第 3 列是必须被拒的近似路由）。
  - 用户文档：`docs/user/teaching-samples.md` 在 `:99` 之后加“FAMA-77 / MA-34 起样例共 72 个”行（写明新组“长期筹资”），在 `:107` 之后加“MA-34 起公司页有 72 行样例目录”行，表格在 FA-38 行（`:184`）之后、FA-37 行之前加 MA-34 行；`docs/user/ui-guide.md` 在 `:233` 之后加一行；`docs/user/management-accounting.md` 在企业价值评估节（`:273`–`:282`）之后、`## 多产品本量利`（`:294`）之前加 `## 租赁或购买决策 \`#/management/lease-or-buy\``，照企业价值评估节写入口、输入、整组规则、教学样例与对照（a、b、c、d、e、x），并写一句与 FA-14 承租人租赁、FA-38 出租人租赁会计页的区别。
- **共用文件**（只追加）：“登记”表各文件、`demo-answer-cases.ts`、`demo-answer-search-scopes.ts`、`textbook-walkthrough-samples.ts`、MA 走查慢测、`docs/user/ai.md`；contracts 子路径三处。
  - 导航与路由基线：`packages/web/test/App.test.tsx` “预算与规划”子组列表中 `shell.enterpriseValuation`（`:550`）之后加一行；`packages/web/test/app-route-table-baseline.ts` 路由表在 FAMA-75 项（`:460`–`:464`）之后加一项（注释 `// FAMA-77 (D1311): appended after lessor-lease.`），导航表在 enterpriseValuation 项（`:878`）之后加一项。
  - `scripts/test-shard-weights.json`：按 **D821**，只在文件末尾（`:1148` 之后）另起本项新测试文件的键；与 ② 都在末尾追加，后合并者 rebase。权重取值按 D1282 v6 的口径。
- **与 ② MA-35**：共用上面“登记”“教材共享面”“共用文件”中的同一批文件，**都是追加**；二者在顺序串、ID 顺序表、导航、标签、图标、UI-23 映射表上相邻（MA-34 在前）。后合并者 rebase，把计数改为实际值，并把 `walkthrough-ma-5` 标题改为 “MA-34 to MA-35”。
- **与 ③ B30**：B30 改 26 个已有页面的结果区标题文案（含 `LessorLease.tsx:89`、`EnterpriseValuation.tsx:101`、`ProductPricing.tsx:87` 与它们的测试），本项只在这些页面的**登记处**追加，不改那些页面文件。本页新建时结果区标题直接用 `lb.results`“计算结果” / “Results”（D1313 的新约定），不再用页面标题作结果区标题。
- **不改**：FA-14、FA-38 页面与 `lessor-lease.ts:85` 的“不说”条目；资本预算页；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–h、t1、w1–w3 的 15 个结果与 2 个论断逐值相符；表内恒等式 G = R − BV、RC = R − TG、PC = P − PVS − PVR、NAL = PC − PVL 逐分成立；PVS、PVL 以已舍入的 4 位系数为乘数；BV 由 P 直接算出；t1 的 0.015 → 0.02 半分远离零；r = 0 时 AF = n（g、h）；各值在“宽度”的界内（性质测试，固定种子） | 契约单测 |
| 2 | **字段与整组规则**：n1–n3、x、x′ 照上表；先 trim 再查长度；`-0` 为 `invalid`；年限不接受小数点；n > T 为 `lease_exceeds_tax_life`，n = T 合法；有字段错误时不判整组规则；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **论断**：唯一判定在 `lease-or-buy-claims.ts`；4 个格各有固定见证；b（G = 0）归 `noGainTax`、h（NAL = 0）归 `leaseNotBetter` 各有边界用例 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 与明细句渲染清单中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 96 项（② 先合并则 97）；严格 8 键；字段错误 → 400、整组规则 → 200 与 `invalid`，模型调用均 0 次；白名单 16 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 4 个分支；结构上界精确断言（中 428 / 中 + 原理 585 / 英 752 / 英 + 原理 1,171）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、整组规则、第 i 行；Tab 顺序；年限 `numeric`、其余 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → outOfScope → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 53,382.00、848,234.25、901,616.25、225,000.00、4.9173，含两句 Claim 原文与明细句；步骤 4 论断随输入变化；步骤 5 整组规则与步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录 72 条、MA-34 为新组“长期筹资”唯一一行、`["MA", 34, 19]`、顺序串、来源表、路由表、导航 92、用户文档同步；P1′、P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在企业价值评估之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-5` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算） | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、e、h、t1、w1、w3、x、n3，确认“净租赁优势”“税后借款利率”“折旧抵税”“残值变现利得”“购买的净成本现值”说法正确；NAL 的正负与“租赁更划算 / 不比购买划算”一致；b 中 G = 0 读作“没有利得要交税”；e 中租期等于税法年限时账面价值为 0；w3 中复利现值系数显示 0.0000 时残值现值为 0 读者能理解；6 条固定说明可读；侧栏新图标在浅色与深色下可辨、且与“出租人租赁”的钥匙图标可区分 | QA 回执 |
| 16 | **界面可读性 5 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；n ≤ 50 次 bigint 乘除（两个系数各一次幂运算）；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 | ≤ +150 B | 导航一项 + 路由登记 + 标签键 + 图标路径（106 字符）。推导：FA-38 的 110 字符路径实测 +118 B（rebase 后 +109），MA-33 的 84 字符实测 +106 B；本项路径更短，+150 留足余量 |
  | 新路由 `LeaseOrBuy.tsx`（route） | ≤ +47,104 B | 共享入口 + 本页（D1287 通则）。推导：MA-33 实测 +44,663 B（预算 45,056），FA-38 实测 +46,673 B（预算 47,104）；本页三张表、15 行，与 FA-38 相当，取 FA-38 的预算 |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身（MA-33 实测 +6,401 / +509；FA-38 +7,824 / +587） |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行（MA-33 实测 +5） |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行（MA-33 实测 +257） |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的一律 ±0 |

- **预算串**：

  ```text
  --first-screen +150 --route src/lease-or-buy/LeaseOrBuy.tsx=+47104 --chunk src/lease-or-buy/LeaseOrBuy.tsx=+20480 --chunk assets/LeaseOrBuy.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键（那次即实测），CSS 键不符时以实际键为准并在 PR 写明，再带预算跑；两次 run 链接贴进 PR。实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。若复用了已有共享计算模块使 Vite 拆出共享 chunk、导致别的路由变化（FA-38 的 LeaseLiability 先例），停下报 PO，由 PO 给出该路由的预算。② 或 ③ 先合并时首屏基线随之变化，仍按 +150 计本项增量。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 精确分数（金额为分、百分比与系数为万分之一）独立复算，只用标准库：

- 脚本与输出：[`FAMA-77-evidence/recompute-fama77.py`](FAMA-77-evidence/recompute-fama77.py) 与 `recompute-fama77.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-77-evidence/` 下运行 `python recompute-fama77.py > recompute-fama77.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(77)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例 a–h、t1、w1–w3、x；随机段 20,000 组的界值、宽度与 4 格计数；D990 结构上界与样例回答长度（中 + 原理 513、英 + 原理 1,119）及全文。
- 随机段只证明可达格与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 出租人的租赁决策与内含利率；租赁的会计分类与计量（FA-14、FA-38，不改）；
- 租金年初支付、租金不可抵税（教材的“融资租赁税务”情形）、加速折旧、税法残值不为 0、租期内的维修保险差异；
- 多期不等额租金、购买方的分期付款；资本预算本身；
- 读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1311 | FAMA-77 MA-34 租赁或购买决策（S78 ①）（TL 已批准；已合并 #1173 `8ec9af6`）：<br>① **范围**：承租人角度比较借款购买与租赁的税后现金流出现值；路由 `/management/lease-or-buy`，导航在“预算与规划”子组企业价值评估之后，侧栏名“租赁或购买决策”，图标“钥匙对购物车”（106 字符，D1292 ③）；样例 MA-34（P 1,200,000、T 8、n 6、L 230,000、R 200,000、t 25%、rd 8%、rp 12%；r 6.00%、AF 4.9173、DF 0.5066、PVS 184,398.75、PVR 113,985.00、PC 901,616.25、PVL 848,234.25、NAL 53,382.00），新开 MA 组“长期筹资”（组名为 PO 假设，以 `textbookSampleGroups` 为准）；样例 71 → 72、范围 95 → 96、导航 91 → 92、MA 组 18 → 19；不加迁移；<br>② **字段**：8 个，均必填；P 0.01–99,999,999.99；T、n 1–50 整数；L 0.01–9,999,999.99；R 0–99,999,999.99；t 0–99.99%；rd、rp 0–100.00%；<br>③ **整组规则** `lease_exceeds_tax_life`（n > T），处理照 FA-38 `term_exceeds_life`：字段都有效才判定，200 与 `invalid`，✦ 原因 `lb.outOfScope`；<br>④ **计算**：bigint 与精确分数；教学简化——租金年末支付且可抵税、直线折旧、税法残值 0；系数照教材附表舍入到 4 位后参与计算；D、S、PVS、BV、TG、PVR、LA、PVL 各舍入一次，其余为和差，表内恒等式逐分成立；半分远离零；<br>⑤ **论断**：`decision`（NAL > 0 为 leaseBetter）× `residualTax`（G > 0 为 gainTaxed），4 格全部可达且各有固定用例；相等归“不”；<br>⑥ **✦ 阻断顺序** pending → 有结果无原因 → outOfScope → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；结果区标题用 `lb.results`（D1313）；<br>⑦ **D990**：结构上界 中 428 / 中 + 原理 585 / 英 752 / 英 + 原理 1,171，余量 29；任何加长先重跑复算；<br>⑧ **预算**：首屏 ≤ +150 B；新路由 route ≤ +47,104 B，route chunk 与 `assets/LeaseOrBuy.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；首次不带预算的 run 即实测，超出即停；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；MA 走查另起 `walkthrough-ma-5`（D1134）；权重新键按 D821 追加在末尾；<br>⑩ 不改 FA-14、FA-38 及 `lessor-lease.ts:85`；不做出租人决策、年初付租、不可抵税租金与加速折旧 | 场景 | 本书；`FAMA-77-evidence/`；[S78](S78.md) ①；FAMA-76（D1310）；FAMA-75（D1309）；D1298；D1280 ②；D1292 ③；D1313；D990；D1253；D1134；D821 |
