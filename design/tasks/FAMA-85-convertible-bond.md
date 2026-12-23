# FAMA-85 可转换债券筹资：底线价值、转换或赎回与税前筹资成本的可接受区间（MA-39）

- 来源：[S81](S81.md) 有序 Backlog ②；设计决定 **D1327**（TL 分配编号；题目与设计由 PO 决定，随本书 PR 评审）。样例号 MA-39；任务书号 FAMA-85。题目由 PO 改定：原拟的“每股收益无差别点法”已由 MA-27 财务杠杆页覆盖（`packages/web/src/financial-leverage/financial-leverage-labels.ts:8` 的 `flv.title` 为“财务杠杆与每股收益无差别点”），改为同属“长期筹资”章、仓库中尚无管理会计页面的可转换债券筹资。
- **排期**：一个开发位（[S81](S81.md) 位 C），与 S81 ①（[FAMA-84](FAMA-84-defined-benefit-plan.md)，FA-41 设定受益计划，D1326）**并行**；两项可同时开发，后合并者 rebase 并按实际值改写计数（见“冲突域”）。S81 ③（[首屏原始增量工具项](S81-first-screen-raw-budget.md)）按 TL 裁定先于 ①② 合并；S81 ⑤ 在 ①② 都合并后开工。
- 基线：main `034e646`（`034e64641527d580f28f6a831b19414ec320fb63`）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏按 D1324 判定（gzip Δ ≤ +200 B 且原始 Δ ≤ +600 B，见“性能·预算”）。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-85-convertible-bond.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 MA-39” / “Load teaching sample MA-39”。
- **结构照 [FAMA-81](FAMA-81-short-term-financing.md)**（MA-37 短期筹资决策，`packages/web/src/short-term-financing/`）：它同时有整数字段（`shortTermFinancingFieldWhole`，`packages/core/src/contracts/short-term-financing-fields.ts:36`–`:38`）与整组规则（200 + `invalid`，`packages/infra/test/http/ai-interpret-ma-s79-short-term-financing.test.ts:32`、`:185`–`:190`），本页两者都有。**内含报酬率直接调用 MA-6 的 `internalRateOfReturn`**（`packages/core/src/contracts/capital-budgeting-irr.ts:81`–`:94`），精确净现值调用 `discounted` 与 `npvNumerator`（`packages/core/src/contracts/capital-budgeting-exact.ts:36`–`:54`），不另写。**凡本文没写的做法，一律照 FAMA-81 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason`（`:20`）与 `useSampleDeepLink`（`:35`）（D1298）。
- **登记顺序**：`portfolioRisk` 是 `034e646` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:437`–`:441`）。S81 ① 的 `definedBenefitPlan` 排在它之后，本项 `convertibleBond` 排在 ① 之后：`portfolioRisk` → `definedBenefitPlan` → `convertibleBond`（[S81](S81.md) D1325）。① 未合并时本项直接追加在 `portfolioRisk` 之后，① rebase 时插到两者之间。
- **与 FAMA-81、FAMA-83 的主要不同**：
  - **12 个字段**：9 个两位小数（金额 4 个、百分比 5 个），3 个整数（期限、转换比率、赎回年份）；都不带符号。
  - **结果有一张逐年表**：第 0 年到第 k 年末，每行纯债券价值、转换价值、底线价值，至多 11 行。
  - **4 条整组规则**，依次判定（见“计算”）；命中即 200 + `invalid`，模型调用 0 次。
  - **两个论断**：`conversion`（`convert` / `redeem`）与 `range`（`within` / `tooLow` / `tooHigh`），6 个组合都有固定见证；`range` 按**精确净现值符号**判定，不比较显示值。
  - **类型名不得用 `ConvertibleBondInput`**：该名已被 FA-23 每股收益占用（`packages/core/src/contracts/earnings-per-share.ts:31`），且应用层整体再导出（`packages/core/src/application/index.ts:125`）。见“代码可读性”命名一行。
  - MA-39 加入 MA 节已有的“长期筹资”组（与 MA-34 同组），**MA 组数不变，仍为 21**。

## 来由

- **难点**：CPA《财务成本管理》“长期筹资”章混合筹资中的可转换债券筹资。学生常错在五处：
  1. 底线价值只取纯债券价值或只取转换价值：底线价值是两者中的**较大者**，早期通常是纯债券价值，股价上涨后变为转换价值（样例第 0 年 887.00 取纯债券价值，第 1 年起取转换价值）；
  2. 转换价值不按股价增长复利：第 t 年末转换价值 = 当前股价 × (1 + g)^t × 转换比率（样例第 8 年末 22 × 1.06^8 × 40 = 1,402.59）；
  3. 赎回年份的现金流取错：投资者在转换价值与赎回价格中取较高者；转换价值不高于赎回价格时接受赎回（用例 b：转换价值 1,031.06 低于 1,050.00，现金流取 1,050.00；用例 q 恰好相等也接受赎回）；
  4. 把税前筹资成本当成票面利率：它是投资者各年现金流（各年利息加第 k 年末所得）现值等于发行价格的折现率，即内含报酬率（样例票面 10%，税前筹资成本 13.14%）；
  5. 可接受区间的上限用税后股权成本：须把股权成本换成税前，即 ke ÷ (1 − T)（样例 15% ÷ 75% = 20.00%），税前筹资成本须高于普通债券利率、低于税前股权成本。
- **现状缺口**（`034e646` 上实跑）：
  - P1：`git grep -n -I -e "convertible-bond" -e "convertibleBond" -e "ConvertibleBond" -e '"cvb\.' -e "cvb-" 034e6464 -- packages scripts docs/user` 为 **7 行，全部是 FA-23 每股收益的 `ConvertibleBondInput`**（`packages/core/src/contracts/earnings-per-share.ts:31`、`:44`、`:58`、`:118`，`packages/web/src/earnings/earnings-per-share-form.ts:2`、`:19`、`:34`）；路由、文案键前缀 `cvb.` 与 id `cvb-` 未被占用。`git grep -n -I -w -e "MA-39" -e "ma39" -e "FAMA-85" 034e6464 -- packages scripts docs/user` 为 0 行。
  - P1′：`git grep -n -I -i -e "转换价值" -e "底线价值" -e "纯债券" -e "conversion value" -e "floor value" 034e6464 -- packages docs/user` 为 0 行。`git grep -c -I -e "可转换" 034e6464 -- packages docs/user` 合计 34 处，都属于下面两页及其文档，另有 `docs/user/trade.md` 1 处（“仍可转换”，与债券无关）。
  - P2：✦ 范围 102 个（`git --no-pager grep -c "kind: z.literal(" 034e6464 -- packages/core/src/contracts/ai-interpret.ts`）、导航 98 个入口（`git --no-pager grep -c "{ to: " 034e6464 -- packages/web/src/app/navigation.ts`）、样例 78 个（`packages/infra/test/http/demo-textbook.test.ts:195`）；迁移末号 039（`packages/infra/migrations/sqlite/039-accruals.sql`）。
- **与已有页面的区别**（PO 派题时只提到每股收益页，实测还有 FA-19 发行方页，两页都不改）：
  - FA-19 可转换公司债券（发行方）（`/bond-payable`，`packages/core/src/textbook/fa19-bond-payable.ts:117`；`docs/user/ledger.md:166`、`:168`；✦ 范围 `bondPayable`，`docs/user/ai.md:82`）是《会计》“金融工具”章的**发行方核算**：把发行价款拆成负债成分与权益成分，按实际利率摊销并做转股分录。本页是《财务成本管理》的**筹资决策**：站在投资者现金流上求税前筹资成本，判断发行方案能否被买卖双方接受；不拆分、不摊销、不记账。
  - FA-23 每股收益（`/earnings-per-share`，`packages/web/src/earnings/earnings-per-share-labels.ts:29` 的 `eps.convertibles`、`:78` 的 `eps.rule.convertible`；`docs/user/ledger.md:207`、`:209`）只把可转换债券当作稀释性潜在普通股算增量收益与增量股数；本页不涉及每股收益。
  - MA-27 财务杠杆与每股收益无差别点（`/management/financial-leverage`，`docs/user/management-accounting.md:233`、`:235`；`docs/user/ai.md:99`）比较增发股票与增加债务两个方案的每股收益；本页不比较每股收益。
  - MA-30 债券价值评估（`docs/user/management-accounting.md:284`）按折现率求一只普通债券的价值；本页的纯债券价值用同一折现思路逐年求剩余期限的价值，但不调用、不改 MA-30 的代码。MA-6 资本预算的内含报酬率函数**直接调用**（见“计算”），不改。
  - MA-34 租赁或购买决策（`docs/user/management-accounting.md:316`）同属“长期筹资”章，本页与它同组（见“目录位置与分组”），不改。

## 设计

### 口径（页面固定说明）

- 本页从投资者的现金流出发，计算可转换债券各年末的纯债券价值、转换价值与底线价值，判断赎回年份投资者转换还是接受赎回，求税前筹资成本，并与普通债券利率、税前股权成本比较，说明这一发行方案是否在可接受区间内。
- **教学简化**（固定说明逐条写出）：
  1. 每年年末付息一次；第 k 年末发行人按赎回价格赎回，投资者在转换与接受赎回中取较高者，之后不再有现金流；不考虑发行费用与提前转换；
  2. 股价按固定的年增长率增长：第 t 年末股价 = 当前股价 × (1 + g)^t；
  3. 转换价值不高于赎回价格时视为接受赎回（相等也接受赎回）；
  4. 纯债券价值按普通债券市场利率折现剩余的利息与面值；底线价值取纯债券价值与转换价值中的较大者；
  5. 税前筹资成本是投资者现金流的内含报酬率，显示到 0.01%；可接受区间按精确值比较，所以显示值与普通债券利率或税前股权成本相同时，也可能判为在区间内或区间外；
  6. 税前股权成本 = 普通股资本成本 ÷（1 − 所得税税率）；
  7. 不拆分负债成分与权益成分，不做会计分录（发行方核算见 FA-19），不涉及每股收益的稀释（见 FA-23）。
- 只计算，不读账，不生成凭证。

### 输入（12 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 | 类型 |
| --- | --- | --- | --- | --- | --- |
| F | `faceValue` | 每张面值 | Face value per bond | 0.01–999,999.99 | `decimal`，至多 2 位小数 |
| P | `issuePrice` | 每张发行价格 | Issue price per bond | 0.01–999,999.99 | `decimal`，至多 2 位小数 |
| c | `couponRate` | 票面利率（%） | Coupon rate (%) | 0.00–99.99 | `decimal`，至多 2 位小数 |
| n | `term` | 期限（年） | Term (years) | 1–10 | 整数 |
| R | `conversionRatio` | 转换比率（股/张） | Conversion ratio (shares per bond) | 1–10,000 | 整数 |
| S0 | `sharePrice` | 当前股价 | Current share price | 0.01–999,999.99 | `decimal`，至多 2 位小数 |
| g | `growthRate` | 股价年增长率（%） | Share price growth a year (%) | 0.00–99.99 | `decimal`，至多 2 位小数 |
| k | `callYear` | 赎回年份（第几年末） | Call at the end of year | 1–10 | 整数 |
| C | `callPrice` | 每张赎回价格 | Call price per bond | 0.01–999,999.99 | `decimal`，至多 2 位小数 |
| rd | `straightRate` | 普通债券市场利率（%） | Straight-bond market rate (%) | 0.01–99.99 | `decimal`，至多 2 位小数 |
| T | `taxRate` | 所得税税率（%） | Income tax rate (%) | 0.00–99.99 | `decimal`，至多 2 位小数 |
| ke | `equityCost` | 普通股资本成本（%） | Cost of equity (%) | 0.01–99.99 | `decimal`，至多 2 位小数 |

- 先 trim 再查长度（20 字符规则，照 `short-term-financing-fields.ts:31`–`:34`）。两位小数字段照 MA-37 的 `DECIMAL = /^\d+(?:\.\d{1,2})?$/u`，整数字段照 `WHOLE = /^\d+$/u`（`:40`–`:42`）：都不带符号，`-0`、`10%`、`1e3` 为 `invalid`；判定顺序 `required` → `invalid` → `out_of_range` 照 `shortTermFinancingFieldIssue`（`:49`–`:60`）。新函数 `convertibleBondFieldWhole` 写法照 `shortTermFinancingFieldWhole`（`:36`–`:38`），判定 `term`、`conversionRatio`、`callYear`。
- 百分比上限 99.99%：T = 100% 时税前股权成本无定义，所以 T 的上限不到 100；其余百分比同一上限，只为一致。rd、ke 下限 0.01%（为 0 时区间无意义）。金额下限 0.01。期限与赎回年份上限 10 年，让逐年表至多 11 行。
- **字段错误用例**：

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | n = `11` | `term` 超出范围 |
| n2 | k = `8.5` | `callYear` 格式错误（整数字段） |
| n3 | c = `10%` | `couponRate` 格式错误（✦ 点名“票面利率（%）”） |
| n4 | R 清空 | `conversionRatio` 的 `required`（✦ 点名“转换比率（股/张）”） |
| n5 | T = `100` | `taxRate` 超出范围 |
| n6 | P = `-0` | `issuePrice` 格式错误（不带符号，照 MA-37） |
| n7 | rd = `0` | `straightRate` 超出范围（下限 0.01） |

### 计算

金额以分、百分比以万分之一（10.00% = 1000，照 `hundredths`）、期限与股数以整数表示；精确计算（bigint 与分数），**舍入一律半分远离零**（`roundedUnits`，`packages/core/src/contracts/exact-decimal.ts:5`–`:11`；本页显示值都不小于 0，即四舍五入），每个显示值只舍入一次；两位小数文本用 `fixed`（`:14`–`:20`）。

| 符号 | 项目 | 公式（精确） | 显示 |
| --- | --- | --- | --- |
| Ic | 每年利息 | F × c | 舍入到分（作为现金流） |
| PB_t | 第 t 年末纯债券价值 | Σ_{j=1}^{n−t} Ic ÷ (1 + rd)^j + F ÷ (1 + rd)^{n−t}；t = n 时为 F | 舍入到分 |
| CV_t | 第 t 年末转换价值 | S0 × (1 + g)^t × R | 舍入到分 |
| FV_t | 第 t 年末底线价值 | max(PB_t, CV_t)（精确值取大） | 舍入到分 |
| X | 第 k 年末投资者所得 | 舍入后的 CV_k > C 时为 CV_k（`convert`），否则为 C（`redeem`） | 分 |
| IRR | 税前筹资成本 | 使 −P + Σ_{t=1}^{k} Ic ÷ (1 + r)^t + X ÷ (1 + r)^k = 0 的 r | 百分数 2 位 |
| kp | 税前股权成本 | ke ÷ (1 − T) | 百分数 2 位：`fixed(roundedUnits(ke × 10^4, 10^4 − T), 2)` |

- 逐年表 t = 0, 1, …, k，共 k + 1 行（至多 11 行）。PB_t 用 `discounted(剩余现金流, { numerator: rd, denominator: 10^4 })`（`capital-budgeting-exact.ts:36`–`:46`）的分子和除以公分母，一次舍入。
- **现金流**（分）：第 1 到 k 年每年 Ic，第 k 年再加 X。`convert` 的判定与现金流都用**舍入到分后的** CV_k，与显示一致。
- **内含报酬率**：调用 `internalRateOfReturn(P, 现金流)`（`capital-budgeting-irr.ts:81`–`:94`）。它以 10^-10 为单位（`:13`）在 [−99%, 1,000%] 上二分（`:14`–`:15`），用精确净现值符号（`:28`–`:32`）定方向，区间窄于 10^-8 即停（`:16`–`:17`、`:46`），**至多 31 次对半**（⌈log₂(1.099 × 10^11 ÷ 100)⌉ = 31；复算随机段实测最多 31 次）；再按精确符号决定两个半分点，得到正确舍入的两位百分数（`:61`–`:78`）。本页现金流以 −P 开头、其余都 ≥ 0 且末项 > 0，变号恰好一次，所以 `noSignChange` 与 `multipleSignChanges` 不会出现；`outOfRange` 映射为整组规则 `irr_out_of_range`。
- **整组规则**（12 个字段都有效后依次判定，第一条命中即阻断，不再计算后面的值）：
  1. `call_after_term`：k > n（赎回年份晚于期限）；
  2. `range_empty`：ke × 10^4 ≤ rd × (10^4 − T)（税前股权成本不高于普通债券利率，可接受区间为空）；
  3. `irr_not_positive`：k × Ic + X ≤ P（现金流合计不超过发行价格，税前筹资成本 ≤ 0）；
  4. `irr_out_of_range`：`internalRateOfReturn` 返回 `outOfRange`（规则 3 不命中时，只可能是税前筹资成本高于 1,000%）。
- **论断**（唯一判定在 `core/src/contracts/convertible-bond-claims.ts`）：
  - `conversion`：舍入后的 CV_k > C 为 `convert`，否则 `redeem`。
  - `range`：用精确净现值 NPV(r) = Σ 现金流现值 − P 的**符号**判定，不比较显示值。NPV(rd) ≤ 0（IRR ≤ rd）为 `tooLow`；否则 NPV(kp) ≥ 0（IRR ≥ kp）为 `tooHigh`；否则 `within`。NPV 的符号用 `discounted` 与 `npvNumerator`（`capital-budgeting-exact.ts:36`–`:54`），rd 的分数为 rd ÷ 10^4，kp 的分数为 ke ÷ (10^4 − T)（`ExactRate`，`:7`–`:10`）。规则 2 保证 rd < kp，所以三者互斥且完备。
- 最大整数：转换价值分子约 10^8 × 2^10 × 10^4（显示最宽 21 字符，见“宽度”），净现值公分母 (10^10 + r)^10 约 10^100 量级，都**远超 2^53**；计算与比较**必须用 bigint**。

### 样例 MA-39

面值 1,000 元的可转换债券平价发行，票面利率 10%，期限 10 年，每年年末付息；每张可转换 40 股，当前股价 22 元，预计每年增长 6%；发行人在第 8 年末按 1,050 元赎回。等风险普通债券市场利率 12%，所得税税率 25%，普通股资本成本 15%。输入：F 1000；P 1000；c 10；n 10；R 40；S0 22；g 6；k 8；C 1050；rd 12；T 25；ke 15。

| 年末 | 纯债券价值 | 转换价值 | 底线价值 |
| --- | --- | --- | --- |
| 0 | 887.00 | 880.00 | 887.00 |
| 1 | 893.44 | 932.80 | 932.80 |
| 2 | 900.65 | 988.77 | 988.77 |
| 3 | 908.72 | 1,048.09 | 1,048.09 |
| 4 | 917.77 | 1,110.98 | 1,110.98 |
| 5 | 927.90 | 1,177.64 | 1,177.64 |
| 6 | 939.25 | 1,248.30 | 1,248.30 |
| 7 | 951.96 | 1,323.19 | 1,323.19 |
| 8 | 966.20 | **1,402.59** | 1,402.59 |

| 项目 | 值 |
| --- | --- |
| 每年利息 | 100.00 |
| 第 8 年末投资者所得 | 1,402.59 |
| **税前筹资成本（%）** | **13.14** |
| 税前股权成本（%） | 20.00 |

论断：`conversion = convert`（1,402.59 高于 1,050.00）；`range = within`（13.14% 高于 12.00%、低于 20.00%）。内含报酬率二分 31 次。

### 对照用例

除注明外同样例。数字全部来自复算输出。

| # | 改动 | 结果 | 论断 |
| --- | --- | --- | --- |
| a | g 4 | CV_8 1,204.34；IRR 11.68% | `tooLow` / `convert` |
| b | g 2 | CV_8 1,031.06；所得 **1,050.00**；IRR 10.43% | `tooLow` / `redeem` |
| c | R 80 | CV_8 2,805.17；IRR **20.67%** | `tooHigh` / `convert` |
| d | g 0，c 22 | Ic 220.00；PB_8 1,169.01；CV_8 880.00；所得 1,050.00；IRR 22.28% | `tooHigh` / `redeem` |
| e | g 0，c 13 | Ic 130.00；PB_8 1,016.90；CV_8 880.00；IRR 13.39% | `within` / `redeem` |
| h | g 0，c 12，C 1000 | IRR **12.00%**，精确 NPV(12%) = 0 | `tooLow` / `redeem` |
| h′ | 同 h，P 999.99 | IRR 显示 **12.00%**，精确 NPV(12%) > 0 | `within` / `redeem` |
| h″ | 同 h，P 1000.01 | IRR 显示 12.00%，精确 NPV(12%) < 0 | `tooLow` / `redeem` |
| t | g 0，c 20，C 1000 | PB_8 1,135.20；IRR **20.00%**，精确 NPV(20%) = 0 | `tooHigh` / `redeem` |
| q | g 0，S0 26.25 | CV_8 **1,050.00** = C；所得 1,050.00；IRR 10.43% | `tooLow` / `redeem` |
| k10 | k 10 | 表 11 行；PB_10 1,000.00；CV_10 1,575.95；IRR 13.11% | `within` / `convert` |
| r1 | n 5 | 阻断 `call_after_term` | — |
| r2 | ke 9 | 阻断 `range_empty`（税前股权成本 12% = rd） | — |
| r3 | P 2500 | 阻断 `irr_not_positive`（现金流合计 2,202.59 < 2,500.00） | — |
| r3′ | P 2202.59 | 阻断 `irr_not_positive`（合计恰等于发行价格，IRR = 0） | — |
| r4 | P 0.01 | 阻断 `irr_out_of_range`（IRR 高于 1,000%） | — |
| r5 | n 5，ke 9 | 阻断 `call_after_term`（两条都违反，先报规则 1） | — |

- **6 个组合见证**：样例（`within` / `convert`）、e（`within` / `redeem`）、a（`tooLow` / `convert`）、b（`tooLow` / `redeem`）、c（`tooHigh` / `convert`）、d（`tooHigh` / `redeem`）。
- **改变论断**：由样例只改一个字段即可翻转 `range` 到另两个取值：g 改为 2（b，`tooLow`，同时 `conversion` 翻为 `redeem`）、R 改为 80（c，`tooHigh`）。
- **边界**：h、h′、h″（IRR 恰等于、略高于、略低于 rd，显示都是 12.00%）、t（IRR 恰等于 kp，判 `tooHigh`）、q（转换价值恰等于赎回价格，判 `redeem`）、k10（k = n，表最长）、r3′（IRR 恰为 0）、r5（规则顺序）各有固定用例。

### 宽度

- 合法最宽：转换价值 **21 字符**（`10,234,881,049,497.60`；用例 wC：S0 999,999.99、g 99.99、R 10000、k 10、n 10，其余 F 999,999.99、P 999,999.99、c 0、C 0.01、rd 0.01、T 0、ke 99.99，可计算）；纯债券价值 13 字符（`10,992,503.19`；用例 wB：F 999,999.99、c 99.99、rd 0.01、n 10、k 1，可计算）；每年利息 10 字符（`999,899.99`）；税前股权成本 9 字符（`999900.00`）；税前筹资成本 7 字符（`1000.00`）。复算随机段 4,000 组（种子 85）：宽于上述上界 0 行。
- 金额按语言分组千位（页面用 `decimalText`，`packages/web/src/management/page-text.ts:24`–`:29`；演示回答用 `demoAmount`，`packages/infra/src/demo-ai-variance.ts:29`）；百分数不分组，照 MA-34 对比率“不分组”的写法（`packages/core/src/contracts/lease-or-buy-claim-text.ts:101`–`:102`、`:116`–`:131`）。值列不带 `%`，单位写在行标签里。
- 最长字段标签 “Conversion ratio (shares per bond)”；逐年表 4 列，最长列头 “Straight-bond value”。规则 28 布局与窄屏量测按 wC 验证。**4 列 × 21 字符在 390 px 下可能放不下**：若按规则 28 布局仍有单元格换行或横向溢出，停下报 PO（备选是收窄金额或转换比率上限，须重跑复算），不自行改范围或截断。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/convertible-bond-claims.ts`） |
| --- | --- | --- |
| `conversion` | `convert` / `redeem` | 舍入后的 CV_k > C |
| `range` | `within` / `tooLow` / `tooHigh` | 精确 NPV(rd)、NPV(kp) 的符号，顺序 tooLow → tooHigh → within |

随机段计数（4,000 组，种子 85）：`within`/`convert` 81、`within`/`redeem` 32、`tooLow`/`convert` 16、`tooLow`/`redeem` 21、`tooHigh`/`convert` 179、`tooHigh`/`redeem` 64；整组规则 `call_after_term` 1,817、`range_empty` 889、`irr_not_positive` 192、`irr_out_of_range` 709；最多二分 31 次。

### 三端措辞

- **说**：本页实际填入的 12 个值；每年利息、第 k 年末底线价值、税前筹资成本与税前股权成本的方法句；`conversion` 与 `range` 的 Claim 原文；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：负债成分、权益成分、分录、摊余成本（FA-19 发行方核算）；稀释、每股收益（FA-23）；认股权证；股价“一定上涨”、“保证”；“应当”“建议”。复算脚本对 6 个组合 × 中英全文（教学开）检查清单词 0 处：`负债成分`、`权益成分`、`分录`、`摊余成本`、`稀释`、`每股收益`、`认股权证`、`一定上涨`、`保证`、`应当`、`建议`、`liability component`、`equity component`、`journal`、`amortised cost`、`dilut`、`earnings per share`、`warrant`、`guarantee`、`should`、`recommend`。

### Claim 渲染清单

句子在 `core/src/contracts/convertible-bond-claim-text.ts`（照 `core/src/contracts/short-term-financing-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama85.py` 的 `CONV`、`RANGE`），实现须逐字一致：

| 论断 = 取值 | 中文 | 英文 |
| --- | --- | --- |
| conversion = convert | 第 {k} 年末转换价值 {CVk} 高于赎回价格 {C}，投资者选择转换。 | At year {k} the conversion value {CVk} is above the call price {C}, so the investor converts. |
| conversion = redeem | 第 {k} 年末转换价值 {CVk} 不高于赎回价格 {C}，投资者接受赎回。 | At year {k} the conversion value {CVk} is not above the call price {C}, so the investor takes the call price. |
| range = within | 按本页口径，税前筹资成本 {irr}% 高于普通债券利率 {rd}%、低于税前股权成本 {kp}%，在可接受区间内。 | On this page's basis, the pre-tax cost {irr}% is above the straight-bond rate {rd}% and below the pre-tax cost of equity {kp}%: within the acceptable range. |
| range = tooLow | 按本页口径，税前筹资成本 {irr}% 不高于普通债券利率 {rd}%，投资者不会购买；需提高票面利率或转换比率。 | On this page's basis, the pre-tax cost {irr}% is not above the straight-bond rate {rd}%, so investors will not buy; raise the coupon or the conversion ratio. |
| range = tooHigh | 按本页口径，税前筹资成本 {irr}% 不低于税前股权成本 {kp}%，发行人不会发行；需降低票面利率或转换比率。 | On this page's basis, the pre-tax cost {irr}% is not below the pre-tax cost of equity {kp}%, so the issuer will not issue; lower the coupon or the conversion ratio. |

- **方法句**（页面在两张表下、论断句之前显示；回答中在事实句之后）：中文“每年利息 {Ic}，第 {k} 年末底线价值 {FVk}；投资者现金流的内含报酬率即税前筹资成本 {irr}%；税前股权成本 = {ke}% ÷（1 − {T}%）= {kp}%。”；英文“Coupon {Ic} a year; floor value {FVk} at year {k}; the investor's IRR, the pre-tax cost, is {irr}%; pre-tax cost of equity = {ke}% ÷ (1 − {T}%) = {kp}%.”
- 顺序：方法句 → `conversion` 句 → `range` 句。金额（{Ic}、{FVk}、{CVk}、{C}）分组千位，百分数规范到 2 位小数、不分组，{k} 为整数。
- h′ 的 `within` 句会读作“12.00% 高于普通债券利率 12.00%”：精确值确实更高，读者凭口径第 5 条理解；`within` 只在精确判定成立时出现。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 底线价值是纯债券价值与转换价值中的较大者。 | The floor value is the larger of the straight-bond value and the conversion value. |
| 2 | 税前筹资成本是使投资者各年现金流现值等于发行价格的折现率。 | The pre-tax cost is the rate that prices the investor's cash flows at the issue price. |
| 3 | 它高于普通债券利率投资者才会购买，低于税前股权成本发行人才会发行。 | Investors buy only above the straight-bond rate; the issuer issues only below the pre-tax cost of equity. |

### 结果 JSON 与 ✦ `convertibleBond`

- **新范围** `convertibleBond`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `portfolioRisk`（`:437`–`:441`，注释照写为 `// FAMA-85 (D1327): MA-39's twelve convertible bond inputs; the server swaps in its schema.`）之后；① 已合并时在 `definedBenefitPlan` 之后。本项合并后 `kind: z.literal(` 比合并时 base 多 1（只有本项时 **103**，①② 都合并后 **104**）。回答上限 1200 字符。
- **线上 `input`**：`core/src/contracts/convertible-bond-schema.ts`，恰好 12 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次。**整组规则命中 → 200 与 `invalid`（带规则码），模型调用 0 次**，照 MA-37（`ai-interpret-ma-s79-short-term-financing.test.ts:185`–`:190`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 8 键：`coupon`（Ic）、`straightValueAtCall`（PB_k）、`conversionValueAtCall`（CV_k）、`floorValueAtCall`（FV_k）、`investorReceives`（X），都为两位小数金额字符串；`preTaxCost`（IRR）、`preTaxEquityCost`（kp），为百分数 2 位小数字符串（不带 `%`）；`claims`（恰好 2 键 `conversion`、`range`）。逐年表其余各行不进上下文；12 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-convertible-bond.ts`，照 `demo-ai-portfolio-risk.ts`）：开头句与 MA-38 逐字相同（`packages/infra/src/demo-ai-portfolio-risk.ts:13`–`:16`）；正文 = 事实句 + 方法句 + `conversion` Claim + `range` Claim；教学开关开时追加 `"\n\n" + 原理段`。中文句间不加空格，英文句间一个空格（`:25`）。
  - 事实句：中文“面值 {F}，发行价格 {P}，票面利率 {c}%，期限 {n} 年；每张转换 {R} 股，股价 {S0}，年增长 {g}%；第 {k} 年末按 {C} 赎回；普通债券利率 {rd}%，税率 {T}%，股权成本 {ke}%。”；英文“Face {F}, price {P}, coupon {c}%, {n} years; converts into {R} shares at {S0}, growing {g}% a year; called at {C} at year {k}; straight-bond rate {rd}%, tax {T}%, cost of equity {ke}%.”（金额与 R 分组千位。）
  - 原理段：“管理会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Management accounting principles: ” + 3 句 + “ Nothing is posted.”（照 `demo-ai-portfolio-risk.ts:28`–`:31`）。
  - 样例（教学开 · 中文 **466** 字符；英文 + 原理 **1,035** 字符）；b（465 / 1,051）；c（464 / 1,042）。全文见复算输出末尾。
- **D990**：
  - 登记照 MA-38（同一批文件，按“登记顺序”追加）；新文件 `demo-answer-cases-convertible-bond.ts`（照 `demo-answer-cases-portfolio-risk.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–e、h、h′、h″、t、q、k10、wC、wB；断言覆盖 6 个组合。
  - **结构上界**：6 个组合 × 中英 × 教学开关，每个占位取最宽：输入金额 `999,999.99`（10 字符）、R `10,000`、n 与 k `10`、百分比 `99.99`、Ic `999,899.99`、PB_k、CV_k、FV_k 都取 21 字符、IRR `1000.00`、kp `999900.00`：中文 428 / 中文 + 原理 530 / 英文 791 / **英文 + 原理 1,121**；中文两格最宽组合为 `within` / `redeem`，英文两格为 `tooHigh` / `redeem`；上限 1200，**余量 79**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量 79：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**：与 FAMA-83 同一批文件，按“登记顺序”追加在 `portfolioRisk` 之后：`core/src/contracts/ai-interpret-request.ts`（导入 `:80`、说明 `:227`、范围 `:383` 之后）、`core/src/application/ai-interpret-scopes/registry.ts`（`:131`、`:351`）、`request-scope.ts`（`:148`）、`calculator-instructions.ts`（`:63`、`:137`）、`contexts.ts`（`:113`）、`ai-interpret-scopes/index.ts`（`:113`、`:254`）、`core/src/application/index.ts`（`:161`）、`infra/src/demo-ai-interpret.ts`（`:92`、`:230`）、`infra/test/support/demo-answer-cases.ts`（`:70`、`:154`）、`demo-answer-search-scopes.ts`（`:158`–`:160`、`:364`、`:637`–`:638`、`:695`）、`web/src/ai-interpret/interpret-labels-calculators.ts`（`:68`、`:146`、`:223`）。contracts 子路径三处同 FAMA-83（`packages/core/package.json:213`–`:215`、`packages/core/test/package-exports.test.ts:216`–`:218`、`scripts/check-boundaries-data.mjs:257`–`:259` 与 `:456`–`:458`），新子路径为 `convertible-bond`、`convertible-bond-claims`、`convertible-bond-schema`。`docs/user/ai.md` 在 MA-38 行（`:116`）之后加一行（写明 12 个 `input` 键、4 条整组规则返回 200 与 `invalid`）。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/convertible-bond/ConvertibleBond.tsx`（文件拆分照 `web/src/short-term-financing/`）。结果区标题用 `cvb.results`“计算结果” / “Results”，`id="cvb-results"`（D1313 ②：`cvb` 为单个词，`packages/web/test/results-heading.test.ts:28`–`:29`、`:53`–`:58` 的守护测试会检查其键与文字；照 `packages/web/src/portfolio-risk/PortfolioRisk.tsx:90`–`:92`）。结果区：
  1. 逐年表“各年末价值” / “Values at each year end”，4 列：年末 / Year end；纯债券价值 / Straight-bond value；转换价值 / Conversion value；底线价值 / Floor value；k + 1 行。
  2. 两列表“筹资成本” / “Financing cost”（项目 / 值），4 行：每年利息 / Annual coupon（Ic）；第 k 年末投资者所得 / Investor receives at the call year（X）；税前筹资成本（%） / Pre-tax cost of financing (%)（IRR）；税前股权成本（%） / Pre-tax cost of equity (%)（kp）。
  3. 表下方法句，再是 `conversion` 与 `range` 论断句，再是固定说明（口径 7 条）。
  - 整组规则命中时不显示两张表，只显示 `cvb.rule.<code>` 的说明；字段有问题时照 MA-37 只报字段。
- **整组规则文案**（新键，句式照 `stf.rule.credit_not_after_discount`，`packages/web/src/short-term-financing/short-term-financing-labels.ts:40`，`-labels-en.ts:35`–`:36`）：
  - `cvb.rule.call_after_term`：“赎回年份晚于期限，先修改输入” / “The call year is after the term; change the inputs”
  - `cvb.rule.range_empty`：“税前股权成本不高于普通债券利率，没有可接受区间，先修改输入” / “The pre-tax cost of equity is not above the straight-bond rate, so there is no acceptable range; change the inputs”
  - `cvb.rule.irr_not_positive`：“投资者现金流合计不超过发行价格，税前筹资成本不为正，先修改输入” / “The investor's cash flows total no more than the issue price, so the pre-tax cost is not positive; change the inputs”
  - `cvb.rule.irr_out_of_range`：“税前筹资成本高于 1,000%，超出本页范围，先修改输入” / “The pre-tax cost is above 1,000%, outside this page; change the inputs”
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读可转换债券筹资” / “Interpret the convertible bond financing”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序照 MA-37（`packages/web/src/short-term-financing/ShortTermFinancing.tsx:63`–`:72`）：

  ```text
  cvb.pending（解读中） → 有结果则无原因 → 整组规则命中则 cvb.outOfScope → firstFieldReason(state, t, "cvb")（cvb.fixField / cvb.missingField）
  ```

  `cvb.pending`、`cvb.outOfScope`、`cvb.fixField`、`cvb.missingField`、`cvb.stale`、`cvb.issue.required`、`cvb.issue.invalid`、`cvb.issue.whole`、`cvb.issue.range` 的中英文逐字照 MA-37 的 `stf.*` 同名键（`short-term-financing-labels.ts:31`–`:39`，`-labels-en.ts:26`–`:34`）。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/convertible-bond-loading.test.tsx`（照 `portfolio-risk-loading.test.tsx`）。
- **让回答过时的入口**：12 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=MA-39`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 12 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：c 由 `10` 改为 `10.00` 或 `010` → 不过时；n 由 `10` 改为 `010` → 不过时；g 由 `6` 改为 `6%` → 过时（`invalid`）；k 由 `8` 改为 `8.0` → 过时（整数字段 `invalid`）。
  - **合法修改**：g 改为 2（b）→ `conversion` 变为 `redeem`、`range` 变为 `tooLow`；R 改为 80（c）→ `range` 变为 `tooHigh`；n 改为 5（r1）→ 整组规则，✦ 原因 `cvb.outOfScope`。
  - **第 i 行**：有回答且面板打开时清空 R：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“转换比率（股/张）”。
- **Tab 顺序**：F、P、c、n、R、S0、g、k、C、rd、T、ke、“载入教学样例 MA-39”、✦，由组件测试断言。
- **输入方式**：n、R、k 为 `inputMode="numeric"`，其余 9 个为 `inputMode="decimal"`，写法照 `packages/web/src/short-term-financing/short-term-financing-inputs.tsx:44`，由组件测试逐字段断言。
- **规则 28 布局**：照 MA-37；逐年表按 wC、筹资成本表按 wB 验证（见“宽度”的停下条件）。
- **红绿主题**：结果没有负数；两个论断的取值不用颜色区分，只用文字；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **导航**：`packages/web/src/app/navigation.ts` “预算与规划”子组（`:143`）在 `"/management/financial-leverage"`（`:154`）之后、`"/management/dividend-policy"`（`:155`）之前加 `{ to: "/management/convertible-bond" }`：与财务杠杆（资本结构）相邻，同属长期筹资（[S81](S81.md) 表 ② 已写“财务杠杆之后”）。同章的租赁或购买在同一子组较后（`:162`）；若评审更想把两页放在一起，改为 `:162` 之后，由 PO 在本书 PR 中定，不在开发中改。侧栏名 `shell.convertibleBond`（路由末段的默认键，`navigation.ts:5`）：“可转换债券筹资” / “Convertible bond financing”（`packages/web/src/ui/labels.ts` 中文 `:114`、英文 `:276` 的 `shell.financialLeverage` 之后）。S81 ① 的导航在 FA 侧，与本项不在同一子组。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/management/financial-leverage"`（`:154`）之后、`"/management/dividend-policy"`（`:155`–`:156`）之前加 `"/management/convertible-bond"`，路径（“债券凭证经箭头变为上涨股价线”：左侧方形凭证带两行字，中间向右箭头，右侧上涨折线）：

  ```text
  M3 6h8v12H3zM5.5 10h3M5.5 14h3M12 12h3M13.5 10.5 15 12l-1.5 1.5M16.5 18l2-5 1.5 2 1.5-6
  ```

  87 字符。已核对 `icons.tsx` 现有图标（`034e646`）：FA-19 可转换公司债券是“债券加转换箭”（`:86`–`:87`，圆角凭证加回折箭头），**主题相近**，本图用直角凭证、直箭头与上涨折线区分；债券价值评估（`:161`–`:162`，凭证加放大镜）、可持续增长率（`:159`，稳步上升的折线）、股票价值评估（`:163`–`:164`，行情线加放大镜）形状不同。`design/tasks/UI-23-evidence/nav-icons.json` 在 financial-leverage 项（`:352`–`:355`）之后、dividend-policy 项（`:356`）之前同步加该键（`meaning`：“债券凭证经箭头变为上涨股价线 = 可转换债券在股价上涨后转为股票”）；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:164`）之后追加一行并注明“FAMA-85 追加”，计数行（`:166`）同步改写（与 ① 都合并时按实际行号与计数）。**若实现者或 QA 认为它与 FA-19 的图标不易区分，停下报 PO 换图，不自行改。**

### D1253 自查（两项都适用）

- **往返**：照 FAMA-81“D1253 自查”的冷路径与已加载路径；清空的字段改为 R。
- **窄屏**：390 px，中、英各一次，用 wC（转换价值 21 字符）、k10（逐年表 11 行）与 n3（c = `10%`）。量测项照 FAMA-81：项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Conversion ratio (shares per bond)”，最长列头 “Straight-bond value”）、最宽值单元格 1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“票面利率（%）”。”在 ✦ `title` 与页面说明中一致；r1 量整组规则说明与 ✦ 原因“不在本页范围，先修改输入”一致；方法句与 `range` 句（wC 英文最长）不横向溢出。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-ma39-gui.slow.test.ts`（照 `textbook-sample-ma38-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 MA 节“长期筹资”组的 MA-39 行（MA-34 之后）“打开”；落在 `#/management/convertible-bond`，12 个字段已填好，地址里已没有 `sample`。
  2. 逐年表 9 行与样例逐值相符（第 8 年 966.20 / 1,402.59 / 1,402.59）；筹资成本表 100.00、1,402.59、13.14、20.00；方法句、`convert` 与 `within` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **1,402.59、13.14、20.00**，含方法句与两句 Claim 原文；Esc 关闭，焦点回 ✦。
  4. **改变论断**：g 改为 `2`（b）：第 8 年末转换价值 1,031.06、投资者所得 1,050.00、税前筹资成本 10.43%，论断变为 `redeem` 与 `tooLow` 的本语言句子；再开 ✦，回答引用 **10.43**。g 改回 `6` 后 R 改为 `80`（c）：税前筹资成本 20.67%，`range` 变为 `tooHigh`；再开 ✦，回答引用 **20.67**。
  5. **整组规则阻断**：再载入样例后 n 改为 `5`（r1）：两张表消失，显示“赎回年份晚于期限，先修改输入”；✦ 仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。
  6. **点名字段**：n 改回 `10` 后清空 R：原因变为“还缺“转换比率（股/张）”……”；R 补回后 c 改为 `10%`（n3）：原因变为“先修正“票面利率（%）”。”。
  7. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts`）与 `expectNoOverflow`。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-ma-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-ma39.ts`（照 `textbook-walkthrough-ma38.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkMa38` 导出（`:71`）之后导出 `walkMa39`；按 D1134 新建用例 `walkthrough-ma-10`，标题 “MA-39”，放在 `walkthrough-ma-9`（`:240`–`:242`）之后；文件头 FAMA-83 说明（`:22`）之后加一行 FAMA-85 说明。步骤（只用键盘）：打开 MA-39 → 核对第 8 年一行与筹资成本表 → ✦ 回答 → g 2（b）→ 再载入样例并改 R 80（c）→ 再载入样例并改 k 10（k10，11 行）→ 再载入样例并改 n 5（r1）→ 再载入样例并清空 R。390 px 矩阵：wC 中文 / 绿、k10 英文 / 红、n3 中英各一次。金额与百分数比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-ma-s81-convertible-bond.test.ts`，照 `ai-interpret-ma-s79-short-term-financing.test.ts`，它有整组规则的 200 + `invalid` 用例）：样例、a–e、h、h′、h″、t、q、k10 得到完整回答且只含对应取值的说法；r1–r5 → 200 与 `invalid`、规则码与“计算”节一致，模型调用 0 次；n1–n7 → 400，模型调用 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/ma39-convertible-bond.test.ts`，照 `ma38-portfolio-risk.test.ts`：样例（含逐年表 9 行）、a–e、h′、q、k10 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `034e646` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的两条命令 | 没有已有实现；只有 FA-23 的 `ConvertibleBondInput` | 7 / 0；head 上第一条仍只有这 7 行加本项文件，`ConvertibleBondInput` 仍只在 FA-23 文件中 |
| P1′ | 见“现状缺口”P1′ 的命令 | 没有已有转换价值、底线价值文案 | 0 |
| P3 | `git grep -n -I -e "toHaveLength(78)" -e "样例共 78" -e "78 行" -e "目录 78" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | 4（`docs/user/teaching-samples.md:106`、`:121`，`docs/user/ui-guide.md:239`，`demo-textbook.test.ts:195`）；PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "financial-leverage" -e "lease-or-buy" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "MA-38" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 MA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -i -e "转换价值" -e "底线价值" -e "纯债券" -e "conversion value" -e "floor value" <rev> -- packages docs/user` | 本项加入后逐条分类，确认只出现在本页相关文件与用户文档 | 0；PR 在 head 上重跑并分类 |

- **计数**（在实际 base 上重跑；只有本项时 +1，①② 都合并后以实际值为准）：

  | 计数 | `034e646` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 78（MA 38） | 79（MA 39） | **80** | `demo-textbook.test.ts:195` |
  | MA 分组数 | 21 | **21**（加入已有组） | 21 | `demo-textbook.test.ts:275` `["MA", 38, 21]` → `["MA", 39, 21]` |
  | ✦ 范围 | 102 | 103 | **104** | P2 命令 |
  | 导航 | 98 | 99 | **100** | P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"MA-39"` 加在 `"MA-38"`（`:247`）之后、`"FA-37"`（`:248`）之前；① 的 `"FA-41"` 排在 MA-38 与 MA-39 之间。契约顺序串（`demo-textbook.test.ts:75`）末尾为 “… FA-40 MA-38 FA-41 MA-39 FA-37”（① 未合并时为 “… FA-40 MA-38 MA-39 FA-37”）。
  - `references` 写 `{ book: "cpa-caiwu-chengben", chapters: ["长期筹资"] }`（与 MA-34 相同，`packages/core/src/textbook/ma34-lease-or-buy.ts:119`–`:120`）。`textbookSampleSections`（`packages/core/src/contracts/demo-textbook.ts:240`–`:259`）按章名归组（`:248`–`:249`），所以 MA-39 **加入已有组“长期筹资”**，排在 MA-34 之后：分组表 `demo-textbook.test.ts:261` 改为 `["MA", "长期筹资", ["MA-34", "MA-39"]]`；分节计数 `:275` 改为 `["MA", 39, 21]`。组名与位置**以 `textbookSampleGroups`（`demo-textbook.ts:262`）实际输出为准，不符时停下报 PO**。
  - 路由表在 MA-38 行（`demo-textbook.test.ts:179`）之后加 `["MA-39", "/management/convertible-bond"]`；来源表在 MA-38 行（`:501`）之后加 `["MA-39", "/management/convertible-bond", "/management/convertible", "FAMA-85"]`（第三列照相邻行写法，以实际 base 为准）；① 的 FA-41 行按目录顺序排在两者之间。
  - 路由联合 `catalogue.ts` 在 `"/management/lease-or-buy"`（注释 `:139`、`:140`）之后、MA-35 的注释（`:141`）之前，注释 `// FAMA-85 (D1327): MA-39 joins the long-term financing group; after MA-34.`；`contracts/demo-textbook.ts` 在 lease-or-buy（`:150`–`:151`）之后、option-valuation（`:152`–`:153`）之前（注释 `// FAMA-85 (D1327): MA-39's page, in MA-34's long-term financing group; after MA-34's page.`）；`catalogue-ma.ts`：figures 导入在 ma38（`:33`）之后，场景导入在 ma38（`:82`）之后，条目在 MA-38 条目（`:269`–`:274`）之后、数组结尾（`:275`）之前；`textbook/index.ts`：在 MA-38 块（`:545`–`:557`）之后。
  - `routes.ts`（`:85` financial-leverage 之后、`:86` dividend-policy 之前）、`lazy-pages.ts`（`:161` 之后）、`packages/web/test/App.test.tsx`（导航序列 `:548` financialLeverage 之后、`:549` dividendPolicy 之前）、`packages/web/test/app-route-table-baseline.ts`（路由块在 financial-leverage 块 `:380`–`:387` 之后、`:388` 注释之前，注释 `// FAMA-85 (D1327): appended after financial-leverage.`；导航行在 financial-leverage 行 `:916`–`:922` 之后）；以实际 base 为准。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateConvertibleBond(" -e "convertibleBondClaims(" -e "internalRateOfReturn(" <head> -- packages/web/src packages/core/src/contracts/convertible-bond*` 及输出。预期：页面的结果所有者只调用一次计算函数；`convertibleBondClaims(` 在 `packages/web/src` 中为 0 处；`internalRateOfReturn(` 在本页契约中恰 1 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“管理会计” → “预算与规划”子组 → “可转换债券筹资”页（财务杠杆与无差别点之后、股利政策之前），结果区标题“计算结果”旁一个 ✦“解读可转换债券筹资”。12 个字段都有效且不触发整组规则时可按；按下后面板先念页面上实际填的 12 个值，再给方法句（样例“每年利息 100.00，第 8 年末底线价值 1,402.59；投资者现金流的内含报酬率即税前筹资成本 13.14%；税前股权成本 = 15.00% ÷（1 − 25.00%）= 20.00%。”）与两个论断（“第 8 年末转换价值 1,402.59 高于赎回价格 1,050.00，投资者选择转换。按本页口径，税前筹资成本 13.14% 高于普通债券利率 12.00%、低于税前股权成本 20.00%，在可接受区间内。”）；教学开关开时追加 3 句原理。公司页样例目录的 MA-39 行可直达本页（`?sample=MA-39`）。
2. **阻断时可聚焦、可读原因**：整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示是哪条规则；字段为空或有误时点名**第一个出问题的字段**（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5、6 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `convertible-bond-claim-text.ts` 的同一组句子（规则 31），判定只在 `convertible-bond-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与 4 条整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、字段组标题、12 个字段标签、两张表的列头与行标签、方法句、论断句、整组规则说明、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 wC、k10 英文上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、逐年表首行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 b、c 与 r1 各一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/convertible-bond` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,121 ≤ 1200（余量 79）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 12 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **方法句可读**：税前股权成本写成“{ke}% ÷（1 − {T}%）”并填入实际数字，让读者看到上限由税后换成税前；逐年表让读者看到底线价值何时由纯债券价值换成转换价值（样例第 0 年与第 1 年）；样例 E2E 步骤 2 断言原文。
7. **文案出处**（回顾行动项）：PR 正文列出本页每个中英标签所在的 `labels.ts` / `-labels-en.ts` 的 `path:line`（`cvb.*` 与 `shell.convertibleBond`），评审逐条对照本书“输入”“入口、状态与键盘”两节；写死的计数（样例数、目录行数）按 P3 逐条回应，不留旧值。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-ma39.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 内含报酬率只调用 `internalRateOfReturn`，净现值符号只调用 `discounted` 与 `npvNumerator`；舍入与格式化复用 `roundedUnits` 与 `fixed`，百分之一解析导入 `hundredths`；整数字段判定照 `shortTermFinancingFieldWhole` 写法；✦ 原因与深链只用 `management/calculator-page.ts` | PR 附 `git grep -c -e "export function internalRateOfReturn(" -e "export function npvNumerator(" -e "export function hundredths(" -e "export function roundedUnits(" -e "export function firstFieldReason(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" -e "while (high - low" <head> -- packages/web/src/convertible-bond packages/core/src/contracts/convertible-bond*` 为 0 行 |
| 命名 | 函数与常量前缀 `convertibleBond`（如 `calculateConvertibleBond`、`convertibleBondClaims`），文件与目录 `convertible-bond*`，✦ 范围 `convertibleBond`；**类型前缀 `ConvertibleBondFinancing`**（如 `ConvertibleBondFinancingInput`、`ConvertibleBondFinancingResult`），**不得新建 `ConvertibleBondInput`**（FA-23 已占用，`earnings-per-share.ts:31`，应用层 `export *` 会重名，`application/index.ts:125`）；页面文案键前缀 `cvb.`，导航键 `shell.convertibleBond`；字段键用上表英文业务名，不用 `F`、`c`、`R`、`k` 缩写 | 组件测试断言 `cvb.*` 中英键集合相同；PR 附 P1 第一条命令在 head 上的输出 |
| 常量 | 常量只定义一次，calc 与 claims 共用时从一处导出（如 100.00% 的万分之一数、期限与赎回年份上限 10） | 评审在 `core/src/contracts/convertible-bond*.ts` 中检索同名 `const`，不得在两个文件中都有定义 |
| 精确比较 | 论断只用 bigint 与精确净现值符号；转换判定比较舍入到分的整数；不比较显示文本、不用浮点 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Math\.pow|Number\(" <head> -- packages/core/src/contracts/convertible-bond*` 为 0 行；h、h′、h″、t、q 用例断言 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/convertible-bond/`；契约 `core/src/contracts/convertible-bond*.ts`（照 short-term-financing：主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/convertible-bond.ts` 与 `ai-interpret-scopes/convertible-bond.ts`；演示 `infra/src/demo-ai-convertible-bond.ts`；标签 `web/src/ai-interpret/interpret-labels-convertible-bond.ts`；样例 `core/src/textbook/ma39-convertible-bond.ts`、`ma39-convertible-bond-contrasts.ts`、`convertible-bond-types.ts`、`figures-ma39.ts`；D990 用例文件 `infra/test/support/demo-answer-cases-convertible-bond.ts`、E2E `textbook-sample-ma39-gui.slow.test.ts`、走查支持文件 `textbook-walkthrough-ma39.ts`、HTTP `ai-interpret-ma-s81-convertible-bond.test.ts`、场景 `ma39-convertible-bond.test.ts` 与页面测试 `packages/web/test/convertible-bond*.test.tsx`。
- **教材共享面、共用文件**（都只追加，与 FAMA-83 同一批）：见“目录位置与分组”“登记”与“导航”“菜单图标”各条；contracts 子路径三处、`demo-answer-*` 两个支持文件、`textbook-walkthrough-samples.ts` 与 MA 走查慢测、`scripts/test-shard-weights.json` 末尾（`:1256` 之后；D821：新键追加在末尾，不改已有键）。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-83 行（`:106`）之后加“FAMA-85 / MA-39 起样例共 N 个”，在 `:121` 之后加“MA-39 起公司页有 N 行样例目录”一行（MA-39 行在“长期筹资”组 MA-34 之后；N 为合并时实际值），表格在 MA-38 行（`:205`）之后加 MA-39 行；`docs/user/ui-guide.md` 在 FAMA-83 行（`:239`）之后加一行；`docs/user/management-accounting.md` 在 `## 租赁或购买决策`（`:316`）节之后、`## 期权价值评估`（`:327`）之前加 `## 可转换债券筹资 \`#/management/convertible-bond\``，写入口、输入、4 条整组规则、教学样例与对照（a、b、c、d、e、q），并写一句与 FA-19（发行方核算）、FA-23（稀释每股收益）、MA-27（每股收益无差别点）的区别。**逐行检查句末不被截断**（S76+S77 回顾行动项）。
- **与 S81 ①（FAMA-84，FA-41）并行**：允许（[S81](S81.md) “① ∥ ②”）。两项导航不在同一子组，图标插入点不同，走查文件不同（① 改 FA 走查，本项改 MA 走查），`catalogue-fa.ts` 只 ① 改、`catalogue-ma.ts` 只本项改，都不加迁移。共用文件只有追加冲突：`ai-interpret.ts` 等登记处、目录 ID 顺序表与契约顺序串、`textbook/index.ts`、`contracts/demo-textbook.ts`、`demo-textbook.test.ts` 的计数、路由表与来源表、`routes.ts`、`lazy-pages.ts`、`App.test.tsx`、`app-route-table-baseline.ts`、`labels.ts`、`nav-icons.json` 与 UI-23 计数行、用户文档计数行、`scripts/test-shard-weights.json` 末尾。**后合并者 rebase**：保持“登记顺序”与目录顺序 “… FA-40 MA-38 FA-41 MA-39 FA-37”，并把样例、范围、导航与用户文档中的 N 改为实际值（①② 都合并后 80 / 104 / 100）。
- **与 S81 ③（首屏原始增量工具项）**：文件不相交；③ 先合并（TL 裁定）。本项若先就绪，等 ③ 合并后 rebase 并在预算串加 `--first-screen-raw +600`；③ 受阻时按 D1324“③ 合并前”的口径人工核对，由 TL 决定能否合并。
- **与 S81 ⑤（`thisMonth`、`closed` 只定义一次）**：冲突（约 70 个页面文件，含本项新页面）；⑤ 在 ①② 都合并后开工，本项不等 ⑤。
- **不改**：FA-19、FA-23、MA-6、MA-27、MA-30、MA-34 页面与契约（MA-6 的 `capital-budgeting-irr.ts`、`capital-budgeting-exact.ts` 只调用，不改签名；不够用时停下报 PO）；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例（含逐年表 9 行）与 a–e、h、h′、h″、t、q、k10、wC、wB 的结果与论断逐值相符；内含报酬率调用 MA-6 函数，二分至多 31 次；随机性质测试（固定种子）断言底线价值 = 两者较大者、现金流变号恰一次、宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n7 照上表；先 trim 再查长度；`-0` 与 `10%` 为 `invalid`；整数字段 `8.5`、`8.0` 为 `invalid`；上下界合法、越界 `out_of_range`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：4 条规则顺序 call_after_term → range_empty → irr_not_positive → irr_out_of_range（r1–r5、r3′）；唯一判定在 `convertible-bond-claims.ts`，`range` 用精确净现值符号，顺序 tooLow → tooHigh → within；6 个组合各有固定见证；h、h′、h″、t、q 判定正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单、方法句与事实句中英逐行对应，与复算脚本逐字一致 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 103 项（①② 都合并后 104）；严格 12 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 8 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 6 个组合；结构上界精确断言（中 428 / 中 + 原理 530 / 英 791 / 英 + 原理 1,121）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；3 个 `numeric`、9 个 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → 整组规则 → 点名第一个字段，无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 1,402.59、13.14、20.00，含方法句与两句 Claim 原文；步骤 4 改变输入后论断与回答随之变化（引用 10.43、20.67）；步骤 5 整组规则阻断、步骤 6 点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、MA-39 在 MA 节“长期筹资”组 MA-34 之后、分节计数 `["MA", 39, 21]`、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P3–P6 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“预算与规划”子组在财务杠杆与无差别点之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-ma-10` 步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s（D1134） | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；③ 合并前 PR 正文另列首屏 raw 两列与 raw Δ ≤ +600 | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、e、h′、q、k10、wC、r1–r4、n3、n4，确认“纯债券价值”“转换价值”“底线价值”“税前筹资成本”“税前股权成本”说法正确，6 种论断组合与教材结论一致；h′ 中“显示相同仍判在区间内”读者能从口径第 5 条理解；与 FA-19 发行方核算、FA-23 稀释每股收益、MA-27 无差别点不混淆；侧栏新图标在浅色与深色下可辨，且与 FA-19 图标可区分 | QA 回执 |
| 16 | **界面可读性 7 条** | 慢测、组件测试、PR 截图与正文 |
| 17 | **代码可读性**：FAMA-71 表 + 本书四条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；逐年表至多 11 行，每行一次精确折现；内含报酬率至多 31 次对半加 2 次半分点判定，每次一个 10 项以内的 bigint 净现值（公分母约 10^100 量级）；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（D1324，TL 2026-12-22 批准：每个页面项首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变）。其余各项以 MA-38 实测为基础（run 51212956663：首屏原始 425,344 → 425,724（+380）、gzip 133,251 → 133,401（+150）；route `src/portfolio-risk/PortfolioRisk.tsx` +44,470、chunk +6,208、CSS +446、Companies +13、interpret-panel +198），约 ×1.05 向上取整：

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | D1324。导航一项 + 路由登记 + 标签键 + 图标路径（87 字符，MA-38 为 56 字符） |
  | 首屏原始 | ≤ +600 B | D1324。③ 合并前在 PR 正文由 `\| first-screen \|` 行的 raw 两列人工算出；③ 合并后由 `--first-screen-raw +600` 自动判定 |
  | 新路由 `ConvertibleBond.tsx`（route） | ≤ +56,000 B | MA-38 +44,470 × 1.05 ≈ 46,700，PO 为 12 个字段、逐年表与可能引入的 MA-6 内含报酬率模块预留到约 1.26 倍 |
  | 新路由 chunk | ≤ +10,240 B | MA-38 +6,208 × 1.05 ≈ 6,600，PO 预留到 10 KiB（同上） |
  | 页面 CSS chunk | ≤ +700 B | MA-38 +446 × 1.05 ≈ 500，PO 为逐年表样式预留 |
  | 公司页 `Companies.tsx` | ≤ +16 B | 目录一行；MA-38 +13 |
  | 面板 `interpret-panel.tsx`（route、chunk 各一） | ≤ +230 B | 标签登记一行；MA-38 +198；读键 run 51226837890 实测 +216，D1328 放宽 |
  | 共享 chunk `_capital-budgeting-irr.js`（新） | ≤ +770 B | MA-6 内含报酬率模块被第二个路由引用后 Vite 拆出；实测 +727，D1328 |
  | MA-6 `CapitalBudgeting.tsx` route | ≤ +250 B | 同上；实测 +234，D1328 |
  | MA-6 `CapitalBudgeting.tsx` chunk | `+0`（只许缩小） | 模块移入共享 chunk；实测 −493，D1328 |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的 route 与 chunk 一律 ±0（`scripts/measure/README.md:87`） |

- **预算串**（③ 合并前）：

  ```text
  --first-screen +200 --route src/convertible-bond/ConvertibleBond.tsx=+56000 --chunk src/convertible-bond/ConvertibleBond.tsx=+10240 --chunk assets/ConvertibleBond.css=+700 --route src/companies/Companies.tsx=+16 --chunk src/companies/Companies.tsx=+16 --route src/ai-interpret/interpret-panel.tsx=+230 --chunk src/ai-interpret/interpret-panel.tsx=+230 --chunk _capital-budgeting-irr.js=+770 --route src/management/CapitalBudgeting.tsx=+250 --chunk src/management/CapitalBudgeting.tsx=+0
  ```

  共享 chunk 的键以读键 run 报告为准；若报告里的键与 `_capital-budgeting-irr.js` 写法不同，照报告写，额度不变。③ 合并后，预算串在 `--first-screen +200` 之后紧接着加 `--first-screen-raw +600`。先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。①② 并行时各自对自己的 base 取证，后合并者 rebase 后重跑。
- **风险（已知，未验证）**：本页比 MA-38 多 6 个字段、一张逐年表与 4 条规则文案，并引入 MA-6 的 `capital-budgeting-irr.ts`、`capital-budgeting-exact.ts`（`exact-decimal.ts:1`–`:2` 说明舍入模块单独成文件，是为了不把 MA-6 其余代码拉进别的路由；这两个模块是否已在共享 chunk 中，本书未测）。route 与 chunk 若只按 ×1.05 **很可能不够**，PO 已在上表预留；共享 chunk 图若因此变化，未列出的 chunk 也会非零。**实测超过任一项即停下报 PO**，由 PO 按实测改预算（同 D1324 的做法），不压缩路径、不删图标、不复制 MA-6 代码来绕开。
- **基线命令**（本地，开工与提交前；Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`，Demo 窗口内改由 CI 取证）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python `fractions.Fraction`（金额为分、百分比为万分之一的整数）独立复算，只用标准库；内含报酬率照 MA-6 的二分算法独立重写（10^-10 单位、[−99%, 1,000%]、宽度 10^-8、半分点精确判定）：

- 脚本与输出：[`FAMA-85-evidence/recompute-fama85.py`](FAMA-85-evidence/recompute-fama85.py) 与 `recompute-fama85.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-85-evidence/` 下运行 `python recompute-fama85.py > recompute-fama85.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(85)`；末行 `ALL MATCH`。
- 输出覆盖：样例逐年表 9 行与对照用例 a–e、h、h′、h″、t、q、k10 的结果与论断；h、h′、h″、t 的精确净现值符号；整组规则 r1–r5、r3′；转换价值、纯债券价值、税前股权成本与税前筹资成本的最宽值；随机段 4,000 组的 6 个组合与 4 条规则计数、宽度与最多二分次数；D990 结构上界、`NEVER` 清单检查与样例、b、c 的回答长度及全文；图标路径与长度（87 字符）。
- 随机段只证明可达取值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 发行方的负债成分与权益成分拆分、实际利率摊销与转股分录（FA-19）；稀释每股收益（FA-23）；每股收益无差别点（MA-27）；
- 提前转换、投资者回售、有条件赎回与转换价格调整；发行费用；股价的随机波动；附认股权证债券；
- 每年多次付息；期限或赎回年份超过 10 年；
- MA-6、MA-27、MA-30、MA-34 页面与契约（都不改）；
- 读账取数；生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1327 | FAMA-85 MA-39 可转换债券筹资：底线价值、转换或赎回与税前筹资成本的可接受区间（S81 ②）（TL 分配编号；题目与设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：站在投资者现金流上求可转换债券逐年的纯债券价值、转换价值与底线价值，赎回年份投资者转换或接受赎回，税前筹资成本（内含报酬率）与可接受区间（普通债券利率 < 税前筹资成本 < 税前股权成本）；原拟的每股收益无差别点因 MA-27 已覆盖而不选；路由 `/management/convertible-bond`，文案键前缀 `cvb.`，导航在“预算与规划”子组财务杠杆与无差别点之后，侧栏名“可转换债券筹资”，图标“债券凭证经箭头变为上涨股价线”（87 字符，D1292 ③）；样例 MA-39（F 1,000、平价、c 10%、n 10、R 40、S0 22、g 6%、k 8、C 1,050、rd 12%、T 25%、ke 15%；CV_8 1,402.59、IRR 13.14%、kp 20.00%，`convert` / `within`），加入 MA 节已有组“长期筹资”，MA 组数仍为 21；只有本项合并时样例 79、范围 103、导航 99，与 S81 ① 都合并后 80 / 104 / 100；不加迁移；<br>② **字段**：12 个，均必填，都不带符号；金额 4 个 0.01–999,999.99；百分比 5 个（c、g、T 0.00–99.99，rd、ke 0.01–99.99）；整数 3 个（n、k 1–10，R 1–10,000）；<br>③ **计算**：金额以分、百分比以万分之一的 bigint 精确计算，每个显示值只舍入一次（半分远离零）；转换判定与现金流用舍入到分的 CV_k，相等视为赎回；内含报酬率调用 MA-6 的 `internalRateOfReturn`（[−99%, 1,000%] 二分，宽度 10^-8，至多 31 次对半，半分点精确判定）；<br>④ **整组规则**：call_after_term → range_empty → irr_not_positive → irr_out_of_range，命中即 200 与 `invalid`，模型调用 0 次；✦ 原因 `cvb.outOfScope`；<br>⑤ **论断**：`conversion`（`convert` / `redeem`）与 `range`（`within` / `tooLow` / `tooHigh`，按精确净现值符号、顺序固定判定，显示值相等不代表相等），6 个组合各有见证；<br>⑥ **登记顺序** `portfolioRisk` → `definedBenefitPlan`（S81 ①）→ `convertibleBond`；目录顺序 “… FA-40 MA-38 FA-41 MA-39 FA-37”；类型前缀 `ConvertibleBondFinancing`，不得新建 `ConvertibleBondInput`；后合并者 rebase 并改写计数；<br>⑦ **✦ 阻断顺序** pending → 有结果无原因 → 整组规则 → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；结果区标题用 `cvb.results`，`id="cvb-results"`（D1313 ②）；<br>⑧ **D990**：结构上界 中 428 / 中 + 原理 530 / 英 791 / 英 + 原理 1,121，余量 79；开头句同 MA-38；<br>⑨ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +56,000 B、chunk ≤ +10,240 B、`assets/ConvertibleBond.css` ≤ +700 B、Companies ≤ +16 B、interpret-panel ≤ +210 B，其余 ±0；超出即停下报 PO；<br>⑩ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查新建 `walkthrough-ma-10`（D1134）；权重新键按 D821 追加在末尾；不做发行方核算、稀释每股收益、提前转换与回售、发行费用；不改 FA-19、FA-23、MA-6、MA-27、MA-30、MA-34 | 场景 | 本书；`FAMA-85-evidence/`；[S81](S81.md) ②、D1324、D1325；FAMA-81（D1319）；FAMA-83（D1322）；FAMA-13（D904 ③，MA-6 内含报酬率）；D1280 ①②③；D1298；D1292 ③；D1313；D990；D1253；D1134；D821 |
| D1328 | FAMA-85 MA-39 预算放宽（S81 ②，#1199）（TL 代定）：<br>① **放宽项**：`interpret-panel.tsx` 的 route 与 chunk 各 ≤ +230 B（原 +210）；新共享 chunk `_capital-budgeting-irr.js` ≤ +770 B；MA-6 `src/management/CapitalBudgeting.tsx` route ≤ +250 B，chunk 记 −493 B（预算 `+0`，只许缩小）；<br>② **原因**：MA-6 的内含报酬率模块被第二个路由复用后，Vite 拆出共享 chunk，MA-6 路由随之变化；新增一个 ✦ 范围使解读面板多一行登记；读键 run 51226837890 实测 +216 / +216、+727、+234 / −493；<br>③ **不变**：首屏仍按 D1324（gzip ≤ +200 B 且原始 ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变）；其余未列出项 ±0 | 性能 | 本书“性能·预算”；[#1199](https://github.com/lingshf/ai-native-erp/pull/1199)；D1324；D1327 |
