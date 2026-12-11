# AUDIT-03 后续 2：FA 七页的论断统一判定（FA-8、FA-9、FA-10、FA-12、FA-19、FA-21、FA-22）

- 来源：[AUDIT-01 清单](AUDIT-01-inventory.md) 第 4 节“后续 2”，以及第 5 节两条顺带发现的裁定（#887，main `88b49f09`）。设计决定 D1145（PO 提议，待评审）。
- 排序：**在 [AUDIT-02](AUDIT-02-claims-to-contracts.md) 合并后开工**，沿用它立下的做法：判定函数放在 contracts 层，页面与 ✦ 共用。
- 基线：main `88b49f09`。前缀 `web/`、`core/`、`infra/` 分别指 `packages/web/src/`、`packages/core/src/`、`packages/infra/src/`。开工时若 AUDIT-02 已改动某行，以该行在新 main 上的位置为准，PR 正文中写明。

## 来由

清单中这 7 页的 B 行，页面组件与 ✦ 演示回答各自判断一次，目前没有共用的判定函数。清单第 5 节另有两处 ✦ 回答在条件不成立时仍然说出论断，PO 裁定见第 3 节。

## 设计

### 1. 位置

每页新建一个判定函数，放进该页**现有**的 contracts 子路径。这些子路径已登记在 `core/package.json` 导出与 `scripts/check-boundaries-data.mjs` 中（如 `contracts/inventory-write-down`、`contracts/profit-appropriation`），本任务**不改登记三处**。若实现中确实需要新子路径，停下报 PO。

| 页面 | 判定函数 | 模块 |
| --- | --- | --- |
| FA-8 | `inventoryCostingClaims` | `core/contracts/inventory-costing.ts` |
| FA-9 | `inventoryWriteDownClaims` | `core/contracts/inventory-write-down.ts` |
| FA-10 | `profitAppropriationClaims` | `core/contracts/profit-appropriation.ts` |
| FA-12 | `equityMethodClaims` | `core/contracts/equity-method.ts` |
| FA-19 | `bondPayableClaims` | `core/contracts/bond-payable.ts` |
| FA-21 | `revenueRecognitionClaims` | `core/contracts/revenue-recognition.ts` |
| FA-22 | `intangibleAssetClaims` | `core/contracts/intangible-asset.ts` |

函数名可由开发调整。判定用整数分（BigInt）或结果中已有的离散字段，不用显示文本或 `Number`。

### 2. 各页的论断（只覆盖清单中的 B 行）

| 页面 | 清单 B 行 | 判定字段（建议） | 页面原判定 | ✦ 原判定 |
| --- | --- | --- | --- | --- |
| FA-8 | `costing.lowest` / `.highest` | 两个字段，出自同一次比较：<br>`pageRanks`：每种方法标 `lowest`、`highest` 或不标。并列者都标出，三法全相等时都不标，与现有 `costRanks` 相同。<br>`fifoPosition`：`uniqueLowest` / `uniqueHighest` / `neither`，用严格不等，与现有 `rankSentence` 相同。<br>两字段**不能**相互推出：先进先出与加权平均并列最低时，页面标先进先出为最低，✦ 说“既不是唯一最低也不是唯一最高” | `costRanks`（`web/inventory/inventory-costing-result.tsx:16-28`） | `rankSentence` 严格不等（`infra/demo-ai-inventory-costing.ts:34-52`，`:40`、`:44`） |
| FA-9 | `writeDown.journalNone` | `noItemAdjusted`（每一项都无调整）、`netOffset`（合计无调整，但有项目调整） | `lines.length === 0`（`:137`、`:144`） | 合计 `direction === "none"`（`infra/demo-ai-inventory-write-down.ts:19-22`），见第 3 节 |
| FA-10 | `appropriation.flag.lossRecovered` | `lossRecovered`（弥补额 ≠ 0） | `lossRecovered !== "0.00"`（`web/equity/profit-appropriation-result.tsx:27`） | 不判定、总是说：演示 `infra/demo-ai-profit-appropriation.ts:11`；范围说明 `ai-interpret-scopes/profit-appropriation.ts:66`。见第 3 节 |
| FA-10 | `appropriation.flag.unrecovered` | `unrecoveredLoss`（可供投资者分配 < 0） | `startsWith("-")`（`:38`） | `infra/demo-ai-profit-appropriation.ts:33` |
| FA-12 | `equityMethod.memorandum` / `.excessLoss` | `lossUnrecognized`（未确认亏损 ≠ 0） | 判定 `const excess = result.unrecognizedLoss !== "0.00"`（`web/long-term-investment/equity-method-result.tsx:57`），在 `:79`、`:96` 使用 | `infra/demo-ai-equity-method.ts:45-46` |
| FA-19 | `bondPayable.side.debit` / `.credit` | 每行利息调整的 `side`：`debit` / `credit` / `none` | `isZero` / `startsWith("-")`（`web/financial-instruments/bond-payable-result.tsx:19-25`） | `infra/demo-ai-bond-payable.ts:38`、`:45` |
| FA-19 | `bondPayable.refusal.noEquity` / `.splitFails` | `equity`：`positive` / `zero` / `negative` | `isZero(equityComponent)`（`:95-100`） | `infra/demo-ai-bond-payable.ts:103` |
| FA-21 | `revenue.discount` / `.premium` | `pricing`：`discount` / `premium` / `none` | `=== "0.00"` / `startsWith("-")`（`web/revenue/revenue-recognition-result.tsx:26-27`） | `infra/demo-ai-revenue-recognition.ts:32` |
| FA-22 | `intangible.noLoss` / `.loss` | 每次测试的 `impaired` | `isZero(test.loss)`（`web/intangible/intangible-assets-result.tsx:60`） | `infra/demo-ai-intangible-asset.ts:55` |
| FA-22 | `intangible.asset` / `.noAsset` | `assetRecognised`（资本化额 ≠ 0） | `!isZero(capitalised)`（`:135`） | `infra/demo-ai-intangible-asset.ts:14-15`；范围说明 `ai-interpret-scopes/intangible-asset.ts:65-66` |

- 页面与 ✦ 演示回答都改为读判定函数。范围说明里要求模型“自行看数”的同一论断，改为通过 `claims?(context)` 钩子（`registry.ts:109`）按字段生成，写法照 `cashBudgetClaimsInstruction`；只说“先说明是否形成”这类顺序要求、不作判断的说明保留。
- **C′ 行与清单中的 C 行不在本任务内**（理由见 D1145 ④）。

### 3. 两条顺带发现的裁定（并入本任务）

两处 ✦ 回答的结论与事实不符，属于缺陷，不是措辞问题。所在页面本来就在本任务内，判定函数也要在这里新建，所以并入本任务，不单独立项。AUDIT-01“不在范围”中的“✦ 回答文本”这一条，对下面两处**不适用**；其他 ✦ 句子的措辞仍不改。

**(a) FA-9“本期无需调整”**

- 跌价准备逐项计提、逐项转回，分录也逐项作。合计净额为 0，不等于本期没有调整。
- 规则：
  - `noItemAdjusted`（每一项的调整额都为 0）：页面显示 `writeDown.journalNone`，✦ 说“应有准备与已有准备相等，本期无需调整”（原句不变）；
  - `netOffset`（合计无调整，但至少一项有调整）：页面照常列出逐项分录，不显示 `journalNone`；✦ 改说“各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录”（英文同义），不得出现“本期无需调整”“nothing is adjusted”；
  - 其余情况：✦ 按合计方向说净计提或转回（原句不变）。
- 反例（已用 `calculateInventoryWriteDown` 在 `88b49f09` 上实算）：

  | 项目 | 成本 | 售价 | 已有准备 |
  | --- | ---: | ---: | ---: |
  | 甲 | 100,000 | 90,000 | 0 |
  | 乙 | 100,000 | 100,000 | 10,000 |

  两项的完工成本与销售费用都为 0。结果：合计应有准备 10,000.00、已有准备 10,000.00，合计方向 `none`；逐项分录两笔：甲计提 10,000.00，乙转回 10,000.00。改动前 ✦ 说“本期无需调整”，页面却列出两笔分录。这组输入加入 FA-9 对照用例（`core/src/textbook/` 下，命名由开发定）。

**(b) FA-10“已弥补”**

- 弥补额为 0 时不能说“先弥补以前年度亏损 0.00 元”。
- 规则：`lossRecovered` 为真时，`reservesSentence`（`infra/demo-ai-profit-appropriation.ts:8-13`）保留弥补亏损的分句；为假时去掉该分句，直接从“提取基数为 {base} 元”说起（英文同义）。页面 `appropriation.flag.lossRecovered` 读同一字段。
- 范围说明同样受限：从 `profitAppropriationInstructions` 的静态文字（`ai-interpret-scopes/profit-appropriation.ts:66`）删去“the `lossRecovered` makes good a loss brought forward”，改由 `claims?(context)` 钩子（`registry.ts:109`）按 `lossRecovered` 生成：
  - 为真时，要求先说弥补额弥补了以前年度亏损；
  - 为假时，要求不说本年弥补了亏损，直接从 `appropriationBase` 说起。
  
  生成的说明在两种输入下各测一次。
- 反例：现有对照用例 `profitForward`（`core/src/textbook/fa10-profit-appropriation-contrasts.ts:81`，期初未分配利润 30,000，弥补额 0.00）。
  - 断言只针对“本年已弥补亏损”这一句：中文回答不含“先弥补以前年度亏损”，英文不含“first makes good”。
  - **不**断言全文不含“弥补”。一般原则（`infra/demo-ai-profit-appropriation.ts:61`）与“尚未弥补的亏损”提示（`:33-36`）是正当内容，保持不变。
  - 另有三个弥补额为 0.00 的对照用例（同文件 `:112`、`:142`、`:174`），同样断言。

### 4. 行为不变；分叉时以精确判定为准

- 除第 3 节两处有意的修正外，7 页原有的论断测试、✦ 回答测试、教材走查与对照用例全部原样通过。
- 每页提交一条参数化测试：对该页样例与 `core/src/textbook/` 下的全部对照用例，断言新判定与原组件表达式、原 ✦ 表达式三者结论相同（原表达式在测试里重写）。第 3 节的两处在测试中列为已知差异，并断言新结论。
- FA-8 分两组比对：`pageRanks` 对原 `costRanks`，`fifoPosition` 对原 `rankSentence` 的分支，不能互相代替。另加一个部分并列用例：先进先出与加权平均的发出成本相同，都低于移动平均。预期页面把先进先出、加权平均都标为最低，移动平均标为最高；✦ 说先进先出“既不是唯一最低也不是唯一最高”。用例数据由开发构造，并在测试中注明三法的发出成本。
- 若还有其他分叉：以精确判定为准，把该输入加为对照用例，在 PR 正文写明“哪一句、哪个输入、改前、改后”。分叉超过 2 处，或涉及判定口径本身，停下报 PO。

### 5. 测试

- 每个判定函数有单测，每个字段至少一真一假。FA-9 的 `netOffset` 用第 3 节反例。
- 每个改动的文案键有组件测试，用成立与不成立两组输入，中英各一。
- ✦：每个改为读判定函数的句子，演示回答测试用同样两组输入断言含或不含；第 3 节两处中英各断言一次。改动的范围说明另有说明生成测试。
- 新测试文件各在 `scripts/test-shard-weights.json` 加一个键（`node scripts/ci.ts weights-check`）。

## 冲突域

- **专属**：
  - 上表 7 个 contracts 模块；
  - 7 页的结果组件与 labels；
  - `infra/demo-ai-inventory-costing.ts`、`demo-ai-inventory-write-down.ts`、`demo-ai-profit-appropriation.ts`、`demo-ai-equity-method.ts`、`demo-ai-bond-payable.ts`、`demo-ai-revenue-recognition.ts`、`demo-ai-intangible-asset.ts`；
  - 需要改用钩子的范围说明文件（至少 `ai-interpret-scopes/intangible-asset.ts`）；
  - FA-9 新增的对照用例；
  - 对应测试。
- **共用（只追加）**：`scripts/test-shard-weights.json`。
- **不改**：教材共享面（目录、路由枚举、导航、走查、样例数）；`web/src/ai-interpret/`；解读注册文件与 `calculator-instructions.ts`；contracts 子路径登记三处；任何计算函数的输出；AUDIT-02 的 5 页。
- 若在上述“不改”文件上冲突，说明越界，停下报 PO 与 TL。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 7 个判定函数在各自现有的 contracts 模块中；没有新增子路径 | diff |
| 2 | 7 页清单中的 B 行全部改为从判定函数取值，组件里不再有 `startsWith("-")`、`isZero(`、`=== "0.00"`、`!== "0.00"`、`.length === 0` 这类论断条件（PR 附 `git grep` 结果，逐条说明剩余命中为何不是论断） | diff + PR 正文 |
| 3 | 7 页的 ✦ 演示回答与相关范围说明读同一判定函数，不再自行判断 | diff + 演示测试 |
| 4 | FA-9：第 3 节反例下，页面列出两笔分录且不显示 `journalNone`；✦ 中英都不含“本期无需调整”“nothing is adjusted”，并说明计提与转回相互抵消、仍需逐项作分录；FA-9 样例回答不变 | 组件测试 + 演示测试 |
| 5 | FA-10：在 `profitForward` 等 4 个弥补额为 0 的对照用例下，✦ 中英回答都不含“本年已弥补亏损”这一句（不断言全文不含“弥补”）；生成的范围说明在弥补额为 0 与不为 0 时各测一次；FA-10 样例（弥补 20,000.00）的回答不变 | 演示测试 + 说明生成测试 |
| 6 | 行为不变：每页的三方一致参数化测试已提交，第 3 节两处列为已知差异；其他分叉在 PR 正文逐条列出 | 单测 + PR 正文 |
| 7 | 判定函数每个字段一真一假；每个改动的文案键有成立 / 不成立组件测试，中英各一 | 单测 + 组件测试 |
| 8 | 已有论断测试、✦ 回答测试、隐私测试、D990 长度测试与教材走查原样通过（第 3 节两处的预期更新除外，PR 中逐条列出） | Full |
| 9 | 首屏 ±0；7 页路由各 ≤ +256 B（D1143，不设例外）；其余路由与 chunk ±0 | bundle-measure：每条放宽的路由用 `--route <routeKey>=+N`；该路由下实际增长的每个物理 chunk 另给 `--chunk <chunkKey>=+M`（M ≤ N），或在 PR 中说明没有单独的 chunk 增长。未列出的 chunk 按精确 ±0 检查；`=+0` 只用于允许缩小、但不许增长的 chunk。不放宽无关预算 |
| 10 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据（规则 8）；需要放宽时按规则 17 报 TL | PR 正文 |
| 11 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 12 | 独立 QA 在 Demo 窗口外、真实 Windows Chrome：FA-9 用第 3 节反例，FA-10 用 `profitForward`，分别核对页面与 ✦；另抽 FA-19、FA-22 各一组成立与不成立输入 | QA 回执 |
| 13 | [S61 DoD](S61.md#dod三份任务书共用逐条勾选后才能请求合并) 逐条勾选。规则 13、14、20、21、24、26 不适用（不新增 ✦ 入口、页面、虚拟列表或状态改变操作），PR 中写明 | PR 正文 |

## 性能、可读性、R3

- 不改变计算量。
- 可读性：判定函数开头注释列出“字段 → 页面文案键 → ✦ 句”的对应（[S61 可读性](S61.md#可读性三份任务书共同要求)）。
- R3：需要（改动界面文案的显示条件与两处 ✦ 回答）。迁移：无。

## 不在范围

C′ 行与 C 行；第 3 节以外的 ✦ 措辞；判定口径本身的修改（发现有误时停下报 PO）；AUDIT-02 的 5 页。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1145 | AUDIT-03（AUDIT-01 后续 2）设计，以及清单顺带发现的裁定：<br>① 处理清单中 FA-8、FA-9、FA-10、FA-12、FA-19、FA-21、FA-22 的 B 行，在 AUDIT-02 合并后开工；每页在**现有** contracts 子路径中新建判定函数，不新增子路径；页面、✦ 演示回答与要求模型自行看数的范围说明都只读判定函数；<br>② FA-9：`netOffset`（合计无调整、但有项目调整）时，✦ 不得说“本期无需调整”，改说计提与转回相抵、仍需逐项作分录；只有 `noItemAdjusted` 时才说无需调整，并显示 `journalNone`；反例（甲：成本 100,000、售价 90,000；乙：成本 100,000、售价 100,000、已有准备 10,000）加入对照用例；<br>③ FA-10：弥补额为 0 时，✦ 演示回答去掉“先弥补以前年度亏损”分句，范围说明也改为按同一字段生成；测试只断言这一句不出现，不断言全文不含“弥补”；这两处缺陷并入本任务，不单独立项，是 AUDIT-01“✦ 文本不在范围”的仅有例外；<br>④ C′ 行（FA-23 `noPotential`、MA-8、MA-12 `extraHourZero`、MA-13 舍入相同、MA-18 `noDecision`、MA-19 `noRepayment`）不纳入后续任务：只有页面一处判定，没有分叉；今后 ✦ 若要说出其中任何一句，须先把判定移入该页判定函数（规则 23）；<br>⑤ 行为不变（第 3 节两处除外），以三方一致参数化测试证明；FA-8 的页面并列标注与 ✦ 唯一性判断分开比对，并加一个部分并列用例；<br>⑥ 预算：首屏 ±0，7 页路由各 ≤ +256 B（D1143，不设例外）；增长的物理 chunk 各自显式放宽，不超过所属路由的限额；其余 ±0 | 质量（PO 提议） | 本文；AUDIT-01 清单（#887）第 4、5 节；D1143；D1144；S60 规则 23、27；CAS 1 第十五条（逐项计提） |
