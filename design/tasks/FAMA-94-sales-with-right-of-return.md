# FAMA-94 附有销售退回条款的销售：应付退货款、应收退货成本与退货结算（FA-46）

- 来源：S86 槽位 ①，题目由 **D1351** 定（[S86](S86.md)，与本书同一 PR 入库；选题取 S84 候选 FA-45 B，`design/tasks/S84.md:196`）。设计决定 **D1352**（TL 分配编号；设计由 PO 决定，随本书 PR 评审）。样例号 FA-46；任务书号 FAMA-94。题目：CPA《会计》“收入”章的**附有销售退回条款的销售**：销售时按预期有权收取的对价确认收入，预计退回部分确认为应付退货款（预计负债），预计退回商品的成本确认为应收退货成本；每个资产负债表日重估退货率并调整；退货期满按实际退货结算。
- **排期**：S86 槽位 ①，与 ②（FAMA-95，MA-44 陆续供应和使用的经济订货量，D1353）**并行**；③ Backlog 47（慢搜索文件再平衡，`design/tasks/BL-46-47-search-rebalance-nit-sweep.md`）须先于 ①② 往 `splitSearchScopes` 加行的提交合并（见“搜索文件”）。
- 基线：main `836feb54`（#1237 合并后，含 S85 的 FA-45 与 MA-43、Backlog 45 共享骨架 #1236）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核全部行号**；不符时停下报 PO。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- PR 正文第一行写“任务书：`design/tasks/FAMA-94-sales-with-right-of-return.md` @ `<main 上的提交>`”（规则 22）。**PR 首次推送时正文就带“## AC / DoD”与“rebase 自查”两节**，逐条列出验收 #1–#18，每条写证据或“待窗口”。
- 样例按钮统一措辞：“载入教学样例 FA-46” / “Load teaching sample FA-46”。
- **结构照 FA-45**（[FAMA-92](FAMA-92-customer-loyalty-points.md)，`packages/web/src/customer-loyalty-points/`）：不带符号的两位小数字段与整数字段、整组规则（200 + `invalid`）、两张结果表、两个精确论断、舍入脚注。**凡本文没写的做法，一律照 FAMA-92 的对应小节与 FA-45 的实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与 FA 走查写法。
- **页面骨架只用共享骨架**（Backlog 45，D1349）：`packages/web/src/management/calculator-results.tsx` 的 `CalculatorResults`（组件 `:91`–`:134`，props `:70`–`:83`）、`calculatorBlockedReason`（`:41`–`:51`，顺序 pending `:47` → 有结果 `:48` → 整组规则 `:49` → `firstFieldReason` `:50`）与 `answeredKey`（`:57`–`:68`），换公司重置由骨架内的 `useResetOnCompanyChange`（`:103`）完成，✦ 为骨架内的 `InterpretButton`（`:115`–`:124`）。用法照 FA-45：`packages/web/src/customer-loyalty-points/CustomerLoyaltyPoints.tsx:7` 导入，`:60`–`:79` 以 `prefix="clp"` 与 `scope={{ kind: "customerLoyaltyPoints", input: { ...state.form } }}` 调用。样例深链用 `packages/web/src/management/calculator-page.ts:35`–`:48` 的 `useSampleDeepLink`。本页目录中不得出现自写的 `blockedReason`、`answeredKey`、`Workspace`；**不改** `calculator-results.tsx` 与 `calculator-page.ts`，接口不够用时停下报 PO。
- **登记顺序**：`safetyStock`（S85 ②）是 `836feb54` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:487`–`:491`，数组结尾 `:492`）。本项 `salesWithRightOfReturn` 追加在它之后，② 的 MA-44 再排在本项之后。② 先合并时，本项 rebase 插到 `safetyStock` 与 ② 之间。
- FA-46 加入 FA 节已有的“收入”组（FA-45 之后），**FA 组数不变，仍为 29**。

## PO 已定

以下 6 条由 PO 在本书中定下（D1352），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **金额不含增值税，本页不算销项税**：增值税是代收款，不属于交易价格（`docs/user/ledger.md:188` 的 FA-21 也按不含税对价分摊）；教材分录里的销项税按全部售价计提、实际退货时开红字发票冲减，与退货率的估计无关，只影响记账。显示它只会多一行与本题无关的数，所以不显示。页面口径写明“售价与成本都不含增值税”。
2. **退货率由用户输入，页面不判断其合理性**：销售时预计退货率与资产负债表日重估退货率都是 0.00–100.00 的输入。无法合理估计退货率（全部商品在退货期满前不确认收入）的情形不在本页。
3. **只有一次重估**：教材题型为“销售日 → 资产负债表日 → 退货期满”三个时点；多个资产负债表日的连续重估不在本页（重估差额只按两个退货率相减）。
4. **应收退货成本 = 预计退回商品的成本**：不扣收回商品的预计成本与价值损失（教材口径为两者之差；本页假定为 0，口径写明）。退回商品的减值与再销售不在本页。
5. **只有一条整组规则**：实际退货数量 ≤ 销售数量。退货率 0% 与 100%、实际退货 0 件与等于销售数量都合法；实际退货与预计不同不阻断，由 `settlement` 论断说明。
6. **样例数字**：下表数字由 PO 定下（教材常见题型：销售 5,000 件，单价 500 元，单位成本 400 元，预计退货率 20%，资产负债表日重估为 15%，实际退货 600 件）；全部结果都是整数，适合讲解主线；`lower` 与 `fewer` 同时出现。

## 来由

- **难点**：学生常错在四处：
  1. 销售时全额确认收入（样例 2,500,000，应为 2,000,000），把预计退货当作以后冲减的费用；
  2. 漏记应收退货成本，全额结转成本（样例 2,000,000，应为 1,600,000）；
  3. 资产负债表日重估差额不调整收入与成本，而记入费用或不处理（样例退货率 20% → 15%，收入增加 125,000、成本增加 100,000）；
  4. 退货期满的结算方向弄反：实际退货少于预计时，应付退货款余下部分转为收入（样例 75,000）；多于预计时，超出部分冲减收入（见证 b）。
- **选题检索**（S81 行动项 5），`836feb54` 上实跑：
  - T1：`git grep -n -I -e 退货率 -e 应付退货款 -e 应收退货成本 -e 附有销售退回条款 -e 销售退回条款 -e salesWithRightOfReturn -e rightOfReturn -e RightOfReturn -e right-of-return -e "right of return" 836feb54 -- packages/core/src packages/web/src design/tasks` 为 **2 行**：`design/tasks/S84.md:196`（S85 候选 FA-45 B）与 `design/tasks/FAMA-92-customer-loyalty-points.md:474`（FA-45 的“不在范围”）。没有已有实现。
  - T2：`git grep -n -I -e "sales-with-right" -e "salesWithRight" -e "SalesWithRight" -e '"swr\.' -e "swr-" 836feb54 -- packages scripts docs/user` 为 **0 行**；`git grep -n -I -w -e "FA-46" -e "fa46" -e "FAMA-94" -e "D1352" 836feb54 -- packages scripts docs/user` 为 **0 行**。路由、✦ 范围名、文案键前缀 `swr.` 与 id `swr-` 都未被占用。
  - T3：`销售退回` / “退货”另有命中，都是**已发生退货的单据处理**，见下一条。
- **与已有页面的区别**：都不改。
  - **贸易与库存的退货单据**：贷项按实物退货处理（`docs/user/trade.md:240`，`docs/user/inventory.md:40` “5. 退货”；设计 `design/tasks/INVB-DES-inventory-returns-design.md`），教学样例 FA-2 的“销售退回”步骤（`packages/core/src/textbook/catalogue-fa.ts:108`），界面文案如 `packages/web/src/inventory/inventory-return-labels.ts:23`。那是退货**发生后**冲减发票、入库，会记账；本页是销售**当时**按预计退货率估计，只计算。页面口径写明“已发生退货的单据在贸易模块处理”。
  - **FA-21 收入确认五步法**（`#/revenue-recognition`，`docs/user/ledger.md:186`–`:192`；`design/tasks/FAMA-41-revenue-recognition.md`）：交易价格已定后分摊到履约义务并确认，不处理退货。
  - **FA-44 可变对价**（`#/variable-consideration`，`docs/user/ledger.md:410`；`design/tasks/FAMA-90-variable-consideration.md`）：按期望值或最可能发生金额估计可变对价，并以限制上限为限。退货权在准则上也是可变对价的一种，但教材把“附有销售退回条款的销售”单列一节，因为它多出三样 FA-44 没有的东西：应收退货成本（成本一侧）、资产负债表日按新退货率的调整、退货期满按实际数量的结算。所以单独成页，不在 FA-44 上加字段；本页答案不出现“可变对价”“期望值”（见“三端措辞”）。
  - **FA-24 预计负债**（`#/provisions`，`docs/user/ledger.md:215`–`:220`；`design/tasks/FAMA-48-provisions.md`）：或有事项的确认档位、最佳估计、折现与补偿。应付退货款虽列在“预计负债”科目下，但它的金额直接由售价 × 退货率得出，对应冲减的是收入，不是费用；本页不做档位判断与折现。
  - FA-45 奖励积分是本书的结构样板。

## 设计

### 口径（页面固定说明）

- 本页由销售数量、单位售价、单位成本与销售时预计退货率，算出销售时确认的应付退货款、应收退货成本、收入与成本；再按资产负债表日重估的退货率调整；最后按退货期满实际退货数量结算，得出累计确认的收入与成本。
- **教学简化**：固定说明逐条写出。
  1. 售价与成本都不含增值税；本页不计算销项税；
  2. 退货率由用户输入，本页不判断其合理性；
  3. 只有一个资产负债表日（销售日 → 资产负债表日 → 退货期满）；
  4. 应收退货成本 = 预计退回商品的成本，不扣收回成本与价值损失；
  5. 已发生退货的单据（贷项、入库）在贸易模块处理；本页不生成凭证；
  6. 每个值由精确值各自舍入一次：同一列相加可能与小计或累计相差 0.01；论断按精确值判定。

### 输入（6 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| n | `quantitySold` | 销售数量（件） | Units sold | 整数 1–99,999 |
| p | `unitPrice` | 单位售价 | Unit price | 0.01–9,999.99 |
| c | `unitCost` | 单位成本 | Unit cost | 0.01–9,999.99 |
| r0 | `expectedReturnRate` | 销售时预计退货率（%） | Expected return rate at sale (%) | 0.00–100.00 |
| r1 | `revisedReturnRate` | 资产负债表日退货率（%） | Return rate at balance sheet date (%) | 0.00–100.00 |
| k | `unitsReturned` | 退货期满实际退货数量（件） | Units returned by period end | 整数 0–99,999 |

- 页面顺序同上，分两组：“销售时” / “At sale”（n、p、c、r0）与“资产负债表日与退货期满” / “Balance sheet date and return period end”（r1、k）。
- **范围的取法**：99,999 件 × 9,999.99 = 999,989,000.01，金额至多 14 字符（带负号 15），与 FA-45 金额同宽；单位成本可高于单位售价（亏本销售也合法）。
- 4 个两位小数字段至多 2 位小数、不带符号；2 个数量字段只接受数字（`/^\d+$/u`），带小数点即 `invalid`。先 trim 再查长度（20 字符）、`required` → `invalid` → `out_of_range` 的顺序，**都照 FA-45** `packages/core/src/contracts/customer-loyalty-points-fields.ts`（`hundredths` 导入 `:2`，范围表 `:16`–`:25`，整数字段集合 `:38`–`:42`，错误码 `:44`，`MAX_TEXT` `:51`，trim `:53`，`FieldWhole` `:56`–`:57`，两个正则 `:60`–`:61`，判定 `:74`–`:75`）。`-0`、`20%`、`1e3` 为 `invalid`；`" 0500.5 "` 合法，规范值 500.50；`" 05000 "` 合法，规范值 5,000。
- 整数字段提示 `swr.issue.whole`，中英逐字照 `clp.issue.whole`（`packages/web/src/customer-loyalty-points/customer-loyalty-points-labels.ts:40`，`-labels-en.ts:35`）；`inputMode` 照 `customer-loyalty-points-inputs.tsx:49`（数量 `numeric`，其余 `decimal`）。
- **字段错误用例**：

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 销售数量清空 | `required`（✦ 点名“销售数量（件）”） |
| n2 | 单位售价填三个空格 | `required` |
| n3 | 销售数量 = `5000.5` | `invalid`（整数字段带小数点；提示 `swr.issue.whole`） |
| n4 | 单位成本 = `-0` | `invalid` |
| n5 | 销售时预计退货率 = `1e3` | `invalid` |
| n6 | 单位售价 = 21 个 `1` | `invalid`（超过 20 字符） |
| n7 | 资产负债表日退货率 = `100.01` | `out_of_range` |
| n8 | 销售数量 = `0` | `out_of_range`（下限 1） |
| n9 | 实际退货数量 = `100000` | `out_of_range` |
| n10 | 单位售价 = `0` | `out_of_range`（下限 0.01） |

- 合法边界：k = 0、r0 = r1 = 0 与 100、p = c = 9,999.99 与 0.01、n = 99,999 都合法；c = 0、c = 10,000、n = 100,000 为 `out_of_range`，k = `5.0` 与 `-1`、r0 = `20%` 为 `invalid`（复算脚本逐条断言）。

### 计算

金额以分、退货率以 0.01% 的 bigint 计算，数量为 bigint；应付退货款、应收退货成本与各项调整保持精确分数；每个显示值只在显示时舍入一次（半分远离零，复用 `packages/core/src/contracts/exact-decimal.ts:5` 的 `roundedUnits` 与 `:14` 的 `fixed`）。

1. 售价总额 T = n × p，成本总额 K = n × c（整分）。
2. 销售时：应付退货款 F0 = T × r0，应收退货成本 B0 = K × r0；收入 Rev0 = T − F0，成本 Cost0 = K − B0。
3. 资产负债表日：余额 F1 = T × r1，B1 = K × r1；调整 ΔF = F1 − F0，ΔB = B1 − B0；收入调整 −ΔF，成本调整 −ΔB。
4. 退货期满：退还价款 RP = k × p，收回商品成本 RC = k × c；差额 dR = F1 − RP，dC = B1 − RC（带符号），即对收入、成本的调整。
5. 累计确认收入 = (n − k) × p，成本 = (n − k) × c（整分，无舍入）；恒等于三行之和（精确）。

- **整组规则**：`returned_exceeds_sold`：k > n；命中即 200 + `invalid` 带规则码，模型调用 0 次。字段下界保证 n ≥ 1，没有除法，不需别的规则。
- **负数**：ΔF、ΔB、收入与成本调整、dR、dC 可为负，显示经 `packages/web/src/ui/page-text.ts:24`–`:29` 的 `decimalText`（负号 “−” 在 `:28`），不用颜色。

### 样例 FA-46

题面（`core/src/textbook/fa46-sales-with-right-of-return.ts` 的 `story`）：甲公司 11 月 1 日向乙公司销售商品 5,000 件，单位售价 500 元，单位成本 400 元（均不含增值税），合同约定次年 3 月 31 日前乙公司可无条件退货。甲公司根据经验预计退货率为 20%。12 月 31 日，甲公司重新估计退货率为 15%。至次年 3 月 31 日退货期满，实际退货 600 件。

输入：n 5,000；p 500；c 400；r0 20；r1 15；k 600。

**表 1**（标题“应付退货款与应收退货成本” / “Refund liability and return asset”；列头 项目 / 应付退货款 / 应收退货成本；英文 Item / Refund liability / Return asset）：

| 项目 | 应付退货款 | 应收退货成本 |
| --- | --- | --- |
| 销售时确认 | 500,000.00 | 400,000.00 |
| 资产负债表日调整 | −125,000.00 | −100,000.00 |
| **资产负债表日余额** | **375,000.00** | **300,000.00** |
| 减：实际退货 | 300,000.00 | 240,000.00 |
| **退货期满差额** | **75,000.00** | **60,000.00** |

- 英文行名依次为 Recognised at sale；Balance sheet date adjustment；Balance at balance sheet date；Less: actual returns；Left when returns end。第 3、5 行加粗。

**表 2**（标题“收入与成本” / “Revenue and cost”；列头 项目 / 收入 / 成本；英文 Item / Revenue / Cost）：

| 项目 | 收入 | 成本 |
| --- | --- | --- |
| 销售时确认 | 2,000,000.00 | 1,600,000.00 |
| 资产负债表日调整 | 125,000.00 | 100,000.00 |
| 退货期满调整 | 75,000.00 | 60,000.00 |
| **累计确认** | **2,200,000.00** | **1,760,000.00** |

- 英文行名依次为 Recognised at sale；Balance sheet date adjustment；Adjustment when returns end；Total recognised。第 4 行加粗。
- 论断：`reestimate = lower`（r1 15% < r0 20%）；`settlement = fewer`（k 600 × 100% < n 5,000 × 15% = 750 件）。

### 对照用例

只改所列字段，其余同样例；**每个用例由复算脚本逐值断言两张表全部 16 个不重复的值与两个论断**（S83 行动项 2）。下表只列其中 6 个：

| # | 改动 | 余额 F1 / B1 | 期满差额 dR / dC | 累计收入 / 成本 | 论断 |
| --- | --- | --- | --- | --- | --- |
| 样例 | — | 375,000.00 / 300,000.00 | 75,000.00 / 60,000.00 | 2,200,000.00 / 1,760,000.00 | `lower` / `fewer` |
| a | k 750 | 375,000.00 / 300,000.00 | 0.00 / 0.00 | 2,125,000.00 / 1,700,000.00 | `lower` / `asExpected` |
| b | k 900 | 375,000.00 / 300,000.00 | −75,000.00 / −60,000.00 | 2,050,000.00 / 1,640,000.00 | `lower` / `more` |
| c | r1 20 | 500,000.00 / 400,000.00 | 200,000.00 / 160,000.00 | 2,200,000.00 / 1,760,000.00 | `unchanged` / `fewer` |
| d | r1 20，k 1,000 | 500,000.00 / 400,000.00 | 0.00 / 0.00 | 2,000,000.00 / 1,600,000.00 | `unchanged` / `asExpected` |
| e | r1 20，k 1,200 | 500,000.00 / 400,000.00 | −100,000.00 / −80,000.00 | 1,900,000.00 / 1,520,000.00 | `unchanged` / `more` |
| f | r1 25 | 625,000.00 / 500,000.00 | 325,000.00 / 260,000.00 | 2,200,000.00 / 1,760,000.00 | `higher` / `fewer` |
| g | r1 25，k 1,250 | 625,000.00 / 500,000.00 | 0.00 / 0.00 | 1,875,000.00 / 1,500,000.00 | `higher` / `asExpected` |
| h | r1 25，k 1,400 | 625,000.00 / 500,000.00 | −75,000.00 / −60,000.00 | 1,800,000.00 / 1,440,000.00 | `higher` / `more` |
| z | r0 0，r1 0，k 0 | 0.00 / 0.00 | 0.00 / 0.00 | 2,500,000.00 / 2,000,000.00 | `unchanged` / `asExpected` |
| z2 | r0 0，r1 0 | 0.00 / 0.00 | −300,000.00 / −240,000.00 | 2,200,000.00 / 1,760,000.00 | `unchanged` / `more` |
| all | r0 100，r1 100，k 5,000 | 2,500,000.00 / 2,000,000.00 | 0.00 / 0.00 | 0.00 / 0.00 | `unchanged` / `asExpected` |
| x1′ | k 5,000（= n） | 375,000.00 / 300,000.00 | −2,125,000.00 / −1,700,000.00 | 0.00 / 0.00 | `lower` / `more` |
| r1 | n 1，p 0.01，c 0.01，r0 50，r1 50，k 0 | 0.01 / 0.01 | 0.01 / 0.01 | 0.01 / 0.01 | `unchanged` / `fewer` |
| r2 | n 1，p 0.01，c 0.01，r0 40，r1 60，k 0 | 0.01 / 0.01 | 0.01 / 0.01 | 0.01 / 0.01 | `higher` / `fewer` |
| r3 | n 2，p 0.01，c 0.01，r0 75，r1 75，k 2 | 0.02 / 0.02 | −0.01 / −0.01 | 0.00 / 0.00 | `unchanged` / `more` |
| u | n 1，p 0.01，c 0.01，r0 0，r1 0，k 0 | 0.00 / 0.00 | 0.00 / 0.00 | 0.01 / 0.01 | `unchanged` / `asExpected` |
| w | n 99,999，p = c = 9,999.99，r0 100，r1 0，k 99,999 | 0.00 / 0.00 | −999,989,000.01 / −999,989,000.01 | 0.00 / 0.00 | `lower` / `more` |

- 除 z、z2、all、r1–r3、u、w 外，各行销售时 F0 / B0 为 500,000.00 / 400,000.00、收入 / 成本 2,000,000.00 / 1,600,000.00；调整 ±125,000.00 / ±100,000.00（c、d、e 为 0.00）。其余值见复算输出。
- **样例与 a–h** 是 9 个论断组合的见证。**a、d、g**：实际退货恰等于按 r1 预计的数量，差额 0.00。**z2**：退货率都为 0 却有退货，全部冲减收入与成本。**all**：全部退回，收入与成本都为 0。**x1′**：k = n 不阻断。
- **舍入见证**：**r1**：F0、Rev0 精确都为 0.005，各进为 0.01，收入列 0.01 + 0.00 + 0.01 比累计 0.01 多 0.01。**r2**：F0 0.004 → 0.00、调整 0.002 → 0.00、余额 0.006 → 0.01，负债列 0.00 + 0.00 比余额少 0.01；`higher` 句中“增加 0.00”是精确值 0.002 的显示，由脚注说明。**r3**：余额 0.015 → 0.02，退还 0.02，差额 −0.005 → −0.01，“余额 − 实际退货”比差额行多 0.01。
- **整组规则**：

| # | 改动 | 结果 |
| --- | --- | --- |
| x1 | k 5,001（> n 5,000） | `returned_exceeds_sold` |
| x1′ | k 5,000（= n） | 不阻断（见上表） |
| x1″ | n 1，k 2 | `returned_exceeds_sold` |
| x1‴ | k 99,999 | `returned_exceeds_sold` |

### 宽度（390 px 通用规则，D1343 / D1344）

- **通用规则**（`design/tasks/S84.md:113`–`:114`，S84 回顾行动项 2）：390 px 下，**样例在中文与英文下，两张表都不得横向滚动**；**只有极值输入 w 允许表格在 `scroll-hint` 容器内横向滚动，页面本身不得溢出**；列头可在词间换行，值单元格 `nowrap`；项目列 8rem；不缩短行名、列头或文案，不改字号。写法照 FA-45 的 `packages/web/src/customer-loyalty-points/customer-loyalty-points.css`（值单元格 `nowrap` `:60`–`:63`，列头在词间换行 `:64`–`:68`，项目列 8rem `:69`–`:71`），每张表各在自己的 `.card.grid-wrap.scroll-hint` 中（`customer-loyalty-points-result.tsx:57`）。
- 两张表都是 3 列（项目 + 2 个金额列），比 FA-45 的分摊表少 1 列。样例与 a–h 最宽值 12 字符（`2,000,000.00`）；w 最宽 15 字符（`−999,989,000.01`）。
- **本地按 CI 字体量测**：开发在本地量 390 px 前，临时把 `"Noto Sans SC"` 加到 `packages/web/src/theme/tokens.css:8` 的 `--font-sans` 最前，并以 `ERP_E2E_BROWSER_CHANNEL=chrome` 跑；量完即还原，**不提交**。PR 写出本地量得的两张表宽度（样例中英、w 中英）与 CI 结果。
- **样例在任一字体下有表格横向滚动，即停下报 TL/PO**。不得预先压缩内边距：FA-45 在 CI 字体下超宽 37 px 后，由 TL 批准把 `.grid.clp-allocation` 的单元格内边距改为 `var(--space-1)`（D1350，`customer-loyalty-points.css:72`–`:75` 的注释与规则，CI Full 51472781105）；那是 TL 的个案批准，**本项不得先行照做**，须报告实测再由 TL 定。
- **实测结果（D1359）**：本地 Noto Sans SC 量得样例两张表都不滚动，但 CI 字体下样例中文表“收入与成本”超宽 11 px（scroll 367 / client 356，Full 51505810419）；已报 TL，TL 批准与 D1350 同样处理，`.grid.swr-table :is(th, td)` 用 `padding-inline: var(--space-1)`（CSS 注释写明 D1359 与 Full 51506757946），守卫单测改为要求有这条规则。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/sales-with-right-of-return-claims.ts`） |
| --- | --- | --- |
| `reestimate` | `lower` / `unchanged` / `higher` | r1 < r0 为 `lower`，相等为 `unchanged`，r1 > r0 为 `higher` |
| `settlement` | `fewer` / `asExpected` / `more` | 比较 k × 100% 与 n × r1（精确）：小于为 `fewer`，相等为 `asExpected`，大于为 `more` |

随机段计数（4,000 组，种子 94）：`lower` × `fewer` 223 / `asExpected` 171 / `more` 602；`unchanged` × 450 / 262 / 673；`higher` × 475 / 166 / 397；整组规则 581。显示差都在 ±0.01 内：负债列（销售时 + 调整 − 余额）−0.01 有 85 组、+0.01 有 80 组；“余额 − 实际退货 − 差额”+0.01 有 76 组；收入列三行之和 − 累计 −0.01 有 83 组、+0.01 有 107 组（成本列与资产列见复算输出）；宽度越界 0 组。随机段只证明可达取值与界值。

### 三端措辞

- **说**：本页实际填入的 6 个值（事实句）；销售时的 4 个值（方法句）；`reestimate` 与 `settlement` 的 Claim 原文；累计句；教学开关开时的 3 句原理。
- **不说**：本页 `NEVER` 清单。分录；“一定”“保证”；“应当”“建议”（不替用户判断退货率）；“可变对价”“期望值”（FA-44 的内容）；“积分”（FA-45）；“预计负债”（避免与 FA-24 混淆，页面口径之外不用）；“增值税”（PO 已定 1）；“坏账”。英文：`journal`、`guarantee`、`should`、`recommend`、`variable consideration`、`expected value`、`loyalty`、`provision`、`vat`、`bad debt`（不分大小写）。
- **禁词检查覆盖回答全文**（S84 回顾行动项 3）：“回答全文”指 ✦ 回答的完整文字——开头句、事实句、方法句、两句论断、累计句与教学开关开时的原理段，**不是页面全文**。页面上的禁词检查只覆盖两句论断（页面固定文字如口径第 1 条的“增值税”不在其内），**两者分开断言**。复算脚本对 9 个组合 × 中英 × 回答全文（教学开），在最宽占位与样例两组数字上，检查 21 项清单为 0 处。

### Claim 渲染清单

句子在 `core/src/contracts/sales-with-right-of-return-claim-text.ts`（照 `customer-loyalty-points-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama94.py` 的 `REESTIMATE`、`SETTLEMENT`），实现须逐字一致。占位都取不带符号的显示值（`ua*`、`ud*` 为调整与差额的绝对值）：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| reestimate = lower | 资产负债表日退货率由 {r0}% 下调为 {r1}%：应付退货款减少 {uaF}，增加收入；应收退货成本减少 {uaB}，增加成本。 | The rate is revised down from {r0}% to {r1}%: the refund liability and return asset drop by {uaF} and {uaB}, added to revenue and cost. |
| reestimate = unchanged | 资产负债表日退货率仍为 {r1}%：应付退货款 {F1} 与应收退货成本 {B1} 不作调整。 | The rate stays at {r1}%: the refund liability {F1} and return asset {B1} are unchanged. |
| reestimate = higher | 资产负债表日退货率由 {r0}% 上调为 {r1}%：应付退货款增加 {uaF}，冲减收入；应收退货成本增加 {uaB}，冲减成本。 | The rate is revised up from {r0}% to {r1}%: the refund liability and return asset grow by {uaF} and {uaB}, taken off revenue and cost. |
| settlement = fewer | 实际退货 {k} 件，少于按 {r1}% 预计的数量：退还价款 {RP}，应付退货款余下的 {udR} 确认为收入；收回商品成本 {RC}，应收退货成本余下的 {udC} 结转为成本。 | Fewer than expected at {r1}% came back: after refunds of {RP}, the remaining liability {udR} becomes revenue; after goods back at cost {RC}, the remaining asset {udC} becomes cost. |
| settlement = asExpected | 实际退货 {k} 件，与按 {r1}% 预计的数量相同：应付退货款 {F1} 正好用于退还价款，应收退货成本 {B1} 正好转为收回的商品，收入与成本不再调整。 | As many as expected at {r1}% came back: the liability {F1} covers the refunds and the asset {B1} becomes the goods taken back; no further change. |
| settlement = more | 实际退货 {k} 件，多于按 {r1}% 预计的数量：退还价款 {RP} 超过应付退货款 {F1}，差额 {udR} 冲减收入；收回商品成本 {RC} 超过应收退货成本 {B1}，差额 {udC} 冲减成本。 | More than expected at {r1}% came back: refunds of {RP} exceed the liability {F1} by {udR}, taken off revenue; goods back at cost {RC} exceed the asset {B1} by {udC}, taken off cost. |

- **方法句 METHOD**（回答中在事实句之后）：中文“销售时确认应付退货款 {F0}、应收退货成本 {B0}，确认收入 {Rev0}、成本 {Cost0}。”；英文“At sale: refund liability {F0}, return asset {B0}, revenue {Rev0}, cost {Cost0}.”
- **累计句**（回答最后一句）：中文“退货期满累计确认收入 {Rev}、成本 {Cost}。”；英文“In total, revenue is {Rev} and cost {Cost}.”
- 句子不写“预计退货 N 件”（n × r1 可能不是整数，写出来会与舍入矛盾），只写“按 {r1}% 预计的数量”。
- 页面顺序：表 2 下依次为 `reestimate` 句 → `settlement` 句 → 舍入脚注 → 固定说明（口径 6 条）。
- **舍入脚注**：键 `swr.rounding`，始终显示。“各值由精确值分别舍入，同一列相加可能与小计或累计相差 0.01。” / “Each value is rounded from its exact value, so a column may differ from its subtotal or total by 0.01.”

### 中英教学段

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 附有销售退回条款的销售，按预期有权收取的对价确认收入，预计退回部分确认为应付退货款。 | With a right of return, revenue is the consideration expected to be kept; expected refunds are a refund liability. |
| 2 | 预计退回商品的成本确认为应收退货成本，其余结转为营业成本。 | The cost of goods expected back is a return asset; the rest goes to cost of sales. |
| 3 | 每个资产负债表日重估退货率，退货期满按实际退货结算，差额都调整收入与成本。 | The rate is re-estimated at each balance sheet date and actual returns are settled at the end, each change going to revenue and cost. |

### 结果 JSON 与 ✦ `salesWithRightOfReturn`

- **新范围** `salesWithRightOfReturn`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `safetyStock`（注释 `:487`，块 `:488`–`:491`，数组结尾 `:492`）之后，注释 `// FAMA-94 (D1352): FA-46's six right-of-return inputs; the server swaps in its schema.`（照 `:482`）。回答上限 1200 字符（`:502`）。
- **线上 `input`**：`core/src/contracts/sales-with-right-of-return-schema.ts`，恰好 6 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误（n1–n10）→ 400，模型调用 0 次；整组规则 → 200 与 `invalid`（带规则码），模型调用 0 次（照 `packages/infra/test/http/ai-interpret-fa-s85-customer-loyalty-points-rules.test.ts`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 17 键：16 个两位小数字符串 `refundLiabilityAtSale`、`returnAssetAtSale`、`refundLiabilityChange`、`returnAssetChange`、`refundLiability`、`returnAsset`、`refundsPaid`、`returnedGoodsCost`、`refundLiabilityLeft`、`returnAssetLeft`、`revenueAtSale`、`costAtSale`、`revenueChange`、`costChange`、`cumulativeRevenue`、`cumulativeCost`（其中 6 个可带负号）与 `claims`（恰好 2 键 `reestimate`、`settlement`）。6 个输入只在 `input` 中。
- **演示回答**：`infra/src/demo-ai-sales-with-right-of-return.ts`，照 `packages/infra/src/demo-ai-customer-loyalty-points.ts`：开头句逐字相同（`:15`–`:18`）；中文句间不加分隔、英文一个空格（`:19`）；正文 = 开头句 + 事实句 + 方法句 + `reestimate` Claim + `settlement` Claim + 累计句（拼接照 `:28`–`:36`）；教学开关开时追加 `"\n\n" + 原理段`（`:22`–`:25`：“会计原理：” + 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句 + “ Nothing is posted.”）。
  - 事实句：中文“销售 {n} 件，单位售价 {p}，单位成本 {c}；销售时预计退货率 {r0}%，资产负债表日重估退货率 {r1}%；退货期满实际退货 {k} 件。”；英文“{n} units sold at {p}, unit cost {c}; return rate {r0}% at sale, {r1}% at the balance sheet date; {k} units returned.”
  - 长度（中文 + 原理 / 英文 + 原理）：样例 **547** / **1,096**；b 571 / 1,109；d 513 / 1,008；h 575 / 1,110。全文见复算输出。样例中文回答（教学开）：“演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。销售 5,000 件，单位售价 500.00，单位成本 400.00；销售时预计退货率 20.00%，资产负债表日重估退货率 15.00%；退货期满实际退货 600 件。销售时确认应付退货款 500,000.00、应收退货成本 400,000.00，确认收入 2,000,000.00、成本 1,600,000.00。资产负债表日退货率由 20.00% 下调为 15.00%：应付退货款减少 125,000.00，增加收入；应收退货成本减少 100,000.00，增加成本。实际退货 600 件，少于按 15.00% 预计的数量：退还价款 300,000.00，应付退货款余下的 75,000.00 确认为收入；收回商品成本 240,000.00，应收退货成本余下的 60,000.00 结转为成本。退货期满累计确认收入 2,200,000.00、成本 1,760,000.00。”+ `"\n\n"` + 原理段。
- **D990 结构上界**：9 个组合 × 中英 × 教学开关，每个占位取最宽：金额 `999,999,999.99`（14 字符；句中金额都不带符号）、单位售价与成本 `9,999.99`（8）、退货率 `100.00`（6）、数量 `99,999`（6）：**中文 512 / 中文 + 原理 637 / 英文 797 / 英文 + 原理 1,172**；最宽组合中英都是 `lower` / `more`；上限 1200，**余量 28**。四个上界写成精确断言；合法实测最大长度在 PR 中与结构上界分列。措辞、开头句或原理段任何加长都须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不截断、不缩短措辞、不放宽上限。
- **D990 登记**：照 FA-45；新文件 `infra/test/support/demo-answer-cases-sales-with-right-of-return.ts`（照 `demo-answer-cases-customer-loyalty-points.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a–h、z、z2、all、x1′、r1–r3、u、w；断言覆盖 9 个组合。
- **搜索文件**（`demo-answer-search-scopes.ts` 的 `splitSearchScopes`，注释 `:819`–`:823`）：**本书不指定文件**。S86 ③ Backlog 47 会新增一个慢搜索文件并在各文件间再平衡（`design/tasks/S86.md:39`、`:58`）。
  - 本项先写页面、计算与测试；**往 `splitSearchScopes` 加 `"salesWithRightOfReturn"` 的那一步等 Backlog 47 合并后 rebase 再做**。
  - 加入哪个文件按 `:841`–`:844` 的 Backlog 39 规则：加入耗时最少的文件，只用 `ci.yml` test shards 中 D1179 有效的样本；以**加入当时最新**的有效样本判定（D1342：排序在各次 run 间会变）。② 也加入时，后加入者在先加入者合并后重看样本。
  - 所进文件加入前按有效 CI 计时已超 12 s，即**停下报 TL/PO**，不加入。47 若阻塞，由 TL 决定是否先加入现有文件（`design/tasks/S86.md:58`）。
  - PR 写出所进文件加入前后的有效 CI 耗时（run 链接）；不放入 `slower` 或 `slowest`。
- **登记**（只追加，在 `safetyStock` 之后）：`core/src/contracts/ai-interpret-request.ts`（导入 `:89`–`:90`、注释 `:246`–`:247`、块 `:425`–`:430` 之后）、`core/src/application/ai-interpret-scopes/registry.ts`（`:140`–`:141`、`:370`–`:371`）、`request-scope.ts`（`:157`–`:158`）、`calculator-instructions.ts`（`:72`–`:73`、`:156`–`:157`）、`contexts.ts`（`:122`–`:123`）、`ai-interpret-scopes/index.ts`（`:122`–`:123`、`:273`–`:274`）、`core/src/application/index.ts`（`:170`–`:171`）、`infra/src/demo-ai-interpret.ts`（`:101`–`:102`、`:250`–`:251`）、`infra/test/support/demo-answer-cases.ts`（`:79`–`:80`、`:173`–`:174`）、`web/src/ai-interpret/interpret-labels-calculators.ts`（`:77`–`:78`、`:165`–`:166`、`:252`–`:253`）、`infra/test/support/demo-answer-search-scopes.ts`（导入 `:185`–`:190` 之后；论断函数在 `safetyStockClaims`（`:461` 起，至 `:466`）之后；用例列表 `:804`–`:816` 之后、`];` `:817` 之前）。contracts 子路径 `sales-with-right-of-return`、`-claims`、`-schema` 照 FA-45 加在 MA-43 项之后：`packages/core/package.json:238`–`:242`、`packages/core/test/package-exports.test.ts:241`–`:245`、`scripts/check-boundaries-data.mjs:282`–`:286` 与 `:508`–`:512`。`docs/user/ai.md` 在 FA-45 行（`:126`）之后加一行（6 个 `input` 键、整组规则返回 200 与 `invalid`、与 FA-44 和贸易退货的区别、范围总数）。

### 入口、状态与键盘

- **页面** `web/src/sales-with-right-of-return/SalesWithRightOfReturn.tsx`（拆分照 `web/src/customer-loyalty-points/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`use-`、`.css`）。结果区标题 `swr.results`“计算结果” / “Results”，`id="swr-results"`（D1313 ②；照 `clp.results`，`customer-loyalty-points-labels.ts:46`、`-labels-en.ts:43`）。整组规则命中时不显示两张表，只显示 `swr.rule.returned_exceeds_sold`：“实际退货数量超过销售数量，先修改输入” / “Units returned exceed units sold; change the inputs”（句式照 `customer-loyalty-points-labels.ts:42`–`:43`、`-labels-en.ts:37`–`:40`）。
- **✦ 入口**：共享骨架的 `InterpretButton`，在结果区标题旁；`aria-label` “解读附退货条款的销售” / “Interpret the sale with right of return”；阻断原因顺序 `swr.pending` → 有结果无原因 → 整组规则 `swr.outOfScope` → 点名第一个字段（`swr.fixField` / `swr.missingField`），由共享 `calculatorBlockedReason` 给出，**不手写 `disabled`**。`swr.pending`、`outOfScope`、`fixField`、`missingField`、`stale`、`issue.*` 中英逐字照 `clp.*`（`customer-loyalty-points-labels.ts:33`–`:41`）。
- **让回答过时的入口**：6 个字段任一规范值或有效性变化；切换公司；载入样例或 `?sample=FA-46`；切换语言或教学开关（S59 共用表）。
- **异步事件表**：S59 共用表 a–i 逐行验收。a′ 行：p `500` 改为 `500.00` 或 `0500` → 不过时；n `5000` 改为 `05000` → 不过时；p 改为 `5,00` → 过时（`invalid`）。合法修改：k 改为 900（b）→ `settlement` 变 `more`；r1 改为 25（f）→ `reestimate` 变 `higher`；k 改为 5001（x1）→ 整组规则，✦ 原因 `swr.outOfScope`。第 i 行：有回答且面板打开时清空 k：✦ 仍可关闭（点击与 Esc 各一测试），焦点回 ✦，原因点名“退货期满实际退货数量（件）”。
- **Tab 顺序**：n、p、c、r0、r1、k、“载入教学样例 FA-46”、✦。
- **红绿主题**：负数只用 “−”，不用颜色区分；颜色只取主题变量；CSS 无字面色值。
- **菜单搜索别名**：不加（nav-search ±0）。
- **导航**：`packages/web/src/app/navigation.ts` 子组 `shell.nav.revenueTax`（`:120`）中，`{ to: "/customer-loyalty-points" }`（`:124`）之后、`"/deferred-tax"`（`:125`）之前加 `{ to: "/sales-with-right-of-return" }`。侧栏名 `shell.salesWithRightOfReturn`：“附退货条款的销售” / “Sales with right of return”（`packages/web/src/ui/labels.ts` 中文 `:91`、英文 `:263` 的 `shell.customerLoyaltyPoints` 之后）。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/customer-loyalty-points"`（`:120`–`:121`）之后、`"/deferred-tax"`（`:122`）之前加 `"/sales-with-right-of-return"`；含义“带回程箭头的货箱 = 可退回的商品”。路径由实现者设计，**PR 中核对 `icons.tsx` 与 `design/tasks/UI-23-evidence/nav-icons.json` 无相同路径、无相同含义**（存货、退货单据类图标须形状可辨）。`nav-icons.json` 在 customer-loyalty-points 项（`:280`–`:283`）之后、deferred-tax（`:284`）之前同步加键；UI-23 映射表在末行（`design/tasks/UI-23-site-and-nav-icons.md:174`，序号 125）之后加序号 126，计数行 `:176` 改为菜单项 109、共 126 项（②也合并后按实际值）。16 px 下难辨即停下报 PO。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-92；清空的字段改为 k。
- **窄屏**：390 px，中、英各一次，用样例、w 与 n3。量测：项目列 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Return rate at balance sheet date (%)”，最长行名 “Balance sheet date adjustment”）、值单元格 1 个矩形、**样例中英两张表都无横向滚动；w 只在 `scroll-hint` 容器内横向滚动**、`document.documentElement.scrollWidth ≤ 390`；n3 的阻断原因在 ✦ `title` 与页面说明一致；x1 的规则说明与 ✦ 原因一致；两句论断与舍入脚注不横向溢出。先本地按 Noto Sans SC 量一次，再以 CI 为准；PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-fa46-gui.slow.test.ts`（照 `textbook-sample-fa45-gui.slow.test.ts`），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司，公司页样例目录 FA 节“收入”组的 FA-46 行（FA-45 之后）“打开”；落在 `#/sales-with-right-of-return`，6 个字段已填，地址里没有 `sample`。
  2. 表 1 五行、表 2 四行与样例逐值相符（含 −125,000.00 与 −100,000.00 的 “−”）；`lower`、`fewer` 的本语言句子；舍入脚注可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开：回答以本语言引用 **500,000.00、2,000,000.00、125,000.00、75,000.00、2,200,000.00**，含方法句、两句 Claim 原文与累计句；Esc 关闭，焦点回 ✦。
  4. **改变论断**：k 改为 `900`（b）→ 差额 −75,000.00，`settlement` 变 `more`；再开 ✦，回答引用 **450,000.00** 与 **2,050,000.00**。再载入样例后 r1 改为 `25`（f）→ `reestimate` 变 `higher`；再开 ✦，回答引用 **625,000.00** 与 **325,000.00**。
  5. **整组规则阻断**：再载入样例后 k 改为 `5001`（x1）：两张表消失，显示规则说明；✦ 在 Tab 序列中，`aria-disabled="true"`，`title` 为“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret`。
  6. **点名字段**：k 改回后清空 r1 → 原因点名“资产负债表日退货率（%）”；补回后 n 改为 `5000.5`（n3）→ 原因“先修正“销售数量（件）”。”，字段下方为整数提示。
  7. 每步 `expectInView` 与 `expectNoOverflow`。
- **FA 走查 GUI 用例**：`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`（`836feb54` 上 192 行）。新增 `infra/test/support/textbook-walkthrough-fa46.ts`（照 `textbook-walkthrough-fa45.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa45`（`:55`）之后导出 `walkFa46`；新建用例 **`walkthrough-fa-11`**，标题 “FA-46, FA-2”，放在 `walkthrough-fa-10`（`:187`–`:192`）之后；把 `fillFa2`（`:191`）移入新用例，`walkthrough-fa-10` 标题改为 “FA-45”（D1134，每个用例远低于 60 s）；文件头 FAMA-92 说明（`:32`）之后加一行 FAMA-94 说明。步骤（只用键盘）：打开 FA-46 → 核对两张表 → ✦ 回答 → k 改 900（b）→ 再载入并改 r1 25（f）→ 再载入并改 k 5001（x1）→ 再载入并清空 k。390 px 矩阵：w 中文 / 绿、w 英文 / 红、样例与 n3 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**：`ai-interpret-fa-s86-sales-with-right-of-return.test.ts` 与 `-rules.test.ts`（照 FA-45 两个文件）：样例、a–h、z、z2、all、x1′、r1–r3、u、w 得到完整回答且只含对应取值的说法；x1、x1″、x1‴ → 200 与 `invalid`，模型调用 0 次；n1–n10 → 400，模型调用 0 次；隐私断言。
- **场景测试**：`infra/test/scenarios/textbook/fa46-sales-with-right-of-return.test.ts`（照 `fa45-customer-loyalty-points.test.ts`）：样例两张表 16 个值与全部对照用例。

### 检索表与计数（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `836feb54` |
| --- | --- | --- | --- |
| T1 / T2 | 见“选题检索” | 没有已有实现 | 2 / 0 / 0；head 上只多出本项文件与文档新行 |
| P3 | `git grep -n -I -e "toHaveLength(88)" -e "样例共 88" -e "88 行" <rev> -- packages docs/user scripts`（以实际 base 为准） | 样例数 +1 | PR 逐条回应 |
| P3′ | `git grep -n -I -e "toHaveLength(112)" <rev> -- packages/infra/test` | 范围数 +1 | 16 行（见 rebase 自查） |
| P4 | `git grep -n -I -e "customer-loyalty-points" -e "deferred-tax" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录、导航、图标位置 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-45" -e "FA-37" <rev> -- packages/infra/test` | 顺序串、路由表、分组表、来源表、FA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "function gcd" -e "function blockedReason" -e "function answeredKey" <rev> -- packages/core/src/contracts/sales-with-right-of-return* packages/web/src/sales-with-right-of-return` | 不新增本地 `gcd` 与骨架函数 | head 上 0 行 |

| 计数 | `836feb54` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
| --- | --- | --- | --- | --- |
| 样例 | 88（FA 45） | 89（FA 46） | **90** | `packages/infra/test/http/demo-textbook.test.ts:205` |
| FA 分组数 | 29 | **29** | 29 | `demo-textbook.test.ts:284` `["FA", 45, 29]` → `["FA", 46, 29]` |
| ✦ 范围 | 112 | 113 | **114** | `git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` |
| 导航 | 108 | 109 | **110** | `git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts` |
| 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"FA-46"` 加在 `"MA-43"`（`:277`）之后、`"FA-37"`（`:278`）之前；② 的 MA-44 排在 FA-46 之后。顺序串 `demo-textbook.test.ts:75` 由 “… FA-45 MA-43 FA-37” 改为 “… FA-45 MA-43 FA-46 FA-37”（② 也合并后 “… FA-45 MA-43 FA-46 MA-44 FA-37”）。
  - `references` 写 `{ book: "cpa-kuaiji", chapters: ["收入"] }`（同 `packages/core/src/textbook/fa45-customer-loyalty-points.ts:87`），加入已有组“收入”，排在 FA-45 之后：分组表 `demo-textbook.test.ts:235` 改为 `["FA", "收入", ["FA-21", "FA-44", "FA-45", "FA-46"]]`；组名与位置以 `textbookSampleGroups` 实际输出为准，不符停下报 PO。
  - 路由表在 MA-43 行（`demo-textbook.test.ts:189`）之后、`];`（`:190`）之前加 `["FA-46", "/sales-with-right-of-return"]`；来源表在 MA-43 行（`:521`）之后加 `["FA-46", "/sales-with-right-of-return", "/sales", "FAMA-94"]`（第三列取路由首段，照 FA-43 `"/sale-leaseback", "/sale"`，`demo-textbook.test.ts:516`）。
  - 路由联合 `catalogue.ts` 在 `"/customer-loyalty-points"`（`:165`–`:166`，联合末项）之后加 `"/sales-with-right-of-return"`（分号移到新末项），注释 `// FAMA-94 (D1352): FA-46 joins group 收入 after FA-45.`；`contracts/demo-textbook.ts` 在 customer-loyalty-points（`:166`–`:167`）之后、MA 路由（`:168`）之前同样追加。**`catalogue-fa.ts` 只本项改**：样例导入在 fa45（`:48`）之后、fa37（`:49`）之前，figures 导入在 fa45（`:85`）之后，条目在 FA-45 条目（`:314`–`:319`）之后、FA-37 条目（`:320`）之前；`textbook/index.ts` 在 FA-45 块（`:860`–`:878`）之后、`:879` 之前。
  - `routes.ts`（`:66` 之后）、`lazy-pages.ts`（CustomerLoyaltyPoints `:204`–`:206` 之后，WCF `:207` 之前）、`packages/web/test/App.test.tsx`（导航序列 `shell.customerLoyaltyPoints` `:522` 之后、`shell.deferredTax` `:523` 之前）、`packages/web/test/app-route-table-baseline.ts`（路由块 `:234`–`:241` 之后、`:242` 之前，注释 `// FAMA-94 (D1352): appended after customer-loyalty-points.`；导航块 `:915`–`:921` 之后、`:922` 之前）。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateSalesWithRightOfReturn(" -e "salesWithRightOfReturnClaims(" <head> -- packages/web/src packages/core/src/contracts/sales-with-right-of-return*` 及输出：页面结果所有者只调用一次计算函数；`salesWithRightOfReturnClaims(` 在 `packages/web/src` 中 0 处。

## AI 能力在界面上的体现

1. **在哪里看到 ✦、按下后看到什么**：侧栏“财务会计专题” → “收入、所得税与坏账” → “附退货条款的销售”（奖励积分之后、递延所得税之前），结果区标题“计算结果”旁的 ✦“解读附退货条款的销售”。6 个字段有效且实际退货不超过销售数量时可按；面板先念实际填的 6 个值，再给销售时的 4 个值、重估句、结算句与累计句（样例见上文全文）；教学开关开时追加 3 句原理。公司页样例目录 FA-46 行可直达（`?sample=FA-46`）。
2. **阻断时可聚焦、可读原因**：整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示规则说明；字段问题点名第一个出问题的字段（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面说明（E2E 步骤 5、6；验收 #7）。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `sales-with-right-of-return-claim-text.ts` 的同一组句子（规则 31），判定只在 `-claims.ts`。
4. **非 ✦ 情形**：阻断只来自字段与 1 条整组规则。

## 可读性

**可读性是评审项**（D1343 / D1346 的写法）：评审者逐字对照本书检查字段标签、两张表的标题、行名与列头、论断句、舍入脚注与规则说明（中英各一遍），并**查看截图（中文 / 红、英文 / 绿）**；不一致即为评审意见，不是 nit。

### 界面可读性（验收 #16）

1. **不截断**：页面标题、两个字段组标题、6 个字段标签、两张表的标题、列头与行名、论断句、脚注、规则说明、阻断说明、样例按钮、✦ 都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面不溢出；**样例中英两张表无横向滚动，只有 w 在 `scroll-hint` 容器内滚动**。
2. **在视口内**：1440 × 900 下，面板标题、✦、表 2“累计确认”行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张截图（样例，面板打开），另附 b、f、x1 各一张；PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/sales-with-right-of-return` 为 0 行。
4. **答案长度**：结构上界英文 + 原理 1,172 ≤ 1200（余量 28）。
5. **键盘**：Tab 依次到达 6 个字段、样例按钮、✦；Esc 后焦点回 ✦。
6. **行名逐字一致**：两张表中英行名与列头与“样例 FA-46”逐字一致，扣减行写“减：实际退货” / “Less: actual returns”；组件测试逐行断言。
7. **文案出处**：PR 列出每个中英标签所在 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`swr.*` 与 `shell.salesWithRightOfReturn`）。

### 代码可读性（验收 #17）

照 FAMA-92“代码可读性”：函数 ≤ 80 行、嵌套 ≤ 3 层；新文件 ≤ 250 行（figures 另立 `figures-fa46.ts`）；计算、论断、句子、字段、schema 分文件；**测试文件 ≤ 250 行**，按 FA-45 实测预计超 200 行的（HTTP 主文件与 `-rules`、字段组件测试、页面主测试、`-races`、`-state`、`-state-paths`）开工即拆。共享骨架只导入（P6 为 0 行）；舍入与格式化复用 `roundedUnits`、`fixed`、`hundredths`（`packages/core/src/contracts/job-costing-field-rule.ts:6`）；命名前缀 `salesWithRightOfReturn` / `SalesWithRightOfReturn`，文件 `sales-with-right-of-return*`，键 `swr.`，id `swr-`；常量只定义一次；论断与规则只用 bigint / 精确分数（PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Number\(" <head> -- packages/core/src/contracts/sales-with-right-of-return*` 为 0 行）。热点文件只追加。

## 冲突域

- **专属文件**：页面 `web/src/sales-with-right-of-return/`；契约 `core/src/contracts/sales-with-right-of-return*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/sales-with-right-of-return.ts` 与 `ai-interpret-scopes/sales-with-right-of-return.ts`；演示 `infra/src/demo-ai-sales-with-right-of-return.ts`；标签 `web/src/ai-interpret/interpret-labels-sales-with-right-of-return.ts`；样例 `core/src/textbook/fa46-sales-with-right-of-return.ts`、`-contrasts.ts`、`figures-fa46.ts`；各测试与支持文件（`*sales-with-right-of-return*`、`*fa46*`）。
- **共用文件**（只追加，与 ② 同一批）：上文“登记”“目录位置与分组”“导航”“菜单图标”各条；`scripts/test-shard-weights.json` 末尾（`836feb54` 上最后一键 `:1445` 之后、`}` `:1446` 之前；D821）。用户文档：`docs/user/teaching-samples.md` 计数行（`:116` FA-45 之后加 FA-46 行）、目录行数说明（`:141` 之后）、表格 FA-45 行（`:234`）之后（② 的 MA-43 行 `:235` 在 FA-46 之前不动，FA-46 行按目录顺序放在 MA-43 之后）；`docs/user/ui-guide.md:249` 之后；`docs/user/ai.md:126` 之后；`docs/user/ledger.md` 在“奖励积分（FA-45，S85）”节（`:419`–`:428`）之后、`## 成本结转过账`（`:430`）之前加 `## 附有销售退回条款的销售（FA-46，S86）`，写入口、输入、整组规则、教学样例与对照（a、b、c、f、x1），并写与贸易退货、FA-44、FA-24 的区别。逐行检查句末不被截断。
- **与 S86 ② 并行**：两项导航不在同一子组、图标插入点不同、走查文件不同；`catalogue-fa.ts` 只本项改、`catalogue-ma.ts` 只 ② 改；都不加迁移。共用文件只有追加冲突，**后合并者 rebase**：保持登记顺序 `safetyStock` → `salesWithRightOfReturn` → ②，目录顺序 “… FA-45 MA-43 FA-46 MA-44 FA-37”。
- **rebase 自查清单**（S84 回顾行动项 1、6，`design/tasks/S84.md:180`）：PR 正文“rebase 自查”一节逐条写结果。
  1. **接缝逐文件对比**：解决冲突后，对每个共用文件跑 `git diff <新 base> -- <文件>`，检查本项与对方追加块相接处没有丢行（`}`、`],`、`];`、`},`、注释行）、没有重复行。高危接缝：`demo-answer-search-scopes.ts` 的导入、论断函数、用例列表与 `splitSearchScopes`，`ai-interpret.ts` 与 `ai-interpret-request.ts` 的 schema 块，`check-boundaries-data.mjs` 两处，`test-shard-weights.json` 末尾的逗号。
  2. **计数不信 git 的静默合并**：①② 都会把 112 改为 113，git 会静默合并成 113。**后合并者**在 rebase 后跑 `git grep -n -e "toHaveLength(" -e "th interpret scope" -e "样例共" -e "行样例目录" -e "菜单项" <head> -- packages docs/user design/tasks/UI-23-site-and-nav-icons.md`，逐条按实际值改写（①② 都合并后范围 114、样例 90、导航 110）。
  3. **`toHaveLength(112)` 16 处**（都在 `packages/infra/test/http/`）：`ai-interpret-fa-s77-lessor-lease.test.ts:114`、`ai-interpret-fa-s79-business-combination.test.ts:118`、`ai-interpret-fa-s80-fair-value-measurement.test.ts:123`、`ai-interpret-fa-s81-defined-benefit-plan.test.ts:128`、`ai-interpret-fa-s82-equity-method-transition.test.ts:115`、`ai-interpret-fa-s83-sale-leaseback.test.ts:44`、`ai-interpret-fa-s84-variable-consideration.test.ts:47`、`ai-interpret-fa-s85-customer-loyalty-points.test.ts:50`、`ai-interpret-ma-s78-lease-or-buy.test.ts:106`、`ai-interpret-ma-s78-option-valuation.test.ts:116`、`ai-interpret-ma-s79-short-term-financing.test.ts:108`、`ai-interpret-ma-s79-sustainable-growth.test.ts:101`、`ai-interpret-ma-s80-portfolio-risk.test.ts:100`、`ai-interpret-ma-s81-convertible-bond.test.ts:112`、`ai-interpret-ma-s82-project-sensitivity.test.ts:128`、`ai-interpret-ma-s83-managerial-statement-analysis.test.ts:123`。改为实际值（只有本项 113，①② 都合并 114）。
  4. **带序号或 “right after” 的已有标题与注释**（核对仍成立，不改）：`ai-interpret-fa-s85-customer-loyalty-points.test.ts:48`（“customerLoyaltyPoints is the 111th interpret scope, right after workingCapitalFinancing”，`:51`–`:52` 的 `kinds[110]`、`kinds[109]`）；`ai-interpret-ma-s85-safety-stock.test.ts:112`–`:114`（`indexOf`，“right after customerLoyaltyPoints”）；`packages/core/test/application/customer-loyalty-points-interpret.test.ts:5`、`:150`；`packages/core/test/application/safety-stock-interpret.test.ts:4`、`:186`；`textbook-sample-fa45-gui.slow.test.ts:3`（“right after FA-44”）、`:61`、`:77`。
  5. **本项新写**：HTTP 标题 “salesWithRightOfReturn is the 113th interpret scope, right after safetyStock”，断言 `kinds[112]`、`kinds[111]`；② 排在本项之后，② 先合并时本项序号不变，② 的测试写 “right after salesWithRightOfReturn”。core 测试 `sales-with-right-of-return-interpret.test.ts` 标题与注释写 “right after safetyStock”；E2E 文件头写 “in FA's group 收入 right after FA-45”；FA 走查的 fa-10 标题与文件头一行按“FA 走查 GUI 用例”同步。
  6. **计数行**：`demo-textbook.test.ts:205`、`:235`、`:284`；`teaching-samples.md` 新计数行；UI-23 计数行 `:176`。
- **不改**：FA-21、FA-44、FA-45、FA-24 页面与契约；贸易与库存的退货代码；`web/src/ai-interpret/` 共用代码（除追加登记）；`management/calculator-results.tsx` 与 `calculator-page.ts`；`theme/tokens.css`（量测改动不提交）；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例两张表 16 个值与全部对照用例逐值相符；随机性质测试（固定种子）断言三行之和 = 累计（精确）、F0 + ΔF = F1、RP + dR = F1，显示差至多 0.01，宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n10 与合法、越界边界；先 trim 再查长度；整数字段提示 `swr.issue.whole`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：x1、x1′、x1″、x1‴；唯一判定在 `-claims.ts`，精确值；9 个组合各有见证；`unchanged`（c）、`asExpected`（a、d、g）边界正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”；**禁词检查覆盖回答全文，页面论断检查只覆盖论断句，两者分开断言**；Claim 清单、方法句、事实句、累计句与脚注中英逐字同复算脚本 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后 113 项（①② 都合并后 114），P3′ 16 行同步；严格 6 键；字段错误 → 400、整组规则 → 200 与 `invalid`，模型调用 0 次；`result` 白名单 17 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：9 个组合；四个上界精确断言（512 / 637 / 797 / 1,172）；合法实测最大长度分列；搜索文件在 Backlog 47 合并后按加入时最新的 D1179 有效样本选耗时最少者，加入前未超 12 s，PR 写出加入前后 CI 耗时 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；4 个 `decimal`、2 个 `numeric`；✦ 阻断顺序由共享骨架给出，无手写 `disabled`；P6 为 0 行 | 组件测试、PR 正文 |
| 8 | **换公司重置**：共享骨架内的 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ 入口与 AI 解读**：可见 ✦（Tab 可达、Enter 打开）；样例回答引用 500,000.00、2,000,000.00、125,000.00、75,000.00、2,200,000.00；步骤 4 改输入后论断与回答随之变化；步骤 5、6 阻断可见；中文 / 红、英文 / 绿两个教学样例 E2E 用例全部通过 | CI 链接 |
| 10 | **教材共享面**：样例、分组、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；T1/T2、P3–P6 逐条回应；rebase 自查清单 6 条逐条核对 | 契约测试、PR 正文 |
| 11 | **导航、图标**：子组新增一项；图标在 `icons.tsx` 与 `nav-icons.json` 一致且不重复（UI-23 t1）；nav-search ±0 | App 测试、UI-23 测试 |
| 12 | **FA 走查 GUI 用例**：`walkthrough-fa-11` 步骤与 390 px 矩阵在 CI 通过；单个用例 < 60 s | CI 链接 |
| 13 | **390 px 通用规则**（D1343 / D1344）与 D1253 自查：样例中英两张表无横向滚动，w 只在 `scroll-hint` 内滚动、页面不溢出；附本地 Noto Sans SC 与 CI 量测值；未预先压缩内边距，CI 字体下样例超宽后经 TL 批准按 D1359 把表格单元格内边距改为 `var(--space-1)` | PR 正文、CI 链接 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；FA-21、FA-44、FA-45 路由 ±0 | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、b、c、f、h、z2、all、r1–r3、w、x1、n3；“应付退货款”“应收退货成本”“退货率”说法与教材一致；与贸易退货、FA-44、FA-24 不混淆；舍入差能从口径第 6 条与脚注理解；侧栏新图标浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条**；评审者逐字对照本书并查看中文 / 红、英文 / 绿截图（评审项） | 慢测、组件测试、PR 截图、评审 |
| 17 | **代码可读性**；测试文件 ≤ 250 行 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”与“rebase 自查” | PR 正文 |

## 性能·预算

- **性能**：纯计算，常数次乘法；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（D1324）：首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变。其余额度同 FA-45（FAMA-92“性能·预算”）；共享骨架按 `copyPerImporter` 复制进本页 route，已含在 route 额度内。

  | 项 | 预算 |
  | --- | --- |
  | 首屏 gzip / 原始 | ≤ +200 B / ≤ +600 B |
  | route `SalesWithRightOfReturn.tsx` | ≤ +49,152 B |
  | chunk | ≤ +10,240 B |
  | `assets/SalesWithRightOfReturn.css` | ≤ +700 B |
  | `Companies.tsx`（route、chunk） | ≤ +32 B |
  | `interpret-panel.tsx`（route、chunk） | ≤ +450 B（超出报 TL） |
  | FA-21、FA-44、FA-45 路由、nav-search、其余 | ±0 |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/sales-with-right-of-return/SalesWithRightOfReturn.tsx=+49152 --chunk src/sales-with-right-of-return/SalesWithRightOfReturn.tsx=+10240 --chunk assets/SalesWithRightOfReturn.css=+700 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键，再带预算跑；两次 run 链接贴进 PR。后合并者 rebase 后重跑。**实测超过任一项、已有路由非零或出现未列出的新 chunk，即停下报 PO**（interpret-panel 报 TL）；不缩短文字、不压缩图标来凑预算。
- **基线命令**（开工与提交前；Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

- 脚本与输出：[`FAMA-94-evidence/recompute-fama94.py`](FAMA-94-evidence/recompute-fama94.py) 与 `recompute-fama94.out.txt`，与本书同一 PR 入库。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，运行 `python recompute-fama94.py > recompute-fama94.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；种子 `random.Random(94)`；末行 `ALL MATCH`。只用标准库与 `fractions`。
- 输出覆盖：样例两张表；见证 a–h 与 z、z2、all、r1、r2、r3、x1′、u、w，**每个用例逐值断言 16 个值与两个论断**；舍入差至多 0.01 的说明；整组规则 x1–x1‴；字段错误 n1–n10 与边界；宽度上界与 w；随机段 4,000 组的 9 个组合与规则计数、6 种显示差分布、宽度越界 0；D990 四格上界、`NEVER` 对回答全文的检查、样例与 b、d、h 的回答长度与全文。显示值、计数、上界都由 `check()` 锁定。
- 开发者的单测须独立实现，不复制脚本；措辞若改，同步改脚本并重跑。

## 不在范围

- 无法合理估计退货率的销售；多个资产负债表日的连续重估；收回商品的预计成本与价值损失、退回商品减值与再销售；
- 增值税与销项税；生成凭证、过账；贸易模块的退货单据与入库（已有，不改）；
- 换货（同类商品调换不视为退货）、质量保证条款、可变对价的其他形式、奖励积分、主要责任人与代理人；
- FA-21、FA-44、FA-45、FA-24 页面与契约；共享骨架（只导入）；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1352 | FAMA-94 FA-46 附有销售退回条款的销售：应付退货款、应收退货成本与退货结算（S86 ①）（TL 分配编号；题目由 D1351 定下，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：由销售数量、单位售价、单位成本与销售时预计退货率算销售时的应付退货款、应收退货成本、收入与成本；按资产负债表日重估退货率调整；按退货期满实际退货数量结算，得累计收入与成本；只计算，不过账；金额不含增值税，不算销项税；退货率由用户输入，页面不判断；与贸易模块已发生退货的单据、FA-44 可变对价、FA-24 预计负债划清界线；路由 `/sales-with-right-of-return`，✦ 范围 `salesWithRightOfReturn`，键前缀 `swr.`，id 前缀 `swr-`，导航在“收入、所得税与坏账”子组奖励积分之后，侧栏名“附退货条款的销售” / “Sales with right of return”，图标“带回程箭头的货箱”（D1292 ③，路径由实现者设计并核对不重复）；样例 FA-46（n 5,000；p 500；c 400；r0 20%；r1 15%；k 600；应付退货款 500,000 → 375,000，应收退货成本 400,000 → 300,000，期满差额 75,000 / 60,000，累计收入 2,200,000、成本 1,760,000，`lower` / `fewer`），加入 FA 节已有组“收入”（FA-45 之后），FA 组数仍为 29；只有本项合并时样例 89、范围 113、导航 109，与 S86 ② 都合并后 90 / 114 / 110；不加迁移；<br>② **字段**：6 个，均必填；销售数量 1–99,999 与实际退货数量 0–99,999 为整数；单位售价与单位成本 0.01–9,999.99，两个退货率 0.00–100.00，均为不带符号的两位小数；写法照 FA-45；<br>③ **计算**：bigint / 精确分数，每个显示值只舍入一次（半分远离零），同列显示差至多 0.01（见证 r1、r2、r3），固定脚注说明；负数用 “−”，不用颜色；只有一次重估；应收退货成本不扣收回成本与价值损失；<br>④ **整组规则**：仅 `returned_exceeds_sold`（k > n），200 与 `invalid`，模型调用 0 次；<br>⑤ **论断**：`reestimate`（r1 与 r0：`lower` / `unchanged` / `higher`）与 `settlement`（k × 100% 与 n × r1 精确比较：`fewer` / `asExpected` / `more`），9 个组合各有见证；<br>⑥ **登记顺序** `safetyStock` → `salesWithRightOfReturn` → S86 ②；目录顺序 “… FA-45 MA-43 FA-46 MA-44 FA-37”；`catalogue-fa.ts` 只本项改；后合并者 rebase 后逐文件对比接缝、`git grep` 全部计数（含 16 处 `toHaveLength(112)`）按实际值改写，并核对带序号与 “right after” 的标题；搜索文件不预先指定：等 S86 ③ Backlog 47 合并后，按加入时最新的 D1179 有效样本加入耗时最少的文件（`demo-answer-search-scopes.ts:841`–`:844`），加入前已超 12 s 即停下报 TL/PO，PR 写出加入前后耗时；<br>⑦ **页面**：只用共享骨架（D1349，`management/calculator-results.tsx`）；两张 3 列表（表 1 五行、表 2 四行）；390 px 通用规则（D1343 / D1344）：样例中英无横向滚动，只有 w 在 `scroll-hint` 内滚动，列头词间换行、值单元格 `nowrap`、项目列 8rem，本地按 Noto Sans SC 与 `ERP_E2E_BROWSER_CHANNEL=chrome` 量测；样例滚动即停下报 TL/PO，不得预先照 D1350 压缩内边距（实测 CI 字体下样例中文表超宽 11 px，TL 批准按 D1359 同样处理）；<br>⑧ **D990**：结构上界 中 512 / 中 + 原理 637 / 英 797 / 英 + 原理 1,172，余量 28；禁词检查覆盖回答全文，页面论断检查只覆盖论断句；超过即停下报 PO；<br>⑨ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +49,152 B、chunk ≤ +10,240 B、CSS ≤ +700 B、Companies ≤ +32 B、interpret-panel ≤ +450 B（超出报 TL），其余 ±0；<br>⑩ 独立 QA 需要；D1253 ①② 都适用；可读性为评审项（逐字对照本书，截图中文 / 红、英文 / 绿）；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中文 / 红、英文 / 绿各一；FA 走查新建 `walkthrough-fa-11`（D1134），FA-2 移入其中；权重新键按 D821 追加；测试文件 ≤ 250 行；PR 首次推送即带“## AC / DoD”与“rebase 自查” | 场景 | 本书；`FAMA-94-evidence/`；D1351（S86）；TL 分配；D1349（BL-45）；FAMA-92（D1347，FA-45）；FAMA-90（D1340，FA-44）；FAMA-41（D1103，FA-21）；FAMA-48（D1141，FA-24）；INVB-DES；D1343；D1344；D1342；D1179；D1324；D1292 ③；D1313；D990；D1253；D1134；D821；D685 |
