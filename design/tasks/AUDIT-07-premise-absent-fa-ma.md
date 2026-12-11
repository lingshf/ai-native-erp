# AUDIT-07：P1-丙“前提不存在”修正（FA-23、FA-24、MA-1、MA-2、MA-5、MA-7）

- 来源：[AUDIT-04 清单](AUDIT-04-inventory.md)（#901，main `142b9df`）第六节拆分建议 P1-丙，共 9 行：FA23-1、FA24-2、FA24-6、MA1-1、MA1-2、MA2-1、MA2-2、MA5-1、MA7-2。设计决定 D1157（PO 提议，TL 批准申领）。Backlog 位置见 [S62 · S63 候选 Backlog](S62.md#s63-候选-backlogaudit-04-拆分d1151)（D1151）。
- 基线：main `1d264d6`。前缀 `web/`、`core/`、`infra/` 分别指 `packages/web/src/`、`packages/core/src/`、`packages/infra/src/`。开工时若行号已变，以新 main 上的位置为准，并在 PR 正文写明（规则 18）。
- 规则：S60 规则 23（论断只在一处判定）、规则 27；S61 规则 29–31（D1147）。分类口径沿用 D1150：P1 指某一端说出一个不存在的关系、事件、对象、原因或差额，且没有“当……时”之类的出口。
- 与 AUDIT-05（D1152）、AUDIT-06（D1154）、AUDIT-09（D1155）没有共用的业务文件。AUDIT-11 的 FA-23 行、AUDIT-12 的 FA-24 与 MA-5 行排在本任务之后（D1151 ②）。

## 来由

这 9 行属于同一类问题：✦ 演示回答、Copilot 出站固定句或钩子，以及 MA-2、MA-5、FA-23 的页面，假定某个关系、差额或系数一定存在，没有按结果判断。在清单给出的反例输入下，这些说法是错的。具体分三种：

- **FA-23**：只要“试加后 EPS 未下降”，就说“反稀释”。EPS 恰好不变时，这种说法不成立（IAS 33.5：反稀释指每股收益增加，或每股亏损减少）。
- **MA-2、MA-5**：有利 / 不利 / 持平是按**舍入后的**差额判定的。实际价格等于标准价格、只剩 −0.01 的舍入尾差时，也会判成“有利”。MA2-2 在差异持平时仍要求说明原因。
- **FA24-2、FA24-6、MA-1、MA-7**：固定句不看结果。具体是：
  - 说 E 在未确认层级为 0（实际照常计算）；
  - 区间上下限相等时，仍说“区间内各点可能性相同”；
  - 利润 ≤ 0、杠杆与敏感系数为 null 时，仍要求解释杠杆、指出影响最大的因素；
  - 各产品持平或没有工时时，仍要求解释差距。

**页面**：

- MA-2、MA-5 的页面与出站共用同一判定（清单 `AUDIT-04-inventory.md:1246`、`:1274`），三端都要改。
- FA-23 的页面不调用 `earningsPerShareClaims`。但试加表结论列 `web/src/earnings/earnings-per-share-result.tsx:38–41` 读的是 `step.included`，EPS 不变时同样显示“反稀释，剔除”。清单 `:1129` 建议一并处理，本任务纳入。
- FA24-6 的页面清单判为不适用（`:1154`）：计量基础行 `provisions-result.tsx:132` 按 `result.basis` 显示静态标签，静态文案归 AUDIT-01 盘点。本任务不改该页面，只作为观察项转给 AUDIT-12（见“不在范围”）。
- MA-1、MA-7 的页面不出相关论断，不改。

## 设计

### 1. 位置与做法

- 一句话对全部取值都成立时，**优先用中性说法**，不新增判定（FA24-2）。
- 说法必须随结果变化时，优先读结果里已有的字段（MA-7 读 `verdict` 与 `traditional.status`，MA1-2 读 `operatingLeverage`）。
- 只有 FA-23、FA24-6、MA-1（并列最大）、MA-2、MA-5 需要新判定。新判定都在**精确层**按精确小数或分数计算，不读显示文本，不用 `Number`，也不比较舍入后的金额或系数。
- 判定位置固定，见下表；名称以检索表 S5 为准。
- 不新增 contracts 子路径，不改子路径登记的三处，不新增 ✦ 钩子。FA-23、FA-24 扩展已有钩子，其余各页改写固定句。条件写成“when `字段` …”形式的出口。
- 演示只改下表点名的句子，其他 ✦ 措辞不动。

| 范围 | 判定（名称固定） | 出站 | 演示 | 页面 |
| --- | --- | --- | --- | --- |
| FA-23 `earningsPerShare` | 新字段 `unchanged`：`core/contracts/earnings-per-share-calc.ts` 的 `DilutionStepExact` 与 `DilutionStepFigures`，在 `dilute` 中判定；`earningsPerShareClaims` 新增列表 `noEffect`，`antidilutive` 改为只收 EPS 上升的项 | 钩子 `ai-interpret-scopes/earnings-per-share.ts:100–101`，新增 `noEffect` 句 | `infra/demo-ai-earnings-per-share.ts:45–49` | `earnings-per-share-result.tsx:38–41` 新增键 `eps.conclusion.noEffect`；`eps.conclusion.excluded` 中英改写 |
| FA-24 `provisions` | `ProvisionClaims` 新增 `degenerateRange`（`core/contracts/provisions-claims.ts`） | 固定句 `ai-interpret-scopes/provisions.ts:65–67`；钩子 `core/application/provisions.ts:45–46` | `infra/demo-ai-provisions.ts:22` | 不改 |
| MA-1 `cvp` | 新函数 `cvpMostSensitive`（`core/application/management-accounting/cvp.ts`），按精确的利润变动额判定；结果只放进 `CvpContext`，**不进** HTTP 结果（`cvpResultSchema` 是 strictObject，不改） | 固定句 `ai-interpret-instructions.ts:49–50` | 不改（已在安全边际率、杠杆为 null 时省略，`infra/demo-ai-cvp.ts:21`、`:25`） | 不改 |
| MA-2 `variance` | 新函数 `standardCostVerdicts`（`core/domain/standard-cost.ts`），供 `application/management-accounting/variance.ts:119` 与 `ai-interpret-scopes/variance.ts:93` 共用；每项差异新增 `roundingNote`；`varianceVerdict` 删除 | 固定句 `ai-interpret-instructions.ts:78–81` | `infra/demo-ai-variance.ts:51`（判定词后附注）、`:57`、`:62`（一般说明句） | `variance-result.tsx:33`；新增键 `variance.roundingNote` |
| MA-5 `flexibleBudget` | `core/contracts/flexible-budget-calc.ts`：`variance()` 改按精确差额判定方向；`FlexibleBudgetVariance` 新增 `roundingNote` | 固定句 `ai-interpret-instructions.ts:138–139` | `infra/demo-ai-flexible-budget.ts:29–34`（判定词后附注） | `flexible-budget-result.tsx:12–17`；新增键 `flexibleBudget.roundingNote` |
| MA-7 `activityCosting` | 不新增；读已有 `verdict`（`activity-costing-calc.ts:89–90`，按精确差额）与 `traditional.status` | 固定句 `ai-interpret-instructions.ts:158–159` | 不改 | 不改 |

### 2. 各行的判定与说法（规则 31：列出全部取值，每个取值一条反例）

| 行 | 判定字段与全部取值 | 每个取值的说法（中英同义） | 反例输入（每个取值一条） |
| --- | --- | --- | --- |
| FA23-1 | 每个进入试加（`ranked`）的项按精确 EPS 分三种：**下降**（`included`，不变）、**不变**（`unchanged`：试加后精确 EPS 等于当前精确 EPS）、**上升**（其余）。`unchanged` 在 `dilute` 的同一次比较中得出；未进入试加的项为 false。<br>claims：`antidilutive` = ranked 且未纳入且非 `unchanged`；新增 `noEffect` = ranked 且 `unchanged`。<br>亏损时不可能出现“不变”：增量收益 ≥ 0、增量股数 > 0，所以 (L+e)/(S+s) > L/S。开发须核对增量股数恒 > 0 的校验位置，并在 PR 写明；否则停下报 PO | **上升**：钩子 “`X` is antidilutive (EPS rises when it is added) and is excluded.”；演示“加入 X 后每股收益上升，有反稀释性，剔除。” / “X is antidilutive (EPS rises when added) and excluded.”；页面结论 `eps.conclusion.excluded` 改为“反稀释（每股收益上升），剔除” / “Antidilutive (EPS rises), excluded”。<br>**不变**：钩子 “Adding `X` leaves EPS unchanged; `X` is not dilutive and is excluded.”；演示“加入 X 后每股收益不变，无稀释性，不纳入。” / “Adding X leaves EPS unchanged; X is not dilutive and is excluded.”；页面 `eps.conclusion.noEffect`“每股收益不变，不纳入” / “EPS unchanged, excluded”。<br>**下降**：原句不变。<br>`noneDilutive`、亏损句与 `processNote` 不改（FA23-2 属 P2，归 AUDIT-11） | 上升：开发构造（样例 C1 利息改为使增量 EPS 高于当时 EPS，例如利息 8000000.00、税率 0，PR 写明关键数）。<br>不变：`equalIsNotDecrease`（`core/textbook/fa23-earnings-per-share-contrasts.ts:118`）；`zeroEarningsOption`（清单 `:1130`，EPS 0.00 → 0.00）。<br>下降：FA-23 样例（O1、C1 均纳入）。<br>亏损：清单 `loss` 对照，各试加项均为“上升”，`noEffect` 为空 |
| FA24-2 | 不判定，改用中性说法 | 固定句 “`bestEstimate` is the best estimate E, `carrying` …; outside the recognised tier they are 0 and not applicable.” 改为 “`bestEstimate` is the best estimate E, computed for every tier; `carrying` (the carrying amount C), `firstYearInterest` (the first year's unwinding) and `reimbursementAsset` (the separate asset A) are 0 and not applicable outside the recognised tier.” | 确认层：FA-24 样例。<br>披露层：`disclosedAtFifty`（`fa24-provisions-contrasts.ts:74`）。<br>不处理：`noneAtFive`（`:83`，E 为 105000.00） |
| FA24-6 | `degenerateRange`：`input.mode` 为 range 且 `low` 与 `high` 按精确分值相等时为 true，否则为 false。只决定计量基础句，`basis` 仍为 `midpoint` | **true**：钩子 “The low and high ends of the range are equal, so the amount is certain: the best estimate is E.”；演示“区间上下限相等，金额确定为 E 元，即最佳估计数。” / 同钩子句。<br>**false 且 midpoint**：原句不变。<br>其他计量基础：原句不变 | true：清单 `degenerate range low = high`（`"mode":"range","low":"100000.00","high":"100000.00"`）。<br>false 且 midpoint：`midpoint`（`fa24-provisions-contrasts.ts:89`）。<br>其他：FA-24 样例（population） |
| MA1-1 | `cvpMostSensitive(inputs)`：利润 > 0 时，返回精确利润变动额绝对值（`cvp.ts:106–111` 的 `deltas`）**最大的全部因素**（并列都列出，按 `sensitivity` 顺序）；利润 ≤ 0 或结果无效时返回空列表。不比较舍入后的 `coefficient`。<br>出站先按 `context.result.status` 分流：`result` 下才读 `mostSensitive`；`invalid` 下不读（见 MA1-2） | 固定句 “and which factor in `context.result.sensitivity` moves profit most” 改为 “When `context.mostSensitive` is not empty, say those factors move profit most (name every one listed, as a tie when there are several); when it is empty, say there is no sensitivity ranking because profit is not above 0.”（整句只在 `status` 为 result 时适用，见 MA1-2 的分流句） | 单一最大：MA-1 样例。<br>并列：清单 v = 0 输入（`{"price":"10","unitVariableCost":"0","fixedCost":"100","targetProfit":"0","actualVolume":"50"}`，price 与 actualVolume 并列）。<br>空（保本）：样例改 `actualVolume:"500"`。<br>空（亏损）：样例改 `actualVolume:"400"`。<br>舍入同值但精确不等：开发构造两个因素的系数舍入后相同、精确值不同的输入，只列一个，PR 写明关键数 |
| MA1-2 | 先读已有 `context.result.status`：`result` / `invalid`；`result` 下再读 `operatingLeverage`：非 null / null | 固定句 “Explain the break-even point, the margin of safety, operating leverage and …” 改为 “When `context.result.status` is result, explain the break-even point and the margin of safety; when `operatingLeverage` is not null, explain operating leverage; when it is null, say it does not exist because profit is not above 0, and do not explain it.” 后接 MA1-1 的排名句。已有的 invalid 句（`:50–51`）改为 “When `context.result.status` is invalid, explain only the issues (…原括号说明不变…) and give no break-even point, margin of safety, operating leverage or sensitivity ranking; do not guess.” | result 且非 null：MA-1 样例。<br>result 且 null（保本）：`actualVolume:"500"`。<br>result 且 null（亏损）：`actualVolume:"400"`；零销量 `actualVolume:"0"` 同属此状态。<br>invalid：`{"price":"10","unitVariableCost":"10","fixedCost":"100","targetProfit":"0","actualVolume":"50"}`（`cvp.ts:95–100` 返回 `contribution_not_positive`），断言出站只有问题说明的分支适用、`mostSensitive` 为空且不被要求解释；与上两条“有效但利润非正”分开验收 |
| MA2-1 | `standardCostVerdicts(inputs)`：四项差异的方向按未舍入的教材公式判定。价格 (AP−SP)×AQ、工资率 (AR−SR)×AH、数量 (AQ−units×SQ)×SP、效率 (AH−units×SH)×SR；因为全部输入 > 0（`standard-cost.ts:66`、`:80`），符号等于括号内差额的符号。正为 `unfavourable`，负为 `favourable`，零为 `even`。<br>`roundingNote`：显示金额（舍入后、分录所用的金额，不变）的符号（− / 0 / +）与未舍入差异的符号不同时为 true | 页面与演示的判定词按新判定。`roundingNote` 为 true 时，页面判定格在判定词后附 `variance.roundingNote`“（按未舍入差异判定）” / “(judged before rounding)”，演示在判定词后附“，按未舍入差异判定” / “, judged before rounding”。<br>演示一般说明句 `:57` “正数是不利差异（实际高于标准），负数是有利差异。”改为“实际高于标准是不利差异，低于标准是有利差异，按未舍入的差异判定。”；`:62` 改为 “Actual above standard is unfavourable and below standard favourable, judged on the unrounded variance.”。<br>出站 `:81` “a positive variance is unfavourable (actual above standard)” 改为 “`verdict` is judged on the unrounded variance (unfavourable when actual is above standard); when `roundingNote` is true, say the shown amount is affected by rounding” | 有利：MA-2 样例 materialsPrice。<br>不利：样例 materialsQuantity。<br>持平且无附注：清单 actual = standard（样例改 AQ 2000、AP 15、AH 500、AR 40）。<br>持平且附注：`ma2Rounding`（`core/textbook/ma2-standard-cost.ts:90`，materialsPrice 显示 −0.01）；清单工资率 1.005 一例。<br>非持平且附注：开发构造 units 1、SQ 1、SP 1、AQ 1、AP 1.001（价格差异显示 0.00，精确 +0.001，不利） |
| MA2-2 | 读 MA2-1 的 `verdict`：非 `even` / `even` | 出站 `:78–80` 改为 “For each of the four variances say whether it is favourable, unfavourable or even (`verdict`); only when it is not even, give its likely causes: price and rate variances point to purchasing and pay, quantity and efficiency variances to usage on the shop floor. When `verdict` is even, say there is no variance to trace.” 演示的原因句是一般说明，不改 | 非 even：MA-2 样例。<br>even：actual = standard 输入；`ma2Rounding` 的 materialsPrice（even 且附注） |
| MA5-1 | `flexible-budget-calc.ts` 的全部差异（表 1 每行的 `flexibleVariance` 与 `volumeVariance`；表 2 的 `total` 与四项差异）**统一**按未舍入差额判定方向。表 1 的精确格：收入为 AU×AP、AU×SP、BU×SP；材料、人工实际为输入值，弹性与静态为产量×单位标准；变动制造费用弹性 / 静态为产量×SHPU×VOR；固定制造费用为输入值；边际贡献与营业利润由精确格组合得出。表 2：耗费 AVOH − AH×VOR；效率 (AH − SH)×VOR；固定耗费 AFOH − FOB；产量 FOB − SH×FOB/BH；总差异为实际 − (SH×VOR + SH×FOB/BH)。收入类“大为有利”、成本类“小为有利”的规则不变（`:88–92`、`incomeRows`）。<br>显示金额不变。`roundingNote` 的定义同 MA2-1 | 判定词按新判定。`roundingNote` 为 true 时，页面格在判定词后附 `flexibleBudget.roundingNote`“（按未舍入差异判定）” / “(judged before rounding)”，演示附注同 MA2-1。<br>出站 `:138–139` “quote each `verdict` (favourable, unfavourable or even). Amounts are decimal strings; for costs a positive variance is unfavourable.” 改为 “quote each `verdict` (favourable, unfavourable or even), which is judged on the unrounded variance; when its `roundingNote` is true, say the shown amount is affected by rounding. Amounts are decimal strings; for costs, actual above budget is unfavourable.” | 有利 / 不利：MA-5 样例。<br>持平且无附注：样例改 `fixedOverheadBudget:"0"`、`actualFixedOverhead:"0"`。<br>持平且附注：清单输入（`budgetUnits 1`、`actualUnits 1`、`standardHoursPerUnit 1`、`variableOverheadRate 0.005`、`actualHours 2`、`actualVariableOverhead 0.01`，其余按清单）的 `variableSpending`（显示 −0.01）。<br>非持平且附注：同一输入表 1 变动制造费用行的 `flexibleVariance`（显示 0.00，精确 +0.005，不利）——开发核对后在 PR 贴实际值；不成立时另行构造 |
| MA7-2 | 读已有各产品 `traditional.status` 与 `verdict`：至少一种产品为 `undercosted` 或 `overcosted` / 全部 `even` / 全部 `notApplicable` | 固定句 “Explain which activities drive the gap.” 改为 “Only for a product whose `verdict` is undercosted or overcosted, explain which activities drive the gap; for an even product say both methods agree. When no product is undercosted or overcosted, say there is no gap to explain.” `notApplicable` 的已有出口不变 | 有差距：MA-7 样例。<br>全部持平：清单成比例输入（两产品、准备次数 40/10、机器小时 4000/1000、工时 4000/1000）。<br>全部不适用：样例两产品 `laborHours` 改为 `"0"` |

- 新判定的**开头注释**列出“字段 → 取值 → ✦ 句 → 出站句（→ 页面键）”的对应，并写明“按精确值判定，不比较舍入后的数”。
- `roundingNote` 只在显示金额与判定方向在符号上不一致时为 true，不表示“有舍入”。显示金额为 0.00 但精确差额不为零，或显示金额不为零但精确差额为零，都属于这种情况。
- MA-2：舍入后的金额仍用于分录与合计（`standard-cost.ts:150–166`），不变。`varianceVerdict` 删除后，若仍有引用（含测试），改为调用新函数；不保留按舍入金额判定的旧函数。
- `VarianceResult` 与上下文的 `variances` 项新增 `roundingNote: boolean`，同步改 `core/contracts/variance.ts:59` 的 `varianceResultSchema`（strictObject）。OpenAPI 由 schema 生成，有快照时按现有方式更新。
- MA-1：`CvpContext` 新增顶层 `mostSensitive: readonly CvpFactor[]`（与 `result` 并列；无效结果时为空列表，出站在 invalid 下不读它）；`CvpResult`、`cvpResultSchema` 与页面不变。上下文键数变化，须同步更新“只发送这些键”的隐私测试。
- FA-23：`EpsStepExpectation` 与 `step()`（`core/textbook/fa23-earnings-per-share.ts:15–31`）可加 `unchanged` 一个字段，期望值按手算常量写（D841），不按舍入后的 EPS 推算。<br>允许在 `core/textbook/fa23-earnings-per-share-contrasts.ts` 中只更新必要的手算期望：`equalIsNotDecrease`（`:125` 的 `step("C1", …)` 写 `unchanged: true`），其余步骤写 false（`zeroEarningsOption` 是清单输入，不在教材对照中，由单测覆盖）；**不增删用例、不改任何输入**。`earnings-per-share.test.ts:34–36` 对每个对照完整结果的严格逐键比较保持不变，必须原样通过。样例及每个对照用例的取值在 PR 中逐个说明。除这两个文件外，本任务不改教材文件。

### 3. 行为不变

- 计算出的显示金额、分录、合计与各页其他判定都不变。
- 各页样例的 ✦ 回答、出站文本与页面，除第 2 节的句子与新增字段外逐字不变。PR 中对 6 个样例各贴一次改前 / 改后的回答 diff（中英）；MA-2、MA-5、FA-23 另贴页面结果区改前 / 改后截图。
- 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查原样通过。需要改预期的测试，在 PR 正文逐条列出“哪一句、哪个输入、改前、改后”。
- 若某个反例下出现清单未列的错句，记在 PR 正文，不在本任务修（P2 或另行立项），除非它与上表是同一句。

### 4. 测试

- 判定单测，每个取值至少一条：
  - `unchanged` / `noEffect`：三种结果，加亏损；
  - `degenerateRange`：两值；
  - `cvpMostSensitive`：单一、并列、空，以及舍入同值但精确不等；
  - `standardCostVerdicts`：三值，以及 `roundingNote` 两值；
  - MA-5：表 1 与表 2 各至少一条附注为 true 的用例。
- 规则 31 的三端，每个取值一条反例：
  - ✦ 演示回答：中英各一次，**只断言被改的那一句**含或不含；
  - 出站：FA-23、FA-24 断言钩子在每个取值下的内容；其余各页断言改写后的固定句原文，以检索表 S2 为证；
  - 页面：FA-23、MA-2、MA-5 在已有组件测试中断言新键（中英）在反例下出现、在样例下不出现。MA-2 页面用 `ma2Rounding` 断言判定格为“持平（按未舍入差异判定）”，不是“有利”。
- 优先加进已有测试文件：
  - `packages/infra/test/demo-ai-{earnings-per-share,provisions,variance,flexible-budget}.test.ts`；
  - `packages/core/test/` 下同名测试；
  - 已有页面组件测试。
- 新测试文件各在 `scripts/test-shard-weights.json` 加一个键（`node scripts/ci.ts weights-check`）。

### 5. 检索表（规则 29）

PR 正文按编号逐行回应：原样贴出带 revision 与 pathspec 的完整命令，以及原始计数（改前取 `1d264d6`，改后取最终 head）。检索未命中不能作为“不存在”的证据。

| # | 检索 | 命令（替换 `<rev>`） | 原因 |
| --- | --- | --- | --- |
| S1 | 被改的演示句 | `git grep -n -e "每股收益不下降" -e "does not fall when added" -e "区间内各点可能性相同" -e "正数是不利差异" -e "A positive variance is unfavourable" <rev> -- packages/infra/src` | 改后：“每股收益不下降”“does not fall when added”“正数是不利差异”“A positive variance is unfavourable”必须为 0。“区间内各点可能性相同”只能出现在 `degenerateRange` 为 false 的分支，以及 `principles` 段之外的计量基础句中，逐条说明 |
| S2 | 被改的出站句 | `git grep -n -e "does not fall when it is added" -e "they are 0 and not applicable" -e "which factor in" -e "operating leverage" -e "its likely causes" -e "a positive variance is unfavourable" -e "which activities drive the" <rev> -- packages/core/src/application` | 改后：“does not fall when it is added”“they are 0 and not applicable”“a positive variance is unfavourable”“which factor in”必须为 0；其余只能出现在改写后的条件句或中性句中，逐条贴原文 |
| S3 | 有 `claims` 钩子的范围文件 | `git grep -l -E "^\s+claims[(:]" <rev> -- packages/core/src/application/ai-interpret-scopes` | 改前改后数目不变（本任务不新增钩子） |
| S4 | 按舍入金额判定的残留 | `git grep -n -e "varianceVerdict" <rev> -- packages` | 改后必须为 0。另在 PR 贴出 `flexible-budget-calc.ts` 中 `variance(` 的全部调用，说明每处传入的是精确差额 |
| S5 | 新判定的名称与位置 | `git grep -n -e "standardCostVerdicts" -e "cvpMostSensitive" -e "degenerateRange" -e "noEffect" -e "roundingNote" <rev> -- packages/core/src packages/web/src packages/infra/src` | 名称按第 1 节固定，不得改名。改后：`standardCostVerdicts`、`cvpMostSensitive` 在 `packages/web/src` 中为 0；各判定只在第 1 节所列文件中定义，其他命中只能是读取，不得以别名（`as`）再导出，也不得在其他文件重新判定。确需改名时，先报 PO 改本表，再按新名检索 |

## 冲突域

- **专属**：
  - `core/contracts/earnings-per-share{,-calc}.ts`、`core/contracts/provisions-claims.ts`、`core/contracts/flexible-budget-calc.ts`、`core/contracts/variance.ts`（结果 schema 一个字段）；
  - `core/domain/standard-cost.ts`；
  - `core/application/` 下的 `provisions.ts`（计量基础句）、`management-accounting/{cvp,variance}.ts`；
  - `ai-interpret-scopes/` 下的 `{earnings-per-share,provisions,variance,cvp}.ts`；`ai-interpret-instructions.ts` 中 `cvp`、`variance`、`flexibleBudget`、`activityCosting` 四段；
  - `infra/demo-ai-{earnings-per-share,provisions,variance,flexible-budget}.ts`；
  - `web/src/earnings/earnings-per-share-{result.tsx,labels.ts,labels-en.ts}`、`web/src/management/{variance,flexible-budget}-{result.tsx,labels.ts}`（中英同文件；只加改第 2 节点名的键）；
  - `core/textbook/fa23-earnings-per-share.ts`（`step()` 一个字段）及其类型；`core/textbook/fa23-earnings-per-share-contrasts.ts`（只更新手算期望，见第 2 节）；对应测试。
- **共用**：`scripts/test-shard-weights.json`（只追加）。
- **不改**：
  - FA-24、MA-1、MA-7 的页面；各页“会计原理”面板与 `principles` 段；
  - `cvpResultSchema` 与 CVP 页面；`calculateCvp` 的输出；
  - 显示金额与分录计算；
  - 教材共享面（目录、路由枚举、导航、走查、样例数、除 FA-23 期望外的对照用例文件）；
  - `web/src/ai-interpret/`、`ai-interpret-scopes/registry.ts`、`calculator-instructions.ts`；contracts 子路径登记三处。
- 若在“不改”的文件上冲突，说明越界，停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 第 1 节的判定都在所列文件中，按精确值判定。`varianceVerdict` 已删除。没有新增子路径，没有新增钩子。`CvpResult` 与 `cvpResultSchema` 不变 | diff |
| 2 | 9 行全部按第 2 节改：每个取值的说法与表一致，中英同义 | diff + 演示测试 |
| 3 | 出站：FA-23、FA-24 的说法由已有钩子按判定生成。FA24-2、MA-1、MA-2、MA-5、MA-7 的固定句按第 2 节改写 | diff + 说明生成测试 |
| 4 | 规则 31：第 2 节每个取值一条反例，✦ 中英与出站各断言一次，只断言被改的句子。FA-23、MA-2、MA-5 页面有组件测试 | 测试 + PR 正文 |
| 5 | 行为不变：6 个样例的 ✦ 回答、出站文本与页面，除被改句与新增字段外逐字不变，PR 贴改前 / 改后 diff。被改句分三类：<br>**全量改写**（对所有输入都换新句，样例也变）：FA24-2、MA1-1、MA1-2、MA2-1 的出站固定句；MA2-2 的出站固定句；MA2-1 的演示一般说明句（`:57`、`:62`）；MA5-1、MA7-2 的出站固定句。<br>**分支改写，样例走保留原句的分支**（样例上逐字不变）：FA23-1 钩子、演示、页面（样例两项均为“下降”）；FA24-6 钩子与演示（样例为 population）；MA-2、MA-5 判定词后的附注（样例 `roundingNote` 均为 false）。<br>**分支改写，样例走改后的分支**：无。<br>出站上下文新增 `unchanged`、`roundingNote`、`mostSensitive`，在 PR 中贴样例的改前 / 改后上下文 | PR 正文 + 测试 |
| 6 | 已有的论断测试、✦ 回答测试、隐私测试（含 CVP 上下文键）、D990 长度测试、页面组件测试与教材走查都通过，需要更新的预期逐条列出 | Full |
| 7 | 检索表 S1–S5 逐行回应，命令原样，附原始计数（规则 29）。S4 为 0 | PR 正文 |
| 8 | 每个新判定的每个取值至少一条单测；新测试文件有分片权重 | 单测 + `weights-check` |
| 9 | 首屏 **±0**。以下路由及其入口 chunk 允许增长（PO 估计值，只因判定代码与第 2 节的中英文案；变小同样允许）：每股收益（`EarningsPerShare`）各 **≤ +192 B**；标准成本差异（`Variance`）各 **≤ +192 B**（含 schema 一个字段）；弹性预算（`FlexibleBudget`）各 **≤ +512 B**（精确判定在客户端计算）。在 bundle-measure 中对每个路由同时传 `--route <key>=+N` 与 `--chunk <key>=+N`，`<key>` 取 bundle-measure 输出的 manifest 键。其余路由、chunk 与面板 **±0**；改动落进共享 chunk 时，停下报 PO。超出预算时停下，按规则 17 报 TL，不自行放宽；不得为凑预算缩短可见文案 | bundle-measure，最终 head 的 Linux 原始数据（规则 8） |
| 10 | 合并前在最终 head 手动触发 Full，且全绿 | Full run 链接 |
| 11 | **独立 QA**（✦ 回答与页面文案对用户可见）：在 Demo 窗口外、真实 Windows Chrome、演示账套中进行。<br>用每个取值的反例点 ✦ 取演示回答，中英各一次，核对改后的句子：FA-23 `equalIsNotDecrease`；FA-24 退化区间；MA-2 `ma2Rounding` 与 actual = standard；MA-5 清单舍入输入。<br>页面：FA-23 在 `equalIsNotDecrease` 下核对结论列；MA-2 在 `ma2Rounding` 下核对判定格；MA-5 在清单舍入输入下核对表 1 与表 2，均为中英。<br>另用各页样例核对：分支改写的句子在样例上仍是原句，全量改写的句子在样例上已是新句。<br>MA-1、MA-7、FA24-2 只改出站，以说明生成测试为证，不要求 QA 取出站文本。证据为回答原文与截图 | QA 回执 |
| 12 | [S62 DoD](S62.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选。规则 13、14、20、21、24、26、30 不适用（不新增 ✦ 入口、页面、虚拟列表或状态改变操作，不改实时结果页），在 PR 中写明 | PR 正文 |

## 性能、可读性、R3

- 计算量：每项差异或每个试加项多一次精确比较，CVP 多一次四项绝对值比较，可以忽略。
- 可读性：新判定的开头注释写明对应关系与“按精确值判定”。具名函数 ≤ 80 行、嵌套 ≤ 3（D940）。
- R3：需要（改变 6 个范围的 ✦ 回答与出站文本，以及 3 页的判定显示与文案）。迁移：无。

## 不在范围

- 清单中的 P2 行：FA23-2、FA24-3、FA24-4、MA5-2，分别归 AUDIT-11、AUDIT-12。
- 其他 P1 项：AUDIT-05、AUDIT-06、AUDIT-08、AUDIT-09。
- **观察项，转 AUDIT-12**：FA-24 页面计量基础标签 `prov.basis.midpoint`“区间中点（区间内各点可能性相同）”（`web/src/provisions/provisions-labels.ts:66`，英 `-en.ts:68`），在退化区间下同样不成立。清单判页面不适用，本任务不改；AUDIT-12 改 FA-24 页面时，读 `degenerateRange` 一并处理。
- 页面“会计原理”面板，✦ 回答 `principles` 段中的一般原理，判定口径之外的措辞润色。
- 发现清单事实与 main 不符时，停下报 PO（规则 18）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1157 | AUDIT-07（AUDIT-04 P1-丙）设计：<br>① 修 FA23-1、FA24-2、FA24-6、MA1-1、MA1-2、MA2-1、MA2-2、MA5-1、MA7-2 共 9 行。页面改 FA-23（结论列，清单建议纳入）、MA-2、MA-5（与出站共用判定），其余页面不改。FA-24 退化区间的页面标签作为观察项转 AUDIT-12；<br>② FA-23 在精确层区分试加后 EPS 下降 / 不变 / 上升。新字段 `unchanged`，claims 新增 `noEffect`；“反稀释”只用于上升（IAS 33.5），不变时说“每股收益不变，无稀释性，不纳入”。亏损时不可能出现“不变”；<br>③ MA-2、MA-5 统一规则：两页**全部**有利 / 不利 / 持平都按未舍入的教材公式差额判定（MA-5 含表 1 各行），显示金额与分录不变。新增 `roundingNote`：显示金额符号与判定方向不一致时为 true，三端附“按未舍入差异判定”。MA-2 判定由新函数 `standardCostVerdicts` 在 domain 一处完成，删除 `varianceVerdict`。MA2-2 在 even 时说无差异可追查；<br>④ FA24-2 改为中性说法（E 在各层级都计算）。FA24-6 新增 `degenerateRange`，上下限相等时说金额确定；<br>⑤ MA-1 新增 `cvpMostSensitive`，按精确利润变动额取并列最大的全部因素，只放进 AI 上下文，不改 HTTP 结果与页面。杠杆为 null 时说不存在。MA-7 读已有 `verdict`，只对有差距的产品解释作业动因；<br>⑥ 测试只断言被改的句子；规则 31 每个取值一条反例；<br>⑦ bundle：首屏 ±0，`EarningsPerShare`、`Variance` 各 ≤ +192 B，`FlexibleBudget` ≤ +512 B（路由与入口 chunk 各自，PO 估计），其余 ±0，超出即停下报 TL；需独立 QA | 设计（PO 提议） | AUDIT-04 清单（#901）第六节；D1150；D1151；S60 规则 23、27；S61 规则 29–31（D1147）；IAS 33.5 |
