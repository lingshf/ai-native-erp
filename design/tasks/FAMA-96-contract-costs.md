# FAMA-96 合同取得成本与合同履约成本：资本化、摊销与减值测试（FA-47）

- 来源：S87 槽位 ①，题目由 **D1360** 定（[S87](S87.md)，与本书同一 PR 入库；选题取 S84 候选 FA-45 C，`design/tasks/S84.md:197`）。设计决定 **D1361**（TL 分配编号；设计由 PO 决定，随本书 PR 评审）。样例号 FA-47；任务书号 FAMA-96。题目：CPA《会计》“收入”章的**合同成本**：为取得合同发生的增量成本与为履行合同发生的成本，哪些确认为资产、哪些计入当期损益；资产如何摊销；资产负债表日账面价值高于“剩余对价 − 估计将要发生的成本”时如何计提减值。
- **排期**：S87 槽位 ①，与 ②（FAMA-97，MA-45 寿命期不同的互斥项目，D1362）、③（Backlog 48，`design/tasks/BL-48-s86-nit-sweep.md`）**并行**。
- 基线：main `5c2e5a22`（#1242 合并后，含 S86 的 FA-46、MA-44 与 Backlog 46/47）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时在实际 base 上重核全部行号**；不符时停下报 PO。
- 只计算，不过账，不加迁移（D685；迁移仍为 039，`packages/infra/migrations/sqlite/039-accruals.sql`）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest，别的会话持有本地窗口时不起任何 node 进程（规则 16）。
- PR 正文第一行写“任务书：`design/tasks/FAMA-96-contract-costs.md` @ `<main 上的提交>`”（规则 22）。**PR 首次推送时正文就带“## AC / DoD”与“rebase 自查”两节**，逐条列出验收 #1–#18，每条写证据或“待窗口”。
- 样例按钮统一措辞：“载入教学样例 FA-47” / “Load teaching sample FA-47”。
- **结构照 FA-46**（[FAMA-94](FAMA-94-sales-with-right-of-return.md)，`packages/web/src/sales-with-right-of-return/`）：不带符号的两位小数字段与整数字段、整组规则（200 + `invalid`）、两张结果表、两个精确论断、舍入脚注。**凡本文没写的做法，一律照 FAMA-94 的对应小节与 FA-46 的实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与 FA 走查写法。
- **先例只说明做法，不代替批准**（S85 回顾行动项 2，`design/tasks/S85.md:103`）：FA-45 的 D1350、FA-46 的 D1359 都是 TL 对个案的批准；本项照做任何放宽（内边距、预算、措辞、上限）前都须先报 TL/PO，未经批准的放宽评审判阻塞。
- **页面骨架只用共享骨架**（Backlog 45，D1349）：`packages/web/src/management/calculator-results.tsx` 的 `CalculatorResults`（组件 `:91` 起）、`calculatorBlockedReason`（`:41` 起）与 `answeredKey`（`:57` 起）；换公司重置由骨架内的 `useResetOnCompanyChange`（`:103`）完成，✦ 为骨架内的 `InterpretButton`（`:115` 起）。用法照 FA-46：`packages/web/src/sales-with-right-of-return/SalesWithRightOfReturn.tsx:7` 导入，`:64`–`:83` 以 `scope={{ kind: "salesWithRightOfReturn", input: { ...state.form } }}`（`:69`）调用。样例深链用 `packages/web/src/management/calculator-page.ts:35` 的 `useSampleDeepLink`。本页目录中不得出现自写的 `blockedReason`、`answeredKey`、`Workspace`；**不改** `calculator-results.tsx` 与 `calculator-page.ts`，接口不够用时停下报 PO。
- **登记顺序**：`gradualSupply`（S86 ②）是 `5c2e5a22` 上各登记处的末项（如 `packages/core/src/contracts/ai-interpret.ts:497`–`:502`）。本项 `contractCosts` 追加在它之后，② 的 `unequalLifeProjects` 再排在本项之后。② 先合并时，本项 rebase 插到 `gradualSupply` 与 ② 之间。
- FA-47 加入 FA 节已有的“收入”组（FA-46 之后），**FA 组数不变，仍为 29**。

## PO 已定

以下 7 条由 PO 在本书中定下（D1361），开发中不改；评审若改，须同步改本书与复算脚本并重跑：

1. **资格判断由用户完成**：页面不判断某项支出是不是“增量成本”，也不判断履约成本是否满足三个条件。用户把支出分成四个字段（增量取得成本 / 其他取得支出 / 满足条件的履约成本 / 其他履约支出）；页面口径逐条写出判断标准，供用户分类时对照。
2. **简化处理固定采用**：摊销期不超过 12 个月时，增量取得成本在发生时计入当期损益，不确认为资产（教材的“可以”在本页固定为“采用”，不设开关）。简化处理**只对取得成本**；满足条件的履约成本无论摊销期长短都确认为资产。
3. **按月直线摊销，两项资产同一摊销期**：“与该资产相关的商品收入确认相同的基础”在本页简化为摊销期内各月均匀转让；按产出或投入比例摊销不在本页。
4. **合并测试一次减值**：两项资产减值前账面价值合计，与“剩余对价 − 估计将要发生的成本”比较（差额为负时按 0 计），超出部分计提减值；减值不在两项资产之间分配。其他资产（如存货）的减值假定已先确认。
5. **只有一个测试时点，不做转回**：已计提减值的以后转回不在本页。
6. **金额不含增值税；只计算，不过账**。
7. **样例数字**：下文“样例 FA-47”的数字由 PO 定下（教材常见题型：销售佣金、尽职调查费、履约前搭建的专用平台、员工培训费）；结果都是整数，`capitalised` 与 `partial` 同时出现，四类减值结论各有对照。

## 来由

- **难点**：学生常错在四处：
  1. 把无论是否取得合同都会发生的支出（尽职调查、差旅、投标费）也资本化（样例 25,000）；
  2. 把不满足条件的履约支出（员工培训）资本化（样例 50,000）；
  3. 摊销期不超过一年仍把佣金资本化，或摊销期超过一年却直接费用化（对照 c 与 d：12 个月与 13 个月）；
  4. 减值测试只拿剩余对价比较，漏减估计将要发生的成本（样例：1,000,000 > 384,000 看似不减值，实际差额 300,000，应计提 84,000）。
- **选题检索**（S81 行动项 5），`5c2e5a22` 上实跑：
  - T1：`git grep -n -I -e 合同取得成本 -e 合同履约成本 -e 增量成本 -e 履约成本 -e contractCosts -e ContractCosts -e contract-costs -e "costs to fulfil" -e "costs of obtaining" 5c2e5a22 -- packages/core/src packages/web/src design/tasks` 命中 3 行：S84 候选行（`design/tasks/S84.md:197`），以及 `design/tasks/AUDIT-04-inventory.md:1798` 与 `design/tasks/FAMA-44-joint-products.md:9` 两处成本会计正文（与本题无关）；`packages/` 下 0 行，没有已有实现。开工时在实际 base 上重跑，结果写进 PR。
  - T2：`git grep -n -I -e '"ccs\.' -e "ccs-" -e "contract-costs" -e "contractCosts" 5c2e5a22 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "FA-47" -e "fa47" -e "FAMA-96" -e "D1361" 5c2e5a22 -- packages scripts docs/user` 为 0 行。路由、✦ 范围名、文案键前缀 `ccs.` 与 id `ccs-` 都未被占用。
- **与已有页面的区别**：都不改。
  - **FA-21 收入确认五步法**（`#/revenue-recognition`，`design/tasks/FAMA-41-revenue-recognition.md`）、**FA-44 可变对价**、**FA-45 奖励积分**、**FA-46 附退货条款的销售**：都处理**交易价格与收入**；本页处理同一章的**合同成本**（资产一侧），不算收入。答案不出现“可变对价”“积分”“退货”（见“三端措辞”）。
  - **FA-24 预计负债**（`design/tasks/FAMA-48-provisions.md`）：亏损合同确认预计负债；本页的减值是对已确认的合同成本资产计提减值准备，不确认负债。页面口径写明“亏损合同的预计负债不在本页”。
  - **存货与成本结转**：履约成本中属于存货、固定资产、无形资产准则范围的，按那些准则处理，不在本页；页面口径写明。

## 设计

### 口径（页面固定说明）

- 本页把为取得合同和为履行合同发生的支出分为确认为资产与计入当期损益两部分，按摊销期逐月直线摊销，并对已摊销到测试日的两项资产合并做一次减值测试。
- **教学简化**：固定说明逐条写出。
  1. 增量取得成本指不取得合同就不会发生的成本（如销售佣金）；无论是否取得合同都会发生的支出（如尽职调查、差旅、投标费）填“其他取得支出”，计入当期损益；
  2. 履约成本同时满足三个条件才确认为资产：与合同直接相关，增加了企业未来用于履约的资源，预期能够收回；不满足的（如员工培训费）填“其他履约支出”；属于存货、固定资产或无形资产准则范围的不在本页；
  3. 摊销期不超过 12 个月时，增量取得成本采用简化处理，在发生时计入当期损益；
  4. 两项资产按同一摊销期逐月直线摊销；
  5. 两项资产合并测试一次减值，不在两者之间分配，不做转回；亏损合同的预计负债不在本页；
  6. 金额不含增值税；本页不生成凭证；
  7. 每个值由精确值各自舍入一次：同一列相加可能与小计或合计相差 0.01；论断按精确值判定。

### 输入（8 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| A1 | `incrementalCost` | 增量取得成本 | Incremental cost of obtaining | 0.00–9,999,999.99 |
| A2 | `otherAcquisitionCost` | 其他取得支出 | Other costs of obtaining | 0.00–9,999,999.99 |
| P1 | `qualifyingFulfilmentCost` | 满足条件的履约成本 | Qualifying costs to fulfil | 0.00–9,999,999.99 |
| P2 | `otherFulfilmentCost` | 其他履约支出 | Other costs to fulfil | 0.00–9,999,999.99 |
| T | `amortisationMonths` | 摊销期（月） | Amortisation period (months) | 整数 1–120 |
| m | `elapsedMonths` | 已摊销月数 | Months amortised | 整数 0–120 |
| R | `remainingConsideration` | 剩余对价 | Consideration left | 0.00–9,999,999.99 |
| E | `costsToCome` | 估计将要发生的成本 | Costs to come | 0.00–9,999,999.99 |

- 页面顺序同上，分三组：“取得合同” / “Obtaining the contract”（A1、A2）、“履行合同” / “Fulfilling the contract”（P1、P2）与“摊销与减值测试” / “Amortisation and impairment test”（T、m、R、E）。
- **范围的取法**：金额上限 9,999,999.99（12 字符）；两项支出相加的最宽值 19,999,999.98（13 字符），差额最宽 −9,999,999.99（13 字符，带负号）。摊销期上限 120 个月（10 年）覆盖教材题型。金额都可为 0（见 f、r1）。
- 6 个金额字段至多 2 位小数、不带符号；2 个月数字段只接受数字（`/^\d+$/u`），带小数点即 `invalid`。先 trim 再查长度（20 字符）、`required` → `invalid` → `out_of_range` 的顺序，**都照 FA-46** `packages/core/src/contracts/sales-with-right-of-return-fields.ts`（`hundredths` 导入 `:2`，`MAX_TEXT` `:49`，trim `:51`，整数字段判定 `:54`，两个正则 `:58`–`:59`，判定 `:72`–`:73`）。`-0`、`1e3`、`1,000`、`1.234` 为 `invalid`；`" 0120000.5 "` 合法，规范值 120,000.50。
- 整数字段提示 `ccs.issue.whole`，中英逐字照 `swr.issue.whole`（`packages/web/src/sales-with-right-of-return/sales-with-right-of-return-labels.ts:38`，`-labels-en.ts:33`）；`inputMode` 照 `sales-with-right-of-return-inputs.tsx:49`（月数 `numeric`，其余 `decimal`）。
- **字段错误用例**：

| # | 改动（其余同样例） | 结果 |
| --- | --- | --- |
| n1 | 增量取得成本清空 | `required`（✦ 点名“增量取得成本”） |
| n2 | 剩余对价填三个空格 | `required` |
| n3 | 摊销期 = `60.5` | `invalid`（整数字段带小数点；提示 `ccs.issue.whole`） |
| n4 | 其他取得支出 = `-0` | `invalid` |
| n5 | 估计将要发生的成本 = `1e3` | `invalid` |
| n6 | 满足条件的履约成本 = 21 个 `1` | `invalid`（超过 20 字符） |
| n7 | 增量取得成本 = `10000000` | `out_of_range` |
| n8 | 摊销期 = `0` | `out_of_range`（下限 1） |
| n9 | 已摊销月数 = `121` | `out_of_range` |
| n10 | 其他履约支出 = `1.234` | `invalid`（3 位小数） |

- 合法边界：各金额 = 0 与 9,999,999.99、T = 120、m = 0 都合法；T = 121 为 `out_of_range`，m = `6.0` 与剩余对价 `1,000` 为 `invalid`（复算脚本逐条断言）。

### 计算

金额以分的 bigint 计算，月数为 bigint；摊销额与账面价值保持精确分数；每个显示值只在显示时舍入一次（半分远离零，复用 `packages/core/src/contracts/exact-decimal.ts:5` 的 `roundedUnits` 与 `:14` 的 `fixed`）。

1. 简化处理：T ≤ 12 为 `applied`，否则 `capitalised`。
2. 确认为资产：取得 capA = `applied` 时 0，否则 A1；履约 capP = P1。
3. 计入当期损益：取得 XA = A2 +（`applied` 时 A1）；履约 XP = P2。发生的支出 = A1 + A2 与 P1 + P2，恒等于“计入当期损益 + 确认为资产”（整分）。
4. 每月摊销 = cap ÷ T；累计摊销 = cap × m ÷ T；减值前账面价值 caA、caP = cap × (T − m) ÷ T（精确）。
5. 减值测试：合计 CA = caA + caP；差额 net = R − E（整分，可为负）；减值 imp = max(0, CA − max(0, net))；减值后 after = CA − imp。

- **整组规则**：`elapsed_exceeds_period`：m > T；命中即 200 + `invalid` 带规则码，模型调用 0 次。m = T 合法（已摊销完，见 e、x1′）。字段下界保证 T ≥ 1，除法安全。
- **负数**：只有差额 net 可为负，显示经 `packages/web/src/management/page-text.ts:24`–`:29` 的 `decimalText`（负号 “−”），不用颜色。

### 样例 FA-47

题面（`core/src/textbook/fa47-contract-costs.ts` 的 `story`）：甲公司 20×1 年 1 月 1 日与乙公司签订为期 5 年的信息系统运维合同。为取得该合同，甲公司支付销售人员佣金 120,000 元（取得合同才支付），另发生尽职调查与差旅费 25,000 元（无论是否取得合同都会发生）。为履行合同，甲公司在提供服务前为乙公司搭建专用平台，发生成本 360,000 元（与合同直接相关，增加了未来用于履约的资源，预期能够收回）；另发生员工培训费 50,000 元。两项资产在 60 个月内按月直线摊销。20×1 年 12 月 31 日已摊销 12 个月；甲公司预计还能收取的对价为 1,000,000 元，为提供剩余服务估计将要发生的成本为 700,000 元。（金额均不含增值税；自编，仿教材例题风格。）

输入：A1 120,000；A2 25,000；P1 360,000；P2 50,000；T 60；m 12；R 1,000,000；E 700,000。

**表 1**（标题“资本化与摊销” / “Capitalisation and amortisation”；列头 项目 / 合同取得成本 / 合同履约成本；英文 Item / Costs to obtain / Costs to fulfil）：

| 项目 | 合同取得成本 | 合同履约成本 |
| --- | --- | --- |
| 发生的支出 | 145,000.00 | 410,000.00 |
| 减：计入当期损益 | 25,000.00 | 50,000.00 |
| **确认为资产** | **120,000.00** | **360,000.00** |
| 每月摊销 | 2,000.00 | 6,000.00 |
| 累计摊销 | 24,000.00 | 72,000.00 |
| **减值前账面价值** | **96,000.00** | **288,000.00** |

- 英文行名依次为 Costs incurred；Less: expensed；Recognised as an asset；Amortised per month；Amortised to date；Carrying amount before impairment。第 3、6 行加粗。

**表 2**（标题“减值测试” / “Impairment test”；列头 项目 / 金额；英文 Item / Amount）：

| 项目 | 金额 |
| --- | --- |
| 减值前账面价值合计 | 384,000.00 |
| 剩余对价 | 1,000,000.00 |
| 减：估计将要发生的成本 | 700,000.00 |
| **差额** | **300,000.00** |
| 减值损失 | 84,000.00 |
| **减值后账面价值** | **300,000.00** |

- 英文行名依次为 Total carrying amount；Consideration left；Less: costs to come；Difference；Impairment loss；Carrying amount after impairment。第 4、6 行加粗。
- 论断：`expedient = capitalised`（T 60 > 12）；`impairment = partial`（0 < 减值 84,000 < 合计 384,000）。

### 对照用例

只改所列字段，其余同样例；**每个用例由复算脚本逐值断言所列显示值与两个论断，并断言三条精确恒等式**（支出 = 计入当期损益 + 确认为资产；确认为资产 = 累计摊销 + 账面价值；减值后 = 合计 − 减值，有减值时减值后 = max(0, 差额)）。两张表全部 18 个值见复算输出。下表列表 2 与论断：

| # | 改动 | 合计 CA | 差额 | 减值 | 减值后 | 论断 |
| --- | --- | --- | --- | --- | --- | --- |
| 样例 | — | 384,000.00 | 300,000.00 | 84,000.00 | 300,000.00 | `capitalised` / `partial` |
| a | E 500,000 | 384,000.00 | 500,000.00 | 0.00 | 384,000.00 | `capitalised` / `none` |
| a′ | E 616,000 | 384,000.00 | 384,000.00 | 0.00 | 384,000.00 | `capitalised` / `none` |
| b | E 1,000,000 | 384,000.00 | 0.00 | 384,000.00 | 0.00 | `capitalised` / `full` |
| b′ | E 1,200,000 | 384,000.00 | −200,000.00 | 384,000.00 | 0.00 | `capitalised` / `full` |
| c | T 12，m 6 | 180,000.00 | 300,000.00 | 0.00 | 180,000.00 | `applied` / `none` |
| d | T 13 | 36,923.08 | 300,000.00 | 0.00 | 36,923.08 | `capitalised` / `none` |
| e | m 60（= T） | 0.00 | 300,000.00 | 0.00 | 0.00 | `capitalised` / `nothingToTest` |
| f | T 12，m 0，P1 0 | 0.00 | 300,000.00 | 0.00 | 0.00 | `applied` / `nothingToTest` |
| g | T 12，m 0，E 1,000,000 | 360,000.00 | 0.00 | 360,000.00 | 0.00 | `applied` / `full` |
| h | T 6，m 0 | 360,000.00 | 300,000.00 | 60,000.00 | 300,000.00 | `applied` / `partial` |
| z | m 0 | 480,000.00 | 300,000.00 | 180,000.00 | 300,000.00 | `capitalised` / `partial` |
| r1 | A1 0.01，A2 0，P1 0.01，P2 0，T 13，m 6，R 1，E 0 | 0.01 | 1.00 | 0.00 | 0.01 | `capitalised` / `none` |
| r2 | A1 0.02，A2 0，P1 0.02，P2 0，T 13，m 4，R 0.02，E 0 | 0.03 | 0.02 | 0.01 | 0.02 | `capitalised` / `partial` |
| w | 6 个金额都为 9,999,999.99（R 为 0），T 120，m 0 | 19,999,999.98 | −9,999,999.99 | 19,999,999.98 | 0.00 | `capitalised` / `full` |

- **样例与 a–h** 是 8 个论断组合的见证。**a′**：差额恰等于合计，不减值（边界）。**b**：剩余对价等于估计成本，全部减值；**b′**：差额为负，减值仍以合计为限。**c / d**：12 个月采用简化处理（取得一列计入当期损益 145,000.00，确认为资产 0.00），13 个月则资本化（每月摊销 9,230.77、27,692.31）。**e**：已摊销完，不需测试。**f**：简化处理且没有满足条件的履约成本，没有资产。**h**：6 个月，每月摊销 60,000.00。
- **舍入见证**：**r1**：两项账面价值精确都为 0.00538…，各显示 0.01，相加 0.02 与合计 0.01（精确 0.01077…）相差 0.01。**r2**：两项账面价值精确都为 0.01385…，各显示 0.01，相加 0.02 与合计 0.03（精确 0.02769…）相差 0.01；减值精确 0.00769… 显示 0.01，减值后 0.02，表 2 内“合计 − 减值 = 减值后”显示一致。两者都由脚注说明。
- **整组规则**：

| # | 改动 | 结果 |
| --- | --- | --- |
| x1 | m 61（> T 60） | `elapsed_exceeds_period` |
| x1′ | m 60（= T） | 不阻断（同 e） |
| x1″ | T 1，m 2 | `elapsed_exceeds_period` |
| x1‴ | T 12，m 120 | `elapsed_exceeds_period` |

### 宽度（390 px 通用规则，D1343 / D1344）

- **通用规则**（`design/tasks/S84.md:113`–`:114`）：390 px 下，**样例在中文与英文下，两张表都不得横向滚动**；**只有极值输入 w 允许表格在 `scroll-hint` 容器内横向滚动，页面本身不得溢出**；列头可在词间换行，值单元格 `nowrap`；项目列 8rem；不缩短行名、列头或文案，不改字号。写法照 FA-46 的 `packages/web/src/sales-with-right-of-return/sales-with-right-of-return.css`（值单元格 `nowrap` `:62`，项目列 8rem `:70`），每张表各在自己的 `.card.grid-wrap.scroll-hint` 中。
- 表 1 为 3 列（项目 + 2 个金额列），表 2 为 2 列。样例最宽值 12 字符（`1,000,000.00`）；w 最宽 13 字符（`19,999,999.98`、`−9,999,999.99`）。最长英文行名 “Carrying amount before impairment”。
- **首次推送前在 TL 授予的窗口内按 CI 字体量测**（S85 回顾行动项 3，`design/tasks/S85.md:104`）：临时把 `"Noto Sans SC"` 加到 `packages/web/src/theme/tokens.css:8` 的 `--font-sans` 最前，并以 `ERP_E2E_BROWSER_CHANNEL=chrome` 跑；量完即还原，**不提交**。PR 写出量测的提交号、本地量得的两张表宽度（样例中英、w 中英）与 CI 结果。
- **样例在任一字体下有表格横向滚动，即停下报 TL/PO**。不得预先压缩内边距（D1350、D1359 都是个案批准，见头部“先例只说明做法”）。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `core/src/contracts/contract-costs-claims.ts`） |
| --- | --- | --- |
| `expedient` | `applied` / `capitalised` | T ≤ 12 为 `applied`，否则 `capitalised` |
| `impairment` | `nothingToTest` / `none` / `partial` / `full` | 合计 CA = 0 为 `nothingToTest`；否则减值 = 0 为 `none`，减值 = CA 为 `full`，其余为 `partial`（精确值比较） |

随机段计数（4,000 组，种子 96）：`applied` × `full` 728 / `none` 543 / `nothingToTest` 289 / `partial` 152；`capitalised` × 887 / 609 / 41 / 299；整组规则 452。显示差都在 ±0.01 内：取得列“确认为资产 − 累计摊销 − 账面价值”−0.01 有 35 组；履约列 −0.01 有 172 组；“两项账面价值之和 − 合计”−0.01 有 228 组、+0.01 有 219 组；宽度越界 0 组。随机段只证明可达取值与界值。

### 三端措辞

- **说**：本页实际填入的 8 个值（事实句）；计入当期损益、确认为资产与累计摊销（方法句）；`expedient` 与 `impairment` 的 Claim 原文；收尾句；教学开关开时的 3 句原理。
- **不说**：本页 `NEVER` 清单（23 项）。“分录”；“一定”“保证”；“应当”“建议”（不替用户判断支出分类与估计）；“可变对价”“退货”“积分”（同章其他页）；“预计负债”（亏损合同不在本页）；“增值税”；“坏账”；“存货”（存货准则范围不在本页）。英文：`journal`、`guarantee`、`should`、`recommend`、`variable consideration`、`refund`、`loyalty`、`provision`、`vat`、`bad debt`、`inventory`（不分大小写）。
- **禁词检查覆盖回答全文**（S84 回顾行动项 3）：“回答全文”指 ✦ 回答的完整文字——开头句、事实句、方法句、两句论断、收尾句与教学开关开时的原理段，**不是页面全文**。页面上的禁词检查只覆盖两句论断（页面口径第 2 条的“存货”、第 5 条的“预计负债”、第 6 条的“增值税”不在其内），**两者分开断言**。复算脚本对 8 个组合 × 中英 × 回答全文（教学开），在最宽占位上检查 23 项清单为 0 处。

### Claim 渲染清单

句子在 `core/src/contracts/contract-costs-claim-text.ts`（照 `sales-with-right-of-return-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama96.py` 的 `EXPEDIENT_TEXT`、`IMPAIRMENT_TEXT`），实现须逐字一致。占位都取显示值；`{T}` 为月数，`{net}` 只在 `none` / `partial` 句出现，此时不为负：

| 句 | 中文 | 英文 |
| --- | --- | --- |
| expedient = applied | 摊销期 {T} 个月，不超过一年：增量取得成本 {A1} 采用简化处理，在发生时计入当期损益，不确认为资产。 | {T} months is a year or less: the incremental cost {A1} is expensed as incurred. |
| expedient = capitalised | 摊销期 {T} 个月，超过一年：增量取得成本 {A1} 确认为合同取得成本，每月摊销 {monA}。 | {T} months is over a year: the incremental cost {A1} is an asset, amortised {monA} a month. |
| impairment = nothingToTest | 减值前账面价值为 {CA}，不需要减值测试。 | The carrying amount is {CA}; there is nothing to test for impairment. |
| impairment = none | 减值前账面价值 {CA} 不高于剩余对价 {R} 减估计将要发生的成本 {E} 后的差额 {net}：不计提减值。 | The carrying amount {CA} does not exceed {R} less {E}, which is {net}: no impairment. |
| impairment = partial | 减值前账面价值 {CA} 高于剩余对价 {R} 减估计将要发生的成本 {E} 后的差额 {net}：计提减值 {imp}，减值后账面价值为 {after}。 | The carrying amount {CA} exceeds {R} less {E}, which is {net}: an impairment of {imp} leaves {after}. |
| impairment = full | 剩余对价 {R} 不超过估计将要发生的成本 {E}：减值前账面价值 {CA} 全部计提减值。 | Consideration left {R} does not exceed costs to come {E}: all of {CA} is impaired. |

- **方法句 METHOD**（回答中在事实句之后）：中文“计入当期损益 {XA} 与 {XP}；确认为合同取得成本 {capA}、合同履约成本 {capP}，累计摊销 {accA} 与 {accP}。”；英文“Expensed {XA} and {XP}; assets {capA} and {capP}, amortised so far {accA} and {accP}.”
- **收尾句**（回答最后一句）：中文“减值后合同成本账面价值合计 {after}。”；英文“After impairment the assets total {after}.”
- `full` 句不写差额：差额可为负（b′），写出来要解释符号；只写“剩余对价不超过估计成本”。
- 页面顺序：表 2 下依次为 `expedient` 句 → `impairment` 句 → 舍入脚注 → 固定说明（口径 7 条）。
- **舍入脚注**：键 `ccs.rounding`，始终显示，中英逐字照 `swr.rounding`（FAMA-94 “舍入脚注”）。

### 中英教学段

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 为取得合同发生的增量成本预期能够收回的，确认为合同取得成本；摊销期不超过一年的，可以在发生时计入当期损益。 | Incremental costs of obtaining a contract are an asset if expected to be recovered; with a period of a year or less they may be expensed. |
| 2 | 为履行合同发生的成本，与合同直接相关、增加了未来用于履约的资源且预期能够收回的，确认为合同履约成本。 | Costs to fulfil a contract are an asset if directly related, adding resources for future performance and expected to be recovered. |
| 3 | 两项资产按与相关收入确认相同的基础摊销；账面价值高于剩余对价减估计将要发生的成本的，超出部分计提减值。 | Both are amortised in line with the related revenue; any carrying amount above the consideration left less costs to come is impaired. |

### 结果 JSON 与 ✦ `contractCosts`

- **新范围** `contractCosts`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的 `gradualSupply`（注释 `:497`，`kind` `:499`）块之后，注释 `// FAMA-96 (D1361): FA-47's eight contract cost inputs; the server swaps in its schema.`（照 `:497`）。回答上限 1200 字符（`:512`）。
- **线上 `input`**：`core/src/contracts/contract-costs-schema.ts`，恰好 8 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误（n1–n10）→ 400，模型调用 0 次；整组规则 → 200 与 `invalid`（带规则码），模型调用 0 次（照 `packages/infra/test/http/ai-interpret-fa-s86-sales-with-right-of-return-rules.test.ts`）。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 19 键：18 个两位小数字符串 `costsIncurredToObtain`、`costsIncurredToFulfil`、`expensedToObtain`、`expensedToFulfil`、`assetToObtain`、`assetToFulfil`、`monthlyToObtain`、`monthlyToFulfil`、`amortisedToObtain`、`amortisedToFulfil`、`carryingToObtain`、`carryingToFulfil`、`carryingTotal`、`considerationLeft`、`costsToComeShown`（键名由实现者定，不得与 `input` 键重名）、`difference`（可带负号）、`impairmentLoss`、`carryingAfter`，与 `claims`（恰好 2 键 `expedient`、`impairment`）。8 个输入只在 `input` 中。
- **演示回答**：`infra/src/demo-ai-contract-costs.ts`，照 `packages/infra/src/demo-ai-sales-with-right-of-return.ts`：开头句逐字相同（`:17`）；中文句间不加分隔、英文一个空格（拼接 `:37`）；正文 = 开头句 + 事实句 + 方法句 + `expedient` Claim + `impairment` Claim + 收尾句；教学开关开时追加 `"\n\n" + 原理段`（`:24`–`:25`：“会计原理：” + 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句 + “ Nothing is posted.”）。
  - 事实句：中文“增量取得成本 {A1}，其他取得支出 {A2}；满足条件的履约成本 {P1}，其他履约支出 {P2}；摊销期 {T} 个月，已摊销 {m} 个月；剩余对价 {R}，估计将要发生的成本 {E}。”；英文“To obtain: incremental {A1}, other {A2}; to fulfil: qualifying {P1}, other {P2}; {T} months, {m} elapsed; consideration left {R}, costs to come {E}.”
  - 长度（中文 + 原理 / 英文 + 原理）：样例 **624** / **1,104**；a 596 / 1,081；c 588 / 1,058；e 530 / 1,034。全文见复算输出。
- **D990 结构上界**：8 个组合 × 中英 × 教学开关，每个占位取最宽：输入金额 `9,999,999.99`（12 字符）、算得金额 13 字符、月数 `120`（3）：**中文 515 / 中文 + 原理 686 / 英文 720 / 英文 + 原理 1,166**；最宽组合中英都是 `capitalised` / `partial`；上限 1200，**余量 34**。四个上界写成精确断言；**合法实测最大长度在最终 head 上产出**（S85 回顾行动项 4），在 PR 中与结构上界分列。措辞、开头句或原理段任何加长都须先重跑复算脚本；英文 + 原理超过 1200 即**停下报 PO**，不截断、不缩短措辞、不放宽上限。
- **D990 登记**：照 FA-46；新文件 `infra/test/support/demo-answer-cases-contract-costs.ts`（含本页 `NEVER` 清单）。搜索起点：样例、a–h、a′、b′、z、r1、r2、w、x1′；断言覆盖 8 个组合。
- **搜索文件**（`demo-answer-search-scopes.ts` 的 `splitSearchScopes`）：**本书不指定文件**。按 S85 回顾行动项 5（`design/tasks/S85.md:106`）：加入时取**最近两个** D1179 有效样本（`ci.yml` test shards，每个 shard Duration ≤ 360 s），选两次都耗时最少的文件；两样本结论不一致时取两次耗时之和最少者。② 也加入时，后加入者在先加入者合并后重看样本。按 D1356，12 s 是**报告线**：所进文件加入前已超 12 s，或加入后超 12 s，都写进 PR 并报 TL，由 TL 决定，不自行搬测试。PR 写出所进文件加入前后的有效 CI 耗时（run 链接）；不放入 `slower` 或 `slowest`。
- **登记**（只追加，在 `gradualSupply` 之后）：`core/src/contracts/ai-interpret-request.ts`（`:90`、`:202`、`:251`、`:441`–`:442` 各处的 `gradualSupply` 之后）、`core/src/application/ai-interpret-scopes/registry.ts`（`:143`、`:375`）、`request-scope.ts`（`:160`）、`calculator-instructions.ts`（`:75`、`:161`）、`contexts.ts`（`:125`）、`ai-interpret-scopes/index.ts`（`:125`、`:278`）、`core/src/application/index.ts`（`:173`）、`infra/src/demo-ai-interpret.ts`（`:255`）、`infra/test/support/demo-answer-cases.ts`（`:82`、`:178`）、`web/src/ai-interpret/interpret-labels-calculators.ts`（`:170`、`:259`）、`infra/test/support/demo-answer-search-scopes.ts`（导入 `:194`–`:196` 之后；论断函数 `:478`–`:480` 之后；用例列表 `:845`–`:846` 之后）。contracts 子路径 `contract-costs`、`-claims`、`-schema` 加在 gradual-supply 项之后：`packages/core/package.json:246`–`:247`、`packages/core/test/package-exports.test.ts:249`–`:250`、`scripts/check-boundaries-data.mjs:290`–`:291` 与 `:521`–`:522`。`docs/user/ai.md` 在 MA-44 行（`:128`）之后加一行（8 个 `input` 键、整组规则返回 200 与 `invalid`、与 FA-21/44/45/46 和 FA-24 的区别、范围总数）。

### 入口、状态与键盘

- **页面** `web/src/contract-costs/ContractCosts.tsx`（拆分照 `web/src/sales-with-right-of-return/`：页面、`-form`、`-inputs`、`-labels`、`-labels-en`、`-result`、`use-`、`.css`）。页面标题“合同取得成本与合同履约成本” / “Costs of obtaining and fulfilling a contract”。结果区标题 `ccs.results`“计算结果” / “Results”，`id="ccs-results"`（照 `swr.results`，`sales-with-right-of-return-labels.ts:41`、`-labels-en.ts:36`）。整组规则命中时不显示两张表，只显示 `ccs.rule.elapsed_exceeds_period`：“已摊销月数超过摊销期，先修改输入” / “Months amortised exceed the amortisation period; change the inputs”（句式照 `sales-with-right-of-return-labels.ts:40`、`-labels-en.ts:35`）。
- **✦ 入口**：共享骨架的 `InterpretButton`，在结果区标题旁；`aria-label` “解读合同成本” / “Interpret the contract costs”；阻断原因顺序 `ccs.pending` → 有结果无原因 → 整组规则 `ccs.outOfScope` → 点名第一个字段（`ccs.fixField` / `ccs.missingField`），由共享 `calculatorBlockedReason` 给出，**不手写 `disabled`**。`ccs.pending`、`outOfScope`、`fixField`、`missingField`、`stale`、`issue.*` 中英逐字照 `swr.*`。
- **让回答过时的入口**：8 个字段任一规范值或有效性变化；切换公司；载入样例或 `?sample=FA-47`；切换语言或教学开关（S59 共用表）。
- **异步事件表**：S59 共用表 a–i 逐行验收。a′ 行：A1 `120000` 改为 `120000.00` 或 `0120000` → 不过时；T `60` 改为 `060` → 不过时；R 改为 `1,000,000` → 过时（`invalid`）。合法修改：E 改为 1,000,000（b）→ `impairment` 变 `full`；T 改为 12、m 改为 6（c）→ `expedient` 变 `applied`；m 改为 61（x1）→ 整组规则，✦ 原因 `ccs.outOfScope`。第 i 行：有回答且面板打开时清空 E：✦ 仍可关闭（点击与 Esc 各一测试），焦点回 ✦，原因点名“估计将要发生的成本”。
- **Tab 顺序**：A1、A2、P1、P2、T、m、R、E、“载入教学样例 FA-47”、✦。
- **红绿主题**：负数只用 “−”，不用颜色区分；颜色只取主题变量；CSS 无字面色值。
- **菜单搜索别名**：不加（nav-search ±0）。
- **导航**：`packages/web/src/app/navigation.ts` 子组 `shell.nav.revenueTax`（`:120`–`:128`）中，`{ to: "/sales-with-right-of-return" }`（`:125`）之后、`"/deferred-tax"` 之前加 `{ to: "/contract-costs" }`。侧栏名 `shell.contractCosts`：“合同成本” / “Contract costs”（`packages/web/src/ui/labels.ts` 中文 `:92`、英文 `:266` 的 `shell.salesWithRightOfReturn` 之后）。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/sales-with-right-of-return"`（`:122`）之后加 `"/contract-costs"`；含义“带回形针的合同页与向下台阶 = 合同成本逐期摊销”。路径由实现者设计，**PR 中核对 `icons.tsx` 与 `design/tasks/UI-23-evidence/nav-icons.json` 无相同路径、无相同含义**（文件、凭证类图标须形状可辨）。`nav-icons.json` 在 sales-with-right-of-return 项（`:284` 起）之后、deferred-tax（`:288`）之前同步加键；UI-23 映射表在末行（`design/tasks/UI-23-site-and-nav-icons.md:176`，序号 127）之后加序号 128，计数行 `:178` 改为菜单项 111、共 128 项（② 也合并后按实际值）。16 px 下难辨即停下报 PO。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-94；清空的字段改为 E。
- **窄屏**：390 px，中、英各一次，用样例、w 与 n3。量测：项目列 ≥ 8rem、英文每个单词恰 1 个矩形（最长字段标签 “Amortisation period (months)”，最长行名 “Carrying amount before impairment”）、值单元格 1 个矩形、**样例中英两张表都无横向滚动；w 只在 `scroll-hint` 容器内横向滚动**、`document.documentElement.scrollWidth ≤ 390`；n3 的阻断原因在 ✦ `title` 与页面说明一致；x1 的规则说明与 ✦ 原因一致；两句论断与舍入脚注不横向溢出。先在窗口内本地按 Noto Sans SC 量一次，再以 CI 为准；PR 附量测值与提交号。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-fa47-gui.slow.test.ts`（照 `textbook-sample-fa46-gui.slow.test.ts`），**中文 / 红与英文 / 绿各一个用例**：
  1. 生成教学公司，公司页样例目录 FA 节“收入”组的 FA-47 行（FA-46 之后）“打开”；落在 `#/contract-costs`，8 个字段已填，地址里没有 `sample`。
  2. 表 1 六行、表 2 六行与样例逐值相符；`capitalised`、`partial` 的本语言句子；舍入脚注可见。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开：面板依次有隐私摘要、“演示 AI”徽标与回答；回答以本语言引用 **384,000.00、300,000.00、84,000.00、2,000.00**，含方法句、两句 Claim 原文与收尾句；教学开时有原理段，关时没有；Esc 关闭，焦点回 ✦。
  4. **改变论断**：E 改为 `1000000`（b）→ 减值 384,000.00，`impairment` 变 `full`；再开 ✦，回答引用 **384,000.00** 与“全部计提减值” / “all of”。再载入样例后 T 改为 `12`、m 改为 `6`（c）→ `expedient` 变 `applied`；再开 ✦，回答引用 **145,000.00** 与 **180,000.00**。
  5. **整组规则阻断**：再载入样例后 m 改为 `61`（x1）：两张表消失，显示规则说明；✦ 在 Tab 序列中，`aria-disabled="true"`，`title` 为“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret`。
  6. **点名字段**：m 改回后清空 R → 原因点名“剩余对价”；补回后 T 改为 `60.5`（n3）→ 原因“先修正“摊销期（月）”。”，字段下方为整数提示。
  7. 每步 `expectInView` 与 `expectNoOverflow`。
- **FA 走查 GUI 用例**：`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`。新增 `infra/test/support/textbook-walkthrough-fa47.ts`（照 `textbook-walkthrough-fa46.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa46` 导出（`:56`）之后导出 `walkFa47`；新建用例 **`walkthrough-fa-12`**，标题 “FA-47, FA-2”，放在 `walkthrough-fa-11`（`:194` 起）之后；把 `fillFa2`（`:198`）移入新用例，`walkthrough-fa-11` 标题改为 “FA-46”（D1134，每个用例远低于 60 s）；文件头 FAMA-94 说明（`:33`）之后加一行 FAMA-96 说明。文件超过 250 行时照 Backlog 43 的做法拆出第二个文件，停下先报 TL。步骤（只用键盘）：打开 FA-47 → 核对两张表 → ✦ 回答 → E 改 1,000,000（b）→ 再载入并改 T 12、m 6（c）→ 再载入并改 m 61（x1）→ 再载入并清空 E。390 px 矩阵：w 中文 / 绿、w 英文 / 红、样例与 n3 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**：`ai-interpret-fa-s87-contract-costs.test.ts` 与 `-rules.test.ts`（照 FA-46 两个文件）：样例、a–h、a′、b′、z、r1、r2、w 得到完整回答且只含对应取值的说法；x1、x1″、x1‴ → 200 与 `invalid`，模型调用 0 次；n1–n10 → 400，模型调用 0 次；隐私断言。
- **场景测试**：`infra/test/scenarios/textbook/fa47-contract-costs.test.ts`（照 `fa46-sales-with-right-of-return.test.ts`）：样例两张表 18 个值与全部对照用例。

### 检索表与计数（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `5c2e5a22` |
| --- | --- | --- | --- |
| T1 / T2 | 见“选题检索” | 没有已有实现 | 候选行 / 0 / 0；head 上只多出本项文件与文档新行 |
| P3 | `git grep -n -I -e "toHaveLength(90)" -e "样例共 90" -e "90 行" <rev> -- packages docs/user scripts` | 样例数 +1 | PR 逐条回应 |
| P3′ | `git grep -n -I -e "toHaveLength(114)" <rev> -- packages/infra/test` | 范围数 +1 | **17 行**（见 rebase 自查） |
| P4 | `git grep -n -I -e "sales-with-right-of-return" -e "deferred-tax" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录、导航、图标位置 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-46" -e "FA-37" <rev> -- packages/infra/test` | 顺序串、路由表、分组表、来源表、FA 走查 | PR 逐文件回应 |
| P6 | `git grep -n -I -e "function blockedReason" -e "function answeredKey" -e "function Workspace" <rev> -- packages/core/src/contracts/contract-costs* packages/web/src/contract-costs` | 不新增骨架函数 | head 上 0 行 |

| 计数 | `5c2e5a22` | 只有本项合并 | ①② 都合并 | 位置 / 命令 |
| --- | --- | --- | --- | --- |
| 样例 | 90（FA 46） | 91（FA 47） | **92** | `packages/infra/test/http/demo-textbook.test.ts:207` |
| FA 分组数 | 29 | **29** | 29 | `demo-textbook.test.ts:286` `["FA", 46, 29]` → `["FA", 47, 29]` |
| ✦ 范围 | 114 | 115 | **116** | `git --no-pager grep -c "kind: z.literal(" <rev> -- packages/core/src/contracts/ai-interpret.ts` |
| 导航 | 110 | 111 | **112** | `git --no-pager grep -c "{ to: " <rev> -- packages/web/src/app/navigation.ts` |
| 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"FA-47"` 加在 `"MA-44"` 之后、`"FA-37"`（`:284`）之前；② 的 MA-45 排在 FA-47 之后。顺序串 `demo-textbook.test.ts:75` 由 “… FA-46 MA-44 FA-37” 改为 “… FA-46 MA-44 FA-47 FA-37”（② 也合并后 “… FA-46 MA-44 FA-47 MA-45 FA-37”）。
  - `references` 写 `{ book: "cpa-kuaiji", chapters: ["收入"] }`（同 FA-46），加入已有组“收入”，排在 FA-46 之后：分组表 `demo-textbook.test.ts:237` 改为 `["FA", "收入", ["FA-21", "FA-44", "FA-45", "FA-46", "FA-47"]]`；组名与位置以 `textbookSampleGroups` 实际输出为准，不符停下报 PO。
  - 路由表（`demo-textbook.test.ts:190`–`:191`）末行之后加 `["FA-47", "/contract-costs"]`；来源表（`:524`–`:525`）末行之后加 `["FA-47", "/contract-costs", "/contract", "FAMA-96"]`（第三列取路由首段，照 FA-46 行）。
  - 路由联合 `catalogue.ts` 在 `"/sales-with-right-of-return"`（`:170`，联合末项）之后加 `"/contract-costs"`（分号移到新末项），注释 `// FAMA-96 (D1361): FA-47 joins group 收入 after FA-46.`；`contracts/demo-textbook.ts` 在 `"/sales-with-right-of-return"`（`:171`）之后同样追加。**`catalogue-fa.ts` 只本项改**：样例导入在 fa46（`:49`）之后、fa37（`:50`）之前，figures 导入在 fa46（`:87`）之后，条目在 FA-46 条目（`:323`–`:327`）之后、FA-37 条目（`:328` 起）之前；`textbook/index.ts` 在 FA-46 块（`:905`–`:918`）之后、`:919` 之前。
  - `routes.ts`（`:67` 之后）、`lazy-pages.ts`（SalesWithRightOfReturn `:208` 所在块之后）、`packages/web/test/App.test.tsx`（导航序列 `shell.salesWithRightOfReturn` `:523` 之后）、`packages/web/test/app-route-table-baseline.ts`（路由块 `:244`–`:246` 之后，注释 `// FAMA-96 (D1361): appended after sales-with-right-of-return.`；导航块 `:942` 所在块之后）。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateContractCosts(" -e "contractCostsClaims(" <head> -- packages/web/src packages/core/src/contracts/contract-costs*` 及输出：页面结果所有者只调用一次计算函数；`contractCostsClaims(` 在 `packages/web/src` 中 0 处。

## AI 能力在界面上的体现

逐项为验收标准（S87 “✦ AI 在界面上的体现”）：

1. **入口**：侧栏“财务会计专题” → “收入、所得税与坏账” → “合同成本”（附退货条款的销售之后、递延所得税之前），结果区标题“计算结果”旁的“✦ 解读合同成本”。公司页样例目录 FA-47 行可直达（`?sample=FA-47`）。（验收 #9）
2. **阻断时可聚焦、可读原因**：8 个字段有效且已摊销月数不超过摊销期时可按。整组规则命中时原因为“不在本页范围，先修改输入”，页面同时显示规则说明；字段问题点名第一个出问题的字段（D1280 ②）。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面说明（E2E 步骤 5、6；验收 #7）。
3. **隐私摘要**：面板顶部“发送给 AI：… / 不发送：…”，与 ✦ 披露的 `summary` 中英逐字同步（D1358 的写法）。本页 `summary` 为“发送给 AI：发送所填的取得与履约支出、摊销期、已摊销月数、剩余对价与估计成本，以及本页计算结果” / “Sent to AI: the costs to obtain and fulfil, amortisation months, months amortised, consideration left and costs to come, and this page's results”；“不发送”照 FA-46（公司名称、科目余额、凭证、台账数据与样例编号）。（验收 #5、#9）
4. **演示 AI 标记与回答**：“演示 AI”徽标；回答先念实际填的 8 个值，再给方法句、简化处理句、减值句与收尾句（样例全文见复算输出）；教学开关开时追加 3 句原理，关时不显示。
5. **服务端**：按输入重算，只回白名单 19 键；整组规则 200 + `invalid`，模型调用 0 次；字段错误 400，模型调用 0 次；回答中的数值与页面逐项一致，禁词检查覆盖回答全文。（验收 #4、#5、#6）
6. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `contract-costs-claim-text.ts` 的同一组句子（规则 31），判定只在 `-claims.ts`。

## 可读性

**可读性是评审项**（D1343 / D1346 的写法）：评审者逐字对照本书检查字段标签与组名、两张表的标题、行名与列头、论断句、舍入脚注、规则说明与口径 7 条（中英各一遍），并**查看最终 head 上的截图（中文 / 红、英文 / 绿）**；不一致即为评审意见，不是 nit。

### 界面可读性（验收 #16）

1. **不截断**：页面标题、三个字段组标题、8 个字段标签、两张表的标题、列头与行名、论断句、脚注、规则说明、阻断说明、样例按钮、✦ 都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面不溢出；**样例中英两张表无横向滚动，只有 w 在 `scroll-hint` 容器内滚动**。
2. **在视口内**：1440 × 900 下，面板标题、✦、表 2“减值后账面价值”行用 `expectInView` 断言；样例与 b 各一次。
3. **中英、红绿**：四种组合各一张截图（样例，面板打开），另附 b、c、x1 各一张；**全部在最终 head 上拍**；PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/contract-costs` 为 0 行。
4. **答案长度**：结构上界英文 + 原理 1,166 ≤ 1200（余量 34）；合法实测最大值在最终 head 上产出。
5. **键盘**：Tab 依次到达 8 个字段、样例按钮、✦；Esc 后焦点回 ✦。
6. **行名逐字一致**：两张表中英行名与列头与“样例 FA-47”逐字一致，扣减行写“减：计入当期损益” / “Less: expensed”与“减：估计将要发生的成本” / “Less: costs to come”；组件测试逐行断言。
7. **文案出处**：PR 列出每个中英标签所在 `-labels.ts` / `-labels-en.ts` 的 `path:line`（`ccs.*` 与 `shell.contractCosts`）。

### 代码可读性（验收 #17）

照 FAMA-94“代码可读性”：函数 ≤ 80 行、嵌套 ≤ 3 层；新文件 ≤ 250 行（figures 另立 `figures-fa47.ts`）；计算、论断、句子、字段、schema 分文件；**测试文件 ≤ 250 行**，按 FA-46 实测预计超 200 行的（HTTP 主文件与 `-rules`、字段组件测试、页面主测试、`-races`、`-state`、`-state-paths`）开工即拆；注释行 ≤ 100 列（Backlog 48-4 的教训）。共享骨架只导入（P6 为 0 行）；舍入与格式化复用 `roundedUnits`、`fixed`、`hundredths`（`packages/core/src/contracts/job-costing-field-rule.ts:6`）；命名前缀 `contractCosts` / `ContractCosts`，文件 `contract-costs*`，键 `ccs.`，id `ccs-`；常量只定义一次（12 个月的简化处理界限只在 `-calc.ts` 定义）；论断与规则只用 bigint / 精确分数（PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round|Number\(" <head> -- packages/core/src/contracts/contract-costs*` 为 0 行）。热点文件只追加。

## 冲突域

- **专属文件**：页面 `web/src/contract-costs/`；契约 `core/src/contracts/contract-costs*.ts`（主文件、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/contract-costs.ts` 与 `ai-interpret-scopes/contract-costs.ts`；演示 `infra/src/demo-ai-contract-costs.ts`；标签 `web/src/ai-interpret/interpret-labels-contract-costs.ts`；样例 `core/src/textbook/fa47-contract-costs.ts`、`-contrasts.ts`、`figures-fa47.ts`；各测试与支持文件（`*contract-costs*`、`*fa47*`）。
- **共用文件**（只追加，与 ② 同一批）：上文“登记”“目录位置与分组”“导航”“菜单图标”各条；`scripts/test-shard-weights.json` 末尾（`5c2e5a22` 上最后一键 `packages/web/test/gradual-supply-inputs.test.tsx` 之后；D821）。用户文档：`docs/user/teaching-samples.md` 计数行（`:118` 之后加 FA-47 行）、目录行数说明（`:145` 之后）、表格 MA-44 行（`:241`）之后；`docs/user/ui-guide.md:251` 之后；`docs/user/ai.md:128` 之后；`docs/user/ledger.md` 在“附有销售退回条款的销售（FA-46，S86）”节（`:430`–`:440`）之后、`## 成本结转过账`（`:441`）之前加 `## 合同取得成本与合同履约成本（FA-47，S87）`，写入口、输入、整组规则、教学样例与对照（a、b、c、d、e、x1），并写与 FA-21/44/45/46、FA-24 亏损合同的区别。逐行检查句末不被截断。
- **与 S87 ② 并行**：两项导航不在同一子组、图标插入点不同、走查文件不同；`catalogue-fa.ts` 只本项改、`catalogue-ma.ts` 只 ② 改；都不加迁移。共用文件只有追加冲突，**后合并者 rebase**：保持登记顺序 `gradualSupply` → `contractCosts` → `unequalLifeProjects`，目录顺序 “… FA-46 MA-44 FA-47 MA-45 FA-37”。
- **与 S87 ③ 并行**：Backlog 48 只改 FA-46、MA-44、MA-43 的注释、测试与证据，与本项目录不相交；`test-shard-weights.json` 各自追加，后合并者 rebase。
- **rebase 自查清单**（S84 回顾行动项 1、6，`design/tasks/S84.md:180`）：PR 正文“rebase 自查”一节逐条写结果。
  1. **接缝逐文件对比**：解决冲突后，对每个共用文件跑 `git diff <新 base> -- <文件>`，检查本项与对方追加块相接处没有丢行（`}`、`],`、`];`、`},`、注释行）、没有重复行。高危接缝：`demo-answer-search-scopes.ts` 的导入、论断函数、用例列表与 `splitSearchScopes`，`ai-interpret.ts` 与 `ai-interpret-request.ts` 的 schema 块，`check-boundaries-data.mjs` 两处，`test-shard-weights.json` 末尾的逗号。
  2. **计数不信 git 的静默合并**：①② 都会把 114 改为 115，git 会静默合并成 115。**后合并者**在 rebase 后跑 `git grep -n -e "toHaveLength(" -e "th interpret scope" -e "样例共" -e "行样例目录" -e "菜单项" <head> -- packages docs/user design/tasks/UI-23-site-and-nav-icons.md`，逐条按实际值改写（①② 都合并后范围 116、样例 92、导航 112）。
  3. **`toHaveLength(114)` 17 处**（都在 `packages/infra/test/http/`）：`ai-interpret-fa-s77-lessor-lease.test.ts:114`、`ai-interpret-fa-s79-business-combination.test.ts:118`、`ai-interpret-fa-s80-fair-value-measurement.test.ts:123`、`ai-interpret-fa-s81-defined-benefit-plan.test.ts:128`、`ai-interpret-fa-s82-equity-method-transition.test.ts:115`、`ai-interpret-fa-s83-sale-leaseback.test.ts:44`、`ai-interpret-fa-s84-variable-consideration.test.ts:47`、`ai-interpret-fa-s85-customer-loyalty-points.test.ts:50`、`ai-interpret-fa-s86-sales-with-right-of-return.test.ts:51`、`ai-interpret-ma-s78-lease-or-buy.test.ts:106`、`ai-interpret-ma-s78-option-valuation.test.ts:116`、`ai-interpret-ma-s79-short-term-financing.test.ts:108`、`ai-interpret-ma-s79-sustainable-growth.test.ts:101`、`ai-interpret-ma-s80-portfolio-risk.test.ts:100`、`ai-interpret-ma-s81-convertible-bond.test.ts:112`、`ai-interpret-ma-s82-project-sensitivity.test.ts:128`、`ai-interpret-ma-s83-managerial-statement-analysis.test.ts:123`。改为实际值（只有本项 115，①② 都合并 116）。
  4. **带序号或 “right after” 的已有标题与注释**：开工时 `git grep -n -e "th interpret scope" -e "right after gradualSupply" -e "right after FA-46" <rev> -- packages` 逐条核对仍成立，不改。
  5. **本项新写**：HTTP 标题 “contractCosts is the 115th interpret scope, right after gradualSupply”，断言 `kinds[114]`、`kinds[113]`；② 排在本项之后，② 先合并时本项序号不变，② 的测试写 “right after contractCosts”。core 测试 `contract-costs-interpret.test.ts` 标题写 “right after gradualSupply”；E2E 文件头写 “in FA's group 收入 right after FA-46”；FA 走查的 fa-11 标题与文件头一行按“FA 走查 GUI 用例”同步。
  6. **计数行**：`demo-textbook.test.ts:207`、`:237`、`:286`；`teaching-samples.md` 新计数行；UI-23 计数行 `:178`。
- **不改**：FA-21、FA-44、FA-45、FA-46、FA-24 页面与契约；`web/src/ai-interpret/` 共用代码（除追加登记）；`management/calculator-results.tsx` 与 `calculator-page.ts`；`theme/tokens.css`（量测改动不提交）；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例两张表 18 个值与全部对照用例逐值相符；随机性质测试（固定种子）断言三条精确恒等式，显示差至多 0.01，宽度在界内 | 契约单测 |
| 2 | **字段**：n1–n10 与合法、越界边界；先 trim 再查长度；整数字段提示 `ccs.issue.whole`；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：x1、x1′、x1″、x1‴；唯一判定在 `-claims.ts`，精确值；8 个组合各有见证；12 / 13 个月（c、d）与差额恰等于合计（a′）边界正确 | 契约单测 |
| 4 | **三端措辞**：只含“说”；**禁词检查覆盖回答全文，页面论断检查只覆盖论断句，两者分开断言**；Claim 清单、方法句、事实句、收尾句与脚注中英逐字同复算脚本 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后 115 项（①② 都合并后 116），P3′ 17 行同步；严格 8 键；字段错误 → 400、整组规则 → 200 与 `invalid`，模型调用 0 次；`result` 白名单 19 键；隐私断言；隐私摘要与 `summary` 逐字同步 | HTTP 测试、组件测试 |
| 6 | **D990**：8 个组合；四个上界精确断言（515 / 686 / 720 / 1,166）；合法实测最大长度在最终 head 上产出并分列；搜索文件按最近两个 D1179 有效样本选，PR 写出加入前后 CI 耗时，超 12 s 报 TL | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、第 i 行；Tab 顺序；6 个 `decimal`、2 个 `numeric`；✦ 阻断顺序由共享骨架给出，无手写 `disabled`；P6 为 0 行 | 组件测试、PR 正文 |
| 8 | **换公司重置**：共享骨架内的 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ 入口与 AI 解读**（“AI 能力在界面上的体现”1–6）：可见 ✦（Tab 可达、Enter 打开）；隐私摘要、演示 AI 徽标、回答、教学原理段随开关出现与消失；样例回答引用 384,000.00、300,000.00、84,000.00、2,000.00；步骤 4 改输入后论断与回答随之变化；步骤 5、6 阻断可见；中文 / 红、英文 / 绿两个教学样例 E2E 用例全部通过 | CI 链接 |
| 10 | **教材共享面**：样例、分组、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；T1/T2、P3–P6 逐条回应；rebase 自查清单 6 条逐条核对 | 契约测试、PR 正文 |
| 11 | **导航、图标**：子组新增一项；图标在 `icons.tsx` 与 `nav-icons.json` 一致且不重复（UI-23 t1）；nav-search ±0 | App 测试、UI-23 测试 |
| 12 | **FA 走查 GUI 用例**：`walkthrough-fa-12` 步骤与 390 px 矩阵在 CI 通过；单个用例 < 60 s | CI 链接 |
| 13 | **390 px 通用规则**（D1343 / D1344）与 D1253 自查：样例中英两张表无横向滚动，w 只在 `scroll-hint` 内滚动、页面不溢出；首次推送前在窗口内按 Noto Sans SC 量测，附量测提交号与 CI 量测值；未经 TL 批准不改内边距 | PR 正文、CI 链接 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；FA-21、FA-44、FA-45、FA-46 路由 ±0 | bundle 报告 |
| 15 | **独立 QA**：走查样例与 a、a′、b、b′、c、d、e、f、h、r1、r2、w、x1、n3；“合同取得成本”“合同履约成本”“增量成本”“剩余对价”说法与教材一致；与同章收入页、FA-24 亏损合同不混淆；舍入差能从口径第 7 条与脚注理解；侧栏新图标浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 7 条**；评审者逐字对照本书并查看最终 head 上的中文 / 红、英文 / 绿截图（评审项） | 慢测、组件测试、PR 截图、评审 |
| 17 | **代码可读性**；测试文件 ≤ 250 行；注释行 ≤ 100 列 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②）；PR 首次推送即带“## AC / DoD”与“rebase 自查” | PR 正文 |

## 性能·预算

- **性能**：纯计算，常数次乘除；解读请求服务端 < 50 ms（不含 AI）。
- **预算**（D1324）：首屏 gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B；154,700 B 硬上限与 D1076 ④ 不变。其余额度同 FA-46（FAMA-94“性能·预算”）；共享骨架按 `copyPerImporter` 复制进本页 route，已含在 route 额度内。

  | 项 | 预算 |
  | --- | --- |
  | 首屏 gzip / 原始 | ≤ +200 B / ≤ +600 B |
  | route `ContractCosts.tsx` | ≤ +49,152 B |
  | chunk | ≤ +10,240 B |
  | `assets/ContractCosts.css` | ≤ +700 B |
  | `Companies.tsx`（route、chunk） | ≤ +32 B |
  | `interpret-panel.tsx`（route、chunk） | ≤ +450 B（超出报 TL） |
  | FA-21、FA-44、FA-45、FA-46 路由、nav-search、其余 | ±0 |

- **预算串**：

  ```text
  --first-screen +200 --first-screen-raw +600 --route src/contract-costs/ContractCosts.tsx=+49152 --chunk src/contract-costs/ContractCosts.tsx=+10240 --chunk assets/ContractCosts.css=+700 --route src/companies/Companies.tsx=+32 --chunk src/companies/Companies.tsx=+32 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  先不带预算跑一次读出准确键，再带预算跑；两次 run 链接贴进 PR。后合并者 rebase 后重跑。**实测超过任一项、已有路由非零或出现未列出的新 chunk，即停下报 PO**（interpret-panel 报 TL）；不缩短文字、不压缩图标来凑预算。
- **基线命令**（开工与提交前；须在 TL 授予的窗口内，Demo 窗口内只跑非 Vitest 项）：`npm run typecheck`、`node scripts/slot/preflight.mjs --root .`、`npm run check`、`node scripts/gen-decisions-index.mjs --check`；测试用 `npm run test:changed`；新测试文件在 `scripts/test-shard-weights.json` 末尾登记（`node scripts/ci.ts weights-check`）。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

- 脚本与输出：[`FAMA-96-evidence/recompute-fama96.py`](FAMA-96-evidence/recompute-fama96.py) 与 `recompute-fama96.out.txt`，与本书同一 PR 入库。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，运行 `python recompute-fama96.py > recompute-fama96.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；种子 `random.Random(96)`；末行 `ALL MATCH`。只用标准库与 `fractions`。
- 输出覆盖：样例两张表 18 个值；见证 a–h、a′、b′、z、r1、r2、w 的论断与所列值，每个用例断言三条精确恒等式；8 个组合各有见证；舍入差的说明；整组规则 x1–x1‴ 与 x1′；字段错误 n1–n10 与边界；w 宽度；随机段 4,000 组的 8 个组合与规则计数、3 种显示差分布、宽度越界 0；D990 四格上界、`NEVER` 对回答全文的检查、样例与 a、c、e 的回答长度与全文。显示值、计数、上界都由 `check()` 锁定。
- 开发者的单测须独立实现，不复制脚本；措辞若改，同步改脚本并重跑。

## 不在范围

- 判断支出是否为增量成本、履约成本是否满足三个条件（用户分类）；属于存货、固定资产、无形资产准则范围的履约成本；
- 按产出或投入比例摊销；预计续约导致的摊销期判断；摊销期中途变更；
- 两项资产间分配减值；减值转回；亏损合同的预计负债；
- 增值税；生成凭证、过账；
- FA-21、FA-44、FA-45、FA-46、FA-24 页面与契约；共享骨架（只导入）；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1361 | FAMA-96 FA-47 合同取得成本与合同履约成本：资本化、摊销与减值测试（S87 ①）（TL 分配编号；题目由 D1360 定，设计由 PO 决定，随本书 PR 评审）：<br>① **范围**：用户把支出分为增量取得成本、其他取得支出、满足条件的履约成本、其他履约支出，页面算计入当期损益与确认为资产的部分、按月直线摊销、测试日账面价值，并对两项资产合并做一次减值测试；只计算，不过账；不含增值税；资格判断由用户完成，页面口径写明标准；与同章收入页（FA-21/44/45/46）、FA-24 亏损合同划清界线；路由 `/contract-costs`，✦ 范围 `contractCosts`，键前缀 `ccs.`，id 前缀 `ccs-`，导航在“收入、所得税与坏账”子组附退货条款的销售之后，侧栏名“合同成本” / “Contract costs”，图标“带回形针的合同页与向下台阶”（D1292 ③，路径由实现者设计并核对不重复）；样例 FA-47（A1 120,000；A2 25,000；P1 360,000；P2 50,000；T 60；m 12；R 1,000,000；E 700,000；资产 120,000 / 360,000，每月摊销 2,000 / 6,000，账面价值合计 384,000，差额 300,000，减值 84,000，减值后 300,000，`capitalised` / `partial`），加入 FA 节已有组“收入”（FA-46 之后），FA 组数仍为 29；只有本项合并时样例 91、范围 115、导航 111，与 S87 ② 都合并后 92 / 116 / 112；不加迁移；<br>② **字段**：8 个，均必填；6 个金额 0.00–9,999,999.99 为不带符号的两位小数；摊销期 1–120、已摊销月数 0–120 为整数；写法照 FA-46；<br>③ **计算**：摊销期 ≤ 12 个月时增量取得成本采用简化处理（固定采用，只对取得成本）；两项资产同一摊销期按月直线摊销；减值 = max(0, 合计 − max(0, 剩余对价 − 估计成本))，不分配、不转回；bigint / 精确分数，每个显示值只舍入一次（半分远离零），同列显示差至多 0.01（见证 r1、r2），固定脚注说明；负数用 “−”，不用颜色；<br>④ **整组规则**：仅 `elapsed_exceeds_period`（m > T），200 与 `invalid`，模型调用 0 次；<br>⑤ **论断**：`expedient`（`applied` / `capitalised`）与 `impairment`（`nothingToTest` / `none` / `partial` / `full`，精确值判定），8 个组合各有见证；<br>⑥ **登记顺序** `gradualSupply` → `contractCosts` → S87 ②；目录顺序 “… FA-46 MA-44 FA-47 MA-45 FA-37”；`catalogue-fa.ts` 只本项改；后合并者 rebase 后逐文件对比接缝、`git grep` 全部计数（含 17 处 `toHaveLength(114)`）按实际值改写；搜索文件按 S85 行动项 5 取最近两个 D1179 有效样本选，12 s 为报告线（D1356），PR 写出加入前后耗时；<br>⑦ **页面**：只用共享骨架（D1349）；表 1 三列六行、表 2 两列六行；390 px 通用规则（D1343 / D1344），首次推送前在窗口内按 Noto Sans SC 量测；样例滚动即停下报 TL/PO，先例（D1350、D1359）只说明做法，不代替批准；<br>⑧ **D990**：结构上界 中 515 / 中 + 原理 686 / 英 720 / 英 + 原理 1,166，余量 34；禁词 23 项覆盖回答全文，页面论断检查只覆盖论断句；合法实测最大值在最终 head 上产出；超过即停下报 PO；<br>⑨ **✦ 在界面上的体现**逐项写入验收（入口、可聚焦的阻断原因、隐私摘要与 `summary` 同步、演示 AI 徽标、教学原理段、服务端白名单 19 键与 `invalid`）；<br>⑩ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B；route ≤ +49,152 B、chunk ≤ +10,240 B、CSS ≤ +700 B、Companies ≤ +32 B、interpret-panel ≤ +450 B（超出报 TL），其余 ±0；<br>⑪ 独立 QA 需要；D1253 ①② 都适用；可读性为评审项（逐字对照本书，最终 head 上的截图中文 / 红、英文 / 绿）；教学样例 E2E 中文 / 红、英文 / 绿各一；FA 走查新建 `walkthrough-fa-12`（D1134），FA-2 移入其中；权重新键按 D821 追加；测试文件 ≤ 250 行，注释行 ≤ 100 列；PR 首次推送即带“## AC / DoD”与“rebase 自查” | 场景 | 本书；`FAMA-96-evidence/`；D1360（S87）；TL 分配；D1349（BL-45）；FAMA-94（D1352，FA-46）；FAMA-41（D1103，FA-21）；FAMA-48（D1141，FA-24）；D1343；D1344；D1356；D1358；D1179；D1324；D1292 ③；D990；D1253；D1134；D821；D685 |
