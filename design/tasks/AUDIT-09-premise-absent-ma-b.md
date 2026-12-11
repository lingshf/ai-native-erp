# AUDIT-09：P1-戊“前提不存在”修正（MA-14、MA-15、MA-16、MA-18、MA-19）

- 来源：[AUDIT-04 清单](AUDIT-04-inventory.md)（#901，main `142b9df`）第六节拆分建议 P1-戊，8 行：MA14-5、MA15-2、MA15-3、MA16-1、MA16-2、MA18-4、MA19-2、MA19-5。设计决定 D1155（PO 提议，TL 批准申领）；Backlog 位置见 [S62 · S63 候选 Backlog](S62.md#s63-候选-backlogaudit-04-拆分d1151)（D1151）。
- 基线：main `c506c71`。前缀 `web/`、`core/`、`infra/` 分别指 `packages/web/src/`、`packages/core/src/`、`packages/infra/src/`。开工时若行号已变，以新 main 上的位置为准，PR 正文写明（规则 18）。
- 规则：S60 规则 23（论断只在一处判定）、27，S61 规则 29–31（D1147）。分类口径沿用 D1150：P1 = 某端说出一个不存在的关系、事件、对象、原因或差额，且没有“当……时”之类的出口。
- 与 [AUDIT-05](AUDIT-05-premise-absent-fa-a.md)（D1152）、[AUDIT-06](AUDIT-06-premise-absent-fa-b.md)（D1154）没有共用的业务文件，可并行开发。

## 来由

这 8 行都是同一类问题：✦ 演示回答、Copilot 出站固定句或钩子假定某个收益、差额、存货、利息或成本一定存在，没有按结果判断；在清单给出的反例输入下，回答说的话是错的。

页面：清单逐页核对，MA-14、MA-15、MA-16、MA-19 的这些行页面**不共用**判定（`AUDIT-04-inventory.md:1611`、`:1652`、`:1684`、`:1812`）；MA16-1 页面按 `direction` 取文案（`web/src/management/variable-costing-result.tsx:78`，含 `equal`），不改。**MA18-4 的页面是受影响端**：结果区在有加工决策时显示 `joint.irrelevant`（`web/src/management/joint-products-result.tsx:135`），文案“联合成本不论加工与否都已发生”在联合成本为 0.00 时同样不成立（清单 `:1771`、`:1778`）。所以 MA18-4 三端都改，其余只改出站与演示。清单摘要表（`AUDIT-04-inventory.md:85`）与拆分表（`:1918`）只写了“出站、演示”，与逐行表 `:1778` 的“页面”不一致；本任务以逐行表为准，把这一页面文案纳入，D1151 ③ 中“AUDIT-09 只改出站与演示”相应补充为“另含 MA-18 页面一句文案”（D1155 ①）。

## 设计

### 1. 位置与做法

- 能用一句对全部取值都成立的说法时，**优先改为中性说法**，不新增判定（MA14-5、MA18-4、MA16-2）。说法必须随结果变化时，优先读结果已有的字段与枚举（MA15、MA16-1）；只有 MA-19 需要新增判定。
- 新判定 `cashBudgetAnswerClaims` 放进现有 `core/contracts/cash-budget.ts`，**单独导出**，不并入页面在用的 `cashBudgetClaims`（签名与返回值不变）；不新增子路径，不改登记的三处。
- 判定只用精确小数、整数分或结果中已有的字段与枚举，不用显示文本或 `Number`。
- 出站：MA-19 扩展已有钩子 `cashBudgetClaimsInstruction`（`ai-interpret-scopes/cash-budget.ts:89–103`、`:112–115`），由范围的 `claims` 把 `cashBudgetAnswerClaims` 的结果一并传入（钩子签名可增加一个参数，不改 `cashBudgetClaims`）；其余各页改写固定句，条件写成“when `字段` …”的出口（照 MA-16 `variable-costing.ts:66–68` 的写法），不新增钩子。
- 演示：只改下表点名的句子，其他 ✦ 措辞不动。

| 范围 | 判定（名称固定，见检索表 S5） | 出站 | 演示 | 页面 |
| --- | --- | --- | --- | --- |
| MA-14 `transferPricing` | 不判定，中性说法 | `ai-interpret-scopes/transfer-pricing.ts:63–64` | `infra/demo-ai-transfer-pricing.ts:94–97` | 不改 |
| MA-15 `jobCosting` | 不新增；读结果已有的 `differenceEffect` 与各订单 `status` | `ai-interpret-scopes/job-costing.ts:60–62` | 不改（零差额与在产门控已正确，清单 `:1664`、`:1671`） | 不改 |
| MA-16 `variableCosting` | 不新增；读已有 `direction`（`absorptionHigher` / `equal` / `variableHigher`） | `ai-interpret-scopes/variable-costing.ts:65–68` | 不改（已有 `equal` 句 `infra/demo-ai-variable-costing.ts:17`、`:21`；留存句不说“部分”） | 不改 |
| MA-18 `jointProducts` | 不判定，中性说法 | `ai-interpret-scopes/joint-products.ts:74`、`:85–86` | `infra/demo-ai-joint-products.ts:75–76` | `web/src/management/joint-products-labels.ts:59–60`、`joint-products-labels-en.ts:59–60`（`joint.irrelevant`） |
| MA-19 `cashBudget` | `cashBudgetAnswerClaims`（`core/contracts/cash-budget.ts`） | 钩子 `cash-budget.ts:93–94`、`:99–100`；固定句 `:76–78`、`:80–81` | `infra/demo-ai-cash-budget.ts:36–52`、`:79–81`、原理段 `:89`、`:95`、`:113` | 不改 |

### 2. 各行的判定与说法（规则 31：全部取值，每个取值一条反例）

| 行 | 判定字段与全部取值 | 每个取值的说法（中 / 英同义） | 反例输入（每个取值一条） |
| --- | --- | --- | --- |
| MA14-5 | 不判定：改为对全部取值都成立的说法。原句“只在两个部门之间分配利润，不改变公司整体”在公司收益为 0 时无可分配，在没有可接受价格（不转移）时也没有分配；样例出现目标不一致时，价格还会让对公司有利的转移不发生（清单 `:1640` 附注） | 演示结尾改为“转移价不改变转移本身给公司带来的收益，只决定两个部门各自的利润变化，以及各部门是否接受转移。” / “The transfer price does not change what the transfer itself brings the company; it only sets each division's profit change and whether each division accepts.”。<br>出站 “The price only divides the company's gain between the two divisions.” 改为 “The price does not change `range.companyGain`; it only sets each division's profit change and whether each accepts.” | 有收益：MA-14 样例（含目标不一致）。<br>收益 0：`noIdle`（`core/textbook/ma14-transfer-pricing.ts:118`）。<br>无区间：`noRange`（`:129`，`companyGain −50000.00`，不转移） |
| MA15-2 | 读 `differenceEffect`：`under` / `over` / `zero` | 出站 “the whole difference closes to cost of goods sold” 改为 “when `differenceEffect` is under or over, the whole difference closes to cost of goods sold; when it is zero, say there is no difference to close” | `under`：MA-15 样例。<br>`over`：`overApplied`（`core/textbook/ma15-job-costing-contrasts.ts:20`）。<br>`zero`：`exactlyApplied`（`core/textbook/ma15-job-costing-contrasts.ts:31`）；清单 `zeroOverhead`（`AUDIT-04-inventory.md:1664`） |
| MA15-3 | 读各订单 `status`，两个独立门控：是否有 `inProcess`（谈 `workInProcess`）、是否有 `finished`（谈 `finishedGoods`），共四种组合：两类都有 / 仅在产 / 仅产成品 / 都没有（全部 `sold`） | 出站 “Say that `workInProcess` (jobs in process) and `finishedGoods` (finished, unsold) stay on the balance sheet and only `costOfGoodsSold` is this period's expense” 改为 “Say that `workInProcess` stays on the balance sheet only when a job is `inProcess`, and `finishedGoods` only when a job is `finished`; when every job is `sold` say nothing stays on the balance sheet. Only `costOfGoodsSold` is this period's expense” | 两类都有：MA-15 样例（J2 `finished`、J3 `inProcess`）。<br>仅在产：样例 J2 改 `sold`、J3 保持 `inProcess`（开发构造），断言只谈在产、不谈产成品留存。<br>仅产成品：样例 J3 改 `finished`（开发构造），断言只谈产成品、不谈在产留存。<br>都没有：清单 `allSoldUnder`（`AUDIT-04-inventory.md:1671`），断言说没有留在资产负债表的存货 |
| MA16-1 | 读已有 `direction`：`absorptionHigher` / `variableHigher` / `equal` | 出站 “State which profit is higher only from `direction`.” 改为 “State which profit is higher only from `direction`; when it is `equal`, say the two profits are equal and name neither as higher.”。演示与页面已有 `equal` 句，不改 | `absorptionHigher`：MA-16 样例。<br>`variableHigher`：`released`（`core/textbook/ma16-variable-costing-beginning.ts:37`）。<br>`equal`：清单 `fZero`、`tie12000`（`AUDIT-04-inventory.md:1695–1696`） |
| MA16-2 | 不判定：删去“partly”，门控不变 | 出站 “Say this period's overhead is partly deferred in ending inventory only when `retainedCurrentFixed` is above 0” 改为 “Say `retainedCurrentFixed` of this period's overhead is deferred in ending inventory only when it is above 0; do not call it part or all of the period's overhead”。演示留存句（`infra/demo-ai-variable-costing.ts:40–41`）不说“部分”，不改 | 部分留存：MA-16 样例。<br>全部留存：清单 `salesZero`（`:1700`）；`bothLayers`（`core/textbook/ma16-variable-costing-beginning.ts:67`）。<br>不留存：已有 `balanced`（`ma16-variable-costing-contrasts.ts:31`） |
| MA18-4 | 不判定：改为对联合成本为 0.00 也成立的说法（决定是否加工都不改变联合成本）。`decisions` 为空时不说的门控不变 | 演示 `:75–76` 改为“……加工与否都不改变联合成本，所以联合成本与加工决策无关。” / “… Processing or not does not change the joint cost, so it is irrelevant to the processing decision.”，删去“在分离点之前已经发生 / is incurred before split-off”。<br>出站 `:74` “`jointCost` was incurred before the split-off point.” 改为 “`jointCost` is the cost up to the split-off point.”；`:85–86` “because it is incurred either way” 改为 “because processing or not does not change it”。<br>页面 `joint.irrelevant` 改为“增量利润 = 可变现净值 − 分离点售价。加工与否都不改变联合成本，所以它与加工决策无关。” / “Increment = net realisable value − sales value at split-off. Processing or not does not change the joint cost, so it is irrelevant to the decision.” | 联合成本 > 0 且有决策：MA-18 样例。<br>联合成本 0.00 且有决策：清单 `zeroWithFurther`（`AUDIT-04-inventory.md:1796`）。<br>无决策：`noFurther`（`:1797`，三端都不说） |
| MA19-2 | `interest`：`charged`（`input.interestRate` 按精确小数不为 0）/ `none`（按精确小数为 0，`"0"`、`"0.00"` 都算）；连同已有 `repaidIn` 是否为空 | 钩子 `charged`：原句 “Repays principal with its interest in quarters N.”。<br>钩子 `none`：“Repays principal in quarters N; the interest rate is 0, so no interest is paid.”。<br>固定句 `:77` “then when principal and interest are repaid” 改为 “then when loans are repaid”。<br>演示 `charged`：原句不变。<br>演示 `none`：“季末先还最早的借款，利率为 0，不计利息：第 N 季还本 X 元。” / “Repaid at quarter end, earliest loans first; the rate is 0, so no interest: QN X principal.”，不说“付息 / interest”。<br>`repaidIn` 为空时不说（门控不变） | `charged`：MA-19 样例。<br>`none`：清单 `rate0`（`withMa19({ interestRate: "0" })`，`AUDIT-04-inventory.md:1829`）。<br>不还款：`noBorrowing`（`core/textbook/ma19-cash-budget-contrasts.ts:70`） |
| MA19-5 | 同上 `interest`；连同已有 `owedAtYearEnd` | 钩子 `owedAtYearEnd` 且 `charged`：原句。<br>钩子 `owedAtYearEnd` 且 `none`：“Some principal is still owed at year end; the interest rate is 0, so no interest accrues on it.”。<br>固定句 `:80–81` “interest accrued on a loan still owed stays out of cash until it is paid” 改为 “any interest accrued on a loan still owed stays out of cash until it is paid”。<br>演示 `:79–81` `charged`：原句；`none`：“年末仍有未还本金，利率为 0，不计利息：……” / “Still owed at year end; the rate is 0, so no interest accrues: …”，未还借款列表不再附“利息 0.00 元”。<br>演示原理段 `accrued`（`:89`、`:95`）只在 `owedAtYearEnd` 且 `charged` 时附上（`:113` 门控增加 `charged`）。<br>`owedAtYearEnd` 为假时不说（门控不变） | `owedAtYearEnd` 且 `charged`：`ma19-cash-budget-contrasts.ts:89` 的输入。<br>`owedAtYearEnd` 且 `none`：同一输入改 `interestRate "0"`（清单 `:1842`）。<br>年末无欠款：MA-19 样例 |

- MA19-2 / MA19-5 的 `none` 按输入利率精确为 0 判定（利息从未产生），不按舍入后的利息金额：利率不为 0 而某笔利息舍入为 0.00 时仍走 `charged`，按原句照引 0.00。判定函数开头注释写明这一点。
- MA15-3 读结果中各订单的 `status`（`jobStatuses`：`sold` / `finished` / `inProcess`，`core/contracts/job-costing-field-rule.ts:13`）；开工时核对上下文结果中该字段的名称，PR 正文写明。
- 表中“开发构造”“已有对照用例（开发在 PR 写明）”的输入：没有现成对照用例的，开发在测试中构造并注明关键数，不新增教材对照用例（不改教材共享面）。

### 3. 行为不变

- 各页样例的 ✦ 回答、出站文本与页面，除上表的句子外逐字不变；在 PR 中对 5 个样例各贴一次改前 / 改后的回答 diff（中英），MA-18 另贴页面结果区改前 / 改后截图。
- 已有的论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查原样通过；需要改预期的测试在 PR 正文逐条列出“哪一句、哪个输入、改前、改后”。
- 若某个反例下又出现清单未列的错句，记在 PR 正文，不在本任务修（P2 或另行立项），除非它与上表同一句。

### 4. 测试

- `cashBudgetAnswerClaims`：两个取值各至少一条单测，含“利率不为 0 但利息舍入为 0.00”仍为 `charged` 的一条。
- 规则 31 的三端：每个取值一条反例，断言
  - ✦ 演示回答中英各一次，**只断言被改的那一句**含或不含（例如 MA19-2 `none` 断言还款句不含“付息”，不断言全文不含“利息”）；
  - 出站：MA-19 断言钩子在每个取值下的内容；其余各页断言改写后的固定句原文，并以检索表 S2 为证；
  - 页面：MA18-4 在已有 `joint-products` 组件测试中断言 `joint.irrelevant` 新文案（中英），并断言 `zeroWithFurther` 下结果区不含“已发生 / incurred”；其余各行页面不共用判定，以检索表 S4 与清单页面判定位置为证。
- 优先加进已有测试文件：`packages/infra/test/demo-ai-{transfer-pricing,job-costing,variable-costing,joint-products,cash-budget}.test.ts`、`packages/core/test/application/` 下同名测试与已有页面组件测试。新测试文件各在 `scripts/test-shard-weights.json` 加一个键（`node scripts/ci.ts weights-check`）。

### 5. 检索表（规则 29）

PR 正文按编号逐行回应：原样贴出带 revision 与 pathspec 的完整命令和原始计数（改前取 `c506c71`，改后取最终 head）。未命中不作为“不存在”的证据。

| # | 检索 | 命令（`<rev>` 替换） | 原因 |
| --- | --- | --- | --- |
| S1 | 被改的演示句 | `git grep -n -e "只在两个部门之间分配利润" -e "only divides the profit" -e "在分离点之前已经发生" -e "incurred before split-off whatever" -e "付息" -e "interest counted from" -e "应计利息尚未支付" -e "accrued interest not yet paid" -e "未还借款的应计利息" -e "Accrued interest on a loan" <rev> -- "packages/infra/src/demo-ai-transfer-pricing.ts" "packages/infra/src/demo-ai-joint-products.ts" "packages/infra/src/demo-ai-cash-budget.ts"` | 改后 “只在两个部门之间分配利润”“only divides the profit”“在分离点之前已经发生”“incurred before split-off whatever” 必须为 0（全量改写，无分支）；MA-19 的命中都须在 `charged` 分支或原理段 `charged` 门控内（预算原理段 `:88` 的“还本付息”是一般原理，不在本任务内），逐条说明。MA-18 原理段 `:82`、`:88` 的一般原理（“联合成本在分离点之前发生”）不在本任务内，命中逐条注明 |
| S2 | 被改的出站固定句 | `git grep -n -e "only divides the company's gain" -e "the whole difference closes" -e "stay on the balance sheet" -e "which profit is higher" -e "partly deferred" -e "was incurred before the split-off" -e "incurred either way" -e "principal and interest are repaid" -e "interest accrued on a loan still owed" <rev> -- packages/core/src/application` | 改后 “only divides the company's gain”“partly deferred”“was incurred before the split-off”“incurred either way”“principal and interest are repaid” 必须为 0；其余在改写后的条件句中出现，逐条贴原文 |
| S3 | 有 `claims` 钩子的范围文件 | `git grep -l -E "^\s+claims[(:]" <rev> -- packages/core/src/application/ai-interpret-scopes` | 改前后数目不变（本任务不新增钩子，`cash-budget` 已在其中，只扩展） |
| S4 | 页面是否有同义论断 | `git grep -n -e "分配利润" -e "全部差额" -e "留在资产负债表" -e "部分推迟" -e "已发生" -e "还本付息" -e "应计利息" <rev> -- packages/web/src/management` | 页面不改（MA18-4 除外）的**辅助**依据；主依据是清单逐页的页面判定位置（见“来由”）。PR 正文在最终 head 上逐页复核这些位置仍如清单所述（行号漂移时贴新行号与原文）。改后 `joint-products-labels*.ts` 不再命中“已发生”；其他命中逐条说明是否为页面静态“会计原理”面板（不针对本次结果，不在本任务内），出现针对结果的同义论断时停下报 PO |
| S5 | 页面是否引入新判定函数 | `git grep -n "cashBudgetAnswerClaims" <rev> -- packages/web/src packages/core/src/contracts` | 函数名按第 1 节固定，不得改名。改后：`packages/web/src` 命中必须为 0；`packages/core/src/contracts` 中只在 `cash-budget.ts` 命中，不得以别名（`as`）或从其他 contracts 文件再导出（`export { … } from`、`export *` 指向的模块须逐个说明不含此名）。若确需改名，先报 PO 改本表，再按新名检索 |

## 冲突域

- **专属**：`infra/demo-ai-{transfer-pricing,joint-products,cash-budget}.ts`；`ai-interpret-scopes/` 下 `transfer-pricing.ts`、`job-costing.ts`、`variable-costing.ts`、`joint-products.ts`、`cash-budget.ts`；`core/contracts/cash-budget.ts` 中新增的导出；`web/src/management/joint-products-labels.ts` 与 `joint-products-labels-en.ts` 的 `joint.irrelevant` 一个键；对应测试。
- **共用**：`scripts/test-shard-weights.json`（只追加）。
- **不改**：MA-15、MA-16 的演示文件；除 `joint.irrelevant` 外的页面组件与 labels（含各页“会计原理”面板）；已有判定函数（含 `cashBudgetClaims`、`transferPricingClaims`）的签名与返回值；教材共享面（目录、路由枚举、导航、走查、样例数、对照用例文件）；`web/src/ai-interpret/`；`ai-interpret-scopes/registry.ts`；`ai-interpret-instructions.ts`；`calculator-instructions.ts`；contracts 子路径登记三处；任何计算函数的输出。
- 与 AUDIT-05、AUDIT-06 只在 `scripts/test-shard-weights.json` 上共用（只追加）。若在“不改”文件上冲突，说明越界，停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | `cashBudgetAnswerClaims` 在 `core/contracts/cash-budget.ts` 中单独导出；没有新增子路径；已有判定函数签名与返回值不变 | diff |
| 2 | 8 行全部按第 2 节改：每个取值的说法与表一致，中英同义 | diff + 演示测试 |
| 3 | 出站：MA-19 的还款与年末欠款说法由已有钩子按 `interest` 生成；MA-14、MA-15、MA-16、MA-18 的固定句与 MA-19 的两处固定句按第 2 节改写，不新增钩子 | diff + 说明生成测试 |
| 4 | 规则 31：第 2 节每个取值一条反例，✦ 中英与出站各断言一次，只断言被改的句子；MA18-4 页面有组件测试，其余页面以 S4 为证据 | 测试 + PR 正文 |
| 5 | 行为不变：5 个样例的 ✦ 回答、出站文本与页面除被改句外逐字不变，PR 贴改前 / 改后 diff。被改句分两类：**全量改写**（对所有输入都换新句，样例也变）——MA14-5 演示与出站、MA18-4 三端、MA15-2、MA15-3、MA16-1、MA16-2 的出站固定句、MA19 的两处出站固定句；**分支改写**（样例走保留原句的分支，样例上逐字不变）——MA19-2、MA19-5 的钩子与演示（含原理段门控） | PR 正文 + 测试 |
| 6 | 已有论断测试、✦ 回答测试、隐私测试、D990 长度测试、页面组件测试与教材走查通过（预期更新逐条列出） | Full |
| 7 | 检索表 S1–S5 逐行回应，命令原样、附原始计数（规则 29）；S5 的 `packages/web/src` 为 0 | PR 正文 |
| 8 | `cashBudgetAnswerClaims` 每个取值至少一条单测；新测试文件有分片权重 | 单测 + `weights-check` |
| 9 | 首屏 **±0**；联产品成本路由（`JointProducts`）与其入口 chunk 各 **≤ +64 B**（只因 `joint.irrelevant` 中英文案变化；变小同样允许，bundle-measure 中同时传 `--route <key>=+64` 与 `--chunk <key>=+64`，`<key>` 按 bundle-measure 输出的 manifest 键）；其余路由、chunk 与面板 **±0**（`cashBudgetAnswerClaims` 不被页面引入）。超出时停下按规则 17 报 TL，不自行放宽；不得为凑预算缩短可见文案 | bundle-measure，最终 head 的 Linux 原始数据（规则 8） |
| 10 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 11 | **独立 QA**（✦ 回答与页面文案对用户可见）：Demo 窗口外、真实 Windows Chrome、演示账套。每个取值的反例（MA-14 `noIdle`、`noRange`；MA-18 `zeroWithFurther`；MA-19 `rate0` 与年末欠款且利率 0）点 ✦ 取演示回答，中英各一次，核对改后的句子；MA-18 另在 `zeroWithFurther` 下核对结果区 `joint.irrelevant` 新文案（中英）；另用各页样例核对：分支改写的句子在样例上原句不变，全量改写的句子（MA14-5、MA18-4）在样例上已是新句。出站改写以说明生成测试为证，不要求 QA 取出站文本。证据为回答原文与截图 | QA 回执 |
| 12 | [S62 DoD](S62.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选。规则 13、14、20、21、24、26、30 不适用（不新增 ✦ 入口、页面、虚拟列表、状态改变操作，不改实时结果页），PR 中写明 | PR 正文 |

## 性能、可读性、R3

- 计算量不变：`cashBudgetAnswerClaims` 只做一次精确小数比较。
- 可读性：判定函数开头注释列出“字段 → 取值 → ✦ 句 → 出站句”的对应。具名函数 ≤ 80 行、嵌套 ≤ 3（D940）。
- R3：需要（改变 5 个范围的 ✦ 回答与出站文本，以及 MA-18 一条页面文案）。迁移：无。

## 不在范围

- 清单中的 P2 行（AUDIT-10…12）。
- 其他 P1 项（AUDIT-05…08）。
- 除 `joint.irrelevant` 外的页面文案；页面“会计原理”面板（含 `joint-products-labels-en.ts:13` 的 “The joint cost is sunk”）；✦ 回答 `principles` 段的一般原理（MA-18 `:82`、`:88`），**MA-19 `accrued` 一句的门控除外**（见第 2 节）；判定口径之外的措辞润色；教材对照用例文件。
- 发现清单事实与 main 不符时，停下报 PO（规则 18）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1155 | AUDIT-09（AUDIT-04 P1-戊）设计：<br>① 修 MA14-5、MA15-2、MA15-3、MA16-1、MA16-2、MA18-4、MA19-2、MA19-5 共 8 行；只改 ✦ 演示与 Copilot 出站，MA18-4 另改页面 `joint.irrelevant` 一个键（清单列页面为受影响端）；其余页面不改（清单逐页核对不共用判定，以检索表 S4 为辅证）；<br>② 优先中性说法：MA14-5 改为“转移价不改变转移本身给公司带来的收益，只决定两个部门各自的利润变化以及是否接受转移”（同时化解样例目标不一致时的字面张力）；MA18-4 三端改为“加工与否都不改变联合成本”，不再说“已经发生”；MA16-2 删去 “partly”；<br>③ 读已有字段：MA15-2 按 `differenceEffect`，MA15-3 按各订单 `status`，MA16-1 出站补 `equal` 分支；<br>④ MA-19 新增 `cashBudgetAnswerClaims`（`interest` charged / none，按输入利率精确为 0 判定，不按舍入后的利息），单独导出、不改 `cashBudgetClaims`、不新增子路径；扩展已有钩子，`accrued` 原理句门控增加 `charged`；函数名固定，S5 按实名与再导出检索；<br>⑤ 测试只断言被改的句子；规则 31 每个取值一条反例，三端各断言（MA18-4 页面有组件测试，其余页面以检索与清单页面判定位置为证）；<br>⑥ bundle：首屏 ±0，`JointProducts` 路由与入口 chunk 各 ≤ +64 B（只因文案），其余 ±0，超出即停下报 TL；需独立 QA；与 AUDIT-05、AUDIT-06 无共用业务文件，可并行 | 设计（PO 提议） | AUDIT-04 清单（#901）第六节；D1150；D1151；S60 规则 23、27；S61 规则 29–31（D1147） |
