# FA11-SIGN FA-11 递延所得税带符号变动额的措辞

- S64 第 ① 项（[S64](S64.md#有序-backlogd1171)），设计决定 D1172（PO 提议，待评审）。
- 基线：main `56e9ac8` + [AUDIT-13](AUDIT-13-d990-claim-preserving-search.md) #929 head `8f129a6`（FA-11 英文句以 #929 为准）。**须等 #929 合并后开工**：开工时 rebase 到含 #929 的 main，重核本文全部 `path:line` 与长度数字（规则 18、34），不符时停下报 PO。
- 只改 ✦ 回答与 Copilot 外发指令的措辞；不改计算、不改页面、不加迁移。独立 QA：**需要**（✦ 回答可见）。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FA11-SIGN-signed-movement-wording.md` @ `<main 上的提交>`”（规则 22）。

## 来由

FA-11（递延所得税）的上下文里，两边“本期变动”都是带符号的数：期末合计 − 期初合计（`core/src/contracts/deferred-tax-figures.ts:96–106`），递延所得税 = 负债变动 − 资产变动（`:148`），大于 0 为 `expense`、小于 0 为 `benefit`（`:108–111`）。✦ 演示回答直接引用这两个带符号的字符串并作比较（#929 head `8f129a6` 的 `infra/src/demo-ai-deferred-tax.ts:36–48`）：

- 中文：“递延所得税资产本期变动 **-2500.00** 元，……”；`expense` 分支说“负债本期变动 5000.00 元，**大于**资产本期变动 -2500.00 元”；
- 英文：“the deferred tax liability moved by 5000.00, **more than** the asset's -2500.00”。

这是真话（带符号比较成立），但学员读到“变动 −2,500，比 5,000 小”时要自己换算成“资产减少（转回）2,500”。资产减少与负债增加都使费用增加，这正是教材要讲的方向；S62 已列为已知缺口 5（[S62](S62.md#已知缺口)），AUDIT-13 只修长度、不改口径（[AUDIT-13 不在范围](AUDIT-13-d990-claim-preserving-search.md)）。

Copilot 外发指令同样只说“explain why by the movements”（`core/src/application/ai-interpret-scopes/deferred-tax.ts:88–96`），没有告诉模型方向，模型也可能做带符号比较。

## 设计

### 口径

- 每边的“方向”由该边本期变动的**带符号字符串**判定：以 `-` 开头为 `fell`（减少）；等于 `0.00` 为 `unchanged`（合计不变）；其余为 `rose`（增加）。金额取去掉 `-` 的字符串，不重新计算、不重新舍入。
- 不再比较两边的带符号变动额（不说“负债本期变动 X 元，大于递延所得税资产本期变动 Y 元”“more than the asset's”）；费用与应交的关系仍由 `deferredEffect` 决定，句首照旧说“所得税费用大于 / 小于应交所得税”（这是正确的费用关系，不禁）。
- 收尾说“两项变动的净影响即上文的递延所得税”，不说“两者相抵”：两边方向可能同向影响费用（如负债增加与资产减少都使费用上升，反例 2 合计影响 +7,500.00），只有 `zero` 同向等额的分支才说“相互抵消”。不重复数字（上文 `figuresSentence` 已给出带符号的递延所得税，照旧）。
- 只说“合计”的增减；一边合计不变时说“合计不变”，**不说**“没有变动”“各项目都没变”（D1025：同侧项目可相互抵消）。

### 唯一判定点

- 新函数 `deferredTaxMovements(result)`，返回 `{ asset: { direction, amount }, liability: { direction, amount } }`（`direction` ∈ `rose` / `fell` / `unchanged`；`amount` 为不带符号的金额字符串）。放在 `core/src/application/` 下的独立文件，经 `@erp/core/application` 导出（导入方式照 `infra/src/demo-ai-high-low.ts:1–5`）；不新增 contracts 子路径（页面不用它）。
- 演示回答（`demo-ai-deferred-tax.ts` 的 `effectSentence` 与 `zeroEffectSentence`）与 Copilot `claims?`（`deferred-tax.ts:105–108`）都只从这一处取方向与金额；`deferredTaxClaimsInstruction` 改为接收结果（或该函数的返回值），不再只收 `deferredEffect`。
- 页面不变：结果表照旧显示带 `+` / `−` 的数字（`web/src/income-tax/deferred-tax-result.tsx:85–99`），列名“本期变动”（`deferred-tax-labels.ts:40`）。

### 新措辞（三端同义；`{X}` 为不带符号的金额）

每边的短语：

| 方向 | 中文 | 英文 |
| --- | --- | --- |
| `rose` | “增加 {X} 元” | “rose by {X}” |
| `fell` | “减少 {X} 元” | “fell by {X}” |
| `unchanged` | “合计不变” | “total was unchanged” |

句子：

| `deferredEffect` | 中文 | 英文 |
| --- | --- | --- |
| `expense` | “所得税费用大于应交所得税：递延所得税负债本期{负债短语}，递延所得税资产本期{资产短语}，两项变动的净影响即上文的递延所得税。” | “The expense is above the tax payable: the deferred tax liability {liability phrase} and the asset {asset phrase}; their net effect is the deferred tax expense above. ” |
| `benefit` | “所得税费用小于应交所得税：递延所得税资产本期{资产短语}，递延所得税负债本期{负债短语}，两项变动的净影响即上文的递延所得税。” | “The expense is below the tax payable: the deferred tax asset {asset phrase} and the liability {liability phrase}; their net effect is the deferred tax benefit above. ” |
| `zero`，两边都 `unchanged` | 不变（“期初、期末合计分别相等”，`demo-ai-deferred-tax.ts:23–26`） | 不变 |
| `zero`，两边同向等额 | “递延所得税资产与负债本期都增加 / 都减少 {X} 元，相互抵消，递延所得税净额为零，所得税费用等于当期所得税；两者仍分别确认。” | “The deferred tax asset and liability both rose / both fell by {X}, so they offset, the net deferred tax is zero and the income tax expense equals the current tax; each is still recognised. ” |

- `zero` 时两边变动必相等（递延所得税 = 负债变动 − 资产变动 = 0），故只有“都不变 / 都增加 / 都减少”三种；判定函数单测断言其他组合在 `zero` 下不可达。
- `expense` 要求负债变动 > 资产变动，`benefit` 相反；9 种方向组合中各只有 5 种可达（见下表 1–5、6–10），其余 4 种（如 `expense` 下负债减少而资产增加、两边都不变）不可达，判定函数单测断言。
- 教学原则段（`principles`）不变。

### 方向组合与反例（规则 23、27、31）

判定函数按 `deferredEffect` × 两边方向分组，每组一个反例；反例输入是**移动额字符串对**（判定函数的输入），完整回答的三端测试由开发用 FA-11 计算器构造合法输入、在测试中断言其移动额等于本表后再断言措辞。

| # | `deferredEffect` | 负债 | 资产 | 例（负债，资产） | 应出现 | 不得出现 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `expense` | `rose` | `rose` | (+16500.00, +15000.00) | “负债本期增加 16500.00 元”“资产本期增加 15000.00 元” | 比较禁词；负号短语；“相抵”“offset” |
| 2 | `expense` | `rose` | `fell` | (+5000.00, −2500.00)（`fa11-deferred-tax-contrasts.ts:77–80`） | “资产本期减少 2500.00 元” / “the asset fell by 2500.00”；“两项变动的净影响” / “their net effect” | 比较禁词；负号短语；“相抵”“offset”（两边都使费用上升，合计 +7,500.00） |
| 3 | `expense` | `rose` | `unchanged` | (+5000.00, 0.00) | “资产本期合计不变” / “the asset total was unchanged” | “没有变动”“did not move” |
| 4 | `expense` | `unchanged` | `fell` | (0.00, −2500.00) | “负债本期合计不变”“资产本期减少 2500.00 元” | 同上 |
| 5 | `expense` | `fell` | `fell` | (−1000.00, −2500.00) | “负债本期减少 1000.00 元”“资产本期减少 2500.00 元” | 负号短语 |
| 6 | `benefit` | `rose` | `rose` | (+25000.00, +27500.00)（样例，`fa11-deferred-tax.ts:113–116`） | “资产本期增加 27500.00 元”“负债本期增加 25000.00 元” | 比较禁词；“相抵”“offset” |
| 7 | `benefit` | `fell` | `rose` | (−5000.00, +2500.00) | “负债本期减少 5000.00 元” | 负号短语；“相抵”“offset” |
| 8 | `benefit` | `unchanged` | `rose` | (0.00, +0.02)（`fa11-deferred-tax-contrasts.ts:168` 为资产 +0.02） | “负债本期合计不变” | “没有变动” |
| 9 | `benefit` | `fell` | `unchanged` | (−5000.00, 0.00) | “资产本期合计不变”“负债本期减少 5000.00 元” | 同上 |
| 10 | `benefit` | `fell` | `fell` | (−2500.00, −1000.00) | 两边都“减少” | 负号短语 |
| 11 | `zero` | `unchanged` | `unchanged` | (0.00, 0.00) | “期初、期末合计分别相等” | “增加”“减少” |
| 12 | `zero` | `rose` | `rose` | (+5000.00, +5000.00) | “都增加 5000.00 元” / “both rose by 5000.00” | 负号短语 |
| 13 | `zero` | `fell` | `fell` | (−5000.00, −5000.00) | “都减少 5000.00 元” / “both fell by 5000.00” | 负号短语 |

- **比较禁词**：“大于递延所得税”“小于递延所得税”“more than the”“less than the”（两边带符号变动额的比较）；**负号短语**：“增加 -”“减少 -”“变动 -”“rose by -”“fell by -”“moved by -”。两者都不禁句首“所得税费用大于 / 小于应交所得税”与 `figuresSentence` 中带符号的递延所得税。`expense` / `benefit` 的全部反例（1–10）都不得出现“相抵”“offset”“抵消”；只有 `zero` 同向（12、13）说“相互抵消” / “offset”。
- “例”列是判定函数的输入；带 `path:line` 的是已有样例或对照用例的移动额，其余由开发构造计算器输入得到。构造的输入若得不到表中方向组合（不是金额），停下报 PO。
- 每例在**演示回答（中英 × 教学开关）、记录下来的 Copilot 外发指令**两端断言“应出现 / 不得出现”（外发指令用 above / below 说费用与当期税的关系，同样不含比较禁词）；页面不改，不需要断言。
- 英文 `rose` / `fell` 用于两个“合计”，`expense` 中英文都不出现带 `-` 的移动额；递延所得税本身仍在 `figuresSentence` 中照原样带符号引用（不改）。

### Copilot 外发指令

`deferredTaxClaimsInstruction` 改为（措辞由开发定稿，含义如下）：

- `expense` / `benefit`：“The `incomeTaxExpense` is above / below the `currentTax`. The `deferredTaxLiability` total {rose by X / fell by X / was unchanged} and the `deferredTaxAsset` total {…}; say each direction in words with the unsigned amount, do not compare the signed movements, and do not say that no item moved.”
- `zero` 两种同向：在现有 `zero` 指令后加 “Both totals rose / fell by X.”；两边不变时不加。
- 规则 32：`packages/infra/test/http/ai-interpret-fa-s48.test.ts:54–56` 的 `sampleClaims` 是精确期望，须同步；改前先 `git grep -n -e "Claims allowed for this result" -e "deferredTax" <rev> -- packages/infra/test/http` 并本地跑 `npx vitest run packages/infra/test/http`，PR 贴命令、计数与摘要。

### D990 长度（规则 33）

新句子的**结构上界**不超过旧句（#929 head）在每种方向组合下的结构上界：PO 在本文 PR 描述贴出复算脚本（规则 34），`W` 为带符号金额的最大渲染长度（14 字符，如 `-2500000000.00`），不带符号的取 `W − 1`：

| 句型 | 旧（#929）固定字 + 位置 | 新固定字 + 位置（最长组合） | 结论 |
| --- | --- | --- | --- |
| 英文 `expense` / `benefit` | 162 + 2 × W = 190 | 两边都有金额：150 + 2 × 13 = 176；一边不变：161 + 13 = 174 | 新 ≤ 旧（−14） |
| 中文 `expense` / `benefit` | 67 + 2 × W = 95 | 两边都有金额：61 + 2 × 13 = 87；一边不变：73 | 新 ≤ 旧（−8） |
| 英文 `zero` 同向 | 193 + W = 207 | 174 + 13 = 187（“fell”与“rose”同长） | 新 ≤ 旧（−20） |
| 中文 `zero` 同向 | 60 + W = 74 | 55 + 13 = 68 | 新 ≤ 旧（−6） |

- 因每种组合都不变长，AUDIT-13 搜索框架中已登记的 `deferredTax`（#929 head `infra/test/support/demo-answer-search-scopes.ts:116`）与 `deferredTaxBounds` / `deferredTaxOffsetBounds`（`demo-answer-widest.ts:147`、`:171`）照常运行即覆盖长度上界；不另建一份相同的测试数据。论断保留须细到方向组合：搜索在上表 13 组的每一组下各找最长回答（中英 × 教学开关都 ≤ 1200）。
- **起点**：搜索框架只从 `demoAnswerCases` 取起点（#929 head `infra/test/support/demo-answer-search-suite.ts:24`），细化论断后搜索不能跨组补足。现有起点缺哪几组，就把验收 2、3 为该组构造的合法计算器输入（同一 fixture，导入而不复制）加入 `demoAnswerCases` 作为缺组起点；并对**实际起点集合**断言 13 组全覆盖。若框架现以 `deferredEffect` 为 `deferredTax` 的论断，则把论断换成 `deferredEffect` × 两边方向（只追加本范围的登记，不改框架代码）；框架做不到时停下报 PO。
- 开工 rebase 后若 #929 合并时的句子与上表“旧”列不同，按合并后的句子重算本表，贴在开发 PR 中；新句仍须逐组合 ≤ 旧句，否则停下报 PO。
- PR 正文贴出 `deferredTax` 在搜索框架下四种组合的最大长度（命令与输出）。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `56e9ac8` 计数 |
| --- | --- | --- | --- |
| C1 | `git grep -n -e "本期变动" <rev> -- packages` | 中文旧措辞，逐条分类（演示 / 测试期望 / 页面列名不改） | 18（10 个文件；`deferred-tax-labels.ts:40` 是页面列名，不改；FVOCI 与公允价值投资各处无关） |
| C2 | `git grep -n -e "moved by" -e "more than the" <rev> -- packages/infra packages/core/src/application/ai-interpret-scopes/deferred-tax.ts packages/core/test/application/deferred-tax.test.ts` | 英文旧措辞与测试期望 | 开工 rebase 后实测（#929 改了英文） |
| C3 | `git grep -n -e "deferredTaxClaimsInstruction" -e "Claims allowed for this result" <rev> -- packages` | 外发指令的调用点与精确期望（规则 32） | 开工时实测 |

## 冲突域

- **专属**：`infra/src/demo-ai-deferred-tax.ts`；`core/src/application/ai-interpret-scopes/deferred-tax.ts`；新判定文件；`infra/test/demo-ai-deferred-tax.test.ts`、`core/test/application/deferred-tax.test.ts`、`infra/test/http/ai-interpret-fa-s48.test.ts`；D990 用例中 FA-11 的期望文字（`demo-answer-cases-calculators.ts:391–392` 的 “本期变动相等”）。
- **共用（只追加）**：AUDIT-13 搜索框架中 `deferredTax` 的论断登记；`core/src/application/index.ts` 一行导出。
- **不改**：页面 `web/src/income-tax/**`；计算 `deferred-tax-figures.ts`；样例与教材共享面；`docs/user/ai.md` 的 FA-11 行只在其描述措辞时同步（检索后决定，PR 说明）。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | `deferredTaxMovements` 对 13 组逐一给出方向与不带符号金额；`zero` 下 6 种、`expense` 与 `benefit` 下各 4 种不可达组合有断言 | 纯函数单测 |
| 2 | 演示回答 13 组 × 中英 × 教学开关：只出现上表“应出现”，不出现“不得出现”（比较禁词、负号短语按表下定义；`expense` / `benefit` 不出现“相抵 / offset / 抵消”）；`expense` 句首“所得税费用大于应交所得税”照旧出现 | 演示测试 |
| 3 | Copilot 外发指令 13 组分三类断言：① `expense` / `benefit` 10 组：带两边方向，`rose` / `fell` 的一边带不带符号金额、`unchanged` 的一边说“was unchanged”不带金额，含“do not compare the signed movements”与“do not say that no item moved”；② `zero` 同向 2 组：现有 `zero` 指令后带“Both totals rose / fell by X.”；③ `zero` 两边不变 1 组：指令与 #929 合并时的 `zero` 指令逐字相同，不要求金额与追加句；三类都不含比较禁词与负号短语；`sampleClaims` 精确期望同步 | 适配器测试 + HTTP 测试 |
| 4 | 规则 32：HTTP 检索与本地运行摘要贴在 PR | PR 正文 |
| 5 | 规则 33：13 组在 AUDIT-13 搜索框架登记，起点集合断言覆盖 13 组（缺组由验收 2、3 的合法输入补），四种组合都 ≤ 1200，PR 贴最大长度；长度表按合并后的 #929 重算 | 长度测试 + PR 正文 |
| 6 | 页面零改动：`git diff <base> -- packages/web` 为空；bundle 全部 ±0（首屏、各路由、面板） | diff + bundle-measure 原始数据 |
| 7 | 检索表 C1–C3 逐行回应（规则 29） | PR 正文 |
| 8 | 合并前在最终 head 手动触发 Full 并全绿 | Full run 链接 |
| 9 | 独立 QA 在 Demo 窗口外读样例与用例 2、3、5、12、13 的中英回答（教学开），确认方向正确、通顺、同义 | QA 回执 |
| 10 | [S64 DoD](S64.md#dod开发任务书共用逐条勾选后才能请求合并) 逐条勾选（规则 13、14、24、26、30 不适用，写明理由） | PR 正文 |

## 性能、可读性、R3

- 纯字符串判定，无性能影响。
- **可读性**：具名函数各 ≤ 80 行、嵌套 ≤ 3；新文件 ≤ 250 行（`demo-ai-deferred-tax.ts` 现 81 行）；PR 列出改动文件中最长的三个函数（D940）。
- R3：不需要（只改文字）。迁移：无。

## 不在范围

页面结果表的符号显示；逐项目说明哪个项目增加或转回；递延所得税在 `figuresSentence` 中的带符号引用；FA-11 计算口径。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1172 | FA11-SIGN 设计：FA-11 ✦ 回答与 Copilot 外发指令不再比较带符号的“本期变动”，改说每边合计的方向。<br>① 方向由上下文的带符号字符串判定（`-` → 减少，`0.00` → 合计不变，其余 → 增加），金额取去掉 `-` 的字符串，不重算；在 `@erp/core/application` 一个函数 `deferredTaxMovements` 唯一判定，演示与 `claims?` 共用；<br>② `expense` / `benefit` 句首照旧说费用大于 / 小于应交，说两边方向后以“两项变动的净影响即上文的递延所得税”收尾，不比较两边带符号变动额，不说“相抵”（只有 `zero` 同向等额说相互抵消）；`zero` 同向等额说“都增加 / 都减少 X”；一边不变说“合计不变”，不说没有变动（D1025）；<br>③ 13 组方向组合各一反例，演示中英 × 教学开关与外发指令两端断言；<br>④ 每组合结构上界不超过 #929 旧句，13 组在 AUDIT-13 搜索框架登记，缺组起点复用验收 2、3 的合法输入并断言 13 组全覆盖；<br>⑤ 页面与 bundle ±0；须等 #929 合并后开工并重算长度 | 设计（PO 提议） | 本文；[S62 已知缺口 5](S62.md#已知缺口)；D1025；D990 |
