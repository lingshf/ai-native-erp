# AUDIT-13 D990 保留论断的随机搜索守护，并修 FA-8 与 FA-11 的英文超限

- S63 第 ① 项（[S63](S63.md#有序-backlogd1163)），设计决定 D1165（PO 提议，待评审）。
- 基线：main `9be9f4f`。与 FAMA-51、AI-31 无合并顺序；三项只在 `scripts/test-shard-weights.json` 和登记表上共用（见“冲突域”），合并前 rebase 到最新 main。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 只改测试支持代码与两个演示回答文件的英文句子；不加迁移，不改契约、页面与 Copilot 出站。独立 QA：**需要**（✦ 演示回答对用户可见）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/AUDIT-13-d990-claim-preserving-search.md` @ `<main 上的提交>`”（规则 22）。

## 来由

D990 规定每条 ✦ 演示回答在中英 × 教学开关四种组合下都不超过 `aiInterpretLimits.answer`（1200 字）。S62 有三次超限只在评审或 QA 中被发现（#905 FA-13 1201 字；#907 FA15-2 1209 / 1236 字；AUDIT-12 设计评审 MA-9 1300 字），见 [S62 回顾问题一](S62.md#问题一d990-长度守护靠人在评审中找)。

现有守护的两处不足（基线 `9be9f4f`）：

- `widest()`（`packages/infra/test/support/demo-answer-widest.ts:135`）按字段顺序贪心加宽，每个字段取第一个仍被接受的最长候选，不回头试其他组合。最长的数字不一定产生最长的回答。
- 论断函数（`calculatorCases` 的第四个参数，`demo-answer-cases-calculators.ts:109–114`）只有 MA-5（`:399–404`）和 MA-8…13（`demo-answer-cases-audit-08.ts:97–183`）七个范围传入，FA 各范围都没有。加宽后可能落入更短的分支，最长的句子就没有被测到。

PO 在基线上用保留论断的种子随机搜索复核了 16 个计算器范围，找到现守护漏掉的两处超限（规则 34：已用下方临时测试在 `9be9f4f` 上重放，运行后删除）。

| 范围 | 输入（完整 JSON） | 计算状态 | zh 教学 | zh 非教学 | en 教学 | en 非教学 | 现守护最大 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `inventoryCosting`（FA-8） | `{"openingQuantity":"99999999","openingUnitCost":"5530911399.94","movements":[{"label":"3/5","kind":"purchase","quantity":"999999999","unitCost":"999999999999.97"},{"label":"3/10","kind":"issue","quantity":"943989721","unitCost":""},{"label":"3/18","kind":"purchase","quantity":"9","unitCost":"0.49"},{"label":"3/25","kind":"issue","quantity":"999","unitCost":""}],"salesRevenue":"93.90"}` | `value` | 658 | 475 | **1217** | 790 | 1186（“FA-8 at the input bounds”） |
| `deferredTax`（FA-11） | `{"taxRate":"44.19","accountingProfit":"5349588.82","nonDeductibleExpenses":"863298221.91","exemptIncome":"10.99","items":[{"item":"receivable","openingCarrying":"999999999.99","openingTaxBase":"0.99","closingCarrying":"795476.29","closingTaxBase":"403243042.73"}]}` | `ok` | 485 | 303 | **1211** | 654 | 1195（“FA-11 at the input bounds”） |

重放方法：在 `packages/infra/test/` 下临时建一个测试，对上表两个输入调用 `calculateInventoryCosting` / `calculateDeferredTax`（`@erp/core/application`），把 `{ scope, teaching, language, inputs, result }` 交给 `demoInterpretAnswer`（`packages/infra/src/demo-ai-interpret.ts`），记录四种组合的长度；`npx vitest run <该文件>` 输出即上表，运行后删除。

PO 原型的其他结果（同一搜索与现守护最大之比，均未超限）：`transferPricing` 1181 / 1171、`jobCosting` 1171 / 1168、`profitAppropriation` 1090 / 1072、`processCosting` 1018 / 987、`keepOrDrop` 906 / 866、`inventoryWriteDown` 858 / 823。原型只覆盖 16 个范围，其余计算器范围未搜索，**不能据此认为它们不超限**。

## 设计

### 1. 搜索框架（新测试支持文件）

新文件 `packages/infra/test/support/demo-answer-search.ts`，导出一个函数，例如：

`searchCases(scope, calculate, starts, options?) → AnswerCase[]`

- **起点**：`starts` 为该范围已登记的样例、对照用例与反例输入（与 `calculatorCases` 同一份列表，不另造）。
- **保留论断**：候选必须同时满足：
  1. 计算状态与起点**相同**（起点本身不是 `invalid`；不只是“不是 `invalid`”）；
  2. 若有论断函数，取值与起点相同；
  3. **句型骨架相同**：中英 × 教学开关四种回答各自把数字（正则 `/[-−]?\d[\d,.]*%?/g`）替换成 `#` 后，与起点同一模式的骨架逐字相同。

  第 3 条对所有范围都适用，不依赖各范围是否有论断函数。它保证搜索只在“同一条句子”内加长数字，不会跑到另一条分支。
- **变异**：每轮随机选一个数字叶子，按比例取：同位数全 9、10 的幂、0、随机位数的随机数字；保留原小数位数；整数位数不超过该字段的 schema 上限。只改数字叶子，不改枚举、标签与行数。
- **四种模式各自搜索**：中文教学、中文非教学、英文教学、英文非教学四种模式**各跑一条爬山**，各自只以本模式的回答长度排序：候选被接受且本模式回答不短于本模式当前值时替换本模式的当前值。某次变异使中文或非教学回答变长而英文教学变短时，只在英文教学那条爬山中被丢弃，不影响其他模式。每个起点、每种模式固定轮数（默认 400）。
- **确定性**：种子固定（如 `20261212`），用仓内自写的小型伪随机数生成器，不用 `Math.random`。同一提交上多次运行结果相同；失败信息打印种子、起点名与输入 JSON，便于复现。
- **输出**：每个起点、每种模式返回本模式搜索到的最长候选 `{ name: "<起点> searched <模式>", mode, context }`（共四个）。长度测试对每个候选断言**本模式** ≤ 1200；另三种模式也一并断言 ≤ 1200（附带检查，不替代各模式自己的搜索）。

### 2. 覆盖断言

新测试文件 `packages/infra/test/demo-ai-answer-search.test.ts`（在 `scripts/test-shard-weights.json` 登记一个键，`node scripts/ci.ts weights-check`）：

- 对每个已登记范围运行搜索，四种组合都 ≤ `aiInterpretLimits.answer`，并通过 `aiInterpretResultSchema`（照 `demo-ai-answer-limit.test.ts` 的断言写法）。
- **覆盖**：`demo-ai-answer-limit.test.ts` 用例表中，凡上下文含 `inputs` 或 `input` 键的范围（即由输入重算的计算器范围），都必须在搜索中登记；否则失败。测试从用例表自动取该集合，不手写。确实不宜随机变异的范围（例如输入只有枚举），在同一文件中列入例外表并逐个写理由，PR 正文贴出该表。
- **时间**：每个搜索测试文件在 CI Linux 上 ≤ 15 s。超出时可降低轮数，但每个起点每种模式不少于 200 轮；降到下限仍超出时，按范围拆成多个测试文件由 CI 并行运行，框架代码不变，每个文件各登记分片权重，不放宽单文件预算（D1170）。PR 正文贴出本地与 CI 的耗时。
- 后续新增或改动 ✦ 演示句子的任务，按规则 33 在本框架登记（S63 起写入共用 DoD）。
- **非计算范围**（上下文是从账簿读出的记录，不是由输入重算的，例如 `dimensionConfig`、AI-31 的 `tradeConfig`）不进入本框架，规则 33 对它们的长期等价要求是：每类记录一个**最宽上下文**（各字段取 schema 上限，且覆盖论断清单的每个取值）加一个**种子随机记录**测试（固定种子、合法记录不少于 500 个，失败时打印种子与上下文），四种模式都 ≤ 1200，并附结构上界。这两个测试写在该范围自己的演示测试中，不登记到本框架的覆盖断言。

### 3. 修 FA-8 与 FA-11 的英文回答

- 改 `packages/infra/src/demo-ai-inventory-costing.ts` 与 `packages/infra/src/demo-ai-deferred-tax.ts` 的英文句子，使**所有合法输入**的英文回答（教学开、关）都 ≤ 1200。
- **先缩固定文字，不删论断**：论断的每个区分（哪种方法销货成本最低、费用大于 / 小于 / 等于应交所得税、舍入差说明等）都保留；可以缩短教学原则段与固定说明的措辞。中文已在上限以内，**不改**。
- **结构上界**（照 [AI-LEN-02](AI-LEN-02-ma5-en-length.md) 的做法）：PR 正文对两个范围的每条英文句型，列出固定文字长度 + 每个数字位置在 schema 下的最大显示位数，合计 ≤ 1200。随机搜索只是发现手段，验收以结构上界为准。
- 修改后的每个英文句型都要经独立 QA 读一遍：语法通顺、与中文同义、不引入原来没有的论断。
- **FA-11 带符号的变动额**（“asset moved by 177841579.61, more than the deferred tax liability's -441899999.56”）读起来费解，但不在本项范围；S63 另记候选。本项缩短该句时**不改变**它比较的是带符号的变动额这一事实。
- 搜索在其他范围发现新的超限时：能只改英文固定文字修正的，在本 PR 一并修，按上面同样的要求（结构上界、QA 读）；需要改中文、改论断或改页面的，停下报 PO 与 TL，另立任务。PR 正文列出搜索到的每个范围的最大长度。

### 4. 固定回归用例

在 `demo-ai-answer-limit.test.ts` 的 `calculatorAnswerCases` 之后**只追加**两个具名用例：“FA-8 searched overrun”与“FA-11 searched overrun”，输入为上表两条 JSON。它们修改前在英文教学模式下分别为 1217、1211 字，修改后 ≤ 1200。这两条不依赖随机搜索，作为长期回归。

## 冲突域

- **专属**：新文件 `infra/test/support/demo-answer-search.ts`、`infra/test/demo-ai-answer-search.test.ts`；`infra/src/demo-ai-inventory-costing.ts`、`infra/src/demo-ai-deferred-tax.ts` 的英文句子及其单测 `infra/test/demo-ai-inventory-costing.test.ts`、`demo-ai-deferred-tax.test.ts`。
- **共用（只追加）**：`infra/test/demo-ai-answer-limit.test.ts`（两个回归用例）；`scripts/test-shard-weights.json`（一个键）。
- **与 FAMA-51 的衔接**：FAMA-51 新增 `highLow` 范围。两者谁后合并，谁就在搜索中登记 `highLow`（覆盖断言会提醒）。AI-31 的 `tradeConfig` 不是由输入重算的范围，不登记搜索；它按 §2 非计算范围的长期等价要求（规则 33 第二款：每类最宽上下文 + 不少于 500 个种子随机记录 + 结构上界）做测试，这不是 AUDIT-13 合并前的临时例外，合并后同样适用。
- **不改**：`widest()` 与 `calculatorCases` 的行为（可以复用其中的函数，但现有用例的输入与断言一个不改）；所有中文句子；Copilot 出站与 `calculator-instructions.ts`；页面与契约。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 开工基线上重放上表两条输入，长度与上表逐项相同；PR 正文原样贴出命令与输出 | PR 正文 |
| 2 | 搜索框架满足 §1：候选的计算状态与起点相同（单测：起点 `value` 时，变异成另一个非 `invalid` 状态的候选被拒绝）、论断取值相同、四种模式骨架相同；四种模式各自独立爬山（单测：构造一个使中文变长、英文教学变短的变异，它被中文那条爬山接受）；固定种子，结果可重复（同一提交连续运行两次，每个范围每种模式的最大长度相同） | 单测 + PR 正文 |
| 3 | 覆盖断言：由输入重算的范围全部登记，例外表逐个写理由；PR 正文列出每个范围、每种模式各自搜索到的最大长度（四列） | 测试 + PR 正文 |
| 4 | 搜索与两个回归用例下，所有范围四种组合都 ≤ 1200 | 测试 |
| 5 | FA-8、FA-11 英文：每个句型的结构上界 ≤ 1200，PR 正文列出计算；中文逐字不变（`git diff` 中两个文件只改英文字符串） | PR 正文 + diff |
| 6 | 两个范围现有单测与论断反例全部通过；没有删去任何论断区分 | 测试 + 评审 |
| 7 | 规则 32：本项不改出站，PR 正文写明并贴出 `git diff --stat` 证明 `packages/core` 无改动 | PR 正文 |
| 8 | 每个搜索测试文件 CI Linux ≤ 15 s（不放宽；超出按范围拆分文件，D1170）；每个文件已登记分片权重 | CI 日志 + `weights-check` |
| 9 | 首屏、所有路由、chunk 与面板 **±0**（只改服务端与测试文件），附最终 head 的 Linux bundle 原始数据（规则 8） | bundle-measure |
| 10 | 独立 QA：在演示账套的 FA-8、FA-11 页面输入上表两条 JSON 与各自主样例，中英各取一次 ✦ 回答，核对长度 ≤ 1200、英文通顺、与中文同义、论断未丢失；避开 Demo 窗口（规则 16） | QA 回执 |
| 11 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 12 | [S63 DoD](S63.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选；规则 13、14、24、26、30 不适用（无界面改动），PR 写明 | PR 正文 |

## 性能、可读性、R3

- 搜索只在测试中运行，不进入产品代码；时间预算见验收 8。
- **D990 最宽输入**：本项就是 D990 的守护本身。修改后的结构上界见验收 5。
- **bundle**：全部 ±0（服务端与测试文件不进入 web bundle），PR 附 Linux 回执。
- **可读性**：具名函数各 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数（D940）。搜索框架的公开函数写一段说明：保留什么、变异什么、怎样复现。
- R3：不需要（无界面改动）。迁移：无。

## 不在范围

把搜索推广到非计算器范围（账簿、交易、记录类范围，它们用各自的最宽上下文用例）；改中文句子；FA-11 带符号变动额的措辞；改 `widest()` 的算法；Copilot 出站长度（由模型约束，不在 D990 演示守护内）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1165 | AUDIT-13 设计：<br>① 新增测试支持文件 `demo-answer-search.ts`：对每个由输入重算的 ✦ 范围，从已登记的样例、对照用例与反例出发，做保留论断的种子随机爬山搜索；候选须保持计算状态与起点相同、论断取值不变、四种模式回答的句型骨架（数字替换为 `#`）不变；中英 × 教学开关四种模式各自独立爬山、各自保留本模式最长的候选；只变异数字叶子、保留小数位数、不超过 schema 上限；固定种子、可复现；<br>② 新测试文件断言每种模式搜索到的候选在四种模式下都 ≤ 1200，并从 `demo-ai-answer-limit.test.ts` 用例表自动取“上下文含 `inputs` / `input` 的范围”做覆盖断言，例外逐个写理由；CI ≤ 15 s；<br>③ FA-8、FA-11 英文回答改到所有合法输入 ≤ 1200：先缩固定文字、不删论断、中文不改；验收以每条句型的结构上界为准；QA 读改后的英文；<br>④ 基线上重放的两条超限输入（1217、1211 字）作为具名回归用例只追加到长度守护；<br>⑤ 搜索发现其他超限时，只改英文固定文字可修的在本 PR 修，否则停下另立任务；<br>⑥ bundle 全部 ±0；FA-11 带符号变动额措辞不在本项 | 设计（PO 提议） | 本文；[S62 回顾问题一](S62.md#问题一d990-长度守护靠人在评审中找)；D990；D1162；D1164 |
| D1170 | AUDIT-13 标准 8 的单文件 15 s 预算不放宽。搜索测试的耗时由 core 计算器决定，单个文件约 24 s，降轮数也压不下来；改为按范围拆成 2 个测试文件，由 CI 并行运行，框架代码不变，两个文件都登记分片权重。以后同类搜索测试超出预算时，一律按范围拆分文件，不放宽单文件预算。另记：AUDIT-13 实现中搜索发现 FA-19、MA-9 的英文结构上界超过 1200，已按 §3 只改英文固定文字修复 | 设计（TL 裁定，PO 补记） | [#929](https://github.com/lingshf/ai-native-erp/pull/929)；D1165；D990 |
