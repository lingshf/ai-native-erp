# FAMA-84 职工薪酬：设定受益计划（FA-41）

- 来源：[S81](S81.md) 有序 Backlog ①；设计决定 **D1326**（TL 分配编号；设计 PO 提议，随本书 PR 评审）。样例号 FA-41；任务书号 FAMA-84（FAMA-83 为 S80 ② MA-38）。
- **排期**：一个开发位，与 ② FAMA-85 可转换债券筹资（MA-39，D1327）并行；③ [首屏原始增量判定](S81-first-screen-raw-budget.md)（D1324）按 TL 裁定先于页面项合并。冲突域见下。
- 基线：main `034e646`（`034e64641527d580f28f6a831b19414ec320fb63`）。凡描述现有代码的句子都附该基线上核对过的 `path:line`（规则 18）。**开工与 rebase 时须在实际 base 上重核全部行号**；不符时停下报 PO。
- **开工条件**：本书 PR 已合并。首屏按 D1324 计（gzip Δ ≤ +200 B **且**原始 Δ ≤ +600 B），不设余量门槛。
- 只计算，不过账，不加迁移（D685；迁移仍为 039）。独立 QA：**需要**（新页面、新样例、新解读范围）。
- 规则 1–39 与 [S65 DoD](S65.md#dod开发任务书共用逐条勾选后才能请求合并) 适用，包括 D1223 ②③④、D1228、D1230、D1231 与 D1253 ①②（两项真实 Chrome 自查**都适用**）。本地只用 `npm run test:local` 或 `test:changed`；GUI 与 slow 测试只在 CI 跑，或先向 TL 申请。Demo 窗口内不在本地跑任何 Vitest（规则 16）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FAMA-84-defined-benefit-plan.md` @ `<main 上的提交>`”（规则 22）。
- 样例按钮统一措辞：“载入教学样例 FA-41” / “Load teaching sample FA-41”。
- **结构照 [FAMA-82](FAMA-82-fair-value-measurement.md)**（FA-40 公允价值计量，`packages/web/src/fair-value-measurement/`，已合并）。**凡本文没写的做法，一律照 FAMA-82 的对应小节与实现**：字段规范化、20 字符规则、隐私断言、状态与异步事件表、规则 28 布局、D990 登记方式、三端措辞验收、复算脚本入库、bundle 取证、PR 正文写法、教学样例 E2E 与走查写法。✦ 原因与样例深链**直接用** `packages/web/src/management/calculator-page.ts` 的 `firstFieldReason`（`:20`）与 `useSampleDeepLink`（`:35`）（D1298），用法照 `packages/web/src/fair-value-measurement/FairValueMeasurement.tsx:65`–`:73`。
- **登记顺序**：`portfolioRisk` 是 `034e646` 上各登记处的末项；本项一律追加在它之后。② MA-39（键 `convertibleBond`，见 FAMA-85）追加在本项之后；② 先合并时，本项 rebase 后插在 `portfolioRisk` 与 ② 的键之间，使最终顺序固定为 `portfolioRisk`、`definedBenefitPlan`、②。
- **与已有计算器的主要不同**：
  - **8 个金额字段**（含折现率），按“期初”“本期发生”“期末（精算与估值结果）”三个字段组排列。
  - 结果区三张表：设定受益义务的变动、计划资产的变动、净负债的变动（损益与其他综合收益）。
  - **两条整组规则**：`benefits_exceed_balance`（支付的福利超过支付前余额）与 `plan_surplus`（计划资产超过义务，形成净资产，需要资产上限，不在范围）。
  - **两处舍入**：只有利息费用与利息收入各按分四舍五入（half up），其余全为分的整数加减。
  - 一个论断 `remeasurement`，3 个取值（`loss` / `gain` / `none`）全部可达。
  - **不开新组**：FA-41 加入已有 FA 组“职工薪酬”（与 FA-37 同组），FA 组数仍为 29。

## 来由

- **难点**：CPA《会计》“职工薪酬”章的设定受益计划（离职后福利）。学生常错在五处：
  1. 把净利息按义务与资产分别“计入损益与其他综合收益”：净利息 = 利息费用 − 利息收入，整体计入当期损益；
  2. 计划资产的利息收入用实际回报率计算：应按**折现率**乘期初计划资产公允价值，实际回报与之差额才是重新计量；
  3. 把精算利得或损失计入当期损益：重新计量计入**其他综合收益**，且以后**不得转入损益**；
  4. 忘记支付的福利同时减少义务与计划资产（对净负债无影响），或把缴存额当作费用：缴存额只减少净负债；
  5. 以为期末义务增加就是精算损失：先算出“预计期末义务”（期初 + 服务成本 + 利息费用 − 支付的福利），精算确定的期末数与之之差才是精算利得或损失（样例中义务增加 150，其中精算损失只有 40）。
- **现状缺口**（`034e646` 上实跑）：
  - FA-37 任务书 `design/tasks/FA-37-employee-compensation.md:231` 把设定受益计划列为不在范围（D1300 ④）；本项补这一缺口。
  - P1：`git grep -n -I -e "defined-benefit" -e "definedBenefit" -e "DefinedBenefit" -e '"dbp\.' 034e646 -- packages scripts docs/user` 为 0 行；`git grep -n -I -w -e "FA-41" -e "fa41" -e "FAMA-84" 034e646 -- packages scripts docs/user` 为 0 行；`git grep -n -I -e "dbp-" 034e646 -- packages` 为 0 行。没有已有实现，新标识符、路由、文案键前缀与样例号未被占用。
  - P1′：`git grep -n -I -e "设定受益" -e "设定提存" -e "精算" -e "defined benefit" -e "actuarial" -e "离职后福利" 034e646 -- packages scripts docs/user` 为 **0 行**。没有计算离职后福利的页面。
  - P2：✦ 范围 102 个（`git --no-pager grep -c "kind: z.literal(" 034e646 -- packages/core/src/contracts/ai-interpret.ts`），导航 98 个入口（`git --no-pager grep -c "{ to: " 034e646 -- packages/web/src/app/navigation.ts`），样例 78 个（`packages/infra/test/http/demo-textbook.test.ts:195`）。
- **与已有页面的区别**：FA-37（账簿样例，`demo-textbook.test.ts:185` 路由 `/journals`）过账短期职工薪酬，没有计算器页面；本页只算设定受益计划一个期间的损益、其他综合收益与期末净负债，不过账。两者不共用代码，本项不改 FA-37。

## 设计

### 口径（页面固定说明）

1. 本页计算一项设定受益计划在一个会计期间的变动；期末设定受益义务现值由精算给出，期末计划资产公允价值由估值给出，都作为输入。
2. 净负债 = 设定受益义务现值 − 计划资产公允价值。
3. 利息费用 = 期初义务 × 折现率；利息收入 = 期初计划资产 × 折现率；净利息 = 利息费用 − 利息收入。两项利息各按分四舍五入；为简化，期中缴存与支付不计息。
4. 当期服务成本与净利息计入当期损益；精算利得或损失、计划资产回报扣除利息收入后的部分属于重新计量，计入其他综合收益，以后不转入损益。
5. 支付的福利由计划资产支付，同时减少义务与计划资产；缴存额增加计划资产。
6. 不涉及过去服务成本、结算利得或损失、资产上限（计划资产超过义务时停下）和精算假设本身的测算。

- 只计算，不读账，不生成凭证。

### 输入（8 个字段，都必填）

| 键 | 字段 | 中文标签 | 英文标签 | 范围 |
| --- | --- | --- | --- | --- |
| DBO0 | `openingObligation` | 期初设定受益义务现值 | Opening defined benefit obligation | 0–999,999,999.99 |
| A0 | `openingAssets` | 期初计划资产公允价值 | Opening fair value of plan assets | 0–999,999,999.99 |
| r | `discountRate` | 折现率（%） | Discount rate (%) | 0.00–100.00 |
| SC | `currentServiceCost` | 当期服务成本 | Current service cost | 0–999,999,999.99 |
| C | `contributions` | 向计划缴存的金额 | Contributions to the plan | 0–999,999,999.99 |
| B | `benefitsPaid` | 计划支付的福利 | Benefits paid by the plan | 0–999,999,999.99 |
| DBO1 | `closingObligation` | 期末设定受益义务现值（精算） | Closing defined benefit obligation (actuarial) | 0.01–999,999,999.99 |
| A1 | `closingAssets` | 期末计划资产公允价值 | Closing fair value of plan assets | 0–999,999,999.99 |

- 字段组：“期初” / “Opening”（DBO0、A0、r）；“本期发生” / “During the period”（SC、C、B）；“期末（精算与估值结果）” / “Closing (actuarial and valuation results)”（DBO1、A1）。
- 都最多 2 位小数；折现率以百分数填写，内部存为万分之一（`5.00` → 500）；先 trim 再查长度（20 字符规则）；`-0` 为 `invalid`；字段规范化照 FAMA-82。
- **整组规则**（处理照 FAMA-82 的 `net_not_positive`；**只在 8 个字段都有效时判定**，有字段问题时只报字段问题；按下列顺序取第一条）：
  1. `benefits_exceed_balance`：B > DBO0 + SC + IC，或 B > A0 + II + C（即支付的福利超过义务或计划资产在支付前的余额）；规则文案“支付的福利不能超过义务或计划资产在支付前的余额，先修改输入” / “Benefits paid cannot exceed the obligation or the plan assets before payment; change the inputs”。
  2. `plan_surplus`：A0 > DBO0 或 A1 > DBO1（形成净资产，需要资产上限测试）；规则文案“计划资产超过设定受益义务时形成净资产，需要资产上限测试，不在本页范围，先修改输入” / “Plan assets above the obligation make a net asset, which needs the asset ceiling and is outside this page; change the inputs”。
  - 违反时 `{ status: "invalid", issues: [{ path: [], code: <规则> }] }`；页面结果区只显示规则文案。资产恰等于义务（净负债 0）不违反（见对照 d′、e2′）。

### 计算

金额以分表示，整数运算；折现率以万分之一表示。**只有 IC、II 两处舍入**（各自 half up 到分，两个因子都非负）。

| 符号 | 项目 | 公式 |
| --- | --- | --- |
| IC | 利息费用 | round(DBO0 × r) |
| II | 利息收入 | round(A0 × r) |
| NI | 净利息 | IC − II |
| PL | 计入当期损益 | SC + NI |
| EO | 预计期末义务 | DBO0 + SC + IC − B |
| AGL | 精算损失（利得为负） | DBO1 − EO |
| EA | 预计期末计划资产 | A0 + II + C − B |
| RA | 计划资产回报扣除利息收入（低于为负） | A1 − EA |
| OCI | 计入其他综合收益的重新计量（利得为正） | RA − AGL |
| NL0、NL1 | 期初、期末净负债 | DBO0 − A0、DBO1 − A1 |

- **表内成立的关系**（契约单测与性质测试断言）：NL1 = NL0 + PL − OCI − C；OCI 与 B 无关；NL0 ≥ 0、NL1 ≥ 0、NI ≥ 0（整组规则保证）；NI 与 round(NL0 × r) 最多差 0.01（两次舍入所致，口径第 3 条已说明分别计算）。

### 样例 FA-41

输入：期初义务 1,000、期初计划资产 800、折现率 5%；当期服务成本 120、缴存 100、支付福利 60；期末义务（精算）1,150、期末计划资产 870。

| 设定受益义务 | 金额 | 计划资产 | 金额 |
| --- | --- | --- | --- |
| 期初 | 1,000.00 | 期初公允价值 | 800.00 |
| 加：当期服务成本 | 120.00 | 加：利息收入 | 40.00 |
| 加：利息费用 | 50.00 | 加：缴存额 | 100.00 |
| 减：支付的福利 | 60.00 | 减：支付的福利 | 60.00 |
| 预计期末 | 1,110.00 | 预计期末 | 880.00 |
| 期末（精算） | 1,150.00 | 期末公允价值 | 870.00 |
| 精算损失 | **40.00** | 回报扣除利息收入 | **−10.00** |

计入当期损益 **130.00**（服务成本 120.00 + 净利息 10.00 = 利息费用 50.00 − 利息收入 40.00）；计入其他综合收益 **−50.00**（损失 50.00 = 精算损失 40.00 + 资产回报少于利息收入 10.00）；净负债 200.00 → **280.00**（200 + 130 + 50 − 100）。论断 `remeasurement = loss`。

### 对照用例

除注明外同样例。数字全部来自复算输出。

| # | 改动 | 结果 | 论断 / 规则 |
| --- | --- | --- | --- |
| a | A1 930 | RA 50.00；OCI +10.00；NL1 220.00（PL 仍 130.00） | `gain` |
| b | A1 920 | RA 40.00 = AGL；OCI 0.00；NL1 230.00 | `none` |
| c | DBO1 1,050 | AGL −60.00（精算利得）；OCI +50.00；NL1 180.00 | `gain` |
| d | A1 1,200 | A1 > DBO1 | 整组规则 `plan_surplus` |
| d′ | A1 1,150 | NL1 0.00；RA 270.00；OCI +230.00 | `gain` |
| e | B 941 | 计划资产支付前 940.00 < 941 | 整组规则 `benefits_exceed_balance` |
| e′ | B 940 | EA 0.00；AGL 920.00；RA 870.00；OCI −50.00（与 B 无关）；NL1 280.00 | `loss` |
| e2 | A0 1,000、C 500、B 1,171 | 义务支付前 1,170.00 < 1,171 | 整组规则 `benefits_exceed_balance` |
| e2′ | A0 1,000、C 500、B 1,170 | IC = II = 50.00；NI 0.00；PL 120.00；EO 0.00；AGL 1,150.00；RA 490.00；OCI −660.00；NL0 0.00；NL1 280.00 | `loss` |
| f | r 0 | IC = II = NI = 0.00；PL 120.00；AGL 90.00；RA 30.00；OCI −60.00 | `loss` |
| g | A0 1,000.01 | A0 > DBO0 | 整组规则 `plan_surplus` |
| h | DBO0 1,000.10 | IC 50.01（50.005 进位）；NI 10.01；PL 130.01；AGL 39.89；OCI −49.89；NL0 200.10 | `loss` |
| w1 | DBO0 = SC = 999,999,999.99，r 100，DBO1 0.01，其余 0 | IC 999,999,999.99；PL 1,999,999,999.98；AGL **−2,999,999,999.96**；OCI 2,999,999,999.96；NL1 0.01 | `gain` |
| w2 | DBO0 = A0 = C = DBO1 = 999,999,999.99，r 100，其余 0 | IC = II = 999,999,999.99；NI 0.00；RA **−2,999,999,999.97**；AGL −999,999,999.99；OCI −1,999,999,999.98；NL1 999,999,999.99 | `loss` |
| n1 | r = `100.01` | `discountRate` 超出范围 | — |
| n2 | DBO1 = `0` | `closingObligation` 超出范围 | — |
| n3 | A1 = `870元` | `closingAssets` 格式错误（✦ 点名“期末计划资产公允价值”） | — |
| n4 | SC 清空 | `currentServiceCost` 的 `required`（✦ 点名“当期服务成本”） | — |

- **3 个取值的见证**：样例（`loss`）、a（`gain`）、b（`none`）。
- **边界**：a / b（OCI 为 +10 与 0）、d / d′（A1 超过与等于 DBO1）、e / e′（资产侧支付前余额超过 0.01 与恰好用尽）、e2 / e2′（义务侧同理）、g（A0 超过 DBO0 0.01）、h（利息 half up）各有固定用例。

### 宽度

- 合法值最宽 **17 字符**（`-2,999,999,999.96`、`-2,999,999,999.97`）：w1、w2；输入最宽 14 字符（`999,999,999.99`）。复算随机段 20,000 组（种子 84）：净负债为负 0 行，净利息为负 0 行，净负债恒等式不成立 0 行，OCI 依赖 B 0 行；随机值最宽 10 字符。
- 规则 28 布局与窄屏量测按 17 字符验证；三张结果表都为 2 列（项目、金额），在 390 px 下按 17 字符验证。

### 论断清单

| 论断 | 取值 | 判定（唯一在 `defined-benefit-plan-claims.ts`） |
| --- | --- | --- |
| `remeasurement` | `loss` | OCI < 0 |
| | `gain` | OCI > 0 |
| | `none` | OCI = 0 |

随机段计数：`loss` 6,300；`gain` 5,941；`none` 609（约 5% 的行强制使 OCI 为 0，以保证可达）；整组规则 `benefits_exceed_balance` 3,901、`plan_surplus` 3,249（不计算）。

### 三端措辞

- **说**：本页实际填入的 8 个数；计入当期损益的金额及其组成（服务成本、净利息、利息费用、利息收入）；期末净负债；`remeasurement` 论断（Claim 原文，含精算利得或损失与资产回报两部分的方向和金额）；教学开关开时的 3 句原理。
- **不说**（演示回答、AI 指令都禁止；本页 `NEVER` 清单）：设定提存计划；资产上限与净资产；过去服务成本、计划修改、缩减与结算；精算假设（死亡率、离职率、薪酬增长率）是否合理；折现率应取哪种债券收益率；会计分录与过账；税务影响；对缴存金额或计划设计的建议。

### Claim 渲染清单

句子在 `defined-benefit-plan-claim-text.ts`（照 `fair-value-measurement-claim-text.ts`）。下表即复算 D990 段计长度的原文（`recompute-fama84.py` 的 `CLAIM`、`OBLIGATION`、`ASSETS`），实现须逐字一致。金额都用 `demoAmount` 同款格式，**取绝对值**，方向由措辞表达（回答中不出现负号）。

| 取值 | 中文 | 英文 |
| --- | --- | --- |
| loss | 重新计量为损失 {OCI}，计入其他综合收益，以后不转入损益：{OB}，{AS}。 | Remeasurements are a loss of {OCI}, in other comprehensive income and never reclassified: {OB}; {AS}. |
| gain | 重新计量为利得 {OCI}，计入其他综合收益，以后不转入损益：{OB}，{AS}。 | Remeasurements are a gain of {OCI}, in other comprehensive income and never reclassified: {OB}; {AS}. |
| none | 重新计量合计为 0.00，其他综合收益不变：{OB}，{AS}。 | Remeasurements net to 0.00, so other comprehensive income is unchanged: {OB}; {AS}. |

`{OB}` 按 AGL 的符号取（{X} = |AGL|）：

| AGL | 中文 | 英文 |
| --- | --- | --- |
| > 0 | 义务的精算损失 {X} | an actuarial loss of {X} on the obligation |
| < 0 | 义务的精算利得 {X} | an actuarial gain of {X} on the obligation |
| = 0 | 义务没有精算利得或损失 | no actuarial gain or loss on the obligation |

`{AS}` 按 RA 的符号取（{X} = |RA|）：

| RA | 中文 | 英文 |
| --- | --- | --- |
| > 0 | 计划资产回报比利息收入多 {X} | plan assets returned {X} more than interest income |
| < 0 | 计划资产回报比利息收入少 {X} | plan assets returned {X} less than interest income |
| = 0 | 计划资产回报等于利息收入 | plan assets returned exactly interest income |

占位：{OCI} 为 |OCI|。

### 中英教学段

教学开关开时追加，3 句，逐句同义：

| # | 中文 | 英文 |
| --- | --- | --- |
| 1 | 设定受益计划的净负债等于设定受益义务现值减计划资产公允价值。 | The net defined benefit liability is the present value of the obligation less the fair value of plan assets. |
| 2 | 当期服务成本与净利息（期初净负债乘以折现率，即利息费用减利息收入）计入当期损益。 | Service cost and net interest (the opening net liability times the discount rate) go to profit or loss. |
| 3 | 精算利得或损失与计划资产回报扣除利息收入后的部分属于重新计量，计入其他综合收益，以后不得转入损益。 | Actuarial gains and losses and the return on plan assets excluding interest income are remeasurements, in other comprehensive income and never reclassified. |

### 结果 JSON 与 ✦ `definedBenefitPlan`

- **新范围** `definedBenefitPlan`：追加在 `packages/core/src/contracts/ai-interpret.ts` 的末项 `portfolioRisk`（`:437`–`:441`，`]);` 在 `:442`）之后，注释 `// FAMA-84 (D1326): FA-41's eight defined benefit plan inputs; the server swaps in its schema.`。本项单独合并后 `kind: z.literal(` **103** 项，①② 都合并后 104。回答上限 1200 字符。
- **线上 `input`**：`core/src/contracts/defined-benefit-plan-schema.ts`，恰好 8 键的严格对象，值都是字符串。多键、少键、附带 `result`、字段错误 → 400，模型调用 0 次；整组规则 → 200 与 `invalid`，模型调用 0 次。
- **AI 上下文** = `{ scope, teaching, language, input, result }`。`result` 白名单恰好 12 键：`interestCost`、`interestIncome`、`netInterest`、`profitOrLoss`、`expectedObligation`、`actuarialLoss`、`expectedAssets`、`returnExcludingInterest`、`otherComprehensiveIncome`、`openingNetLiability`、`closingNetLiability`（都为 `fixed(cents, 2)` 字符串，负数带 `-`，`packages/core/src/contracts/exact-decimal.ts:14`–`:20`）与 `claims`（恰好 1 键 `remeasurement`）。8 个输入只在 `input` 中。
- **演示回答**（`infra/src/demo-ai-defined-benefit-plan.ts`，照 `demo-ai-fair-value-measurement.ts`）：开头句同 FA-40（`packages/infra/src/demo-ai-fair-value-measurement.ts:16`–`:19`）；正文 = 事实句 + 结果句 + `remeasurement` 的 Claim；中文直接相接、英文以空格相接（照同文件 `separator`，`:50`）；教学开关开时追加 `"\n\n" + 原理段`。金额用 `demoAmount`（`packages/infra/src/demo-ai-variance.ts:29`–`:34`，负数用 U+2212；本页回答只用绝对值，故不出现负号）。
  - 事实句：中文“义务期初 {DBO0}、期末 {DBO1}；计划资产期初 {A0}、期末 {A1}；折现率 {R}%；当期服务成本 {SC}；缴存额 {C}；支付的福利 {B}。”；英文“Obligation {DBO0} to {DBO1}; plan assets {A0} to {A1}; discount rate {R}%; service cost {SC}; contributions {C}; benefits paid {B}.”（{R} 两位小数，如 `5.00`）。
  - 结果句：中文“计入当期损益 {PL}：服务成本 {SC} 加净利息 {NI}（利息费用 {IC} 减利息收入 {II}）；期末净负债 {NL1}。”；英文“Profit or loss bears {PL}: service cost {SC} plus net interest {NI} ({IC} interest cost less {II} interest income); closing net liability {NL1}.”
  - 原理段：“会计原理：” + 教学段 3 句 + “本页只计算，不记账。” / “Accounting principles: ” + 3 句（空格相接）+ “ Nothing is posted.”（照 FA-40，同文件 `:53`–`:56`）。
  - 样例（教学开 · 中文 **403** 字符；英文 + 原理 **986** 字符）；a（中文 + 原理 403；英文 + 原理 986）。全文见复算输出 `== answers` 段。
- **D990**：
  - 登记照 FA-40；新文件 `demo-answer-cases-defined-benefit-plan.ts`（照 `demo-answer-cases-fair-value-measurement.ts`，含本页 `NEVER` 清单）。搜索起点：样例、a、b、c、d′、e′、e2′、f、h、w1、w2；断言覆盖 3 个取值与 `{OB}`、`{AS}` 各 3 种措辞。
  - **结构上界**：3 个取值 × AGL 3 种符号 × RA 3 种符号 × 中英 × 教学开关；8 个输入取 `999,999,999.99`、{R} 取 `100.00`、{PL} 取 16 字符（`1,999,999,999.98`）、{NI}/{IC}/{II}/{NL1} 取 14 字符、{OCI} 与两个 {X} 都取 16 字符（`3,999,999,999.96`，宽于任一合法值的绝对值）：中文 408 / 中文 + 原理 544 / 英文 714 / **英文 + 原理 1,127**；中英最宽取值都是 `loss`（与 `gain` 等长）；上限 1200，**余量 73**。四个上界写成精确断言。合法实测最大长度在 PR 中与结构上界分列。
  - 余量只有 73：措辞、开头句或原理段任何加长都必须先重跑复算脚本；英文 + 原理超过 1200 即停下报 PO，不得截断回答或放宽上限。
- **登记**（都在 `portfolioRisk` 的对应行之后追加；开工时在实际 base 上重验）：

  | 文件 | `034e646` 上 `portfolioRisk` 末项所在行 |
  | --- | --- |
  | `packages/core/src/contracts/ai-interpret-request.ts` | 导入 `:80`、swap 注释 `:227`、联合 `:383` |
  | `packages/core/src/application/ai-interpret-scopes/calculator-instructions.ts` | `:63`、`:137` |
  | `packages/core/src/application/ai-interpret-scopes/registry.ts` | `:131`、`:351` |
  | `packages/core/src/application/ai-interpret-scopes/request-scope.ts` | `:148`（`;` 移到新行） |
  | `packages/core/src/application/ai-interpret-scopes/contexts.ts` | `:113` |
  | `packages/core/src/application/ai-interpret-scopes/index.ts` | `:113`、`:254`（`;` 移到新行） |
  | `packages/core/src/application/index.ts` | `:161` |
  | `packages/infra/src/demo-ai-interpret.ts` | 导入 `:92`、分派 `:230` |
  | `packages/web/src/ai-interpret/interpret-labels-calculators.ts` | `:68`、`:146`、`:223` |
  | `packages/infra/test/support/demo-answer-cases.ts` | 导入 `:70`、展开 `:154` |
  | `packages/infra/test/support/demo-answer-search-scopes.ts` | 导入 `:158`–`:160`、论断函数 `:363`–`:367` 之后、条目 `:636`–`:639` 之后（`];` 在 `:640`）；`slow` 清单（`"portfolioRisk"` 在 `:695`）按规则 37 实测决定 |
  | `docs/user/ai.md` | 投资组合行 `:116` 之后加一行（写明整组规则的 200 与 `invalid`；8 个 `input` 键）；范围总数写合并时实测值 |

  contracts 子路径三处登记，各在 portfolio-risk 之后：`packages/core/package.json`（`:213`–`:215`）、`scripts/check-boundaries-data.mjs`（`:257`–`:259` 与 `:456`–`:458`）、`packages/core/test/package-exports.test.ts`（`:216`–`:218`）；新子路径为 `defined-benefit-plan`、`defined-benefit-plan-claims`、`defined-benefit-plan-schema`。

### 入口、状态与键盘（规则 5、11、13、20、24、26、28）

- **页面** `web/src/defined-benefit-plan/DefinedBenefitPlan.tsx`（文件拆分照 `web/src/fair-value-measurement/`：`-form`、`-inputs`、`-result`、`-labels`、`-labels-en`、`use-defined-benefit-plan`、`.css`）。结果区标题用 `dbp.results`“计算结果” / “Results”，`id="dbp-results"`（D1313 ②：`dbp` 是单个词、不含连字符，`packages/web/test/results-heading.test.ts:29` 的 `/^[a-z]+$/` 过滤后守护测试才会检查其键与文字；写法照 `FairValueMeasurement.tsx:103`、`:105`）。结果区：
  1. 表“设定受益义务” / “Defined benefit obligation”（项目 / 金额），7 行：期初 / Opening；当期服务成本 / Current service cost；利息费用 / Interest cost；支付的福利 / Benefits paid；预计期末 / Expected closing；期末（精算） / Closing (actuarial)；精算损失（利得为负） / Actuarial loss (gain negative)。
  2. 表“计划资产” / “Plan assets”，7 行：期初公允价值 / Opening fair value；利息收入 / Interest income；缴存额 / Contributions；支付的福利 / Benefits paid；预计期末 / Expected closing；期末公允价值 / Closing fair value；回报扣除利息收入（低于为负） / Return excluding interest income (shortfall negative)。
  3. 表“净负债的变动” / “Net liability”，7 行：期初净负债 / Opening net liability；当期服务成本 / Current service cost；净利息 / Net interest；计入当期损益 / Profit or loss；计入其他综合收益（利得为正） / Other comprehensive income (gain positive)；缴存额 / Contributions；期末净负债 / Closing net liability。
  4. 表下 `remeasurement` 论断句，再是固定说明（口径 6 条）。整组规则违反时结果区只显示规则文案。
- **✦ 入口**：一个 `InterpretButton`，在结果区标题旁；`aria-label` 为“解读设定受益计划” / “Interpret the defined benefit plan”；`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。阻断用共享 `blocked=` 传原因，**不手写 `disabled`**。原因顺序（照 `FairValueMeasurement.tsx:65`–`:73`）：

  ```text
  dbp.pending（解读中） → 有结果则无原因 → 整组规则违反则 dbp.outOfScope → firstFieldReason(state, t, "dbp")（dbp.fixField / dbp.missingField）
  ```

  `dbp.pending`、`dbp.outOfScope`、`dbp.fixField`、`dbp.missingField` 的中英文逐字照 FA-40 的 `fvm.*` 同名键（`packages/web/src/fair-value-measurement/fair-value-measurement-labels.ts:33`–`:36`、`-labels-en.ts:28`–`:31`）；`dbp.results` 照 `fvm.results`（同两文件 `:43`、`:40`）。
- **换公司重置**：共享 `useResetOnCompanyChange`；自有延迟加载往返用例 `packages/web/test/defined-benefit-plan-loading.test.tsx`（照 `fair-value-measurement-loading.test.tsx`）。
- **让回答过时的入口**：8 个字段中任一值的规范值或有效性变化；切换公司；载入样例或 `?sample=FA-41`；切换语言或教学开关按 S59 共用表。除此之外不得有别的入口。
- **异步事件表**：S59 共用表 a–i 逐行验收。业务键 = 公司 + 8 个字段的有效性 + 有效字段的规范值（D1280 ③）。
  - **a′ 行**：A1 由 `870` 改为 `870.001` → 过时（`invalid`）；改为 `870.0` 或 `0870` → 不过时。
  - **合法修改**：A1 改为 930（a）→ 计划资产表、净负债表随之变化，论断句换成 `gain` 的本语言句子；A1 改为 920（b）→ `none`。
  - **整组规则**：载入样例后 A1 改为 1,200（d）→ 结果区只显示 `plan_surplus` 文案，✦ `blocked`、原因 `dbp.outOfScope`；再改为 1,150（d′）→ 恢复计算。面板打开时发生则面板随即关闭（D1273 ②），焦点回 ✦。
  - **第 i 行**：有回答且面板打开时清空 SC：✦ 仍可关闭（点击与 Esc 各一个测试），关闭后焦点回 ✦，且为 `blocked`，原因点名“当期服务成本”。
- **Tab 顺序**：DBO0、A0、r、SC、C、B、DBO1、A1、“载入教学样例 FA-41”、✦，由组件测试断言。
- **输入方式**：8 个字段都为 `inputMode="decimal"`，由组件测试逐字段断言。
- **规则 28 布局**：照 FA-40；值列按 17 字符验证。
- **红绿主题**：负数照全站金额规则显示；损失与利得不靠颜色区分，只用行标签与论断句文字；颜色只取主题变量。
- **菜单搜索别名**：不加；nav-search ±0。
- **菜单图标**：按 D1292 ③，`packages/web/src/app/icons.tsx` 在 `"/share-based-payment"`（`:102`–`:103`）之后加 `"/defined-benefit-plan"`，路径（“盾牌里一个人”：盾牌外形，中间一个圆形人头与肩线，表示为职工退休后提供保障）：

  ```text
  M12 3l7 3v6c0 4-3 7-7 9c-4-2-7-5-7-9V6zM12 8a2 2 0 1 1 0 4a2 2 0 1 1 0-4M9 16c1-2 5-2 6 0
  ```

  89 字符（≤ 90）。`git grep -n -e "M12 3l7 3" 034e646 -- packages/web/src/app/icons.tsx design/tasks/UI-23-evidence/nav-icons.json` 为 0 行，未与已有图标重复。`design/tasks/UI-23-evidence/nav-icons.json` 在 `"/share-based-payment"`（`:236`–`:239`）之后同步加该键（`meaning`：“盾牌里一个人 = 为职工离职后提供的设定受益保障”），否则 UI-23 的 t1 失败；[UI-23](UI-23-site-and-nav-icons.md) 映射表末行（`:164`）之后追加一行并注明“FAMA-84 追加”，计数行（`:166`）同步改写（与 ② 都追加时后合并者 rebase）。与“奖章”“人加硬币”不同在盾牌外形；若实现者或 QA 认为不易辨认，停下报 PO 换图，不自行改。

### D1253 自查（两项都适用）

- **往返**：照 FAMA-82“D1253 自查”的冷路径与已加载路径；清空的字段改为 SC。
- **窄屏**：390 px，中、英各一次，用 w1、w2 与 n3（A1 = `870元`）。量测项照 FAMA-82：三张表项目列每格 ≥ 8rem、英文每个单词恰 1 个矩形（最长行标签 “Return excluding interest income (shortfall negative)”，最长字段标签 “Closing defined benefit obligation (actuarial)”）、最宽值单元格（17 字符）1 个矩形且 `scrollWidth ≤ clientWidth`、`document.documentElement.scrollWidth ≤ 390`；n3 量阻断原因“先修正“期末计划资产公允价值”。”在 ✦ `title` 与页面说明中一致。PR 附量测值。

### 端到端场景

- **教学样例 E2E**（验收 #9）：新慢测 `packages/infra/test/http/textbook-sample-fa41-gui.slow.test.ts`（照 `textbook-sample-fa40-gui.slow.test.ts`），中文 / 红与英文 / 绿各一个用例：
  1. 生成教学公司后进公司页，样例目录 FA 节“职工薪酬”组的 FA-41 行（在 FA-37 行之前）“打开”；落在 `#/defined-benefit-plan`，8 个字段已填好，地址里已没有 `sample`。
  2. 三张表与样例逐值相符；计入当期损益 130.00、计入其他综合收益 −50.00、期末净负债 280.00；论断句为 `loss` 的本语言句子。
  3. ✦ 可见、可聚焦、`aria-disabled` 不为 `true`；Enter 打开面板：回答以本语言引用 **130.00、10.00、50.00、40.00、280.00**，含 Claim 原文（损失 50.00、精算损失 40.00、少 10.00）；Esc 关闭，焦点回 ✦。
  4. **改变论断**：A1 改为 930（a）：RA 50.00、OCI 10.00、期末净负债 220.00，论断句换成 `gain`；再开 ✦，回答引用 **10.00、50.00、220.00** 与“利得”/“gain”。A1 改为 920（b）：`none` 的本语言句子。
  5. **可见的阻断**：A1 改为 1,200（d）：结果区只显示 `plan_surplus` 文案，✦ `aria-disabled="true"`，`title` 为本语言的“不在本页范围，先修改输入”；点击与 Enter 都不发 `/ai/interpret` 请求。再清空 SC：原因变为“还缺“当期服务成本”……”。
  6. 每步 `expectInView`（`packages/infra/test/support/ai-interpret-layout.ts:58`）与 `expectNoOverflow`（`:77`）。
- **GUI 走查慢测**（`packages/infra/test/http/textbook-walkthrough-fa-gui.slow.test.ts`）：新增 `infra/test/support/textbook-walkthrough-fa41.ts`（照 `textbook-walkthrough-fa40.ts`），在 `textbook-walkthrough-samples.ts` 的 `walkFa40` 导出（`:50`）之后导出 `walkFa41`；按文件头规则（`:5`–`:6`），在用例 `walkthrough-fa-7`（`:155`）中 `walkFa40` 调用（`:161`）之后、`fillFa2`（`:162`）之前调用，并把用例标题串（`:155`）改为 “FA-38, FA-39, FA-40, FA-41, FA-2”；文件头 FAMA-82 说明（`:25`–`:27`）之后加一行 FAMA-84 说明。**该用例超过 60 s**（看最近一次 Full 的实测）时按 D1134 拆出第八个用例并补一行拆分说明。步骤（只用键盘）：打开 FA-41 → 核对三张表 → ✦ 回答 → A1 改为 930（a）→ A1 改为 920（b）→ A1 改为 1,200（d，整组规则）→ 清空 SC。390 px 矩阵：w1 中文 / 绿、w2 英文 / 红、n3 中英各一次。金额比较按 D1228 调用 `money()`。
- **HTTP 端到端**（`infra/test/http/ai-interpret-fa-s81-defined-benefit-plan.test.ts`，照 `ai-interpret-fa-s80-fair-value-measurement.test.ts`）：样例、a、b、c、d′、e′、e2′、f、h 得到完整回答且只含对应取值的说法；d、e、e2、g → 200 与 `invalid`，模型调用 0 次；n1–n4 → 400，模型调用均 0 次；隐私断言同文件。
- **场景测试**：`infra/test/scenarios/textbook/fa41-defined-benefit-plan.test.ts`，照 `fa40-fair-value-measurement.test.ts`：样例、a、b 的完整计算与论断。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `034e646` 计数 |
| --- | --- | --- | --- |
| P1 | 见“现状缺口”P1 的三条命令 | 没有已有实现 | 0 / 0 / 0 |
| P1′ | 见“现状缺口”P1′ | 相近功能（FA-37 短期职工薪酬）；本项加入实现后逐条分类 | 0（PR 在 head 上重跑并分类） |
| P3 | `git grep -n -I -e "toHaveLength(78)" -e "样例共 78" -e "78 行" -e "目录 78" <rev> -- packages docs/user scripts`（以实际 base 的样例数为准） | 样例数 +1，逐条分类 | PR 在实际 base 上重跑，逐条回应（历史行不改，另加本项新行） |
| P4 | `git grep -n -I -e "share-based-payment" -e "portfolio-risk" -e "fair-value-measurement" <rev> -- packages/core/src/textbook packages/core/src/contracts/demo-textbook.ts packages/web/src/app` | 目录位置、导航位置与图标 | PR 逐文件回应 |
| P5 | `git grep -n -I -w -e "FA-40" -e "MA-38" -e "FA-37" <rev> -- packages/infra/test` | 教材契约顺序串、路由表、分组表、来源表与 FA 走查 | PR 逐文件回应 |

- **计数**（在实际 base 上重跑）：

  | 计数 | `034e646` | 本项单独合并后 | ①② 都合并后 | 位置 / 命令 |
  | --- | --- | --- | --- | --- |
  | 样例 | 78（FA 40） | 79（FA 41） | **80** | `demo-textbook.test.ts:195`；契约上限 `.max(100)` 不触及 |
  | FA 分组数 | 29 | **29** | 29 | `demo-textbook.test.ts:274` `["FA", 40, 29]` → `["FA", 41, 29]`（MA 行 `:275` 由 ② 改） |
  | ✦ 范围 | 102 | 103 | **104** | 见 P2 命令 |
  | 导航 | 98 | 99 | **100** | 见 P2 命令 |
  | 迁移 | 039 | 039 | 039 | — |

- **目录位置与分组**：
  - ID 顺序表 `packages/core/src/textbook/catalogue.ts` 中 `"FA-41"` 加在 `"MA-38"`（`:247`）之后、`"FA-37"`（`:248`）之前；② 的 `"MA-39"` 在 `"FA-41"` 之后。契约顺序串（`demo-textbook.test.ts:75`）末尾因此为 “… FA-40 MA-38 FA-41 MA-39 FA-37”（② 未合并时 “… FA-40 MA-38 FA-41 FA-37”）。路由联合在 `| "/fair-value-measurement"`（`:146`）之后追加（`;` 移到新行），注释 `// FAMA-84 (D1326): FA-41 joins the employee compensation group.`。
  - `catalogue-fa.ts`：导入在 FA-40 导入（`:43`）之后、FA-37 导入（`:44`）之前；figures 导入在 `fa40`（`:75`）之后；条目在 FA-40 条目（`:274`–`:279`）之后、FA-37 条目（`:280`–`:288`）之前。
  - `references` 写 `{ book: "cpa-kuaiji", chapters: ["职工薪酬"] }`（与 FA-37 相同，`packages/core/src/textbook/fa37-employee-compensation.ts:72`；写法照 `fa40-fair-value-measurement.ts:70`）。FA 节分组取 CPA《会计》章名，故 FA-41 **加入已有组“职工薪酬”**，不开新组；组按目录中首次出现排序，“职工薪酬”组仍在“公允价值计量”（`demo-textbook.test.ts:241`）之后；分组表 `:242` 改为 `["FA", "职工薪酬", ["FA-41", "FA-37"]]`（组内按目录顺序）。组名与组内顺序以 `textbookSampleGroups` 实际输出为准；不符时停下报 PO。
  - 路由表在 MA-38 行（`demo-textbook.test.ts:179`）之后加 `["FA-41", "/defined-benefit-plan"]`（`tail` 仍在 FA-37 账簿样例 `:185` 之前）；来源表在 MA-38 行（`:501`）之后加 `["FA-41", "/defined-benefit-plan", "/defined", "FAMA-84"]`（第三列照相邻行的前缀写法，以实际 base 为准）。

### 调用点（规则 30）

PR 正文附 `git grep -n -e "calculateDefinedBenefitPlan(" -e "definedBenefitPlanClaims(" <head> -- packages/web/src` 及输出。预期：页面的结果所有者只调用一次计算函数；`definedBenefitPlanClaims(` 为 0 处。

## AI 能力在界面上的体现

1. **在哪里、什么状态下看到 ✦，按下后看到什么**：侧栏“财务会计专题” → “负债与权益”子组 → “设定受益计划”页（股份支付之后、债务重组之前），结果区标题“计算结果”旁一个 ✦“解读设定受益计划”。8 个字段都有效且不违反整组规则时可按；按下后面板先念页面上实际填的 8 个数，再说计入当期损益的金额与组成、期末净负债，最后给 `remeasurement` 论断（样例“重新计量为损失 50.00，计入其他综合收益，以后不转入损益：义务的精算损失 40.00，计划资产回报比利息收入少 10.00。”）；教学开关开时追加 3 句原理。公司页样例目录的 FA-41 行可直达本页（`?sample=FA-41`）。
2. **阻断时可聚焦、可读原因**：字段为空或有误时点名**第一个出问题的字段**（D1280 ②）；违反整组规则时说明“不在本页范围，先修改输入”。按钮仍在 Tab 序列中，`aria-disabled="true"`，`title` 与可访问描述等于页面上的说明。教学样例 E2E 步骤 5 与验收 #7 断言。
3. **同一组 claim 文字**：页面论断句、演示回答、AI 指令都取 `defined-benefit-plan-claim-text.ts` 的同一组句子（规则 31），判定只在 `defined-benefit-plan-claims.ts`。
4. **非 ✦ 情形**：本项新增 ✦；阻断来自字段与两条整组规则。

## 可读性

### 界面可读性（进入验收 #16）

1. **不截断**：页面标题、三个字段组标题、8 个字段标签、三张结果表的列头与行标签、规则文案、阻断说明、样例按钮、✦ 按钮文字都满足 `scrollWidth ≤ clientWidth + 1`；390 px 下页面与 `main` 不横向溢出（`expectNoOverflow`），在 w1 与 w2 英文（17 字符）上断言。
2. **在视口内**：1440 × 900 下，面板标题、✦、义务表首行用 `expectInView` 断言；样例与 a 各一次。
3. **中英、红绿**：四种组合各一张自查截图（样例，面板打开），另附 d（整组规则）一张；CSS 中不出现字面色值（PR 附 `git grep -n -E "#[0-9a-fA-F]{3,6}|rgb\(" <head> -- packages/web/src/defined-benefit-plan` 为 0 行）。
4. **答案长度**：结构上界英文 + 原理 1,127 ≤ 1200（余量 73）；合法实测最大值在 PR 分列。
5. **键盘**：Tab 依次到达 8 个字段、样例按钮、✦；Esc 收起后焦点回到 ✦。
6. **标签出处**：PR 列出本页每个中英标签在 `-labels.ts` / `-labels-en.ts` 中的 `path:line`，与上文“输入”“入口”两节逐字核对（S79 回顾行动项）。

### 代码可读性（进入验收 #17）

照 FAMA-71“代码可读性”表，数值不变：每个新增或改动的函数 ≤ 80 行、嵌套 ≤ 3 层；每个新文件 ≤ 250 行（figures 另立 `figures-fa41.ts`）；计算、论断、句子、字段、schema 分文件。另加：

| 要求 | 规则 | 验收方式 |
| --- | --- | --- |
| 重复 | 格式化用 `fixed`；✦ 原因与深链只用 `management/calculator-page.ts`；三张表共用一个“项目 / 金额”行渲染函数，不复制三份；常量（折现率上限、金额上限）只定义一次，calc 与 claims 共用时从一处导出 | PR 附 `git grep -c -e "export function firstFieldReason(" <head> -- packages` 前后对比（不增加）；`git grep -n -e "useSearchParams" -e "function firstFieldReason" <head> -- packages/web/src/defined-benefit-plan` 为 0 行 |
| 命名 | 标识符前缀 `definedBenefitPlan`（类型 `DefinedBenefitPlan*`），文件与目录 `defined-benefit-plan*`；页面文案键前缀 `dbp.`，导航键 `shell.definedBenefitPlan`；字段键用上表英文业务名，不用 `DBO0`、`A1` 缩写 | 组件测试断言 `dbp.*` 中英键集合相同 |
| 整数计算 | 计算只在 calc 文件一处，金额为分、折现率为万分之一的整数运算；舍入只在一个 half-up 利息函数中，IC 与 II 共用 | PR 附 `git grep -n -E "toFixed|parseFloat|Math\.round" <head> -- packages/core/src/contracts/defined-benefit-plan*` 为 0 行 |

热点文件只追加并在 PR 写明。

## 冲突域

- **专属文件**：页面 `web/src/defined-benefit-plan/`；契约 `core/src/contracts/defined-benefit-plan*.ts`（`defined-benefit-plan`、`-fields`、`-calc`、`-claims`、`-claim-text`、`-schema`）；应用层 `core/src/application/defined-benefit-plan.ts` 与 `ai-interpret-scopes/defined-benefit-plan.ts`；演示 `infra/src/demo-ai-defined-benefit-plan.ts`；标签 `web/src/ai-interpret/interpret-labels-defined-benefit-plan.ts`；样例 `core/src/textbook/fa41-defined-benefit-plan.ts`、`fa41-defined-benefit-plan-contrasts.ts`、`defined-benefit-plan-types.ts`、`figures-fa41.ts`；D990 用例文件、E2E、走查支持文件、HTTP、场景与页面测试。
- **教材共享面、共用文件**（都只追加）：`catalogue.ts` 路由联合（`:146` 之后）与 ID 顺序表（`:247` 之后）、`catalogue-fa.ts`（见“目录位置与分组”）、`textbook/index.ts`（FA-40 块 `:690`–`:703` 之后、fa37 导出 `:704` 之前）、`contracts/demo-textbook.ts`（路由表 `"/share-based-payment"`（`:133`，注释 `:132`）之后、`/debt-restructuring` 注释（`:134`）之前，注释照相邻行写 `// FAMA-84 (D1326): FA-41's page, in the employee compensation group.`）、`packages/web/src/app/routes.ts`（`:80` 之后）、`packages/web/src/app/lazy-pages.ts`（`FairValueMeasurement` `:190`–`:192` 块之后）、`navigation.ts`（“负债与权益”子组（`heading: "shell.nav.liabilities"`，`:103`）`{ to: "/share-based-payment" }`（`:109`）之后、`/debt-restructuring`（`:110`）之前）、`packages/web/src/ui/labels.ts`（`shell.definedBenefitPlan`：“设定受益计划” / “Defined benefit plan”，中文 `:109`、英文 `:271` 之后）、`packages/web/test/App.test.tsx`（“负债与权益”子组断言 `:501` 起，`shareBasedPayment`（`:507`）之后、`debtRestructuring`（`:508`）之前）、`icons.tsx`、`nav-icons.json`、UI-23 映射表、`demo-textbook.test.ts`（顺序串 `:75`、路由表 `:179` 之后、样例数 `:195`、分组表 `:242`、分节计数 `:274`、来源表 `:501` 之后）、`packages/web/test/app-route-table-baseline.ts`（路由块在 share-based-payment 块 `:340`–`:347` 之后、debt-restructuring 注释 `:348` 之前，注释 `// FAMA-84 (D1326): appended after share-based-payment.`；导航块在 share-based-payment 块（`:771`–`:777`）之后、debt-restructuring 块（`:778`–`:784`）之前）、“登记”表各文件、contracts 子路径三处、`demo-answer-*` 两个支持文件、走查支持文件与 FA 走查慢测、`scripts/test-shard-weights.json` 末尾（末项 `:1256`、`}` `:1257`；D821）。
  - 用户文档：`docs/user/teaching-samples.md` 在 FAMA-83 样例数行（`:106`）之后加“FAMA-84 / FA-41 起样例共 N 个”，在 MA-38 目录行（`:121`）之后加“FA-41 起公司页有 N 行样例目录”，表格在 MA-38 行（`:205`）之后、FA-37 行（`:206`）之前加 FA-41 行（N 为合并时实际值）；`docs/user/ui-guide.md` 在 FAMA-83 行（`:239`）之后加一行（该节现有顺序不一：FAMA-82 `:237` 在 FAMA-81 `:238` 之上，FAMA-83 `:239` 在下；本项照最近一次 FAMA-83 的做法追加在其后）；`docs/user/ledger.md` 在公允价值计量节（`:365`–`:374`）之后、`## 成本结转过账`（`:376`）之前加 `## 设定受益计划（FA-41，S81）`，写入口、输入、两条整组规则、教学样例与对照（a、b、d），并写一句与 FA-37 的区别。**逐行检查句末不被截断**（S76/S77 MA-33 文档截断的教训）。
- **与 ② FAMA-85 MA-39（D1327）**：两项**并行**，同一批共享文件**都是追加**；登记处顺序固定为 `portfolioRisk`、`definedBenefitPlan`、② 的键，目录顺序 FA-41 在 MA-39 之前（都在 FA-37 之前）。导航、图标位置与走查文件（本项 FA 走查，② MA 走查）预计不相邻（以 FAMA-85 为准）。后合并者 rebase，把计数（样例、✦ 范围、导航、UI-23 计数行、用户文档 N）改为实际值。两项都不加迁移，迁移号无冲突。
- **与 ③ 首屏原始增量判定（D1325）**：只改 `scripts/measure/` 下工具；本项不碰。③ 合并后本项预算串加 `--first-screen-raw +600`（见“性能·预算”）。
- **权重**：本项新键按 D821 追加在 `scripts/test-shard-weights.json` 末尾；与 ② 同时追加时后合并者 rebase。
- **不改**：FA-37 账簿样例与其过账流程；`web/src/ai-interpret/` 共用代码（除追加本页登记）；`interpret-button.tsx`；`management/calculator-page.ts`（接口不够用时停下报 PO，不改签名）；已有页面；`docs/demo/**`。

## 验收标准

| # | 内容 | 证据 |
| --- | --- | --- |
| 1 | **计算**：样例与 a–h、e2 / e2′、w1、w2 的结果与论断逐值相符；NL1 = NL0 + PL − OCI − C、OCI 与 B 无关、NL ≥ 0、NI ≥ 0（性质测试，固定种子）；只有 IC、II 两处 half-up 舍入（h 断言 50.005 → 50.01） | 契约单测 |
| 2 | **字段**：n1–n4 照上表；先 trim 再查长度；`-0` 为 `invalid`；期末义务下限 0.01、其余可为 0；折现率上限 100.00；页面与 schema 互相接受 | 契约单测、组件测试 |
| 3 | **整组规则与论断**：唯一判定在 `defined-benefit-plan-claims.ts`；3 个取值各有固定见证；a / b、d / d′、e / e′、e2 / e2′、g 边界各有用例；整组规则只在字段都有效时判定，按 `benefits_exceed_balance`、`plan_surplus` 顺序 | 契约单测 |
| 4 | **三端措辞**：只含“说”的内容，不含“不说”清单任一项；Claim 渲染清单（含 `{OB}`、`{AS}` 各 3 种）中英逐行对应，与复算脚本逐字一致；回答中金额无负号 | 组件测试、演示测试 |
| 5 | **✦ 与 HTTP**：新范围后共 103 项（② 先合并则 104）；严格 8 键；字段错误 → 400，整组规则 → 200 与 `invalid`，模型调用都 0 次；白名单 12 键；隐私断言 | HTTP 测试 |
| 6 | **D990**：搜索覆盖 3 个取值与 `{OB}`、`{AS}` 各 3 种；结构上界精确断言（中 408 / 中 + 原理 544 / 英 714 / 英 + 原理 1,127）；合法实测最大长度在 PR 分列 | D990 测试、PR 正文 |
| 7 | **状态与键盘**：异步事件表 a–i 与 a′、合法修改、整组规则、第 i 行；Tab 顺序；8 个字段 `decimal`；Esc 回焦点；✦ 阻断用共享 `blocked=`，顺序 pending → 结果 → outOfScope → 点名第一个字段（D1280 ②），无手写 `disabled` | 组件测试 |
| 8 | **换公司重置**：共享 hook；自有延迟加载往返用例 | 组件测试 |
| 9 | **✦ AI 入口与 AI 解读**：页面结果区有可见的 ✦ 入口（Tab 可达、Enter 打开）；样例计算后打开面板得到 AI 解读，回答以本语言引用 130.00、10.00、50.00、40.00、280.00，含 Claim 原文；步骤 4 改 A1 后回答引用 10.00、50.00、220.00，论断由 `loss` 变 `gain`；步骤 5 整组规则与点名字段的阻断可见；中文 / 红、英文 / 绿两个 E2E 用例全部步骤通过 | CI 链接 |
| 10 | **教材共享面**：目录条数、FA-41 位于“职工薪酬”组 FA-37 之前、FA 组数仍 29、分节计数、顺序串、来源表、路由表、导航数与用户文档按合并时实际值同步；P1′、P3–P5 逐条回应 | 契约测试、PR 正文 |
| 11 | **导航、图标与搜索**：“负债与权益”子组在股份支付之后新增一项；新图标在 `icons.tsx` 与 `nav-icons.json` 中一致（UI-23 t1 通过）；nav-search ±0 | App 测试、UI-23 测试、bundle 报告 |
| 12 | **走查慢测**：`walkthrough-fa-7`（或按 D1134 拆出的新用例）步骤与 390 px 矩阵在 CI 通过；单个用例不超过 60 s | CI 链接 |
| 13 | **D1253 自查**：往返与窄屏量测结果附在 PR 正文 | PR 正文 |
| 14 | **预算**：预算串通过，两次 run 链接（读键、带预算）；首屏原始 Δ ≤ +600 B（③ 合并前在 PR 正文抄录，合并后由 `--first-screen-raw +600` 判定） | bundle 报告、PR 正文 |
| 15 | **独立 QA**：走查样例与 a、b、c、d、d′、e、e′、e2、e2′、f、g、h、w1、w2、n3，确认“设定受益义务”“计划资产”“利息费用”“利息收入”“净利息”“精算利得或损失”“重新计量”“其他综合收益”说法正确；样例中读者能看懂“义务增加 150，精算损失只有 40”的原因；口径第 3、4 条读者能理解；侧栏新图标在浅色与深色下可辨 | QA 回执 |
| 16 | **界面可读性 6 条** | 慢测、组件测试、PR 截图 |
| 17 | **代码可读性**：FAMA-71 表 + 本书三条补充 | PR 正文、评审 |
| 18 | **DoD**：逐条勾选（含 D1223 ②③④、D1228、D1230、D1231、D1253 ①②） | PR 正文 |

## 性能·预算

- **性能**：纯计算；常数次整数运算；解读请求服务端 < 50 ms（不含 AI）。
- **预算**：按 D1324 页面项口径，替代 FAMA-82 的 +150。

  | 项 | 预算 | 说明 |
  | --- | --- | --- |
  | 首屏 gzip | ≤ +200 B | 导航一项 + 路由登记 + 标签键 + 图标路径（89 字符）。实测参照：FA-40（81 字符路径）+108 B（run [51185300787](https://github.com/lingshf/ai-native-erp/actions/runs/51185300787)，gzip 133,143 → 133,251）；MA-38 +150 B（run [51212956663](https://github.com/lingshf/ai-native-erp/actions/runs/51212956663)，133,251 → 133,401）。硬上限 154,700 B 与 D1076 ④ 不变 |
  | 首屏原始 | ≤ +600 B | D1324。参照：FA-40 原始 424,929 → 425,344（+415）；MA-38 425,344 → 425,724（+380） |
  | 新路由 `DefinedBenefitPlan.tsx`（route） | ≤ +48,128 B | 共享入口 + 本页（D1287 通则）。FA-40 实测 route +45,145（run 51185300787），× 1.05 = 47,402，向上取到 1 KiB 的整数倍 = 48,128（47 KiB）；本页 8 个字段、三张 2 列表，与 FA-40 的 7 字段、一张 3 列表 + 一张 2 列表相当 |
  | 新路由 chunk 与页面 CSS chunk | 各 ≤ +20,480 B | 只计本页自身（FA-40 实测 chunk +6,883、CSS +497；MA-38 chunk +6,208、CSS +446） |
  | 公司页 `Companies.tsx` | ≤ +128 B | 目录一行（不开新组；FA-40 实测 +8，MA-38 +13） |
  | 面板 `interpret-panel.tsx` | ≤ +450 B | 标签登记一行（FA-40 实测 +158，MA-38 +198） |
  | nav-search | ±0 | 不加别名 |
  | 其他 | ±0 | 未列出的路由 chunk 一律精确 ±0（`scripts/measure/README.md`）；实测有变的键须列入预算串并在 PR 说明 |

- **预算串**（③ 合并前）：

  ```text
  --first-screen +200 --route src/defined-benefit-plan/DefinedBenefitPlan.tsx=+48128 --chunk src/defined-benefit-plan/DefinedBenefitPlan.tsx=+20480 --chunk assets/DefinedBenefitPlan.css=+20480 --route src/companies/Companies.tsx=+128 --chunk src/companies/Companies.tsx=+128 --route src/ai-interpret/interpret-panel.tsx=+450 --chunk src/ai-interpret/interpret-panel.tsx=+450
  ```

  - **原始增量**：③（[S81-first-screen-raw-budget.md](S81-first-screen-raw-budget.md)，`--first-screen-raw`）合并之前，PR 正文须从 Bundle measure 报告抄录首屏一行的原始列（base、head、Δ），并写明原始 Δ ≤ +600；③ 合并之后，预算串在 `--first-screen +200` 之后紧接着加 `--first-screen-raw +600`，由工具判定。以开工时 main 上是否已有该旗标为准。
  - 先不带预算跑一次读出准确键（那次即实测），再带预算跑；两次 run 链接贴进 PR。实测超过任一项即停下报 PO，不压缩路径、不删图标、不调预算。② 先合并时首屏基线随之变化，仍按 +200 / +600 计本项增量。
- **R3**：需要。**迁移**：无。

## 复算（规则 34）

PO 用 Python 整数（金额为分、折现率为万分之一）独立复算，只用标准库：

- 脚本与输出：[`FAMA-84-evidence/recompute-fama84.py`](FAMA-84-evidence/recompute-fama84.py) 与 `recompute-fama84.out.txt`，**与本书同一 PR 入库**。复跑：Windows 先设 `PYTHONIOENCODING=utf-8`，在 `FAMA-84-evidence/` 下运行 `python recompute-fama84.py > recompute-fama84.out.txt`；`git diff --no-index --ignore-cr-at-eol` 与入库版无差异；随机段种子 `random.Random(84)`；末行 `ALL MATCH`。
- 输出覆盖：样例与对照用例 a–h、e2 / e2′、w1、w2 的结果、论断与整组规则；n1–n4 的字段结论；随机段 20,000 组的 3 个取值与两条整组规则计数、恒等式与非负检查、宽度；D990 结构上界与样例、a 的回答长度及全文；图标路径与长度；本书引用的上界、回答长度、随机计数与图标长度逐项比对（`BOOK`）。
- 随机段只证明可达值与界值，不作测试依据；开发者的单测须独立实现，不复制脚本。实现措辞若改动，须同步改脚本并重跑。

## 不在范围

- 资产上限与净资产（计划资产超过义务时整组规则停下）；
- 过去服务成本、计划修改与缩减、结算利得或损失；
- 期中缴存与支付的计息；多个计划或多期连算；
- 精算假设与折现率的测定；设定提存计划；
- FA-37 短期职工薪酬（不改）；读账、生成凭证、过账；迁移。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1326 | FAMA-84 FA-41 设定受益计划（S81 ①）（TL 分配编号；设计 PO 提议，随本书 PR 评审）：<br>① **范围**：一项设定受益计划一个期间的净利息、损益、重新计量与期末净负债；路由 `/defined-benefit-plan`，文案键前缀 `dbp.`，结果区 `id="dbp-results"`（D1313 ②），导航在“负债与权益”子组股份支付之后、债务重组之前，侧栏名“设定受益计划”，图标“盾牌里一个人”（89 字符，D1292 ③）；样例 FA-41（义务 1,000 → 1,150，资产 800 → 870，折现率 5%，服务成本 120，缴存 100，支付 60；损益 130，其他综合收益 −50，净负债 200 → 280），加入已有 FA 组“职工薪酬”（FA-37 之前；组名以 `textbookSampleGroups` 为准）；①② 都合并后样例 80、范围 104、导航 100、FA 组 29；不加迁移；<br>② **字段**：8 个，均必填；期末义务 0.01–999,999,999.99，折现率 0.00–100.00，其余 0–999,999,999.99；<br>③ **整组规则**：`benefits_exceed_balance`（支付的福利超过义务或计划资产支付前余额）先于 `plan_surplus`（期初或期末计划资产超过义务），只在字段都有效时判定，200 与 `invalid`；<br>④ **计算**：分的整数运算；只有利息费用、利息收入各按分 half up；服务成本与净利息计入损益，重新计量计入其他综合收益且不转入损益；<br>⑤ **论断**：`remeasurement` 3 个取值（`loss` / `gain` / `none`），全部可达且各有固定用例；回答金额取绝对值，方向由措辞表达；<br>⑥ **✦ 阻断顺序** pending → 有结果无原因 → outOfScope → 点名第一个字段；只用 `calculator-page.ts` 的共享 helper（D1298）；<br>⑦ **D990**：结构上界 中 408 / 中 + 原理 544 / 英 714 / 英 + 原理 1,127，余量 73；<br>⑧ **预算**（D1324）：首屏 gzip ≤ +200 B 且原始 ≤ +600 B（③ 合并前 PR 正文抄录，合并后加 `--first-screen-raw +600`）；新路由 route ≤ +48,128 B，route chunk 与 `assets/DefinedBenefitPlan.css` 各 ≤ +20,480 B；Companies ≤ +128 B；interpret-panel ≤ +450 B；其余 ±0；<br>⑨ 独立 QA 需要；D1253 ①② 都适用；可见 ✦ 入口与 AI 解读写入验收（#9）；教学样例 E2E 中英各一；走查进 `walkthrough-fa-7`，超 60 s 按 D1134 拆分；权重新键按 D821 追加在末尾；与 ② FAMA-85（D1327）并行，同批文件都追加，登记顺序 `portfolioRisk`、`definedBenefitPlan`、② 的键，后合并者 rebase；<br>⑩ 不做资产上限、过去服务成本、结算、设定提存计划与精算假设测定；不改 FA-37 | 场景 | 本书；`FAMA-84-evidence/`；[S81](S81.md) ①；D1324；D1325；FA-37（D1300 ④）；FAMA-82（D1321）；D1298；D1280 ②；D1292 ③；D1313；D990；D1253；D1134；D821 |
