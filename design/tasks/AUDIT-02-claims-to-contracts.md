# AUDIT-02 后续 1：论断判定移到 contracts 层（FA-23、MA-19、MA-9、MA-12、MA-14）

- 来源：[AUDIT-01 清单](AUDIT-01-inventory.md) 第 4 节“后续 1”（#887，main `88b49f09`）。设计决定 D1144（PO 提议，待评审）。
- 排序：先于 [AUDIT-03](AUDIT-03-claims-unify-fa.md)。本任务立下“判定函数放 contracts 层、页面与 ✦ 共用”的做法，AUDIT-03 照做。
- 基线：main `88b49f09`。下文 `path:line` 都在这个提交上核对过；前缀 `web/`、`core/`、`infra/` 分别指 `packages/web/src/`、`packages/core/src/`、`packages/infra/src/`。

## 来由

AUDIT-01 盘点了 35 个计算器页，其中 12 页是 B 类：页面在组件里自己算一次条件，✦ 在另一处再算一次，两处可能分叉（S60 #885 的“年末借款已全部还清”就是这类问题）。A 类为 0 页。

本任务处理其中 5 页：

- 两页已经有判定函数，但放在 `application` 层，页面导入不了：
  - FA-23 的 `earningsPerShareClaims`（`core/application/earnings-per-share.ts:44`）；
  - MA-19 的 `cashBudgetClaims`（`core/application/cash-budget.ts:40`）。
- 三页需要新建判定函数：MA-9、MA-12、MA-14。

## 设计

### 1. 位置：放进现有 contracts 子路径，不新增子路径

| 页面 | 判定函数 | 移入（或新建于） | 入参 |
| --- | --- | --- | --- |
| FA-23 | `earningsPerShareClaims` 与类型 `EarningsPerShareClaims` | `core/contracts/earnings-per-share.ts` | `EarningsPerShareInput`（不变） |
| MA-19 | `cashBudgetClaims` 与类型 `CashBudgetClaims`、`CashBudgetContextResult` | `core/contracts/cash-budget.ts` | 白名单结果（不变） |
| MA-9 | 新建 `specialOrderClaims` | `core/contracts/special-order.ts` | 计算结果 |
| MA-12 | 新建 `productMixClaims` | `core/contracts/product-mix.ts` | 计算结果 |
| MA-14 | 新建 `transferPricingClaims` | `core/contracts/transfer-pricing.ts` | 计算结果 |

- `core/application/earnings-per-share.ts` 与 `cash-budget.ts` 原样重新导出这两个函数和类型。`infra` 与 `ai-interpret-scopes/*` 的导入路径不变。
- 这 5 个子路径都已登记在 `core/package.json` 导出、`scripts/check-boundaries-data.mjs` 的 `applicationContracts` 与 `core/test/package-exports.test.ts` 中，本任务**不改这三处**。若实现中确实需要新子路径，停下报 PO。
- 判定函数只读入参，不读页面状态与语言；返回值是布尔值、枚举或数字文本。句子由页面 labels 与 ✦ 各自组织，但是否说某句只由这里决定（规则 23、27）。

### 2. 各页的论断（只覆盖清单中的 B 行）

| 页面 | 清单 B 行（文案键） | 判定字段 | 页面改为 | ✦ 改为 |
| --- | --- | --- | --- | --- |
| FA-23 | `eps.lossNote`、`eps.noneDilutive` | `lossAntidilutive`、`noneDilutive`（已有） | `DilutionNote`（`web/earnings/earnings-per-share-result.tsx:95-99`）调用 `earningsPerShareClaims(input)`，不再按显示结果判断 | 不变（已用） |
| MA-19 | `cash.noOutstanding` / `cash.noLoan` | `allRepaid`、`noBorrowing`（已有） | 删除组件内的 `Number(borrowed) > 0`（`web/management/cash-budget-result.tsx:28-29`、`:122`），改为调用 `cashBudgetClaims(result)`：`allRepaid` → `noOutstanding`，`noBorrowing` → `noLoan` | 不变（已用） |
| MA-9 | `specialOrder.spare` / `.displaced` | `withinCapacity`（挤占件数为 0） | 删除 `displacedUnits === "0"`（`web/management/special-order-result.tsx:21`） | `infra/demo-ai-special-order.ts:40` 改为读 `withinCapacity` |
| MA-9 | `specialOrder.negativeOpportunity` | `negativeOpportunity`（机会成本 < 0） | 删除 `startsWith("-")`（`:136-137`） | 从范围说明的静态文字（`ai-interpret-scopes/special-order.ts:63-64`）删去“A negative opportunity cost means…”，改为通过范围钩子 `claims?(context)`（`registry.ts:109`）按 `negativeOpportunity` 生成这一句，写法照 `cashBudgetClaimsInstruction`（`ai-interpret-scopes/cash-budget.ts:89`、`:114`） |
| MA-12 | `productMix.notOptimal` | `rankingNotOptimal`（对照差额 < 0） | 删除 `startsWith("-")`（`web/management/product-mix-result.tsx:186`） | `infra/demo-ai-product-mix.ts:66` 改为读该字段 |
| MA-14 | `transfer.change.slightGain` / `.slightLoss`、`transfer.word.slightGain` / `.slightLoss` | 每个变化项的 `tone`：`gain` / `loss` / `zero` / `slightGain` / `slightLoss`（与现有 `Tone` 相同：`effect` 不为 `zero` 而显示为 0.00 时取 `slight*`） | `toneOf`（`web/management/transfer-pricing-wording.ts:29-33`）改为读该字段 | `infra/demo-ai-transfer-pricing.ts:19` 改为读该字段 |

- **判定必须用精确值**，不能用显示文本，也不能用 `Number`。“为 0”“为负”按整数分（BigInt）或计算结果里已有的离散字段判断。字段名可以由开发调整，但须在 PR 正文中逐行对照上表。
- **C′ 行不在本任务内**（FA-23 `noPotential`、MA-12 `extraHourZero`、MA-19 `noRepayment`）：只有页面这一处判定，没有分叉。理由见 D1145 ④。

### 3. 行为不变；分叉时以精确判定为准

- 这 5 页原有的论断测试、✦ 回答测试、教材走查与对照用例全部原样通过。
- **FA-23 的入参差异**：`earningsPerShareClaims` 的入参是 input，按精确值判断；页面现在按显示结果（`shown`）判断。PR 中须提交一条参数化测试，对 FA-23 样例与 `core/textbook/` 下的全部 FA-23 对照用例逐个断言：改动前页面的判断（用原表达式在测试里重写）与 `lossAntidilutive` / `noneDilutive` 的结论相同。
  - 若有输入两者不同，以 `earningsPerShareClaims` 为准（D1135 ⑤），把该输入加为对照用例，在 PR 正文写明“哪一句、哪个输入、改前、改后”。
- 其余 4 页同样处理：对该页样例与全部对照用例，断言新判定与原组件表达式、原 ✦ 表达式三者结论相同。若有分叉，按精确判定，并在 PR 中逐条列出。
  - 分叉超过 2 处，或分叉涉及判定口径本身（不只是 0 与 −0.00、舍入这类边界），停下报 PO。

### 4. 测试

- 每个判定函数有单测：每个字段至少一真一假，输入优先复用已有对照用例（`core/src/textbook/*-contrasts.ts`）。
- 每个改动的文案键有组件测试，用成立与不成立两组输入，中英各一，断言页面显示或不显示该句。
- MA-9、MA-12、MA-14 的 ✦：演示回答测试用同两组输入断言含或不含对应论断。MA-9 的范围说明测试断言生成的说明在成立时含、不成立时不含该句。
- 新测试文件各在 `scripts/test-shard-weights.json` 加一个键（`node scripts/ci.ts weights-check`）。

## 冲突域

- **专属**：
  - 上表 5 个 contracts 模块；
  - `core/application/earnings-per-share.ts`、`cash-budget.ts`（只改为重新导出）；
  - 5 页的结果组件与 labels；
  - `infra/demo-ai-special-order.ts`、`demo-ai-product-mix.ts`、`demo-ai-transfer-pricing.ts`；
  - `ai-interpret-scopes/special-order.ts`；
  - 对应测试。
- **共用（只追加）**：`scripts/test-shard-weights.json`。
- **不改**：教材共享面（目录、路由枚举、导航、走查、样例数）；`web/src/ai-interpret/`；解读注册文件与 `calculator-instructions.ts`；contracts 子路径登记三处；任何计算函数的输出。
- 与 S61 的 FAMA-48、FAMA-49 没有共用文件。若在上述“不改”文件上冲突，说明越界，停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 两个已有判定函数移入 contracts 模块，`application` 只重新导出；三个新判定函数在各自的 contracts 模块中；没有新增子路径 | diff |
| 2 | 5 页清单中的 B 行全部改为从判定函数取值，组件里不再有 `Number(`、`startsWith("-")`、`=== "0"`、`=== "0.00"` 这类条件（PR 附 `git grep` 结果） | diff + PR 正文 |
| 3 | MA-9、MA-12、MA-14 的 ✦（演示回答与 MA-9 范围说明）读同一判定函数，不再自行判断 | diff + 演示测试 |
| 4 | 行为不变：FA-23 参数化一致性测试已提交；其余 4 页三方一致测试已提交；如有分叉，PR 正文逐条列出 | 单测 + PR 正文 |
| 5 | 判定函数每个字段一真一假；每个改动的文案键有成立 / 不成立组件测试，中英各一 | 单测 + 组件测试 |
| 6 | 已有论断测试、✦ 回答测试、隐私测试、D990 长度测试与教材走查原样通过 | Full |
| 7 | 首屏 ±0；FA-23、MA-19 路由各 ≤ +512 B（D1143 +256 B 的例外，TL 已批准，见 D1144 ⑤）；MA-9、MA-12、MA-14 路由各 ≤ +256 B；其余路由与 chunk ±0 | bundle-measure：每个放宽的路由用 `--route <routeKey>=+N`。该路由下实际增长的每个物理 chunk，另给 `--chunk <chunkKey>=+M`（M ≤ N），或在 PR 中说明没有单独的 chunk 增长。未列出的 chunk 按精确 ±0 检查；`=+0` 只用于允许缩小、但不许增长的 chunk。不放宽无关预算 |
| 8 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据（规则 8）；需要放宽时按规则 17 报 TL | PR 正文 |
| 9 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 10 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome 抽查 FA-23、MA-19 与 MA-9：每页用成立与不成立两组输入确认页面与 ✦ 一致 | QA 回执 |
| 11 | [S61 DoD](S61.md#dod三份任务书共用逐条勾选后才能请求合并) 逐条勾选。规则 13、14、20、21、24、26 不适用（不新增 ✦ 入口、页面、虚拟列表或状态改变操作），PR 中写明 | PR 正文 |

## 性能、可读性、R3

- 不改变计算量；页面只多调用一次判定函数。
- 可读性：判定函数开头注释列出“字段 → 页面文案键 → ✦ 句”的对应；文案键名表达条件，不在组件里拼接条件句（[S61 可读性](S61.md#可读性三份任务书共同要求)）。
- R3：需要（改动界面文案的显示条件）。迁移：无。

## 不在范围

C′ 行；✦ 回答的措辞（只改“是否说”的判定来源，不改句子）；判定口径本身的修改（发现有误时停下报 PO）；AUDIT-03 的 7 页。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1144 | AUDIT-02（AUDIT-01 后续 1）设计：<br>① 处理清单中 FA-23、MA-19、MA-9、MA-12、MA-14 的 B 行；判定函数放进各页**现有**的 contracts 子路径，不新增子路径、不改三处登记；`earningsPerShareClaims`、`cashBudgetClaims` 从 application 移入 contracts，application 只重新导出；MA-9、MA-12、MA-14 新建判定函数；<br>② 页面与 ✦（演示回答，以及 MA-9 的范围说明）都只读判定函数，组件里不再自行比较；判定用精确值或离散字段，不用显示文本或 `Number`；<br>③ 行为不变，以参数化测试证明：FA-23 的原页面判断与 `earningsPerShareClaims` 一致，其余 4 页新判定与原组件、原 ✦ 三方一致；如有分叉以精确判定为准并在 PR 中逐条列出，超过 2 处或涉及口径时停下报 PO；<br>④ 先于 AUDIT-03 合并，立下后续沿用的模式；<br>⑤ 预算：首屏 ±0；MA-9、MA-12、MA-14 路由各 ≤ +256 B（D1143）。**FA-23、MA-19 路由各 ≤ +512 B，是 D1143 每路由 +256 B 的例外，由 TL 按规则 17 批准**；理由是判定函数要从 application 移入 contracts，并整体进入这两页的路由 chunk。例外只适用于这两条路由。路由限额与物理 chunk 限额分开给出：增长的 chunk 各自显式放宽，不超过所属路由的限额；未列出的 chunk 为精确 ±0；其余 ±0 | 质量（PO 提议；⑤ 的例外由 TL 批准） | 本文；AUDIT-01 清单（#887）；D1143；S60 规则 17；TL 对 #888 的授权；D1135 ⑤；D1136；S60 规则 23、27 |
